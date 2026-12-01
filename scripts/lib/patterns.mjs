// Pattern records (docs/agent-context-plan.md, Step 4): one short Markdown
// record per block and screen, generated from what already exists. Each one
// is a line or two of intent, a JSX skeleton read from a story, a snippet and
// links to the reference page and to a PNG of the same story
// (`pnpm patterns:render`, apps/storybook/render/patterns.render.tsx).
//
// The skeleton keeps element and component names. Props are kept or elided by
// NAME, never by the shape of their value: layout props (`size`,
// `orientation`, `variant`, `xScale`, …) keep their literal value; every other
// prop stays as a slot with its value elided (`label="…"`, `data={…}`), so a
// story's fixture ids and data never reach the record. Handlers, class names,
// styles, keys and refs go. Text becomes `…`. A component passed in a prop
// stays (`trend={<Sparkline … />}`). Branches of a ternary, or of an `if`
// that returns, are shown as alternatives (`{/* or */}`).
//
// Components the story defines itself are inlined, with the children and
// JSX props given at the call site put where the definition renders them,
// so a screen reads as one tree of library parts. Every component left in the
// tree must resolve, through the story's imports, to an export (and, for
// `<Tabs.Tab>`, a part) of a public manifest item; the generator throws
// otherwise.
//
// Dependency-free, like every gate here: the parser below reads only the TSX
// shapes stories use, so `pnpm verify` can run it in a cold clone. The core
// (`patternRecords`) takes file contents rather than reading disk, so the
// site can feed it through `import.meta.glob`; `buildPatterns` reads them
// from a checkout for Node callers. Probes: scripts/lib/patterns.test.mjs.

import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { cleanExample } from "./agent-context.mjs";
import { isPublicItem } from "./site.mjs";

/** Records over this many bytes make the generator throw. */
export const PATTERN_MAX_BYTES = 4 * 1024;

const BLOB = "https://github.com/bydiorama/ui/blob/main";
/**
 * The public site's origin: `site` in apps/site/astro.config.mjs, which a
 * probe in patterns.test.mjs keeps equal to this. Render links are absolute
 * because the CLI's MCP data carries these records away from the site.
 */
export const SITE_ORIGIN = "https://ui.bydiorama.com";
/**
 * Where the site serves a pattern's reference render. `pnpm patterns:render`
 * writes it to apps/site/public/patterns/; check-site-output fails on a
 * record without one, or one without a record.
 */
export const renderPath = name => `/patterns/${name}.png`;

/**
 * Screens have no typed doc, so their intent line lives here until they do.
 * A screen missing from this map makes the generator throw.
 */
const SCREEN_INTENT = {
  "market-intelligence": "An analytics screen: a page title over tabs, each tab a stack of sections that pair stat tiles, chart cards, charts and a table with sparklines.",
};

// ---------------------------------------------------------------------------
// Scanning. Enough of TSX to walk a story: strings, templates, comments,
// regex literals, balanced brackets, and JSX wherever an expression may start.

const isIdStart = c => /[A-Za-z_$]/.test(c ?? "");
const isId = c => /[\w$]/.test(c ?? "");
const fragment = children => ({ type: "element", name: "", attrs: [], children });
/** Between two alternatives: `{/* or *\/}` in a tree, `/* or *\/` in a prop. */
const OR = { type: "or" };

function skipSpace(src, i) {
  for (;;) {
    while (/\s/.test(src[i] ?? "")) i++;
    if (src.startsWith("//", i)) { const end = src.indexOf("\n", i); i = end < 0 ? src.length : end; continue; }
    if (src.startsWith("/*", i)) { i = src.indexOf("*/", i) + 2; continue; }
    return i;
  }
}

/** Past a quoted string; JSX in a template's `${…}` holes goes to `found`. */
function skipString(src, i, found) {
  const quote = src[i++];
  while (i < src.length && src[i] !== quote) {
    if (src[i] === "\\") { i += 2; continue; }
    if (quote === "`" && src.startsWith("${", i)) {
      const hole = scanExpression(src, i + 2, "}");
      for (const entry of hole.jsx) found(entry.node);
      i = hole.end + 1;
      continue;
    }
    i++;
  }
  return i + 1;
}

function skipRegex(src, i) {
  let inClass = false;
  for (i++; i < src.length; i++) {
    if (src[i] === "\\") { i++; continue; }
    if (src[i] === "[") inClass = true;
    else if (src[i] === "]") inClass = false;
    else if (src[i] === "/" && !inClass) break;
  }
  i++;
  while (isId(src[i])) i++;
  return i;
}

/** Characters after which a `<` or `/` starts a value, not an operator. */
const VALUE_START = new Set(["(", "[", "{", ",", "?", ":", "=", "&", "|", "!", ";", "}"]);

/**
 * Scans an expression or statement list up to a closer at depth zero.
 * Returns where it stopped, its raw text and the JSX elements found outside
 * other JSX. Each element records which `return` of this function (not of a
 * nested one) it is in, and which branch of each enclosing ternary, so
 * alternatives can be told from siblings.
 */
function scanExpression(src, start, closers) {
  const jsx = [];
  let i = start, depth = 0, prev = null, prevPrev = null, word = null;
  let returns = 0, returning = null, arrow = false, functionAt = null, ternaryIds = 0;
  const ternaries = []; // open `?` … `:` pairs: { id, depth, branch }
  const bodies = [];    // depths that are the bodies of nested functions
  const found = node => jsx.push({
    node,
    returned: returning ? returning.index : null,
    path: ternaries.map(t => [t.id, t.branch]),
  });
  const endTernaries = below => { while (ternaries.length && ternaries.at(-1).depth >= below) ternaries.pop(); };
  const valueStarts = () =>
    prev === null || word === "return" || (VALUE_START.has(prev) && word === null) || (prev === ">" && prevPrev === "=" && word === null);
  while (i < src.length) {
    const c = src[i];
    if (depth === 0 && closers.includes(c)) break;
    if (src.startsWith("//", i) || src.startsWith("/*", i)) { i = skipSpace(src, i); continue; }
    if (/\s/.test(c)) { i++; continue; }
    const afterArrow = arrow;
    arrow = false;
    if (c === '"' || c === "'" || c === "`") { i = skipString(src, i, found); prevPrev = prev; prev = "a"; word = null; continue; }
    if (c === "/" && valueStarts()) { i = skipRegex(src, i); prevPrev = prev; prev = "a"; word = null; continue; }
    if (c === "<" && valueStarts() && (isIdStart(src[i + 1]) || src[i + 1] === ">")) {
      const [node, end] = parseElement(src, i);
      found(node);
      i = end; prevPrev = prev; prev = ")"; word = null;
      continue;
    }
    if (isIdStart(c) || /\d/.test(c)) {
      let j = i;
      while (isId(src[j]) || (/\d/.test(c) && src[j] === ".")) j++;
      word = src.slice(i, j);
      if (word === "return" && !bodies.length) returning = { index: returns++, depth };
      if (word === "function") functionAt = depth;
      prevPrev = prev; prev = "a";
      i = j;
      continue;
    }
    if (c === "?") {
      if (src[i + 1] === "?" || (src[i + 1] === "." && !/\d/.test(src[i + 2] ?? ""))) { // ?? and ?.
        prevPrev = prev; prev = src[i + 1] === "?" ? "?" : "."; word = null; i += 2;
        continue;
      }
      // `a?: T`, `(a?) =>`, `a?, b` are optional markers in types, not ternaries.
      if (!":),=".includes(src[skipSpace(src, i + 1)])) ternaries.push({ id: ternaryIds++, depth, branch: 0 });
    } else if (c === ":") {
      const open = ternaries.findLast(t => t.depth === depth && t.branch === 0);
      if (open) open.branch = 1;
    } else if (c === "," || c === ";") {
      endTernaries(depth);
      if (c === ";" && returning && depth <= returning.depth) returning = null;
    } else if (c === ">" && prev === "=" && src[i - 1] === "=") arrow = true;
    if ("([{".includes(c)) {
      if (c === "{" && (afterArrow || functionAt === depth)) { bodies.push(depth + 1); functionAt = null; }
      depth++;
    } else if (")]}".includes(c)) {
      if (bodies.at(-1) === depth) bodies.pop();
      endTernaries(depth);
      if (--depth < 0) break;
      if (returning && depth < returning.depth) returning = null;
    }
    prevPrev = prev; prev = c; word = null;
    i++;
  }
  return { end: i, raw: src.slice(start, i), jsx };
}

/** Whether two found elements sit in different branches of one ternary, or in different returns. */
function alternatives(a, b) {
  if (a.returned !== null && b.returned !== null && a.returned !== b.returned) return true;
  const branches = new Map(a.path);
  return b.path.some(([id, branch]) => branches.has(id) && branches.get(id) !== branch);
}

/** Found elements as nodes, with an `or` marker between alternatives. */
function choose(found) {
  return found.flatMap((entry, k) => (k && alternatives(found[k - 1], entry) ? [OR, entry.node] : [entry.node]));
}

/** One JSX element (or fragment) starting at `<`; returns [node, end]. */
function parseElement(src, i) {
  i++;
  let name = "";
  if (src[i] !== ">") {
    const match = /^[A-Za-z_$][\w$.:-]*/.exec(src.slice(i, i + 200));
    name = match[0];
    i += name.length;
    i = skipSpace(src, i);
    if (src[i] === "<") { // type arguments: <Table<Row> …>
      let depth = 0;
      for (; i < src.length; i++) { if (src[i] === "<") depth++; else if (src[i] === ">" && --depth === 0) { i++; break; } }
    }
  }
  const node = { type: "element", name, attrs: [], children: [] };
  for (;;) {
    i = skipSpace(src, i);
    if (src.startsWith("/>", i)) return [node, i + 2];
    if (src[i] === ">") { i++; break; }
    if (src[i] === "{") {
      const spread = scanExpression(src, i + 1, "}");
      node.attrs.push({ kind: "spread", name: "...", raw: spread.raw });
      i = spread.end + 1;
      continue;
    }
    const attr = /^[\w$:.-]+/.exec(src.slice(i, i + 100))?.[0];
    if (!attr) throw Error(`Cannot read a JSX attribute at ${i}: ${src.slice(i, i + 40)}`);
    i = skipSpace(src, i + attr.length);
    if (src[i] !== "=") { node.attrs.push({ kind: "bool", name: attr }); continue; }
    i = skipSpace(src, i + 1);
    if (src[i] === '"' || src[i] === "'") {
      const end = src.indexOf(src[i], i + 1);
      node.attrs.push({ kind: "string", name: attr, text: src.slice(i + 1, end) });
      i = end + 1;
    } else if (src[i] === "{") {
      const value = scanExpression(src, i + 1, "}");
      node.attrs.push({ kind: "expr", name: attr, raw: value.raw.trim(), jsx: choose(value.jsx) });
      i = value.end + 1;
    } else if (src[i] === "<") {
      const [value, end] = parseElement(src, i);
      node.attrs.push({ kind: "expr", name: attr, raw: "<>", jsx: [value] });
      i = end;
    } else throw Error(`Cannot read the value of ${attr} at ${i}`);
  }
  for (;;) {
    if (i >= src.length) throw Error(`Unclosed <${name}>`);
    if (src.startsWith("</", i)) return [node, src.indexOf(">", i) + 1];
    if (src[i] === "<") {
      const [child, end] = parseElement(src, i);
      node.children.push(child);
      i = end;
    } else if (src[i] === "{") {
      const value = scanExpression(src, i + 1, "}");
      const raw = value.raw.trim();
      if (raw && !/^\/\*[\s\S]*\*\/$/.test(raw)) node.children.push({ type: "expr", raw, jsx: choose(value.jsx) });
      i = value.end + 1;
    } else {
      let j = i;
      while (j < src.length && src[j] !== "<" && src[j] !== "{") j++;
      const text = src.slice(i, j).trim();
      if (text) node.children.push({ type: "text", text });
      i = j;
    }
  }
}

/**
 * The JSX a function body returns, or an arrow's expression body is. Every
 * `return` of the function counts (`if (a) return <A />; return <B />;`),
 * shown as alternatives; returns of functions nested in it do not.
 */
function returnedJsx(src, i, what) {
  i = skipSpace(src, i);
  const block = src[i] === "{";
  const scan = block ? scanExpression(src, i + 1, "}") : scanExpression(src, i, ",;}");
  let found = block ? scan.jsx.filter(entry => entry.returned !== null) : scan.jsx;
  if (!found.length) found = scan.jsx.slice(-1);
  if (!found.length) throw Error(`${what} renders no JSX the pattern generator can read`);
  const nodes = choose(found);
  return nodes.length === 1 ? nodes[0] : fragment(nodes);
}

/** From the start of a parameter list to the function's body. */
function bodyAfterParams(src, i) {
  i = skipSpace(src, i);
  if (src[i] === "(") i = scanExpression(src, i + 1, ")").end + 1;
  else while (isId(src[i])) i++;
  // A return type annotation, then `=>` for arrows or `{` for functions.
  for (; i < src.length; i++) {
    if (src.startsWith("=>", i)) return i + 2;
    if (src[i] === "{") return i;
  }
  throw Error("function without a body");
}

/** Components a story file defines at top level, by name, as lazy JSX. */
function localComponents(src, file) {
  const defs = new Map();
  for (const match of src.matchAll(/^(?:export\s+)?function\s+([A-Z][\w$]*)\s*(?:<[^>]*>)?\s*(?=\()/gm)) {
    const at = match.index + match[0].length;
    defs.set(match[1], () => returnedJsx(src, bodyAfterParams(src, at), `${file}: ${match[1]}`));
  }
  for (const match of src.matchAll(/^(?:export\s+)?const\s+([A-Z][\w$]*)\s*(?::[^=\n]+)?=\s*(?=\(|[a-z_$][\w$]*\s*=>)/gm)) {
    const at = match.index + match[0].length;
    defs.set(match[1], () => returnedJsx(src, bodyAfterParams(src, at), `${file}: ${match[1]}`));
  }
  return defs;
}

/** The story the skeleton comes from: Playground when there is one, else the first. */
function storyRender(src, file) {
  const stories = [...src.matchAll(/^export\s+const\s+([A-Z][\w$]*)\s*(?::\s*[\w<>[\]. ]+)?=\s*\{/gm)];
  if (!stories.length) throw Error(`${file}: no story export`);
  const story = stories.find(match => match[1] === "Playground") ?? stories[0];
  const objectEnd = scanExpression(src, story.index + story[0].length, "}").end;
  const at = src.slice(0, objectEnd).indexOf("render:", story.index);
  if (at < 0) throw Error(`${file}: story ${story[1]} has no render function to read a skeleton from`);
  let i = skipSpace(src, at + "render:".length);
  if (src.startsWith("function", i)) {
    i += "function".length;
    i = skipSpace(src, i);
    while (isId(src[i])) i++;
  }
  return { story: story[1], node: returnedJsx(src, bodyAfterParams(src, i), `${file}: story ${story[1]}`) };
}

// ---------------------------------------------------------------------------
// Imports → manifest items and their exports.

/** Local name → { from, name }; `name` is the imported name, "default" or "*". */
function imports(src) {
  const names = new Map();
  for (const match of src.matchAll(/^import\s+(?!type\b)([\s\S]*?)\s+from\s+["']([^"']+)["'];?/gm)) {
    const [, clause, from] = match;
    const named = clause.match(/\{([\s\S]*)\}/)?.[1] ?? "";
    for (const part of clause.replace(/\{[\s\S]*\}/, "").split(",").map(text => text.trim()).filter(Boolean)) {
      const namespace = /^\*\s*as\s+([\w$]+)$/.exec(part);
      names.set(namespace ? namespace[1] : part, { from, name: namespace ? "*" : "default" });
    }
    for (const part of named.split(",")) {
      const spec = part.trim();
      if (!spec || spec.startsWith("type ")) continue;
      const [original, local = original] = spec.split(/\s+as\s+/).map(text => text.trim());
      names.set(local, { from, name: original });
    }
  }
  return names;
}

const stripExtension = path => path.replace(/\.[cm]?[jt]sx?$/, "");

function normalise(path) {
  const out = [];
  for (const part of path.split("/")) {
    if (part === "..") out.pop();
    else if (part && part !== ".") out.push(part);
  }
  return out.join("/");
}

/** The manifest item and file a module specifier in `file` points at, or null. */
function moduleFor(spec, file, manifest) {
  const candidates = [];
  if (spec.startsWith(".")) candidates.push(normalise(`${file.split("/").slice(0, -1).join("/")}/${spec}`));
  else if (spec.startsWith("@/")) candidates.push(`registry/${spec.slice(2)}`, spec.slice(2));
  else return null;
  for (const item of manifest.items) {
    for (const f of item.files) {
      const path = stripExtension(f.path), target = stripExtension(f.target);
      for (const candidate of candidates.map(stripExtension)) {
        if (candidate === path || candidate === target || `${candidate}/index` === path) return { item, path: f.path };
      }
    }
  }
  return null;
}

/**
 * What a module exports, by name, with the parts a compound attaches
 * (`Object.assign(Root, { List, Tab })`, `Root.Part = …`). `opaque` when it
 * re-exports a whole module, so a missing name cannot be ruled out.
 */
function exportsOf(src) {
  const names = new Map();
  for (const m of src.matchAll(/^export\s+(?:declare\s+)?(?:default\s+)?(?:async\s+)?(?:function\*?|const|let|var|class)\s+([\w$]+)/gm)) names.set(m[1], new Set());
  for (const m of src.matchAll(/^export\s+const\s+([\w$]+)\s*=\s*Object\.assign\(\s*[\w$]+\s*,\s*\{([^}]*)\}/gm)) {
    names.set(m[1], new Set(m[2].split(",").map(part => part.split(":")[0].trim()).filter(Boolean)));
  }
  for (const m of src.matchAll(/^([A-Z][\w$]*)\.([A-Z][\w$]*)\s*=/gm)) names.get(m[1])?.add(m[2]);
  for (const m of src.matchAll(/^export\s*\{([^}]*)\}/gm)) {
    for (const part of m[1].split(",")) {
      const [original, alias = original] = part.trim().replace(/^type\s+/, "").split(/\s+as\s+/).map(text => text.trim());
      if (alias) names.set(alias, names.get(original) ?? new Set());
    }
  }
  return { names, opaque: /^export\s+\*/m.test(src), hasDefault: /^export\s+default\b/m.test(src) };
}

// ---------------------------------------------------------------------------
// Rendering the skeleton.

const DROPPED = /^(?:on[A-Z]\w*|className|style|key|ref)$/;
/** Props that set layout or a variant: the only ones whose literal value is kept. */
const LAYOUT_PROPS = new Set([
  "size", "orientation", "variant", "density", "layout", "align", "justify", "side", "placement",
  "position", "xScale", "yScale", "wash", "curve", "isStacked",
]);
const isLayoutProp = name => LAYOUT_PROPS.has(name) || /^(?:min|max)?(?:width|height|Width|Height)$/.test(name);
const LITERAL = /^(?:-?\d+(?:\.\d+)?|true|false)$/;
const LINE = 120;

function componentsIn(node, out = []) {
  if (node.type !== "element") { for (const child of node.jsx ?? []) componentsIn(child, out); return out; }
  if (/^[A-Z]/.test(node.name) || node.name.includes(".")) out.push(node);
  else for (const child of node.children) componentsIn(child, out);
  return out;
}

/** The name a bare `{children}` or `{props.header}` reads, when the call site gave it. */
const slotOf = (raw, slots) => {
  const name = /^(?:props\.)?([A-Za-z_$][\w$]*)$/.exec(raw.trim())?.[1];
  return name && slots.has(name) ? name : null;
};

/** A local component's tree with the call site's children and JSX props put where it renders them. */
function fill(node, slots, placed) {
  if (node.type === "text" || node.type === "or") return node;
  if (node.type === "expr") {
    const slot = slotOf(node.raw, slots);
    if (slot) { placed.add(slot); return fragment(slots.get(slot)); }
    return { ...node, jsx: node.jsx.map(child => fill(child, slots, placed)) };
  }
  return {
    ...node,
    attrs: node.attrs.map(attr => {
      if (attr.kind !== "expr") return attr;
      const slot = slotOf(attr.raw, slots);
      if (slot && slots.get(slot).some(child => child.type === "element")) {
        placed.add(slot);
        return { ...attr, raw: "<>", jsx: slots.get(slot) };
      }
      return { ...attr, jsx: attr.jsx.map(child => fill(child, slots, placed)) };
    }),
    children: node.children.map(child => fill(child, slots, placed)),
  };
}

function makeRenderer({ file, src, manifest, files }) {
  const locals = localComponents(src, file);
  const imported = imports(src);
  const exportCache = new Map();
  const used = new Set();
  const inlining = [];

  const checkExport = ({ item, path }, names, tag) => {
    const source = files[path];
    if (source === undefined) throw Error(`${file}: cannot check <${tag}>: ${path} (${item.name}) was not given to the pattern generator`);
    if (!exportCache.has(path)) exportCache.set(path, exportsOf(source));
    const { names: exported, opaque, hasDefault } = exportCache.get(path);
    const [name, ...parts] = names;
    if (name === "default") { if (hasDefault) return; throw Error(`${file}: <${tag}>: ${path} has no default export`); }
    if (!exported.has(name)) {
      if (opaque) return;
      throw Error(`${file}: <${tag}>: ${path} (${item.name}) exports no ${name}`);
    }
    if (parts.length && (parts.length > 1 || !exported.get(name).has(parts[0]))) {
      throw Error(`${file}: <${tag}>: ${name} in ${path} has no part ${parts.join(".")}`);
    }
  };

  const resolve = element => {
    const [root, ...members] = element.name.split(".");
    if (!members.length && !/^[A-Z]/.test(root)) return null;
    const from = imported.get(root);
    if (from) {
      const target = moduleFor(from.from, file, manifest);
      if (!target) throw Error(`${file}: <${element.name}> comes from "${from.from}", which is not a manifest item`);
      if (!isPublicItem(target.item)) throw Error(`${file}: <${element.name}> comes from ${target.item.name}, which is not a public item and has no card to link`);
      const names = from.name === "*" ? members : [from.name, ...members];
      if (!names.length) throw Error(`${file}: <${element.name}> renders a namespace import`);
      checkExport(target, names, element.name);
      used.add(target.item.name);
      return target.item.name;
    }
    if (locals.has(root) && !members.length) return "local";
    throw Error(`${file}: <${element.name}> is neither imported from a manifest item nor defined in the story`);
  };

  const attribute = attr => {
    if (attr.kind === "spread" || DROPPED.test(attr.name)) return null;
    if (attr.kind === "bool") return attr.name;
    if (attr.kind === "string") return isLayoutProp(attr.name) ? `${attr.name}="${attr.text}"` : `${attr.name}="…"`;
    const raw = attr.raw;
    if (LITERAL.test(raw)) return isLayoutProp(attr.name) || raw === "true" || raw === "false" ? `${attr.name}={${raw}}` : `${attr.name}={…}`;
    if (/^"[^"]*"$|^'[^']*'$/.test(raw)) return attribute({ kind: "string", name: attr.name, text: raw.slice(1, -1) });
    // Data, state and formatting keep their slot; a built string is still text.
    if (!attr.jsx.some(node => componentsIn(node).length)) return /^`[\s\S]*`$/.test(raw) ? `${attr.name}="…"` : `${attr.name}={…}`;
    const inline = attr.jsx.map(node => (node.type === "or" ? "/* or */" : componentsIn(node).map(line).join(" "))).filter(Boolean).join(" ");
    const pure = attr.jsx.length === 1 && /^\(?\s*</.test(raw) && /\/?>\s*\)?$/.test(raw);
    return pure ? `${attr.name}={${inline}}` : `${attr.name}={… ${inline} …}`;
  };

  /** One element on one line, for JSX inside a prop. */
  const line = element => lines(element, 0).map(text => text.trim()).join(" ").replace(/> </g, "><");

  /**
   * Renders a story-local component inside its definition, with the call
   * site's children and JSX props in its slots. What the call site passes and
   * the definition never renders is still resolved, so an unknown tag throws
   * and a real part is still counted.
   */
  const withLocal = (element, render) => {
    if (inlining.length > 24) throw Error(`${file}: inlining ${inlining.join(" > ")} does not end; does <${element.name}> render itself?`);
    inlining.push(element.name);
    try {
      const slots = new Map([["children", element.children]]);
      for (const attr of element.attrs) if (attr.kind === "expr" && attr.jsx.length) slots.set(attr.name, attr.jsx);
      const placed = new Set();
      const node = fill(locals.get(element.name)(), slots, placed);
      for (const [name, nodes] of slots) if (!placed.has(name)) units(nodes, 0);
      return render(node);
    } finally {
      inlining.pop();
    }
  };

  /** Child units: each an array of lines, or "…" for text. */
  const units = (children, depth) => {
    const out = [];
    const push = unit => {
      if (unit === "…" && out.at(-1) === "…") return;
      out.push(unit);
    };
    for (const child of children) {
      if (child.type === "text") push("…");
      else if (child.type === "or") push([`${"  ".repeat(depth)}{/* or */}`]);
      else if (child.type === "expr") {
        if (child.jsx.length) for (const unit of units(child.jsx, depth)) push(unit);
        else push("…");
      } else if (child.name === "") for (const unit of units(child.children, depth)) push(unit);
      else if (resolve(child) === "local") for (const unit of withLocal(child, node => units([node], depth))) push(unit);
      else push(lines(child, depth));
    }
    // Identical neighbours collapse to one, with a count.
    const collapsed = [];
    for (let k = 0; k < out.length; k++) {
      let n = 1;
      while (k + n < out.length && JSON.stringify(out[k + n]) === JSON.stringify(out[k])) n++;
      collapsed.push(out[k]);
      if (n > 1) collapsed.push([`${"  ".repeat(depth)}{/* ${n} in all, as above */}`]);
      k += n - 1;
    }
    return collapsed;
  };

  function lines(element, depth) {
    const pad = "  ".repeat(depth);
    if (element.name === "") return units(element.children, depth).flatMap(unit => unit === "…" ? [`${pad}…`] : unit);
    if (resolve(element) === "local") return withLocal(element, node => lines(node, depth));
    const attrs = element.attrs.map(attribute).filter(Boolean);
    const children = units(element.children, depth + 1);
    const close = children.length ? ">" : " />";
    const open = `${pad}<${element.name}${attrs.map(a => ` ${a}`).join("")}${close}`;
    // A long tag wraps its props, packed into lines of up to LINE characters.
    const packed = [];
    for (const a of attrs) {
      if (packed.length && `${packed.at(-1)} ${a}`.length <= LINE) packed[packed.length - 1] += ` ${a}`;
      else packed.push(`${pad}  ${a}`);
    }
    const head = open.length > LINE && attrs.length > 1 ? [`${pad}<${element.name}`, ...packed, `${pad}${close.trim()}`] : [open];
    if (!children.length) return head;
    if (children.length === 1 && children[0] === "…" && head.length === 1) return [`${open}…</${element.name}>`];
    // Small leaves stay on one line: <div><h2>…</h2><p>…</p></div>.
    const flat = `${open}${children.map(unit => unit === "…" ? "…" : unit.length === 1 ? unit[0].trim() : "\n").join("")}</${element.name}>`;
    if (head.length === 1 && !flat.includes("\n") && !flat.includes("{/*") && flat.length <= LINE) return [flat];
    return [...head, ...children.flatMap(unit => unit === "…" ? [`${pad}  …`] : unit), `${pad}</${element.name}>`];
  }

  return { lines: node => lines(node, 0), used };
}

/**
 * The skeleton of a story file, and the manifest items it uses. `files` maps
 * repo-relative paths to contents and must hold the source of every item the
 * story renders, so its exports and parts can be checked.
 */
export function skeleton(src, file, manifest, files = {}) {
  const { story, node } = storyRender(src, file);
  const renderer = makeRenderer({ file, src, manifest, files });
  const text = renderer.lines(node).join("\n");
  return { story, text, uses: [...renderer.used].sort() };
}

// ---------------------------------------------------------------------------
// Records.

const docField = (src, key) => {
  const match = new RegExp(`\\b${key}:\\s*("(?:[^"\\\\]|\\\\.)*")`).exec(src);
  return match ? JSON.parse(match[1]) : null;
};
const firstSentence = text => (text.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? text).replace(/`/g, "");

/** Site-only classes (apps/site/src/styles/site.css) out of a site example; the cards' cleaner does it. */
export const stripSiteClasses = cleanExample;

/**
 * The pattern sources in a set of files: every block with a story, and
 * every screen. `files` maps repo-relative paths to their contents.
 */
function sources(files) {
  const found = [];
  for (const path of Object.keys(files).sort()) {
    const match = path.match(/^registry\/(blocks|screens)\/([^/]+)\/\2\.stories\.tsx$/);
    if (match) found.push({ kind: match[1] === "blocks" ? "block" : "screen", name: match[2], story: path });
  }
  return found;
}

/**
 * Every pattern record.
 *
 * @param options.manifest the parsed ui.manifest.json
 * @param options.files repo-relative path → contents, holding each block's and
 *   screen's `*.stories.tsx`, each block's `*.doc.ts` and the source of every
 *   item a story renders
 * @param options.example the site example for a block, by item name
 * @param options.install the install command for one or more space-separated item names
 */
export function patternRecords({ manifest, files, example = () => "", install = names => `npx @bydiorama/ui add ${names}` }) {
  for (const item of manifest.items) {
    const story = `registry/blocks/${item.name}/${item.name}.stories.tsx`;
    if (item.type === "block" && !(story in files)) throw Error(`block ${item.name} has no story at ${story} to read a skeleton from`);
  }
  const records = [];
  for (const source of sources(files)) {
    const { name, kind } = source;
    const { story, text, uses } = skeleton(files[source.story], source.story, manifest, files);
    let title, intent, links, snippet;
    if (kind === "block") {
      const item = manifest.items.find(entry => entry.name === name);
      if (!item) throw Error(`block ${name} is not in the manifest`);
      if (!isPublicItem(item)) throw Error(`block ${name} is ${item.status}, not public, so it has no reference page to link`);
      const doc = files[`registry/blocks/${name}/${name}.doc.ts`];
      if (!doc) throw Error(`block ${name} has no typed doc`);
      title = docField(doc, "name") ?? name;
      intent = [docField(doc, "lead"), firstSentence(docField(doc, "summary") ?? "")].filter(Boolean).join(" ");
      links = [`Reference: /components/${name}/ (Markdown: /components/${name}.md)`];
      const code = example(name) ? cleanExample(example(name)) : "";
      // The example may use other items (a Button beside the block): install them too.
      const items = [name];
      for (const { from } of imports(code).values()) {
        if (!from.startsWith("@/")) continue;
        const target = moduleFor(from, `apps/site/src/examples/${name}.tsx`, manifest);
        if (!target) throw Error(`the ${name} example imports "${from}", which is not a manifest item`);
        if (!items.includes(target.item.name)) items.push(target.item.name);
      }
      snippet = [`\`\`\`sh\n${install(items.join(" "))}\n\`\`\``, ...(code ? [`\`\`\`tsx\n${code}\n\`\`\``] : [])];
    } else {
      intent = SCREEN_INTENT[name];
      if (!intent) throw Error(`screen ${name} has no intent line; add one to SCREEN_INTENT in scripts/lib/patterns.mjs`);
      title = files[source.story].match(/title:\s*"Screens\/([^"]+)"/)?.[1] ?? name;
      // A screen is a story, not an item: no reference page, so its source is the reference.
      links = [`Reference: ${BLOB}/${source.story}`];
      snippet = [`\`\`\`sh\n${install(uses.join(" "))}\n\`\`\``];
    }
    const markdown = [
      `# ${title}`,
      `${kind === "block" ? "Block" : "Screen"}. ${intent}`,
      // A picture for vision-capable models and the eval's reference, not an instruction.
      [...links, `Reference render: ${SITE_ORIGIN}${renderPath(name)} (the ${story} story, light scheme, theme zero)`, `Parts: ${uses.map(item => `[${item}](/components/${item}.card.md)`).join(", ")}`].join("\n"),
      "## Skeleton",
      `From the ${story} story. Text and prop values are elided as …, except layout props; handlers and class names are dropped.`,
      `\`\`\`tsx\n${text}\n\`\`\``,
      "## Snippet",
      ...snippet,
    ].join("\n\n") + "\n";
    const bytes = new TextEncoder().encode(markdown).length;
    if (bytes > PATTERN_MAX_BYTES) throw Error(`pattern ${name} is ${bytes} B, over the ${PATTERN_MAX_BYTES} B cap`);
    records.push({ name, kind, title, intent, uses, story, markdown });
  }
  return records;
}

/** The files `patternRecords` reads, from a checkout at `root`. */
export function readPatternFiles(root, manifest = JSON.parse(readFileSync(join(root, "ui.manifest.json"), "utf8"))) {
  const files = {};
  const read = path => { if (existsSync(join(root, path))) files[path] = readFileSync(join(root, path), "utf8"); };
  for (const kind of ["blocks", "screens"]) {
    const dir = join(root, "registry", kind);
    if (!existsSync(dir)) continue;
    for (const name of readdirSync(dir)) for (const suffix of [".stories.tsx", ".doc.ts"]) read(`registry/${kind}/${name}/${name}${suffix}`);
  }
  // Item sources, so each rendered component's export and parts can be checked.
  for (const item of manifest.items) {
    for (const { path } of item.files) if (/\.[cm]?[jt]sx?$/.test(path) && !/\.doc\.ts$/.test(path)) read(path);
  }
  return files;
}

/**
 * Every record, read from a checkout. For the MCP data: map each record to
 * `{ name, kind, title, intent, markdown }`.
 */
export function buildPatterns(root, { install } = {}) {
  const manifest = JSON.parse(readFileSync(join(root, "ui.manifest.json"), "utf8"));
  const example = name => {
    const path = join(root, "apps/site/src/examples", `${name}.tsx`);
    return existsSync(path) ? readFileSync(path, "utf8") : "";
  };
  return patternRecords({ manifest, files: readPatternFiles(root, manifest), example, ...(install ? { install } : {}) });
}
