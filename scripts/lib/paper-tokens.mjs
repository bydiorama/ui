// Tokens as Paper stores them, read from the DTCG files (ADR 0032). Shared by
// `scripts/paper-tokens.mjs`, which prints them, and `check:paper`, which asks
// whether Paper can hold a token a component source names.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT } from "./manifest.mjs";
import { darkName, paperColor } from "./paper-color.mjs";

const DIR = join(ROOT, "packages/tokens/dtcg/theme-zero");
const THEME_CSS = join(ROOT, "registry/themes/theme-zero/theme-zero.css");

/** Every DTCG token, keyed by its CSS variable and by its group path, plus the dark colours and the theme stylesheet. */
export function readTokens() {
  const read = (files) => {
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
    for (const file of files) walk(JSON.parse(readFileSync(join(DIR, file), "utf8")), []);
    return { byVar, byPath };
  };
  return {
    ...read(["base.tokens.json", "light.tokens.json"]),
    dark: read(["dark.tokens.json"]).byVar,
    css: readFileSync(THEME_CSS, "utf8"),
  };
}

/** One token as Paper's create_tokens entry, or null when Paper has no type for it. */
export function paperToken(name, tokens = readTokens()) {
  if (name.startsWith("--ui-dark-")) {
    const light = name.replace("--ui-dark-", "--ui-");
    const { token } = tokens.dark.get(light) ?? {};
    if (token?.$type !== "color") return null;
    return { name, type: "color", value: paperColor(token.$value), description: `Dark value of ${light}.` };
  }
  let entry = tokens.byVar.get(name);
  if (!entry) {
    // DTCG has no type for an em length that belongs to no font size, so the
    // shared trackings are only in the stylesheet.
    const tracking = /^--ui-tracking-/.test(name) && tokens.css.match(new RegExp(`^\\s*${name}: ([^;]+);`, "m"))?.[1];
    return tracking ? { name, type: "letterSpacing", value: tracking } : null;
  }
  const description = entry.token.$description;
  const source = entry.token.$extensions["bydiorama.ui"].value;
  // Paper stores values, not references: follow an alias to its target.
  while (typeof entry.token.$value === "string") entry = tokens.byPath.get(entry.token.$value.slice(1, -1));
  const { $type: type, $value: value } = entry.token;
  const group = entry.path[0];
  let paper;
  if (type === "color") {
    paper = { type: "color", value: paperColor(value) };
  } else if (type === "fontFamily") {
    paper = { type: "fontFamily", value: `"${[value].flat()[0]}"` };
  } else if (type === "fontWeight") {
    paper = { type: "fontWeight", value: String(value) };
  } else if (/-tracking$/.test(name)) {
    // In em, as the code has it: px would be wrong at any other size.
    paper = { type: "letterSpacing", value: source };
  } else if (type === "number" && /-leading(-|$)/.test(name)) {
    paper = { type: "lineHeight", value: `${Math.round(value * 1000) / 10}%` };
  } else if (type === "dimension") {
    const kind = group === "type" ? "fontSize" : group === "radius" || /-radius-/.test(name) ? "radius" : "spacing";
    paper = { type: kind, value: `${value.value}${value.unit}` };
  } else return null;
  return { name, ...paper, ...(description ? { description } : {}) };
}

export { darkName };
