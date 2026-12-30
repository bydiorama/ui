# Design artifacts — Paper handover

Exported snapshots of the approved design, so this repo stays self-sufficient
if Paper is unavailable (plan §2.3). **The design source of truth for values is
`packages/tokens` — these artifacts are evidence of what was approved, not an
editable source.** Token flow is repo → Paper, never the reverse.

| What | Where |
|---|---|
| Design file | [Diorama UI — Handover](https://app.paper.design/file/01KZ39A2BC286MT85M658NRR4R/4-0) (artboards: `Style Guide`, `Modal Example`, 6 layout examples) |
| Approved | 2026-08-03 (colour, type, spacing, radius, borders, intents, light/dark portal stress tests, first components, modal + micro-elevation + warm scrim, brand-panel layouts) |
| Adopted into code | ledger `2026-08-03-adopt-approved-handover-tokens`, ADRs 0008–0010 |
| Token snapshot at adoption | `tokens.snapshot.json` (Paper's token list the day the values were ported) |
| Section exports | `exports/` (PDF) — the whole Style Guide is `exports/style-guide.pdf` |
| Geometry, as numbers | not here: each item's contract is `<item>.geometry.json` in its registry folder (ADR 0032) — see below |

## Public token files

| File | Tokens | For |
|---|---|---|
| [[Starter] Diorama UI](https://app.paper.design/file/01MA35WY2HQEWQHATVJ1XJZMA3) | The 244 the components read, light and dark | The file a new project clones: every component and the tokens they need, nothing else. See [Components](#components) |
| [Diorama UI — Baseline tokens](https://app.paper.design/file/01M8RPF5AQSA7GV845T8T47KNX) | 29 colour roles + 45 structural | A file that only needs tokens, and the set `ui_theme` writes. A model reads every token in a file on each `get_basic_info`, so this set stays small |
| [The library file](https://app.paper.design/file/01KZ39A2BC286MT85M658NRR4R) | Every theme-zero token Paper can type, plus palette primitives | The component sheets and full granularity: insets, per-role leading and tracking, dense and figure type, glass |

The baseline's structural set: `--ui-font-body` and `--ui-font-display`, each one
family name (Paper draws a CSS font stack in its default face); the ten type roles display-lg/md,
title-lg/md/sm, body-md/sm, label-md, caption and button-sm, each with a size and a
`-weight`; the space scale `xs`…`4xl`; control heights 24/32/44 and field heights
32/40/48; `--ui-hit-area-min`; the three stroke widths; radius `sm`…`xl` and
`full`. Left out: leading and tracking (every role uses -0.02em), the stack and inset
aliases, insets and the other seven type roles. Add them from the library file
when a design needs them.

The baseline's tokens, values and descriptions are generated from the code
(ADR 0032), never typed in Paper. `node scripts/paper-tokens.mjs --baseline`
prints the whole payload from the DTCG files in `packages/tokens/dtcg/theme-zero/`;
`BASELINE` in that script is the list of 74. Paste it into `create_tokens` for a
new file or `set_tokens` for this one. A colour's description says what it is
for, what it is not for, and the ink that goes on it or the fill it goes on
(`COLOUR_ROLES`); a type role or size token says what it is for (`TYPE_ROLE_USE`,
`SIZE_USE`), all in `packages/tokens/src/roles.ts`. Last written 2026-12-03,
token hash `8d0541df`. A model reads descriptions only through `get_tokens`, not
`get_basic_info`. The library file's descriptions were brought into line on
2026-12-18: the 172 that code describes now carry its text, token hash
`b69ad915`. 25 that code does not describe (scrim, selection, dialog and nav
widths, the stack, inline and inset aliases) keep the text written in Paper.

A file outside the library, such as a site or a product, is a consumer file: it
copies the baseline tokens in and does not edit them. Values still flow repo →
library file → baseline; neither file is a source.

**Synced 2026-12-01.** All 174 tokens the library file shared with theme zero
matched the light scheme, so nothing was corrected. 90 were added: control,
field, row, nav and choice sizes, field shape, strokes, focus-ring width and
offset, control radii, glass and placeholder colours, four type roles, and
`-weight`, `-leading` and `-tracking` for all 17 roles. 42 theme tokens have no
Paper type and are not in the file: motion (19), shadows (8), z (8), measure (3),
gradients (2), the composite `--ui-focus-ring` and `--ui-type-step`.

The same day, 12 Paper-only aliases were removed. Their usages were rebound to
the contract role each resolved to, so nothing changed on the canvas, and the
labels on the chart, graph, Questionnaire, Media and Style Guide sheets now name
that role. The aliases: data `grid`/`axis`/`label`/`highlight` → border-subtle,
border-default, text-muted, bg-hover (ADR 0023 §5); `graph-edge`/`-edge-active`/
`-node-ring`/`-canvas` → border-control, text-primary, border-strong, bg-base;
`tool-active-bg`/`-ink` → bg-emphasis, text-on-emphasis; `canvas-selection` →
border-focus; `border-width` → stroke-default. Kept: `--ui-data-seq-1…7` and
`--ui-data-div-*`, the Heatmap ramps, which no contract role could stand in
for. They were proposed in Paper first and joined the contract on 2026-12-18
(ADR 0008 amendment), each step with the ink a label takes on it
(`--ui-text-on-data-*`). The library file now holds all 28 with their
`--ui-dark-*` values, written from `scripts/paper-tokens.mjs`; the Heatmap
sheet's dark specimens and the Palette sheet's dark ramps are bound to those
tokens instead of typed hex.

The Table sheet got the body clip the code has (radius 11 = radius-lg − padding
− border) in all eight tables, replacing 12px corners on the first and last rows,
and `registry/ui/table/table.geometry.json` was measured from it rather than
from a site page.

## The file's pages

| Page | Holds |
|---|---|
| `Components - Design` (`4-0`) | The Style Guide and one sheet per component. New sheets go here |
| `Components - Handoff` (`8-0`) | Combobox, Color Picker, Presence, the chat sheets, and additions to Card, Header and Button |
| `Components - Additions` (`p-14-0`) | The motion primitives, Skeleton, and additions to Sidebar, Popover and the type roles |
| `Components - Slider` (`p-Z-0`) | Slider and Range Slider |
| `Effects & Shaders` (`p-12-0`), `Charts & Graphs` (`p-13-0`) | Those families |

Leave a linked sheet on its page. A Paper link contains the page, and published
versions of the docs already carry these links.

The drafts, the dark-direction boards and their `--dk-*` tokens were removed on
2026-12-15. They are kept in the archive file `[Archive] Diorama UI - before
tidy-up, 2026-12-15`, in the same Paper folder.

### The sheet list

`sheets.json` lists every sheet with its page. `pnpm check:design-links` compares
each Paper link in the docs, the geometry contracts, the ADRs and this folder
with it. CI cannot read Paper, so the list is the only thing it can check
against: **when you add, rename, move or delete a sheet, update the list in the
same change.** `get_basic_info` with a `pageId` prints a page's sheets.

- `items` names the components a sheet belongs to when its name does not say so.
- `frames` are the few frames inside a sheet that a doc links directly.
- `retired` are deleted sheets that a geometry contract was measured from. Its
  provenance keeps naming them, because that is where the numbers came from.

## Components

A Paper component is drawn from `registry/<kind>/<item>/<item>.paper.tsx`, never
by hand in Paper (ADR 0034). `components.lock.json` lists the published ones.
Every source is published.

Their sheets use instances wherever the code can draw the specimen. A drawing
that stays by hand is one the Paper component has no prop for, a frame of motion,
or another brand's colours.

To change one, edit the component and its Paper source together, then run
`pnpm check:paper`, `pnpm type-check` and `pnpm test:browser`.

**Push** with Paper open:

```sh
node scripts/paper-push.mjs --file <file id> [names…]
```

It talks to Paper's local MCP server (`http://127.0.0.1:29979/mcp`, no sign-in).
With no names it pushes every source whose hash differs from the lock, parts
before the components that render them, then records each one in
`components.lock.json`. It stops if someone edited a component in Paper since
its last push; move the edit into the source, or pass `--force` with the names
of the components whose edits to drop (it refuses `--force` without names). A
component new to a file other than the library's gets the library's code link.
`--name` adds a Diorama file to the lock. Then look at an instance in both
schemes, because Paper drops some styles without an error, and commit the lock.

Every file in `components.lock.json` must be current, or `check:paper` fails:
a change to a `*.paper.tsx` source is pushed to all four files below before it
merges. A project's own file therefore never goes in this lock. `--lock <path>`
records it in a lock of its own, kept in the project's repo; for a clone of the
starter, `--from <starter id>` on the first push copies the starter's entries,
because a clone keeps the starter's component IDs, and the push updates those
components instead of creating them again.

The local server can stop answering while the app still runs; restarting Paper
brings it back. Paper's remote MCP server reads and writes the same files, so the
steps can be done by hand there: `node scripts/paper-component.mjs <name> --file
<file id> [--current <get_jsx_component output>]` prints the module for
`write_jsx_component`, and `--record <component id>` records it.

**Files that hold the components**, each listed in `components.lock.json` with
its own component IDs:

| File | What it is |
|---|---|
| [Diorama UI](https://app.paper.design/file/01KZ39A2BC286MT85M658NRR4R) | The library file: the components and their sheets |
| [[Starter] Diorama UI](https://app.paper.design/file/01MA35WY2HQEWQHATVJ1XJZMA3) | Generated by `node scripts/paper-starter.mjs`, which also writes its tokens and rebuilds its "Components" page: one instance of each component, grouped by item, with the commit it came from. Run it after a push; nobody draws in it. A new project clones it ([design-component › Paper components](../../registry/skills/design-component/reference/paper-components.md)) |
| Diorama App | The portal's design file, pushed 2026-12-18. Only the tokens it lacked were added, so its existing values stay the portal's. Components the portal installs link to its copy in `src/components/ui/`; the rest link to the library |
| [Diorama UI Patterns](https://app.paper.design/file/01MA3Z9CV6Q9Q4KGTD8WXC0S4Z/B-0) | The pattern sheets, below. Cloned from the library file, so its component IDs are the library's |

Until Paper has token modes, set `scheme` on each instance to draw dark.
The dark values are the `--ui-dark-*` tokens in the library file.

To put an instance where a drawing was, move the drawing into a hidden frame
instead of hiding the drawing itself: `display: none` on a node erases its own
flex styles, so it does not come back as it was.

## The Style Guide sheet

`Components - Design` (page `4-0`), artboard
[`Style Guide`](https://app.paper.design/file/01KZ39A2BC286MT85M658NRR4R/4-0/7VK-0)
· `exports/style-guide.pdf`.

It fixes the **semantic layer** — which role means what, in both schemes — and
nothing below it. Where a component sheet specifies geometry it wins, and where
a primitive's source specifies a size or a radius that wins over both
(`pnpm design:primitives`).

Rebuilt 2026-08-18 onto the 1280 handoff canvas the component sheets use, and
extended to the parts of the system that had grown past it:

| Section | Why it was added |
|---|---|
| Colour → **Both schemes** | The swatch grids are light-only. This is the colour token map — role, light, dark — and it is the section that gets implemented from. It is also the only place the **surface scale inversion** is drawn: in dark `bg-base` is the lightest *surface*, so a card put there straddles its own hover/pressed ramp. |
| Colour → **Roles a swatch grid cannot show** | The media family, both gradients, scrim and selection. None of them is a flat colour, so none had ever appeared. |
| **Borders & focus** | Four weights plus the two-stop focus ring, with the measured contrast that decides which edge takes which. Replaces the Colour section's old Borders block — borders were specified in two places. |
| **Elevation** | Eight shadow roles. Paper has no shadow token type, so the values are pasted and the **layer name carries the role**. |
| **Motion** | Durations, easing curves, intents and the interaction constants. The library had no drawn motion at all. |
| Spacing → **intents and layout constants** | `stack` / `inline` / `inset`, the width and hit-area constants, and the z-scale. |
| **Gaps** | Twelve rows, badged, mirroring the same vocabulary the component sheets use. |

### Token flow, and what Paper still cannot hold

Values flow **repo → Paper**. Syncing the sheet added **31 tokens** that
existed in `packages/tokens` and not in the file — the spacing intents,
`space-3xl`/`4xl`, the media family, selection, `border-width`, the hit areas,
`logo-height`, `section-gap` and the three width containers — and corrected
`--ui-radius-full` from Paper's `9999px` to the repo's `999px` (identical in
render; corrected so the two sides read the same).

Three things still cannot be tokens there, and each is annotated on the sheet
rather than approximated:

- **Motion and elevation.** Paper's token types are colour, spacing, radius,
  type and containers — there is no duration, easing or shadow type.
- **The fluid type scale.** Five display and title roles ship as `clamp()`; a
  flat file can only draw the ceiling, so every type specimen on the sheet is
  the wide end and nothing shows the narrow one.
- **`light-dark()` pairs**, as recorded throughout this file.

### What the sweep found in the sheet itself

The style guide was breaking the rule it exists to state, and none of it was
visible in a screenshot: 18 text nodes carried a raw `#1C1A1A` — which is *not*
`--ui-text-primary` (`#1D1B19`) — four section heads carried raw
`24px` / `-0.02em` / `135%` instead of the type roles, two labels sat at 10px
under the 12px floor `--ui-text-caption` already is, two buttons wore a
0.24-alpha shadow where `--ui-shadow-sm` is 0.16 on a 0.25px sub-pixel border,
and eleven radii were 2px off a scale that starts at 4. All corrected. A value
on a sheet that is not a token is a design bug by the time it reaches
`add-component`, so the sweep in the `design-component` skill is not optional.


## Geometry contracts — moved out of this folder

`specs/` used to be the one part of this folder that was not evidence: what a
sheet **lays out**, node by node. Since ADR 0032 those files are the items'
geometry contracts and live beside the components, as
`registry/<kind>/<item>/<item>.geometry.json`. The contract is the source; a
sheet can be checked against it but no longer defines it. Each file's
`provenance` still names the artboard its numbers were first measured from, and
each case's `nodes` the Paper ids. Two gates read them — `pnpm
check:design-spec` (the contract obeys its laws) and
`registry/visual/geometry.browser.test.tsx` (the render obeys them and
reproduces the contract's insets). ADR 0019 has the laws.

When a contract is measured from a drawing, two traps still apply, both paid
for once: gaps must come from world coordinates rather than the styles panel
(a transcribed gap checks the author's arithmetic against itself), and the
border must be the **used** width — Paper's canvas snaps `1.5px` to 1px at
DPR 1 exactly as Chromium does, and reading the declared value makes a correct
sheet look 1px out.

## Pattern sheets

Page-level contracts live in their own file, [Diorama UI Patterns](https://app.paper.design/file/01MA3Z9CV6Q9Q4KGTD8WXC0S4Z/B-0),
one artboard per pattern. They moved out of the library file on 2026-12-18 with
their node IDs, so an old link opens the same sheet once its file ID is changed.
Pattern guidance itself lives in `bydiorama/ui-patterns`.
They do not redraw components — the component sheets win on anything they
specify — they fix what falls *between* components: which region sits where,
which control size belongs to which placement, and which states the page frame
must keep.

| Sheet | Where |
|---|---|
| Index page — the contract | [Patterns page](https://app.paper.design/file/01MA3Z9CV6Q9Q4KGTD8WXC0S4Z/B-0), artboard `Patterns --- Index Page` |
| App header — the contract | same page, artboard `Patterns --- App Header` |
| Index page — specimen | same page, artboard `Patterns --- Index Page Specimen` · `exports/pattern-index-page-specimen.pdf` |
| Index page — Gallery body (Brand Library) | removed from Paper · `exports/pattern-index-page-gallery-brand-library.pdf` |
| Index page in the sidebar shell (Brand Profile · Logos) | removed from Paper · `exports/pattern-index-page-brand-profile-logos.pdf` |
| Open decisions | in the archive file, artboard `Decisions --- Open items, drawn as proposed` · `exports/decisions-open-items.pdf` |

The specimen renders the index-page contract at shipping width (Contacts, 1152)
in both schemes, adds the two regions the contract names but nothing had drawn
— the toolbar under an active selection and an occupied feedback slot — and
carries the measured spec, token map and Gaps. Where it departs from the
contract sheet the difference is a **correction against `registry/ui`**, and
every one is listed in its Gaps section rather than left to be noticed.

**Open decisions** collected what was unsettled across the three sheets and drew
each answer rather than describing it. It is no longer maintained: an open
question belongs in the component's `needsDesign`, which `pnpm design:gaps`
prints.

## Component handoff sheets

Sheets drawn with `design-component` are 1280 wide, in both schemes, with a token
map and a Gaps section that mirrors the component's `needsDesign` / `knownGaps`.
The first three were drawn on `Components - Handoff` and later replaced by the
sheets linked here.

| Sheet | Where | Export |
|---|---|---|
| Radio — the draft, finalised | [artboard `2BVA-0`](https://app.paper.design/file/01KZ39A2BC286MT85M658NRR4R/4-0/2BVA-0) | `exports/component-radio.pdf` |
| Tooltip — drawn from scratch | [artboard `2C6X-0`](https://app.paper.design/file/01KZ39A2BC286MT85M658NRR4R/4-0/2C6X-0) | `exports/component-tooltip.pdf` |
| Empty State — validated against the shipped component | [artboard `2CIH-0`](https://app.paper.design/file/01KZ39A2BC286MT85M658NRR4R/4-0/2CIH-0) | `exports/component-empty-state.pdf` |

**Later sheets live on `Components - Design` (page `4-0`)** as well, beside the
component's own draft artboard: Sidebar, Header, Table, Toast and the Chat
family, in the same 1280 format.

| Sheet | Where | Export |
|---|---|---|
| Sheet — drawn from scratch, and **built from it the same day** | [artboard `2UF0-0`](https://app.paper.design/file/01KZ39A2BC286MT85M658NRR4R/4-0/2UF0-0) | `exports/component-sheet.pdf` |
| Fade — the edge-fade / overflow-gradient primitive, drawn before the code ("scrim" was rejected as a name: `--ui-scrim` is the modal veil). No geometry spec, deliberately — same decision as DotPattern: the geometry laws cannot express an edge-pinned band, so fade.browser.test.tsx pins the sheet's numbers (depth 16/32/64, full span, flush edge) instead | [artboard `2WCF-0`](https://app.paper.design/file/01KZ39A2BC286MT85M658NRR4R/4-0/2WCF-0) | `exports/component-fade.pdf` |

Sheet is the case for drawing before building rather than after. It shipped on
2026-08-05 with **no artboard of its own**: the geometry was taken from the
Sidebar sheet's mobile section, and what that left out is exactly what the
component turned out to lack — a header, a footer, a body that scrolls on its
own, and any width above the navigation rail's 272px. The sheet specifies all
of them, and
`sheetDoc.knownGaps` carries what building them corrected — chiefly that the
pinned hairlines are an inset box-shadow rather than the border the sheet
named, because `h-12` is border-box and a `border-b` pays its pixel back as
7.5 above and 8.5 below. That is the Tabs defect, and Header's own bar
carries it today with no geometry spec to catch it.

**Sheet and Drawer are told apart by geometry as well as by gesture**, and this
sheet is where that got written down. A Sheet is edge-**flush**: two rounded
corners, no border. A Drawer **floats** — inset 4px on its free sides, all four
corners at `--ui-radius-lg`, and a 1px border. That is what makes the Drawer
artboard's three panels one component at three sizes, the desktop one included,
and it is the test that settles a *static* drawing where no gesture is visible
to read. §7a's gesture test still holds; this one supplements it.

It was arrived at the hard way: this sheet first claimed "Drawer Desktop" was a
Sheet because it has no handle, which is reading identity from an **absent**
feature. Corrected on the sheet rather than deleted, with the measurements that
settle it.

**`Component --- Drawer` was updated on the back of it** ([artboard
`D9O-0`](https://app.paper.design/file/01KZ39A2BC286MT85M658NRR4R/4-0/D9O-0) ·
`exports/component-drawer.pdf`). It is a 480-wide designer draft rather than a
1280 handoff sheet, and it stays one — what it gained is the part of the format
that was doing the damage by being absent:

- **Its layers now carry the component's own names.** The band was called
  `Nav Group`, the body and the footer were both `Primary Level Item` — Sidebar's
  vocabulary on a Drawer, so the sheet could not hand off its own parts.
- **The desktop frame is named a device bezel.** It is filled
  `--ui-bg-emphasis-active` where both mobile frames are `--ui-scrim`, so it
  shows the panel in isolation and says nothing about edge anchoring. Reading it
  as a viewport is half of how the Sheet mistake happened.
- **The three glyphs were hand-drawn** — a 16 viewBox, paths in no icon set, on
  layers spelled `Checron Left`. They are the real exports now, and *which*
  chevron was measured rather than guessed: the drawn glyph is 5×9 in a 16 box
  (0.31 × 0.56), which is `ChevronLeftSmall` (0.29 × 0.565), not `ChevronLeft`
  (0.34 × 0.67). The code was corrected to match — the story had been built with
  `ArrowLeft`/`ArrowRight`.
- **A Parts section and a Gaps section**, which it had never had.

**All three are now implemented**, and each sheet carries what building it
corrected. That order — draw, build, then amend the sheet — is the only one in
which a sheet ends up true, and the amendments are the interesting part:

- **Tooltip's two proposed tokens are not tokens.** `--ui-delay-hover-intent`
  and its skip window ship as `HOVER_INTENT_DELAY_MS` and
  `HOVER_INTENT_SKIP_MS` in `registry/lib/motion`, because a delay is read by a
  JavaScript prop and a CSS custom property cannot be read by one. A
  `--ui-delay-*` would have been a token nothing could consume. `check:motion`
  now rejects a bare number handed to `delay`, `closeDelay` or `timeout`.
- **Tooltip's disabled-trigger state cannot happen.** A disabled form control
  receives no mouse events in Chromium and is out of the tab order, so both
  paths to the tooltip are closed. The row is corrected and the recipe — a
  focusable wrapper the caller owns — is in the doc and a story.
- **Base UI supplies no ARIA for a tooltip**, measured at 1.7.0: no
  `role="tooltip"`, no `aria-describedby`. The component sets both itself.
- **The emphasis chip's case is an argument about light.** It is 1.62:1
  against the page in dark and about 1.2:1 against the Menu panel it exists to
  be told apart from. Recorded as a Conflict rather than quietly restyled.
- **Radio's 2px label-to-description gap** is off the 4px scale; corrected to
  `--ui-space-xs`.

## Drawing into the file

Sheets are built with the **`design-component`** skill, which carries the
handoff format (the 20% title lane, the annotation rows, the Gaps badges).
Icons come from the installed set via **`griddy-icons-in-paper`** (public in
`bydiorama/skills`; `bydiorama:griddy-icons-in-paper` in Diorama's plugin) — extracted,
never hand-drawn, and every glyph layer named for its export so the sheet
records which icon it means.

## Known deltas between the sheet and the code (accepted)

- `caption` renders 11px in the specimen; the contract says 12px (floor).
- Modal panel ("Section options") uses a 12px radius — off the approved
  4/8/16/24/32 scale; queued for designer fine-tune.
- The shadow geometry of `--ui-shadow-xl` was adopted from the Share-Link modal,
  a draft in the portal's old fonts and colours that is now in the archive file.
- Dark-scheme borders in the portal are raw rgba literals — expected; a flat
  Paper file cannot hold `light-dark()` pairs. The resolver owns dark values.

## Still undesigned (blocks Phase 2 states work, not tokens)

Focus/hover/active/disabled/busy/error states; open floating elements
(Select-open, Menu, Popover, Toast); Textarea, Tabs, Tag,
Divider, Skeleton, Avatar, Progress, Table, Calendar, Drawer,
Banner; motion sign-off; dark-scheme modal/scrim; elevation steps above the
micro shadow (lg/xl are engineering defaults).

Closed since: behaviour layer and state designs are in progress; the mono-face
question is settled — there is no mono face (ADR 0011); **Radio, Tooltip and
EmptyState are drawn** — see § Component handoff sheets. Other items above are
stale too (Tabs, Table and Avatar all have artboards; Skeleton shipped with
`design: null` and genuinely has none). The list is not maintained
per-component — read it as the 2026-08-03 snapshot it is, and trust each
component's own `design` field.

## Fields use `--ui-bg-field`, not `--ui-bg-base`

The surface scale **inverts between schemes**: in light `bg-base` is the
lightest value, in dark it is the *lightest surface* while `surface` and
`sunken` sit below it. A field must be recessed from whatever contains it —
lighter in light, darker in dark — which no single existing role expresses.
`--ui-bg-field` does, and every field fill in this file now points at it.

The dark column of the Color Scheme sheet carries the **literal** dark value
(`#1D1B19`) rather than the token, for the same reason the dark borders do: a
flat Paper file cannot hold a `light-dark()` pair, so the resolver owns dark
and this sheet only mocks it.
