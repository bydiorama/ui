// Short agent-facing views of a public item, generated from the same catalog
// data as the site's full Markdown twins (docs/agent-context-plan.md, Step 1).
//
// A card is what an agent reads before the twin: what the item is, how to
// install it, its props without their notes, its composition, the first three
// things to avoid and one type-checked example. The twin stays the complete
// reference; the card links to it.
//
// Plain `.mjs` with a `.d.mts` beside it, like geometry-laws.mjs: the site
// imports it from TypeScript and gates run it in a cold clone.

// The theme reader is shared with the MCP server, which reads a project's
// own stylesheet with it at run time (ADR 0033).
import { colourRoleLines, foundations, readTheme, resolveValue, tokenGroups, typeValue } from "../../packages/cli/src/theme-text.ts";
export { colourRoleLines, foundations, readTheme, resolveValue, tokenGroups, typeValue };

/** Cards over this many bytes fail `check:site-output`. */
export const CARD_MAX_BYTES = 3 * 1024;
/** How many `dont` entries a card carries, in authored order. */
export const CARD_AVOID_COUNT = 3;

const inline = value => String(value).replaceAll("\n", " ").trim();

/**
 * Site-only scaffolding in examples: the `specimen-*` and `example-*` classes
 * from the site stylesheet. Other classes in the same attribute stay; an
 * attribute left empty is removed.
 */
export function cleanExample(source) {
  return source.replace(/(\s+)className="([^"]*)"/g, (whole, space, classes) => {
    const kept = classes.split(/\s+/).filter(name => name && !/^(?:specimen|example)-/.test(name));
    return kept.length ? `${space}className="${kept.join(" ")}"` : "";
  }).trim();
}

/**
 * The authored alternative-to relation as one line (Step 5): which item to
 * pick instead, and when. Empty when the doc names none.
 */
export function related(docs) {
  const alternatives = docs.alternatives ?? [];
  if (!alternatives.length) return "";
  return `Related: ${alternatives.map(({ name, when }) => `use \`${name}\` when ${inline(when).replace(/\.$/, "")}`).join("; ")}.`;
}

function prop(name, { type, default: fallback, required }) {
  const head = fallback === undefined || fallback === null || fallback === "" ? name : `${name} = ${inline(fallback)}`;
  return `- ${head}: ${type ? inline(type) : "unknown"}${required ? " (required)" : ""}`;
}

/** Whether a default is worth stating: `false` on an `is*` flag goes without saying. */
const statedDefault = fallback => fallback !== undefined && fallback !== null && !/^(?:|false|undefined|null)$/.test(inline(fallback));

/**
 * Whether the composition says what a prop it names takes. A tree often names
 * a prop bare (`variant?`) or with its values and not its default
 * (`size? lg|md|sm`, default lg), and a card that dropped the prop left a
 * model to invent the rest (#102). Read off the lines the name is on: every
 * quoted value of the type, and the default written as `name? = value` or
 * after the word default.
 */
function compositionStates(name, { type, default: fallback }, composition) {
  const word = new RegExp(`(?<![\\w$.])${name.replace(/[$]/g, "\\$")}(?![\\w$])`);
  const lines = composition.split("\n").filter(line => word.test(line));
  if (!lines.length) return false;
  const text = lines.join("\n");
  const values = [...String(type ?? "").matchAll(/"([^"]+)"/g)].map(match => match[1]);
  if (values.some(value => !new RegExp(`(?<![\\w-])${value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\w-])`).test(text))) return false;
  if (!statedDefault(fallback)) return true;
  const plain = inline(fallback).replace(/^["']|["']$/g, "");
  // `name? = value` (Button's) or the word default; `name="value"` is a usage.
  const quoted = plain.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`${name}(?:\\?\\s*|\\s+)=\\s*["']?${quoted}`).test(text) || new RegExp(`default:?\\s*["']?${quoted}`, "i").test(text);
}

/**
 * @param item a catalog item (apps/site/src/data/catalog.generated.json)
 * @param options.install the command that installs the item
 * @param options.example the item's example source, if it has one
 */
export function card(item, { install, example } = {}) {
  const { docs } = item;
  const composition = docs.composition?.trim() ?? "";
  // The composition tree already names most props, often with more context
  // than a type; listing them again would double the card's largest part. A
  // prop it names without its values or default is listed all the same.
  const props = Object.entries(docs.props ?? {}).filter(([name, value]) => !compositionStates(name, value, composition));
  const avoid = (docs.dont ?? []).slice(0, CARD_AVOID_COUNT);
  const code = example ? cleanExample(example) : "";
  const relation = related(docs);
  const body = [
    `# ${item.title}`,
    item.lead,
    [`Install: \`${install}\``, `Full reference: /components/${item.name}.md`].join("\n"),
    ...(relation ? [relation] : []),
    ...(composition ? ["## Composition", `\`\`\`text\n${composition}\n\`\`\``] : []),
    ...(props.length ? [composition ? "## Other props" : "## Props", props.map(([name, value]) => prop(name, value)).join("\n")] : []),
    ...(avoid.length ? ["## Avoid", avoid.map(text => `- ${inline(text)}`).join("\n")] : []),
  ];
  const withExample = [...body, ...(code ? ["## Example", `\`\`\`tsx\n${code}\n\`\`\``] : [])].join("\n\n") + "\n";
  if (new TextEncoder().encode(withExample).length <= CARD_MAX_BYTES) return withExample;
  // The example is the one part the full reference repeats verbatim, so it
  // gives way first; anything still over the cap fails check:site-output.
  return [...body, `Example: in the full reference, /components/${item.name}.md`].join("\n\n") + "\n";
}

// ---------------------------------------------------------------------------
// The `design` view (Step 6): what a model drawing in any tool (Paper, Figma)
// or coding needs and cannot read from colour tokens alone — parts, the sizes and radii the component
// actually uses, with their values, and the type roles it sets.

/** Declarations of one top-level block, `@theme inline` or `:root`. */
// Tokens that are behaviour rather than something drawn: stacking, motion,
// and the focus ring's composite (its width is listed under stroke).
const NOT_DRAWN = /^--ui-(?:z-|press-|duration-|ease-|motion-|stagger-|enter-|focus-ring$)/;
const SPACING = /^(?:size|h|w|min-h|min-w|max-h|max-w|p[xytrblse]?|m[xytrblse]?|gap(?:-[xy])?|inset(?:-[xy])?|top|right|bottom|left|start|end|space-[xy])$/;
const KIND = { spacing: "size", radius: "radius", text: "type", color: "colour", "border-width": "stroke", "ring-width": "stroke", "outline-width": "stroke", "default-border-width": "stroke", "default-ring-width": "stroke", shadow: "elevation" };

/** Which theme variable a utility reads, as [namespace, variable] candidates. */
function candidates(utility) {
  const direct = utility.match(/\((--ui-[\w-]+)\)|var\((--ui-[\w-]+)/);
  if (direct) return [["direct", direct[1] ?? direct[2]]];
  if (utility.includes("[")) return [];
  const bare = { border: "default-border-width", ring: "default-ring-width", outline: "default-outline-width" }[utility];
  if (bare) return [[bare, `--${bare}`]];
  const match = utility.match(/^(-?)([a-z]+(?:-[a-z]+)?)-(.+)$/);
  if (!match) return [];
  let [, , prefix, key] = match;
  key = key.replace(/\/\d+$/, "");
  // `min-h-…` and `border-t-…` split one hyphen too early or late; retry.
  const first = utility.match(/^([a-z]+)-(.+)$/);
  const options = [[prefix, key], ...(first ? [[first[1], first[2].replace(/\/\d+$/, "")]] : [])];
  const out = [];
  for (const [p, k] of options) {
    if (SPACING.test(p)) out.push(["spacing", `--spacing-${k}`]);
    if (/^rounded(?:-[tblrse]{1,2})?$/.test(p)) out.push(["radius", `--radius-${k}`]);
    if (p === "rounded" && k) out.push(["radius", `--radius-${k}`]);
    if (p === "text") out.push(["text", `--text-${k}`], ["color", `--color-${k}`]);
    if (/^(?:bg|fill|stroke|divide|from|to|via|accent|caret|decoration)$/.test(p)) out.push(["color", `--color-${k}`]);
    if (/^(?:border|ring|outline)(?:-[xytrblse])?$/.test(p)) {
      const kind = p.split("-")[0];
      out.push([`${kind}-width`, `--${kind}-width-${k}`], ["color", `--color-${k}`]);
    }
    if (p === "shadow") out.push(["shadow", `--shadow-${k}`]);
  }
  return out;
}

/**
 * The tokens a set of utilities reads, grouped by kind, each with its
 * resolved value. Tailwind's numeric spacing (`size-4.5`) is not a token;
 * it is reported as a size with the utility named.
 */
export function tokensUsed(classes, theme) {
  const used = { size: new Map(), radius: new Map(), type: new Map(), stroke: new Map(), colour: new Map(), elevation: new Map() };
  // A component's own variable (`[--ui-calendar-view-height:292px]`) has no
  // theme value; it printed as "null", which reads as "none". Take the value
  // the component sets, resolved through the theme where it is a var().
  const local = new Map();
  for (const raw of classes) {
    const set = raw.match(/^\[(--ui-[\w-]+):(.+)\]$/);
    if (set) local.set(set[1], set[2].replaceAll("_", " "));
  }
  const localValue = token => {
    const value = local.get(token);
    if (value === undefined) return "set per use by the component";
    const ref = value.match(/^var\((--ui-[\w-]+)\)$/)?.[1];
    return ref ? `${resolveValue(ref, theme) ?? value} (${ref})` : value;
  };
  for (const raw of classes) {
    const read = readUtility(raw, theme);
    if (read) used[read.kind].set(read.token, read.value ?? localValue(read.token));
  }
  return used;
}

/**
 * One utility class read against the theme: the token it sets, its kind, its
 * value and the CSS property it sets (`h`, `px`, `rounded`, `text`). Null
 * when it reads no drawn token.
 */
export function readUtility(raw, theme) {
  const utility = raw.replace(/^(?:[^:[\]()]+:|[^:]*\[[^\]]*\]:)+/, "").replace(/^!|!$/g, "").replace(/^-/, "");
  const numeric = utility.match(/^(size|h|w|min-h|min-w|gap|p[xy]?|m[xy]?)-(\d+(?:\.5)?)$/);
  if (numeric) return +numeric[2] ? { kind: "size", token: utility, value: `${+numeric[2] * 4}px (Tailwind scale, not a token)`, property: numeric[1] } : null;
  for (const [space, variable] of candidates(utility)) {
    const mapped = space === "direct" ? variable : theme.utilities.get(variable);
    if (mapped === undefined) continue;
    const token = mapped.match(/^var\((--ui-[\w-]+)\)$/)?.[1] ?? (variable.startsWith("--ui-") ? variable : null);
    if (!token || NOT_DRAWN.test(token)) continue;
    // The token's own name wins over the utility's namespace: `p-px`-style
    // spacing can read a stroke width, and that is still a stroke.
    const kind = /^--ui-(?:stroke-|focus-ring-width)/.test(token) ? "stroke"
      : /radius/.test(token) ? "radius"
      : space === "direct"
        ? // A component's own colour variable (`--ui-switch-track-on-bg`) is
        // named for its job, not its family; it was listed under sizes.
        ((/^--ui-(?:bg|text|border|intent|data)-/.test(token) || /-(?:bg|ink|fill|color|colour)$/.test(token)) && !/-(?:height|inset|width)$/.test(token) ? "colour" : "size")
        : KIND[space] ?? "size";
    const property = utility.match(/^([a-z]+(?:-[a-z]{1,2}(?=-))?)/)?.[1] ?? utility;
    return { kind, token, value: kind === "type" ? typeValue(token, theme) : resolveValue(token, theme), property };
  }
  return null;
}

/** Size steps, in the order a per-size table lists them. */
const STEPS = ["xs", "sm", "md", "lg", "xl", "2xl"];
const PROPERTY = { h: "height", "min-h": "min height", w: "width", size: "size", px: "inline padding", py: "block padding", p: "padding", pe: "end padding", ps: "start padding", gap: "gap", rounded: "radius", text: "type", ring: "ring", border: "border" };

/**
 * Per-size class records in a component's source: `const SIZE = { sm: "…",
 * md: "…" }`, merged per step across records. Icon-only records are left
 * out; they would mix a square button's values into the labelled one's.
 */
export function sizeRecords(source) {
  const merged = new Map();
  for (const [, name, body] of source.matchAll(/const\s+(\w+)\s*=\s*\{([^{}]*)\}/g)) {
    // An icon-only record mixes a square button's values in; a SOFT_* record
    // is an opt-in shape, not the default, which follows the brand's
    // --ui-control-radius-* (under a pill preset, 999px, not the soft 8px).
    if (/icon|soft/i.test(name)) continue;
    const entries = [...body.matchAll(/(?:^|[{,])\s*"?(xs|sm|md|lg|xl|2xl)"?\s*:\s*"([^"]*)"/g)];
    const keys = body.replace(/\/\/.*$/gm, "").replace(/"[^"]*"/g, '""').match(/(?:^|[{,])\s*"?[\w-]+"?\s*:/g) ?? [];
    if (entries.length < 2 || entries.length !== keys.length) continue;
    for (const [, step, classes] of entries) merged.set(step, [...(merged.get(step) ?? []), ...classes.split(/\s+/).filter(Boolean)]);
  }
  return new Map(STEPS.filter(step => merged.has(step)).map(step => [step, merged.get(step)]));
}

/**
 * One line per size: what each value is for. A flat list of three heights,
 * three insets and five radii left the first Inkling run guessing which
 * radius a 24px button takes.
 */
export function sizeRows(records, theme, fallback) {
  const covered = new Set();
  const rows = [];
  for (const [step, classes] of records) {
    const cells = [];
    for (const raw of classes) {
      const read = readUtility(raw, theme);
      if (!read || read.kind === "colour" || read.kind === "elevation") continue;
      covered.add(read.token);
      // Input's end inset narrows when a button closes the field.
      const label = `${PROPERTY[read.property] ?? read.property}${/^has-\[>button/.test(raw) ? " with a button at the end" : ""}`;
      const value = read.token.startsWith("--ui-") ? `${read.value} (${read.token})` : read.value;
      cells.push(`${label} ${value}`);
    }
    if (cells.length) rows.push(`- ${step}${step === fallback ? " (default)" : ""}: ${[...new Set(cells)].join("; ")}`);
  }
  return { rows, covered };
}

/**
 * A `dont` entry about code rather than the drawing: its first clause names a
 * prop, a ref, children, an attribute or a Tailwind variant. The design view
 * leaves these to the code view; Checkbox's three were all of this kind.
 */
export function isCodeOnly(text) {
  const clause = inline(text).split(/ — |; |\. /)[0];
  return /\b(?:is|has|on|default|use)[A-Z]\w*|\bref\b|\bchildren\b|`|\b(?:disabled|enabled|hover|focus|data-[\w-]+):|\bclassName\b|\btabIndex\b|\bprops?\b|\battribute\b|\bhook\b/.test(clause);
}

/**
 * Whole sentences from the start of `text`, as many as fit in `max`
 * characters, and always the first. Never a cut word: the first design views
 * ended Tabs' note at "…conc…", on the very rule that sets its radius.
 */
export function firstSentences(text, max = 160) {
  const flat = inline(text ?? "");
  if (flat.length <= max) return flat;
  const sentences = flat.split(/(?<=[.;])\s+(?=[A-Z0-9`"(<-])/);
  let kept = sentences[0];
  for (const next of sentences.slice(1)) {
    if (kept.length + 1 + next.length > max) break;
    kept += ` ${next}`;
  }
  return kept;
}

/** What each state draws, authored in the typed doc (`states`), one line each. */
const stateLines = states => states.map(({ state, draw }) => `- ${state}: ${inline(draw)}`).join("\n");

/** The design view of one item: what to draw, with which values. */
export const DESIGN_MAX_BYTES = 3 * 1024;
const NOTE_STEPS = [Infinity, 240, 120, 0];
export function designView(item, used, noteLength = NOTE_STEPS[0], { sizes = [], covered = new Set(), icons = [] } = {}) {
  const { docs } = item;
  // A token the per-size rows already give is not listed again below them.
  const values = (map, label) => {
    const left = [...map].filter(([name]) => !covered.has(name));
    return left.length ? [`## ${label}`, left.sort(([a], [b]) => a.localeCompare(b)).map(([name, value]) => `- ${name}: ${value}`).join("\n")] : [];
  };
  const avoid = (docs.dont ?? []).filter(text => !isCodeOnly(text)).slice(0, CARD_AVOID_COUNT);
  const drawn = new Set((docs.states ?? []).flatMap(({ draw }) => draw.match(/--ui-[\w-]+/g) ?? []));
  const colours = [...used.colour.keys()].filter(name => !drawn.has(name)).sort();
  const relation = related(docs);
  const view = [
    `# ${item.title}: design`,
    item.lead,
    // A link to a drawing of the contract, never the contract (ADR 0032): the
    // view is complete without it, and opening it needs a design-tool account.
    ...(docs.design ? [`Reference drawing (optional): ${docs.design}`] : []),
    ...(relation ? [relation] : []),
    ...(docs.anatomy?.length ? ["## Parts", docs.anatomy.map(part => `- ${part.part}${part.notes && noteLength ? `: ${firstSentences(part.notes, noteLength)}` : ""}`).join("\n")] : []),
    // Before the value lists: a flat list of colour roles does not say which
    // token is the unchecked edge and which the checked fill.
    ...(docs.states?.length ? ["## States", stateLines(docs.states)] : []),
    ...(sizes.length ? ["## Per size (default density)", sizes.join("\n")] : []),
    ...values(used.size, sizes.length ? "Other sizes" : "Sizes (default density)"),
    ...values(used.radius, "Radius"),
    ...values(used.stroke, "Stroke"),
    ...values(used.type, "Type"),
    // States name most colours with their job; only the rest are listed.
    ...(colours.length ? [docs.states?.length ? "## Other colour roles" : "## Colour roles", colours.join(", ")] : []),
    ...(icons.length ? ["## Icons", `${icons.map(name => `icons/${name}`).join(", ")}: call ui_get with these names for the SVG to paste. Never draw a glyph by hand.`] : []),
    ...(avoid.length ? ["## Avoid", avoid.map(text => `- ${inline(text)}`).join("\n")] : []),
  ].join("\n\n") + "\n";
  // Part notes shorten by whole sentences first, then go: the values and
  // states are what a drawing tool lacks.
  const step = NOTE_STEPS.indexOf(noteLength);
  if (new TextEncoder().encode(view).length <= DESIGN_MAX_BYTES || noteLength === 0) return view;
  return designView(item, used, NOTE_STEPS[step + 1] ?? 0, { sizes, covered, icons });
}

/**
 * One griddy-icons glyph as SVG a design tool takes as it is (ADR 0031):
 * the layer named for the export, so a handoff names the import; the
 * authored 24px viewBox, sized to the 16px control slot; and the fill on each
 * path, because `currentColor` does not inherit in Paper. `paths` are the
 * attribute objects of the package's `regular` weight.
 */
export function iconSvg(name, paths, fill = "var(--ui-text-primary)") {
  const attr = ({ d, fillRule, clipRule }) => `<path d="${d}"${fillRule ? ` fill-rule="${fillRule}"` : ""}${clipRule ? ` clip-rule="${clipRule}"` : ""} fill="${fill}"/>`;
  return `<svg layer-name="${name}" width="16" height="16" viewBox="0 0 24 24" fill="none">${paths.map(attr).join("")}</svg>`;
}

/** `--ui-*` names in authored states that theme zero does not define. */
export function unknownStateTokens(states, theme) {
  const named = (states ?? []).flatMap(({ draw }) => draw.match(/--ui-[\w-]+/g) ?? []);
  return [...new Set(named)].filter(name => !theme.values.has(name));
}

/**
 * The whole token reference as one Markdown page, served at `/tokens.md`:
 * the foundations the MCP index opens with, then every group `ui_get
 * tokens/<group>` returns. The same renderer, so the two cannot disagree.
 */
export function tokenReference(theme, roles = []) {
  const groups = Object.entries(tokenGroups(theme)).map(([group, text]) => text.replace(/^# Tokens: .*\n/, `## ${group}\n`).trimEnd());
  return [
    "# Diorama UI tokens",
    "Theme zero at default density. Colours are the light value, with the dark one in brackets where it differs; a fluid size gives its range. Use the token, not the value: a raw value does not follow the theme.",
    foundations(theme, roles).trimEnd(),
    "# Every token, by group",
    ...groups,
  ].join("\n\n") + "\n";
}

/**
 * The effects for `ui_get effects` and `effects/<name>` (ADR 0033): the list
 * from `EFFECTS` in registry/lib/fx/fx.ts, and per effect its job, where it
 * applies, its code and how to draw it. A shader has a still to draw too,
 * and whether it is drawn is the project's choice (the owner, 2026-12-05;
 * "code only" on 2026-12-01 was one page's wish read as a rule).
 */
const SHADER_CHOICE = "Drawn or left out is the project's choice: follow the brief, or the grounds already in the file.";

export function effectViews(effects, drawings) {
  const head = "Effects finish a component that is already drawn. Put one only on a component its entry lists, and let one effect per screen draw the eye; the rest of the screen stays plain (ADR 0022). Code: `className={fx(\"glass\", \"edge\")}` from `@/lib/fx`.";
  const lines = Object.entries(effects).map(([name, spec]) =>
    `- ${name} (${spec.kind}; on ${spec.on.join(", ")}): ${firstSentences(spec.job, 140)}`);
  const views = {};
  for (const [name, spec] of Object.entries(effects)) {
    const drawing = drawings[name];
    const install = spec.kind === "shader" ? "npx @bydiorama/ui add shader" : "npx @bydiorama/ui add fx";
    views[name] = [
      `# Effect: ${name}`,
      spec.job,
      `On: ${spec.on.join(", ")}. Anywhere else it does nothing.`,
      `Code: \`className={fx("${name}")}\` (install: \`${install}\`).`,
      `## Drawing\n${spec.kind === "shader" ? `${SHADER_CHOICE}\n` : ""}${drawing.draw.map(line => `- ${line}`).join("\n")}${drawing.limit ? `\n- ${drawing.limit}` : ""}`,
    ].join("\n\n") + "\n";
  }
  return { index: `# Effects\n\n${head}\n\n${lines.join("\n")}\n`, views };
}
