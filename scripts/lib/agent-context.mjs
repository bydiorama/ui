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

/**
 * @param item a catalog item (apps/site/src/data/catalog.generated.json)
 * @param options.install the command that installs the item
 * @param options.example the item's example source, if it has one
 */
export function card(item, { install, example } = {}) {
  const { docs } = item;
  const composition = docs.composition?.trim() ?? "";
  // The composition tree already names most props, often with more context
  // than a type; listing them again would double the card's largest part.
  const named = new Set(composition.match(/[A-Za-z_$][\w$]*/g) ?? []);
  const props = Object.entries(docs.props ?? {}).filter(([name]) => !named.has(name));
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
function block(css, opener) {
  const start = css.indexOf(`${opener} {`);
  if (start < 0) throw Error(`theme stylesheet has no ${opener} block`);
  let depth = 0, i = css.indexOf("{", start);
  const from = i + 1;
  for (; i < css.length; i++) {
    if (css[i] === "{") depth++;
    else if (css[i] === "}" && --depth === 0) break;
  }
  const map = new Map();
  for (const [, name, value] of css.slice(from, i).replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) map.set(name, value.trim());
  return map;
}

/** Theme zero's Tailwind map and its `:root` values (default density). */
export function readTheme(css) {
  return { utilities: block(css, "@theme inline"), values: block(css, ":root") };
}

/** The argument list of the call that opens at `open`, and where it ends. */
function call(text, open) {
  let depth = 0, i = open;
  for (; i < text.length; i++) {
    if (text[i] === "(") depth++;
    else if (text[i] === ")" && --depth === 0) break;
  }
  const args = [], inner = text.slice(open + 1, i);
  let level = 0, last = 0;
  for (let j = 0; j < inner.length; j++) {
    if (inner[j] === "(") level++;
    else if (inner[j] === ")") level--;
    else if (inner[j] === "," && level === 0) { args.push(inner.slice(last, j).trim()); last = j + 1; }
  }
  args.push(inner.slice(last).trim());
  return { args, end: i + 1 };
}

/** A token's value with every `var()` followed and rem written as px. */
export function resolveValue(name, theme, seen = new Set()) {
  if (seen.has(name)) return null;
  seen.add(name);
  let value = theme.values.get(name) ?? theme.utilities.get(name);
  if (value === undefined) return null;
  for (let at = value.indexOf("var("); at >= 0; at = value.indexOf("var(")) {
    const { args, end } = call(value, at + 3);
    const inner = resolveValue(args[0], theme, new Set(seen)) ?? (args[1] !== undefined ? args[1] : "?");
    value = value.slice(0, at) + inner + value.slice(end);
  }
  for (let at = value.indexOf("clamp("); at >= 0; at = value.indexOf("clamp(")) {
    const { args, end } = call(value, at + 5);
    value = `${value.slice(0, at)}${args[0]}–${args[2]}${value.slice(end)}`;
  }
  for (let at = value.indexOf("light-dark("); at >= 0; at = value.indexOf("light-dark(")) {
    const { args, end } = call(value, at + 10);
    value = `${value.slice(0, at)}${args[0]} (dark ${args[1]})${value.slice(end)}`;
  }
  return value.replace(/(-?\d*\.?\d+)rem\b/g, (_, n) => `${+(n * 16).toFixed(2)}px`);
}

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
  for (const raw of classes) {
    const read = readUtility(raw, theme);
    if (read) used[read.kind].set(read.token, read.value);
  }
  return used;
}

/**
 * The value of a type role as a drawing tool sets it: size, line height and
 * weight. Without the line height, the first Inkling 2 Mini run chose 1.2
 * and 1.3 of its own (bydiorama/ui-evals, 2026-12-01).
 */
export function typeValue(token, theme) {
  const leading = resolveValue(`${token}-leading`, theme);
  const weight = resolveValue(`${token}-weight`, theme);
  return `${resolveValue(token, theme)}${leading ? `, line height ${leading}` : ""}${weight ? `, weight ${weight}` : ""}`;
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
        ? (/^--ui-(?:bg|text|border|intent|data)-/.test(token) && !/-(?:height|inset|width)$/.test(token) ? "colour" : "size")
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
    if (/icon/i.test(name)) continue;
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

const TOKEN_GROUPS = {
  space: /^--ui-space-/,
  control: /^--ui-(?:control|field|hit-area|choice|row)-/,
  radius: /^--ui-(?:radius|control-radius)-/,
  stroke: /^--ui-(?:stroke|focus-ring-(?:width|offset))/,
  type: /^--ui-text-(?:display|title|body|label|caption|footnote|button|figure|dense)-[a-z]+$|^--ui-text-(?:caption|footnote|figure)$|^--ui-(?:font|weight)-/,
  "colour/text": /^--ui-text-(?!(?:display|title|body|label|caption|footnote|button|figure|dense)\b)/,
  "colour/bg": /^--ui-bg-/,
  "colour/border": /^--ui-border-/,
  "colour/intent": /^--ui-intent-/,
  elevation: /^--ui-shadow-/,
};

// The scales every drawing needs before any component, for the top of
// `ui_index`. In the first Step 0 runs no model used the system's typeface,
// and every model, with the MCP server or without, invented control heights,
// radii and type sizes (bydiorama/ui-evals, results/2026-12-01-step-0.md).
const FOUNDATION_SCALES = [
  ["Controls (buttons, toggles)", "--ui-control-", ["sm", "md", "lg"], "-height"],
  ["Fields (inputs, selects)", "--ui-field-", ["sm", "md", "lg"], "-height"],
  ["Radius", "--ui-radius-", ["sm", "md", "lg", "xl", "2xl", "full"], ""],
  ["Stroke", "--ui-stroke-", ["default", "hairline", "thick"], ""],
  ["Space", "--ui-space-", ["xs", "sm", "md", "lg", "xl", "2xl", "3xl", "4xl"], ""],
];
const TYPE_SIZE = /^--ui-text-(?:display|title|body|label|caption|footnote|button|figure|dense)(?:-[a-z]+)?$/;
const px = value => value.replace(/px$/, "");

/** One line per colour family: its tokens, its job, what it is not for, and the ink on each fill. */
export function colourRoleLines(roles) {
  return roles.map(role => {
    const not = role.notFor ? ` Not for ${role.notFor}.` : "";
    const said = role.ink ?? role.pairs?.map(([fill, ink]) => `${ink} on ${fill}`).join(", ");
    const pairs = said ? ` Ink: ${said}.` : "";
    return `- ${role.name} (${role.tokens.join(", ")}): ${role.use}.${not}${pairs}`;
  });
}

/**
 * How a button sits with a field. The heights do not line up (24/32/44
 * against 32/40/48), and the first MCP eval run drew a 40px button to match a
 * 40px field. Input's iconEnd is concentric for one Button size under the
 * field (input.doc.ts, `shape`).
 */
function fieldPairing(theme) {
  const height = (kind, step) => theme.values.has(`--ui-${kind}-${step}-height`) ? px(resolveValue(`--ui-${kind}-${step}-height`, theme)) : null;
  const pairs = [["lg", "md"], ["md", "sm"], ["sm", "sm"]].map(([field, control]) => [height("field", field), height("control", control)]).filter(([f, c]) => f && c);
  if (!pairs.length) return [];
  const fields = ["sm", "md", "lg"].map(step => height("field", step));
  const shared = ["sm", "md", "lg"].map(step => height("control", step)).filter(value => value && fields.includes(value));
  return [`- A button with a field goes inside it, at its end, one size under: ${pairs.map(([f, c]) => `${c} in ${f}`).join(", ")}px.${shared.length ? ` Beside a field only where the heights match (${shared.join(", ")}px)` : ""}`];
}

/** Typeface, size scales and, when given, colour roles, as Markdown resolved from the theme. */
export function foundations(theme, roles = []) {
  const font = theme.values.has("--ui-font-body") ? resolveValue("--ui-font-body", theme).split(",")[0].trim().replace(/^["']|["']$/g, "") : null;
  const lines = font ? [`- Typeface: ${font} (--ui-font-body), for all text`] : [];
  for (const [label, prefix, steps, suffix] of FOUNDATION_SCALES) {
    const present = steps.filter(step => theme.values.has(`${prefix}${step}${suffix}`));
    if (!present.length) continue;
    const values = present.map(step => px(resolveValue(`${prefix}${step}${suffix}`, theme)));
    // Nested corners are derived, as Tabs derives its tab from its track:
    // a value between the steps there is on the system, not off it.
    const nested = label === "Radius" ? "; a corner inside another is the outer radius minus the inset between them" : "";
    lines.push(`- ${label}: ${values.join(", ")}px (${prefix}{${present.join(",")}}${suffix})${nested}`);
    if (label.startsWith("Fields")) lines.push(...fieldPairing(theme));
  }
  // Fluid roles list a range; the drawn size is its largest end.
  const sizes = [...new Set([...theme.values.keys()].filter(name => TYPE_SIZE.test(name) && !/-(?:weight|leading|tracking)$/.test(name))
    .map(name => Number(px(resolveValue(name, theme).split("–").pop().trim()))))]
    .filter(Number.isFinite).sort((a, b) => b - a);
  if (sizes.length) lines.push(`- Type sizes: ${sizes.join(", ")}px (roles and weights in tokens/type)`);
  // No token: each component sizes its own slot (CONVENTIONS §7), and every
  // round-1 eval run drew its icons by hand, at a size of its own.
  // The first Inkling 2 Mini run read "never drawn by hand", found no way to
  // fetch a glyph, and drew its check by hand (bydiorama/ui-evals, 2026-12-01).
  lines.push("- Icons: griddy-icons, never drawn by hand: `ui_get icons/<Name>` gives the SVG to paste (`ui_get icons` lists them); 16px in every control slot");
  const colour = roles.length ? `\nColour: take every colour from a token, by its job.\n${colourRoleLines(roles).join("\n")}\n` : "";
  return `## Foundations\nDraw with these values. A size between them is off the system.\n${lines.join("\n")}\n${colour}`;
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

/** Each token group as Markdown, for `ui_get tokens/<group>`. */
export function tokenGroups(theme) {
  const groups = {};
  for (const [group, pattern] of Object.entries(TOKEN_GROUPS)) {
    const names = [...theme.values.keys()].filter(name => pattern.test(name) && !/-(?:weight|leading|tracking)$/.test(name) || (group === "type" && /^--ui-(?:font|weight)-/.test(name)));
    const lines = names.map(name => `- ${name}: ${group === "type" && !/^--ui-(?:font|weight)-/.test(name) ? typeValue(name, theme) : resolveValue(name, theme)}`);
    groups[group] = `# Tokens: ${group}\n\n${lines.join("\n")}\n`;
  }
  return groups;
}
