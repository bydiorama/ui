/**
 * What each colour token is FOR.
 *
 * The contract says which tokens a theme must supply; nothing said which job
 * each one does. A model reading only names drew checked checkboxes in
 * `--ui-intent-success-fg` and buttons, chips and row edges in
 * `--ui-data-cat-*` (bydiorama/ui-evals, results/2026-12-01-step-0.md). This
 * file is the one place that says it, read by the MCP server's foundations,
 * the site's token reference and the Paper token descriptions.
 *
 * Families are matched in order, first match wins, so a broad family sits
 * after the narrow ones it would otherwise swallow. `roles.test.ts` fails when
 * a colour token in the contract matches no family, and when a pair is not one
 * the contrast audit measures.
 */

import type { BrandableToken } from "./contract.ts";

export interface ColourRole {
  /** Short family name, e.g. "Accent". */
  name: string;
  /** Which colour tokens belong to the family. */
  match: RegExp;
  /** The family's tokens as short globs, for one line of guidance. */
  tokens: readonly string[];
  /** The jobs this family does. */
  use: string;
  /** Jobs it is mistaken for. */
  notFor?: string;
  /** How to say the pairs in one phrase, when listing them would be long. */
  ink?: string;
  /** Fill, then the ink that goes on it. Each pair is in CONTRAST_PAIRS. */
  pairs?: ReadonlyArray<readonly [fill: BrandableToken, ink: BrandableToken]>;
}

export const COLOUR_ROLES: readonly ColourRole[] = [
  {
    name: "Accent",
    tokens: ["--ui-bg-accent*", "--ui-text-on-accent"],
    match: /^--ui-(?:bg-accent(?:-[a-z-]+)?|text-on-accent|gradient-accent)$/,
    // A selected date and a selected table row are -subtle (calendar.tsx,
    // table.tsx); the index once listed the date under the plain accent.
    // Every -legible pair is measured as a non-text mark (progress, slider,
    // chat-tasks docs); a to-do run set a heading's word and an eyebrow in
    // it (bydiorama/ui-evals, results/2026-12-02-step-6.md).
    use: "The one accent: primary button, checked checkbox and radio. -legible where it stands alone on a surface (switch track, progress fill, icon), as a mark and never as text: accent-coloured text is --ui-text-link; -subtle for a selected date or table row",
    notFor: "status or decoration",
    pairs: [["--ui-bg-accent", "--ui-text-on-accent"], ["--ui-bg-accent-subtle", "--ui-text-primary"]],
  },
  {
    name: "Status",
    tokens: ["--ui-intent-*", "--ui-bg-danger-solid", "--ui-text-on-danger-*"],
    match: /^--ui-(?:intent-[a-z-]+|bg-danger-solid|text-on-danger-(?:solid|subtle))$/,
    use: "Status only: messages, badges, validation, a destructive button",
    notFor: "a checked control, a primary action, progress or decoration",
    // The danger button and badge set --ui-text-on-danger-subtle on the
    // danger -bg (button.tsx, badge.tsx); "each -fg on its -bg" alone sent a
    // model to -fg there.
    ink: "each -fg on its -bg (a danger button or badge label takes --ui-text-on-danger-subtle), --ui-text-on-danger-solid on --ui-bg-danger-solid",
    pairs: [
      ["--ui-intent-success-bg", "--ui-intent-success-fg"],
      ["--ui-intent-warning-bg", "--ui-intent-warning-fg"],
      ["--ui-intent-danger-bg", "--ui-intent-danger-fg"],
      ["--ui-intent-info-bg", "--ui-intent-info-fg"],
      ["--ui-bg-danger-solid", "--ui-text-on-danger-solid"],
    ],
  },
  {
    // Before "Data", which would otherwise swallow them. A magnitude is read
    // as "more", so its steps are one hue in order; a categorical slot used
    // to shade one reads as a different thing, not a bigger one.
    name: "Sequential data",
    tokens: ["--ui-data-seq-*", "--ui-text-on-data-seq-*"],
    match: /^--ui-(?:data-seq-[1-7]|text-on-data-seq-[1-7])$/,
    use: "A Heatmap cell's fill for an amount: step 1 the least and nearest the page, step 7 the most, in the accent's hue; a value printed in a cell takes its step's --ui-text-on-data-seq-* ink",
    notFor: "categories or series (those are --ui-data-cat-*), values above and below a reference (diverging), status, or decoration",
    pairs: [1, 2, 3, 4, 5, 6, 7].map((i) => [`--ui-data-seq-${i}`, `--ui-text-on-data-seq-${i}`] as [BrandableToken, BrandableToken]),
  },
  {
    name: "Diverging data",
    tokens: ["--ui-data-div-*", "--ui-text-on-data-div-*"],
    match: /^--ui-(?:data-div-(?:neg-[1-3]|mid|pos-[1-3])|text-on-data-div-(?:neg-[1-3]|mid|pos-[1-3]))$/,
    use: "A Heatmap cell's fill for a value above or below a reference (a change, a deviation from target): -mid at the reference, -neg-1 to -3 below it in orange, -pos-1 to -3 above it in blue, 3 the furthest; a value printed in a cell takes its step's --ui-text-on-data-div-* ink",
    notFor: "an amount with no reference (sequential), good and bad (status), categories, or decoration",
    pairs: (["neg-3", "neg-2", "neg-1", "mid", "pos-1", "pos-2", "pos-3"] as const).map(
      (k) => [`--ui-data-div-${k}`, `--ui-text-on-data-div-${k}`] as [BrandableToken, BrandableToken],
    ),
  },
  {
    name: "Data",
    tokens: ["--ui-data-cat-*", "--ui-data-informational-*", "--ui-data-commercial-*", "--ui-data-transactional-*", "--ui-data-navigational-*"],
    match: /^--ui-data-[a-z0-9-]+$/,
    use: "Charts and data series only: -solid for marks, -bg with -fg for a series label",
    notFor: "buttons, borders, chips, row edges or decoration",
  },
  {
    // The page's own ink as a fill. Emphasis was listed here as "a dark
    // band, a tooltip", which held in theme zero only: emphasis derives from
    // the accent, so under a brand it is the brand colour (#1672C4 in
    // Hockney) and a model drew it dark.
    name: "Inverse",
    tokens: ["--ui-bg-inverse*", "--ui-text-inverse*"],
    match: /^--ui-(?:bg-inverse(?:-[a-z]+)?|text-inverse(?:-[a-z]+)?)$/,
    use: "The page's ink as a fill: a dark band, the inverse button. It inverts with the scheme",
    pairs: [["--ui-bg-inverse", "--ui-text-inverse"]],
  },
  {
    name: "Emphasis",
    tokens: ["--ui-bg-emphasis*", "--ui-text-on-emphasis"],
    match: /^--ui-(?:bg-emphasis(?:-[a-z]+)?|text-on-emphasis)$/,
    use: "A tooltip's fill. The ink in theme zero and the accent under a brand, so take it from the token",
    notFor: "a dark band or a ground for media (inverse and media are)",
    pairs: [["--ui-bg-emphasis", "--ui-text-on-emphasis"]],
  },
  {
    name: "Media",
    tokens: ["--ui-bg-media*", "--ui-text-on-media*"],
    match: /^--ui-(?:bg-media(?:-[a-z]+)?|text-on-media(?:-[a-z]+)?)$/,
    use: "Over photos and video: media as a control's fill and, at 72%, a caption scrim; media-floor is that scrim as an opaque colour, the ground to draw on-media ink against",
    pairs: [["--ui-bg-media-floor", "--ui-text-on-media"]],
  },
  {
    name: "Navigation",
    tokens: ["--ui-nav-*"],
    match: /^--ui-nav-(?:bg|ink|border|hover-bg|active-bg|active-ink)(?:-[a-z-]+)?$/,
    use: "The navigation sidebar and its items",
    pairs: [["--ui-nav-active-bg", "--ui-nav-active-ink"]],
  },
  {
    name: "Border",
    tokens: ["--ui-border-*", "--ui-focus-ring-color"],
    match: /^--ui-(?:border-[a-z]+|focus-ring-color)$/,
    // A field rests on subtle and steps to default on hover (Input, Select,
    // Textarea, Combobox, DatePicker); control is the unchecked checkbox and
    // radio. The first eval index said "control for a field" and every MCP run
    // drew field edges in it (bydiorama/ui-evals, round 1).
    use: "Edges: subtle for dividers, cards and a resting field (default when hovered), control for an unchecked checkbox or radio and an outline button's ring, strong for an edge that must stand out and an off switch, focus for a focused field's edge, --ui-focus-ring-color for the 2px ring outside it",
  },
  {
    name: "Text",
    tokens: ["--ui-text-primary", "--ui-text-secondary", "--ui-text-muted", "--ui-text-placeholder", "--ui-text-disabled", "--ui-text-link*"],
    match: /^--ui-text-(?:primary|secondary|muted|disabled|placeholder|link(?:-hover)?|on-muted)$/,
    // Each job named with its own token: "muted for metadata, placeholder,
    // disabled, link" read as muted being the link colour.
    use: "Ink on surfaces: primary for content, secondary for support, muted for metadata; placeholder, disabled and link each take their own token",
    notFor: "fills",
  },
  {
    name: "Surface",
    tokens: ["--ui-bg-base", "--ui-bg-surface", "--ui-bg-elevated", "--ui-bg-sunken", "--ui-bg-field", "--ui-bg-hover", "--ui-bg-selected"],
    match: /^--ui-(?:bg-[a-z-]+|gradient-brand)$/,
    use: "Page (base), panels (surface), cards (elevated), wells (sunken), fields (field); hover for a hovered row, selected for a chosen tab or diagram node",
  },
];

/** Type-role tokens share the `--ui-text-` prefix with ink and are not colours. */
const TYPE_ROLE = /^--ui-text-(?:display|title|body|label|caption|footnote|button|figure|dense)(?:-|$)/;
const COLOUR = /^--ui-(?:text-|bg-|border-|focus-ring-color$|intent-|data-|gradient-|nav-(?:bg|ink|border|hover-bg|active-bg|active-ink))/;

/** Whether a contract token is a colour, as opposed to a size, type or shape token. */
export function isColourToken(name: string): boolean {
  return COLOUR.test(name) && !TYPE_ROLE.test(name);
}

/** Contract tokens a glob such as `--ui-bg-accent*` names. */
export function expandGlob(glob: string, names: readonly string[]): string[] {
  const pattern = new RegExp(`^${glob.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*")}$`);
  return names.filter((name) => pattern.test(name));
}

/** The family a colour token belongs to: the first that matches. */
export function colourRoleOf(name: string): ColourRole | undefined {
  return isColourToken(name) ? COLOUR_ROLES.find((role) => role.match.test(name)) : undefined;
}

/**
 * A colour token's description, for any tool that shows one beside the token:
 * its family, the family's job, what it is not for, and the ink that goes on
 * it or the fill it goes on. Null when the token is not a colour in a family.
 * The DTCG files carry it as `$description`; the Paper files take it from them.
 */
export function colourDescription(name: string): string | null {
  const role = colourRoleOf(name);
  if (!role) return null;
  const pairs = COLOUR_ROLES.flatMap((entry) => entry.pairs ?? []);
  const inkOn = pairs.filter(([fill]) => fill === name).map(([, ink]) => ink);
  const goesOn = pairs.filter(([, ink]) => ink === name).map(([fill]) => fill);
  return [
    `${role.name}. ${role.use}.`,
    role.notFor ? `Not for ${role.notFor}.` : "",
    inkOn.length ? `Text and icons on it: ${inkOn.join(", ")}.` : "",
    goesOn.length ? `Goes on ${goesOn.join(", ")}.` : "",
  ].filter(Boolean).join(" ");
}

/**
 * What each type role is FOR, the type counterpart of COLOUR_ROLES. Before
 * this lived here it was typed into the Paper baseline file by hand, so a
 * Figma file or a code-only reader had no way to learn it. Keyed by the
 * role's size token; `roles.test.ts` fails when a role in TYPE_ROLES has no
 * entry, or an entry names no role.
 */
export const TYPE_ROLE_USE: Readonly<Record<string, string>> = {
  "--ui-text-display-lg": "Page hero heading",
  "--ui-text-display-md": "Large section heading",
  "--ui-text-title-lg": "Page title",
  "--ui-text-title-md": "Section or card title",
  "--ui-text-title-sm": "Small heading, group title",
  "--ui-text-body-lg": "Large body text",
  "--ui-text-body-md": "Default body and list row text",
  "--ui-text-body-sm": "Compact body text",
  "--ui-text-label-md": "Field label",
  "--ui-text-label-sm": "Badge, tag and small control label",
  "--ui-text-caption": "Small label text at 600: avatar initials, a message's meta line",
  "--ui-text-footnote": "Quiet supporting text: field help, a timestamp, a chart tick",
  "--ui-text-button-lg": "Large button label",
  "--ui-text-button-sm": "Small and medium button label",
  "--ui-text-figure": "A headline number in a stat tile or chart card",
  "--ui-text-dense-md": "Regular running text in a dense 32px row",
  "--ui-text-dense-sm": "Regular running text in a dense 28px row",
};

/**
 * What each size token is for, where its name does not say it. The Paper
 * baseline file carried these as hand-typed descriptions; here they reach
 * the DTCG files and every tool generated from them. First match wins.
 */
export const SIZE_USE: ReadonlyArray<readonly [RegExp, string]> = [
  [/^--ui-font-body$/, "All UI text"],
  [/^--ui-font-display$/, "Display text a component opts into; Aspekta in theme zero"],
  [/^--ui-space-(?:xs|sm|md|lg|xl|2xl|3xl|4xl)$/, "Base space step: every gap and padding is one of these"],
  [/^--ui-control-(?:sm|md|lg)-height$/, "Button, icon button and toggle height"],
  [/^--ui-field-(?:sm|md|lg)-height$/, "Text input, select and combobox height"],
  [/^--ui-hit-area-min$/, "Smallest pointer target"],
  [/^--ui-hit-area-touch$/, "Smallest touch target"],
  [/^--ui-stroke-default$/, "Default border and divider width"],
  [/^--ui-stroke-hairline$/, "Edge of a control or field, drawn as a ring"],
  [/^--ui-stroke-thick$/, "Chart lines, an emphasised edge"],
  [/^--ui-radius-sm$/, "Checkbox, badge, a menu or list row"],
  [/^--ui-radius-md$/, "Controls, fields, menus and popovers"],
  [/^--ui-radius-lg$/, "Cards and panels"],
  [/^--ui-radius-xl$/, "The largest corner step"],
  [/^--ui-radius-full$/, "Pills, switches and avatars"],
];

/** A size token's description from SIZE_USE, or null. */
export function sizeDescription(name: string): string | null {
  return SIZE_USE.find(([pattern]) => pattern.test(name))?.[1] ?? null;
}
