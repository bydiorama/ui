# 0032 — Contracts live in code; design tools are views of them

**Status:** accepted · 2026-12-15, proposed 2026-12-01 · amends ADR 0019 (where a geometry spec
comes from) and the `design-component` and `add-component` workflows;
extends ADR 0031 (the agent context names no design tool as a source).

## Context

Token values already live in code. `packages/tokens` is the source,
`design/paper/README.md` says token flow is repo to Paper and never the
reverse, and `design-component` step 2 takes values from the repo. The
Paper files are snapshots and starting points.

The other contracts do not follow that rule yet:

- **The component spec.** AGENTS.md step 1 implements "against a spec in
  `design/` (exported from Paper)". `design-component` designs in Paper
  before implementation. Code comments settle questions by what "the sheet
  draws".
- **Geometry.** The 16 files in `design/paper/specs/*.geometry.json` record
  what Paper lays out (`"source": { "tool": "paper" }`). `check:design-spec`
  checks the sheet against the laws, and the browser test checks the render
  against the sheet. So the sheet is the authority, and items with no sheet
  have no geometry contract.
- **Drawn states.** Typed `states` (CONVENTIONS §11) cover 8 of 77 items.
  For the rest, the only record of which token draws each state, apart from
  the class strings, is a Paper sheet.
- **Tool payloads.** Nothing generates a token file another tool can import.
  The Paper baseline file's descriptions are pasted by hand from
  `scripts/paper-colour-descriptions.mjs`. Figma has no file at all:
  `packages/tokens/src/index.ts` lists "the Paper/Figma payload emitter" as
  still to come.

Why it matters: someone using the system from Figma, from code alone, or
through the MCP server without a Paper account can only reach a contract
held in a Paper file through a link. A model drawing in Figma types raw hex
values, because there are no variables to bind to.

## Decision

1. **Code is the only source for every contract.** That covers tokens and
   their roles, a component's anatomy, its states, its geometry and its
   motion. A design tool can propose a change. The change is adopted by
   writing it into the contract, the way the 2026-08-03 handover was adopted
   into `packages/tokens`. A sheet is evidence of what was approved and a
   picture of the contract, never the place it is defined.
2. **Tokens ship in a tool-neutral file.** `packages/tokens` gains a DTCG
   emitter. It writes each token with its light and dark values, and each
   colour with the role description `COLOUR_ROLES` already produces. Paper
   payloads and Figma variables are generated from that file, never typed by
   hand. A check fails when the generated file is stale.
3. **Each component's visual contract lives in its `*.doc.ts`.**
   - `states` becomes required for every item with a variant or an
     interactive state. A check enforces it, with an allowlist that only
     shrinks.
   - Geometry moves from `design/paper/specs/` to the item's folder, as data
     the repo authors. The laws in `scripts/lib/geometry-laws.mjs` run over
     the contract and over the render. A sheet can be checked against the
     contract, but the contract never comes from the sheet.
4. **The workflows follow.**
   - AGENTS.md step 1 becomes "the contract exists in `*.doc.ts`".
   - `design-component` ends in a contract diff. Its sheet illustrates that
     diff in Paper, or in Figma once variables exist.
   - `add-component` implements against the contract.
   - New code comments cite the contract. A sheet is cited only as
     provenance.
5. **The agent context names no design tool as a source.** The design
   view's `Paper sheet:` line becomes an optional reference link. Nothing
   in the MCP output needs a Paper account to be complete. This holds today:
   the foundations, the token views and the code views do not mention Paper.

## Migration

In order, each step useful on its own:

1. **DTCG emitter and its staleness check.** Then regenerate the baseline
   Paper descriptions from it, and create a Figma variables file from it.
   *Built 2026-12-01:* `toDtcg`, `pnpm check:dtcg`,
   the files in `packages/tokens/dtcg/theme-zero/` served at `/tokens/`,
   `TYPE_ROLE_USE` and `SIZE_USE` for the descriptions that had been typed
   into Paper, and `scripts/paper-tokens.mjs`, which generated the baseline
   file's payload. Values matched the live file exactly; only the
   hand-typed descriptions changed. `scripts/figma-variables.mjs` generated
   the Figma file *Diorama UI — Theme zero tokens*
   (`figma.com/design/fWgmXBM63CMSNHoa0UYRMW`): a `Colour` collection with
   Light and Dark modes (115), a `Base` collection (166, with the DTCG
   aliases), and effect and paint styles for the shadows and gradients.
   Text styles wait for Aspekta to be available in Figma.
2. **`states` for the remaining interactive and variant items,** read from
   their class strings, as was done for the first eight. Then turn the
   requirement on.
3. **Move the 16 geometry specs into their item folders** and drop the
   `source.tool: "paper"` authority. `check:design-spec` validates the
   contract. Items without geometry stay listed as unmeasured, as today.
   *Built 2026-12-01:* `registry/<kind>/<item>/<item>.geometry.json`, each
   case's numbers under `contract`, and an optional `provenance` (paper or
   figma) in place of the required `source`.
4. **Rewrite AGENTS.md step 1, `design-component` and `add-component`.**
   Rename the `Paper sheet:` line.
   *Built 2026-12-01:* step 1 implements against the contract in code;
   `design-component` ends in a contract diff (`states`, tokens, geometry)
   and binds Figma to the DTCG variables; `add-component` implements against
   that contract and requires `states`; the design view's line reads
   `Reference drawing (optional):`.

## Not decided here

- Whether motion frames get a typed contract beyond ADR 0028's tokens, or
  stay as sheets with the motion tokens as the contract.
- Whether the Figma file is published as a library or created per project
  from the DTCG file.
- The exported PNGs and PDFs in `design/paper/exports/` stay, as evidence.

## Consequences

- A Figma user, a code-only user and a Paper user read the same contract.
  Each tool's file is an output that a check keeps current.
- Adopting a design change takes one more step, writing it into the
  contract, and review happens on that diff.
- Coverage gaps become visible in code: an item without `states` or
  geometry is listed, not silently delegated to a sheet.
