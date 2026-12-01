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
    use: "The one accent: primary button, checked checkbox, radio and switch, selected date. -legible where it stands alone on a surface (progress fill, icon); -subtle for a selected row",
    notFor: "status or decoration",
    pairs: [["--ui-bg-accent", "--ui-text-on-accent"], ["--ui-bg-accent-subtle", "--ui-text-primary"]],
  },
  {
    name: "Status",
    tokens: ["--ui-intent-*", "--ui-bg-danger-solid", "--ui-text-on-danger-*"],
    match: /^--ui-(?:intent-[a-z-]+|bg-danger-solid|text-on-danger-(?:solid|subtle))$/,
    use: "Status only: messages, badges, validation, a destructive button",
    notFor: "a checked control, a primary action, progress or decoration",
    ink: "each -fg on its -bg, --ui-text-on-danger-solid on --ui-bg-danger-solid",
    pairs: [
      ["--ui-intent-success-bg", "--ui-intent-success-fg"],
      ["--ui-intent-warning-bg", "--ui-intent-warning-fg"],
      ["--ui-intent-danger-bg", "--ui-intent-danger-fg"],
      ["--ui-intent-info-bg", "--ui-intent-info-fg"],
      ["--ui-bg-danger-solid", "--ui-text-on-danger-solid"],
    ],
  },
  {
    name: "Data",
    tokens: ["--ui-data-*"],
    match: /^--ui-data-[a-z0-9-]+$/,
    use: "Charts and data series only: -solid for marks, -bg with -fg for a series label",
    notFor: "buttons, borders, chips, row edges or decoration",
  },
  {
    name: "Inverse",
    tokens: ["--ui-bg-inverse*", "--ui-text-inverse*", "--ui-bg-emphasis*", "--ui-text-on-emphasis"],
    match: /^--ui-(?:bg-inverse(?:-[a-z]+)?|text-inverse(?:-[a-z]+)?|bg-emphasis(?:-[a-z]+)?|text-on-emphasis)$/,
    use: "A dark band, a tooltip, a strong secondary button",
    pairs: [["--ui-bg-inverse", "--ui-text-inverse"], ["--ui-bg-emphasis", "--ui-text-on-emphasis"]],
  },
  {
    name: "Media",
    tokens: ["--ui-bg-media*", "--ui-text-on-media*"],
    match: /^--ui-(?:bg-media(?:-[a-z]+)?|text-on-media(?:-[a-z]+)?)$/,
    use: "Captions and controls over photos and video",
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
    use: "Edges: subtle for dividers, cards and a resting field (default when hovered), control for an unchecked checkbox or radio, strong for emphasis and an off switch, focus for the focus ring",
  },
  {
    name: "Text",
    tokens: ["--ui-text-primary", "--ui-text-secondary", "--ui-text-muted", "--ui-text-link*"],
    match: /^--ui-text-(?:primary|secondary|muted|disabled|placeholder|link(?:-hover)?|on-muted)$/,
    use: "Ink on surfaces: primary for content, secondary for support, muted for metadata, placeholder, disabled, link",
    notFor: "fills",
  },
  {
    name: "Surface",
    tokens: ["--ui-bg-base", "--ui-bg-surface", "--ui-bg-elevated", "--ui-bg-sunken", "--ui-bg-field"],
    match: /^--ui-(?:bg-[a-z-]+|gradient-brand)$/,
    use: "Page, panels, cards, fields, and rows when hovered or selected",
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
