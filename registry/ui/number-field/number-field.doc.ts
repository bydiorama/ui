/**
 * Typed documentation for NumberField (CONVENTIONS §11).
 *
 * One source for the docs site, Storybook autodocs and the agent context.
 */

export const numberFieldDoc = {
  lead: "Takes a number, typed or stepped with the buttons at its ends, formatted for its locale.",
  name: "NumberField",
  status: "experimental",
  summary:
    "A number field: Input's control surface with a − and a + cell at its ends and the value centred between them. The input is a spinbutton: arrows step by `step`, Page Up / Page Down and Shift+arrow by `largeStep`, Home and End jump to min and max. The value is a number or null, formatted and parsed with Intl.NumberFormat options, so a currency, a percent or a unit is typed and announced as shown. Three sizes, Input's label, hint and error, disabled, read-only and invalid states. Parsing, formatting, press-and-hold and form submission come from the Base UI behaviour layer (ADR 0012).",

  anatomy: [
    { part: "root", slot: "number-field", notes: "The wrapper and where className lands. A flex column with no gap, as Input's: the control carries 8px above it when the label is in flow, and each message carries its own 8px. Also holds the hidden input a form reads." },
    { part: "label", slot: "number-field-label", notes: "A real <label for> the input. text-field-label in --ui-text-secondary, on Input's soft text lane (lib/field-lane), so it lines up with the labels of the Inputs and Selects in the same form. isLabelHidden makes it visually hidden, never absent." },
    { part: "control", slot: "number-field-control", notes: "Input's control surface: h-field-*, 1.5px --ui-border-subtle hairline at --ui-radius-md, the ground's fill, and the edge and ring drawn on focus-within. No inline padding: the cells sit flush against the hairline. Carries data-size and data-invalid." },
    { part: "decrement", slot: "number-field-decrement", notes: "A <button> out of the tab order (the keys do its job). The whole cell is the target: a square the height of the field's inside, the field height minus the hairline twice — 45 / 37 / 29px at default density. Named by decrementLabel." },
    { part: "stepper face", slot: "number-field-stepper-face", notes: "What the cell paints, 2px inside it: the chrome control's --ui-bg-elevated fill with no edge, a 16px griddy Minus or Plus in --ui-text-secondary, and a radius concentric with the field's (radius-md − hairline − 2px, 4.5px in theme zero)." },
    { part: "input", slot: "number-field-input", notes: "The native <input> with role=spinbutton. Transparent and borderless; the value is centred, medium weight, tabular figures, in Input's type for the size (body-md / row / caption)." },
    { part: "increment", slot: "number-field-increment", notes: "The + cell, as the − one. Named by incrementLabel." },
    { part: "error", slot: "number-field-error", notes: "Input's error row: caption, --ui-intent-danger-fg, on the text lane, rendered before the helper and folding in and out." },
    { part: "helper", slot: "number-field-helper", notes: "Input's helper row: caption, --ui-text-muted. Stays visible alongside an error." },
  ],

  states: [
    { state: "rest", draw: "--ui-bg-field fill, 1.5px --ui-border-subtle edge at --ui-radius-md (8px); value in --ui-text-primary, centred; each stepper face --ui-bg-elevated with its glyph in --ui-text-secondary" },
    { state: "hover", draw: "the field's edge to --ui-border-default; a stepper under the pointer fills --ui-bg-hover, --ui-bg-active while pressed" },
    { state: "focus", draw: "--ui-border-focus edge plus the 2px focus ring around the whole control, since focus sits in the input" },
    { state: "at a bound", draw: "the stepper that cannot move further is drawn off: face --ui-bg-sunken, glyph --ui-text-disabled, cursor not-allowed" },
    { state: "invalid", draw: "edge in --ui-intent-danger-fg, with errorText under the field" },
    { state: "read-only", draw: "fill, edge and value as at rest; both stepper faces drawn off (--ui-bg-sunken, --ui-text-disabled). The input still takes focus and its text can be selected" },
    { state: "disabled", draw: "--ui-bg-field-disabled fill, value in --ui-text-disabled, both stepper faces --ui-bg-sunken with --ui-text-disabled glyphs" },
  ],

  composition: `
NumberField   size? lg|md|sm · surface? page|chrome
├─ label            string (required)
├─ decrementLabel   string (required) — names the − button
├─ incrementLabel   string (required) — names the + button
├─ value? / defaultValue?   number | null — null is an empty field
├─ onValueChange?   (value: number | null) => void
├─ min? / max?      number — no bound when left out
├─ step?            number (1) — buttons and arrow keys
├─ largeStep?       number (10) — Page Up / Page Down, Shift + arrow; a multiple of step
├─ formatOptions?   Intl.NumberFormatOptions — currency, percent, unit, decimals
├─ locale?          string
├─ helperText? / errorText?   string
└─ isDisabled? · isReadOnly? · isRequired? · isInvalid? · isLabelHidden?
  `.trim(),

  props: {
    label: { type: "string", required: true, notes: "Required by the type. A placeholder is not a label." },
    decrementLabel: { type: "string", required: true, notes: "The − button's name: 'Fewer guests', 'Decrease quantity'. Required, as on Slider's steppers: the behaviour layer would otherwise announce its own English words, and the component has no i18n runtime (§9)." },
    incrementLabel: { type: "string", required: true, notes: "The + button's name." },
    value: { type: "number | null", notes: "Controlled. A number, never the text in the box; null is an empty field. The field shows it formatted with formatOptions." },
    defaultValue: { type: "number | null", default: "null", notes: "Uncontrolled starting value." },
    onValueChange: { type: "(value: number | null) => void", notes: "Fires on each parseable keystroke, each step, each press and the reformat on blur; null when the field is emptied. A typed number is clamped to min and max before it is reported: with bounds of 10 and 99, typing 250 reports 10, 25, 99. The shape every field shares (#98)." },
    min: { type: "number", notes: "No bound when left out. The − button turns off here, Home jumps here, and a typed value under it counts as min at once, though the box shows min only when the field is left. Steps are counted from it." },
    max: { type: "number", notes: "No bound when left out. The + button turns off here, End jumps here, and a typed value over it counts as max at once, though the box shows max only when the field is left." },
    step: { type: "number", default: "1", notes: "What the buttons and the arrow keys add. A stepped value lands on the step grid: 1.3 with a step of 0.5 steps up to 1.5. The grid is counted from min, or from 0 without one. Not a rule about what may be typed: a value between steps is kept and a native form submits it, so check it and set errorText when only the steps are valid. Alt+arrow adds the same amount but rounds to the nearest step: from 1.6 it gives 3, where a plain arrow gives 2; Base UI's default of 0.1 would put a whole-number field between its own steps." },
    largeStep: { type: "number", default: "10", notes: "What Page Up / Page Down and Shift+arrow add, landing on the large step's grid, which is counted from min: 12 pages up to 20, or to 21 with a min of 1. Keep it a multiple of `step`, and set it when 10 is not one: with a step of 50 the default takes 250 to 260, between steps, and a form submits 260. Set it in a percent field too, where the default is 1,000% and one press runs to max." },
    formatOptions: { type: "Intl.NumberFormatOptions", notes: "How the value is written: { style: 'currency', currency: 'EUR' }, { style: 'percent' }, { style: 'unit', unit: 'kilogram' }, { maximumFractionDigits: 2 }. Typing is parsed back with the same options, and aria-valuetext carries the same text, so what is seen is what is heard. A percent's value is the fraction: 0.25 shows 25%. The decimals a format shows by default do not round the value: 12.345 typed as euros shows €12.35 and stays 12.345. Set maximumFractionDigits to round what is typed or stepped." },
    locale: { type: "string", notes: "The locale it formats and parses in, which decides the decimal and grouping marks a user may type. The runtime's when left out — pass the app's locale for server rendering, or the server and the browser may write the number differently." },
    size: { type: '"lg" | "md" | "sm"', default: '"lg"', notes: "Input's ladder: 48 / 40 / 32px with a body-md / row / caption value. The stepper cells are squares of the field's inside, 45 / 37 / 29px." },
    surface: { type: '"page" | "chrome"', default: '"page"', notes: "Input's ground (ADR 0017): chrome for a field inside a panel or a sheet. Picks the enabled and disabled fills as a pair." },
    isDisabled: { type: "boolean", default: "false", notes: "Off and out of the tab order, buttons included." },
    isReadOnly: { type: "boolean", default: "false", notes: "Focusable and selectable; the keys and the buttons change nothing, and the buttons are drawn off. Use it for a figure the user may copy but not change here." },
    isRequired: { type: "boolean", default: "false", notes: "The native required attribute, and an aria-hidden asterisk after the label." },
    isInvalid: { type: "boolean", default: "false", notes: "Only when the error is reported elsewhere; errorText implies it (#98)." },
    helperText: { type: "string", notes: "Persistent guidance, announced through aria-describedby." },
    errorText: { type: "string", notes: "Marks the field invalid and is announced before the helper." },
    name: { type: "string", notes: "The form field name. The number is submitted from a hidden input, unformatted: 1200, not $1,200.00. It can carry more decimals than the field shows: a field showing €12.35 submits 12.345 if that was typed, and one showing 13% submits 0.125. Set maximumFractionDigits in formatOptions to submit a typed number as shown; a starting value is not rounded until the user leaves the field, so round it before passing it." },
  },

  do: [
    "Name the buttons for what they change: 'Fewer guests' and 'More guests', not 'Minus' and 'Plus'.",
    "Set min and max whenever the quantity has them, so the buttons turn off and Home and End mean something.",
    "Set largeStep to a multiple of step, so Page Up stays on the step grid: step={50} with largeStep={500}.",
    "Format with formatOptions rather than putting a unit or a currency sign in the label: it is then typed, read and announced as one.",
    "Pass the app's locale when the page is rendered on a server.",
    "Use surface=\"chrome\" inside a panel or a sheet, as an Input there would.",
  ],

  dont: [
    "Do not use a NumberField for a value the user judges by eye, such as opacity or a size in a design tool; a Slider shows where the value sits.",
    "Do not use it for a code that is made of digits: a postcode, a card number, a one-time code. Those are text — an Input — and must never be stepped, rounded or regrouped.",
    "Do not leave the buttons with generic names; two buttons both called 'Increase' in one form cannot be told apart by ear.",
    "Do not read the text in the box for the value; onValueChange gives the number, and the box may show '$1,200.00'.",
  ],

  alternatives: [
    { name: "slider", when: "the value is judged by eye along a range, and its exact figure matters less than where it sits" },
    { name: "input", when: "the digits are a code or an identifier rather than a quantity" },
  ],

  a11y: {
    role: "spinbutton, on the native <input type=\"text\"> (inputmode numeric or decimal, so a phone shows a number pad). Base UI renders it as a text box with aria-roledescription=\"Number field\"; the component sets role=spinbutton and removes that English description.",
    name: "label is a <label for> the input, so clicking it focuses the field.",
    value: "aria-valuenow is the number, aria-valuemin and aria-valuemax the bounds when set, and aria-valuetext the formatted text ('$1,200.00', '25%'), which a screen reader reads in place of the bare number. An empty field has neither. While a number past a bound is being typed the two differ: the box shows 250, the value and its text are already the 99 it is clamped to, and leaving the field settles the box.",
    describedBy: "errorText and helperText each get an id and are joined into aria-describedby, error first, then any describedby the caller passes.",
    focus: "Drawn on the control through focus-within: the edge moves to --ui-border-focus and the --ui-focus-ring halo renders. Pressing a button keeps focus in the input.",
    keyboard: [
      { key: "Arrow Up / Arrow Down", does: "Step by `step`, onto the step grid, within min and max." },
      { key: "Page Up / Page Down", does: "Step by `largeStep`. Base UI binds only Shift+arrow to the large step; these are dispatched to it, so a value typed a moment before is stepped and reformatted. With a modifier held, or in a read-only field, they stay the browser's: Ctrl+Page Up changes tabs, Page Down scrolls." },
      { key: "Shift + Arrow", does: "Step by `largeStep`." },
      { key: "Alt + Arrow", does: "Step by `step`, rounded to the nearest step rather than stopping at the next one." },
      { key: "Home / End", does: "Jump to min / max, when set." },
      { key: "Typing", does: "Digits and the locale's decimal, grouping, minus and currency or percent marks; other characters are refused. Parseable text sets the value as it is typed, clamped to min and max; leaving the field reformats the text to match." },
      { key: "Tab", does: "Moves in and out of the input. The buttons are not tab stops: the keys do what they do." },
    ],
    target: "Each button is its whole cell, a square the height of the field's inside: 45 / 37 / 29px at default density, and 25px at compact sm, over the 24px floor (SC 2.5.8).",
    contrastPairs: [
      { fg: "--ui-text-primary", bg: "--ui-bg-field", floor: "text", role: "the value" },
      { fg: "--ui-text-placeholder", bg: "--ui-bg-field", floor: "text", role: "the placeholder" },
      { fg: "--ui-text-primary", bg: "--ui-bg-field-chrome", floor: "text", role: "the value, on a chrome ground" },
      { fg: "--ui-text-secondary", bg: "--ui-bg-base", floor: "text", role: "the label" },
      { fg: "--ui-text-secondary", bg: "--ui-bg-elevated", floor: "non-text", role: "the − and + glyphs on their face — the glyph is what identifies each button" },
      { fg: "--ui-text-secondary", bg: "--ui-bg-hover", floor: "non-text", role: "a glyph on its face under the pointer" },
      { fg: "--ui-text-secondary", bg: "--ui-bg-active", floor: "non-text", role: "a glyph on its face while pressed" },
      { fg: "--ui-bg-elevated", bg: "--ui-bg-field", floor: "decorative", role: "the stepper face against the field", why: "The face is a hint of where the button is; the glyph on it identifies it (the pairs above) and the whole cell is the target. The chrome control draws the same fill with no edge for the same reason (CONVENTIONS §7b)." },
      { fg: "--ui-text-disabled", bg: "--ui-bg-sunken", floor: "decorative", role: "a stepper drawn off", why: "WCAG 1.4.3 and 1.4.11 exempt an inactive control, and a stepper at its bound has to read as unavailable. The value beside it says why." },
      { fg: "--ui-border-focus", bg: "--ui-bg-base", floor: "non-text", role: "the focus ring" },
      { fg: "--ui-border-subtle", bg: "--ui-bg-field", floor: "decorative", role: "the resting hairline", why: "As on Input (ADR 0010): the field is identified by its fill, its label and its stepper glyphs, and the hairline is a hint. Declared so the pair is measured." },
    ],
  },

  forwarding: {
    ref: "Goes to the <input>, not the outermost node — the form-control exception in CONVENTIONS §5.",
    className: "Lands on the root, so className=\"w-48\" sizes the whole field and the control follows.",
    rest: "Only id, name, form, placeholder, autoFocus, onFocus, onBlur and aria-describedby are taken, and each goes to the input. The native onChange is not: it would carry the text, and onValueChange carries the number.",
  },

  /** Open questions for design. Collected by `pnpm design:gaps`. */
  needsDesign: [
    "The sheet's label is called 'Scrub Area', which in Base UI's anatomy is a label the user drags sideways to change the value. Scrubbing is not built: it is a pointer-only gesture with pointer lock, and nothing on the sheet says it is wanted. Confirm it is not.",
    "No hover, pressed, read-only or at-a-bound state is drawn. Hover and pressed take the chrome control's --ui-bg-hover and --ui-bg-active; a stepper at its bound, and both in a read-only field, take its disabled look.",
    "The sheet has no chrome-ground (surface=\"chrome\") or hidden-label specimen; both follow Input.",
  ],

  knownGaps: [
    "Where the sheet and the code's field conventions differ, the code wins: the label is text-field-label (600) on Input's text lane rather than flush at 500; the disabled fill is --ui-bg-field-disabled rather than --ui-bg-sunken; the label stays --ui-text-secondary when disabled, as Input's does; the invalid value stays --ui-text-primary rather than --ui-text-placeholder; and the large stepper cell is 45px square rather than 48 wide in a 45px-tall field.",
    "The sheet's glyphs were hand-drawn strokes; the code uses griddy-icons Minus and Plus.",
    "The corner does not follow the brand's control shape: like Select, the field keeps --ui-radius-md. A pill field would need round faces, which nobody has drawn.",
    "No icon slots for the buttons. Slider takes decrementIcon / incrementIcon for a rotation's curved arrows; add them here when a field needs them.",
    "No scrubbing and no wheel stepping (allowWheelScrub stays off: a page scrolled over a focused field should scroll).",
    "Errors are announced through aria-describedby when the field is focused, as on Input; an error that appears after a submit belongs to a form-level summary.",
    "RTL is unchecked: the − stays at the start and the + at the end, which is the convention, but nothing has been looked at in an RTL layout.",
  ],

  motion:
    "Input's: the control transitions border-color, box-shadow and background-color at --ui-duration-fast with --ui-ease-out, so focus and validity settle rather than flash; a stepper face transitions background-color and color the same way. The value itself never animates — it changes as the key is pressed. The error and helper rows open and fold through Presence (kind collapse), as Input's do.",

  design: "https://app.paper.design/file/01KZ39A2BC286MT85M658NRR4R/4-0/GA9-0",
} as const;

export type NumberFieldDoc = typeof numberFieldDoc;
