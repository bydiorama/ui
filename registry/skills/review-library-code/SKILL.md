---
name: review-library-code
description: Review changes to Diorama components, tokens and CSS emitters. Use when auditing a library PR, verifying runtime behavior or investigating an implementation that passes tests but renders incorrectly.
---

# Review library code

The review method for this library, built from the bugs that actually shipped
here. Its premise: **in a token-bound, utility-compiled system, the source
code is the least trustworthy layer.** Every serious defect found so far was
invisible in the source, green in CI, and only provable in the compiled CSS or
the browser's computed styles.

**The same premise applies to the DESIGN.** A stated model — a message, a
spec, a naming convention someone gives you — is not the file, and the file is
what ships. A button model saying "Default (soft border radius)" was acted on
directly; a `border-radius` query across the page then returned 200+ matches
in which every composed button was a pill. Both are true: the model is the
intent, the compositions are the current state, and the gap between them is a
decision for the designer rather than something to resolve by picking one.
Query the file before telling anyone what the model implies for their screens.

## The method: verify at the layer where the bug lives

Never review by reading class strings. Work down the stack until you hold
evidence:

1. **Source** — API contract, boundaries, token discipline (grep-able).
2. **Emitted theme** — does every utility have a variable? (`check:utilities`,
   plus eyeball `toTailwindTheme()` output for *wrong* mappings, not just
   missing ones — a dimension emitted as a colour passes every resolver.)
3. **Compiled CSS** — build Storybook, open the stylesheet, read the actual
   rule for each claim. Escaping matters: `hover:` compiles to `hover\:`,
   parens to `\(` — a naive grep reports false missing.
4. **Computed style in a real browser** — the only ground truth for cursor,
   focus visibility, font size/weight/family, transition values. jsdom is
   banned here; it fabricates answers for exactly these questions.
5. **Behaviour in a real browser** — keyboard activation, focus order,
   `document.fonts.check()` for the face actually loading.
6. **Laid-out geometry against the design's own numbers** — `getBoundingClientRect`
   versus `registry/<kind>/<item>/<item>.geometry.json`. Padding that reads
   symmetric in the source is not symmetric on screen once a fixed height
   fights it (ADR 0019). Run `pnpm check:design-spec` and the geometry case in
   `registry/visual/geometry.browser.test.tsx`.

**Every accepted finding ships with a failing-first regression test at the
layer that caught it**, then graduates up the ratchet (type → gate → lint →
skill line) per `add-component`.

Use the [regression cases](reference/regression-cases.md) when reviewing the
diff. Each names a shipped defect, the layer that exposed it, and the check
that distinguishes it from working code.

## What to check

**A11y** *(the floor is WCAG 2.2 AA, verified not asserted — CONVENTIONS §10)*
- Visible focus indicator, computed, on every interactive element — the
  industry's most-cited review item and the one we shipped broken.
- Keyboard contract exercised in Chromium (Enter, Space, Tab, escape/arrows
  where applicable); focus never lost on state change.
- Interactive **state** contrast, not just resting: hover/active/focus pairs
  re-measured — a 5–10% darker hover can quietly fall under AA. Our resolver
  audits declared pairs; new state tokens must join `CONTRAST_PAIRS`.
- Targets ≥24px (2.5.8); names on icon-only controls (type-enforced here).

**Tokens** *(no hardcoded colour/size/space/z — the universal rule)*
- Zero raw values and zero palette steps in components; roles only.
- New namespaces registered in `cn.ts` merge config the moment they exist.
- Both schemes exercised; brand re-skin proven via the BrandThemed story.

**API contract** *(CONVENTIONS §1–§5)*
- Naming table upheld; variants are exported closed unions; slots unwrapped;
  ref + className/rest forwarding; misuse states are *type errors* where
  possible (`@ts-expect-error` file present and honest).

**Boundaries** *(lint + licensing gates)*
- No framework/i18n/data-layer imports, no foreign icons, no new faces or
  paid assets. If a review approves an exception, it needs an ADR, not a nod.

**Docs & governance** *(the review is not done at LGTM)*
- Public registration: manifest `category` and `docs`, a useful `lead` in the
  typed doc, and `pnpm check:site-data` green. Build with `pnpm site:build` to
  verify the HTML reference, Markdown twin and registry route. A live specimen
  must import registry source; `check:site-source` rejects copied components.
- Site UI changes: `pnpm test:site` checks actual rendered scheme colors
  across brands and reload persistence. Saved attributes alone missed a CSS
  cascade bug. Inspect narrow API rows and the left edges of both navigation
  columns; use registry controls for preferences. Installation changes also
  need `pnpm test:cli-package`, which runs the packed executable.
- Do not use changing component or test totals as public copy. Describe the
  work and its limits. Keep fixture values and API defaults in their context.
- Typed doc describes the component as shipped — including known gaps; a doc
  that names a prop that doesn't exist is a defect, found here once.
- Ledger entry with real `affects`; registry rebuilt.
- A changed component with a `*.paper.tsx` changes that too. `check:paper`
  proves the version in Paper is current, not that Paper draws it: the PR says
  who looked at it there, in both schemes (ADR 0034).

**Schemes** *(both, always)*
- Every contrast pair measured in light AND dark. Theme zero authors light
  explicitly and lets dark derive, so a role missing from `ZERO_AUTHORED.dark`
  falls to derivation — which is where the placeholder failure lived.

**Visual** *(geometry is gated; the rest is still eyes)*
- **Geometry is arithmetic now, not judgement** (ADR 0019). If the item has a
  spec, `check:design-spec` proves the sheet obeys its own laws and the
  geometry test proves the render reproduces its four insets. If it has no
  spec, say so in the report — an ungated component is not a passing one.
- Matrix story vs the Paper export, both schemes, at two sizes. Still manual:
  the visual baselines let a small element change ENTIRELY under
  `allowedMismatchedPixelRatio`, so green is evidence about large surfaces only.
  A baseline tells you the component changed, not whether it moved away from
  the design. For that, use [compare-ui-to-design](../compare-ui-to-design/SKILL.md)
  to reproduce the state and diff against a 1× design export.
- **Looking is how findings enter; arithmetic is how they stay.** A perceptual
  finding ("the fill sits closer to the left than the top") is a hypothesis.
  Discharge it exactly one of two ways: promote it to a law in
  `scripts/lib/geometry-laws.mjs`, or record it as a spec `deviation` with the
  reason written out. Never leave it as a comment — that is what "recorded in
  needsDesign" did for the 2px inset, for as long as Tabs existed.

## Report format

Findings ordered by severity, each with: the evidence (rule/computed value,
not the source line alone), the failing-first test added, the fix, and the
ratchet step taken. A finding without evidence at the failing layer is a
hypothesis, not a finding — say so.
