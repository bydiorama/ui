/** Typed documentation for Drawer (CONVENTIONS §11). */

export const drawerDoc = {
  lead: "Brings a panel up from the bottom, ready to dismiss with a drag.",
  name: "Drawer",
  status: "stable",
  summary:
    "A panel that comes up from the bottom and is dismissed by dragging it down. Distinct from Sheet, and the distinction is the GESTURE rather than the geometry (CONVENTIONS §7a): a Sheet is anchored to a side edge and dismissed by scrim or Escape, while a Drawer carries a handle and follows the finger. Base UI supplies the focus trap and scroll lock; the drag is ours, with no drag library in the dependency list.",

  anatomy: [
    { part: "trigger", slot: "drawer-trigger", notes: "The control that opens it. Pass your own element via `render` — never wrapped." },
    { part: "scrim", slot: "drawer-scrim", notes: "The backdrop, --ui-scrim. The sheet drew this as --ui-bg-emphasis-active, an opaque surface role with no alpha; corrected in Paper." },
    { part: "panel", slot: "drawer-content", notes: "The drawer. Inset 4px on three sides, radius-lg on all four corners, bg-base with a 1px edge and shadow-md. Capped at 80% of the viewport." },
    { part: "handle", slot: "drawer-handle", notes: "A real <button> covering the full 32px handle band at the top of the panel — its own band, above the 48px Drawer.Header when there is one. Drag it to dismiss; tap it to dismiss without dragging." },
    { part: "handleBar", slot: "drawer-handle-bar", notes: "The 8px pill at 30% width, bg-sunken. Decorative — the button around it is the control." },
    { part: "header", slot: "drawer-header", notes: "The 48px chrome band the sheet draws on the desktop panel: `p-sm` uniform, justify-between, holding chromeControls — a fill with no edge is page chrome, not a Button (§7b). Sheet.Header's values exactly; both were drawn on this artboard. Optional, and an ADDITION to the handle rather than a replacement for it — see needsDesign." },
    { part: "title", slot: "drawer-title", notes: "body-lg at bold weight, clamped to one line. Becomes nothing automatically — the panel's `label` is the accessible name." },
    { part: "body", slot: "drawer-body", notes: "p-lg, gap-sm. Scrolls when the drawer hits its cap." },
    { part: "footer", slot: "drawer-footer", notes: "p-lg, gap-sm, and a COLUMN — buttons stack full width, unlike Modal's row." },
  ],

  states: [
    { state: "rest", draw: "--ui-bg-base panel with a --ui-border-subtle hairline, --ui-shadow-md and all four corners round; the handle bar is --ui-bg-sunken" },
    { state: "focus", draw: "the handle has the --ui-focus-ring; a drawer opens with it" },
    { state: "snap point", draw: "the panel takes a share of the window's height, the body scrolls and the footer stays in place" },
  ],

  composition: `
Drawer                     isOpen? / defaultIsOpen? / onOpenChange? / isDismissable?
├─ Drawer.Trigger          render={<Button>…</Button>}
└─ Drawer.Content            label (required) / handleLabel? / container? / initialFocus? / finalFocus?
   ├─ (drag handle)        drawn by Panel, not composed
   ├─ Drawer.Header?        the 48px chrome band — chromeControls, never a Title
   │  └─ Drawer.Close       render={<button className={chromeControl()} …/>} — chromeControl from "@/lib/chrome-control"
   ├─ Drawer.Body
   │  ├─ Drawer.Title?      first child of the Body, not of the band
   │  └─ <your content>    Inputs, a form, anything
   └─ Drawer.Footer
      ├─ <primary action>  <Button isFullWidth shape="full">
      └─ Drawer.Close      render={<Button variant="secondary" isFullWidth shape="full">Cancel</Button>}
  `.trim(),

  props: {
    "Content.label": {
      type: "string",
      required: true,
      notes: "On Panel. A dialog with no accessible name is announced as 'dialog' and nothing else. Drawer.Title is visible content and is not wired to it automatically — use the same words in both.",
    },
    "Content.handleLabel": {
      type: "string",
      default: '"Close"',
      notes: "The handle is a real button as well as a drag target, so it needs a name. Rename it when 'Close' would be ambiguous on the screen.",
    },
    "Content.initialFocus": { type: "RefObject<HTMLElement | null> | (() => HTMLElement | null)", notes: "Where focus lands when the drawer opens. The default is the first tabbable element inside it, which is the drag handle, and that handle is also a close button. Pass the ref of the control the drawer exists for. A function is called at open time; returning null, or a ref that is still empty, keeps the default rather than dropping focus. Restated as DrawerFocusTarget, the same shape as Sheet's SheetFocusTarget, and deliberately not Base UI's, whose `false` would leave focus behind the scrim." },
    "Content.finalFocus": { type: "RefObject<HTMLElement | null> | (() => HTMLElement | null)", notes: "Where focus goes when the drawer closes. The default is the trigger, or whatever was focused before it opened. Set it when that element will be gone. Same fallback rule as initialFocus." },
    isOpen: { type: "boolean", notes: "Controlled. Omit and the drawer owns it." },
    defaultIsOpen: { type: "boolean", notes: "Uncontrolled starting state." },
    onOpenChange: { type: "(isOpen: boolean) => void", notes: "One callback for both directions (§1). Narrowed from Base UI's signature so no third-party type reaches ours." },
    isDismissable: {
      type: "boolean",
      default: "true",
      notes: "Escape and scrim-tap. It does NOT disable the drag: the handle is the drawer's defining affordance, and a drawer you can grab but not move is broken furniture. Use a Modal if the decision genuinely cannot be deferred.",
    },
    "Content.snapPoints": {
      type: "number[]",
      notes: "Resting heights as fractions of the viewport, ASCENDING — [0.5, 0.9]. Omit for one content-sized height. Rendered in `dvh` rather than `vh`, because on mobile `vh` is the viewport with the browser chrome hidden, so a 0.5 drawer is not half of what anyone can see. An empty array falls back rather than rendering a zero-height panel.",
    },
    "Content.snapPoint": {
      type: "number",
      notes: "Controlled detent, as an INDEX into snapPoints — not the fraction.",
    },
    "Content.onSnapPointChange": {
      type: "(index: number) => void",
      notes: "One callback for every path — drag, tap and controlled update all go through it (§1).",
    },
    "Content.container": {
      type: "HTMLElement | null",
      default: "document.body",
      notes: "Where the panel is portalled. Theme tokens are INHERITED custom properties, so a panel in the body leaves any brand scope on a wrapper and paints theme zero. See sheet.doc.ts for why it is a prop rather than automatic.",
    },
  },

  do: [
    "Give every drawer a label, and repeat it as a Drawer.Title when the design shows a heading.",
    "Stack footer actions full width — that is what the sheet draws, and the bottom of the screen is where a thumb lands.",
    "Reach for a Drawer when the content is a quick, deferrable task on a phone; reach for a Sheet when it is navigation.",
  ],

  dont: [
    "Do not use a Drawer where a Sheet belongs. They are not `side` variants of one component: a Drawer's contract is a gesture, and a Sheet has no handle, no velocity threshold and no body that follows the finger.",
    "Do not put a long scrolling list in the body and expect the drag to work from anywhere — the handle is the drag target, deliberately, so a scroll inside the body never fights the gesture.",
    "Do not rely on the drag alone. Without snapPoints a tap on the handle closes it; with them a tap STEPS UP and wraps from the tallest back to the shortest, so both directions stay reachable, and dismissal moves to the scrim and Escape.",
    "Do not import Base UI types into your own props — `check:boundaries` fails the build (ADR 0002).",
  ],

  // Other items to pick instead, by registry name, and when.
  alternatives: [
    { name: "sheet", when: "the panel holds navigation or slides in from a side edge, with no drag to dismiss" },
  ],

  a11y: {
    role: "dialog, modal (from Base UI). The page behind is inert and does not scroll while open.",
    name: "The `label` prop, as aria-label.",
    keyboard: [
      { key: "Enter / Space", does: "Opens from the trigger, and closes from the handle — it is a real button, so both are native." },
      { key: "Escape", does: "Closes when isDismissable, and RESTORES FOCUS to the trigger. Asserted in Chromium." },
      { key: "Tab", does: "Cycles within the panel only; focus cannot reach the page behind." },
    ],
    focus: "Focus moves into the panel on open and returns to the trigger on close, both from the behaviour layer and both asserted in Chromium. `initialFocus` and `finalFocus` on the Panel move either end deliberately; both are asserted against the default they replace.",
    pointer:
      "The drag is never the only way. SC 2.5.7 (Dragging Movements) requires a single-pointer alternative to EVERY dragging movement, and detents give the drag three of them — expand, collapse, dismiss. Tapping the handle steps up and wraps from the tallest back to the shortest, covering expand and collapse; the scrim and Escape cover dismissal. A tap that sometimes expanded and sometimes threw the drawer away would be worse than either.",
    target: "The handle button is the full 32px handle band, not the 8px bar inside it — the bar alone would be an 8px target against SC 2.5.8's 24px floor.",
    contrastPairs: [
      { fg: "--ui-text-primary", bg: "--ui-bg-base", floor: "text", role: "the title and content on the panel" },
      { fg: "--ui-bg-sunken", bg: "--ui-bg-base", floor: "decorative", why: "The handle bar is a grip, not a control boundary — the 32px button around it is the control, and its focus ring is what has to be visible. Holding the bar itself to 3:1 would make it a dark slab across the top of every drawer.", role: "the handle bar against the panel" },
    ],
  },

  /** Open questions for design. Collected by `pnpm design:gaps`. */
  needsDesign: [
    "Does the DESKTOP form drop the drag handle? \"Drawer Desktop\" draws the chrome band and no handle, where both mobile panels draw a handle and no band — but the handle is the drag affordance AND the single-pointer alternative SC 2.5.7 requires of every dragging movement, so it cannot simply be conditioned on width. Drawer.Header ships as an ADDITION rather than a replacement until this is answered: compose both today, and the panel has a 32px handle above a 48px band.",
    "The 80% height cap applies only WITHOUT snapPoints; with them the tallest detent is the cap. The half-open sheet draws 0.5, and the tall detent is still derived.",
  ],

  knownGaps: [
    "Detents are OPT-IN via snapPoints. Without them the drawer keeps exactly its old behaviour — one content-sized height, a drag that only goes down, and a handle tap that closes.",
    "Drag works from the HANDLE only, not the whole panel. Dragging from anywhere means arbitrating with scroll position inside the body on every pointer move; the handle is unambiguous, and it is the affordance the sheet draws.",
    "The 80% height cap is DERIVED and applies only without snapPoints; with them the tallest detent is the cap, or a 0.9 snap point would be silently truncated to 0.8. The half-open sheet (J88-0) draws the 0.5 detent; the taller one is still a demo height.",
    "The scrim does not fade with the drag. It fades on open and close only; tying its opacity to the offset is a refinement, not a contract.",
    "CLOSED 2026-08-25: the sheet's two SELECT fields (Occupation, Visibility) are real Selects in the story now. They were Inputs while Select did not exist — Multiselect being the wrong shape for a single value — and the stand-in outlived the reason for it by longer than it should have.",
    "Drawer.Header SHIPPED 2026-08-25 — the 48px chrome band this component's own sheet draws and had never had. \"Drawer Desktop\" opens with it: back and forward chrome controls at the leading edge, a close at the trailing one, `p-sm` uniform so 8 + 32 + 8 = 48 agrees with the pinned height. Sheet.Header's values exactly, which is unsurprising — both were drawn on this artboard. It does NOT carry Sheet.Header's scrolled hairline: this sheet draws no scrolled state, and inventing one is how a drawing stops being a contract.",
    "No visual-regression baseline — the matrix renders inline and a Drawer portals to document.body, the same exclusion Modal, Popover and Sheet have.",
  ],

  motion:
    "Two tiers, and this is the only component in the library with the second. CSS: the scrim fades and the panel translates from `translate-y-full` through `data-[starting-style]`/`data-[ending-style]`, the panel on `transition-[translate,opacity,height]` and the scrim on `transition-opacity`, both at --ui-duration-base with --ui-ease-out. Detent steps ease the panel's height on the same transition — a tap on the handle, or a drag released past a step, glides between resting heights instead of snapping. JavaScript: while a finger is down the transition is switched off (`transition-none`) and the panel's `translate` is written directly from pointer state, so it tracks the finger exactly instead of lagging a frame behind it. No motion runtime is involved. The drag deliberately does not consult prefers-reduced-motion — the panel is being moved BY the user, not animated at them; the token-layer collapse still governs the enter, exit and snap-back. Motion levels (ADR 0028): the CSS offset is times --ui-motion-travel and the panel's opacity starts at the travel factor itself, so at `full` it slides opaque as it always has, at `reduced` it fades in place, and at `off` both are 1ms. A detent step's height is change in place, so it keeps its ease at `reduced` (base duration) and is 1ms at `off`. A finger dragging it is followed at every level — the user is moving it — and `transition-none` while `data-dragging` is set removes the height transition with the rest.",

  design: "https://app.paper.design/file/01KZ39A2BC286MT85M658NRR4R/4-0/D9O-0",
  /** The half-open detent, drawn as its own frame inside the Drawer artboard. */
  designHalfOpen: "https://app.paper.design/file/01KZ39A2BC286MT85M658NRR4R/4-0/J88-0",
} as const;

export type DrawerDoc = typeof drawerDoc;
