/**
 * A theme stylesheet read as text an agent draws from: the foundations at
 * the top of `ui_index` and every `tokens/<group>`.
 *
 * One reader for two stylesheets. `scripts/build-agent-context.mjs` reads
 * theme zero's at build time (through `scripts/lib/agent-context.mjs`, which
 * re-exports these), and the MCP server reads a project's at run time (ADR
 * 0033), so a value a consumer edited prints exactly as theme zero's does.
 */

export interface ThemeText {
  /** The `@theme inline` map: Tailwind variable → its value, usually `var(--ui-…)`. */
  utilities: Map<string, string>;
  /** The `:root` token layer (default density). */
  values: Map<string, string>;
}

/** A colour family as `COLOUR_ROLES` (packages/tokens/src/roles.ts) gives it. */
export interface ColourRoleLike {
  name: string;
  tokens: readonly string[];
  use: string;
  notFor?: string;
  ink?: string;
  pairs?: ReadonlyArray<readonly [string, string]>;
}

function block(css: string, opener: string): Map<string, string> {
  const start = css.indexOf(`${opener} {`);
  if (start < 0) throw Error(`theme stylesheet has no ${opener} block`);
  let depth = 0, i = css.indexOf("{", start);
  const from = i + 1;
  for (; i < css.length; i++) {
    if (css[i] === "{") depth++;
    else if (css[i] === "}" && --depth === 0) break;
  }
  const map = new Map<string, string>();
  for (const [, name, value] of css.slice(from, i).replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) map.set(name!, value!.trim());
  return map;
}

/** A theme stylesheet's Tailwind map and its `:root` values (default density). */
export function readTheme(css: string): ThemeText {
  return { utilities: block(css, "@theme inline"), values: block(css, ":root") };
}

/** The argument list of the call that opens at `open`, and where it ends. */
function call(text: string, open: number): { args: string[]; end: number } {
  let depth = 0, i = open;
  for (; i < text.length; i++) {
    if (text[i] === "(") depth++;
    else if (text[i] === ")" && --depth === 0) break;
  }
  const args: string[] = [], inner = text.slice(open + 1, i);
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
export function resolveValue(name: string, theme: ThemeText, seen = new Set<string>()): string | null {
  if (seen.has(name)) return null;
  seen.add(name);
  let value = theme.values.get(name) ?? theme.utilities.get(name);
  if (value === undefined) return null;
  for (let at = value.indexOf("var("); at >= 0; at = value.indexOf("var(")) {
    const { args, end } = call(value, at + 3);
    const inner = resolveValue(args[0]!, theme, new Set(seen)) ?? (args[1] !== undefined ? args[1] : "?");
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
  return value.replace(/(-?\d*\.?\d+)rem\b/g, (_, n: string) => `${+(Number(n) * 16).toFixed(2)}px`);
}

/**
 * The value of a type role as a drawing tool sets it: size, line height and
 * weight. Without the line height, the first Inkling 2 Mini run chose 1.2
 * and 1.3 of its own (bydiorama/ui-evals, 2026-12-01).
 */
export function typeValue(token: string, theme: ThemeText): string {
  const leading = resolveValue(`${token}-leading`, theme);
  const weight = resolveValue(`${token}-weight`, theme);
  return `${resolveValue(token, theme)}${leading ? `, line height ${leading}` : ""}${weight ? `, weight ${weight}` : ""}`;
}

const TOKEN_GROUPS: Record<string, RegExp> = {
  space: /^--ui-space-/,
  control: /^--ui-(?:control|field|hit-area|choice|row)-/,
  radius: /^--ui-(?:radius|control-radius)-/,
  stroke: /^--ui-(?:stroke|focus-ring-(?:width|offset))/,
  type: /^--ui-text-(?:display|title|body|label|caption|footnote|button|figure|dense)-[a-z]+$|^--ui-text-(?:caption|footnote|figure)$|^--ui-(?:font|weight)-/,
  "colour/text": /^--ui-text-(?!(?:display|title|body|label|caption|footnote|button|figure|dense)\b)/,
  // The scrim and the focus ring's colour live beside the roles they
  // belong with; design views named them and no group returned them.
  "colour/bg": /^--ui-(?:bg-|scrim$)/,
  "colour/border": /^--ui-(?:border-|focus-ring-color$)/,
  "colour/intent": /^--ui-intent-/,
  "colour/data": /^--ui-data-/,
  "colour/nav": /^--ui-nav-(?:bg|ink|border|hover-bg|active-bg|active-ink)/,
  // Widths a layout reads: the nav column, the rail, a dialog, the content measure.
  layout: /^--ui-(?:nav-(?:width|rail-width|rail-item-size|row-min-height)|dialog-width-|content-width)/,
  elevation: /^--ui-shadow-/,
};

// The scales every drawing needs before any component, for the top of
// `ui_index`. In the first Step 0 runs no model used the system's typeface,
// and every model, with the MCP server or without, invented control heights,
// radii and type sizes (bydiorama/ui-evals, results/2026-12-01-step-0.md).
const FOUNDATION_SCALES: ReadonlyArray<readonly [string, string, readonly string[], string]> = [
  ["Controls (buttons, toggles)", "--ui-control-", ["sm", "md", "lg"], "-height"],
  ["Fields (inputs, selects)", "--ui-field-", ["sm", "md", "lg"], "-height"],
  ["Radius", "--ui-radius-", ["sm", "md", "lg", "xl", "2xl", "full"], ""],
  ["Stroke", "--ui-stroke-", ["default", "hairline", "thick"], ""],
  ["Space", "--ui-space-", ["xs", "sm", "md", "lg", "xl", "2xl", "3xl", "4xl"], ""],
];
const TYPE_SIZE = /^--ui-text-(?:display|title|body|label|caption|footnote|button|figure|dense)(?:-[a-z]+)?$/;
const px = (value: string | null) => (value ?? "?").replace(/px$/, "");

/** One line per colour family: its tokens, its job, what it is not for, and the ink on each fill. */
export function colourRoleLines(roles: readonly ColourRoleLike[]): string[] {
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
 * field (input.doc.ts, `shape`). The field's corner is derived around the
 * button's: an Inkling 2 Mini run drew both at 8px, and the inner corner
 * read as rounder than the outer one (bydiorama/ui-evals,
 * results/2026-12-02-step-6.md). A pill brand's corners are round already.
 */
function fieldPairing(theme: ThemeText): string[] {
  const height = (kind: string, step: string) => theme.values.has(`--ui-${kind}-${step}-height`) ? px(resolveValue(`--ui-${kind}-${step}-height`, theme)) : null;
  const radius = (step: string) => theme.values.has(`--ui-control-radius-${step}`) ? Number(px(resolveValue(`--ui-control-radius-${step}`, theme))) : NaN;
  const pairs = [["lg", "md"], ["md", "sm"], ["sm", "sm"]].map(([field, control]) => [height("field", field!), height("control", control!), radius(control === "sm" ? "sm" : "md")] as const).filter(([f, c]) => f && c);
  if (!pairs.length) return [];
  const fields = ["sm", "md", "lg"].map(step => height("field", step));
  const shared = ["sm", "md", "lg"].map(step => height("control", step)).filter(value => value && fields.includes(value));
  const corners = pairs.map(([f, c, r]) => r + (Number(f) - Number(c)) / 2);
  const wrap = pairs.every(([f, , r]) => Number.isFinite(r) && r < Number(f) / 2) ? `, the field's corner the button's plus the gap: ${corners.join(", ")}px` : "";
  return [`- A button with a field goes inside it, at its end, one size under: ${pairs.map(([f, c]) => `${c} in ${f}`).join(", ")}px${wrap}.${shared.length ? ` Beside a field only where the heights match (${shared.join(", ")}px)` : ""}`];
}

/** A font token's first family, unquoted: the face a drawing sets. */
const family = (name: string, theme: ThemeText) => theme.values.has(name) ? (resolveValue(name, theme) ?? "").split(",")[0]!.trim().replace(/^["']|["']$/g, "") || null : null;

/**
 * The typeface line. A seed's `typography.fontDisplay` gives headings their
 * own face; saying only "the body face, for all text" left a model that had
 * been asked for a different display face nowhere to put it
 * (bydiorama/ui-evals, results/2026-12-02-step-6.md).
 */
function typefaceLines(theme: ThemeText): string[] {
  const body = family("--ui-font-body", theme);
  if (!body) return [];
  const display = family("--ui-font-display", theme);
  if (!display) return [`- Typeface: ${body} (--ui-font-body), for all text`];
  if (display === body) return [`- Typeface: ${body} (--ui-font-body, --ui-font-display), for all text`];
  return [`- Typeface: ${body} (--ui-font-body) for text; ${display} (--ui-font-display) for headings in the display and title roles`];
}

/**
 * Case, slope and tracking. Every role is upright, in the case it is
 * written, at its own tracking, and no view said so: asked for an
 * editorial look, models with the MCP server and without set eyebrows in
 * tracked capitals and coloured words in italic (the same run). No label
 * is set in capitals by default (ADR 0006, "Not knobs").
 */
function typeStyle(theme: ThemeText): string {
  const tracking = [...new Set([...theme.values.keys()].filter(name => /^--ui-text-[a-z-]+-tracking$/.test(name)).map(name => resolveValue(name, theme)))];
  const spacing = tracking.length === 1 && tracking[0] ? `, letter spacing ${tracking[0]}` : "";
  return `${spacing}; in sentence case and upright: no role is set in capitals or italic`;
}

/** Typeface, size scales and, when given, colour roles, as Markdown resolved from the theme. */
export function foundations(theme: ThemeText, roles: readonly ColourRoleLike[] = []): string {
  const lines = typefaceLines(theme);
  for (const [label, prefix, steps, suffix] of FOUNDATION_SCALES) {
    const present = steps.filter(step => theme.values.has(`${prefix}${step}${suffix}`));
    if (!present.length) continue;
    const values = present.map(step => px(resolveValue(`${prefix}${step}${suffix}`, theme)));
    // Nested corners are derived, as Tabs derives its tab from its track:
    // a value between the steps there is on the system, not off it.
    const nested = label === "Radius" ? "; a corner inside another is the outer radius minus the inset between them" : "";
    // "Hairline" is the 1.5px token's name, and part notes also say it of
    // a thin 1px edge; the views give the width, so say which is which.
    const strokeUse = label === "Stroke" ? ": default for surfaces and dividers, hairline for fields and controls, thick for a selected edge" : "";
    lines.push(`- ${label}: ${values.join(", ")}px (${prefix}{${present.join(",")}}${suffix})${nested}${strokeUse}`);
    if (label.startsWith("Fields")) lines.push(...fieldPairing(theme));
  }
  // Fluid roles list a range; the drawn size is its largest end.
  const sizes = [...new Set([...theme.values.keys()].filter(name => TYPE_SIZE.test(name) && !/-(?:weight|leading|tracking)$/.test(name))
    .map(name => Number(px((resolveValue(name, theme) ?? "").split("–").pop()!.trim()))))]
    .filter(Number.isFinite).sort((a, b) => b - a);
  if (sizes.length) lines.push(`- Type sizes: ${sizes.join(", ")}px (roles and weights in tokens/type)${typeStyle(theme)}`);
  // No token: each component sizes its own slot (CONVENTIONS §7), and every
  // round-1 eval run drew its icons by hand, at a size of its own.
  // The first Inkling 2 Mini run read "never drawn by hand", found no way to
  // fetch a glyph, and drew its check by hand (bydiorama/ui-evals, 2026-12-01).
  lines.push("- Icons: griddy-icons, never drawn by hand: `ui_get icons/<Name>` gives the SVG to paste (`ui_get icons` lists them; fetch every glyph a drawing needs in one call); 16px in every control slot");
  // Code views and part notes name utilities, not variables. The emitter's
  // renames (text → ink, border → edge, an intent's -bg → -subtle) were
  // stated nowhere a model reads (packages/tokens/src/emit/tailwind.ts).
  // Three import roots appeared across code views and none was stated; a
  // model wrote @/ui/chart-card or the shadcn @/components/ui/button.
  lines.push("- Code: components from @/ui/<name>, blocks from @/components/blocks/<name>, fx from @/lib/fx, a glyph from griddy-icons as `icon={<Check />}`. In a composition, `prop!` is required. A note's \"the sheet\" is the reference drawing");
  lines.push("- Utilities: bg-X is --ui-bg-X, text-ink-X --ui-text-X, border-edge-X --ui-border-X, bg-danger-subtle and text-danger --ui-intent-danger-bg and -fg, p-md --ui-space-md");
  // A file missing a role's token got its nearest neighbour instead: with no
  // --ui-text-link, a run set text in --ui-bg-accent-legible, a mark
  // (bydiorama/ui-evals, results/2026-12-02-step-6.md, run 4).
  const colour = roles.length ? `\nColour: take every colour from a token, by its job. If the file lacks a token a job names (--ui-text-link, say), add it with its value from tokens/colour/<group>; never use a neighbouring token in its place.\n${colourRoleLines(roles).join("\n")}\n` : "";
  return `## Foundations\nDraw with these values. A size between them is off the system.\n${lines.join("\n")}\n${colour}`;
}

/** Each token group as Markdown, for `ui_get tokens/<group>`. */
export function tokenGroups(theme: ThemeText): Record<string, string> {
  const groups: Record<string, string> = {};
  for (const [group, pattern] of Object.entries(TOKEN_GROUPS)) {
    const names = [...theme.values.keys()].filter(name => pattern.test(name) && !/-(?:weight|leading|tracking)$/.test(name) || (group === "type" && /^--ui-(?:font|weight)-/.test(name)));
    const lines = names.map(name => `- ${name}: ${group === "type" && !/^--ui-(?:font|weight)-/.test(name) ? typeValue(name, theme) : resolveValue(name, theme)}`);
    groups[group] = `# Tokens: ${group}\n\n${lines.join("\n")}\n`;
  }
  return groups;
}
