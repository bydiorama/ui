---
name: design-component
description: Design a component and its states in Paper before implementation. Use when turning references into a token-based spec, extending a component sheet, drawing motion frames or preparing a handoff.
---

# Design a component

This is the step **before** `add-component`. Its output is a Paper artboard
that an implementer can build from without guessing, plus the design gaps it
surfaced. `CONVENTIONS.md` and `AGENTS.md` win over anything here.

One rule governs the rest.

**A sheet is a contract, not a picture.** Every value on it will be
transcribed by someone who cannot see your intent — so a value that is not a
token, or a state that is not drawn, becomes an invention at implementation
time. `add-component`'s § 1 tells implementers that raw hex on a sheet is a
*design bug*. This skill is how you avoid shipping them.

Corollary: **the sheet is where a missing token gets discovered.** Designing
Table found two — a selected-plus-hover fill that no role expressed, and
`--ui-bg-hover` and `--ui-bg-selected` resolving to the same value in light,
which makes a hovered row and a selected row indistinguishable. Neither is
visible from code. Both are obvious the moment the states are drawn side by
side, which is the whole reason this step exists.

## Order of operations

### 1 · Load the Paper guide, then read what is already there

- `get_guide({ topic: "paper-mcp-instructions" })` once per session, before
  any other Paper call. `get_basic_info` for artboards and dimensions.
- **A reference artboard the user points at is a moodboard, not your canvas.**
  Screenshot it, take the ideas, and `create_artboard` for the spec. Never
  edit the references — the user is still reading them.
- Match the file's existing handoff convention: read
  **`reference/handoff-sheet.md`** before you draw the sheet. It has the
  measured values. A sheet that looks unlike its neighbours reads as a draft.
- **Never hand-draw an icon.** Extract the real glyph from the installed icon
  set and name its layer after the export — the **`griddy-icons-in-paper`**
  skill is the method (public in `bydiorama/skills`; Diorama installs it as
  `bydiorama:griddy-icons-in-paper`). A drawn approximation looks close enough to approve and
  is not what ships, and an icon layer called `SVG` has lost the one thing the
  sheet knew: which glyph it is.

### 1b · Read the primitive before you draw a control that already exists

**`pnpm design:primitives [name…]`** prints the size, radius, variant and
prop-default maps straight out of `registry/ui/*.tsx`. Run it before drawing
any Button, Input, Textarea, Tabs, Badge, Select or Accordion, and draw the
numbers it gives you.

Tokens are not enough, and one sheet proved it: Buttons drawn as pills, fields
with a 1px `border-control` edge, segmented rows at 32px — every value a legal
token, not one of them what ships. `shape` defaults to **`soft`**; a Button's
edge is an inset **`ring-hairline`** (the 1.5px `--ui-stroke-hairline`), not a border; `secondary` carries **no
fill**; a field's resting edge is a **1.5px `border-subtle`** hairline because
the focus ring — not the border — carries SC 1.4.11.

**Never transcribe those numbers into this file.** A table here is a second
copy of `button.tsx` that goes stale the first time someone edits the real
one, and a sheet built from the stale copy still looks approvable. The script
reads source at run time and so has nothing of its own to drift.

**An off-scale value inside a component is the component's, not yours.** Tabs
insets its track `p-[2px]` and says in a comment why the scale cannot express
it. "Correcting" that on a sheet is drift wearing compliance; match it and
leave the gap recorded where it already is.

### 1c · Drawing a SCREEN? The chrome has sheets too — read them

Before drawing an app frame, read **`reference/screen-chrome.md`**: Header,
Sidebar, Nav Rail and `Patterns --- Navigation` have sheets, and
`design:primitives` does not cover them.

### 1d · Drawing MOTION? It is a different sheet

A component whose job is movement — something arriving, a number changing, a
label swapping — has no sizes and often no colour, so the sections below do
not fit it. Read **`reference/motion-sheets.md`** first: filmstrips per phase,
a motion-levels table, and every frame value computed with
`scripts/motion-frames.mjs` from the real curve and duration, never drawn by
eye. It also lists the decisions such a sheet surfaces, which belong to the
user, and the Paper traps this work hit.

### 2 · Get the token values from the REPO, not from Paper

**Paper's token list is light-only.** A flat file cannot hold a
`light-dark()` pair (`design/paper/README.md`), so the dark column of any
sheet is a mock and the resolver owns the real values. Dump both schemes
before drawing anything:

```ts
// run from the repo root: node --experimental-strip-types <file>.mts
import { resolveThemePair } from "./packages/tokens/src/resolve.ts";
import { THEME_ZERO, resolveZeroPairOptions } from "./packages/tokens/src/themes/zero.ts";
const pair = resolveThemePair(THEME_ZERO, resolveZeroPairOptions);
console.log(pair.light["--ui-bg-hover"], pair.dark["--ui-bg-hover"]);
```

Skip the mood-and-palette brief the Paper guide asks for — the design system
already is the brief. Say so in one line and start.

### 3 · Draw light first, in tokens, section by section

Use `var(--ui-*)` for every colour in the light half. It documents the role at
the same time as drawing it, and `get_computed_styles` will hand the
implementer the token name rather than a hex.

Sections that earn their place, in this order:

| Section | Why it is not optional |
|---|---|
| Anatomy | The lane system — fixed slots and which column flexes |
| Sizes | `sm`/`md`/`lg`: row height, inline padding, body size, radius |
| States | Every state the component can enter, one per row, labelled |
| Data states | Loading and empty — the frame must not collapse |
| Dark | The states matrix **and** the sizes, again |
| Token map | part → role token → light value → dark value |

The token map is the section that actually gets implemented from. Build it.

### 4 · Write small, clone rather than rewrite

One `write_html` call per visual group. For anything repeated — rows, header
variants, spec lines — write **one**, then `duplicate_nodes` and restyle from
the returned `descendantIdMap`, batching into a single `update_styles`. Seven
row states cost one row of HTML and two batched calls this way.

Repeated rows need **fixed-width slots with `flexShrink: 0`**, never gap
alone (the Paper guide's vertical-lane rule). It is what lets three sizes of
the same table stay comparable.

### 5 · Dark is a second drawing, not a filter

**CSS custom properties do not cascade in Paper.** Re-declaring `--ui-bg-base`
on a frame changes nothing for its children — Paper resolves tokens at the
document level. A cloned light section dropped into a "dark portal" frame
renders exactly as light, and looks like it worked until you screenshot it.

So: clone the light section, then apply the resolved dark hex node by node in
one batched `update_styles`, grouped by role (all primary inks, all muted
inks, all hairlines, …). Grouping by role is what keeps it reviewable.

### 6 · Check the interaction ramp, not the individual states

The surface scale **inverts between schemes** (`add-component` § 2), and the
consequence for a *ramp* is sharper than for a single role: put the container
on the wrong ground and hover steps darker while pressed steps lighter, so the
two states straddle their own background. Both values were correct in
isolation.

Draw the dark container on `--ui-bg-surface` (`#1E1B18`) over a
`--ui-bg-base` page (`#171411`), and read the ramp as a sequence — resting →
hover → pressed must move one direction, in both schemes. Since the
2026-11-03 warm-ink ramp every dark step goes UP from the page; the old
mid-grey page sat above its own cards, which is where the straddling came
from. Dump the values from the resolver (§ 2) — never copy them from an older
sheet, whose dark half may still show the mid-grey ramp.

### 7 · Review, export, hand off

- `get_screenshot` after every section, against the guide's checkpoints. Use
  `scale: 2` for anything under ~4px: a 2px selection edge read as absent at
  1x and was there.
- **List the new tokens explicitly in your reply.** A token invented on a
  sheet and mentioned nowhere is a defect the implementer inherits.
- Export the artboard into `design/` and record the Paper URL — the ledger
  entry for the implementation uses it as provenance. Anything you could not
  resolve goes to the user *and* into the doc's `needsDesign`, which
  `pnpm design:gaps` collects.
- An asset URL that will not download: read **`reference/paper-traps.md`**
  § *Assets that will not download* before you redraw anything.
- `finish_working_on_nodes` when done. Never leave node IDs in user-facing text.

**Sweep the board before you call it done — a screenshot cannot see any of
this.** Each `find_nodes` query below must come back empty; each one is a
defect that shipped on a sheet that looked finished.

```js
find_nodes({ nodeId, filters: [{ styleName: "font-family", styleValue: "system-ui, sans-serif" }] })
find_nodes({ nodeId, filters: [{ styleName: "font-family", styleValue: "*Mono*" }] })
find_nodes({ nodeId, filters: [{ styleName: "font-size",   styleValue: "11px" }] })   // and 10px
find_nodes({ nodeId, filters: [{ styleName: "border-radius", styleValue: "6px" }] })  // and 2px, 3px
find_nodes({ nodeId, filters: [{ styleName: "*border*style*", styleValue: "dashed" }] }) // and dotted
```

**No dashed or dotted lines, ever** — a codified decision, not a taste call.
That covers borders, rules, legend swatches and SVG strokes (no
`stroke-dasharray`). A line that must read as secondary is a lighter role
(`--ui-border-default` beside a `--ui-text-primary` one), never a dash. The
search above does not see an SVG's `stroke-dasharray`, so check every SVG you
wrote by eye at `scale: 2`.

Then `find_nodes` for `box-shadow: *` and check every hit against a resolved
`--ui-shadow-*` value. Report the counts — "verified 0" is evidence; "looks
right" is not.

### 8 · Extract the geometry into a spec (ADR 0019)

Read **`reference/geometry-spec.md`** before writing
`registry/<kind>/<item>/<item>.geometry.json`: the calls, and the traps that
make Paper's coordinates lie.

## Placeholder data

Read **`reference/placeholder-data.md`** before you type a name, a status or
an email on a sheet.

## Traps already paid for

| Trap | Rule |
| --- | --- |
| `fontFamily` set once on the artboard | **Font does not cascade from the artboard.** Every text node needs its own `font-family: var(--ui-font-body)`, or all of them render `system-ui` — the whole board in the wrong face, and nothing looks broken. Sweep it: `find_nodes` for `font-family: "system-ui, sans-serif"` must return **0** |
| Reaching for mono for numbers or token names | There is no mono face (ADR 0011). Numeric alignment is `font-variant-numeric: tabular-nums`; token strings get a `bg-sunken` / `radius-sm` inset in the body face |
| A label at 11px because it "reads as a caption" | 12px is the floor and `--ui-text-caption` **is** 12px. ADR 0009 §2 records the 11px specimen as an annotation error — do not re-derive it |

Every other trap this work has hit is in **`reference/paper-traps.md`**.
Read it when Paper does something unexpected: a blank screenshot, a
gradient that does not appear, a clone that collapses.

## Definition of done

Every state the component can enter, drawn · all three sizes · **both
schemes, with the interaction ramp checked as a sequence** · every colour a
role token or a named new one · **every icon extracted from the set and its
layer named for the export** · a token map section · **a Gaps section
mirroring the doc, one badge per row** · new tokens and unresolved gaps
reported to the user · exported to `design/` with the Paper URL ·
`finish_working_on_nodes` called.

A sheet missing any of these is a mood board, whatever it looks like.
