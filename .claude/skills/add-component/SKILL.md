---
name: add-component
description: Add or extend a component or pattern in the Diorama registry. Use when implementing a component contract or a design, adding tokens, stories and tests, or preparing a component to ship.
---

# Add a component

The pipeline distilled from Button and Input, the first two components through
the system. `CONVENTIONS.md` is the binding rulebook and `AGENTS.md` the
constitution — this skill is the *order of operations* and the traps. When
they conflict, they win.

Two rules govern everything below.

**The ratchet rule.** Every defect found must graduate into the strongest
enforcement that can hold it: **1) a type · 2) a CI gate · 3) a lint rule ·
4) a line here.** Prose is the floor, not the goal. Precedents:
icon-only-requires-aria-label became a type; unresolvable utilities became
`check:utilities`; duplicate theme keys became a token test; mono fonts became
a licensing gate. If a finding ends as a comment, ask why it couldn't be one
of the first three.

**The first-of-its-kind rule.** *The first component to do something new
breaks the tooling for it.* Button was a single element with a ring, so Input —
the first compound component, and the first to use `border-*` colours —
exposed an unwritten forwarding contract and three blind spots in
`check:utilities`. This is not bad luck; it is the shape of the work. When
your component is the first to use a new utility family, a new element
structure, or a new state, **budget time to fix the tooling, and expect the
gates to be wrong before the code is.**

## Order of operations

### 1 · Implement the contract — values, never pixels

- The contract is in code (ADR 0032): the typed doc's `anatomy` and
  `states`, `<item>.geometry.json`, and tokens. None yet? `design-component`
  writes it first. A Paper or Figma sheet only illustrates it: read a sheet's
  values with `get_computed_styles` / `get_jsx`, never off a screenshot.
- Raw hex, palette steps and off-scale values are **design bugs — fix them
  in the contract and tell the user**, never transcribe them. Input had six.
- **Interrogate the focus and error states specifically.** Input's two
  serious defects were there: focus was a near-invisible grey border (WCAG
  2.4.7), and the error border matched default, leaving the error to message
  colour alone (1.4.1). A correct resting state tells you nothing about them.
- Token flow is repo → design tool. A value the contract lacks grows the
  contract (step 2); a sheet never becomes the source of truth.
- **Write the geometry down** — `registry/<kind>/<item>/<item>.geometry.json`, one
  case per composition, plus its entry in `registry/visual/geometry.browser.test.tsx`
  (ADR 0019; measuring a sheet: `design-component` §8). Values held only in
  your context become an assertion written *from the component*, which pins
  drift: Tabs asserted `padding === "2px"` as "the sheet's inset" when the
  sheet laid out 3px.
- The sheet has icons: read [step detail](reference/step-detail.md) § 1 first.

### 2 · Tokens and tooling before component

- **Semantic roles only in components.** About to type a palette step
  (`bg-blue-70`)? Stop — the design is telling you a role is missing.
- New role = contract + resolver derivation + `ZERO_AUTHORED` pin (**light and
  dark**) + a `CONTRAST_PAIRS` / `NONTEXT_CONTRAST_PAIRS` entry whenever it
  carries ink or a control boundary. **An unlisted pair is an unchecked pair**:
  the audit only inspects pairs it is told about, which is how a dark-scheme
  placeholder sat at 3.2:1 while every gate stayed green.
- Adding a role or a utility family, or reaching for a role from another
  category: read [step detail](reference/step-detail.md) § 2 first.
- Run `pnpm test` and `pnpm check:utilities` before touching the component.

### 3 · Component

If the component’s job is movement, use [build-motion-component](../build-motion-component/SKILL.md)
for lifecycle, focus and reduced-motion tests alongside this pipeline.

Work through `CONVENTIONS.md` §1–§10 with the file open. The ones that bit:

- Native element first; `type="button"` default; `forwardRef`;
  `data-slot`/`data-variant`/`data-size` on every part — **the root
  included**, named for the component. Effects (ADR 0022) reach parts from
  the element `className` lands on; Slider's unslotted root left them
  guessing from its track, and fixing it later was a breaking slot rename.
- Letting an effect apply to the component: [step detail](reference/step-detail.md) § 3.
- **Forwarding, once the component has more than one DOM node** (§5):
  `className` → the **outermost** node so sizing behaves predictably; `ref` →
  the outermost node **except a form control, whose ref goes to the
  interactive element**; native props → the element that owns them. Getting
  this inconsistent is invisible to every gate — assert it in the browser test.
- **Conditionally-required a11y props are discriminated unions**, not docs:
  `isIconOnly: true` requires `aria-label`; `label` is simply required.
- `cursor-pointer` + `disabled:cursor-not-allowed` — no browser or reset
  provides them. Disabled = the `disabled` attribute; **never**
  `pointer-events-none` (it kills the explaining tooltip). Gate hover/press
  behind `enabled:`.
- Focus: an interactive element owns its indicator. Resting outlines are
  **inset rings**, keeping `outline` free for `focus-visible`. A wrapper that
  draws the ring uses `focus-within` and the inner control may then carry
  `outline-none` — that is the *only* safe place for it.
- Custom properties in utilities use the **parens** form —
  `duration-(--ui-duration-fast)`, not `duration-[--x]`, which compiles to
  invalid CSS and silently zeroes the transition.
- Slots take elements and are never wrapped. Strings are props. No `next/*`,
  no i18n, no data layer (lint enforces).
- Document the component as shipped, gaps and all.
- Its Paper source (`*.paper.tsx`): [step detail](reference/step-detail.md) § 3b.

### 4 · Typed doc (`*.doc.ts`)

Write `lead`: one public sentence on what the component does, with no
library or test totals and no issue history. `summary` keeps the reasoning.
Site pages and twins read this file; write no second reference in
`apps/site`.

Anatomy, composition tree (agents compose from trees, not prose), props with
*why* notes, do/don't, an a11y block with an explicit keyboard table and
declared contrast pairs for the audit, a `forwarding` block once the component is
compound, and an honest `knownGaps` list. This file feeds docs/Storybook/MCP —
prose elsewhere doesn't exist.

Order `dont` by cost of the mistake: the card (`/components/<name>.card.md`),
which agents read first, carries the first three and fails
`check-site-output` over 3 KB. When a `dont` points at another item, add
`alternatives: [{ name, when }]` (`when`: one line, no `;`), the card's
Related line; `pnpm graph` checks it.

### 5 · Stories (`*.stories.tsx`)

Minimum set: `Playground`, a `Matrix` of the contract's variants and sizes
(the layout a sheet draws, so visual diffs are like-for-like), `States`, and **`BrandThemed` — theme
zero beside a hostile brand seed (pale-yellow accent) — mandatory** per
AGENTS.md.

**Stories are gates, not demos:** every story runs through axe at error
severity in the `stories` vitest project, so an inaccessible story fails CI.
Give interactive stories a real handler (`onClick: fn()`) — a control with no
observable response *reads as broken* and draws false bug reports. Don't
spread the args bag into components with discriminated-union props
(`exactOptionalPropertyTypes` breaks the union); pass what the story needs.

### 6 · Tests — two files, three layers

- `*.types.test.tsx`: `@ts-expect-error` assertions that misuse fails to
  compile. Runs under `tsc --noEmit`; an expect-error that stops erroring
  fails the build.
- `*.browser.test.tsx`: keyboard contract and computed-style assertions in
  real Chromium (`pnpm test:browser`, project `contract`). **jsdom is banned** —
  it does not implement implicit activation or computed cursor and answers
  confidently and wrongly. Mount with `createRoot` + `act`. Assert
  `getComputedStyle`, never class names.
- **`await` running transitions before reading computed style.** A read taken
  immediately after a state change returns the value the property is
  transitioning *from* — so a working focus ring reads as broken. Use a
  `settled(el)` helper over `el.getAnimations()`.
- Cover, at minimum: the keyboard contract, the focus indicator *painted*
  (not declared), per-size typography as computed values, the forwarding
  contract, and every state the design draws.
- **When a component claims to reuse another's surface, assert the
  RELATIONSHIP, not numbers.** Multiselect's trigger is Input's control: the
  test renders both and compares their computed height, radius, border and
  colour. Asserting `48px` on each would pass while the two silently drifted
  apart, which is the only failure that matters.
- **Assert that variants DIFFER, not just that each is internally consistent.**
  Badge's two sizes were pixel-identical while every test passed, because
  nothing ever compared them to each other.
- **Compute target-size arithmetic; do not eyeball it.** `py-xs` around an 8px
  track is 16px, not 24 — the SC 2.5.8 assertion caught it. Write the sum in
  the comment so the next person can check it without re-deriving.

### 7 · Register and record

- Set `category` from `SITE_CATEGORIES` in `scripts/lib/site.mjs` and `docs`
  to the typed doc path in the manifest. Both are required for components and
  blocks, including experimental ones. Stable and experimental items are
  discovered automatically; deprecated items leave the public catalog.

- Manifest entry: component + doc file only. Stories/tests are co-located but
  **never listed** — `check:manifest` enforces it; the manifest, not the
  folder, is the distribution boundary.
- `pnpm registry:build`, then a ledger entry (`pnpm ledger:new`) with real
  `affects` values and a drawing's URL, if any, as provenance. Contract
  changes a design proposed get their own entry.
- After the registry and ledger are final, run `pnpm site:data`. This joins
  the manifest, typed docs, registry, contrast report and ledger. Every public
  item gets its reference page, Markdown twin, search entry and registry route
  from that data; no route or catalog list to edit. `pnpm check:site-data`
  fails on drift. Run it LAST, since `contrast:build`, `skills:build` and
  ledger edits change its inputs; then `pnpm agent-context`, then
  `pnpm site:build` to prove the routes and links exist.
- Building a live specimen in `apps/site`: read [step detail](reference/step-detail.md) § 7.

### 8 · Gates — and prove the new ones bite

```
pnpm run type-check && pnpm lint && pnpm test && pnpm test:browser && pnpm verify
```

**Probing is a required step, not a good habit.** Any gate you add or change
is unverified until you have watched it fail:

1. Break it deliberately — a probe file, a one-character typo.
2. Confirm it fails, and that the message teaches the fix.
3. Restore, and confirm green. Never `git checkout` the probe away — it
   destroys uncommitted work alongside it.

Adding or changing a gate: read [step detail](reference/step-detail.md) § 8 first.

For implementation problems, look up the symptom in [build traps](reference/build-traps.md).
For failures that compiled and passed CI, use the [regression cases](../review-library-code/reference/regression-cases.md)
to choose a browser, CSS or test-runner probe.

## Definition of done

Run the **review-library-code** skill against the diff before calling it done — it is
the verification method for everything this pipeline builds.

Component · typed doc with `states` · stories incl. `BrandThemed` · type tests · browser
tests · manifest entry · regenerated registry · ledger entry · **contrast
measured in both schemes** · **geometry spec + its case in the geometry test** · Paper source
· **any gate you touched probed failing-first** · every gate green · every
design bug fixed in the contract and reported.

A component missing any of these is work in progress.
