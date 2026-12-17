# Step detail

Detail for the steps in `SKILL.md`, under the same numbers. Read the
section for a step when `SKILL.md` sends you here.

## 1 · Spec from Paper

- **An icon's LAYER NAME is its import name.** A sheet drawn with the
  `griddy-icons-in-paper` skill (in `bydiorama/skills`) names every glyph layer after its export, so
  `Search` in `get_tree_summary` is `import { Search } from "griddy-icons"` and
  there is nothing to decide. A layer still called `SVG` means the icon was
  never identified — ask rather than guessing from the path data, and get the
  sheet fixed, because the next reader will guess differently.

## 2 · Tokens and tooling before component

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
- A role pinned in `ZERO_AUTHORED.light` but not `.dark` **falls back to
  derivation in dark**. Measure both schemes before you trust either.
- **A new utility *family* must be registered in two places**, or it is
  silently unenforced: `cn.ts`'s merge config (or tailwind-merge deletes
  classes at runtime) and `check-utilities.mjs`'s namespaces (or the gate never
  checks it). Input's `border-*` colours were the first of their kind and were
  missing from both.

## 3 · Component

- **Effect support is not a prop.** To let an effect apply to a new
  component, add the component to the effect's `on` list in
  `registry/lib/fx/fx.ts`, reach its part from the root's `data-slot` in the
  effect's stylesheet (or a shader recipe in `lib/shader`), then run
  `pnpm check:fx`; `fx.browser.test.tsx` fails until the effect visibly
  changes the part and steps aside exactly.

## 3b · The Paper source

A visual change to a component with a `<item>.paper.tsx` changes both files in
one commit (ADR 0034); the type-check or `paper.browser.test.tsx` fails
otherwise. A new component gets one when a static drawing can show it. Charts,
diagrams, motion and layout primitives have none.

- Same prop names, values and defaults. Only `state` and `scheme` are extra.
  Any other difference is declared in `registry/test/paper.types.test.tsx`.
- Add its cases to `registry/test/paper.browser.test.tsx`, or
  `paper-parts.browser.test.tsx` for a part that renders others: every variant,
  size, state and scheme, against the real component.
- Paper's own rules (inline styles, a default on every value prop, whole token
  names, no token as a line width, a `layer-name` on every element) are
  `pnpm check:paper`.
- Settle an open question about a prop before the first push. Renaming a
  published prop breaks every instance of it.
- Pushing needs Paper's MCP server: `design/paper/README.md` § Components.
  Without it, finish the source and say in the PR that it is not pushed. For a
  component already in Paper, `check:paper` fails until someone pushes it.

## 7 · Register and record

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

## 8 · Gates — and prove the new ones bite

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
