---
name: add-component
description: Add or extend a component or pattern in the Diorama registry. Use when implementing a Paper spec, adding tokens, stories and tests, or preparing a component to ship.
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

### 1 · Spec from Paper — values, never pixels

- `get_computed_styles` / `get_jsx` for every value. Screenshots are for
  *reviewing* results only; a value read off a screenshot is a guess.
- The sheet should already be token-bound (`var(--ui-*)`). Raw hex, palette
  steps and off-scale values are **design bugs — fix them in Paper and tell
  the user**, never transcribe them. Input alone had six.
- **Interrogate the focus and error states specifically.** Both of Input's
  serious design defects were there: focus used a near-invisible grey border
  (WCAG 2.4.7), and the error state's field border was identical to default,
  leaving the error carried by message colour alone (1.4.1). A resting state
  that looks right tells you nothing about them.
- **An icon's LAYER NAME is its import name.** A sheet drawn with the
  `griddy-icons-in-paper` skill (in `bydiorama/skills`) names every glyph layer after its export, so
  `Search` in `get_tree_summary` is `import { Search } from "griddy-icons"` and
  there is nothing to decide. A layer still called `SVG` means the icon was
  never identified — ask rather than guessing from the path data, and get the
  sheet fixed, because the next reader will guess differently.
- Token flow is repo → Paper. If the design invents a value the contract
  lacks, the contract grows (step 2); Paper never becomes the source of truth.
- **Write the geometry down** — `design/paper/specs/<item>.geometry.json`, one
  case per composition, plus its entry in `registry/visual/geometry.browser.test.tsx`
  (ADR 0019, extraction calls in `design-component` §8). Values held only in
  your context become an assertion written *from the component*, which pins
  drift instead of catching it — Tabs shipped `padding === "2px"` asserted as
  "the sheet's own inset" when the sheet laid out 3px.

### 2 · Tokens and tooling before component

- **Semantic roles only in components.** About to type a palette step
  (`bg-blue-70`)? Stop — the design is telling you a role is missing.
- **A role from the WRONG CATEGORY is the same signal.** A text role as a
  background (`bg-(--ui-text-placeholder)` on a switch track), a border role as
  a fill, an ink role on a surface — each means the role you need does not
  exist yet. Three roles were added this way: `--ui-bg-field`,
  `--ui-bg-accent-legible`, `--ui-gradient-brand`. Reaching sideways is cheaper
  in the moment and becomes the drift the whole token layer exists to prevent.
- **The surface scale INVERTS between schemes.** In light `bg-base` is the
  lightest value; in dark it is the lightest *surface*, with `surface` and
  `sunken` below it. So a role meaning "recessed from its container" cannot be
  one existing role — it is lighter in light and darker in dark. Form fields
  looked transparent in dark for exactly this reason. Whenever a role's meaning
  is RELATIVE ("recessed", "raised", "quieter"), check both schemes before
  assuming an existing one fits.
- **An authored value is not exempt from the audit.** Pinning
  `--ui-bg-accent-legible` to `blue-60` in `ZERO_AUTHORED` failed the resolver
  test because it measured under 3:1. Authored means "the approved value",
  not "skip the check" — if a pin cannot clear the floor, the pin is wrong.
- New role = contract + resolver derivation + `ZERO_AUTHORED` pin (**light and
  dark**) + a `CONTRAST_PAIRS` / `NONTEXT_CONTRAST_PAIRS` entry whenever it
  carries ink or a control boundary. **An unlisted pair is an unchecked pair**:
  the audit only inspects pairs it is told about, which is how a dark-scheme
  placeholder sat at 3.2:1 while every gate stayed green.
- A role pinned in `ZERO_AUTHORED.light` but not `.dark` **falls back to
  derivation in dark**. Measure both schemes before you trust either.
- **A new utility *family* must be registered in two places**, or it is
  silently unenforced: `cn.ts`'s merge config (or tailwind-merge deletes
  classes at runtime) and `check-utilities.mjs`'s namespaces (or the gate never
  checks it). Input's `border-*` colours were the first of their kind and were
  missing from both.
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
- **Effect support is not a prop.** To let an effect apply to a new
  component, add the component to the effect's `on` list in
  `registry/lib/fx/fx.ts`, reach its part from the root's `data-slot` in the
  effect's stylesheet (or a shader recipe in `lib/shader`), then run
  `pnpm check:fx`; `fx.browser.test.tsx` fails until the effect visibly
  changes the part and steps aside exactly.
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
- Don't document an API that doesn't exist — the doc file describes the
  component as shipped, gaps and all.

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

Minimum set: `Playground`, a `Matrix` mirroring the Paper sheet's layout
(so visual diffs are like-for-like), `States`, and **`BrandThemed` — theme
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
  `affects` values and the Paper URL as provenance. Design fixes pushed back
  into Paper get their own entry.
- After the registry and ledger are final, run `pnpm site:data`. This joins
  the manifest, typed docs, registry, contrast report and ledger. Every public
  item gets its reference page, Markdown twin, search entry and registry route
  from that data; no route or catalog list to edit. `pnpm check:site-data`
  fails on drift. Run it LAST, since `contrast:build`, `skills:build` and
  ledger edits change its inputs; then `pnpm agent-context`, then
  `pnpm site:build` to prove the routes and links exist.
- A live specimen's Buttons stay at the default size. `size="sm"` there
  needs a `size sm:` comment naming the dense part it sits in, or
  `check:site-source` fails (ADR 0029). Stories may show every size; a
  utility button in a story (Replay, Next) is `md` too.
- A live specimen is a separate composition in `apps/site`, importing the
  registry source in `apps/site/src/examples/<name>.tsx`. The page reads
  that same type-checked file for View code; add its selection in Specimen.
  HTML stays minimal (preview, install, API, accessibility), with longer
  reasoning in Markdown and no per-item changelog. Live examples still cover
  a subset; automatic documentation does not claim automatic examples.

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

A new rule is usually wrong before the code is. `check:utilities` rule C found
exactly one thing on its first run — a FALSE POSITIVE, on Table, which had
already solved the problem properly by declaring its property through a `style`
object rather than an arbitrary class. Two spellings; the rule knew one. Budget
for that, and record which spelling you missed rather than quietly widening the
pattern.

This is not paranoia. Three separate gates in this repo have reported success
while measuring nothing: `check:utilities` skipped every `hover:` utility, the
same gate had no `border-` namespace at all, and the story-a11y project ran
zero tests because of an absolute glob. Each was green. Each was found only by
probing.

For implementation problems, look up the symptom in [build traps](reference/build-traps.md).
For failures that compiled and passed CI, use the [regression cases](../review-library-code/reference/regression-cases.md)
to choose a browser, CSS or test-runner probe.

## Definition of done

Run the **review-library-code** skill against the diff before calling it done — it is
the verification method for everything this pipeline builds.

Component · typed doc · stories incl. `BrandThemed` · type tests · browser
tests · manifest entry · regenerated registry · ledger entry · **contrast
measured in both schemes** · **geometry spec + its case in the geometry test**
· **any gate you touched probed failing-first** · every gate green · every
design bug pushed back into Paper.

A component missing any of these is work in progress, whatever the demo looks
like.
