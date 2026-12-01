#!/usr/bin/env node
// Paper token payloads, generated from the DTCG files (ADR 0032): Paper is a
// view of the tokens, so its names, types, values and descriptions come from
// packages/tokens/dtcg/theme-zero/, never from typing in Paper. Paste the
// output into Paper's create_tokens (a new file) or set_tokens (an existing
// one; set_tokens takes name, value and description and ignores type).
//
//   node scripts/paper-tokens.mjs --baseline            the baseline file's 71 tokens
//   node scripts/paper-tokens.mjs --ui-bg-accent …      the tokens named
//
// Output: [{ "name", "type", "value", "description"? }], light scheme values.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT } from "./lib/manifest.mjs";

const DIR = join(ROOT, "packages/tokens/dtcg/theme-zero");

/**
 * The Diorama UI — Baseline tokens file (design/paper/README.md): 27 colour
 * roles and 44 structural tokens, small because a model reads every token in
 * a Paper file on each get_basic_info. In Paper's order.
 */
export const BASELINE = [
  "--ui-bg-base", "--ui-bg-surface", "--ui-bg-elevated", "--ui-bg-sunken", "--ui-bg-field", "--ui-bg-accent",
  "--ui-text-primary", "--ui-text-secondary", "--ui-text-muted", "--ui-text-on-accent", "--ui-border-subtle",
  "--ui-intent-success-fg", "--ui-intent-success-bg", "--ui-intent-warning-fg", "--ui-intent-warning-bg",
  "--ui-intent-danger-fg", "--ui-intent-danger-bg", "--ui-nav-bg", "--ui-nav-hover-bg",
  "--ui-data-cat-1-solid", "--ui-data-cat-2-solid", "--ui-bg-inverse", "--ui-text-inverse",
  "--ui-bg-accent-legible", "--ui-border-control", "--ui-bg-selected", "--ui-border-strong",
  "--ui-font-body",
  ...["display-lg", "display-md", "title-lg", "title-md", "title-sm", "body-md", "body-sm", "label-md", "caption", "button-sm"].map((role) => `--ui-text-${role}`),
  ...["display-lg", "display-md", "title-lg", "title-md", "title-sm", "body-md", "body-sm", "label-md", "caption", "button-sm"].map((role) => `--ui-text-${role}-weight`),
  ...["xs", "sm", "md", "lg", "xl", "2xl", "3xl", "4xl"].map((step) => `--ui-space-${step}`),
  "--ui-control-sm-height", "--ui-control-md-height", "--ui-control-lg-height",
  "--ui-field-sm-height", "--ui-field-md-height", "--ui-field-lg-height",
  "--ui-hit-area-min",
  "--ui-stroke-default", "--ui-stroke-hairline", "--ui-stroke-thick",
  "--ui-radius-sm", "--ui-radius-md", "--ui-radius-lg", "--ui-radius-xl", "--ui-radius-full",
];

/** Every DTCG token in base + light, keyed by its CSS variable, with its group path. */
function readTokens() {
  const byVar = new Map();
  const byPath = new Map();
  const walk = (node, path) => {
    for (const [key, value] of Object.entries(node)) {
      if (key.startsWith("$") || !value || typeof value !== "object") continue;
      if ("$value" in value) {
        const entry = { path: [...path, key], token: value };
        byPath.set(entry.path.join("."), entry);
        const css = value.$extensions?.["bydiorama.ui"]?.css;
        if (css) byVar.set(css, entry);
      } else walk(value, [...path, key]);
    }
  };
  for (const file of ["base.tokens.json", "light.tokens.json"]) walk(JSON.parse(readFileSync(join(DIR, file), "utf8")), []);
  return { byVar, byPath };
}

/** One token as Paper's create_tokens entry, or null when Paper has no type for it. */
export function paperToken(name, tokens = readTokens()) {
  let entry = tokens.byVar.get(name);
  if (!entry) return null;
  const description = entry.token.$description;
  // Paper stores values, not references: follow an alias to its target.
  while (typeof entry.token.$value === "string") entry = tokens.byPath.get(entry.token.$value.slice(1, -1));
  const { $type: type, $value: value } = entry.token;
  const group = entry.path[0];
  let paper;
  if (type === "color") {
    const hex = value.hex.toUpperCase();
    paper = { type: "color", value: value.alpha === undefined ? hex : `rgba(${value.components.map((c) => Math.round(c * 255)).join(", ")}, ${value.alpha})` };
  } else if (type === "fontFamily") {
    paper = { type: "fontFamily", value: `"${[value].flat()[0]}"` };
  } else if (type === "fontWeight") {
    paper = { type: "fontWeight", value: String(value) };
  } else if (type === "dimension") {
    const kind = group === "type" ? "fontSize" : group === "radius" ? "radius" : "spacing";
    paper = { type: kind, value: `${value.value}${value.unit}` };
  } else return null;
  return { name, ...paper, ...(description ? { description } : {}) };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const names = args.includes("--baseline") ? BASELINE : args;
  const tokens = readTokens();
  const payload = names.map((name) => paperToken(name, tokens));
  const unknown = names.filter((_, i) => !payload[i]);
  if (!names.length || unknown.length) {
    console.error(names.length ? `Not a token Paper can type: ${unknown.join(", ")}` : "usage: paper-tokens.mjs --baseline | <--ui-token>…");
    process.exit(2);
  }
  console.log(JSON.stringify(payload, null, 2));
}
