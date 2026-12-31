# 0020 — Non-colour theming: strokes and type are brand knobs, density is a mode

**Status:** accepted · 2026-09-24 · amends 0006, 0009, 0010 · §4 amended by 0026:
rows, NavRail squares and a stepped set of type roles now follow density

## The finding

The seed could re-skin every colour and every radius, but not the geometry
underneath them. Measured on `2c6a5ed`:

- `shape.borderWidthPx` resolved to `--ui-border-width`, and **nothing read
  it**. Strokes were literals: `border`, `border-[1.5px]` ×17,
  `ring-[1.5px]` ×7, `outline-[1.5px]` ×3, `border-2` ×4, `outline-2` ×43. A
  brand that set the knob changed nothing and was told nothing.
- `TYPE_ROLES` carries a weight, leading and tracking for every role, and
  ADR 0009 called them "data for the component layer". Only `px` reached an
  emitter. Components chose the rest by hand at each call site, and of the
  137 class strings that name a role, about 49 chose a different weight than
  the table, 28 a different leading, and about 60 chose nothing and
  inherited.
- Control heights were Tailwind numeric steps inside size maps, in **two
  ladders under one set of names**: fields `h-12/h-10/h-8` (48/40/32) and
  Button `h-11/h-8/h-6` (44/32/24).
- The spacing intents (`--ui-space-inset-*` …) had 0–2 consumers.

The comparison with other systems (Material 3, Carbon, Spectrum, Primer,
Fluent, Polaris, Ant, Radix, Mantine, Chakra, Tailwind/shadcn, DTCG 2025.10)
converges on three shapes. This ADR adopts each one where it fits ADR 0006:

1. **Type roles are composites emitted as one variable per property**, not
   as a `font:` shorthand, which cannot carry letter-spacing.
2. **Strokes are a small scale named by job, with a separate focus pair.**
3. **Density is a mode layered over the theme**, stepping control heights
   by a fixed 4px with a hard floor, rather than a global multiplier.
   Radix and Mantine use multipliers; Mantine's scales 1px hairlines into
   sub-pixels, and Radix exempts borders to avoid exactly that.

## Decision

### 1. Brand vs context

Stroke weight and type attributes are **brand** decisions: a client's face
has its own weights and spacing, and a client's style can be heavier. They
become seed knobs under ADR 0006(d).

Control height and density are **context** decisions: an inspector is dense
for every client. `base.ts` already says it: "Structural rhythm … are system
decisions, not brand decisions." Density is therefore **not a `ThemeSeed`
field**. It is a mode axis, scoped like colour scheme.

### 2. Strokes (amends 0010)

A width scale beside ADR 0010's colour stack. The names follow the repo's
own vocabulary: the 1.5px control edge has always been called the hairline.

| Token | Theme zero | Job | Utilities |
|---|---|---|---|
| `--ui-stroke-default` | 1px | card and panel edges, rules, dividers | bare `border`, `ring`, `outline`, `divide-*` |
| `--ui-stroke-hairline` | 1.5px | the drawn boundary of a control or field | `border-hairline`, `ring-hairline`, `outline-hairline` |
| `--ui-stroke-thick` | 2px | selection, emphasis, spinners | `border-thick`, `ring-thick`, `outline-thick` |
| `--ui-focus-ring-width` | 2px | focus indicator, including the forced-colours outline | `outline-focus` |
| `--ui-focus-ring-offset` | 2px | gap between a control and its focus indicator | `outline-offset-focus` |

- **Knobs.** `shape.borderWidthPx` becomes the base (bounds **1–2**, was 0–4):
  `default = base`, `hairline = base × 1.5`, `thick = base × 2`. A base of 0
  would erase every control boundary, so the floor is now 1. The focus width
  is independent of the base, because the focus ring must not thin out when
  a brand chooses delicate edges: `shape.focusRingWidthPx`, bounds 2–4.
  The 2px floor adopts SC 2.4.13 Focus Appearance, which is **AAA**, one
  step above the library's AA baseline, on purpose.
- `--ui-focus-ring` (the box-shadow) is composed from the offset and the
  width. It is no longer a colour token that secretly carries geometry.
- `--ui-border-width` is **removed**. It had no consumer; `--ui-stroke-default`
  replaces it.
- **Hairlines stay rings.** Chromium floors a `border` to whole device
  pixels, so 1.5px renders as 1px at DPR 1, while a box-shadow ring keeps the
  half pixel (`registry/ui/border-hairline.browser.test.tsx`). The utilities
  above make the mechanism a free choice at the call site; the token does
  not choose it.
- **Enforced by `check:strokes`**: no numeric or arbitrary stroke width in
  `registry/`. Zero is allowed, because "no stroke" is not a weight.

### 3. Type roles (amends 0009 §3)

**The table is the source of truth.** Decided by the maintainer on
2026-09-24, over the alternative of treating what components render as
truth. Components that disagreed are restyled to the table (242 classes
removed across 47 files). That is a deliberate visual change, and the
baselines move with it. The exceptions below were decided the same day.

- Every role gains three brandable tokens: `--ui-text-<role>-weight`,
  `-leading` and `-tracking`. The Tailwind emitter maps them to v4's
  companions (`--text-<role>--font-weight`, `--line-height`,
  `--letter-spacing`), so **`text-body-md` sets size, weight, leading and
  tracking in one class**. An explicit `font-*`, `leading-*` or
  `tracking-*` still wins, because Tailwind reads each companion through
  `var(--tw-font-weight, …)` and its siblings.
- The weight ladder (`--ui-weight-*`) and trackings (`--ui-tracking-*`)
  move from fixed to brandable, so an explicit `font-medium` follows the
  brand's face as well.
- **Knobs:**
  - `typography.weights?: { regular, book, medium, semibold, bold }` maps
    the ladder onto the cuts a brand face really has (bounds 100–900).
    Aspekta's 450/550 exist only because it is variable; a static face would
    synthesise or round them.
  - `typography.tracking?: "tight" | "font"`, default `tight` (today's
    −0.02em). `font` sets every tracking to 0 for faces that ship with
    their own spacing.
- **No leading knob.** Line-height moves every geometry spec, and nothing
  asks for it.
- **Enforced at runtime, in every story.** A Storybook `afterEach` fails
  any story in which an element naming `text-<role>` renders a weight,
  leading or tracking other than its role's. It reads the role's own tokens
  off the element, so it holds inside brand scopes too. It has to run at
  runtime: a component's size map and its base classes are separate strings
  that `cn()` joins only in the browser, so a source scan cannot see which
  element ends up with which. `check:type-roles` keeps the exception list
  honest (an entry naming a part that no longer exists fails).
- **Declared exceptions** (decided 2026-09-24, with the reason in
  `.storybook/type-roles.ts`). Each one is either a designed *difference*
  between parts that share a role, or a box height the sheet pins, which
  following the table would erase:

  | Part | Attribute | Why |
  |---|---|---|
  | `calendar-day`, `calendar-{month,year}-option` | weight | Resting one step under `button-sm`, so the selected one reads heavier |
  | `sidebar-section-label` | weight, leading | The two nav levels share a size and an inset; the heading is told apart by weight. The 46px row is drawn at `leading-normal` |
  | `sidebar-item`, `sidebar-layer-title` | leading | The sheet's 46px row |
  | `sidebar-profile-name` | weight, leading | At `body-lg`'s 500 it would read lighter than the 600 email beneath it; a rail row at the rows' leading |
  | `chat-message-bubble` | leading | The sender's voice is tighter (1.35) than the receiver's 1.55, the pair's signature |
  | `textarea` | leading | The box is rows × leading; the sheet's 128px is drawn at `leading-snug` |

### 4. Control sizing and density

**Two families, kept apart.** Decided by the maintainer on 2026-09-24.
Fields and actions are different objects with different heights, and one
ladder would move one of them:

| | sm | md | lg |
|---|---:|---:|---:|
| `--ui-control-*-height` (Button, chrome control) | 24 | 32 | 44 |
| `--ui-field-*-height` (Input, Select, Multiselect) | 32 | 40 | 48 |

plus `--ui-control-*-inset` and `--ui-field-*-inset` for inline padding.
Utilities come from the spacing namespace: `h-control-md`, `px-field-inset-lg`.

**Three modes:** `compact | default | comfortable`, emitted as
`[data-ui-density="…"]` blocks by `toCss()` beside the base tokens.

- Each step moves every height by **4px** and every inset by one spacing
  step. That keeps the 4px grid, which a percentage cannot.
- **Floor: 24px** (SC 2.5.8, AA), enforced in the derivation and asserted
  in a test. Compact Button `sm` therefore stays at 24.
- Compact gives up the 44px touch target on Button `lg` (40px). The Button
  doc says so.
- **Where it applies:** Button and the chrome control take the control
  family; Input, Select, DatePicker's field, Textarea's insets, Multiselect's
  trigger and search, and the Sidebar search take the field family.
  Multiselect keeps its own base-step insets, because its trigger is padded
  like a list rather than like a field, so only its height moves. NavRail's
  32px squares are navigation, not controls, and stay out.
- Type size, icon size, radius and layout spacing **do not** change with
  density. Avatars and badges are content rather than controls, so they
  stay out of it too.
- **Tabs stays out** (added 2026-12-16, #62). An enclosed track is 32px in
  every mode: a 24px tab, the 3px inset and the 1.5px edge on both sides (the
  edge paints 1px on a 1x screen; on a 2x screen the track is 33). The tab is
  already at the 24px floor, so a compact track could only shrink through the
  inset or the edge, and ADR 0025 fixes both. In a compact panel the track is
  therefore taller than the 28px field beside it, and a drawing should show
  that rather than shrink it.
- **Scoping and portals.** The attribute re-binds its subtree, so a dense
  inspector can sit inside a default page. A portalled surface leaves that
  subtree (the same limit ADR 0017 §4 met), so the attribute has to be passed
  to the popup part too. Every popup part forwards unknown props, so
  `data-ui-density` needs no new API. An app that is dense everywhere sets it
  on `<body>`, where portals inherit it.

### 5. What stays out

- **Spacing is not a brand knob.** Components use the base steps directly
  (363 named uses), the intents have almost no consumers, and no surveyed
  system lets a brand retune layout rhythm. Control-internal spacing moves
  with density (§4). A brand that needs a looser rhythm would need a
  `rhythm` knob on the inset and stack intents. That waits for a brand that
  asks.
- **No per-component token overrides** (Ant component tokens, M3
  `md.comp.*`). ADR 0006(d) stands.
- **`ratio` stays reserved** (ADR 0009 §4).

### 6. Tokens nothing consumes

`check:token-consumers` fails on a contract token that no file in
`registry/` reads, unless an allow-list entry gives the reason (for example
"consumer-side chrome"). `--ui-border-width` sat dead for the whole life of
the knob, and so did `--ui-hit-area-*`. A token nothing consumes is a
guess, and now it is a failing one.

## Consequences

- A brand can now change stroke weight, the face's weight ladder and
  tracking. A screen can now be compact. All of it is bounded, and all of it
  is derived.
- **Visual change, deliberately:** roles that disagreed with the table now
  render at the table's values. The baselines are regenerated in both
  schemes.
- Consumers must pick up the regenerated token CSS **before** syncing
  components that read the new tokens. An undefined `--ui-stroke-*` makes a
  ring width invalid, and the edge disappears. Each ledger entry says so.

## Amendment — hardening after independent validation (2026-09-24)

An anti-skill pass on the implementation found six gaps, all closed in the
same-day ledger entry `non-colour-theming-hardening-after-independent`:

1. A malformed brand seed (a numeric knob arriving as a string or `NaN` —
   real input at the JSON boundary, not a type error) crashed the resolver
   or produced a `NaN`-wide focus ring with no signal. `seedNumber()` now
   gates every numeric knob before `clamp()`, falling back to the knob's
   default on anything short of a genuine finite number; `validateSeed`
   reports it.
2. An authored `--ui-focus-ring` — the exact string theme zero used to
   hand-author twice, which point 2 above retired — was silently discarded
   by the unconditional recomposition. Discarding it is still correct (the
   composite must never disagree with its own parts); it is now reported as
   an issue instead of silent, so the trap cannot return unnoticed.
3. `toCss()` baked the density defaults into the block every scope
   re-declares, so a brand scope emitted the documented way
   (`includeBase: true`, for `[data-ui-theme="acme"]`) silently reset
   density back to default for anything under it — an element's own custom
   property always beats an inherited one. Fixed by excluding
   density-sensitive keys from every scope but `:root`.
4. `check:strokes` missed `border-[.5px]`, `border-[thin]` and
   `ring-offset-2`; all three now caught.
5. Density coverage extended from Button/Input/chrome-control to the whole
   field family (Select, Multiselect, DatePicker, Sidebar search,
   Textarea), and the portal-forwarding proof from Modal alone to Sheet,
   Drawer, Popover and Menu.
6. A new `type-attributes.browser.test.tsx` proves `typography.weights` and
   `typography.tracking` reach real computed styles, mirroring
   `stroke-scale.browser.test.tsx`.

**Deliberately not fixed:** `check:strokes` still does not flag a literal
numeric `outline-offset-<n>`. It shares `ring-offset`'s bug shape exactly,
but two components (`chat-questionnaire`'s selection ring,
`card-sorting`'s lift/drag ring) already use one for a non-focus purpose
with no token to reach for — closing the gap needs a design decision (a
general offset scale, or a declared exception), not a rule change bundled
into a hardening pass.

## Amendment — a footnote role (2026-11-23, #59)

Between September and November thirteen parts declared the same deviation:
`text-label-sm` at 400 instead of the role's 600. They were chart ticks,
legend names and tooltip series names; diagram edge labels, node
descriptions and list notes; network edge labels; the knowledge-graph
explorer's verbs, counts and "shown" status; and the stat tile's label,
comparison and empty line. One reason repeated thirteen times was a
missing role, not thirteen designed differences.

**Decision (maintainer, 2026-11-23, Paper sheet "Type — Footnote role").**
A new role, `footnote`: **12px fixed, 400, leading 1.35, tracking
−0.02em**. It is quiet supporting text at the size floor (ADR 0009). It
has the same size as `label-sm` and `caption`, and it differs from each in
what it is:

| Role | Weight | Leading | For |
|---|---|---|---|
| `label-sm` | 600 | 1.3 | A small label that names something |
| `caption` | 600 | 1.35 | Text under media and figures |
| `footnote` | 400 | 1.35 | Supporting text next to a 600 label or figure: a scale, a predicate, a comparison, a count |

- All thirteen parts adopt `text-footnote`, and their exceptions are
  removed. `TYPE_ROLE_EXCEPTIONS` drops from 23 entries to 10.
- **Edge labels** use two roles rather than an exception. At rest a diagram
  or network edge label is `text-footnote`. An active edge's label is
  `text-label-sm`, so it steps up to 600 when its edge is selected or on
  the path.
- Leading moves from 1.3 to 1.35: a 12px line is now 16.2px instead of
  15.6px. That matches the Chart Anatomy sheet's 12/16 more closely. The
  visual baselines that move are recorded in the ledger.
- Two inline notes stay weight-only, `font-regular` with no role class:
  the explorer's type count inside a Checkbox label, and the diagram list
  note that follows a node name. They inherit their parent's size, so a
  role class would change that size.
- `cn()` lists `footnote` in the font-size group. It is a name that no
  size pattern matches, so without the entry `tailwind-merge` would drop a
  colour class merged after it.
- `footnote` and ADR 0026's `dense-sm` hold the same values (12 / 400 /
  1.35). They stay two roles because they do different jobs: `footnote`
  is supporting text at every density, and `dense-sm` is a dense screen's
  body type. A brand can retune one without moving the other.
