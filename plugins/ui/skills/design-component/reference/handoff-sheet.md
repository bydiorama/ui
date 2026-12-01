# The handoff sheet format

Measured off the Button sheet with `get_computed_styles`, not eyeballed —
which is how a new sheet ends up looking like its neighbours rather than
nearly like them. `Handoff - Components` is the page; `Component --- <Name>`
is the artboard name.

## Artboard and guides

| Setting | Value |
|---|---|
| Width | **1280px** |
| Height | `fit-content` — never a guessed number; content decides |
| Grid guide | **4px** — the spacing scale's own base, so a nudge lands on a step |
| Column guide | **centre, 12 columns, 96px wide, 4px gutter** |

The columns close at 12 × 96 + 11 × 4 = **1196**, centred in 1280, which leaves
a 42px margin each side. Guides are an editor setting — the MCP surface does
not expose them, so set them on the artboard by hand once and every later sheet
inherits the same rhythm by being duplicated from it.

**The sheets built before this was settled are 1120 wide.** They are internally
consistent and were measured that way; leave them unless you are reflowing one
for another reason, and use 1280 for anything new.

## Structure

| Part | Value |
|---|---|
| Artboard | `padding: 64px`, `bg-base`, column, `align-items: center` |
| Container | column, `align-self: stretch`, `gap: 64px` |
| Sheet heading | row, `gap: space-lg`. Title `text-title-lg` / 500 / tracking-tight, **`width: 20%`**; intro paragraphs `text-body-sm` / 400 in `text-muted` |
| Section | column, `gap: space-2xl`. Head row is the same 20% title lane at `text-title-md`, description `text-body-sm` muted |
| Annotation row | `border-top: 1px` `border-subtle`, `padding-block: space-sm`. Name lane **120–150px fixed**, `text-label-sm` / 600 primary; note `text-label-sm` / 400 muted |
| Token map row | a 16px swatch, then a **200px** name lane at `text-label-sm` on a `bg-sunken` / `radius-sm` inset, then the role in muted `label-sm` |
| Specimen | on `bg-surface` inside a `radius-md` frame with a `border-subtle` hairline — a bar or a rail painted `bg-surface` is otherwise invisible on `bg-base` |
| Icons | real glyphs from the icon set, each layer named for its export (`Search`). See **`griddy-icons-in-paper`** |

The **20% title lane is the thing that makes the page feel like one document.**
Every head — sheet, section, and the parts table's first column — lands on it.

Sections that earn their place on a handoff sheet, in this order: Anatomy ·
the component's own axis (sizes, levels, states) · behaviour that spans
components · Token map · **Gaps**.

## The Gaps section is not optional

It mirrors the doc's `needsDesign` and `knownGaps`, so the disagreement
between the drawing and the code is visible to whoever picks the work up
rather than living in a comment nobody opens. One badge per row, from a fixed
vocabulary:

| Badge | Fill | Means |
|---|---|---|
| **Not built** / **Missing** | `intent-warning-bg` | Drawn here, absent in code |
| **Conflict** | `intent-warning-bg` | The sheet and the code disagree; someone must choose |
| **Built** / **Closed** / **Decided** | `intent-success-bg` | Was open, now resolved — say which way |
| **Measured** | `intent-warning-bg` | A number was taken and it is not comfortable — the row carries the ratio and names the fix, but the choice is the reader's. Distinct from **Derived**: derived is a hypothesis nobody checked, measured is a fact nobody has acted on |
| **Derived** / **Corrected** / **Absent** | `bg-elevated` | The library's own reading, a design defect fixed, or simply not drawn |

**Update the badge when the gap closes; do not delete the row.** A resolved
decision with its reasoning attached is what stops the next person
re-deriving it — that is the whole value of the section.
