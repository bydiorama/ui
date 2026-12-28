/** Typed documentation for Header (CONVENTIONS §11). */

export const headerDoc = {
  lead: "Keeps the current context and the next action within reach.",
  name: "Header",
  status: "stable",
  summary:
    "The page's top bar: leading controls, an optional row of navigation items, trailing controls. A <header> so it is the banner landmark, but deliberately NOT a nav — the bar also holds a brand mark that links home and an avatar that opens the account menu, and calling all of that navigation would make the landmark useless to skip to. The item row names itself.",

  anatomy: [
    { part: "root", slot: "header", notes: "A <header>. 48px tall — PINNED (h-12), not emergent from py-sm around the tallest child: a bar whose tallest child is a 24px Header.Item used to render at 40px, silently. px-lg, bg-base — the PAGE ground, so the bar and the page it frames are one surface. Sidebar already painted bg-base; the bar was the outlier and in dark it sat below the page. Carries a transparent 1px bottom border at rest — see `affix` for why the hairline exists before it is visible. THE PAGE UNDER A HEADER MUST BE --ui-bg-base: the bar paints the page ground so the two read as one surface, and the affix Fade ramps to `base` for the same reason. That is an invariant on the CONSUMER, stated here because two shells in one app disagreed with it and nothing said so — one painted bg-surface, one a raw off-white. In light the mismatch is invisible (base and surface are 0.4% apart); in dark they are 20% apart and the ramp becomes a visible smudge under the bar. It is deliberately not a prop: the fade's ground is only correct if the bar's own fill moves with it, so a `ground` escape hatch on the ramp alone would let a consumer build a bar whose fill and ramp disagree — worse than the hardcoding it would relax." },
    { part: "root (affixed)", slot: "header[data-affixed]", notes: "The one state the bar changes into, set by the component itself once `affix` is on and the page has moved under it. Ground steps to --ui-bg-affix, the page's own fill at AFFIX_BG_ALPHA; an 8px backdrop blur turns what shows through into texture rather than competing text; --ui-shadow-lg lifts it; the resting hairline takes --ui-border-subtle. Nothing about the bar's geometry or contents moves. `data-affixed` is a public hook — style against it rather than re-deriving the scroll position." },
    { part: "fade (affix variant)", slot: "fade", notes: "Present only with affix={{ fade: true }}: a Fade (side=top, md, ground=affix) hung at top-full below the bar, visible only while data-affixed. ground=affix, not base (corrected 2026-11-02): the bar is the page at 90%, and a ramp starting at the page's solid 100% left a bright seam under the bar's edge; in the bar's own role the ramp starts at the bar's alpha. In this variant the ramp IS the separation — the shadow and the hairline colour stay off — and the page dissolves under the bar instead of sliding beneath an edge. aria-hidden, pointer-events none: it adds nothing to the banner landmark and content under it stays clickable. Drawn on the Header sheet (05 Affix · Affix + fade, both schemes) and on the Fade sheet's Pinned-header pattern." },
    { part: "start", slot: "header-start", notes: "Leading controls — the brand mark, which LINKS to the app home, and a back button, which is a button because popping history is an action. Slots: the caller supplies real elements with their own names." },
    { part: "nav", slot: "header-nav", notes: "A named <nav> wrapping a <ul> of items. gap-xs, p-xs." },
    { part: "item", slot: "header-item", notes: "A compact 24px control at 12px bold: px-sm, py-xs, radius-sm, with 16px icon slots. An <a> when given href, a <button> otherwise." },
    { part: "spacer", slot: "header-spacer", notes: "flex-1, aria-hidden. The sheet draws one on each side of the nav, which is what centres it." },
    { part: "menuButton", slot: "header-menu-button", notes: "A 32px chrome control with the menu glyph and a required label. It opens a Menu on desktop and a Sheet below the breakpoint — same button, two surfaces, chosen by the layout. NOTE: composed through either Trigger's `render`, the trigger's data-slot replaces this one — target it as `menu-trigger` or `sheet-trigger` there." },
    { part: "end", slot: "header-end", notes: "Trailing controls — a menu toggle, an Avatar." },
  ],

  states: [
    { state: "rest", draw: "--ui-bg-base bar, no shadow and no hairline; an item has no fill, label in --ui-text-primary" },
    { state: "hover", draw: "an item has a --ui-bg-elevated fill, the menu button --ui-bg-hover; a quiet item has no fill and its label turns --ui-text-primary" },
    { state: "current", draw: "label in --ui-text-muted, no fill; a quiet item is the reverse, muted at rest and --ui-text-primary when current" },
    { state: "focus", draw: "an item or the menu button has the --ui-focus-ring" },
    { state: "affixed", draw: "--ui-bg-affix over a blur, with --ui-shadow-lg and a --ui-border-subtle hairline; with fade, a ramp under the bar replaces the shadow and hairline" },
  ],

  composition: `
Header
├─ Header.Start?         <a href="/" aria-label="… home">  <button aria-label="Back">
├─ Header.Spacer
├─ Header.Nav            label (required)
│  └─ Header.Item        href? isCurrent? icon? trailing?
├─ Header.Spacer
└─ Header.End            <Menu.Trigger render={<Header.MenuButton label="…" />} />  <Avatar …/>

Header.MenuButton opens ONE of two surfaces, and which one is a layout
decision rather than a prop:

  desktop  <Menu.Trigger  render={<Header.MenuButton …/>} />   the sections
  mobile   <Sheet.Trigger render={<Header.MenuButton …/>} />   the whole rail

Below the breakpoint the Sidebar is REMOVED rather than narrowed and the Sheet
carries it. NavRail is the OTHER answer to that question — a sibling component
at 48px, not a mode of Sidebar — and a layout picks one (ADR 0015).
  `.trim(),

  props: {
    affix: {
      type: "boolean | { fade?: boolean }",
      default: "false",
      notes:
        "Pins the bar (sticky top-0, z on --ui-z-sticky — the chrome layer, under every floating surface) AND lets it change into its affix state once the page has moved under it. ONE prop, not two: a bar that changes appearance without being pinned describes something that did not happen. Not a controlled `isAffixed` either — that would put a scroll listener in every consumer, which is the duplication this library exists to avoid. The state is OBSERVED, never listened for: an IntersectionObserver at threshold 1 with a -1px top root margin, which answers \"am I stuck?\" off the main thread and only when the answer changes. A scroll listener would fire every frame and need a getBoundingClientRect — a forced synchronous layout — to answer the same question. No sentinel element is involved. Turning `affix` off resets the state, so a bar toggled out while stuck does not keep a floating ground with nothing to float over. `{ fade: true }` is the VARIANT (CONVENTIONS §3's boolean-or-config shape): while affixed, a Fade — side=top, md depth, ground=base — hangs at top-full below the bar and the hairline and shadow-lg stay OFF, because the ramp is the separation. The ramp's ground is FIXED at `base` and takes no override, because what scrolls under the bar is the page and the page under a Header is --ui-bg-base (see the root part). Moving it alone would decouple the ramp from the bar's own fill (Header sheet 05 Affix · Fade variant; Fade sheet, Pinned header). The bar keeps bg-affix and the backdrop blur in both modes; `{}` behaves as `true`.",
    },
    "Nav.label": { type: "string", required: true, notes: "Required — a page carries several navigations and <nav> landmarks are indistinguishable without names. Sidebar's rule, for the same reason." },
    "Item.href": { type: "string", notes: "OPTIONAL. With it the item is a real <a>; without it, a <button>. The sheet draws two items carrying a chevron that open menus rather than navigate, and a link that does not navigate is the commonest lie in a bar." },
    "Item.target / Item.rel / Item.download / Item.referrerPolicy": {
      type: "the native anchor attributes",
      notes:
        "Item's props extend AnchorHTMLAttributes, so an external destination opens in a new tab through this API. They used to extend HTMLAttributes, which has none of these — the only way out was the `render` slot, which means writing the href twice and keeping the two copies in step. `type` is the one anchor attribute removed: on the button branch it is what stops a nav item submitting a form around it.",
    },
    "Item.isCurrent": {
      type: "boolean",
      default: "false",
      notes:
        "Sets aria-current=\"page\" and makes the item RECEDE: no fill, ink stepped back to muted. You cannot navigate to the page you are on, so the items worth pointing at are the ones at full strength — an emphasised fill there spends the loudest thing in the bar on the least actionable item. FILL and INK are separate channels: fill answers the pointer (hover, on the current item too), ink says where you are. This replaced a four-step fill ramp that was wrong twice — first with hover and current sharing bg-hover, so the page you were on looked like the one under the pointer; then as four steps that ordered correctly in light and INVERTED in dark, 1.031 apart and backwards, because bg-elevated is a surface role and the surface scale inverts. With one fill left there is no ramp to order, which is the point. NOTE the divergence: Sidebar and NavRail still EMPHASISE their current row (nav-active-bg). A rail is a persistent map where the current row anchors you; a bar is a short row you read across. Confirm whether that difference is intended.",
    },
    "Item.icon": { type: "ReactElement", notes: "Slot: leading glyph, decorative." },
    "Item.trailing": { type: "ReactElement", notes: "Slot: the sheet puts a chevron here on its two menu items." },
    "MenuButton.label": {
      type: "string",
      required: true,
      notes: "Required — it is the accessible name, and \"Menu\" is not one. Say what it opens. Pass the button to Sheet.Trigger's `render` so aria-expanded and aria-controls come from the Sheet: a button declaring its own disclosure state can disagree with the panel it opens, and nothing would catch it.",
    },
    "Item.render": { type: "ReactElement", notes: "Slot: swap the item's own <a>/<button> for this element — pass render={<Link href={href} />} so the app's router owns the transition. Passed through, never wrapped (§3): the item's data-slot, aria-current and className merge onto it rather than replacing what it carries." },
  },

  do: [
    "Match the Sheet to the button: Header.MenuButton in Header.End opens a Sheet with side=\"right\", in Header.Start one with side=\"left\". Sheet defaults to left, so the trailing case has to be stated — and a drawer arriving from the far edge reads as a different control entirely.",
    "Name the nav; the landmark is otherwise anonymous.",
    "Give an item an href only when it navigates — otherwise it is a button, and the chevron says so.",
    "Make the brand mark a LINK to the app home, named for the destination — \"Diorama home\", never \"Logo\". The brand SWITCHER is a different control and lives in the account menu, and in the rail's profile layer on mobile.",
    "Give Header.MenuButton a panel. A trigger with nothing behind it is the commonest way this pattern ships broken, which is why the desktop bar story composes the Menu rather than rendering the button alone.",
    "Hide the nav row below your breakpoint; the sheet's mobile bar draws Start, a spacer and a menu toggle only.",
    "Give `affix` a page that actually scrolls, and put the bar at the top of that scroll flow. Pinned to a page shorter than the viewport it is a prop that does nothing, which reads as broken rather than as unused.",
  ],

  dont: [
    "Do not wrap the whole bar in a nav. The banner holds more than navigation, and a landmark that contains everything helps nobody.",
    "Do not convey the current page by ink alone — aria-current is what is announced, and it is the channel a screen reader has.",
    "Do not render two Headers as siblings on one page. <header> is the BANNER landmark, a document may have exactly one, and axe fails on the second (landmark-no-duplicate-banner). A Header used as chrome inside a section is fine — the role only applies outside article/aside/main/nav/section.",
    "Do not treat NavRail as Sidebar collapsed. They are sibling components (ADR 0015) and a layout renders one or the other; below the breakpoint this bar's menu button carries the navigation instead.",
    "Do not put the mobile menu's panel here; that is a Sheet, and this bar only holds its trigger.",
    "Do not hand-roll the affix state with your own scroll listener and a className. The ground is a token whose alpha is a measured conformance floor, the ink of the current item changes with it, and a bar assembled from `sticky` plus a shadow gets the first right and the second wrong — silently, and only in dark.",
    "Do not add `sticky` yourself alongside `affix`; the prop already applies it, and a second `top` in `className` wins by merge order rather than by intent.",
  ],

  a11y: {
    role: "banner (from <header>), containing a named navigation landmark. Items in Start and End are not list items, because a brand switcher announced as one misdescribes the page.",
    name: "The nav from its `label`. Every control in Start and End carries its own.",
    keyboard: [
      { key: "Tab", does: "Walks Start, then the items, then End — document order, the platform's own behaviour." },
      { key: "Enter", does: "Follows a link item, or activates a button item. Native in both cases." },
    ],
    target: "An item is a compact 24px control — SC 2.5.8's floor exactly rather than comfortably over it. See knownGaps.",
    contrastPairs: [
      { fg: "--ui-text-primary", bg: "--ui-bg-base", floor: "text", role: "item labels on the bar — the bar is the page ground, so this pair is the page's own body contrast" },
      { fg: "--ui-text-muted", bg: "--ui-bg-base", floor: "text", role: "the CURRENT item's label — it recedes rather than being emphasised, and a receding label is still body text: WCAG exempts disabled controls, not quiet ones. The bar's move to bg-base cost it the most on the old mid-grey dark ramp (6.47:1 on the bg-surface bar, 4.94:1 on bg-base); on the 2026-11-03 warm-ink ramp it is 5.93:1 light / 7.02:1 dark" },
      { fg: "--ui-text-primary", bg: "--ui-bg-elevated", floor: "text", role: "the menu button's glyph on its chrome fill, and a nav item's label on the hover fill" },
      { fg: "--ui-text-muted", bg: "--ui-bg-elevated", floor: "text", role: "the current item's label while it is hovered — the fill answers the pointer, the muted ink persists underneath it" },
      { fg: "--ui-text-primary", bg: "--ui-bg-hover", floor: "text", role: "the menu button's glyph while hovered" },
      { fg: "--ui-text-primary", bg: "--ui-bg-affix-floor", floor: "text", role: "item labels while the bar is AFFIXED — measured against what can scroll under it (the fill at AFFIX_BG_ALPHA over black in light, white in dark) rather than against the page it floats over, which reconstructs the best case and would clear a bar that fails. 13.76:1 light, 13.16:1 dark" },
      { fg: "--ui-text-muted", bg: "--ui-bg-affix-floor", floor: "text", role: "the CURRENT item's label while the bar is affixed — muted, exactly as on the resting bar: 4.75:1 light / 5.38:1 dark, the least headroom on the bar. It stepped up to secondary while the old mid-grey dark ramp put muted at 3.66:1 here (closed 2026-11-03)" },
      { fg: "--ui-text-disabled", bg: "--ui-bg-sunken", floor: "decorative", why: "WCAG 1.4.3 exempts disabled controls, and a disabled chrome control has to read as unavailable — holding it to 4.5:1 would make it indistinguishable from an available one, which is the real failure. The chrome control has no doc of its own (it is a lib recipe), so its states are declared by the component that ships it.", role: "a disabled chrome control" },
    ],
  },

  /** Open questions for design. Collected by `pnpm design:gaps`. */
  needsDesign: [
    "The bar's inline padding is a raw 20px, off the spacing scale, and the design's own mobile bar uses 12. Shipped as 16.",
    "`--ui-bg-selected` and `--ui-bg-hover` are the SAME value in theme zero's authored light map (neutral-90), which is why the item ramp cannot be built out of interaction roles alone. The contract's own note on bg-selected says \"not hover\"; the authored value makes it hover. Confirm whether a selected fill should sit past `bg-active` in light, as the derivation puts it.",
    "The affix state is drawn LIGHT-ONLY on the Contacts page and in both schemes on the component sheet, but nothing draws the TRANSITION. The bar animates background-color, border-color and box-shadow at --ui-duration-base; whether the state should arrive that gently, or instantly, is a motion decision nobody has made.",
  ],

  knownGaps: [
    "CLOSED 2026-11-03 by the warm-ink dark ramp (ADR 0008 amendment): the current item stepped from muted to secondary while the bar was affixed, because muted measured 3.66:1 on `--ui-bg-affix-floor` in dark and no alpha closed it. It now measures 4.75:1 light / 5.38:1 dark, so the step is removed and the affixed bar keeps the sheet's muted current item. SiteHeader's quiet rest ink took the same step for the same reason and is removed with it.",
    "Header.Item forwards a ref so it can BE a Menu trigger — the sheet draws 'Create' and 'Work' as nav items that open a menu rather than navigate. Compose them as `<Menu.Trigger render={<Header.Item trailing={<ChevronDown/>}>Create</Header.Item>} />`; note the trigger's data-slot then wins over `header-item`, which is true of every render slot here.",
    "The sheet's bar uses a raw 20px inline padding, which is off the spacing scale entirely — and its own mobile drawing of the same bar uses 12. Shipped as px-lg (16); confirm with design.",
    "The hover fill is `bg-elevated`, a SURFACE role — which is also what the chrome control resting beside it in the same bar is filled with, so a hovered nav item and a resting menu button are the same colour. It was a fill RAMP's second step when that mattered; now that the current item carries no fill, hover is the only one and moving it to `bg-hover` — the role named for the job — costs nothing. Left as the sheet draws it; one line to change.",
    "Current is conveyed by ink alone, plus aria-current. `--ui-text-muted` on the bar measures 5.93:1 light / 7.02:1 dark (4.75 / 5.38 affixed), so it is legible, but a reader with reduced colour discrimination has only the weight-free ink difference to go on visually. The bar has no weight left to spend (12px bold already), which is what ruled out the Sidebar's approach. If that proves too quiet, the channels available are a rule under the item or an opacity step — both drawn decisions, neither taken.",
    "No responsive behaviour of its own. The sheet draws a desktop bar and a mobile bar; which one shows is the caller's layout decision, not a prop.",
    "The affix state is BUILT and its trigger is deliberately coarse: one boundary, one change. There is no scroll-linked ramp — no shadow that deepens with distance, no fill that fades in — because none is drawn and a continuous mapping from scroll position to appearance is a much larger promise than a state flip. If a ramp is ever wanted it needs its own drawing, not a tuning pass on this.",
    "`affix` pins with `top-0`, fixed, and layers at `--ui-z-sticky` — the scale's chrome step, deliberately UNDER --ui-z-dropdown so a Menu opened from the bar itself (portalled to body) never slides beneath the translucent bar. A bar under another fixed element (a system banner, an editing toolbar) needs a different offset — not a prop yet; `className` is the escape hatch until a second caller needs one.",
    "The observer roots itself at the nearest ancestor whose `overflow-y` scrolls, falling back to the viewport. Leaving it at the viewport default was a bug that HID: a bar pinned inside a scrolling panel sits at a fixed viewport position, so a viewport-rooted observer watches it never move and the state never flips — while the identical code works on a page that scrolls as a whole. It was caught by writing the test, not by looking at it. The walk-up reads `getComputedStyle` once per ancestor at mount; a container that becomes scrollable later is not re-detected.",
    "A `position: fixed` bar is not supported — only `sticky`, which is what `affix` applies. Fixed removes the bar from flow, so nothing scrolls under it in the observer's terms and the state cannot be derived from geometry at all.",
  ],

  motion:
    "Nav items transition `background-color` and `color` at --ui-duration-fast with --ui-ease-out; the 32px menu toggle and avatar frame take theirs from `@/lib/chrome-control` rather than declaring their own, which is why this file carries only one transition for several moving parts. The BAR itself transitions `background-color`, `border-color` and `box-shadow` at --ui-duration-base (`motionStandard`, whose own comment names 'a bar's fill' as its case) — a surface arriving is not interaction feedback and should not move at interaction speed. `border-color` is animatable only because the hairline is present-but-transparent at rest; declaring the border in the affix state alone would make it a discrete swap AND jog the content lane by a pixel.",

  design: "https://app.paper.design/file/01KZ39A2BC286MT85M658NRR4R/4-0/26ZM-0",
} as const;

export type HeaderDoc = typeof headerDoc;
