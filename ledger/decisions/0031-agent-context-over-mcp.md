# 0031 — Agent context: short cards on the site, and a two-tool MCP server in the CLI

**Status:** accepted · 2026-12-01 · extends ADR 0027 (a third distribution
surface for agents, beside the site's Markdown and the `ui` plugin). Plan and
evidence: [`docs/agent-context-plan.md`](../../docs/agent-context-plan.md),
[`docs/agent-context-research.md`](../../docs/agent-context-research.md).

## Context

The one field trial (2026-12-01) ran a local model in LM Studio with the
Paper connector and no context from this repo. Its first prompt was over
17k tokens, almost all of it the connector's own tool definitions and guide.
The design system's share was 27 colour tokens. Both models drew a usable
screen and invented every component: nothing told them a control's height,
a field's radius or that a checkbox is an 18px box in a 24px target.

Two gaps follow. A model with only MCP cannot read a URL or a file, so the
site's Markdown twins do not reach it. A model that can read them gets the
twin first: a median of 8.5 KB per component, where the prop notes alone
are 109 KB across the library.

## Decision

1. **Cards.** Each public item gets `/components/<name>.card.md`: lead,
   install line, composition tree, the props the tree does not name (as
   `name = default: type`), the first three `dont` entries and the
   type-checked example. `llms.txt` links cards; each card links its twin.
   `check-site-output` fails on a card over 3 KB. The example gives way
   first when a card would exceed it, because the twin, which now carries
   the example too, repeats it.

2. **One renderer.** `scripts/lib/agent-context.mjs` renders cards and design
   views. The site imports it; `pnpm agent-context` writes the CLI's data
   from it. No second copy of the docs exists.

3. **`bydiorama-ui mcp`, stdio, two tools.** `ui_index` lists components by
   category with their leads, opening with one line that a design system
   applies and then the foundations: the typeface and the control, field,
   radius, stroke, space and type-size scales, resolved from theme zero by
   `foundations()` in the same renderer. They print even under a filter
   word, because every drawing needs them; in the first Step 0 runs no model
   used the typeface and every model invented sizes. The foundations end
   with one line per colour family (accent, status, data, inverse, media,
   navigation, border, text, surface): its tokens, its job, what it is not
   for, and the ink on each fill, from `COLOUR_ROLES` in
   `packages/tokens/src/roles.ts`. The site serves the same foundations and
   every token group as `/tokens.md`. `ui_get` takes names and a view: `design` (parts, the token
   values the component's utilities resolve to, type roles with weights,
   colour roles, what to avoid) or `code` (the card). It also returns token
   groups, `tokens/space` and so on, and the block and screen pattern
   records, `patterns/<name>`. Results are plain Markdown.

4. **The definitions are the fixed cost.** They are sent on every request of
   every session that connects the server, so they stay under 300 tokens
   (about 170 today); a test fails past 1,200 characters. Results are paid
   only when called.

5. **Data ships in the package.** `packages/cli/data/agent-context.generated.json`
   is generated from the site catalog, the examples and theme zero's
   stylesheet; `check:agent-context` in `verify` fails when stale. The server
   works offline and is versioned with the CLI.

6. **No SDK.** The CLI has no runtime dependencies. The server implements
   newline-delimited JSON-RPC with `initialize`, `ping`, `tools/list` and
   `tools/call`, which is all two read-only tools need.

## Why values come from theme zero

The `design` view resolves each utility a component uses (`h-control-md`)
through theme zero's Tailwind map to its `--ui-*` token and value (`32px`),
at default density. A branded app has other colours but the same structural
tokens, and a model drawing in Paper needs numbers. Tailwind's numeric
spacing (`size-4.5`) is not a token and is labelled as such.

## Not decided here

- **Whether it is kept.** Accepted on 2026-12-01 on the evidence of the first
  runs, before the plan's full Step 0 and Step 0.5 measurements: with the
  server, Inkling 2 Mini's to-do screen fell from 40 deviations to 8 (sizes
  27 to 4, roles 8 to 0), one run per cell (bydiorama/ui-evals,
  results/2026-12-01-step-0.md). The maintainer chose to build on that and
  measure later. If the later runs show no gain against Step 0.5 alone, this
  ADR is revisited and the command can be deprecated.
- **A hosted endpoint.** The same data can serve one; not built.
- **The release.** The command ships in CLI 0.2.0; publishing is the
  maintainer's tag.

## Consequences

- `pnpm agent-context` joins `pnpm site:data` after registry, docs, example
  or theme changes.
- The order of `dont` entries in a typed doc now matters: cards and design
  views carry the first three.
- The index result is about 2.2k tokens (8,601 characters); small models pay
  it once per call. A filter word narrows the component list. The
  foundations are 2,436 characters of it (about 600 tokens; the colour roles
  1,854) and are not filtered. Its pattern section, one line per block or
  screen, costs about 130 of those tokens.
- Pattern records (Step 4) ship in the same data: `ui_get patterns/<name>`
  returns the record the site serves at `/patterns/<name>.md`, built by
  `scripts/lib/patterns.mjs` from the block and screen stories. The data
  therefore also goes stale when a story, or the exports of a component a
  story renders, change; `check:agent-context` catches it.
- `cleanExample` strips the site's `specimen-*` and `example-*` classes
  token by token, so cards, twins and pattern snippets carry no site-only
  class names.
