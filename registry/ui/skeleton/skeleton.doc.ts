/**
 * Typed documentation for Skeleton.
 *
 * One source for the docs site, Storybook autodocs and MCP answers. Prose that
 * is not here does not exist as far as tooling is concerned (CONVENTIONS §11).
 */

export const skeletonDoc = {
  lead: "A placeholder standing in for content that has not arrived.",
  name: "Skeleton",
  status: "stable",
  summary:
    "A placeholder standing in for content that has not arrived. One element, no variants, sized entirely from the outside with className — the same shape as shadcn/ui's Skeleton, so a consumer's intuition transfers. Defaults to a full-width bar at body height. At Full a soft band of --ui-bg-placeholder-sheen travels through the well continuously, every placeholder on the page in one phase; below Full the well is flat. It is aria-hidden: the announcement belongs on the region that is loading, as aria-busy, which only the caller can place.",

  anatomy: [
    {
      part: "bar",
      slot: "skeleton",
      notes:
        "The only node. Owns the fill, the radius, the sweep (on its ::before), className and the ref. Its SIZE is the caller's — `h-4 w-full` is a default to be displaced, not a specification.",
    },
  ],

  composition: `
Skeleton
└─ (no props of its own — className sizes it, native div props pass through)

<div aria-busy={isLoading}>
  {isLoading
    ? <Skeleton className="h-8 w-48" />
    : <h1>{title}</h1>}
</div>

// A shape is composed at the call site rather than configured:
<div className="flex items-center gap-md">
  <Skeleton className="size-10 rounded-full" />
  <div className="flex-1 space-y-xs">
    <Skeleton className="h-4 w-2/5" />
    <Skeleton className="h-4 w-4/5" />
  </div>
</div>
  `.trim(),

  props: {
    className: {
      type: "string",
      notes:
        "The whole API. Merges last, so every default is displaceable: `size-10 rounded-full` is an avatar, `h-2.5 w-3/5` is Table's own bar, `h-48` is a media block. This is deliberate rather than minimal-for-its-own-sake — a `variant` or `lines` prop would re-describe the layout the skeleton is standing in for, and the layout is already written next to it.",
    },
  },

  do: [
    "Size it with className at the call site — it should be the shape of the thing that is loading.",
    "Put aria-busy on the REGION being replaced, so assistive tech is told once rather than per placeholder.",
    "Match the real content's height, so nothing jumps when the data arrives.",
    "Compose several to make a shape; that is what the component is for.",
  ],

  dont: [
    "Do not render one for every field of a large form — a few bars standing for the shape read better than a faithful wireframe, and 40 sweeping boxes is noise.",
    "Do not draw a static `bg-sunken` box of your own for a loading state. A placeholder that does not sweep beside ones that do is the second answer the Skeleton sheet exists to remove; Sparkline, Chart, Diagram, Network and Table's select lane all compose this one.",
    "Do not put text or controls inside it. It is a rectangle; anything real inside it is hidden from assistive tech by the aria-hidden it carries.",
    "Do not use it as an empty state — that is EmptyState, and the two must not look alike. A skeleton says 'coming'; an empty slot says 'nothing here'.",
    "Do not re-invent it for a dense surface — pass a height. Table's loading body composes this at h-2.5 rather than drawing its own bar, which is what stopped the library having two placeholder treatments.",
  ],

  a11y: {
    role: "none — aria-hidden div. It carries no semantics on purpose: a screen reader announcing a dozen empty boxes says nothing anyone can act on.",
    name: "None, and it must not have one. The loading state is announced by aria-busy on the region the skeletons replace, which is the only place that knows what is loading and when it stops.",
    keyboard: [],
    focus:
      "Never focusable, and never replacing a focused element without the caller moving focus deliberately (§10). A skeleton swapped in under the user's focus point is how focus falls to <body>.",
    contrastPairs: [
      {
        fg: "--ui-bg-placeholder-sheen",
        bg: "--ui-bg-sunken",
        floor: "decorative",
        why: "The sweep's peak against the well it travels through (the Skeleton sheet): 1.19:1 in light, 1.79:1 in dark. Decorative — it says only that loading is still going, which the shape and aria-busy already say. Dark takes the larger step on purpose: light's ratio read too faint there in review. resolve.test.ts holds every brand to a peak lighter than its well.",
      },
      {
        fg: "--ui-bg-sunken",
        bg: "--ui-bg-base",
        floor: "decorative",
        why: "The bar against the page — the same pair AspectRatio declares for the same fill. Decorative rather than a boundary: nothing depends on identifying a skeleton's edge, and it is replaced by real content within a second or so. Declared rather than omitted so the number stays visible, because a placeholder too quiet to see is a page that looks broken rather than busy, and that is a design question rather than a code one.",
      },
    ],
  },

  forwarding: {
    ref: "Goes to the bar — the only node, and not a form control, so the §5 default applies.",
    className: "Lands on the bar and merges last, which is the whole API.",
    rest: "Native div props go to the bar. `aria-hidden` is set BEFORE the spread rather than after — the one deliberate exception to §5's contract-props-win rule, so a caller with a single skeleton standing for a single named thing can label it instead. Everything else follows §5.",
  },

  motion:
    "The Skeleton sheet (ADR 0028 §8). A band of --ui-bg-placeholder-sheen travels through the --ui-bg-sunken well left to right, linear, one band per --ui-duration-loop, with no rest: the band's image is twice the bar's width (sheen · well · sheen) and one loop slides it exactly one period, so as one band leaves the right edge the next is entering on the left. Sized to the bar, so a wide bar and a narrow one keep the same phase. EVERY sweep on the page is in one phase: the band is a Web Animations API animation on ::before with startTime pinned to 0 on the document timeline, so a bar mounted late joins the others mid-stride. CSS cannot align animations started at different moments, which is the reason this is a client component; the WAAPI is the browser's own, not a runtime (ADR 0018). The server renders the flat well; once the client starts the sweep (`data-sweep`) the band fades in over --ui-duration-base rather than appearing mid-bar. Motion levels (ADR 0028 §5): the sweep is a loop, so it runs only at `full`. At `reduced` and `off` nothing starts and the well is flat, and a level set while a skeleton is mounted stops or restarts it — one shared motion-level subscription for every skeleton on the page, not one per bar. Forced colours removes the band. When the content arrives, components fade it in with `motionReveal` + `useLoadingReveal` from @/lib/motion — only after loading, never on a first render.",

  /** Open questions for design. Collected by `pnpm design:gaps`. */
  needsDesign: [
    "RESOLVED 2026-12-01 by the Skeleton sheet (ADR 0028 §8): there is a sheet now. A continuous sweep replaced the pulse, one band twice the bar's width per --ui-duration-loop, all placeholders in one phase; the reveal is the value fading in. The pulse animated OPACITY, so the bar faded toward the page and read as receding in dark; the band brightens the well in both schemes instead.",
    "The sweep's two peak values are chosen by ratio (1.19:1 light, 1.79:1 dark, the dark one raised after review on the sheet) and not yet seen on a device. If the light band is too faint on a low-contrast laptop panel, the fix is a brighter peak, not a narrower band.",
    "The default height (h-4, 16px) and radius (rounded-sm) are derived from Table's internal skeleton bar, which is drawn at h-2.5 (10px) inside a dense row. Two heights for one idea is exactly the kind of divergence the library records rather than hides; which is the system's placeholder height is a question for the sheet.",
    "No contrast floor is drawn for a placeholder. --ui-bg-sunken on --ui-bg-base measures 1.22:1 light and 1.50:1 dark (in dark a fill above the page on the 2026-11-03 warm-ink ramp, not a recess), which is quiet enough that a page of skeletons can read as blank rather than loading. Whether a placeholder should be louder than a well is a design decision this component inherited by reusing the well.",
  ],

  knownGaps: [
    "Table composes this component for its loading body, passing h-2.5 for its denser row. It did not at first: it drew its own static bars, and the reason recorded was that a pulsing bar cannot have a reproducible visual baseline. That reason no longer holds — the visual harness pauses infinite animations at their first keyframe rather than banning them — so the two placeholder treatments are now one. The remaining difference is height, which is a real difference: a table row is not a line of body text.",
    "There is no `lines` or `variant` prop, so a paragraph of three bars is three elements at the call site. That is the intended trade — see props.className — but it does mean a repeated pattern has no name yet. If one earns a name it belongs in blocks/, composed from this, not as a prop on it.",
    "aria-hidden is a default rather than an invariant, so a caller can remove it. Nothing stops them announcing a wall of placeholders; the doc is the only thing saying not to.",
    "RESOLVED: placeholders mounted at different times used to pulse out of phase. The sweep is pinned to the document timeline, so every bar on the page is at the same point of the loop (skeleton.browser.test.tsx measures two bars mounted 120ms apart). The cost is a client component.",
    "Diagram and Network compose this for their placeholders, but their laid-out graph does not fade in yet: each world already transitions transform for zoom and fit, and the graph is not a single element the reveal can be added to without moving it. Chart, Sparkline, StatTile and StatFigure do fade in.",
    "The sweep animates background-position, which Chromium repaints on the main thread every frame; the pulse it replaced animated opacity on the compositor. Unmeasured, and negligible for a few bars, but a Table loading body puts dozens on screen. If it shows in a profile, the fix is a ::before three bars wide translated by two thirds — the same image and period, composited — not a slower loop.",
    "The default width is `w-full`, so it needs a parent with a resolved width. Inside a shrink-to-fit parent — a bare flex item, an inline-block, a Storybook Docs cell — `w-full` is circular and an empty div collapses to nothing, which is the same 0px box the default height exists to prevent, arriving down the other axis. The browser test mounts into a fixed 200px container for exactly this reason. If a skeleton renders at zero width, look at its parent before looking at the component; `w-32` or a sized parent both fix it.",
    "The visual baseline captures the sweep PAUSED at its first frame — the band's peak at the left edge. That is deliberate and is what let Skeleton have a baseline at all — `stable()` in the visual harness used to await `animation.finished`, which never resolves for a loop, so any looping frame hung the suite. What a baseline can therefore prove about this component is its fill, band, radius and rhythm, never its motion; `skeleton.browser.test.tsx` covers that instead.",
  ],

  design: "https://app.paper.design/file/01KZ39A2BC286MT85M658NRR4R/p-14-0/4AKQ-0",
} as const;

export type SkeletonDoc = typeof skeletonDoc;
