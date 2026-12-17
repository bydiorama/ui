#!/usr/bin/env node
// Paper token payloads, generated from the DTCG files (ADR 0032): Paper is a
// view of the tokens, so its names, types, values and descriptions come from
// packages/tokens/dtcg/theme-zero/, never from typing in Paper. Paste the
// output into Paper's create_tokens (a new file) or set_tokens (an existing
// one; set_tokens takes name, value and description and ignores type).
//
//   node scripts/paper-tokens.mjs --baseline            the baseline file's 74 tokens
//   node scripts/paper-tokens.mjs --components          every token the Paper components read, dark included
//   node scripts/paper-tokens.mjs --ui-bg-accent …      the tokens named; --ui-dark-bg-accent is the dark value
//
// Output: [{ "name", "type", "value", "description"? }].

import { pathToFileURL } from "node:url";
import { stripComments } from "./lib/classes.mjs";
import { paperSources } from "./lib/paper-source.mjs";
import { paperToken, readTokens } from "./lib/paper-tokens.mjs";

/**
 * The Diorama UI — Baseline tokens file (design/paper/README.md): 29 colour
 * roles and 45 structural tokens, small because a model reads every token in
 * a Paper file on each get_basic_info. In Paper's order. The list lives with
 * the MCP server's `ui_theme`, which gives the same tokens for any theme.
 */
export { DESIGN_TOKENS as BASELINE } from "../packages/cli/src/theme-view.ts";
import { DESIGN_TOKENS as BASELINE } from "../packages/cli/src/theme-view.ts";
export { paperToken };

/** The tokens every Paper component source names, colours first, as Paper wants them ordered. */
function componentTokens(tokens) {
  const names = new Set(paperSources().flatMap(({ text }) => stripComments(text).match(/--ui-[\w-]+/g) ?? []));
  const rank = (name) => (name.startsWith("--ui-dark-") ? 1 : paperToken(name, tokens)?.type === "color" ? 0 : 2);
  return [...names].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const tokens = readTokens();
  const names = args.includes("--baseline") ? BASELINE : args.includes("--components") ? componentTokens(tokens) : args;
  const payload = names.map((name) => paperToken(name, tokens));
  const unknown = names.filter((_, i) => !payload[i]);
  if (!names.length || unknown.length) {
    console.error(names.length ? `Not a token Paper can type: ${unknown.join(", ")}` : "usage: paper-tokens.mjs --baseline | --components | <--ui-token>…");
    process.exit(2);
  }
  console.log(JSON.stringify(payload, null, 2));
}
