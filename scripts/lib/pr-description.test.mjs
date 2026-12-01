// Probes for the PR description check (scripts/lib/pr-description.mjs).
// Run: node --test scripts/lib/pr-description.test.mjs

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { checkPullRequest } from "./pr-description.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const template = readFileSync(join(root, ".github/pull_request_template.md"), "utf8");

const filled = template
  .replace("## What changed and why\n", "## What changed and why\n\nThe strip now steps by arrows.\n")
  .replace("## Gates\n", "## Gates\n\n`pnpm verify` passed.\n");

test("a filled template with an area title passes", () => {
  assert.deepEqual(checkPullRequest({ title: "Site: the strip steps by arrows", body: filled }), []);
});

test("titles: an area and a colon", () => {
  for (const title of ["CLI: send GITHUB_TOKEN", "ADR 0028: motion levels", "fx: grain under glass"]) {
    assert.deepEqual(checkPullRequest({ title, body: filled }), [], title);
  }
  for (const title of ["Implementation", "", "Site:no space", ": no area"]) {
    assert.equal(checkPullRequest({ title, body: filled }).length, 1, title);
  }
});

test("an empty description fails, and says why the template is missing", () => {
  const [problem] = checkPullRequest({ title: "Site: x", body: "" });
  assert.match(problem, /empty.*API/s);
  assert.equal(checkPullRequest({ title: "Site: x", body: null }).length, 1);
});

test("the untouched template fails: its comments are not content", () => {
  const problems = checkPullRequest({ title: "Site: x", body: template });
  assert.equal(problems.length, 2);
  assert.ok(problems.every((p) => /is empty/.test(p)));
});

test("a description without the required sections fails", () => {
  const problems = checkPullRequest({ title: "Site: x", body: "## Summary\n\nDid things." });
  assert.deepEqual(problems.map((p) => /What changed|Gates/.exec(p)?.[0]), ["What changed", "Gates"]);
});
