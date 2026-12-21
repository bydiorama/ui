/** Typed documentation for Heatmap (CONVENTIONS §11). */

export const heatmapDoc = {
  lead: "Shows where a value is high or low across two dimensions, with a written takeaway and a table of the data.",
  name: "Heatmap",
  status: "experimental",
  summary:
    "A grid of cells — rows by columns — whose fill shows a value on the sequential magnitude ramp, or on the diverging ramp around a midpoint that means something. The Chart family's frame: title, takeaway, a view-as-table toggle backed by Table, a legend, one tab stop with arrow-key navigation, polite announcements and a tooltip that follows the pointer and the keyboard. Cell labels are optional and print in the ink each step pairs with in the contract.",

  states: [
    { state: "sequential", draw: "cells in --ui-data-seq-1 (least) to --ui-data-seq-7 (most), seven equal bins over the domain. More is always further from the page: darker in light, brighter in dark" },
    { state: "diverging", draw: "cells in --ui-data-div-neg-3 … --ui-data-div-mid … --ui-data-div-pos-3, seven equal bins over a domain symmetric about `midpoint`" },
    { state: "cell labels", draw: "label-sm, tabular, centred, in the step's paired ink (--ui-text-on-data-seq-1 on --ui-data-seq-1, and so on). None print when the widest value does not fit a cell" },
    { state: "missing value", draw: "no fill, a 1px --ui-border-subtle outline; a muted em dash when labels print" },
    { state: "hover", draw: "the tooltip above the cell; the cell does not change" },
    { state: "keyboard focus", draw: "an inset ring: 2px --ui-border-focus at the cell's edge, then 2px --ui-bg-surface, over the fill. Never an outline: the neighbours are 2px away. With no cell focused, the plot wears the usual focus outline" },
    { state: "empty", draw: "`emptyText`, body-sm muted, in a 128px band; no legend or axis; the toggle disabled" },
    { state: "table", draw: "Table (size sm) in place of the legend and grid" },
  ],

  anatomy: [
    { part: "root", slot: "heatmap", notes: "A <figure> named by the title and described by the takeaway. bg-surface, border-subtle, radius-md, 24px inset, 16px between parts — Chart's frame. className lands here." },
    { part: "title", slot: "heatmap-title", notes: "label-md, primary. The `label` prop." },
    { part: "description", slot: "heatmap-description", notes: "body-sm, muted. The takeaway a person wrote." },
    { part: "table toggle", slot: "heatmap-table-toggle", notes: "Button secondary md, icon-only (ChartTable), aria-pressed. Swaps the legend and grid for the table." },
    { part: "legend", slot: "heatmap-legend", notes: "224px column: the measure's name (label-sm 600, primary), the seven steps as a 12px ramp 2px apart with its outer ends rounded radius-sm, then the domain's ends (and the midpoint, diverging) in footnote, muted, tabular. One sentence, visually hidden, says the same to a screen reader." },
    { part: "plot", slot: "heatmap-plot", notes: "The one tab stop, role=group, named and described like the figure. Rows 2px apart." },
    { part: "row", slot: "heatmap-row", notes: "The row's name in a 40px lane (footnote, muted, truncated; the full name is its title and is in the table), then the cells, 2px apart." },
    { part: "cell", slot: "heatmap-cell", notes: "28px tall, the row's width shared equally, radius-sm. data-step names the ramp step it wears (`seq-3`, `div-neg-1`, `none`). Forced colours keep the fills (forced-color-adjust: none): the fill is the data." },
    { part: "cell label", slot: "heatmap-cell-label", notes: "Optional (hasCellLabels). label-sm (600), tabular, in the step's paired ink." },
    { part: "focus ring", slot: "heatmap-focus-ring", notes: "Keyboard only. An inset ring over the cell: 2px border-focus, then 2px bg-surface." },
    { part: "x axis", slot: "heatmap-x-axis", notes: "Column names, footnote, muted, each set at its column's start, 8px under the grid. Thinned to every n-th column so no two touch: the spacing is the longest name, measured after paint (a character-count guess before it, so the server agrees), plus 8px. A name with no room before the end is dropped; it is still in the tooltip, the announcement and the table." },
    { part: "tooltip", slot: "heatmap-tooltip", notes: "bg-elevated, border-subtle, shadow-md, radius-md, 8/12 inset, above the cell (it flips at the window edge). \"Row, column\" in footnote, muted; then a 12px key in the cell's step and the value in label-md (600), primary, tabular. aria-hidden: the announcer speaks. Fixed on the --ui-z-tooltip layer and portalled into the figure, as Chart's is." },
    { part: "table", slot: "heatmap-table", notes: "Table, size sm: the row names under `yLabel`, then one numeric column per column of cells." },
    { part: "announcer", slot: "heatmap-announcer", notes: "A polite live region: \"row, column, measure value\" on every keyboard move." },
  ],

  composition: `
Heatmap          label · description · data · y · yLabel · columns · valueLabel
├─ scale         "sequential" (default) | "diverging" — and midpoint for diverging
├─ domain        [lo, hi] — pins the ramp's span; defaults to the data's extent
└─ hasCellLabels prints each value in its step's paired ink, when the widest fits

One row of \`data\` per row of cells; \`columns\` names the fields read across it.
  `.trim(),

  props: {
    label: { type: "string", required: true, notes: "The visible title and the accessible name." },
    description: { type: "string", required: true, notes: "The takeaway, written by a person: \"Searches peak mid-morning on weekdays.\"" },
    data: { type: "readonly Row[]", required: true, notes: "One row per row of cells, top to bottom. Values may be numbers or numeric strings; anything else is a missing value." },
    y: { type: "keyof Row", required: true, notes: "The field that names each row." },
    yLabel: { type: "string", required: true, notes: "What the rows are (\"Day\"): the table's first column header." },
    columns: { type: "{ key; label }[]", required: true, notes: "The columns of cells, start to end: which field each reads, and its name on the axis, in the tooltip, the announcement and the table. At least one; none throws." },
    valueLabel: { type: "string", required: true, notes: "What a value measures (\"Searches per hour\"): the legend's title and the measure in every announcement." },
    scale: { type: '"sequential" | "diverging"', default: '"sequential"', notes: "Sequential for a magnitude (a count, a rate); diverging for a value read against a midpoint that means something (a change, a difference from a target). The sequential ramp carries the theme's accent; the diverging arms are the curated orange and blue for every brand (ADR 0008, amendment 2026-12-18)." },
    domain: { type: "readonly [number, number]", notes: "The values the ramp spans; outside it, the end step. Pin it when two heatmaps are read side by side, or when the data's own extent would make a small range look dramatic. Diverging: made symmetric about the midpoint." },
    midpoint: { type: "number", default: "0", notes: "Diverging only: the value the neutral middle step sits on." },
    format: { type: "Intl.NumberFormatOptions", notes: "For values and the legend's ends. Never a format string (ADR 0023 §1)." },
    locale: { type: "string", notes: "Pass it when the server and the reader may differ, or the server's digits hydrate into the client's." },
    hasCellLabels: { type: "boolean", default: "false", notes: "Prints each value in its cell, in the ink the contract pairs with that step (4.5:1 in every theme, both schemes). Off by default: the fill, tooltip, announcement and table already carry the value (sheet Gaps: Fill alone carries value — Decided). When the widest value does not fit a cell, none prints — guessed from the character count so the server agrees, then measured." },
    emptyText: { type: "string", notes: "Shown in place of the grid when `data` is empty." },
    tableLabel: { type: "string", default: '"View as table"', notes: "The toggle's accessible name." },
    onSelect: { type: "(selection: { rowIndex; row; column; value }) => void", notes: "Enter or Space on the focused cell, or a click on one. `row` is the caller's own row, `column` the column's key, `value` null for a missing one. The heatmap keeps and draws no selected state; the caller acts on it. Without it, Enter does nothing and the plot keeps the default cursor." },
  },

  do: [
    "Write the description as the finding: 'Searches peak mid-morning on weekdays.'",
    "Use diverging only when the midpoint means something — zero change, a target, an average — and pass it.",
    "Pin `domain` when heatmaps are compared, so the same fill means the same value in each.",
    "Turn on cell labels when the exact values matter and the cells are wide enough to hold them.",
  ],

  dont: [
    "Do not use a heatmap for a single row: a bar chart reads values by length, which the eye compares far better than lightness.",
    "Do not use diverging for a magnitude that only goes up from zero — half the ramp would never be used.",
    "Do not colour a cell yourself or put a categorical colour in one: the ramp's lightness order is the encoding.",
  ],

  a11y: {
    role: "<figure> named by the title and described by the takeaway. The plot is a role=group with one tab stop; the grid inside is aria-hidden; the table view carries every value.",
    name: "`label` via aria-labelledby, `description` via aria-describedby, on the figure and on the plot.",
    keyboard: [
      { key: "Tab", does: "The table toggle, then the plot (one stop), which focuses the first cell, or the one last reached, and announces it." },
      { key: "← / →", does: "Previous / next cell in the row." },
      { key: "↑ / ↓", does: "The cell above / below." },
      { key: "Home / End", does: "First / last cell in the row." },
      { key: "Ctrl+Home / Ctrl+End", does: "First / last cell in the grid." },
      { key: "Escape", does: "Clears the focused cell and its tooltip; focus stays on the plot, which shows its own outline." },
      { key: "Enter / Space", does: "With onSelect: selects the focused cell, which is the last one an arrow key or a click reached. With none (after Escape, or when the data no longer has it), nothing. Focus and the announcement stay." },
    ],
    contrastPairs: [
      { fg: "--ui-text-on-data-seq-1", bg: "--ui-data-seq-1", floor: "text", role: "a cell label on sequential step 1 (each of the seven steps is pinned in the contract)" },
      { fg: "--ui-text-on-data-seq-4", bg: "--ui-data-seq-4", floor: "text", role: "a cell label on sequential step 4" },
      { fg: "--ui-text-on-data-seq-5", bg: "--ui-data-seq-5", floor: "text", role: "a cell label on sequential step 5 — the step nearest the dead zone in light" },
      { fg: "--ui-text-on-data-seq-7", bg: "--ui-data-seq-7", floor: "text", role: "a cell label on sequential step 7" },
      { fg: "--ui-text-on-data-div-neg-3", bg: "--ui-data-div-neg-3", floor: "text", role: "a cell label on the diverging negative end" },
      { fg: "--ui-text-on-data-div-mid", bg: "--ui-data-div-mid", floor: "text", role: "a cell label on the diverging midpoint" },
      { fg: "--ui-text-on-data-div-pos-3", bg: "--ui-data-div-pos-3", floor: "text", role: "a cell label on the diverging positive end" },
      { fg: "--ui-data-seq-1", bg: "--ui-bg-surface", floor: "decorative", role: "a cell's fill on the surface", why: "The fill is an encoding of order, not a boundary a reader must find: the nearest step to the page sits close to it by design. Every value is also in the tooltip, the announcement and the table (SC 1.4.1), and in the label when labels print." },
      { fg: "--ui-border-subtle", bg: "--ui-bg-surface", floor: "decorative", role: "a missing value's outline", why: "Marks the absence of a fill; the tooltip, the announcement and the table say the value is missing." },
      { fg: "--ui-border-focus", bg: "--ui-bg-surface", floor: "non-text", role: "the inset focus ring, which borders the surface on both sides, and the plot's outline" },
      { fg: "--ui-text-primary", bg: "--ui-bg-surface", floor: "text", role: "title, legend title" },
      { fg: "--ui-text-muted", bg: "--ui-bg-surface", floor: "text", role: "description, row names, column names, legend ends, empty message" },
      { fg: "--ui-text-primary", bg: "--ui-bg-elevated", floor: "text", role: "tooltip value" },
      { fg: "--ui-text-muted", bg: "--ui-bg-elevated", floor: "text", role: "tooltip row and column" },
    ],
  },

  forwarding: {
    className: "root (the figure)",
    ref: "root (the figure)",
    rest: "root — every HTML attribute except title, which the `label` prop owns",
  },

  needsDesign: [
    "Legend placement: the sheet sets the legend in a column beside the grid; the component puts it above, at 224px, so the grid keeps the frame's width on a narrow screen. Drawn from code on the Heatmap sheet.",
    "The announcement reads \"Mon, 10:00, Searches per hour 940\" — row, column, then the measure and its value, as Chart's linear axis says \"Share 42%\". The sheet's \"940 searches\" needs a unit noun the props do not have.",
    "The tooltip prints the value alone beside its key; the sheet's \"940 searches\" has the same missing noun. The tooltip sits above the cell; the sheet draws it beside the grid, not anchored.",
    "A missing value (no fill, a 1px border-subtle outline, a muted em dash when labels print) is the library's reading; no sheet draws one.",
    "The diverging ramp in use: the Palette sheet proposed its steps; the Heatmap sheet drew only the sequential grid until this item shipped. Drawn from code on the Heatmap sheet.",
  ],

  knownGaps: [
    "No calendar heatmap: weeks as columns, 14px cells, month labels (sheet, Calendar and Treemap). It is this grid over a date range plus a date-to-cell layout, and it waits for its own item.",
    "No loading state: Chart's skeleton marks are not drawn for a grid. Render the frame once the data is there, or a Skeleton of the same height.",
    "Seven equal bins only. No quantile or threshold binning, and no continuous ramp: a continuous fill would need a colour between two tokens, which no theme can audit.",
    "Each cell's fill is the data, so forced colours keep it (forced-color-adjust: none) rather than flattening the grid to Canvas.",
    "Arrow keys do not mirror in a right-to-left document; Chart's do not either.",
    "No tabular figures: Aspekta ships no `tnum` feature (ADR 0011 item 5), so cell labels in a column do not line up digit by digit.",
    "Adjacent steps are not 3:1 apart and are not meant to be: a step is read against the legend, and the exact value is always in the tooltip, the announcement and the table.",
  ],

  motion: "None. A data change repaints the cells instantly.",

  design: "https://app.paper.design/file/01KZ39A2BC286MT85M658NRR4R/p-13-0/44U5-0",
} as const;

export type HeatmapDoc = typeof heatmapDoc;
