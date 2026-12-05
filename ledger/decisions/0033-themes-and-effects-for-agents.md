# 0033 — Themes and effects for agents: presets, a project theme, the project's files

**Status:** accepted · 2026-12-02 · extends ADR 0031 (the MCP server learns
themes, effects and the project it serves), ADR 0006 (a preset is a seed;
no per-token overrides) and ADR 0022 (effects reach models that draw).

## Context

The MCP server serves theme zero and nothing else. Every model that uses it
draws the same warm neutrals and sky-blue accent, whatever the brief, and
no model learns that the system has effects at all. The system can do far
more: a seed re-skins every brandable token and audits contrast (ADR 0006),
and ten CSS effects plus two shaders finish a surface (ADR 0022).

Three things stood in the way:

- **No presets in reach.** The site's looks (Zero, Graphite, Hockney, Mono,
  Soft) live in `apps/site/src/lib/theme-presets.ts`, where nothing but the
  site can read them.
- **No resolver without a checkout.** `bydiorama-ui theme` imports
  `@bydiorama/tokens` from a bydiorama/ui checkout, because the package is
  unpublished (issue #30) and ships TypeScript source. A model with only MCP,
  or a consumer with only npm, cannot turn a seed into values.
- **No project.** Once installed, the theme stylesheet and every component
  are copied as source into the consumer's project, where they may be
  adapted (ADR 0001). The server knows none of it. It describes the
  library as shipped, so a model drawing for a branded project, or one whose
  Button was forked, reads values that project does not use.

## Decision

1. **Presets are seeds, in one place.** `packages/tokens/src/presets.ts`
   holds `PRESETS`: each a `ThemeSeed` with a name, a mood and what it suits.
   The site's looks move there with their names (Zero, Graphite, Hockney,
   Mono, Soft); the site imports them. A preset is a starting point: a model
   or an author changes any seed field, within `SEED_BOUNDS`, and the
   resolver audits the result. Nothing overrides a single token (ADR 0006(d)).
   Presets are not taken from client or product work.

2. **The CLI carries the resolver.** The CLI's build compiles
   `packages/tokens/src` into its own `dist` (`dist/tokens/src` beside
   `dist/cli`, the checkout's layout), so `theme` and the MCP server resolve
   a seed with no checkout and no runtime dependency. `theme` takes
   `--preset <name>` as well as `--seed <file>`.

3. **A project has a theme, recorded where the CLI already keeps its
   config.** `ui.config.json` gains an optional `theme`:
   `{ "stylesheet": "src/styles/theme.css", "preset": "hockney" }`, or
   `"seed": "theme/brand.json"` in place of the preset. `theme` writes it
   with the stylesheet, so the two cannot disagree, and only where
   `ui.config.json` exists. Without it, the project's theme is the installed
   `theme-zero-css` file, found through `ui.lock.json`.

4. **The project's files are the truth.** They are what the app renders,
   adaptations included. Run in a
   project, or given `--project <path>` in an MCP client's configuration (LM
   Studio does not start servers in the project), the server reads the
   project's theme stylesheet, not the preset it came from, and serves its
   values: the foundations, every `tokens/<group>` and the values in each
   design view. A hand edit to the stylesheet is therefore what a model
   draws with. One reader serves both stylesheets: the functions that build
   the data from theme zero's (`packages/cli/src/theme-text.ts`, re-exported
   by `scripts/lib/agent-context.mjs`) read the project's at start. A
   component whose files differ from the hashes in
   `ui.lock.json` gets a line in its views saying it is modified in this
   project and naming the file to read; the shipped description may no
   longer hold. The server never writes to the project: setting a theme is
   the CLI's job, or a design tool's own token write.

5. **Two read-only additions to `ui_get`, one new tool.**
   - `themes` lists the presets: name, mood, what each suits, control shape,
     shadow and accent. `themes/<name>` gives the seed and its key resolved
     values in light and dark.
   - `effects` lists the effects from `EFFECTS` in `registry/lib/fx/fx.ts`:
     job, where each applies, the code (`className={fx("glass")}`).
     `effects/<name>` adds how to draw the effect in a design tool and its
     known limits. Shaders (`gradient`, `halo`) were first served as code
     only and not drawn (2026-12-01). That was one page's wish read as a
     rule: the library's homepage was wanted in a version without shaders,
     because they can be turned off there. Since 2026-12-05 each has a still
     to draw, and whether it is drawn, and which, is the project's choice.
   - `ui_theme({ preset, seed, format })` resolves a preset with any seed
     fields changed and, from then on, the session's answers use that
     theme's values, in memory. `summary` gives the key values and what the
     contrast audit moved; `tokens` gives the Paper baseline's tokens (74 since the
     display face and the placeholder and link inks joined them, 2026-12-02) as
     a design tool's own token write takes them (`set_tokens`); `seed` gives
     the seed to save and the `theme --seed` command that makes it the
     project's theme. The stylesheet itself (30 KB) is not returned: the
     CLI writes it, and records it. A colour the resolver cannot read, an
     unknown seed field or a seed `error` is refused and the session keeps
     its theme. Resolving needs input, so it is a tool; the rest stays inside
     `ui_get`, and the three definitions together stay under 1,200
     characters (1,113 today; ADR 0031 §4).

6. **Aspekta unless asked.** `fontBody` and `fontDisplay` stay theme zero's
   unless the document or the prompt names another face (ADR 0007).

7. **One intense moment.** The effects guidance says: an effect goes only on
   a component its entry lists, and a screen has one effect that draws the
   eye. This is ADR 0022's restraint, stated where a model reads it.

8. **Per-size values follow the brand.** A design view's per-size rows
   come from a component's size records; an opt-in shape record (`SOFT_*`)
   is not one. Button's default corners became a record, `BRAND_RADIUS`, so
   its rows give `--ui-control-radius-*`, which a pill brand sets to 999px.

## Not decided here

- **New presets** beyond the site's five. They fill the range the five do
  not reach (a dark identity, a saturated accent, compact density, a warm
  tinted ground, a reading column) and are reviewed on a device first.
- **New seed knobs.** In order: ink as the primary action with a separate
  link colour; label case and tabular figures; deriving warm greys over a
  pure-white surface. Each amends ADR 0006 when it is built. The link colour
  and `neutrals` were built on 2026-12-02 (ADR 0006's amendment); tabular
  figures need no knob; no label is set in capitals by default, so label
  case needs none either (2026-12-02).
- **Product roles,** such as a colour for an AI agent, stay in products.
- **Website patterns** (hero, features, pricing) on the gradient ground.

## Consequences

- The CLI package grows by the compiled tokens package, and its build is
  the first to compile code from outside `packages/cli`.
- `theme` no longer needs a checkout; `--registry-path` keeps working for an
  unreleased tokens change.
- The MCP server reads the project's files, read-only, when it has one. With
  no project it serves theme zero, as before. A client that starts servers
  outside the project, as LM Studio does, passes `--project`.
- The published bin moved to `dist/cli/bin/ui.js`.
- A model can now produce a branded drawing whose values a project would
  not use if the author never runs `theme`. The design tool's token payload
  and the stylesheet come from the same resolve, so running `theme` with the
  same preset and seed makes them agree.
