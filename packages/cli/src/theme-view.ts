/**
 * Themes in the MCP server's answers (ADR 0033): the presets, one preset in
 * detail, `ui_theme`'s resolve, and the values of a theme laid into the
 * generated data, which carries theme zero's.
 *
 * Every value is read the same way: the theme becomes a stylesheet
 * (`toThemeStylesheet`, the file `bydiorama-ui theme` writes) and that is
 * read by `theme-text.ts`, the reader that built the data from theme zero's.
 * A project's own stylesheet, edited or not, goes through the same reader.
 */

import { foundations, readTheme, resolveValue, tokenGroups, typeValue, type ThemeText } from "./theme-text.ts";
import { COLOUR_ROLES, parseColor, PRESETS, presetSeed, resolvePreset, resolveThemePair, toThemeStylesheet, validateSeed, type PresetName, type ResolvedPair, type SeedChanges, type ThemeSeed } from "./tokens.ts";

export interface ThemedData {
  foundations?: string;
  tokens: Record<string, string>;
  items: ReadonlyArray<{ name: string; design: string; code: string }>;
}

/** A resolved pair read back as theme text. */
export function pairText(pair: ResolvedPair): ThemeText {
  return readTheme(toThemeStylesheet(pair, { header: [] }));
}

let zero: ThemeText | undefined;
/** Theme zero as theme-zero.css has it: the values the generated data carries. */
export function zeroText(): ThemeText {
  return (zero ??= pairText(resolvePreset("zero")));
}

/**
 * `data` with `theme`'s values in place of theme zero's: the foundations and
 * token groups re-read, and every `value (--token)` and `- --token: value` in
 * the design views rewritten where the two themes differ. Colours in design
 * views are token names, so only sizes, radii, strokes and type change there.
 */
export function withTheme<T extends ThemedData>(data: T, theme: ThemeText): T {
  const base = zeroText();
  const rewrite = (text: string) => {
    for (const token of new Set(text.match(/--ui-[\w-]+/g) ?? [])) {
      for (const read of [resolveValue, typeValue]) {
        const from = read(token, base), to = read(token, theme);
        if (!from || !to || from === to) continue;
        text = text.replaceAll(`${from} (${token})`, `${to} (${token})`).replaceAll(`- ${token}: ${from}\n`, `- ${token}: ${to}\n`);
      }
    }
    return text;
  };
  return {
    ...data,
    foundations: foundations(theme, COLOUR_ROLES),
    tokens: tokenGroups(theme),
    items: data.items.map((item) => ({ ...item, design: rewrite(item.design) })),
  };
}

/** `data` with a line under the title of each component the project changed. */
export function withModified<T extends ThemedData>(data: T, modified: Record<string, readonly string[]>): T {
  const note = (files: readonly string[]) =>
    `> Changed in this project: ${files.map((file) => `\`${file}\``).join(", ")} differ${files.length === 1 ? "s" : ""} from the shipped version. Read the file: where it disagrees with this page, the file is right.`;
  const mark = (text: string, files: readonly string[]) => text.replace(/^(# .*\n)/, `$1\n${note(files)}\n`);
  return {
    ...data,
    items: data.items.map((item) => (modified[item.name] ? { ...item, design: mark(item.design, modified[item.name]!), code: mark(item.code, modified[item.name]!) } : item)),
  };
}

const KEY_TOKENS = ["--ui-bg-base", "--ui-bg-surface", "--ui-bg-elevated", "--ui-text-primary", "--ui-text-muted", "--ui-border-subtle", "--ui-bg-accent", "--ui-text-on-accent", "--ui-text-link"];
const KEY_SIZES = ["--ui-control-radius-md", "--ui-radius-md", "--ui-radius-lg", "--ui-stroke-default", "--ui-shadow-md"];

const presetNames = () => Object.keys(PRESETS) as PresetName[];
const findPreset = (name: string) => presetNames().find((key) => key === name.trim().toLowerCase());

function keyValues(theme: ThemeText): string[] {
  return [...KEY_TOKENS, ...KEY_SIZES].map((token) => `- ${token}: ${resolveValue(token, theme) ?? "?"}`);
}

/** `ui_get themes`. */
export function themesIndex(current: string): string {
  const lines = presetNames().map((name) => {
    const { title, mood, suits, seed } = PRESETS[name];
    const shape = (seed as ThemeSeed).shape;
    return `- ${name} (${title}, ${mood}): ${suits} Accent ${seed.colors.accent}; ${shape?.controlShape === "full" ? "pill" : "rounded"} controls; shadow ${shape?.shadow ?? "standard"}.`;
  });
  return [
    "# Themes",
    `Answers now use ${current}.`,
    "A preset is a starting point. Pick the one closest to the brief, then change seed fields with ui_theme: colors, dark, neutrals, typography, shape, chrome. The resolver derives every token from them and keeps text contrast at AA.",
    // A to-do brief asked for a different display face, pill buttons, subtle
    // gradients and elevation; the model found none of the fields that give
    // them and drew each by hand (bydiorama/ui-evals, results/2026-12-02-step-6.md).
    "Aspekta sets all text. A brief's words map to seed fields: a different face for headings is typography.fontDisplay and one for text typography.fontBody, each a single family the design tool has (keep Aspekta wherever the brief asks for no other); pill-shaped controls are shape.controlShape \"full\"; elevation is shape.shadow (none, subtle, standard, strong). A subtle gradient on a button, badge or progress fill is the sheen effect (ui_get effects).",
    "The accent fills the primary action and, unless colors.link is set, colours links and focus. For an ink primary action with coloured links, set colors.accent to the ink and colors.link to the link colour. On a white page with white cards, neutrals \"ink\" warms the hover and selected greys with the ink's hue.",
    lines.join("\n"),
    "ui_get themes/<name> gives a preset's seed and its values.",
  ].join("\n\n") + "\n";
}

/** `ui_get themes/<name>`, or null for an unknown name. */
export function themeView(raw: string): string | null {
  const name = findPreset(raw);
  if (!name) return null;
  const { title, mood, suits, seed } = PRESETS[name];
  return [
    `# Theme: ${title}`,
    `${mood}. ${suits}`,
    `## Seed\n\`\`\`json\n${JSON.stringify(seed, null, 2)}\n\`\`\``,
    `## Values (light, dark in brackets)\n${keyValues(pairText(resolvePreset(name))).join("\n")}`,
    `## Use it\n- Draw with it: ui_theme {"preset": "${name}"}; later answers use its values.\n- In code: \`npx @bydiorama/ui theme --preset ${name} --out src/styles/theme.css\` writes the stylesheet and records it in ui.config.json.`,
  ].join("\n\n") + "\n";
}

const SEED_KEYS = new Set(["colors", "dark", "neutrals", "typography", "shape", "chrome"]);

export type ThemeFormat = "summary" | "tokens" | "seed";

/** Tokens a design tool's token file holds: the Paper baseline's (design/paper/README.md), in its order. */
export const DESIGN_TOKENS = [
  "--ui-bg-base", "--ui-bg-surface", "--ui-bg-elevated", "--ui-bg-sunken", "--ui-bg-field", "--ui-bg-accent",
  "--ui-text-primary", "--ui-text-secondary", "--ui-text-muted", "--ui-text-on-accent", "--ui-border-subtle",
  "--ui-intent-success-fg", "--ui-intent-success-bg", "--ui-intent-warning-fg", "--ui-intent-warning-bg",
  "--ui-intent-danger-fg", "--ui-intent-danger-bg", "--ui-nav-bg", "--ui-nav-hover-bg",
  "--ui-data-cat-1-solid", "--ui-data-cat-2-solid", "--ui-bg-inverse", "--ui-text-inverse",
  "--ui-bg-accent-legible", "--ui-border-control", "--ui-bg-selected", "--ui-border-strong",
  // Input names it for the placeholder and a design file had no token for it,
  // so a run drew the placeholder in --ui-text-muted (bydiorama/ui-evals,
  // results/2026-12-02-step-6.md, run 3).
  "--ui-text-placeholder",
  // The Accent role says accent-coloured text is --ui-text-link, and no
  // design file had it, so a run set two words in --ui-bg-accent-legible,
  // a mark (bydiorama/ui-evals, results/2026-12-02-step-6.md, run 4).
  "--ui-text-link",
  // The display face too: a seed's typography.fontDisplay reached no design
  // tool without it, and a file's own display token kept whatever it held
  // (bydiorama/ui-evals, results/2026-12-02-step-6.md).
  "--ui-font-body", "--ui-font-display",
  ...["display-lg", "display-md", "title-lg", "title-md", "title-sm", "body-md", "body-sm", "label-md", "caption", "button-sm"].map((role) => `--ui-text-${role}`),
  ...["display-lg", "display-md", "title-lg", "title-md", "title-sm", "body-md", "body-sm", "label-md", "caption", "button-sm"].map((role) => `--ui-text-${role}-weight`),
  ...["xs", "sm", "md", "lg", "xl", "2xl", "3xl", "4xl"].map((step) => `--ui-space-${step}`),
  "--ui-control-sm-height", "--ui-control-md-height", "--ui-control-lg-height",
  "--ui-field-sm-height", "--ui-field-md-height", "--ui-field-lg-height",
  "--ui-hit-area-min",
  "--ui-stroke-default", "--ui-stroke-hairline", "--ui-stroke-thick",
  "--ui-radius-sm", "--ui-radius-md", "--ui-radius-lg", "--ui-radius-xl", "--ui-radius-full",
] as const;

/** One token as a design tool stores it: a light value, typed. Null when the theme lacks it. */
export function designToken(name: string, theme: ThemeText): { name: string; type: string; value: string } | null {
  const resolved = resolveValue(name, theme);
  if (!resolved) return null;
  const light = resolved.replace(/ \(dark [^)]*\)/g, "");
  if (name === "--ui-font-body" || name === "--ui-font-display") return { name, type: "fontFamily", value: `"${light.split(",")[0]!.trim().replace(/^["']|["']$/g, "")}"` };
  if (name.endsWith("-weight")) return { name, type: "fontWeight", value: light };
  if (/^--ui-text-(?:display|title|body|label|caption|footnote|button|figure|dense)/.test(name)) return { name, type: "fontSize", value: light.split("–").pop()!.trim() };
  if (/radius/.test(name)) return { name, type: "radius", value: light };
  if (/^--ui-(?:bg|text|border|intent|nav|data)-/.test(name)) return { name, type: "color", value: light };
  return { name, type: "spacing", value: light };
}

/** The seed `ui_theme` resolves: a preset with changes laid over it. A string is a problem to report. */
export function themeSeed(args: Record<string, unknown>): { name: PresetName; changes: SeedChanges } | string {
  const name = typeof args.preset === "string" && args.preset.trim() ? findPreset(args.preset) : "zero";
  if (!name) return `No preset "${String(args.preset)}". Presets: ${presetNames().join(", ")}.`;
  const changes = args.seed ?? {};
  if (typeof changes !== "object" || changes === null || Array.isArray(changes)) return "seed must be an object of seed fields: colors, dark, neutrals, typography, shape, chrome.";
  const unknown = Object.keys(changes).filter((key) => !SEED_KEYS.has(key));
  if (unknown.length) return `seed has ${unknown.join(", ")}; its fields are colors, dark, neutrals, typography, shape and chrome.`;
  return { name, changes: changes as SeedChanges };
}

/**
 * `ui_theme`: the resolve, and the text that reports it. `theme` is what
 * later answers draw with; it is absent when the seed was rejected.
 */
export function runUiTheme(args: Record<string, unknown>): { text: string; isError: boolean; theme?: ThemeText; label?: string } {
  const picked = themeSeed(args);
  if (typeof picked === "string") return { text: picked, isError: true };
  const { name, changes } = picked;
  const seed = presetSeed(name, changes);
  // A colour the resolver cannot read would print as it was typed and
  // escape the contrast audit.
  const unreadable = (["colors", "dark"] as const).flatMap((group) =>
    Object.entries((changes[group] ?? {}) as Record<string, unknown>)
      .filter(([, value]) => typeof value !== "string" || parseColor(value) === null)
      .map(([key, value]) => ({ path: `${group}.${key}`, message: `${JSON.stringify(value)} is not a colour; use hex or rgb().`, severity: "error" as const })));
  const issues = [...unreadable, ...validateSeed(seed), ...resolveThemePair(seed).issues];
  const errors = issues.filter((issue) => issue.severity === "error");
  if (errors.length) {
    return { text: `The seed was not applied:\n${errors.map((issue) => `- ${issue.path}: ${issue.message}`).join("\n")}\n`, isError: true };
  }
  const pair = resolvePreset(name, changes);
  const theme = pairText(pair);
  const changed = Object.keys(changes).length > 0;
  const label = changed ? `the ${name} preset with seed changes` : `the ${name} preset`;
  const format: ThemeFormat = args.format === "tokens" || args.format === "seed" ? args.format : "summary";
  const moved = (["light", "dark"] as const).flatMap((scheme) => [...new Set(pair.adjustments[scheme].map((a) => a.token))].map((token) => `${token} (${scheme})`));
  const notes = [
    ...issues.filter((issue) => issue.severity === "info").map((issue) => `- ${issue.path}: ${issue.message}`),
    ...(moved.length ? [`- The contrast audit moved ${moved.join(", ")} off the seed's colours, to keep text at AA and marks and edges at 3:1.`] : []),
  ];
  const head = `Applied ${label}. Later answers in this session (foundations, tokens, design views) use its values; nothing is written to disk.`;
  if (format === "tokens") {
    const tokens = DESIGN_TOKENS.map((token) => designToken(token, theme)).filter((entry) => entry !== null);
    // The run behind this wrote the colours and left the font tokens out, so
    // the file kept CSS font stacks, which Paper drew in its default face.
    return { text: `${head}\n\nTokens for a design tool's own token write (Paper: set_tokens on an existing file, create_tokens on a new one). Light values. Write every one, the fonts too: a token left out keeps the file's old value. A font token holds one family name; Paper draws a CSS font stack in its own default face. Then draw with references, var(--ui-bg-base), never these values typed in.\n\n\`\`\`json\n${JSON.stringify(tokens)}\n\`\`\`\n`, isError: false, theme, label };
  }
  if (format === "seed") {
    return {
      text: `${head}\n\nTo make it the project's theme, save this as theme/brand.json and run \`npx @bydiorama/ui theme --seed theme/brand.json --out src/styles/theme.css\`, which writes the stylesheet and records it in ui.config.json.\n\n\`\`\`json\n${JSON.stringify(seed, null, 2)}\n\`\`\`\n`,
      isError: false, theme, label,
    };
  }
  return {
    text: [head, `## Values (light, dark in brackets)\n${keyValues(theme).join("\n")}`, ...(notes.length ? [`## Notes\n${notes.join("\n")}`] : []), `format "tokens" gives the values for a design tool's token file; format "seed" gives the seed to save for code.`].join("\n\n") + "\n",
    isError: false, theme, label,
  };
}
