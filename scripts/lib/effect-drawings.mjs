// How to draw each CSS effect in a design tool, for `ui_get effects/<name>`
// (ADR 0033). Values are the light scheme's, read from registry/lib/fx/*.css
// and base.css; `check:agent-context` does not read those sheets, so a value
// changed there is changed here in the same PR (the effects test names the
// sheets each recipe quotes).
//
// Shaders (gradient, halo) have no entry: they are code only and are not
// drawn (2026-12-01). An effect a tool cannot render is left off, and the
// component's own fill is drawn instead — that is the effect's floor in code
// too (ADR 0022).

export const EFFECT_DRAWINGS = {
  glass: {
    draw: [
      "Only over a photo, video or busy content; over a plain page it is a card and should be drawn as one.",
      "Fill --ui-bg-glass (rgba(253, 252, 251, 0.9) in theme zero; the resolver sets it per brand so ink stays AA).",
      "Background blur 24px on a card or badge, 12px on a button, sidebar or nav rail, 32px on a popover or menu; saturation 160%.",
      "A 1px inner line along the top edge in rgba(255, 255, 255, 0.38).",
    ],
    limit: "If the tool has no background blur, draw the component's own opaque fill instead.",
  },
  opaque: {
    draw: ["Nothing of its own: glass inside the region is drawn with its component's opaque fill and no blur; the light along its edges stays."],
  },
  edge: {
    draw: [
      "With glass only, on a card or badge. Replace the border with a 1px gradient stroke at 135°: rgba(255, 255, 255, 0.63) at 0%, 0.38 at 30%, 0.15 at 55%, 0.38 at 100%.",
    ],
    limit: "Where the tool has no gradient stroke, a 1px rgba(255, 255, 255, 0.38) stroke.",
  },
  inner: {
    draw: ["With glass only. Two inner shadows: 0 1px 0 rgba(255, 255, 255, 0.38) at the top and 0 -1px 0 rgba(0, 0, 0, 0.08) at the bottom."],
  },
  specular: {
    draw: [
      "With glass only, on a card, a badge or an unfilled button. A fill layer over the glass tint: linear-gradient at 118° from rgba(255, 255, 255, 0.38) at 0% to transparent at 44%, then rgba(255, 255, 255, 0.15) at 100%.",
    ],
  },
  grain: {
    draw: ["Fine monochrome noise over the fill at 3% opacity, so a flat colour reads as a material."],
    limit: "Most design tools have no noise fill: leave the flat fill. Do not fake it with an image.",
  },
  sheen: {
    draw: ["A fill layer over a filled part (primary button, badge, slider or progress fill): linear-gradient to bottom from rgba(255, 255, 255, 0.38) to transparent at 58%."],
  },
  glow: {
    draw: [
      "Only on a control that is ON (a pressed toggle button, a checked switch or checkbox). Two drop shadows in --ui-border-focus at 42% opacity: 0 8px 22px -10px and 0 2px 8px -3px.",
      "The focus ring is still drawn when the control is focused; the glow does not replace it.",
    ],
  },
  shimmer: {
    draw: ["A still frame: the status label in --ui-text-muted. The travelling light is motion and does not draw."],
  },
  ink: {
    draw: ["Display text only. Text fill: linear-gradient from --ui-text-primary at 0% through --ui-text-link at 45% to --ui-text-primary at 100%, at any angle."],
    limit: "Where the tool cannot fill text with a gradient, --ui-text-primary.",
  },
};

/** The fx stylesheets the recipes above quote values from. */
export const EFFECT_SHEETS = ["base", "glass", "grain", "sheen", "glow", "shimmer", "ink"];
