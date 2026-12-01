# Agent context plan

Date: 2026-12-01. Status: in progress on branch `agent-context/implementation`.
Evidence and measurements are in
[`agent-context-research.md`](agent-context-research.md).

## Progress

Sizes are bytes (`wc -c`, `Buffer.byteLength`) or characters, measured on
2026-12-01 after `pnpm site:build`. Token figures are characters divided by
four unless marked otherwise.

| Step | State | Measured |
| --- | --- | --- |
| 0 Baseline | Running: run 1 of the to-do task for both models, in [`results/2026-12-01-step-0.md`](https://github.com/bydiorama/ui-evals/blob/main/results/2026-12-01-step-0.md) of the private [`bydiorama/ui-evals`](https://github.com/bydiorama/ui-evals) repository, with one exploratory run with the MCP server and three frontier references. Scored per instance, with a `font` code; a raw colour equal to a token's value still counts. Paper tasks and scoring rules in its [README](https://github.com/bydiorama/ui-evals#readme); the to-do prompt is the trial's, verbatim, plus a `Paper: [Link]` line. Code pack built: `pnpm score <dir>` there counts imports, props, utilities, strokes and raw hex per file (`--type-check` adds a types column), with three code tasks and a smoke fixture. Paper scores, run 1 of the to-do task: Inkling 2 Mini 40, Bonsai 27B 54; size is the largest code in every run, and no run used Aspekta. Inkling with the server: 8 | Smoke fixture: `good.tsx` 0, `bad.tsx` 15 (imports 4, props 3, utilities 4, strokes 2, hex 2). Scorer over `registry/ui`: 0 utilities, strokes and imports on shipped files |
| 0.5 Tokens in the Paper file | Files made, not run. Split in two public files: a baseline (27 colour + 44 structural) and the library file, which now holds every theme token Paper can type (90 added; the 174 already there all matched). The Step 0 arm is `[Template] Diorama UI Eval`: the trial's 27 colour tokens on one empty page, so the arms differ only in tokens. The trial file is site work, not an eval arm, and its to-do artboards are not run 1. See [`paper-reference.md`](https://github.com/bydiorama/ui-evals/blob/main/paper-reference.md) and [`design/paper/README.md`](../design/paper/README.md#two-public-token-files). The colour pairings are deferred until the baseline shows misuse | The first 100-token version added 8,128 characters (about 1,260 tokens in total on this plan's calibration). The 44-token baseline adds 3,503: about 690 in total. The cap was raised to 1,000 to keep it whole; an LM Studio count confirms the figure |
| 1 Cards | Built: `/components/<name>.card.md`, linked from `llms.txt` and `/docs/agents/`, 3 KB cap in `check-site-output`. Examples lose the site's `specimen-*` and `example-*` classes | 69 cards, median 1,727 B, max 2,940 B (drawer); twins median 8,937 B |
| 2 Shorter skills | Enforcement only. `check:skills` fails a `SKILL.md` over 12 KB (12,288 B) unless declared, with a reason and a ceiling at its exact size; `create-skill` and ADR 0013 say so. **No skill split**: the gate is a skill-loading harness comparison, not run | Exceptions: design-component 28,669 B, add-component 15,700, build-demo-page 13,887, polish-interface 13,628, build-motion-component 12,535 |
| 3 Check messages | Built. Each message in `check-strokes`, `check-utilities`, `check-icons` and `check-motion` names the fix first, or says none exists. `check-utilities` no longer reads `ring-offset-*` as a colour role | All four checks pass; violations seeded in a scratch copy print the intended messages |
| 4 Pattern records | Built, not evaluated. `/patterns/<name>.md` for the 3 blocks and 1 screen, generated from stories by `scripts/lib/patterns.mjs` (20 tests in `pnpm test`), listed in `llms.txt` and served by the MCP server as `patterns/<name>`. The screen has no rendered reference yet | chart-card 1,458 B, knowledge-graph-explorer 2,031, stat-tiles 2,146, market-intelligence 3,569; generator cap 4 KB |
| 5 Relations | Built, not evaluated. `pnpm graph` writes `apps/site/src/data/graph.generated.json`; `check:graph` is in `verify`. Ten typed docs carry `alternatives`, rendered as each card's Related line. Token-consumer edges are not in the graph | 332 depends-on, 10 renamed-to, 14 alternative-to edges; the Related line adds 93–202 B per card |
| 6 Micro-MCP | Built, not released: `bydiorama-ui mcp`, [ADR 0031](../ledger/decisions/0031-agent-context-over-mcp.md) (proposed). Serves pattern records. The index now opens with the foundations (typeface, control, field, radius, stroke, space and type-size scales), generated from theme zero, after the one server run drew in Inter. Kept only if Step 0 says so | Tool definitions 664 characters, about 170 tokens, unchanged; design view median 1,948 B, max 3,010 B; index 6,739 characters, about 1.7k tokens, of which the foundations are 574 and the pattern list 508 |
| 7 Experiment | Not started. Waits for the code pack to show invented components or props | — |

No step is yet "kept": every "Kept if" rule below needs eval runs, and none
has been made.

Two departures from the text below. Cards list only the props the
composition tree does not already name, because the tree repeats most of
them. When a card would pass 3 KB, it drops its example, which the twin now
carries.

Make the design system cheap for an agent to load and usable by models from
local to frontier, without lowering the quality of what they build. This
proposal does not change the library build order in PLAN.md. Step 0 is the
"vibe tests" item already open in PLAN.md Phase 5.

## The constraint that shapes the order

The one field result we have came from LM Studio with the Paper connector
and no context from this repo. Its 17k-token first prompt was almost all
connector: tool definitions and Paper's own guide. The design system's share
was 27 colour tokens.

Two consequences:

- **This repo cannot shrink that 17k.** It can only avoid adding to it.
  Everything below is sized as an addition to a prompt that is already large
  for a local model.
- **The gap is knowledge, not cost.** Both models drew a usable screen from
  colours alone and invented every component. The first job is to supply
  what was missing, in the fewest tokens.

Nothing in the repo measures whether an addition helps, so measurement comes
first and every later step is kept only if results improve.

Token figures are estimates at four characters per token.

There are two settings, and steps say which they serve:

- **Design in Paper**, small or local model, MCP only, no shell or files.
  This is the tested setting.
- **Code in an app or in this repo**, with a harness that reads files and
  loads skills. Untested with small models.

## Targets

| Measure | Today | Target | How it is read |
| --- | --- | --- | --- |
| Tokens this system adds to a Paper first prompt | about 250 (colour tokens) | at most 1,000 fixed, including MCP tool definitions (raised from 600 on 2026-12-01: the baseline file is about 690, the definitions about 170) | LM Studio prompt count, with and without |
| Tokens returned per component looked up | none available | under 500 | tool result size |
| Component reference a coding agent reads first | median 8.5 KB twin | median under 2 KB card, hard cap 3 KB | build check |
| Largest shipped skill body | 28.7 KB | at most 12 KB | `check:skills` |
| Quality on the eval tasks | one informal comparison | better than the baseline run | Step 0 scores |

"Better" needs a rule, because three runs per cell only show large changes:
count design-system deviations per run (below) and require the median to
fall. Smaller effects are invisible at this size. That is a smoke test, not
a benchmark, and the plan should not claim more.

The budgets are starting points, not findings. Step 0 may move them.

## Step 0: baseline in the tested setting

1. **Fix the task.** The to-do screen prompt, saved verbatim under
   `tasks/todo-paper/prompt.md` in `bydiorama/ui-evals`, plus two more Paper tasks of the same
   size: a settings form and a table with an empty state.
2. **Score by deviation count.** By hand, from the artboard, one point per:
   colour not from a token; a role used for the wrong job (a status colour
   as accent); control height, radius or checkbox size off the system's
   values; a state drawn ambiguously; content clipped or the frame left
   half empty; a text layer not in Aspekta, once per family. Read values
   with Paper's computed styles, not from a screenshot.
3. **Baseline.** Inkling 2 Mini and Bonsai 27B, tokens-only file, three runs
   per task: 18 runs, each on a fresh copy of the empty template. Record LM
   Studio's prompt token count for each. The trial's two artboards are not
   run one: they were drawn in the full site file.
4. **Each later step is an A/B** against this baseline in the same setup.

The code setting gets its own pack later, when a small model is first tried
there: `scripts/eval-score.mjs <output-dir>` (now in `bydiorama/ui-evals`) reporting type-check result,
imports missing from the manifest, rejected prop values, utilities that
resolve to no token (`check-utilities.mjs` logic), literal strokes
(`check-strokes.mjs`) and raw hex. Seven check scripts hard-code `registry/`
as their root, so the scorer imports their patterns or they gain a path
argument.

Done when: the baseline table is committed under `results/` in `bydiorama/ui-evals`.

## Step 0.5: put the non-colour tokens in the Paper file

The cheapest fix, with no new tooling. Paper supports spacing, radius, font
size, line height and font weight tokens; the test file has none of them.

- Add the space scale, radii, type roles, control heights and stroke widths
  from `packages/tokens` to the Paper file, repo to Paper as
  `design/paper/README.md` requires.
- Add `--ui-text-on-accent` pairings and any role whose misuse the baseline
  shows. Names carry the guidance: a model reads `--ui-intent-success-fg`
  and can tell it is not an accent only if an accent role sits beside it,
  which it does.
- Cost: every token added is read on each `get_basic_info`. Measure the
  result; the full theme has several hundred `--ui-*` variables and must not
  all go in.

Kept if: deviation counts for sizes and radii fall.

## Step 1: component cards

A generated short reference per component, read before the full twin.

- **Content.** Lead, install line, props as `name = default: type` with no
  notes, the `composition` tree, the first three `dont` entries, the
  type-checked example from `apps/site/src/examples/<name>.tsx`, and a link
  to the full twin.
- **Where.** A `card(item)` function beside `markdown(item)` in
  `apps/site/src/lib/catalog.ts`, served at `/components/<name>.card.md`.
  `llms.txt` lists cards; each card links its twin.
- **Budget check.** `check-site-output.mjs` fails on a card over 3 KB. The
  prototype's largest is combobox at 2.4 KB before its example.
- **Guidance.** `docs/agents` tells agents to read the index, then cards,
  and to open a full twin only for the component they are stuck on. Its link
  to `llms-full.txt` gains the size, 618 KB, and a note that it is for
  search and offline use, not for loading whole.
- **Reach.** A card helps only an agent that is told it exists. Besides
  `docs/agents`, the pointer belongs in the `ui` plugin's README and in
  Step 6's `code` view.
- **Ordering of `dont`.** The card takes the first three, so their order in
  `*.doc.ts` starts to matter. Add a line to the doc authoring guidance.

Measured prototype: median 1.1 KB, all 69 cards 86 KB, before examples
(median example 0.5 KB).

Risk: the prop notes are where the hard-won behaviour lives (109 KB of
them). A model that reads only the card will miss, for example, that `isBusy`
swallows activation. The code eval pack should include a task that depends
on such a note, so the loss is visible.

Kept if: a coding agent's reference tokens fall and the code pack's scores
do not. Until that pack exists this step rests on the published evidence
only.

## Step 2: shorter skills

`create-skill` said a skill stays under about 200 lines (it now says 12 KB)
and that optional detail goes in a companion reference. Four skills break the first
rule and no check enforces it. Reference files beside a `SKILL.md` already
travel with it through `skills:build`.

Lines are the wrong unit for a token budget: `build-motion-component` is
115 lines and 12.5 KB, because its tables have long rows. The limit below is
in bytes.

| Skill | Body | Lines | Ships | Change |
| --- | ---: | ---: | --- | --- |
| design-component | 28.7 KB | 412 | yes | Move "The handoff sheet format" (13.1 KB) to `reference/handoff-sheet.md`, read when drawing the sheet. Review the 7.2 KB of traps: keep those that apply to every sheet, move the rest |
| add-component | 15.5 KB | 266 | no | "Order of operations" is one 13.2 KB section. Keep the ordered steps, move per-step detail to the existing `reference/build-traps.md` |
| build-demo-page | 13.9 KB | 208 | yes | Move the 3.9 KB traps table and the transitions.dev section to `reference/` |
| polish-interface | 13.6 KB | 248 | yes | See the constraint below |
| build-motion-component | 12.5 KB | 115 | no | "First of its kind" (4.2 KB) applies once per new kind and can move |
| animate-app-interactions | 11.3 KB | 196 | yes | Its transitions.dev sections (3.0 KB) overlap build-demo-page's in topic, not in text: one covers licence and install, the other lists the snippet skills. Read both before deciding whether one shared reference serves both |
| apply-effects | 10.3 KB | 153 | yes | Leave |
| review-library-code, compare-ui-to-design, create-skill, hydrate-components, render-demo-media | under 7.5 KB each | under 130 | mixed | Leave |

**polish-interface constraint.** Its numbered rules are cited elsewhere as
"craft rule N", so numbers must not change. It also carries an MIT notice
that must travel with the adapted text. Options: keep it whole and exempt it
from the limit with a stated reason, or split rules by topic into reference
files that each repeat the notice. This is a maintainer decision; the plan
does not assume either.

**Enforcement.** `validate-skills.mjs` gains a body limit of 12 KB, about
3,000 tokens, with a declared-exception list that requires a reason, the
same shape as `check:token-consumers`. Five skills exceed it today
(design-component, add-component, build-demo-page, polish-interface,
build-motion-component), so it lands with their splits or exceptions. The
12 KB figure is a proposal; `create-skill`'s 200-line sentence now says
12 KB to match.

**Process.** Each edit goes through the `create-skill` skill, then
`pnpm skills:build`, a ledger entry for shipped skills, `pnpm site:data`,
`pnpm check:skills` and `pnpm verify`.

**Setting.** Skills were not loaded in the trial; LM Studio has no skill
loader. This step serves coding harnesses and Claude-family agents, and has
no small-model evidence behind it either way.

Risk: a smaller model may not follow a
pointer to a reference file, and so lose a trap it would have read inline.
Splitting saves tokens only when the reference is not needed. Do
design-component first, alone, and compare a component-sheet task before
and after in a harness that loads skills. Without that comparison this step
has no gate and should not start.

Skill descriptions are not worth changing: 178–216 characters each, about
400 tokens in total for the eight shipped.

Kept if: the skill's first-load tokens fall and that comparison shows no
loss.

## Step 3: fixes in check messages

A failing check should name the replacement, so the rule costs tokens only
when broken. Some already do: the literal-width message in `check-strokes`
lists the scale to use. Others only cite a section, such as its dashed-line
message ("Strokes are solid (CONVENTIONS §6)").

- Audit the messages in `check-strokes`, `check-utilities`, `check-icons`
  and `check-motion`, the checks an agent composing UI trips most.
- Where a message only cites a section and a fix exists, state the fix
  first and the citation after.
- The count in the research note (68 lines) includes comments and messages
  that already name a fix. This step may turn out to be a handful of edits.

This helps agents working in this repo. Consumers do not run these checks.
It is here because it is cheap and independent.

Done when: each message in those four scripts names a fix or says none
exists.

## Step 4: pattern records

One Markdown record per block and screen: one or two lines of intent, a JSX
skeleton, the snippet, and a link to its reference render.

- **Skeleton.** Generated from the story source by keeping element names and
  layout props and dropping handlers, data and class names. Every element is
  checked against the manifest.
- **Scope.** Three blocks and one screen exist. Build the generator against
  those four and stop; do not write patterns to feed it.
- **Screenshots.** Linked for vision-capable models and used as the eval's
  reference render, not embedded as instruction. The screen's render does
  not exist yet and has to be rendered from the story.

Open question the eval answers: whether a skeleton beats a screenshot. No
published comparison was found.

Kept if: the screen task scores better with the record than without.

## Step 5: relations

- **Derived.** A generated `graph.json` from `registryDependencies`, the
  token-consumer check and manifest `renamed`. A check fails on an edge to a
  missing item.
- **Authored.** One relation to start, `alternative-to`, with a required
  note saying when to pick which. It lives in `*.doc.ts`, not in a separate
  file, so it is typed and sits beside `do` and `dont`.
- **Use.** Rendered into each card as a "Related" line. Agents do not
  traverse the graph.

No evidence was found for or against this. It is last among the build steps
for that reason, and `pairs-with` and `instance-of` wait until
`alternative-to` has shown a result.

Kept if: wrong-component choices in the eval fall.

## Step 6: delivery, a micro-MCP

The tested setting has no shell and no files, so a CLI command or a
Markdown URL cannot reach the model. An MCP server can. This reverses the
earlier position that none was needed.

It must be very small, because its tool definitions are paid on every
request, on top of Paper's 36.

- **Two tools.** `ui_index` returns names and one-line leads, optionally
  filtered by category or a search word. `ui_get` takes names and a `view`.
  Definitions together under 300 tokens.
- **Two views.** `design` is what the Paper setting needs: anatomy, sizes
  as token names with their pixel values, radius, states to draw, and the
  first three `dont` entries. `code` is the Step 1 card. The trial needed
  the first, and props or install lines would have been wasted there.
- **Tokens too.** `ui_get` accepts `tokens/space`, `tokens/type` and so on,
  for groups left out of the Paper file in Step 0.5.
- **Plain Markdown results**, no JSON envelope, each under 500 tokens.
- **The trigger lives in the description.** With no system prompt, the tool
  description is the only place to say "call before drawing any component".
  `ui_index`'s result opens with one line stating that a design system
  applies and its tokens and components come first, since Paper's guide
  asks for a fresh palette.
- **Transport.** A `mcp` subcommand of the existing CLI, stdio, reading
  generated data shipped in the package: `npx @bydiorama/ui mcp` in LM
  Studio's `mcp.json`. It works offline and is versioned with the library.
  A hosted endpoint can follow from the same data.
- **Source.** Generated from `*.doc.ts` and `design/paper/specs`, the same
  data as the site. Geometry specs exist for 16 items; the rest fall back
  to `anatomy` notes.
- **Governance.** A new distribution surface: an ADR beside 0027, a ledger
  entry, a CLI release.

Risks:

- A small model choosing among 38 tools may never call these two, or call
  them every turn. Step 0 counts calls.
- Two servers with competing guidance. The index line above is the only
  counterweight; it may not be enough.
- The `design` view duplicates what a component sheet in Paper already
  shows. Where a sheet exists (68 items link one), pointing at it may be
  better than describing it.

For coding harnesses with a shell, the same data prints from
`npx @bydiorama/ui context button table`. The registry is shadcn-compatible,
so shadcn's MCP server should already install from it; verify once.

Kept if: deviation counts fall against Step 0.5 alone, and the fixed cost
stays inside the target.

## Step 7: experiment, constrained composition

Only if the code eval pack shows small models inventing components or props
after Steps 1 and 5.

- A JSON Schema generated from the manifest, components and prop values as
  closed enums.
- A flat element map with children by id, not a nested tree.
- Two passes: the model plans in free text, then formats. The format tax
  falls on open-weight models and mostly comes from the format instruction.
- A deterministic renderer to TSX. This is new code with its own upkeep.

Dropped if: it does not beat free-form TSX with cards on the same tasks.

## Order and dependencies

| Step | Setting | Depends on | Size | Touches distributed items |
| --- | --- | --- | --- | --- |
| 0 Baseline | Paper | LM Studio and the two models | small | no |
| 0.5 Tokens in the Paper file | Paper | 0 | small | no |
| 6 Micro-MCP, `design` view | Paper | 0, 0.5 | medium | yes, CLI release, ADR |
| 1 Cards (`code` view) | code | none | small | no (site only) |
| 3 Check messages | code, this repo | none | small | no |
| 2 Skills | code | a skill-loading harness comparison | medium | yes, shipped skills |
| 4 Pattern records | both | 0 | small | no |
| 5 Relations | both | 1 | medium | yes, `*.doc.ts` |
| 7 Experiment | code | 1, 5 | large | new surface |

The first three rows are the path the trial points at.

## Left out on purpose

- Per-model documentation sets.
- A compact custom data format.
- Hand-drawn ASCII wireframes as a required part of a pattern.
- Rewriting `CONVENTIONS.md`. It is the authoring rulebook; consumers do not
  load it.
- Scheduled routines and the other open Phase 5 items.

## Open decisions

1. Whether the micro-MCP is worth a new distribution surface before Step
   0.5 has been measured. The plan says measure first.
2. polish-interface: exempt from the size limit, or split with the notice
   repeated?
3. ~~Where eval results live and whether they are committed.~~ Decided
   2026-12-01: in the private `bydiorama/ui-evals` repository, committed
   there. Kept out of this repo so an agent under test in a checkout cannot
   read the tasks, scoring rules or results; each score names the library
   commit it ran against.
4. Whether the 3 KB card cap, the 12 KB skill limit and the 4,000-token
   target survive Step 0.

## Validation

Reviewed adversarially on 2026-12-01 with the `anti-skill` skill, standard
depth, checking each repo claim by command. The skill's `references/` files
were missing from the installed copy, so its mode definitions were applied
from the main skill text only.

Changed as a result:

| Finding | Severity | Change |
| --- | --- | --- |
| The eval had only code tasks, but `design-component`, the largest skill and the first one Step 2 edits, loads only for Paper work. Step 2 had no gate | Critical | Step 0 is now Paper tasks; Step 2 needs its own comparison in a skill-loading harness |
| The skill limit was in lines; a 115-line skill is 12.5 KB | Important | Limit is in bytes |
| Step 3 assumed check messages never name the fix. `check-strokes` already does for literal widths | Important | Step 3 is an audit, and smaller |
| The example fix named a utility, `border-strong`, that does not exist | Important | Removed |
| The scorer was said to reuse `check-utilities` for raw hex; that check tests whether a utility resolves to a token | Important | Wording corrected; raw hex needs a new pattern |
| "No worse than baseline" had no decision rule, and 18 runs cannot show small regressions | Important | Rule stated; described as a smoke test |
| The screen has no baseline screenshot to compare against | Minor | Noted in Step 4 |
| transitions.dev sections were called duplicates; they overlap in topic only | Minor | Wording corrected |
| Cards reach only agents told about them | Minor | Reach noted in Step 1 |

Not validated, and stated as such:

- The 17k split. The trial's setup is known (2026-12-01, after this
  review): no repo context, so the earlier file-sum hypotheses were wrong
  and are removed. The connector's share is extrapolated from six of its 36
  tool definitions.
- Steps 0, 0.5 and 6 were rewritten after the review, from the trial setup
  and an inspection of both artboards. They have not had their own
  adversarial pass.
- Every token figure. All are character counts divided by four.
- The budgets (4,000 tokens, 3 KB, 12 KB). They are proposals.
- Research findings marked "snippet" in the research note were not read in
  full.
- Whether cards, shorter skills, skeletons or relations improve results.
  That is what Step 0 exists to find out.

### Implementation review, 2026-12-01

Steps 0 (code pack), 0.5, 2, 3, 4 and 5 were built by separate agents. Each
stream was then reviewed adversarially by a different agent that re-ran its
checks and probed it with seeded inputs. The builder fixed or answered every
finding, and one integration pass then ran every regenerator and gate:
`pnpm verify`, `type-check`, `lint`, `test`, `site:build` and
`test:cli-package` all pass.

| Stream | Findings | Still open |
| --- | --- | --- |
| Check messages (3) | 3 important, 3 minor: a fix that the next check rejected (`ring-offset-0`), a wrong section citation, a stagger fix that led back to a rejected utility | The sizing message lists chrome token names by hand and can drift from the emitter. The seeded probes were not re-run after the fixes. The `ring-offset` detection bug was fixed at integration |
| Pattern records (4) | 2 important, 3 minor: a wrapper's children skipped the manifest check, and props were kept by value shape, so a story fixture id leaked | `LAYOUT_PROPS` is a hand-kept list. The screen record is 3,569 of 4,096 B, so a larger screen will hit the cap. The screen intent is authored in `SCREEN_INTENT`, and the screen has no render |
| Relations (5) | 1 important, 4 minor: the drawer→sheet note named a difference the two do not have | Modal names no alternatives. No token-consumer edges. The ledger uses both `item:` and `component:` in `affects`, and the CLI reads only `component:` |
| Eval scorer (0) | 3 important, 3 minor: `--type-check` could not resolve half the library, counting units differed by column, and shadcn-style imports went unscored | The utility table and stroke pattern are copies of the gates' own, kept in step by a documented drift check. Any `@bydiorama/*` import scores, tokens included. A hyphenated data string such as `"to-do"` can score a false utility |
| Skill limit (2) | 1 important, 3 minor: the add-component ceiling counted another stream's uncommitted lines | Nothing open. As handed over, `validate-skills.mjs` did not parse: a comment written in the fix round contained `*/`. Integration fixed it and re-measured the ceilings |
| Paper reference (0.5) | 2 important, 4 minor: the read cost was under-reported and the budget breach was not stated | The read-cost figures are rebuilt from tool output, not captured. The two reference files differ in artboards as well as tokens. The budget decision is open |

The integration pass made changes of its own that no second agent
reviewed: patterns in the MCP data and tools, `cleanExample` stripping
classes token by token, the pattern-route and Markdown-link checks in
`check-site-output`, the `ring-offset` routing in `check-utilities`, and
the Progress doc fix. The two checks were probed by seeding failures; the
rest rests on the gates above.
