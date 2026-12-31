/** Typed documentation for Badge (CONVENTIONS §11). */

export const badgeDoc = {
  lead: "Gives a status a name, so colour does not have to explain it alone.",
  name: "Badge",
  status: "stable",
  summary: "A short status or selection label: five intents for a status, selected or unselected for a choice, two sizes, pill or rounded, with optional leading and trailing slots.",

  anatomy: [
    { part: "root", slot: "badge", notes: "A <span>. Carries data-intent for a status or data-selected for a choice, and data-size." },
    { part: "icon", slot: null, notes: "Leading mark, decorative." },
    { part: "label", slot: null, notes: "children." },
    { part: "iconEnd", slot: null, notes: "Trailing mark. Pass a real <button> here when it should be actionable." },
  ],

  states: [
    { state: "selected", draw: "--ui-bg-accent fill and 1px edge, label in --ui-text-on-accent" },
    { state: "unselected", draw: "--ui-bg-base fill, 1px --ui-border-subtle edge, label in --ui-text-muted" },
    { state: "neutral", draw: "--ui-bg-sunken fill, 1px --ui-border-subtle edge, label in --ui-text-muted. For a category with no intent" },
    { state: "info", draw: "--ui-intent-info-bg fill, no edge, label in --ui-intent-info-fg" },
    { state: "success", draw: "--ui-intent-success-bg fill, no edge, label in --ui-intent-success-fg" },
    { state: "warning", draw: "--ui-intent-warning-bg fill, no edge, label in --ui-intent-warning-fg" },
    { state: "danger", draw: "--ui-intent-danger-bg fill, no edge, label in --ui-text-on-danger-subtle" },
  ],

  composition: `
Badge
├─ icon?      ReactElement — a decorative mark before the label
├─ children   ReactNode — the label
└─ iconEnd?   ReactElement — arrow, check, or a real <button> for remove
  `.trim(),

  props: {
    intent: {
      type: '"neutral" | "info" | "success" | "warning" | "danger"',
      notes:
        "A STATUS: tinted labels with no border, so a row of them reads as data rather than controls. The same prop name in Banner, Toast, Avatar and Meter. Set intent or isSelected, never both; the type takes one or the other. The old `variant` still works as a deprecated alias until the next minor version (#96).",
    },
    isSelected: {
      type: "boolean",
      default: "false",
      notes:
        "A CHOICE: true is the brand fill, false is outlined, and a badge with no intent is an unselected choice. Multiselect's chips and ChatQuestionnaire's answers use it. NEUTRAL (an intent) is for status data with no intent — an industry, a type, a plan tier — which is the commonest badge in an admin table and had no answer before: `unselected` is a choice state wearing an outline, and tinting a category green teaches nothing when the value never varies. Same two roles as Banner's own neutral (§2 — one vocabulary per concept).",
    },
    size: {
      type: '"md" | "sm"',
      default: '"sm"',
      notes:
        "22px and 28px tall. Both carry the same 12px label and the same padding — the difference is height alone, pinned with min-h because the spacing scale cannot express 28 (py-xs gives 22, py-sm 30). md pairs with a 16px icon, sm with 12px. These two were previously identical apart from the icon, so a badge with no icon rendered the same at either size.",
    },
    shape: { type: '"soft" | "full"', default: '"full"', notes: "One vocabulary with Button (\u00a72). `full` is rounded-full; `soft` is the component's own smaller radius \u2014 radius-sm here, Button's per-size soft radius there. Was `pill`/`rounded`, which named the same two shapes differently from the only other component that has them." },
    icon: { type: "ReactElement", notes: "Slot before the label, named and sized as `iconEnd` is: 16px at md, 12px at sm. For a mark that supports the label, such as a trend arrow. It is decoration, so it should be aria-hidden, and a control goes in iconEnd." },
    iconEnd: { type: "ReactElement", notes: "Slot. A decorative mark should be aria-hidden; an interactive one must be a real button with its own accessible name." },
  },

  do: [
    "Keep the label to one or two words — a badge is a label, not a sentence.",
    "Pass a real <button aria-label=\"Remove X\"> into iconEnd for removable tags.",
    "Use intent success/warning/danger for state, intent neutral for categorical data with no state, isSelected for a choice; do not mix the meanings.",
  ],

  dont: [
    "Do not try to make the Badge itself interactive — onClick, onKeyDown and tabIndex are removed from the prop type, because a click handler on a <span> has no role, no focus and no keyboard path. Put the control in iconEnd, or wrap the badge in a real button.",
    "Do not use a badge as a button substitute for primary actions.",
    "Do not convey status by colour alone — the label carries the meaning (WCAG 1.4.1).",
    "Do not colour a category that never varies. An industry badge that is always blue teaches nothing — that is what `neutral` is for. The sheet's own don't-list, verbatim.",
  ],

  a11y: {
    role: "none (plain text). Deliberate: a label with no interaction should not claim one — and the prop type removes the interaction handlers so it cannot acquire one by accident.",
    keyboard: [{ key: "—", does: "Not focusable. Interactivity lives in the iconEnd slot's own control." }],
    contrastPairs: [
      { fg: "--ui-text-on-accent", bg: "--ui-bg-accent", floor: "text", role: "selected badge ink" },
      { fg: "--ui-text-muted", bg: "--ui-bg-base", floor: "text", role: "unselected badge ink" },
      { fg: "--ui-text-muted", bg: "--ui-bg-sunken", floor: "text", role: "neutral badge — the same pair Banner's neutral variant declares. The ink is deliberately unchanged by the 2026-08-10 edge: raising the FILL to fix dark would have dropped this pair to 3.86:1, which is why the boundary moved instead" },
      { fg: "--ui-border-subtle", bg: "--ui-bg-surface", floor: "decorative", why: "A chip's boundary against the table row it sits on, not a control edge something depends on identifying — the label inside carries the meaning and clears AA on its own. Declared because it is the channel that makes `neutral` legible in dark at all: 1.434 light, 1.391 dark, against a fill that manages 1.188 and 1.098.", role: "the neutral badge's hairline on a table row" },
      { fg: "--ui-intent-info-fg", bg: "--ui-intent-info-bg", floor: "text", role: "info badge — Banner info's own pair, so Badge's five statuses are Banner's five intents (#9)" },
      { fg: "--ui-intent-success-fg", bg: "--ui-intent-success-bg", floor: "text", role: "success badge" },
      { fg: "--ui-intent-warning-fg", bg: "--ui-intent-warning-bg", floor: "text", role: "warning badge" },
      { fg: "--ui-text-on-danger-subtle", bg: "--ui-intent-danger-bg", floor: "text", role: "danger badge" },
    ],
  },

  /** Open questions for design. Collected by `pnpm design:gaps`. */
  needsDesign: [
    "`neutral` and `unselected` now look close: a quiet fill plus a `border-edge-subtle` hairline, differing only in the fill (`sunken` against `base`). They are different jobs — `unselected` is one half of a choice pair and `neutral` is a static category label — and the fill still separates them, but a caller reading the two side by side has to know which is which. Worth checking whether the pair wants a sharper difference or whether `unselected` should simply be documented as the interactive one.",
  ],

  knownGaps: [
    "No dedicated removable-tag component. The sheet draws a `×` variant; today that is composed by passing a button into iconEnd, which keeps the accessible name at the call site where it belongs.",
    "No hover or focus treatment — Badge is not interactive, so it has neither by design.",
  ],

  design: "https://app.paper.design/file/01KZ39A2BC286MT85M658NRR4R/4-0/GPU-0",
} as const;

export type BadgeDoc = typeof badgeDoc;
