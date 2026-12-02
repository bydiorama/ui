/**
 * The effects layer (ADR 0022): materials, light and motion a brand can lay
 * over the components without any component growing a prop.
 *
 *   <Card className={fx("glass", "edge", "specular")}>…</Card>
 *   <section className={fx("opaque")}>…glass inside stands down…</section>
 *   <section className={fx("gradient")}>…a hero on a moving ground…</section>
 *   <p className={fx("shimmer")}>Generating…</p>
 *
 * HOW AN EFFECT REACHES A PART. An effect is a CLASS on a component's root.
 * `className` is the one prop CONVENTIONS §5 guarantees lands on the
 * outermost node of every component; native props do not (a Checkbox sends
 * them to its hidden <input>). From the root, the stylesheet reaches the part
 * it paints through `data-slot` — the surface CONVENTIONS §6 already
 * sanctions for targeting internals — so a Switch's grain lands on its track
 * and a Slider's sheen on its fill, and the component never knows.
 *
 * THE FLOOR IS THE COMPONENT. Every effect is a layer over a component that
 * is already finished. When it cannot apply — reduced transparency, forced
 * colours, no WebGL, before hydration — the part keeps its own fill, ink and
 * shadow, and nothing else has to be drawn or kept in sync.
 *
 * TWO ITEMS, ONE VOCABULARY. The CSS effects ship here, one stylesheet each
 * (`fx/*.css`, imported through `fx/fx.css`). The two SHADER effects are a
 * separate, optional item, `@/lib/shader`, because a canvas costs a runtime
 * and most products will never want one. They are named here anyway, so
 * `fx("gradient")` type-checks in an app that has not installed the runtime
 * yet — and renders exactly the element, which is the floor.
 *
 * WHAT MAY BE A SHADER is a rule, not a taste (ADR 0022): a shader paints only
 * pixels it owns, every input is a token, its floor is the component, and it
 * keeps the ink its part carries legible — a ground by a quiet zone around
 * its copy (ADR 0025). Glass that bends the page
 * behind it fails the first clause — a canvas cannot read the DOM — which is
 * why glass is CSS. `pnpm check:fx` enforces the rule on the shader sources.
 */

/** A component, or kind of element, an effect is written for. */
export type FxTarget =
  | "button"
  | "card"
  | "badge"
  | "switch"
  | "checkbox"
  | "slider"
  | "progress"
  | "field"
  | "sidebar"
  | "nav-rail"
  | "popover"
  | "menu"
  /** Any element that sets text: a heading, a status line. */
  | "text"
  /** Any unslotted surface: a hero band, an empty state's ground. */
  | "ground"
  /** Any element, reaching the effects of the components INSIDE it. */
  | "scope";

/**
 * The root slot a target's class lands on, where it is not the target's own
 * name. A compound component's `className` lands on the part it is passed to,
 * and for Popover and Menu that is the panel (`Popover.Content`, `Menu.Content`),
 * whose slot names the part. `check:fx` and the browser tests read this
 * rather than guess; `text`, `ground` and `scope` have no slot.
 */
export const TARGET_SLOT: Partial<Record<FxTarget, string>> = {
  popover: "popover-content",
  menu: "menu-content",
};

/** The slot an effect on `target` reaches: the map above, or the target's own name. */
export function targetSlot(target: FxTarget): string {
  return TARGET_SLOT[target] ?? target;
}

export interface FxSpec {
  /** CSS ships in `@/lib/fx`; a shader needs `@/lib/shader` and its runtime. */
  readonly kind: "css" | "shader";
  /** The stylesheet that owns it: `fx/<sheet>.css`, or `shader.css`. */
  readonly sheet: string;
  /** What it is FOR — the question to ask before reaching for it. */
  readonly job: string;
  /** Where it applies. Anywhere else it does nothing, which `check:fx` reports. */
  readonly on: readonly FxTarget[];
}

/**
 * Every effect, its job and where it applies — the single source the
 * stylesheets, the shader recipes, the stories and `check:fx` are checked
 * against. A new effect is a row here plus its stylesheet; nothing else.
 */
export const EFFECTS = {
  glass: {
    kind: "css",
    sheet: "glass",
    job: "A translucent surface over moving or busy content: a tint the resolver derives per brand so the inks still clear AA, over a blurred, saturated backdrop. The component's role sets the thickness — a frame (Sidebar, NavRail) is quietest, a surface (Card, Badge, unfilled Button) as before, an overlay (Popover, Menu) thickest.",
    on: ["button", "card", "badge", "sidebar", "nav-rail", "popover", "menu"],
  },
  opaque: {
    kind: "css",
    sheet: "glass",
    job: "A region where glass stands down: every glass part inside it, or on it, gets its component's opaque fill back and loses its blur; the light along its edges stays. The reader's reduced transparency, scoped by the app — for a dense table, a slow embed.",
    on: ["scope"],
  },
  edge: {
    kind: "css",
    sheet: "glass",
    job: "Glass modifier: a 1px gradient edge in place of the border, brightest at the top left where the light comes from.",
    on: ["card", "badge"],
  },
  inner: {
    kind: "css",
    sheet: "glass",
    job: "Glass modifier: the thickness of a pane — a light line along the top, a soft bloom inside the rim, a line of shade along the bottom.",
    on: ["button", "card", "badge"],
  },
  specular: {
    kind: "css",
    sheet: "glass",
    job: "Glass modifier: a broad light across the surface from the top left, over a tint a shade lighter at the top.",
    on: ["button", "card", "badge"],
  },
  grain: {
    kind: "css",
    sheet: "grain",
    job: "Film grain blended into a fill, so a flat colour reads as a material rather than as plastic.",
    on: ["button", "card", "switch", "slider", "progress"],
  },
  sheen: {
    kind: "css",
    sheet: "sheen",
    job: "Light on the top of a fill; with sweep(), one pass of light across it to mark a moment — a success, a value reached. Never on hover.",
    on: ["button", "badge", "slider", "progress"],
  },
  glow: {
    kind: "css",
    sheet: "glow",
    job: "Soft light under a control while it is ON. Composes with the focus ring instead of replacing it.",
    on: ["button", "switch", "checkbox"],
  },
  shimmer: {
    kind: "css",
    sheet: "shimmer",
    job: "Light travelling through a status label while work runs. Both stops are text roles, so every point of the label keeps its contrast.",
    on: ["text"],
  },
  ink: {
    kind: "css",
    sheet: "ink",
    job: "Display text filled with a slowly turning gradient between two text roles.",
    on: ["text"],
  },
  gradient: {
    kind: "shader",
    sheet: "shader",
    job: "A moving ground in the brand's two colours, parametric: a look picks the form — wash (a calm field), sweep (two big lit forms), fold (light panes with lit rims), rise (a horizon with a crisp rim) or dawn (a soft horizon) — and shared knobs tune any of them (angle, sharpness, scale, chroma, intensity). Dithered so it never bands; its copy sits in a quiet zone of the exact base, so the ink keeps its audited contrast. One per view.",
    on: ["ground"],
  },
  halo: {
    kind: "shader",
    sheet: "shader",
    job: "Light travelling round a surface while it works (aria-busy) or listens (focus within a field). Never a crisp ring, which would read as the focus indicator.",
    on: ["button", "field", "ground"],
  },
} as const satisfies Record<string, FxSpec>;

export type FxName = keyof typeof EFFECTS;

/** The effects that need `@/lib/shader` and its runtime. */
export type ShaderFxName = { [K in FxName]: (typeof EFFECTS)[K]["kind"] extends "shader" ? K : never }[FxName];

/**
 * Class names for one or more effects, in the order given.
 *
 * Order does not change the result — every effect owns its own layer — but
 * keeping it lets a reader see the stack: `fx("glass", "edge", "grain")`.
 */
export function fx(...names: FxName[]): string {
  return names.map((name) => `fx-${name}`).join(" ");
}

/**
 * One pass of light across an element carrying `fx("sheen")` — the moment a
 * value is reached or a save succeeds. A ONE-SHOT, so a keyframe (CONVENTIONS
 * §8), restarted by removing and re-adding the attribute the stylesheet keys
 * on. Under reduced motion the stylesheet runs no animation at all, so this
 * sets nothing: the moment is carried by whatever static cue the caller
 * already shows (CONVENTIONS §8 — motion is never the only channel).
 *
 * Call it from an event handler or an effect, never during render.
 */
export function sweep(element: HTMLElement): void {
  if (typeof window === "undefined") return;
  // The stylesheet runs the pass only at `full` (ADR 0028); asking the same
  // question here keeps the attribute from being set for nothing. The level is
  // read from the token rather than through `motionLevel()` in @/lib/motion
  // because this file is loaded by `check:fx` in plain Node and stays
  // import-free; the effects stylesheet cannot compile without the theme that
  // sets the token, so the two readings cannot differ.
  if (getComputedStyle(element).getPropertyValue("--ui-motion-level").trim() !== "full") return;
  element.removeAttribute("data-fx-sweep");
  // Reading layout between the two writes is what makes the browser see a
  // NEW animation rather than the same one still applied.
  void element.offsetWidth;
  element.setAttribute("data-fx-sweep", "");
  element.addEventListener("animationend", () => element.removeAttribute("data-fx-sweep"), { once: true });
}
