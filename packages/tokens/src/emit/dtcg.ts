/**
 * DTCG emitter: the token set as Design Tokens Format Module 2025.10 files
 * (https://www.designtokens.org/tr/2025.10/), for design tools and token
 * pipelines that read no CSS. ADR 0032: code is the source; a Paper file, a
 * Figma variable collection or a Style Dictionary build is generated from
 * these files and never typed by hand.
 *
 * Four files:
 *   base.tokens.json        everything that reads the same in light and dark
 *   light.tokens.json       colour, shadow and gradient tokens, light scheme
 *   dark.tokens.json        the same names, dark scheme
 *   <name>.resolver.json    the Resolver Module document joining them, with
 *                           `scheme` as a modifier (light by default)
 *
 * Choices a reader has to know, also written into the base file's
 * `$description`:
 *  - Groups follow what a token draws (`color.bg`, `space`, `type`), and a
 *    token's own name is its CSS variable without `--ui-`, so
 *    `color.bg.bg-accent` is `--ui-bg-accent`. Every token also carries its
 *    variable under `$extensions["bydiorama.ui"].css`.
 *  - Dimensions are px. rem is converted at 16px, a fluid `clamp()` size
 *    gives its maximum (the size at desktop width), and a type role's em
 *    tracking becomes px at that role's size. The CSS source value stays in
 *    `$extensions["bydiorama.ui"].value` whenever `$value` differs from it.
 *  - Values are theme zero's at default density.
 *  - A `var(duration) var(easing)` shorthand becomes a `transition`.
 *  - A token the format has no type for (a spring written as `linear()`, a
 *    measure in `ch`, the motion level keyword) is
 *    left out and listed in `omitted`, so the build can say what a design
 *    tool will not see. `dtcg.test.ts` pins that list.
 */

import { BRANDABLE_TOKENS, SCHEME_ONLY_TOKENS, type BrandableToken, type SchemeOnlyToken } from "../contract.ts";
import { FIXED_TOKEN_VALUES, SCHEME_TOKEN_VALUES } from "../base.ts";
import { parseColor, toHex } from "../color.ts";
import { TYPE_ROLES, type ResolvedPair } from "../resolve.ts";
import { TYPE_ROLE_USE, colourDescription, isColourToken, sizeDescription } from "../roles.ts";

export const DTCG_VERSION = "2025.10";
const EXT = "bydiorama.ui";
const REM_PX = 16;

type Json = string | number | boolean | null | Json[] | { [key: string]: Json };
type JsonObject = { [key: string]: Json };

export interface DtcgOmission {
  token: string;
  value: string;
  reason: string;
}

export interface DtcgOptions {
  /** Basename of the resolver document, e.g. "theme-zero". */
  name?: string;
  /** Human-readable name in the resolver document. */
  title?: string;
}

export interface DtcgOutput {
  /** File name → JSON text, newline-terminated. */
  files: Record<string, string>;
  /** Tokens the format has no type for. */
  omitted: DtcgOmission[];
}

interface Converted {
  type: string;
  value: Json;
  /** The CSS value, when `value` is not a literal copy of it. */
  source?: string;
  note?: string;
}

const TYPE_ROLE_PART = /^--ui-text-(?:display|title|body|label|caption|footnote|button|figure|dense)(?:-[a-z]+)*$/;
const GROUP_DESCRIPTIONS: Record<string, string> = {
  color: "Every colour, grouped by family. Take a colour by its job, never by its value: see each token's description.",
  type: "Type roles (size, -weight, -leading, -tracking) and the font stacks. The typography group joins each role into one style.",
  typography: "One composite style per type role, for text styles in a design tool.",
  space: "The space scale, and the stack and inset aliases built on it.",
  control: "Heights and insets of controls (buttons, toggles), fields (inputs, selects), choice rows and list rows, and the smallest pointer target.",
  radius: "Corner radii. A corner inside another is the outer radius minus the inset between them.",
  stroke: "Border and line widths.",
  focus: "The focus ring: its width, its offset and the ring itself.",
  elevation: "Shadows, from a resting card to a dialog.",
  motion: "Durations, easing curves and the transitions built from them.",
  layout: "Widths of dialogs, content columns and the navigation.",
  z: "Stacking order.",
};

/** Which group a non-colour token belongs to: first match wins. */
const GROUPS: ReadonlyArray<readonly [string, RegExp]> = [
  ["type", /^--ui-(?:font|weight|leading|tracking|type)-/],
  ["radius", /^--ui-(?:radius|control-radius)-/],
  ["focus", /^--ui-focus-ring/],
  ["control", /^--ui-(?:control|field|hit-area|choice|row)-/],
  ["space", /^--ui-space-/],
  ["stroke", /^--ui-stroke-/],
  ["elevation", /^--ui-shadow-/],
  ["motion", /^--ui-(?:duration|ease|motion|enter|press|stagger|tick)(?:-|$)/],
  ["layout", /^--ui-(?:dialog|content|section|logo|nav|measure)-/],
  ["z", /^--ui-z-/],
];

/** `--ui-bg-accent` → ["color", "bg"]; `--ui-space-xs` → ["space"]. */
function groupOf(name: string, isColour: boolean): string[] {
  if (isColour) return ["color", name.slice("--ui-".length).split("-")[0]!];
  if (TYPE_ROLE_PART.test(name)) return ["type"];
  const group = GROUPS.find(([, pattern]) => pattern.test(name));
  return [group ? group[0] : "other"];
}

/** Top-level, comma-separated parts of a CSS value. */
function splitTop(value: string, separator: "," | " "): string[] {
  const parts: string[] = [];
  let depth = 0, last = 0;
  for (let i = 0; i < value.length; i++) {
    const ch = value[i];
    if (ch === "(") depth++;
    else if (ch === ")") depth--;
    else if (depth === 0 && (separator === "," ? ch === "," : /\s/.test(ch!))) {
      parts.push(value.slice(last, i).trim());
      last = i + 1;
    }
  }
  parts.push(value.slice(last).trim());
  return parts.filter(Boolean);
}

const round = (n: number) => Math.round(n * 10000) / 10000;

function colour(value: string): JsonObject | null {
  const rgb = parseColor(value);
  if (!rgb) return null;
  const out: JsonObject = {
    colorSpace: "srgb",
    components: [round(rgb.r), round(rgb.g), round(rgb.b)],
    hex: toHex(rgb).toLowerCase(),
  };
  if (rgb.a !== undefined && rgb.a < 1) out.alpha = round(rgb.a);
  return out;
}

function px(value: string): number | null {
  const m = /^(-?\d*\.?\d+)(px|rem)?$/.exec(value.trim());
  if (!m) return null;
  if (!m[2] && Number(m[1]) !== 0) return null;
  return round(Number(m[1]) * (m[2] === "rem" ? REM_PX : 1));
}

const dimension = (n: number): JsonObject => ({ value: n, unit: "px" });

function shadow(value: string): Json | null {
  const layers: JsonObject[] = [];
  for (const layer of splitTop(value, ",")) {
    const words = splitTop(layer, " ");
    const inset = words[0] === "inset";
    if (inset) words.shift();
    const colourWord = words.pop();
    const lengths = words.map(px);
    const c = colourWord ? colour(colourWord) : null;
    if (!c || lengths.length < 2 || lengths.length > 4 || lengths.some((n) => n === null)) return null;
    const [x, y, blur = 0, spread = 0] = lengths as number[];
    layers.push({
      color: c,
      offsetX: dimension(x!), offsetY: dimension(y!), blur: dimension(blur), spread: dimension(spread),
      ...(inset ? { inset: true } : {}),
    });
  }
  return layers.length === 1 ? layers[0]! : layers;
}

function gradient(value: string): Json | null {
  const m = /^linear-gradient\((.*)\)$/s.exec(value.trim());
  if (!m) return null;
  const stops: JsonObject[] = [];
  for (const part of splitTop(m[1]!, ",")) {
    const words = splitTop(part, " ");
    const c = colour(words[0] ?? "");
    if (!c) continue; // the direction, e.g. "in oklab 270deg"
    const position = words[1]?.endsWith("%") ? round(parseFloat(words[1]) / 100) : null;
    if (position === null) return null;
    stops.push({ color: c, position });
  }
  return stops.length >= 2 ? stops : null;
}

/** One CSS value as a DTCG type and value, or the reason it has none. */
function convert(name: string, css: string): Converted | { omit: string } {
  const value = css.trim();
  if (/^-?[\d.]+$/.test(value) && !/^--ui-(?:space|radius|stroke)-/.test(name)) {
    const n = Number(value);
    if (/-weight$|^--ui-weight-/.test(name)) return { type: "fontWeight", value: n };
    return { type: "number", value: n };
  }
  if (/^--ui-font-/.test(name)) {
    return { type: "fontFamily", value: splitTop(value, ",").map((f) => f.replace(/^["']|["']$/g, "")) };
  }
  const c = colour(value);
  if (c) return { type: "color", value: c };
  const p = px(value);
  if (p !== null) return { type: "dimension", value: dimension(p), ...(/rem$/.test(value) ? { source: value } : {}) };
  const em = /^(-?\d*\.?\d+)em$/.exec(value);
  if (em) {
    const role = TYPE_ROLES[name.replace(/-tracking$/, "") as keyof typeof TYPE_ROLES];
    if (!role) return { omit: "an em length outside a type role has no size to convert against" };
    return { type: "dimension", value: dimension(round(Number(em[1]) * role.px)), source: value, note: `${value} at ${role.px}px` };
  }
  const clamp = /^clamp\(\s*([^,]+),[^,]+,\s*([^)]+)\)$/.exec(value);
  if (clamp) {
    const min = px(clamp[1]!), max = px(clamp[2]!);
    if (min !== null && max !== null) {
      return { type: "dimension", value: dimension(max), source: value, note: `Fluid, ${min}px at the smallest width to ${max}px at desktop width` };
    }
  }
  const time = /^(\d*\.?\d+)(ms|s)$/.exec(value);
  if (time) return { type: "duration", value: { value: Number(time[1]), unit: time[2]! } };
  const bezier = /^cubic-bezier\(([^)]+)\)$/.exec(value);
  if (bezier) {
    const points = bezier[1]!.split(",").map(Number);
    if (points.length === 4 && points.every(Number.isFinite)) return { type: "cubicBezier", value: points };
  }
  if (value.startsWith("linear(")) return { omit: "a linear() easing has no DTCG type (cubicBezier is four points)" };
  if (/^linear-gradient\(/.test(value)) {
    const stops = gradient(value);
    if (stops) return { type: "gradient", value: stops, source: value, note: "The CSS direction and interpolation are in the source value; the format records stops only" };
  }
  const s = shadow(value);
  if (s) return { type: "shadow", value: s };
  if (/^[\d.]+ch$/.test(value)) return { omit: "a ch length has no DTCG unit (px or rem)" };
  if (value.includes("var(")) return { omit: "a CSS shorthand built from other tokens" };
  return { omit: "no DTCG type fits this value" };
}

const ALIAS = /^var\((--ui-[\w-]+)\)$/;
const TRANSITION = /^var\((--ui-[\w-]+)\)\s+var\((--ui-[\w-]+)\)$/;
const SCHEMED_TYPES = new Set(["color", "shadow", "gradient"]);

/**
 * Theme zero (or any resolved pair) as DTCG files. Pure: the caller writes
 * them, and `scripts/build-dtcg.mjs` keeps the checked-in copies current.
 */
export function toDtcg(pair: ResolvedPair, options: DtcgOptions = {}): DtcgOutput {
  const name = options.name ?? "theme";
  const title = options.title ?? "Diorama UI";

  const raw = new Map<string, { light: string; dark: string }>();
  for (const [token, value] of Object.entries(FIXED_TOKEN_VALUES)) raw.set(token, { light: value, dark: value });
  for (const token of SCHEME_ONLY_TOKENS as readonly SchemeOnlyToken[]) raw.set(token, SCHEME_TOKEN_VALUES[token]);
  for (const token of BRANDABLE_TOKENS as readonly BrandableToken[]) raw.set(token, { light: pair.light[token], dark: pair.dark[token] });

  const omitted: DtcgOmission[] = [];
  type Entry = { token: string; path: string[]; schemed: boolean; light: Converted | string; dark: Converted | string };
  const entries = new Map<string, Entry>();

  // Literal values first, so an alias knows where its target landed.
  for (const [token, { light, dark }] of raw) {
    if (ALIAS.test(light.trim()) || ALIAS.test(dark.trim()) || TRANSITION.test(light.trim())) continue;
    const l = convert(token, light), d = convert(token, dark);
    if ("omit" in l || "omit" in d) {
      omitted.push({ token, value: light, reason: "omit" in l ? l.omit : (d as { omit: string }).omit });
      continue;
    }
    const schemed = SCHEMED_TYPES.has(l.type) || JSON.stringify(l.value) !== JSON.stringify(d.value);
    entries.set(token, { token, path: [...groupOf(token, l.type === "color" || isColourToken(token)), token.slice(5)], schemed, light: l, dark: d });
  }
  const ref = (target: string) => `{${entries.get(target)!.path.join(".")}}`;
  function typeOf(entry: Entry): string {
    const v = entry.light;
    return typeof v === "string" ? typeOf(entries.get(v)!) : v.type;
  }

  // Aliases, followed until they reach an emitted token or fail.
  for (let pass = 0; pass < 5; pass++) {
    for (const [token, { light, dark }] of raw) {
      if (entries.has(token) || omitted.some((o) => o.token === token)) continue;
      const pairOfRefs = TRANSITION.exec(light.trim());
      if (pairOfRefs && light === dark) {
        const [, duration, easing] = pairOfRefs as unknown as [string, string, string];
        const d = entries.get(duration), e = entries.get(easing);
        if (d && e && typeOf(d) === "duration" && typeOf(e) === "cubicBezier") {
          const value: Json = { duration: ref(duration), delay: { value: 0, unit: "ms" }, timingFunction: ref(easing) };
          const converted: Converted = { type: "transition", value, source: light };
          entries.set(token, { token, path: [...groupOf(token, false), token.slice(5)], schemed: false, light: converted, dark: converted });
        }
        continue;
      }
      const lt = ALIAS.exec(light.trim())?.[1], dt = ALIAS.exec(dark.trim())?.[1];
      if (!lt || !dt) continue;
      const lTarget = entries.get(lt), dTarget = entries.get(dt);
      if (!lTarget || !dTarget) continue;
      const colourish = lTarget.light !== undefined && typeof lTarget.light !== "string" && lTarget.light.type === "color";
      entries.set(token, {
        token, path: [...groupOf(token, colourish || isColourToken(token)), token.slice(5)],
        schemed: lTarget.schemed || dTarget.schemed || lt !== dt, light: lt, dark: dt,
      });
    }
  }
  for (const [token, { light }] of raw) {
    if (!entries.has(token) && !omitted.some((o) => o.token === token)) {
      omitted.push({ token, value: light, reason: TRANSITION.test(light.trim()) ? "a transition whose easing the format leaves out" : "an alias to a token the format leaves out" });
    }
  }

  const token = (entry: Entry, scheme: "light" | "dark"): JsonObject => {
    const v = entry[scheme];
    const use = TYPE_ROLE_USE[entry.token] ?? sizeDescription(entry.token);
    const description = colourDescription(entry.token) ?? (use ? `${use}.` : null);
    const ext: JsonObject = { css: entry.token };
    const out: JsonObject = { $type: typeOf(entry) };
    if (typeof v === "string") {
      out.$value = ref(v);
    } else {
      out.$value = v.value;
      if (v.source) ext.value = v.source;
    }
    const note = typeof v === "string" ? undefined : v.note;
    const text = [description, note ? `${note}.` : null].filter(Boolean).join(" ");
    if (text) out.$description = text;
    out.$extensions = { [EXT]: ext };
    return out;
  };

  const place = (root: JsonObject, path: string[], value: JsonObject) => {
    let node = root;
    for (const key of path.slice(0, -1)) {
      if (!(key in node)) {
        node[key] = GROUP_DESCRIPTIONS[key] && node === root ? { $description: GROUP_DESCRIPTIONS[key]! } : {};
      }
      node = node[key] as JsonObject;
    }
    node[path.at(-1)!] = value;
  };

  const header = (scheme: string | null): JsonObject => ({
    $description: [
      `${title}, ${scheme ? `${scheme} scheme` : "scheme-independent tokens"}. GENERATED by @bydiorama/tokens (emit/dtcg.ts); do not edit.`,
      "A token's name is its CSS variable without --ui-, and $extensions[\"bydiorama.ui\"].css names the variable.",
      "Dimensions are px: rem at 16px, a fluid size at its maximum, a type role's tracking at that role's size; the CSS value is kept under value where it differs.",
      "Theme zero at default density.",
    ].join(" "),
  });

  const base = header(null), light = header("light"), dark = header("dark");
  for (const entry of entries.values()) {
    if (entry.schemed) {
      place(light, entry.path, token(entry, "light"));
      place(dark, entry.path, token(entry, "dark"));
    } else {
      place(base, entry.path, token(entry, "light"));
    }
  }

  // One typography style per role, built from the role's own tokens.
  for (const [role, spec] of Object.entries(TYPE_ROLES)) {
    if (!entries.has(role)) continue;
    const part = (suffix: string, fallback: Json) => (entries.has(`${role}${suffix}`) ? ref(`${role}${suffix}`) : fallback);
    place(base, ["typography", role.slice("--ui-text-".length)], {
      $type: "typography",
      $value: {
        fontFamily: entries.has("--ui-font-body") ? ref("--ui-font-body") : "Aspekta",
        fontSize: ref(role),
        fontWeight: part("-weight", spec.weight),
        letterSpacing: part("-tracking", dimension(round(parseFloat(spec.tracking) * spec.px))),
        lineHeight: part("-leading", spec.leading),
      },
      $description: `${TYPE_ROLE_USE[role] ?? role}.`,
      // Not `css`: a style is several variables, named by its role.
      $extensions: { [EXT]: { typeRole: role } },
    });
  }

  const resolver: JsonObject = {
    name: title,
    version: DTCG_VERSION,
    description: `${title}: the scheme-independent tokens, then the light or dark scheme.`,
    sets: { base: { sources: [{ $ref: "base.tokens.json" }] } },
    modifiers: {
      scheme: {
        description: "Colour scheme. Colours, shadows and gradients change; nothing else does.",
        contexts: { light: [{ $ref: "light.tokens.json" }], dark: [{ $ref: "dark.tokens.json" }] },
        default: "light",
      },
    },
    resolutionOrder: [{ $ref: "#/sets/base" }, { $ref: "#/modifiers/scheme" }],
  };

  const text = (value: Json) => `${JSON.stringify(value, null, 2)}\n`;
  return {
    files: {
      "base.tokens.json": text(base),
      "light.tokens.json": text(light),
      "dark.tokens.json": text(dark),
      [`${name}.resolver.json`]: text(resolver),
    },
    omitted,
  };
}
