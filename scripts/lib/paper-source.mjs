// Reading, checking and publishing `*.paper.tsx`, the component sources Paper
// draws (ADR 0034).
//
// The rules below are Paper's own, learnt from its component guide and from
// pushing to a test file. Breaking one is either refused by Paper or, worse,
// accepted and drawn wrong with no error, so they are checked here, before a push.

import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { stripComments } from "./classes.mjs";
import { ROOT } from "./manifest.mjs";

/** Every Paper source in the registry: { name, path, text }, where name is the file without `.paper.tsx`. */
export function paperSources() {
  return ["registry/ui", "registry/blocks"]
    .flatMap((dir) => readdirSync(join(ROOT, dir), { recursive: true, withFileTypes: true }))
    .filter((entry) => entry.isFile() && entry.name.endsWith(".paper.tsx"))
    .map((entry) => {
      const full = join(entry.parentPath, entry.name);
      return { name: entry.name.replace(".paper.tsx", ""), path: relative(ROOT, full), text: readFileSync(full, "utf8") };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

export const hashSource = (text) => createHash("sha256").update(text).digest("hex").slice(0, 16);

// From its own folder, or another component's.
const IMPORT = /^import (\w+) from '(?:\.|\.\.\/[\w-]+)\/([\w-]+)\.paper\.tsx';$/gm;

/** The other Paper sources this one renders, by name. */
export const importsOf = (text) => [...text.matchAll(IMPORT)].map((match) => match[2]);

/** Splits on `separator` where no bracket or quote is open. */
function splitTop(text, separator) {
  const parts = [""];
  let depth = 0;
  let quote = "";
  for (const char of text) {
    if (quote) quote = char === quote ? "" : quote;
    else if (/['"`]/.test(char)) quote = char;
    else if (/[([{]/.test(char)) depth++;
    else if (/[)\]}]/.test(char)) depth--;
    else if (char === separator && depth === 0) { parts.push(""); continue; }
    parts[parts.length - 1] += char;
  }
  return parts.map((part) => part.trim()).filter(Boolean);
}

/** Style and SVG names that draw a line. Paper drops the whole line when its width is a token. */
const EDGE = /\b(border(?:Top|Right|Bottom|Left|Block|Inline)?(?:Width)?|outline(?:Width|Offset)?|boxShadow|strokeWidth)\s*[:=]/g;
const SLOT = /^JSX\.Element(\[\])?$/;
const VALUE_TYPE = /^(?:string(?:\[\])?|number|boolean|(?:\|?\s*(?:'[^']*'|\d+)\s*)+)$/;

/**
 * What Paper would refuse or draw wrong, as messages.
 *
 * `tokenType(name)` gives the type Paper stores a token under, or null when it
 * has none: an unknown token, or one Paper cannot hold (shadow, motion, layer).
 */
export function lintPaperSource(text, tokenType) {
  const errors = [];
  const code = stripComments(text);
  const ban = (pattern, message) => {
    const found = code.match(pattern);
    if (found) errors.push(`${found[0].trim()}: ${message}`);
  };

  ban(/\bclassName\b/, "Paper applies no classes; use inline style");
  ban(/\bon[A-Z]\w*\s*=/, "Paper runs no event handlers; draw the state through a prop");
  ban(/\buse[A-Z]\w*\s*\(/, "Paper has no hooks; pass it as a prop");
  ban(/\blight-dark\(/, "Paper always draws its light side; use a --ui-dark-* token and the scheme prop");
  ban(/['"]--[\w-]+['"]\s*:/, "a variable set on an element does not reach its children in Paper");
  // A colour picker's colours are what it edits, not its paint. Such a line says so: `// data: the hue's own colour`.
  const typed = stripComments(text.split("\n").filter((line) => !/\/\/ data: \S/.test(line)).join("\n")).match(/#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?|oklch)\(/);
  if (typed) errors.push(`${typed[0]}: a typed colour; use a token`);
  ban(/`/, "build no strings from templates; Paper reads token names from whole strings");

  for (const line of code.match(/^import .*$/gm) ?? []) {
    if (!line.match(IMPORT)) errors.push(`${line}: Paper takes other components only, as import Name from './name.paper.tsx';`);
  }

  // Tokens. A name must be whole: Paper finds the tokens a component uses by
  // reading its strings, so 'var(--ui-' + size + ')' resolves to nothing.
  const colours = new Set();
  for (const [, whole, name] of code.matchAll(/(var\((--ui-[\w-]+)\))|--ui-[\w-]*/g)) {
    if (!whole || name.endsWith("-")) {
      errors.push("a token outside var(--ui-…), or built from parts; write each name whole");
      continue;
    }
    const type = tokenType(name);
    if (!type) errors.push(`${name}: not a token Paper can hold`);
    else if (type === "color") colours.add(name);
    if (/^--ui-(?:stroke-|focus-ring-(?:width|offset)$)/.test(name)) errors.push(`${name}: Paper drops a line whose width is a token; write the number`);
  }
  for (const match of code.matchAll(EDGE)) {
    const value = splitTop(code.slice(match.index + match[0].length).split("\n")[0], ",")[0] ?? "";
    for (const [, name] of value.matchAll(/var\((--ui-[\w-]+)\)/g)) {
      const type = tokenType(name);
      if (type && type !== "color") errors.push(`${match[1]}: ${name} is a ${type}; Paper drops a line whose width is a token`);
    }
  }
  // Shadows are measured in pixels too, and Paper draws those.
  for (const line of code.split("\n")) {
    if (/gradient\(|color-mix\(/.test(line) && !/shadow/i.test(line) && /\dpx|'px'/.test(line)) {
      errors.push(`${line.trim().slice(0, 60)}: Paper drops a gradient with stops in pixels; write them as shares, in %`);
    }
  }
  for (const [, radius] of code.matchAll(/'([^'\n]*radius-[^'\n]*)'/g)) {
    if (/\s\/\s/.test(radius)) errors.push(`${radius.slice(0, 60)}: Paper reads a slash in a radius as two radii and drops it; write * 0.5`);
  }
  // A shadow is mixed from a different role in each scheme, so a `shadow…:` line has no twin.
  const shadows = code.match(/^\s*shadow\w*: '.*',$/gm)?.join("\n") ?? "";
  for (const name of colours) {
    // The media family is the same ink in both schemes: a photograph does not flip with the page.
    if (/^--ui-(?:bg|text-on)-media\b/.test(name)) continue;
    if (shadows.includes(`var(${name})`) && !code.split("\n").some((line) => line.includes(`var(${name})`) && !/^\s*shadow\w*: /.test(line))) continue;
    const twin = name.startsWith("--ui-dark-") ? name.replace("--ui-dark-", "--ui-") : name.replace("--ui-", "--ui-dark-");
    if (!colours.has(twin)) errors.push(`${name}: ${twin} is never used, so one scheme draws the other's colour`);
  }

  // Props, as Paper's panel reads them.
  if ((code.match(/^export\b/gm) ?? []).length !== 1) errors.push("export exactly one thing, the component");
  const signature = code.match(/^export default function \w+\(\{\n([\s\S]*?)\n\}: \{\n([\s\S]*?)\n\}\) \{$/m);
  const hasNoProps = /^export default function \w+\(\) \{$/m.test(code);
  if (!signature && !hasNoProps) errors.push("write it as export default function Name({ … }: { … }) with the prop types inline");
  if (signature) {
    const values = splitTop(signature[1], ",").map((part) => ({ name: part.match(/^\w+/)?.[0], hasDefault: /^\w+\s*=/.test(part), isRest: part.startsWith("...") }));
    const types = splitTop(signature[2], ";").map((part) => part.match(/^(\w+)(\??):\s*([\s\S]+)$/)).filter(Boolean);
    if (values.some((value) => value.isRest)) errors.push("...rest: Paper takes no rest props");
    if (values.map((value) => value.name).join() !== types.map((type) => type[1]).join()) {
      errors.push("the props and their types differ, or are in a different order; the order is the panel's");
    }
    for (const [, name, optional, type] of types) {
      const value = values.find((candidate) => candidate.name === name);
      if (!optional) errors.push(`${name}: every prop is optional in Paper`);
      if (!SLOT.test(type) && !VALUE_TYPE.test(type)) errors.push(`${name}: ${type} is not a type Paper's panel can edit`);
      if (type === "JSX.Element[]" && new RegExp(`\\b${name}\\.\\w`).test(code)) errors.push(`${name}: Paper hands over an emptied slot as null; read (${name} ?? [])`);
      if (value && !value.hasDefault && (name === "children" || !SLOT.test(type))) {
        errors.push(`${name}: ${name === "children" ? "the main content" : "a value prop"} needs a default`);
      }
    }
  }

  // Layer names. They are what a designer sees, and how a re-push finds the ID
  // Paper gave each element.
  for (const { tag, attributes } of elementsOf(code)) {
    if (/^[a-z]/.test(tag) && !SHAPES.has(tag) && !/\blayer-name=/.test(attributes)) errors.push(`<${tag}>: give it a layer-name`);
  }
  return [...new Set(errors)];
}

const SHAPES = new Set(["path", "circle", "rect", "line", "g", "polyline", "polygon", "ellipse"]);

/** Opening tags in order: the tag, its attributes, and where the tag name ends. A `<` after a word is a type argument, and after a quote it is markup in a data URL. */
function elementsOf(code) {
  return [...code.matchAll(/(?<![\w.'"])<([A-Za-z]\w*)/g)].map((match) => {
    const end = match.index + match[0].length;
    let depth = 0;
    let close = end;
    for (; close < code.length; close++) {
      if (code[close] === "{") depth++;
      else if (code[close] === "}") depth--;
      else if (code[close] === ">" && depth === 0) break;
    }
    return { tag: match[1], attributes: code.slice(end, close), end };
  });
}

const ID = /\s\$id=(?:"[^"]*"|\{[^}]*\})/g;

/**
 * The module to push to one Paper file.
 *
 * `ids` maps a source name to its component ID in that file. `current` is what
 * get_jsx_component returns now; its `$id`s are carried over, because the
 * overrides designers made on instances are stored under them. An element is
 * found again by its tag and layer name, then by order.
 */
export function publishSource(text, ids, current) {
  const linked = text.replace(IMPORT, (_, local, name) => {
    if (!ids[name]) throw new Error(`${name} has no component ID in this file; push it first`);
    return `import ${local} from 'paper:components/${ids[name]}';`;
  });
  if (!current) return linked;
  const seen = (elements) => {
    const counts = new Map();
    return elements.map((element) => {
      const key = `${element.tag} ${element.attributes.match(/\blayer-name="([^"]*)"/)?.[1] ?? ""}`;
      counts.set(key, (counts.get(key) ?? 0) + 1);
      return { ...element, key: `${key} ${counts.get(key)}` };
    });
  };
  const known = new Map(seen(elementsOf(current)).map((element) => [element.key, element.attributes.match(ID)?.[0]]));
  let out = linked;
  for (const { key, end } of seen(elementsOf(linked)).reverse()) {
    if (known.get(key)) out = out.slice(0, end) + known.get(key) + out.slice(end);
  }
  return out;
}

/** True when Paper still holds what was pushed, its own `$id`s aside. False means someone edited it there. */
export const isUnedited = (current, pushed) => current.replace(ID, "").trim() === pushed.replace(ID, "").trim();

/** What in the lock no longer matches the sources. */
export function lintLock(lock, sources) {
  const errors = [];
  const byName = new Map(sources.map((source) => [source.name, source]));
  for (const file of lock.files) {
    for (const [name, entry] of Object.entries(file.components)) {
      const source = byName.get(name);
      if (!source) errors.push(`${file.name}: ${name} is published but has no source`);
      else if (hashSource(source.text) !== entry.hash) errors.push(`${file.name}: ${name} changed since it was pushed (${entry.hash}); push it again`);
      else for (const dependency of importsOf(source.text)) {
        if (!file.components[dependency]) errors.push(`${file.name}: ${name} renders ${dependency}, which is not published there`);
      }
    }
  }
  return errors;
}
