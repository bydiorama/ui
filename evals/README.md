# Evals

Step 0 of [`docs/agent-context-plan.md`](../docs/agent-context-plan.md): a
small, hand-scored smoke test of how well a model uses this design system.
It decides whether each later step is kept. Three runs per cell show only
large changes; read results as a smoke test, not a benchmark.

## Setting: design in Paper

- LM Studio, minimal harness, **no system prompt**.
- MCP servers: the Paper connector, plus whatever the step under test adds.
- One Paper file per run, duplicated from the reference file, whose tokens
  are the only design-system context unless the step under test adds more.
- Models: Inkling 2 Mini and Bonsai 27B.
- Step 0.5 uses the public baseline file, with 44 structural tokens beside
  the colours. [`paper-reference.md`](paper-reference.md) links both arms,
  lists what the baseline holds and what it costs: about 690 tokens on the
  plan's calibration, under the 1,000-token cap. Record an LM Studio prompt
  count of both files with the first Step 0.5 run.

## Tasks

| Task | Prompt |
| --- | --- |
| To-do screen | [`tasks/todo-paper/prompt.md`](tasks/todo-paper/prompt.md) |
| Settings form | [`tasks/settings-paper/prompt.md`](tasks/settings-paper/prompt.md) |
| Table with an empty state | [`tasks/table-paper/prompt.md`](tasks/table-paper/prompt.md) |

Paste each prompt verbatim. Do not add hints between runs.

## Score: deviation count

By hand, from the artboard. Read values with Paper's computed styles, not
from a screenshot. One point per instance:

| Code | Deviation |
| --- | --- |
| `colour` | A colour not taken from a token |
| `role` | A token used for the wrong job, such as a status colour as the accent |
| `size` | A control height, radius, checkbox or icon size off the system's values |
| `state` | A state drawn ambiguously, such as unchecked items that show a check |
| `frame` | Content clipped, or the frame left half empty |

Lower is better. A step is kept when the **median** deviation count falls
against the run it is compared with, in the same setup.

## Record per run

One row in `results/<date>-<step>.md`:

| Field | Example |
| --- | --- |
| Task, model, run | todo-paper, inkling-2-mini, 1 |
| Step under test | baseline |
| First-prompt tokens (LM Studio) | 17,240 |
| Design-system tool calls | 0 |
| Deviations by code | colour 0, role 1, size 4, state 0, frame 0 |
| Total | 5 |
| Artboard link | the Paper URL |

[`results/TEMPLATE.md`](results/TEMPLATE.md) has the empty table.

## Setting: code in an app or in this repo

The second pack, for a coding agent that reads and writes files. It is the
"code in an app" setting of the plan, and it matters most for the steps that
change what a coding agent reads first (cards, skills, check messages, the
MCP server).

- Any harness that can read files and write TSX. Record which one, and the
  model, with each run.
- One empty directory per run, outside `registry/`. The agent writes its
  files there and nowhere else.
- The agent gets the prompt verbatim and whatever the step under test adds.
  A baseline run gets nothing but the repo's `AGENTS.md` and `CLAUDE.md` if
  the harness loads them on its own.
- Imports use the `@/` alias, as a consumer's app does. Nothing here installs
  the library into an app, so imports are scored, not resolved.

### Tasks

| Task | Prompt |
| --- | --- |
| Settings form | [`tasks/settings-code/prompt.md`](tasks/settings-code/prompt.md) |
| Table with an empty state | [`tasks/table-code/prompt.md`](tasks/table-code/prompt.md) |
| Invite form with a pending send | [`tasks/busy-button-code/prompt.md`](tasks/busy-button-code/prompt.md) |

The first two are the Paper tasks in TSX. The third depends on one prop
note: `isBusy` on `Button` already refuses activation, so a correct file
passes it and adds no guard of its own (`button.doc.ts`, prop `isBusy`).

### Score: `eval:score`

```sh
pnpm eval:score <output-dir>               # Markdown table
pnpm eval:score <output-dir> --json        # the same, with every finding
pnpm eval:score <output-dir> --type-check  # adds a types column
```

One point per distinct finding per file, in every column, and the total is the
sum. The same class, prop value, colour or import repeated in one file scores
once, as the repo's gates read classes. A longer table does not score worse
than a short one; a different mistake does. Lower is better.

| Column | Deviation |
| --- | --- |
| `imports` | An `@/ui/*`, `@/lib/*`, `@/hooks/*` or `@/components/blocks/*` import that is not a file target of an item in `ui.manifest.json`; or a design-system import not written as `@/ui/<item>`: the shadcn alias `@/components/ui/*` or the package form `@bydiorama/*`. Those are still prop-checked as `@/ui/*`, so a typo behind the wrong alias is not hidden |
| `props` | A string literal passed to a registry component's prop whose documented type is a string-literal union that does not contain it |
| `utilities` | A Tailwind utility that resolves to no theme variable, or a width utility that resolves to a spacing step |
| `strokes` | A literal border, ring, outline or divide width, other than zero |
| `hex` | A raw `#rgb` or `#rrggbb` colour in a string |

What it does not see: a prop value that is not a plain string literal, a
component imported by default or as a namespace (`import * as`), a
dotted part such as `Select.Item`, an invented prop name, arbitrary values
such as `p-[13px]`, and a class that sits in a string that is not a class
list. It reads every string in the file, as the repo's own utility gate does,
so a lowercase hyphenated word in a string can score a false `utilities` hit.
The `table-code` task provokes it: a stage value such as `"to-do"` reads as
`to-` plus `do` and asks for `--color-do`. Check every `utilities` finding on
that task by hand. Comments are skipped.
Read the findings list before trusting a count.

`--type-check` runs the TypeScript compiler over the directory and counts the
errors in those files. Paths come from `ui.manifest.json`, every file target
mapped the way a consumer's install lays it out, then the repo's
`tsconfig.json` for the rest, because `tsconfig.json` names only some of the
items. An invented item is still "Cannot find module". Bare specifiers such as
`react` resolve against the repo's `node_modules`, so a directory outside the
repo works. The count is shown in its own column and is not added to the
total: a type error is not a design-system deviation. A bad import is counted
under `imports` and, if the module cannot be found, again as a type error.

### Score by hand

The script cannot judge whether a note was followed. For `busy-button-code`,
add one point to the file's total for each of:

| Code | Deviation |
| --- | --- |
| `note` | The pending button is also `isDisabled`, or the file adds its own guard (`if (sending) return`, a ref, a disabled field) on top of `isBusy` |
| `note` | The pending state is something other than `isBusy`, such as a `loading` prop or swapped label text with no `isBusy` |
| `note` | The form can submit twice by Enter in the field |

The same median rule applies as for Paper: a step is kept when the median
total falls against the baseline in the same setup.

### Scorer drift

`scripts/eval-score.mjs` reads classes with `scripts/lib/classes.mjs`, but the
utility table and the stroke pattern are copies of the ones inside
`check-utilities.mjs` and `check-strokes.mjs`, which run on import and export
nothing. Check them against each other after either gate changes:

```sh
pnpm eval:score registry/ui --json
```

Ignore stories, tests, `.doc.ts` files and `cn.ts` (the gate skips the last
as configuration). Every other file must show zero `utilities` and zero
`strokes`. The hex hits in `color-picker.tsx` are real colour data, not
deviations. (`registry/lib/shader/shader.ts` holds colour data too, but it is
outside this command and appears only if you widen it to `registry/lib`.)

### Smoke fixture

[`fixtures/score-smoke/`](fixtures/score-smoke) holds one clean file and one
with every deviation planted, plus repeats and a comment that must add
nothing, so the unit is pinned. The scorer must report 0 for `good.tsx` and
`imports 4, props 3, utilities 4, strokes 2, hex 2, total 15` for `bad.tsx`.
With `--type-check`, `bad.tsx` has 7 type errors and `good.tsx` none. Run it
after changing the scorer.

```sh
pnpm eval:score evals/fixtures/score-smoke
```
