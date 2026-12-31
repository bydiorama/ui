/** Typed documentation for Tabs (CONVENTIONS §11). */

export const tabsDoc = {
  lead: "A segmented control that switches which panel is shown, in two orientations and two variants.",
  name: "Tabs",
  status: "stable",
  summary:
    "A segmented control that switches which panel is shown, in two orientations and two variants. Roving tabindex, arrow navigation and the tab-to-panel ARIA pairing come from the Base UI behaviour layer (ADR 0012) — and so does the arrow AXIS, which is why `orientation` is forwarded rather than expressed in CSS.",

  anatomy: [
    { part: "root", slot: "tabs", notes: "The wrapper. className lands here (§5)." },
    { part: "list", slot: "tabs-list", notes: "role=tablist. Carries data-orientation and data-variant. Enclosed is a bordered bg-surface track at radius-md with a 3px inset on every side and no height of its own — the 24px tabs, the inset and the edge set it: 32px, at every density (see knownGaps); ghost drops fill and edge entirely." },
    { part: "tab", slot: "tabs-tab", notes: "role=tab. min-h-6 for the target floor. Enclosed is flex-1, with its radius derived from the track radius minus padding and stroke, so brand corners remain concentric; ghost sizes to its label at radius-md, because there is no track to divide." },
    { part: "count", slot: "tabs-count", notes: "Optional number beside the label. A 16px circle — min-h as well as min-w, or one digit renders as a lozenge. 12px type, not the sheet's 11px. On --ui-bg-elevated, and on --ui-bg-base in the selected tab, whose own fill is too close to elevated in dark." },
    { part: "panel", slot: "tabs-panel", notes: "role=tabpanel, paired with its tab both ways." },
  ],

  states: [
    { state: "track", draw: "enclosed: --ui-bg-surface fill, 1.5px --ui-border-subtle edge at --ui-radius-md (8px), 3px inset. Ghost: no fill or edge" },
    { state: "unselected", draw: "no fill, label in --ui-text-muted. Hover: label --ui-text-secondary" },
    { state: "selected", draw: "--ui-bg-selected fill, label in --ui-text-primary. Enclosed radius is the track's 8px minus the 3px inset and the 1.5px stroke (3.5px); ghost uses --ui-radius-md. A count's chip is --ui-bg-base here and --ui-bg-elevated elsewhere" },
    { state: "focus", draw: "the 2px focus ring (--ui-focus-ring)" },
    { state: "disabled", draw: "label in --ui-text-disabled; it stays focusable" },
  ],

  composition: `
Tabs                     value? / defaultValue? / onValueChange?
                         orientation? / variant?
├─ Tabs.List
│  ├─ Tabs.Tab value="…" count? isDisabled?
│  └─ …
└─ Tabs.Panel value="…"
  `.trim(),

  props: {
    value: { type: "string", notes: "Controlled selection, by tab value. Omit and Tabs owns it." },
    defaultValue: { type: "string", notes: "Uncontrolled starting tab." },
    onValueChange: { type: "(value: string) => void", notes: "Narrowed from Base UI's (value, eventDetails) and its loose value type, so no third-party shape reaches the signature." },
    orientation: {
      type: '"horizontal" | "vertical"',
      default: '"horizontal"',
      notes: "Forwarded to the behaviour layer, so vertical swaps the arrow keys to Up/Down and sets aria-orientation. Stacking the boxes in CSS and leaving the arrows horizontal is the usual half-implementation, and it reads as broken to anyone not using a mouse — the browser test drives Right in a vertical strip and asserts nothing moves.",
    },
    variant: {
      type: '"enclosed" | "ghost"',
      default: '"enclosed"',
      notes: "enclosed is the sheet's bordered track. ghost drops fill and edge and lets the selected tab's own fill carry it, for a strip inside a surface that already has an edge.",
    },
    "Tab.value": { type: "string", required: true, notes: "Pairs the tab with its panel." },
    "Tab.count": { type: "number", notes: "A count beside the label, as the sheet draws on the selected tab." },
    "Tab.isDisabled": { type: "boolean", default: "false", notes: "Skipped by arrow navigation and not selectable." },
  },

  do: [
    "Give every Tabs.Tab a matching Tabs.Panel with the same value; the ARIA pairing is generated from it.",
    "Keep labels short — the strip divides evenly, so one long label squeezes the rest.",
    "Use Tabs for switching views of the same subject, not for navigation between pages.",
  ],

  dont: [
    "Do not use Tabs as a router. A tab does not change the URL; a link should.",
    "Do not put more than a handful in one strip — flex-1 makes each narrower, and a crowded strip is a menu wearing a costume.",
    "Do not expect arrowing to select. Activation is MANUAL — see the keyboard table.",
  ],

  a11y: {
    role: "tablist / tab / tabpanel, from Base UI, with aria-controls and aria-labelledby paired in both directions — asserted in Chromium.",
    name: "Each tab's own text. Its panel is named by the tab through aria-labelledby.",
    keyboard: [
      { key: "Tab", does: "Enters the strip at the SELECTED tab only. Roving tabindex leaves the others at -1, so a keyboard user is not forced through every tab to reach the content — the classic hand-rolled failure." },
      { key: "Arrows", does: "Move FOCUS between tabs without selecting. Left/Right when horizontal, Up/Down when vertical — the axis follows `orientation`." },
      { key: "Enter / Space", does: "Selects the focused tab. Manual activation, which is the ARIA-approved pattern when a panel is expensive to render." },
      { key: "Home / End", does: "Focus the first and last tab." },
    ],
    target: "Each tab is min-h-6, clearing SC 2.5.8. The sheet's 6px vertical padding is off the spacing scale and would have produced a 20px target.",
    contrastPairs: [
      { fg: "--ui-text-primary", bg: "--ui-bg-selected", floor: "text", role: "selected tab ink on its fill" },
      { fg: "--ui-text-muted", bg: "--ui-bg-surface", floor: "text", role: "unselected tab ink on the strip" },
      { fg: "--ui-text-primary", bg: "--ui-bg-elevated", floor: "text", role: "count ink on its pill" },
      { fg: "--ui-text-primary", bg: "--ui-bg-base", floor: "text", role: "count ink on its pill in the selected tab" },
      { fg: "--ui-border-subtle", bg: "--ui-bg-base", floor: "decorative", role: "the strip boundary", why: "ADR 0010 keeps a resting surface quiet; the strip separates by fill, not edge" },
    ],
  },

  needsDesign: [
    "The 3px inset is off the spacing scale entirely (the scale starts at 4). It is what the sheet lays out and what closes \u00a76's concentric arithmetic, so it ships \u2014 but a control-scale inset the scale cannot express is a gap in the scale, not in this component.",
    "The ghost strip draws its SELECTED tab at radius-md and its unselected ones at radius-sm. Only the selected one has a fill, so the difference is invisible \u2014 shipped as radius-md for all of them. Confirm.",
    "No hover state is drawn for an unselected tab; the ink shift to secondary is derived.",
    "The vertical strip has no fixed height and no fixed width in the sheet, so it stretches to its container.",
  ],

  knownGaps: [
    "One size, and density does not move it (ADR 0020 §4, #62). The enclosed track is 32px under compact and comfortable too: its tabs already sit at the 24px target floor, and the inset and edge belong to the shape (ADR 0025). Beside 28px fields in a compact panel it is the tallest control in the row — expect that, and do not draw or force a shorter one.",
    "No overflow handling — a strip with many tabs squeezes rather than scrolling. Not drawn.",
    "The sheet gives the count only to the selected tab; the component allows it on any, which is the more useful behaviour but is not what is drawn.",
  ],

  motion:
    "Choosing a tab moves something (the Tabs motion sheet). One indicator per list carries the selected fill and slides to the new tab — translate and width on --ui-duration-base with --ui-ease-out, no overshoot — placed from Base UI's --active-tab-* variables, so there is no measuring of ours. It slides only for a choice: a change of selection (click, keyboard or a controlled value) opens the transition and the slide's end closes it, so a resize, a reflow or a web font arriving is simply followed, and its first placement never animates (Base UI keeps it hidden until the layout is measured). While it is shown the tabs stop painting their own fill, and the hand-over is instant; only their ink changes, at --ui-duration-fast. The new panel enters --ui-space-sm × --ui-motion-travel from the side of the tab picked (data-activation-direction) and fades in on base; the first panel on load is simply there, and the old panel leaves at once. No blur. At Reduced the indicator steps aside and each tab paints its own fill again, crossing on fast, and panels only fade; at Off both are instant. A count that changes moves only its changed digits through Count (ADR 0028) — the new digit rises in on --ui-duration-base as the old fades — and its text stays the plain number.",

  // LHB-0, not D7G-0 — that is the Text Area artboard, and this link had been
  // pointing at it. Its geometry is extracted node-by-node into
  // registry/ui/tabs/tabs.geometry.json and asserted, so a wrong link here
  // now fails rather than merely misleads.
  design: "https://app.paper.design/file/01KZ39A2BC286MT85M658NRR4R/4-0/LHB-0",
} as const;

export type TabsDoc = typeof tabsDoc;
