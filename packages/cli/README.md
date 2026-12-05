# `@bydiorama/ui` CLI

The owned install-and-sync channel for this registry. `add` installs items
(and their registry dependencies) directly — no third-party CLI in the path —
and locks them as it goes. Then, because an app that has copied a registry
item's source is never told the upstream changed, the lockfile
(`ui.lock.json`) and `sync` close that gap by computing the drift
([`PLAN.md`](../../PLAN.md), "Change ledger", part 3), rather than a
broadcast a consumer has to remember to read.

`theme` turns a brand seed into the installable theme stylesheet, so a
branded app needs no emitter script of its own.

Published to npm as [`@bydiorama/ui`](https://www.npmjs.com/package/@bydiorama/ui)
(zero runtime dependencies, Node ≥ 22) since 0.1.0; later versions come from
[`release-cli.yml`](../../.github/workflows/release-cli.yml). From inside a
consumer app:

```sh
npx @bydiorama/ui <command> [...flags]
```

`--cwd` defaults to the directory you run it in. The published `bin` is
compiled JS (`dist/`, built by `prepublishOnly` from `tsconfig.build.json`)
because Node's type stripping deliberately refuses to run `.ts` files inside
`node_modules` — a checkout still runs the TypeScript directly:

```sh
node --experimental-strip-types bin/ui.ts <command> --cwd <path-to-consumer-app> [...flags]
```

That checkout form (with `--registry-path <checkout>`) is also how you test
against a branch that hasn't merged to `main` yet.

## Commands

### `init [--src <source-directory>]`

Creates `ui.config.json` with the source root, install aliases and registry
namespace. Use `--src src` for a typical app, and configure `@/*` to point at
the same source directory in the app's TypeScript and bundler settings. When
omitted, the CLI reads the alias from a plain JSON `tsconfig.json`; use
`--src` when your config uses comments or inherits that mapping.

Existing app files are preserved. If a shadcn `components.json` is present,
its aliases and registry mappings are retained. `add`, `lock` and `sync` also
read that file directly when there is no owned config, so migration can be
gradual. Re-running `init` leaves the existing owned configuration intact.

### `add <item...> [--force]`

Installs items from the registry into the consumer app: resolves each name
plus its transitive `registryDependencies` (dependencies first, each item
once), writes the files to their [target paths](#target-paths), locks what
the run newly installed, and
prints the npm dependencies the consumer still has to install — reported,
never run, because this CLI shells out to nothing.

What it will not do is the reason it exists alongside the shadcn CLI (which
the registry still serves as an alternative — same items, same URLs):

- **A local edit is kept, not overwritten.** An existing file whose content
  differs from the registry's is reported as `kept`; overwriting it takes an
  explicit `--force`.
- **A locked fork is never overwritten — `--force` included.** The `forked`
  record in `ui.lock.json` exists precisely so anything that overwrites
  files has one boolean to refuse on. Resolve the fork (re-`lock` without
  the divergence) first; a flag must not be able to destroy work you
  explicitly declared. A generic registry client reads no lockfile and
  re-installs over forks with every check green — that incident is why
  `lock` records them.
- **An already-locked item's entry is left untouched.** Re-locking would
  advance `lockedAt`, and that timestamp is `sync`'s cutoff for "which
  ledger entries haven't you seen" — `add` tells you to run `sync` instead
  of silently resetting history.

The lock is taken at the registry revision being installed: pass
`--revision <sha>`, or omit it for a remote install and `add` resolves
main's current sha from the GitHub API (with `--registry-path` the flag is
required — the checkout has git right there). That lookup can hit GitHub's
anonymous rate limit; see [GitHub API and `GITHUB_TOKEN`](#github-api-and-github_token).

```sh
node --experimental-strip-types bin/ui.ts add button select \
  --cwd ../service-portal
```

### `lock <item...> --revision <sha>`

Records the currently-installed files' content hashes into the consumer's
`ui.lock.json`, one entry per item. Use this once per item, right after
installing it (or to re-baseline after resolving drift `sync` reported).

Reads what's **actually on disk**, not what the registry says — so locking
an item whose installed content already differs from the registry's current
version is flagged (`⚠ diverges from registry: ...`) rather than silently
baselined as if it matched.

That divergence is also **written down**, as `forked` on the item: the
target, mapped to the hash the registry shipped for it at that moment. Both
halves matter. Without the record, `files` holds the fork's own hash, so from
the next command on a fork is indistinguishable from a clean install and
`sync` calls it `stale` — the same word a clean install gets when upstream
moves. Without the *upstream* hash there is no baseline for "has the thing I
forked changed underneath me?", which is the question that decides whether a
fork still needs carrying.

A warning printed to a terminal is not a record. A consumer carrying a local
Badge fork had it overwritten across two checkpoint syncs with every check
green, because the lockfile agreed with the fork either way.

```sh
node --experimental-strip-types bin/ui.ts lock header sidebar \
  --cwd ../service-portal \
  --revision $(git rev-parse HEAD)
```

### `sync [--json]`

Diffs every item already in `ui.lock.json` against the registry's current
content and reports, per item:

- **current** — installed matches the current registry; nothing to do.
- **stale** — installed is untouched since lock, but the registry moved. A
  clean pull-in.
- **modified** — installed no longer matches what was locked, and the
  registry hasn't changed underneath it. A local edit, plain and simple.
- **modified-and-stale** — installed differs from *both* the lock and the
  current registry. Two independent changes to reconcile, not one.
- **forked** — the lockfile declares this a deliberate fork and it still
  differs from what the registry ships. Reported as its own word, with the
  affected files named, because re-installing the item destroys work: `⚠`
  says "pull this in", `✎ forked` says "you will lose something". A fork the
  registry has since *adopted* reads as **current** — the flag is a claim
  about divergence, not a permanent label.
- **forked-and-stale** — the fork stands *and* the file it was forked from
  has changed underneath it. The one that needs re-deriving, and the reason
  `forked` stores the upstream hash rather than just the target name.
- **missing-upstream** — the item no longer exists in the registry at all.

The three-way comparison (installed / locked / registry) is the whole
point: a two-way "does installed match locked" check alone can't tell a
deliberate customization from simple staleness, which the plan calls out
explicitly — "without it every drift report is noise, and noisy reports get
muted." A file that was hand-edited but happens to land exactly on the new
upstream value reads as **current**, not modified: there is nothing left to
reconcile, however it got there.

Also reports every ledger entry (`ledger/entries/*.json`) matching the item
(`entry.item === name`, or `entry.affects` containing `component:<name>`)
dated after the item was locked — so `sync` on a `current` item can still
surface "here's what changed, you just haven't touched the file" via a
ledger entry with no code-level drift yet.

```sh
node --experimental-strip-types bin/ui.ts sync --cwd ../service-portal --json
```

### `theme (--preset <name> | --seed <file>) --out <css>`

Resolves a preset or a brand `ThemeSeed` and writes the stylesheet an app imports once,
after `@import "tailwindcss";`: the Tailwind v4 `@theme inline` map plus the
`:root` token layer. It is **byte-for-byte the composition
`registry/themes/theme-zero/theme-zero.css` is** — both call
`toThemeStylesheet` from `@bydiorama/tokens`, so a brand file cannot become a
second dialect of theme zero's — with a GENERATED header that names the seed
and the exact command that regenerates it. This replaces the per-app script
that imported `../ui/packages/tokens/src/index.ts` and assembled
`resolveThemePair` + `toTailwindTheme` + `toCss` by hand.

When the project has a `ui.config.json`, the stylesheet is also recorded
there as the project's theme, with what it came from
([ADR 0033](../../ledger/decisions/0033-themes-and-effects-for-agents.md)):

```json
"theme": { "stylesheet": "src/styles/theme.css", "preset": "hockney" }
```

The stylesheet is yours to edit, and the MCP server reads it as it is: an
edit is what models draw with. Regenerating replaces the file, so a lasting
change belongs in the seed.

```sh
npx @bydiorama/ui theme --preset hockney --out src/styles/theme.css

node --experimental-strip-types bin/ui.ts theme \
  --cwd ../my-app --seed theme/brand.seed.ts --out src/styles/brand-theme.css

# CI: exit 1 if the committed file no longer matches the seed
node --experimental-strip-types bin/ui.ts theme \
  --cwd ../my-app --seed theme/brand.seed.ts --out src/styles/brand-theme.css --check
```

| Flag | |
| --- | --- |
| `--preset <name>` | `zero`, `graphite`, `hockney`, `mono` or `soft` (`packages/tokens/src/presets.ts`). To change one, copy its seed (`ui_get themes/<name>` in the MCP server) into a file and pass `--seed`. |
| `--seed <file>` | A `.ts`/`.mts`/`.js`/`.mjs` module exporting a `ThemeSeed` — as `default`, as `seed`, or as its only seed-shaped export — or a `.json` seed. Relative to `--cwd`. A `.ts` seed may `import type { ThemeSeed } from "@bydiorama/tokens"`: type imports are erased, so the specifier never has to resolve. |
| `--out <css>` | The stylesheet. Relative to `--cwd`; directories are created. |
| `--scheme auto\|light\|dark` | `auto` (default) follows `prefers-color-scheme`; `light`/`dark` force `color-scheme` for a brand that ships one scheme. |
| `--check` | Write nothing; exit 1 if the file differs from what the seed resolves to now — the brand-theme twin of `pnpm check:theme-css`. A changed seed and a changed resolver both make it stale. |
| `--export <name>` | Which export to read when the module has several seeds (ambiguity is an error, never a guess). |
| `--registry-path <checkout>` | A bydiorama/ui checkout to read `@bydiorama/tokens` from, for a tokens change this CLI does not carry yet. Default: the copy compiled into this CLI. |

The header carries no date or revision on purpose: `--check` compares bytes,
and a header that changes every run is a file that is always stale.

**Seed issues** from `validateSeed` are printed. An `error` (an unsafe value,
a missing colour, a knob that is not a number — anything the resolver had to
fall back on) writes nothing and exits 1: a fallback shipped with a green
build is the silent failure seed intake exists to prevent. An `info` (a
valid value that resolves to something easy to misread — a `baseSize` under
15, which is the scale's 16px reference and not the body size) is printed
and the file is still written. Tokens the contrast audit moved off the
seed's colours are listed too.

**Where `@bydiorama/tokens` comes from.** This package has zero runtime
dependencies. The tokens are unpublished (issue #30) and ship TypeScript
source, which Node will not strip inside `node_modules`, so the CLI's build
compiles `packages/tokens/src` into its own `dist/` (`dist/tokens/src`,
beside `dist/cli`). `theme` and the MCP server resolve seeds and presets
with no checkout. Once the tokens publish as JS, they become an ordinary
dependency.

### `mcp`

An MCP server over stdio, for agents that reach the design system only
through MCP, such as a local model drawing in Paper
([ADR 0031](../../ledger/decisions/0031-agent-context-over-mcp.md),
[ADR 0033](../../ledger/decisions/0033-themes-and-effects-for-agents.md)).
Three tools, with definitions of about 280 tokens together:

- `ui_index` opens with the foundations: the typeface, the control, field,
  radius, stroke, space and type-size scales, and what each colour family is
  for with the ink that goes on each fill. Then it lists components by
  category with one-line descriptions, the block and screen patterns, and
  the token groups. An optional word filters the lists, never the
  foundations; when nothing matches, it lists every component's name. It
  also tells a design tool to skip its own mood and palette brief.
- `ui_get` takes names. View `design` (the default) returns parts, states,
  one line per size saying what each value is for, the other token values
  the component uses, type roles with their line heights, the colour roles
  its states do not name, its icons and what to avoid when drawing.
  View `code` returns the component's card: install line, composition,
  props and an example. Names can also be token groups: `tokens/space`,
  `tokens/control`, `tokens/radius`, `tokens/type`, `tokens/colour/bg` and
  the rest that `ui_index` lists. Or patterns: `patterns/stat-tiles` returns
  the same record as the site's `/patterns/stat-tiles.md`, with the intent,
  a JSX skeleton of the parts and a snippet. Or icons: `icons/Check` returns
  the griddy-icons glyph as SVG to paste into Paper or Figma, with its layer
  named for the import and its fill on a token; `icons` lists the 62 it
  carries (every glyph a component draws, plus common app glyphs). Or
  `themes`, the presets with their mood and what each suits, and
  `themes/hockney`, a preset's seed and values. Or `effects`, the effects
  layer (glass, grain, sheen and the rest) with where each applies, and
  `effects/glass`, its code and how to draw it in a design tool. A shader
  (`effects/gradient`, `effects/halo`) has a still to draw too; whether it
  is drawn is the project's choice.
- `ui_theme` takes a `preset`, any `seed` fields to change (colours,
  typography, shape, chrome) and a `format`. It resolves them, audits
  contrast, and from then on the session's answers use that theme's values:
  foundations, token groups and the sizes in design views. `summary` (the
  default) gives the key values and what the contrast audit moved;
  `tokens` gives the values a design tool's token file holds (Paper's
  `set_tokens`); `seed` gives the seed to save and the `theme` command that
  makes it the project's. Nothing is written to disk.

**The project.** Run in a project (the client's working directory) or given
one with `--project <path>`, the server answers for it. The values are those
of the project's own theme stylesheet, the one `theme` recorded in
`ui.config.json` or the installed `theme-zero-css`, read as the file stands,
edits included. A component whose files differ from the hashes in
`ui.lock.json` gets a line on its pages naming the file, which is right
where it disagrees with the page. With no project, the server answers for
theme zero. It never writes to the project.

A harness that reads URLs instead gets the same foundations and every token
group from the site's `/tokens.md`.

The data is generated in this repository (`pnpm agent-context`) and ships in
`data/`, so the server needs no network. In an MCP client's configuration,
such as LM Studio's `mcp.json`:

```json
{ "mcpServers": { "diorama-ui": { "command": "npx", "args": ["-y", "@bydiorama/ui@latest", "mcp"] } } }
```

`@latest` keeps the client on the newest release with nothing to edit: npx
asks the registry on every launch and installs a newer version when there is
one, so a release reaches every client at its next start. A bare
`@bydiorama/ui` does the same from npx's cache, but takes a copy installed in
the current project first. Pin a version (`@bydiorama/ui@0.3.0`) where runs
must be comparable, as in an eval, and record it: a pinned version is never
re-checked and starts offline. The server names its version in the MCP
handshake (`serverInfo`).

A client that starts servers outside the project, as LM Studio does, needs
the project named: `["-y", "@bydiorama/ui@latest", "mcp", "--project", "/path/to/app"]`.

From a checkout, use `"command": "node"` with
`["--experimental-strip-types", "<checkout>/packages/cli/bin/ui.ts", "mcp"]`.

## Target paths

Every command maps a registry file's `target` to a path in the consumer app
the same way (`src/target-path.ts`). A target has one of two shapes, read off
the string itself — never off the item's `type`, so the next non-component
item type needs no special case:

| Shape | Looks like | Resolves to |
| --- | --- | --- |
| **Alias** | `ui/header.tsx`, `lib/cn.ts` | The first segment is a key in `ui.config.json` `aliases`, mapped through its `sourceRoot` (or the existing shadcn aliases and TypeScript `@/*` mapping) — `ui/header.tsx` → `src/components/ui/header.tsx`. |
| **Literal** | `.claude/skills/diorama-ui-craft/SKILL.md`, `~/public/fonts/aspekta/aspekta.css` | A path from the consumer root, as-is. Literal means the first segment starts with `.`, or the target starts with `~/` (shadcn's own project-root marker, for a root path with no leading dot). |

The split is by shape, not by "was it found in `aliases`". An alias-shaped
target whose alias is missing still fails with `No alias "…" in project configuration` — falling back to a literal path on a miss would turn a
typo'd `iu/button.tsx` into a file silently written at the app root. A root
path without a dot, like `public/...`, is therefore alias-shaped and must be
written `~/public/...`.

A target containing a `..` segment, or an absolute path, is refused in either
shape: a target is registry data and must not reach outside the app. `add`
resolves every target in the install set before writing anything, so a bad
target aborts the install instead of leaving half of it on disk.

## Registry and ledger sources

Registry-reading commands use either:

- `--registry-path <dir>` — a local `bydiorama/ui` checkout (has `r/` and
  `ledger/entries/` at its root). Use this for developing against a branch
  that hasn't merged to `main` yet — the only way to test real in-flight
  changes before this package is published.
- The published registry — the project configuration's `@bydiorama` registry entry
  (`https://raw.githubusercontent.com/bydiorama/ui/main/r/{name}.json`) by
  default, or `--registry-url <template>` to override it. Ledger entries in
  this mode come from GitHub's contents API (`api.github.com/repos/.../ledger/entries`),
  since `raw.githubusercontent.com` can't list a directory.

## GitHub API and `GITHUB_TOKEN`

Two calls go to `api.github.com`: `add` without `--revision` asks for
`main`'s current sha, and `sync` (without `--registry-path`) lists
`ledger/entries`. Everything else — item JSON, the ledger entry files — comes
from `raw.githubusercontent.com`, which is not the API.

GitHub allows **60 anonymous API calls an hour per IP address**. On a shared
machine (a CI runner, a cloud session) other people's calls count against the
same address, so the CLI's first call can be the one that answers `403 API
rate limit exceeded` — while `curl` to a raw URL from the same machine still
works.

| Variable | |
| --- | --- |
| `GITHUB_TOKEN` | Sent as `Authorization: Bearer …` on both API calls. Any GitHub token works — the repository is public, so it needs no scopes — and authenticated calls get 5,000 an hour. In GitHub Actions, pass the workflow's own: `env: { GITHUB_TOKEN: ${{ github.token }} }`. Locally, `GITHUB_TOKEN="$(gh auth token)"`. |
| `GH_TOKEN` | Read when `GITHUB_TOKEN` is unset or blank — the name the `gh` CLI uses. |

The token goes only to `api.github.com`, never to `raw.githubusercontent.com`,
and is never printed: messages name the variable, not its value. Every request
also sends `User-Agent: bydiorama-ui-cli`, which GitHub requires.

When GitHub refuses with a rate limit (a 403 or 429 with
`x-ratelimit-remaining: 0`, or "rate limit" in the body), the CLI says so,
says whether the call was anonymous, prints when the limit resets, and names
the ways out:

- set `GITHUB_TOKEN` (or `GH_TOKEN`), or
- for `add`, pass `--revision <sha>` and no API call is made —
  `git ls-remote https://github.com/bydiorama/ui main` prints the sha without
  using the API;
- for `sync`, use `--registry-path <checkout>`, which reads the ledger from
  disk.

A 403 that is not a rate limit is not called one; the message carries
GitHub's own reason instead. A 401 with a token set means GitHub rejected that
token: fix it, or unset the variable to call anonymously.

## What this is not (yet)

Per the plan's own sequencing note: the CI gate that fails a consumer's
build on an unapplied `breaking`/`a11y` ledger entry, and the SessionStart
hook that injects `sync --json`'s delta into an agent's context
automatically, both land "with consumer #2" — this repo only has one real
consumer (`service-portal`) today, and building coordination machinery for
a single consumer is the over-engineering the plan explicitly warns against.
This package is the mechanism those two pieces will call into once there's
a second consumer to justify them.

## Package verification

`pnpm test:cli-package` packs the compiled executable and runs it through npm
exec in a fresh app. It exercises init without shadcn configuration, transitive
installation, locks, sync and preservation of local edits. CI runs this gate.

## Releasing

Releases are published by GitHub Actions with npm **trusted publishing**: npm
checks that the upload comes from this repo's `release-cli.yml`, so no npm
token is stored anywhere, and each version carries a provenance statement.

1. Bump `"version"` in `packages/cli/package.json` and merge to `main`.
2. Tag that commit `cli-v<version>` and push the tag:
   `git tag cli-v0.1.1 && git push origin cli-v0.1.1`. The workflow refuses a
   tag that does not match the version, tests the CLI, builds `dist/`, runs
   the compiled binary once, and publishes.

**The first release (0.1.0, 2026-11-23) was published by hand,** because npm
can only attach a trusted publisher to a package that already exists. For a
new package in this repo, the same applies — once, by someone who can publish
to the `@bydiorama` npm organisation, with a 2FA code:

```sh
npm login                         # an account in the bydiorama npm org
cd packages/cli
pnpm install                      # from the repo root first, if not done
npm publish --access public --otp=<code from your authenticator app>
```

Then on npmjs.com, **@bydiorama/ui › Settings › Trusted publishing**: add
GitHub Actions with organisation `bydiorama`, repository `ui` and workflow
`release-cli.yml`. In the same settings, set publishing access to require 2FA
and disallow tokens, so the workflow is the only way to publish from then on.
