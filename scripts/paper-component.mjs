#!/usr/bin/env node
// One Paper component source, ready to push, and the record that it was.
//
// scripts/paper-push.mjs does all of this through Paper's local MCP server.
// By hand, for example through Paper's remote server:
//
//   1. get_jsx_component → save the result as current.tsx (an update only)
//   2. node scripts/paper-component.mjs button --file <file id> --current current.tsx
//      prints the module for write_jsx_component. It refuses when someone
//      edited the component in Paper; settle that edit first.
//   3. Look at a screenshot in both schemes: Paper drops some styles silently.
//   4. node scripts/paper-component.mjs button --file <file id> --record <component id>
//      writes design/paper/components.lock.json. Commit it with the source.
//
// `--ids tabs-tab=Ca3` names a dependency in a file the lock does not list.

import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { ROOT } from "./lib/manifest.mjs";
import { hashSource, isUnedited, paperSources, publishSource } from "./lib/paper-source.mjs";

const LOCK = join(ROOT, "design/paper/components.lock.json");
const fail = (message) => {
  console.error(message);
  process.exit(2);
};

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { file: { type: "string" }, current: { type: "string" }, record: { type: "string" }, ids: { type: "string" }, force: { type: "boolean" } },
});
const sources = paperSources();
const source = sources.find(({ name }) => name === positionals[0]);
if (!source || !values.file) fail(`usage: paper-component.mjs <${sources.map(({ name }) => name).join(" | ")}> --file <id> [--current <path>] [--ids name=id,…] [--record <component id>] [--force]`);

const lock = JSON.parse(readFileSync(LOCK, "utf8"));
const file = lock.files.find(({ id }) => id === values.file);
const git = (...args) => execFileSync("git", args, { cwd: ROOT, encoding: "utf8" }).trim();

if (values.record) {
  if (!file) fail(`${values.file} is not in components.lock.json; add the file first`);
  if (git("status", "--porcelain", "--", source.path)) fail(`${source.path} is not committed; the lock records the commit that was pushed`);
  file.components[source.name] = { id: values.record, hash: hashSource(source.text), commit: git("log", "-1", "--format=%h", "--", source.path) };
  writeFileSync(LOCK, `${JSON.stringify(lock, null, 2)}\n`);
  console.log(`recorded ${source.name} as ${values.record} in ${file.name}`);
} else {
  const ids = { ...Object.fromEntries(Object.entries(file?.components ?? {}).map(([name, entry]) => [name, entry.id])), ...Object.fromEntries((values.ids ?? "").split(",").filter(Boolean).map((pair) => pair.split("="))) };
  const current = values.current && readFileSync(values.current, "utf8");
  const pushed = file?.components[source.name];
  if (current && pushed && !values.force) {
    const before = publishSource(git("show", `${pushed.commit}:${source.path}`), ids);
    if (!isUnedited(current, before)) fail(`${source.name} was edited in Paper since ${pushed.commit}. Move the edit into ${source.path}, or drop it with --force.`);
  }
  try {
    process.stdout.write(publishSource(source.text, ids, current));
  } catch (error) {
    fail(error.message);
  }
}
