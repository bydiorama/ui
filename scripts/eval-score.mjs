#!/usr/bin/env node
// Score a directory of TSX that a model wrote against this design system.
//
// This is the code-setting pack of the agent-context evals (docs/agent-context-plan.md,
// Step 0; evals/README.md). It is a deviation counter, like the Paper score:
// lower is better, and a step is kept when the median falls. It reads files; it
// never edits them.
//
//   node --experimental-strip-types scripts/eval-score.mjs <output-dir> [--json] [--type-check]
//
// Five counted deviations. The unit is one point per DISTINCT finding per file,
// in every column: the same class, the same prop value, the same colour or the
// same import repeated in one file scores once. That is how the repo's gates read
// classes (a Set), and it keeps a long table from scoring worse than a short one.
//
//   imports    an `@/ui/*`, `@/lib/*`, `@/hooks/*` or `@/components/blocks/*` import
//              that is not a file target of any item in ui.manifest.json, or a
//              design-system import written in another form: the shadcn alias
//              `@/components/ui/*` or the package form `@bydiorama/*`. Those
//              aliases are still prop-checked as if written `@/ui/*`.
//   props      a literal string given to a registry component's prop whose type
//              in the item's .doc.ts is a string-literal union that does not
//              contain it (`<Button variant="solid">`). Other prop types are
//              skipped; so are dotted parts (`Select.Item`), which a doc's
//              `props` does not describe.
//   utilities  a Tailwind utility that resolves to no theme variable
//              (`bg-blue-500`, `text-sm`, `text-brand`): the check-utilities rule
//   strokes    a literal border / ring / outline / divide width: check-strokes
//   hex        a raw #rgb / #rrggbb colour in a string
//
// Optional `--type-check` runs the TypeScript compiler over the directory with
// this repo's path aliases and reports the error count as a sixth column that is
// NOT added to the total (a type error is not a design-system deviation, and a
// model that wrote valid TSX against a missing dependency is not penalised
// twice). It needs `typescript`, which the repo already has.
//
// The utility and stroke rules are the same ones the repo gates apply to the
// registry. `check-utilities.mjs` and `check-strokes.mjs` run on import and keep
// their tables private, so the namespace table below is a COPY, kept honest by
// the self-check in evals/README.md ("Scorer drift"): run the scorer over
// `registry/ui` and it must report zero utilities and zero strokes. The class
// reading itself is imported from scripts/lib/classes.mjs, not copied.

import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, MANIFEST_PATH } from "./lib/manifest.mjs";
import { classesIn, stripComments } from "./lib/classes.mjs";

// Loading a .doc.ts through Node's type stripping prints a module-type notice
// for files whose package has no "type". It is not about the code scored here.
const emitWarning = process.emitWarning;
process.emitWarning = (warning, ...rest) => {
  if (String(warning).includes("Module type of file")) return;
  return emitWarning.call(process, warning, ...rest);
};

const args = process.argv.slice(2);
const flags = new Set(args.filter((a) => a.startsWith("--")));
const [target] = args.filter((a) => !a.startsWith("--"));
if (!target || [...flags].some((f) => !["--json", "--type-check"].includes(f))) {
  console.error("usage: eval-score.mjs <output-dir> [--json] [--type-check]");
  process.exit(2);
}
const DIR = resolve(target);
if (!existsSync(DIR) || !statSync(DIR).isDirectory()) {
  console.error(`eval-score: not a directory: ${target}`);
  process.exit(2);
}

/* ---------------------------------------------------------------- theme */

const { toTailwindTheme, TYPE_ROLES, STEPPED_ROLES } = await import(
  pathToFileURL(join(ROOT, "packages/tokens/src/index.ts")).href
);

const TYPE_SIZE_NAMES = [
  ...Object.keys(TYPE_ROLES).map((t) => t.replace(/^--ui-text-/, "")),
  ...Object.keys(STEPPED_ROLES),
];
const TYPE_SIZE = new RegExp(`^text-(${TYPE_SIZE_NAMES.join("|")})$`);

const declared = new Set(
  [...toTailwindTheme().matchAll(/^\s*(--[\w-]+):/gm)].map((m) => m[1]),
);

const widthNames = (ns) =>
  [...declared].filter((k) => k.startsWith(ns)).map((k) => k.slice(ns.length)).join("|") || "(?!)";

// Mirrors NAMESPACES in check-utilities.mjs: first match wins, and the order
// is load-bearing (see the comments there before reordering anything).
const NAMESPACES = [
  [new RegExp(`^border(?:-[xytrbles])?-(${widthNames("--border-width-")})$`), "--border-width-"],
  [new RegExp(`^ring-(${widthNames("--ring-width-")})$`), "--ring-width-"],
  [new RegExp(`^outline-(${widthNames("--outline-width-")})$`), "--outline-width-"],
  [/^-?outline-offset-([a-z][\w-]*)$/, "--outline-offset-"],
  [/^bg-(?!linear\b|linear-|radial\b|radial-|conic\b|conic-|gradient-|(?:no-)?repeat(?:-(?:x|y|round|space))?$)(.+)$/, "--color-"],
  [/^(?:from|via|to)-(.+)$/, "--color-"],
  [/^(?:fill|stroke)-(.+)$/, "--color-"],
  [/^text-ink-(.+)$/, "--color-ink-"],
  [TYPE_SIZE, "--text-"],
  [/^ring-(.+)$/, "--color-"],
  [/^border-spacing-(.+)$/, "--spacing-"],
  [/^border-(?![xytrbles]$)(?![xytrbles]-\d)(?:[xytrbles]-)?([a-z][\w-]*)$/, "--color-"],
  [/^outline-(?!offset-|solid|dashed|dotted|double)(.+)$/, "--color-"],
  [
    /^(?:gap-x|gap-y|gap|p|px|py|pt|pb|pl|pr|ps|pe|m|mx|my|mt|mb|ml|mr|ms|me|space-x|space-y|size|w|h|min-w|min-h|max-w|max-h|inset-x|inset-y|inset|top|bottom|left|right|start|end|translate-x|translate-y|scroll-m|scroll-p)-(.+)$/,
    "--spacing-",
  ],
  [/^rounded(?:-(?:[trbl]{1,2}|[se]{1,2}))?-(.+)$/, "--radius-"],
  [/^shadow-(.+)$/, "--shadow-"],
  [/^font-(body|display)$/, "--font-"],
  [/^font-(thin|light|regular|book|normal|medium|semibold|bold|black)$/, "--font-weight-"],
  [/^leading-(.+)$/, "--leading-"],
  [/^tracking-(.+)$/, "--tracking-"],
  [/^text-([a-z][\w-]*)$/, "--color-"],
];

const BUILTIN = new Set([
  "transparent", "current", "inherit", "initial", "unset", "none", "auto",
  "full", "px", "screen", "fit", "min", "max", "offset", "inset", "hidden",
  "solid", "dashed", "dotted", "double", "collapse", "separate",
  "left", "center", "right", "justify", "start", "end",
  "wrap", "nowrap", "balance", "pretty", "ellipsis", "clip",
]);

// `max-w-md` is the container scale in stock Tailwind and a 12px spacing step here.
const SIZING = /^(?:size|w|min-w|max-w)-(.+)$/;
const SPACING_STEPS = new Set(["xs", "sm", "md", "lg", "xl", "2xl", "3xl", "4xl"]);

/** The message for an unresolved utility, or null when it resolves. */
function utilityProblem(rawCls) {
  const cls = rawCls.startsWith("-") ? rawCls.slice(1) : rawCls;
  if (cls.includes("[") || cls.includes("(")) return null;
  const sizing = cls.match(SIZING);
  if (sizing && SPACING_STEPS.has(sizing[1])) {
    return `\`${rawCls}\` is the spacing step --ui-space-${sizing[1]}, not a width`;
  }
  for (const [pattern, namespace] of NAMESPACES) {
    const match = cls.match(pattern);
    if (!match) continue;
    const key = match[1].replace(/\/\d+(\.\d+)?$/, "");
    if (BUILTIN.has(key) || /^\d/.test(key)) return null;
    if (declared.has(namespace + key)) return null;
    const hint = /^text-(?:xs|sm|base|lg|\d?xl)$/.test(cls) ? " (a stock Tailwind size; use a text-body-* or text-title-* role)" : "";
    return `\`${rawCls}\` needs ${namespace}${key}${hint}`;
  }
  return null;
}

// check-strokes.mjs LITERAL_WIDTH. Zero is allowed.
const LITERAL_WIDTH =
  /^-?(?:border(?:-[xytrbles])?|divide-[xy]|ring-offset|ring|inset-ring|outline)-(?:(\d+(?:\.\d+)?)|\[(?:length:)?([\d.][^\]]*|thin|medium|thick)\]|\(length:[^)]+\))$/;

/* ------------------------------------------------------------- manifest */

const manifest = JSON.parse(readFileSync(MANIFEST_PATH, "utf8"));

/** `@/ui/button`-style specifiers a consumer may import, from the file targets. */
const importable = new Set();
/** `@/ui/button` → the item, for the prop check. */
const uiItems = new Map();
for (const item of manifest.items) {
  for (const f of item.files ?? []) {
    if (!/\.tsx?$/.test(f.target) || /\.doc\.ts$/.test(f.target)) continue;
    const spec = `@/${f.target.replace(/\.tsx?$/, "")}`;
    importable.add(spec);
    if (item.type === "ui") uiItems.set(spec, item);
  }
}
const OWNED = /^@\/(?:ui|lib|hooks|components\/blocks)\//;

/**
 * Other spellings of an item a model reaches for: the shadcn alias and the
 * package name. They map to the `@/ui/*` form the prompts ask for, so the prop
 * check still runs on them; the import itself is scored as a deviation.
 */
const ALIAS = /^@\/components\/ui\/([^"']+)$|^@bydiorama\/ui\/([^"']+)$/;
const canonical = (spec) => {
  const m = spec.match(ALIAS);
  return m ? `@/ui/${m[1] ?? m[2]}` : spec;
};

const docCache = new Map();
/** { name, props: {prop: Set<string>} } for an item, or null when it has no doc. */
async function docFor(item) {
  if (docCache.has(item.name)) return docCache.get(item.name);
  let out = null;
  if (item.docs) {
    try {
      const mod = await import(pathToFileURL(join(ROOT, item.docs)).href);
      const doc = Object.values(mod).find((v) => v && typeof v === "object" && v.props);
      if (doc) out = { name: doc.name, props: unionProps(doc.props) };
    } catch {
      out = null;
    }
  }
  docCache.set(item.name, out);
  return out;
}

/** Props whose doc type is nothing but string literals (and optionally undefined/null). */
function unionProps(props) {
  const out = {};
  for (const [name, p] of Object.entries(props ?? {})) {
    if (typeof p?.type !== "string") continue;
    const parts = p.type.split("|").map((s) => s.trim()).filter((s) => !/^(?:undefined|null)$/.test(s));
    const values = parts.map((s) => s.match(/^"([^"]*)"$|^'([^']*)'$/)).map((m) => m && (m[1] ?? m[2]));
    if (values.length && values.every((v) => v !== null && v !== undefined)) out[name] = new Set(values);
  }
  return out;
}

/* -------------------------------------------------------------- scanning */

function* walk(dir) {
  for (const entry of readdirSync(dir).sort()) {
    if (entry === "node_modules" || entry.startsWith(".")) continue;
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) yield* walk(full);
    else if (/\.(?:tsx?|jsx?)$/.test(entry) && !/\.d\.ts$/.test(entry)) yield full;
  }
}

const IMPORT_FROM = /\b(?:import|export)\b[^"'`;]*?\bfrom\s*["']([^"']+)["']|\bimport\s*["']([^"']+)["']|\bimport\(\s*["']([^"']+)["']\s*\)/g;

function importsOf(source) {
  const found = new Set();
  for (const m of source.matchAll(IMPORT_FROM)) {
    const spec = m[1] ?? m[2] ?? m[3];
    const canon = canonical(spec);
    if (canon !== spec) {
      found.add(
        importable.has(canon)
          ? `\`${spec}\` is not the import form to use; write \`${canon}\``
          : `\`${spec}\` is not an item in ui.manifest.json`,
      );
    } else if (/^@bydiorama\//.test(spec)) {
      found.add(`\`${spec}\` is not an import form for this library; write \`@/ui/<item>\``);
    } else if (OWNED.test(spec) && !importable.has(spec)) {
      found.add(`\`${spec}\` is not an item in ui.manifest.json`);
    }
  }
  return [...found];
}

/** Named imports from `@/ui/*`: local name → { item, imported }. */
function uiImports(source) {
  const out = new Map();
  for (const m of source.matchAll(
    /\bimport\s+(?:type\s+)?\{([^}]*)\}\s*from\s*["'](@\/ui\/[^"']+|@\/components\/ui\/[^"']+|@bydiorama\/ui\/[^"']+)["']/g,
  )) {
    const item = uiItems.get(canonical(m[2]));
    if (!item) continue;
    for (const part of m[1].split(",")) {
      const [imported, local] = part.trim().replace(/^type\s+/, "").split(/\s+as\s+/);
      if (imported) out.set((local ?? imported).trim(), { item, imported: imported.trim() });
    }
  }
  return out;
}

/** Read `key="x"` / `key={"x"}` attributes of the JSX tag whose name ends at `i`. */
function* attributesAt(src, i) {
  let depth = 0;
  while (i < src.length) {
    const c = src[i];
    if (depth === 0 && (c === ">" || (c === "/" && src[i + 1] === ">"))) return;
    if (c === "{") {
      depth++;
      i++;
      continue;
    }
    if (c === "}") {
      depth--;
      i++;
      continue;
    }
    if (depth > 0) {
      // Inside an expression: skip strings so a `}` or `>` in one cannot end it.
      if (c === '"' || c === "'" || c === "`") {
        const end = src.indexOf(c, i + 1);
        i = end < 0 ? src.length : end + 1;
        continue;
      }
      i++;
      continue;
    }
    const m = /^([A-Za-z_][\w-]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|\{\s*(?:"([^"\n]*)"|'([^'\n]*)'|`([^`$\n]*)`)\s*\})/.exec(
      src.slice(i, i + 400),
    );
    if (m) {
      yield { name: m[1], value: m[2] ?? m[3] ?? m[4] ?? m[5] ?? m[6] };
      i += m[0].length;
      continue;
    }
    // An attribute whose value is not a plain literal: step past the name, and
    // let the `{` branch above swallow an expression value.
    const bare = /^[A-Za-z_][\w-]*/.exec(src.slice(i, i + 200));
    i += bare ? bare[0].length : 1;
  }
}

async function propProblems(source) {
  const imports = uiImports(source);
  const found = new Set();
  let checked = 0;
  for (const [local, { item, imported }] of imports) {
    const doc = await docFor(item);
    if (!doc || doc.name !== imported) continue;
    const tag = new RegExp(`<${local}(?=[\\s/>])`, "g");
    for (const m of source.matchAll(tag)) {
      for (const { name, value } of attributesAt(source, m.index + m[0].length)) {
        const allowed = doc.props[name];
        if (!allowed) continue;
        checked++;
        if (!allowed.has(value)) {
          found.add(`<${local} ${name}="${value}"> — ${name} is ${[...allowed].map((v) => `"${v}"`).join(" | ")}`);
        }
      }
    }
  }
  return { found: [...found], checked };
}

// A hex colour that is a colour, not an anchor or a ticket number.
const HEX = /#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})(?![\w-])/g;
const ANCHOR_CONTEXT = /(?:\bhref|\bto|\bid|\bfor|\bhtmlFor|\bsrc|aria-[a-z]+|\bform)\s*=\s*\{?\s*["'`]?$/;

function hexOf(source) {
  const code = stripComments(source);
  const found = new Set();
  for (const m of code.matchAll(HEX)) {
    const before = code.slice(Math.max(0, m.index - 40), m.index);
    if (/\w$/.test(before) || ANCHOR_CONTEXT.test(before)) continue;
    // "Issue #123": a bare 3-4 digit number after a space is a number.
    if (/\s$/.test(before) && /^#\d+$/.test(m[0]) && m[0].length <= 5) continue;
    // Only inside a string: an odd count of quote characters before it on the line.
    const line = code.slice(code.lastIndexOf("\n", m.index) + 1, m.index);
    const quotes = (line.match(/["'`]/g) ?? []).length;
    if (quotes % 2 === 0 && !/\[$/.test(before)) continue;
    found.add(`\`${m[0].toLowerCase()}\` is a raw colour; use a colour token`);
  }
  return [...found];
}

async function scoreFile(file) {
  const raw = readFileSync(file, "utf8");
  // Comments are not code: a note saying `<Button variant="solid">` is wrong
  // must not score. classesIn and hexOf strip them too.
  const source = stripComments(raw);
  const classes = classesIn(raw);
  const utilities = [];
  const strokes = [];
  for (const cls of classes) {
    const width = cls.match(LITERAL_WIDTH);
    if (width) {
      const value = width[1] ?? width[2];
      if (value !== undefined && !/^0(?:px)?$/.test(value)) {
        strokes.push(`\`${cls}\` is a literal stroke width; use border / border-hairline / border-thick`);
      }
      continue;
    }
    const problem = utilityProblem(cls);
    if (problem) utilities.push(problem);
  }
  const { found: props, checked } = await propProblems(source);
  const result = {
    file: relative(DIR, file).split(sep).join("/"),
    imports: importsOf(source),
    props,
    utilities,
    strokes,
    hex: hexOf(raw),
    propsChecked: checked,
  };
  result.total = result.imports.length + props.length + utilities.length + strokes.length + result.hex.length;
  return result;
}

/* ----------------------------------------------------------- type check */

async function typeCheck(files) {
  let ts;
  try {
    ts = (await import(pathToFileURL(join(ROOT, "node_modules/typescript/lib/typescript.js")).href)).default;
  } catch {
    return { error: "typescript is not installed in this repo (run pnpm install)" };
  }
  const read = ts.readConfigFile(join(ROOT, "tsconfig.json"), ts.sys.readFile);
  const parsed = ts.parseJsonConfigFileContent(read.config, ts.sys, ROOT);
  const options = { ...parsed.options, noEmit: true };
  // tsconfig maps only some items explicitly; the `@/ui/*` wildcard resolves
  // the rest to a folder with no index, so a real item (`@/ui/switch`) would
  // report "Cannot find module". Map every importable file from the manifest,
  // the way a consumer's install lays them out, then let tsconfig fill in the
  // rest (tokens, the wildcard that makes an invented item an error).
  const manifestPaths = {};
  for (const item of manifest.items) {
    for (const f of item.files ?? []) {
      if (!/\.tsx?$/.test(f.target) || /\.doc\.ts$/.test(f.target)) continue;
      manifestPaths[`@/${f.target.replace(/\.tsx?$/, "")}`] = [join(ROOT, f.path)];
    }
  }
  // A directory outside the repo cannot see react or griddy-icons by walking
  // up from the file; point bare specifiers at the repo's node_modules.
  options.paths = {
    ...(options.paths ?? {}),
    ...manifestPaths,
    "*": ["node_modules/@types/*", "node_modules/*"],
  };
  options.pathsBasePath = options.pathsBasePath ?? ROOT;
  const program = ts.createProgram(files, options);
  const mine = new Set(files.map((f) => resolve(f)));
  const errors = ts
    .getPreEmitDiagnostics(program)
    .filter((d) => d.category === ts.DiagnosticCategory.Error && d.file && mine.has(resolve(d.file.fileName)))
    .map((d) => {
      const { line } = d.file.getLineAndCharacterOfPosition(d.start ?? 0);
      const file = relative(DIR, d.file.fileName).split(sep).join("/");
      return { file, line: line + 1, message: ts.flattenDiagnosticMessageText(d.messageText, " ").split("\n")[0] };
    });
  return { errors };
}

/* ---------------------------------------------------------------- report */

const files = [...walk(DIR)];
if (!files.length) {
  console.error(`eval-score: no .ts/.tsx files under ${target}`);
  process.exit(2);
}

const results = [];
for (const file of files) results.push(await scoreFile(file));

const CATEGORIES = ["imports", "props", "utilities", "strokes", "hex"];
let typeResult = null;
if (flags.has("--type-check")) {
  typeResult = await typeCheck(files);
  if (!typeResult.error) {
    for (const r of results) r.typeErrors = typeResult.errors.filter((e) => e.file === r.file);
  }
}

const totals = Object.fromEntries(CATEGORIES.map((c) => [c, results.reduce((n, r) => n + r[c].length, 0)]));
totals.total = results.reduce((n, r) => n + r.total, 0);
totals.propsChecked = results.reduce((n, r) => n + r.propsChecked, 0);
if (typeResult && !typeResult.error) totals.typeErrors = typeResult.errors.length;

if (flags.has("--json")) {
  const out = {
    dir: target,
    files: results.map(({ propsChecked, ...r }) => ({ ...r, typeErrors: r.typeErrors?.length })),
    totals,
  };
  if (typeResult) {
    out.typeCheck = typeResult.error ? { error: typeResult.error } : { errors: typeResult.errors };
  }
  for (const f of out.files) if (f.typeErrors === undefined) delete f.typeErrors;
  // No process.exit here: exiting right after a large write to a pipe truncates it.
  console.log(JSON.stringify(out, null, 2));
} else {

  const withTypes = typeResult && !typeResult.error;
  const head = ["File", ...CATEGORIES, ...(withTypes ? ["types"] : []), "Total"];
  const row = (cells) => `| ${cells.join(" | ")} |`;
  const lines = [
    `# Score: ${target}`,
    "",
    row(head),
    row(head.map((h, i) => (i === 0 ? "---" : "---:"))),
    ...results.map((r) =>
      row([
        `\`${r.file}\``,
        ...CATEGORIES.map((c) => r[c].length),
        ...(withTypes ? [r.typeErrors.length] : []),
        r.total,
      ]),
    ),
    row([
      "**All**",
      ...CATEGORIES.map((c) => `**${totals[c]}**`),
      ...(withTypes ? [`**${totals.typeErrors}**`] : []),
      `**${totals.total}**`,
    ]),
    "",
    `${results.length} file(s). ${totals.propsChecked} string-literal prop value(s) checked against their docs.`,
    ...(withTypes ? ["Type errors are reported but not added to Total."] : []),
    ...(typeResult?.error ? [`Type check skipped: ${typeResult.error}.`] : []),
  ];

  const detail = [];
  for (const r of results) {
    for (const c of CATEGORIES) for (const msg of r[c]) detail.push(`- \`${r.file}\` ${c}: ${msg}`);
    for (const e of r.typeErrors ?? []) detail.push(`- \`${r.file}:${e.line}\` types: ${e.message}`);
  }
  if (detail.length) lines.push("", "## Findings", "", ...detail);
  console.log(lines.join("\n"));
}
