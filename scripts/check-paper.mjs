#!/usr/bin/env node
// Are the Paper component sources ones Paper will draw, and is what Paper
// holds still the current version? (ADR 0034)
//
// This covers the rules Paper has and the record of what was pushed. Two more
// checks need a compiler and a browser, so they run with those suites:
// `registry/test/paper.types.test.tsx` (the props match the component's) and
// `registry/test/paper.browser.test.tsx` (the drawing matches its render). A
// source neither of them imports is unchecked, and fails here.
//
// CI cannot read Paper. Someone who edits a component there by hand is found
// at the next push, by `scripts/paper-component.mjs`.

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { readManifest, ROOT } from "./lib/manifest.mjs";
import { lintLock, lintPaperSource, paperSources } from "./lib/paper-source.mjs";
import { paperToken, readTokens } from "./lib/paper-tokens.mjs";

const LOCK = "design/paper/components.lock.json";
/** Every source is in the prop check and in one of the render checks. */
const SUITES = [
  { name: "registry/test/paper.types.test.tsx", matches: /^paper\.types\.test\.tsx$/ },
  { name: "a render check, registry/test/paper*.browser.test.tsx", matches: /^paper.*\.browser\.test\.tsx$/ },
];

const tokens = readTokens();
const sources = paperSources();
const read = (path) => readFileSync(join(ROOT, path), "utf8");
const tests = readdirSync(join(ROOT, "registry/test"));
const suites = SUITES.map(({ name, matches }) => ({ path: name, text: tests.filter((file) => matches.test(file)).map((file) => read(`registry/test/${file}`)).join("\n") }));
const errors = [];

for (const { name, path, text } of sources) {
  for (const error of lintPaperSource(text, (token) => paperToken(token, tokens)?.type ?? null)) errors.push(`${path}: ${error}`);
  for (const suite of suites) {
    if (!suite.text.includes(`/${name}.paper.tsx"`)) errors.push(`${path}: not covered by ${suite.path}`);
  }
}

for (const item of readManifest().items) {
  for (const file of item.files) {
    if (file.path.endsWith(".paper.tsx")) errors.push(`ui.manifest.json: ${item.name} distributes ${file.path}; a Paper source is never installed`);
  }
}

const lock = JSON.parse(read(LOCK));
errors.push(...lintLock(lock, sources).map((error) => `${LOCK}: ${error}`));

if (errors.length) {
  console.error(`paper — ${errors.length} problem(s):\n`);
  for (const error of errors) console.error(`  ${error}`);
  process.exit(1);
}
const published = new Set(lock.files.flatMap((file) => Object.keys(file.components)));
console.log(`paper ok — ${sources.length} component source(s), ${published.size} published`);
