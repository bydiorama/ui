#!/usr/bin/env node
// Push Paper component sources into a Paper file through Paper's local MCP
// server, and record each push in design/paper/components.lock.json.
//
//   node scripts/paper-push.mjs --file <file id> [names…]
//   node scripts/paper-push.mjs --file <file id> --name "<file name>"   a Diorama file the lock does not list yet
//   node scripts/paper-push.mjs --file <file id> --lock <path> [--from <file id>] [--name "<file name>"]
//
// With no names it pushes every source. Dependencies go first, and a component
// whose source has not changed since its last push is skipped. Before updating
// a component it reads it back and stops if someone edited it in Paper; settle
// that edit in the source, or pass --force with the names whose edits to drop.
// A component new to a file other than the library's gets the library's code link.
//
// A project's own file is recorded in its own lock (--lock), never in the shared
// one, which every check:paper run holds to the sources. A clone keeps the
// component IDs of the file it was cloned from, so --from copies that file's
// entries from the shared lock and the push updates them instead of creating
// every component again.
//
// Paper drops some styles without an error, so look at the sheets or instances
// in both schemes afterwards. Commit the lock with the sources it names.

import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { ROOT } from "./lib/manifest.mjs";
import { connect } from "./lib/paper-mcp.mjs";
import { hashSource, importsOf, isUnedited, paperSources, publishSource } from "./lib/paper-source.mjs";

const LOCK = join(ROOT, "design/paper/components.lock.json");
const REPO = "git@github.com:bydiorama/ui.git";
const fail = (message) => {
  console.error(message);
  process.exit(2);
};
const git = (...args) => execFileSync("git", args, { cwd: ROOT, encoding: "utf8" }).trim();
const lastJson = (text) => JSON.parse(text.trim().split("\n").at(-1));
// get_jsx_component starts with a line about the file, then the link if there is one.
const codeOf = (text) => {
  const lines = text.split("\n");
  while (lines[0]?.startsWith("{")) lines.shift();
  return lines.join("\n").trim();
};

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { file: { type: "string" }, name: { type: "string" }, lock: { type: "string" }, from: { type: "string" }, force: { type: "boolean" } },
});
if (!values.file) fail("usage: paper-push.mjs --file <file id> [--name <file name>] [--lock <path> [--from <file id>]] [--force names…]");
// Without names, --force would drop Paper edits on every changed component in the file.
if (values.force && !positionals.length) fail("--force drops Paper edits, so it takes the names of the components whose edits to drop");
if (values.from && !values.lock) fail("--from records a clone, which goes in its own lock; pass --lock <path>");

const sources = new Map(paperSources().map((source) => [source.name, source]));
const unknown = positionals.filter((name) => !sources.has(name));
if (unknown.length) fail(`no Paper source named ${unknown.join(", ")}`);

// The names asked for and everything they render, dependencies first.
const order = [];
const visit = (name, path = []) => {
  if (order.includes(name)) return;
  if (path.includes(name)) fail(`Paper sources render each other in a loop: ${[...path, name].join(" → ")}`);
  for (const dependency of importsOf(sources.get(name).text)) visit(dependency, [...path, name]);
  order.push(name);
};
for (const name of positionals.length ? positionals : [...sources.keys()].sort()) visit(name);

const shared = JSON.parse(readFileSync(LOCK, "utf8"));
const library = shared.files[0];
const lockPath = values.lock ? resolve(values.lock) : LOCK;
if (values.lock && lockPath === LOCK) fail("--lock names a project's own lock, not the shared one");
const lock = values.lock ? (existsSync(lockPath) ? JSON.parse(readFileSync(lockPath, "utf8")) : { files: [] }) : shared;
const save = () => writeFileSync(lockPath, `${JSON.stringify(lock, null, 2)}\n`);
let file = lock.files.find(({ id }) => id === values.file);
if (file && values.from) fail(`${values.file} is already in ${lockPath}; drop --from`);
if (!file && values.from) {
  const origin = shared.files.find(({ id }) => id === values.from);
  if (!origin) fail(`${values.from} is not in components.lock.json, so its component IDs are not known`);
  file = { id: values.file, name: values.name ?? `Clone of ${origin.name}`, clonedFrom: origin.id, components: structuredClone(origin.components) };
  lock.files.push(file);
  save();
  console.log(`${file.name}: recorded ${Object.keys(file.components).length} components with ${origin.name}'s IDs in ${lockPath}`);
} else if (!file) {
  if (!values.name) fail(`${values.file} is not in ${values.lock ? lockPath : "components.lock.json"}; pass --name to add it, or --lock with --from for a clone`);
  file = { id: values.file, name: values.name, components: {} };
  lock.files.push(file);
}

const due = order.filter((name) => file.components[name]?.hash !== hashSource(sources.get(name).text));
const uncommitted = due.filter((name) => git("status", "--porcelain", "--", sources.get(name).path));
if (uncommitted.length) fail(`commit these first; the lock records the commit that was pushed: ${uncommitted.map((name) => sources.get(name).path).join(", ")}`);
if (!due.length) {
  console.log(`${file.name}: every component is current`);
  process.exit(0);
}

const paper = await connect();

// The library file's code links, by component name, for files that copy it.
// Paper returns a component's link on the first line of get_jsx_component.
const libraryLink = async (name) => {
  const entry = library.components[name];
  if (file === library || !entry) return undefined;
  const line = (await paper.call("get_jsx_component", { fileId: library.id, componentId: entry.id })).split("\n").find((text) => text.startsWith('{"link"'));
  return line && JSON.parse(line).link;
};

for (const name of due) {
  const source = sources.get(name);
  const ids = Object.fromEntries(Object.entries(file.components).map(([key, entry]) => [key, entry.id]));
  const pushed = file.components[name];
  const commit = git("log", "-1", "--format=%h", "--", source.path);
  let module;
  if (pushed) {
    const current = codeOf(
      await paper.call("get_jsx_component", { fileId: file.id, componentId: pushed.id }).catch((error) => {
        fail(`${name}: ${file.name} has no component ${pushed.id} (${error.message}). A clone keeps its origin's IDs only if nobody deleted or recreated the component.`);
      }),
    );
    const before = publishSource(git("show", `${pushed.commit}:${source.path}`), ids);
    if (!(values.force && positionals.includes(name)) && !isUnedited(current, before)) {
      fail(`${name} was edited in ${file.name} since ${pushed.commit}. Move the edit into ${source.path}, or drop it with --force ${name}.`);
    }
    module = publishSource(source.text, ids, current);
  } else {
    module = publishSource(source.text, ids);
  }
  const answer = lastJson(await paper.call("write_jsx_component", { fileId: file.id, jsx: module, ...(pushed ? { componentId: pushed.id } : {}) }));
  const id = pushed?.id ?? answer.createdComponents?.[0]?.id;
  if (!id) fail(`${name}: Paper did not say which component it wrote: ${JSON.stringify(answer)}`);
  file.components[name] = { id, hash: hashSource(source.text), commit };
  save();
  const link = !pushed && (await libraryLink(name));
  if (link) await paper.call("set_component_link", { fileId: file.id, componentId: id, link: { ...link, repoUrl: REPO, commit } });
  console.log(`${pushed ? "updated" : "created"} ${name} as ${id} in ${file.name}`);
}
