/** Typed documentation for Multiselect (CONVENTIONS §11). */

export const multiselectDoc = {
  lead: "Chooses several values from a searchable list.",
  name: "Multiselect",
  status: "stable",
  summary:
    "A filterable list of options where more than one can be chosen, with the selection shown as removable chips. The hardest ARIA pattern in the library — none of it is written here; it comes from the Base UI behaviour layer (ADR 0012).",

  states: [
    { state: "rest", draw: "trigger --ui-bg-field, edge --ui-border-subtle. An empty one shows its placeholder in --ui-text-placeholder" },
    { state: "hover", draw: "trigger edge --ui-border-default. An option is --ui-bg-hover, and so is the one the arrow keys are on" },
    { state: "focus", draw: "trigger edge --ui-border-focus with the --ui-focus-ring" },
    { state: "open", draw: "the panel: --ui-bg-surface, edge --ui-border-subtle, --ui-shadow-md. The trigger keeps its resting paint" },
    { state: "selected", draw: "option --ui-bg-elevated, over hover too; its box --ui-bg-accent with the check in --ui-text-on-accent" },
    { state: "disabled", draw: "trigger --ui-bg-field-disabled, value --ui-text-disabled. A disabled option takes only the ink" },
  ],

  anatomy: [
    { part: "root", slot: "multiselect", notes: "The field wrapper. className lands here (§5)." },
    { part: "label", slot: "multiselect-label", notes: "Names the trigger via aria-labelledby. On the trigger's text lane: its hairline plus its own inline padding, so it starts where the trigger's text does." },
    { part: "trigger", slot: "multiselect-trigger", notes: "Input's control surface at the same size, asserted as a relationship rather than as numbers: 48 / 40 / 32px for lg / md / sm (lg is the default), radius-md. Its value takes Input's type step at every size (14 / 14 / 12px) from the size map alone; a hard-coded text-body-md after the map used to win the merge (#16)." },
    { part: "chips", slot: "multiselect-chips", notes: "The selection, as Badge components with real remove buttons. Hidden when empty." },
    { part: "panel", slot: "multiselect-panel", notes: "The portalled list surface: radius-md over a 4px inset, bg-surface, a 1px border-subtle edge and shadow-md, as Select's panel." },
    { part: "search", slot: "multiselect-search", notes: "Filters the list. Carries its own accessible name (\"Search <label>\")." },
    { part: "option", slot: "multiselect-option", notes: "A row. IS the control — it carries role=option, which is why it holds a checkbox VISUAL rather than a Checkbox component." },
  ],

  composition: `
Multiselect
├─ label            string (required) — the accessible name
├─ items            { value, label, isDisabled? }[]
├─ value? / defaultValue?   string[] — by item value
├─ onValueChange?   (value: string[]) => void
└─ placeholder? / searchPlaceholder? / emptyMessage?
  `.trim(),

  props: {
    label: { type: "string", required: true, notes: "Required — a control has a name (§10). Use isLabelHidden when the design shows none; a placeholder is not a label." },
    items: { type: "readonly MultiselectItem[]", required: true, notes: "The full option set. Filtering happens inside; do not filter this yourself." },
    value: { type: "readonly string[]", notes: "Controlled selection, by item value — not by object identity, so a re-fetched list does not lose the selection." },
    defaultValue: { type: "readonly string[]", notes: "Uncontrolled starting selection." },
    onValueChange: { type: "(value: string[]) => void", notes: "Fires with the new selection as values. Narrowed from Base UI's item objects so no third-party shape reaches the signature." },
    emptyMessage: { type: "string", default: '"No matches"', notes: "Shown when the search matches nothing — never leave a filtered list silently blank." },
    isDisabled: { type: "boolean", default: "false" },
  },

  do: [
    "Give it a real label; it becomes the trigger's accessible name.",
    "Key the selection by value, so a re-fetched item list keeps it.",
    "Let the search do the filtering — pass the whole item set.",
    "Write item labels that read on their own; the chip's remove button is named from them.",
  ],

  dont: [
    "Do not filter `items` yourself in response to the search; the component and its ARIA already do.",
    "Do not nest a Checkbox component in a row — the row IS the option, and a real input inside role=option is a second control inside the first.",
    "Do not use this for a single choice; that is a Select.",
    "Do not import Base UI types into your own props — check:boundaries fails the build (ADR 0002).",
  ],

  a11y: {
    role: "combobox trigger + listbox with aria-multiselectable, from Base UI. Options carry aria-selected.",
    name: "The `label` prop via aria-labelledby. The search input has its own name; each chip's remove button is named \"Remove <label>\".",
    keyboard: [
      { key: "Enter / Space", does: "Opens the list from the trigger." },
      { key: "Type", does: "Filters. Active-descendant management stays with the behaviour layer." },
      { key: "Arrows / Home / End", does: "Move through options without moving DOM focus off the input." },
      { key: "Enter", does: "Toggles the active option and KEEPS the list open — choosing three things should not cost three round trips." },
      { key: "Escape", does: "Closes and restores focus to the trigger. Asserted in Chromium." },
    ],
    contrastPairs: [
      { fg: "--ui-text-primary", bg: "--ui-bg-field", floor: "text", role: "the trigger value" },
      { fg: "--ui-text-on-accent", bg: "--ui-bg-accent", floor: "non-text", role: "the tick on a selected row" },
      { fg: "--ui-text-primary", bg: "--ui-bg-surface", floor: "text", role: "option ink on the panel" },
    ],
  },

  knownGaps: [
    "The trigger pads with spacing steps (px-lg / px-md / px-sm), not the density field insets the rest of the field family uses, so it does not follow data-ui-density. The label follows the trigger's own padding, so the two still line up.",
    "Nine design defects were corrected rather than transcribed — see the ledger entry. Most consequential: an 11px chip label (below the 12px floor), a 1.51:1 tick, and four palette steps where intent/accent roles exist.",
    "Chips are Badge components rather than Base UI's Chip parts, so the arrow-key navigation BETWEEN chips that Base UI offers is not adopted. Removal is still fully keyboard operable via each chip's button.",
    "The option row reuses Checkbox's visual language but not the component; the two could drift. A shared visual primitive would fix it and does not exist yet.",
    "No grouping, no async loading, no create-on-the-fly. None are drawn.",
    "The panel is radius-md over a 4px inset around radius-sm children — the search field and every row — so §6 closes at 4 + 4 = 8. The sheet draws an 8px inset (J3M-0), which does not close on any radius the scale has; see the same note in select.doc.ts.",
  ],

  motion:
    "The trigger transitions `border-color` and `box-shadow` at --ui-duration-fast with --ui-ease-out; the list fades on `opacity` through `data-[starting-style]`/`data-[ending-style]` over the same timing. Option rows ease their highlight and selection fills (`background-color`), and the option box eases its fill and edge (`background-color`, `border-color`) as Checkbox does, all at micro. The trigger's `<n> selected` count is a Count: only the digit that changed rolls (rising on --ui-duration-base, the old digit fading on --ui-duration-fast), its text is always the plain number, and the first render is still. Motion levels (ADR 0028): at `reduced` the rise is gone and the cross-fade stays; at `off` every duration is 1ms. Chips have no enter or exit animation — a selection appears and disappears immediately, which keeps a fast multi-select from queueing motion behind itself.",

  design: "https://app.paper.design/file/01KZ39A2BC286MT85M658NRR4R/4-0/J2X-0",
} as const;

export type MultiselectDoc = typeof multiselectDoc;
