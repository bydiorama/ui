#!/usr/bin/env node
// Fails a pull request whose title or description skips the template.
// Run by .github/workflows/pr-description.yml, which reads the PR from the
// event payload so editing the description re-runs it.
//
// Local use: PR_TITLE="Site: …" PR_BODY="$(cat body.md)" node scripts/check-pr-description.mjs

import { readFileSync } from "node:fs";
import { checkPullRequest } from "./lib/pr-description.mjs";

let title = process.env.PR_TITLE;
let body = process.env.PR_BODY;

if (title === undefined && process.env.GITHUB_EVENT_PATH) {
  const event = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, "utf8"));
  title = event.pull_request?.title;
  body = event.pull_request?.body;
}

if (title === undefined) {
  console.error("No pull request to check: set PR_TITLE and PR_BODY, or run on a pull_request event.");
  process.exit(2);
}

const problems = checkPullRequest({ title, body });
if (problems.length) {
  console.error(problems.map((p) => `✗ ${p}`).join("\n"));
  console.error("\nEdit the PR; this check re-runs on every edit.");
  process.exit(1);
}
console.log("PR title and description follow the template");
