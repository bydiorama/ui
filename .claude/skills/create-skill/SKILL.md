---
name: create-skill
description: Author and maintain agent skills in this library. Use when creating, editing, renaming or merging skills, choosing whether one belongs in the ui plugin, or fixing a failed skills check.
---

# Create a skill

Skills in this repo have **one source of truth and two audiences.** Getting
the audience right is the only decision that matters; everything else is a
contract a gate already enforces.

## Where skills live

```
registry/skills/<dir>/SKILL.md   ← THE SOURCE. Every skill, both tiers.
.claude/skills/                  ← GENERATED. Every skill. Never edit.
plugins/ui/skills/               ← GENERATED. The shipped skills. Never edit.
plugins/ui/.claude-plugin/       ← the plugin manifest, hand-written
.claude-plugin/marketplace.json  ← the marketplace (`diorama-ui`), hand-written
```

`registry/skills/` is the source tree for **all** skills. The **manifest, not
the folder, decides which ones ship** — the same rule that lets stories and
tests live beside components without ever reaching a consumer.

Both generated trees come from `pnpm skills:build` and are committed, exactly
like `registry.json`. Editing a file in either is silently discarded on the
next build, so `pnpm check:skills` fails on any drift. Shipped skills reach
people through the `ui` agent plugin (ADR 0027), never through the registry
or the CLI.

## The two tiers

Ask one question: **does this skill teach an agent to build *this library*, or
to use it in *their app*?**

| | Authoring tier | Product tier |
|---|---|---|
| Teaches | building `bydiorama/ui` itself | using the system anywhere else: in an app, in Paper, in demo media |
| In the manifest | **no** | **yes**, `type: "skill"` |
| Ships | no — loads only in this repo | in the `ui` plugin, as `ui:<directory>` |
| Front-matter name | the directory name | the directory name |
| Examples | `add-component`, `review-library-code`, this one | `polish-interface`, `design-component`, `render-demo-media` |

The test for the product tier is "does it work outside this repo?" A skill
whose steps run `pnpm check:*` or edit `registry/` is authoring, however
useful it sounds; in an app it would send an agent to scripts that do not
exist.

Name the task as a verb and its object: `apply-effects`, not `effects`.
If two triggers lead to the same workflow, keep one skill and put optional
detail in a companion reference. A shipped name needs no `ui-`, `diorama-`
or `bydiorama-` prefix; the plugin supplies `ui:`.

Both tiers are loaded locally from `.claude/skills/`, so this repo dogfoods
the text it ships. Do not also install the `ui` plugin here: the same skills
would load twice, once as `apply-effects` and once as `ui:apply-effects`.

## The front-matter contract

```yaml
---
name: <kebab-case, matches the rule above>
description: <what it does AND when to use it — 150-500 chars>
---
```

**The description is the only thing an agent reads when deciding whether to
load the skill.** The body is read after that decision, never before. A
description that only says what the skill *is* will not fire when it is
needed, and the failure mode is silence — nothing errors, the skill simply
never loads. That is why the checker demands a trigger clause ("Use when …")
and a floor of 80 characters, and why the ceiling is 900: past that it has
stopped being a trigger and become the skill.

Write the trigger from the *user's* words, not the skill's internals: the
phrasings someone would actually type when they need it.

## Writing the body

- **Lead with the decision, not the background.** An agent reads to act.
- **Every rule earns its place by having cost something.** These skills exist
  to keep a defect from recurring; a rule nobody has ever broken is noise.
  Prefer a table of traps with the rule beside each one.
- **Prose is the floor, not the goal** (the ratchet rule in `add-component`).
  Before writing a rule here, ask whether it could be a type, a CI gate or a
  lint rule instead. If it could, do that and write one line here pointing at
  it.
- **Do not restate `CONVENTIONS.md`.** It is the binding rulebook; a skill
  that copies it will drift from it. Reference the rule and name the token.
- Keep `SKILL.md` under 12 KB (12288 bytes, `wc -c`). Lines are the wrong
  unit: long table rows cost the same as many short lines. A skill that
  needs more is two skills, or is documentation wearing a skill's front
  matter. Move per-step detail to a `reference/` file read on demand.
  `check:skills` enforces the limit; an oversize skill needs a declared
  exception in `scripts/validate-skills.mjs` with a byte ceiling and a reason.

## Steps

1. Decide the tier (the table above).
2. `registry/skills/<dir>/SKILL.md` with the front matter.
3. Product tier only: add a manifest item —
   ```json
   {
     "name": "<dir>",
     "type": "skill",
     "description": "Agent skill (the `ui` plugin): ...",
     "files": [{ "path": "registry/skills/<dir>/SKILL.md",
                 "target": "plugins/ui/skills/<dir>/SKILL.md" }],
     "status": "stable"
   }
   ```
   List only the SKILL.md; scripts and reference pages beside it travel with
   it. `pnpm registry:build` leaves skills out of the registry on purpose.
4. For a rename or merge, map each former manifest name directly to the
   surviving item in `renamed`, including any older aliases. This preserves
   ledger history, not slash-command aliases. Update invocations and paths.
5. Run `pnpm skills:build`, add a ledger entry with consumer migration steps,
   then run `pnpm site:data`, `pnpm check:skills` and `pnpm verify`.

## Traps

| Trap | Rule |
| --- | --- |
| Editing `.claude/skills/<name>/SKILL.md` | Generated. Edit `registry/skills/<dir>/SKILL.md` and rebuild |
| `type: "file"` for a skill | Use `type: "skill"`; skills ship through the plugin, not the registry or the CLI |
| A description that describes | It must *trigger*. "Use when …" is the load-bearing half |
| Copying a rule out of `CONVENTIONS.md` | Two copies drift; the skill loses and the reader believes it |
| Pointing a skill at files elsewhere in the repo | Folders get moved or ignored (`design/` left the repo and took the references with it). Keep reference scripts and pages BESIDE the `SKILL.md` (`scripts/`, `reference/`); `skills:build` copies them byte for byte, into the plugin too |
| A path that only works in this repo | A shipped skill runs from the plugin's cache. Write paths relative to the skill's own folder (`scripts/render.mjs`, `../build-demo-page/reference/…`), not `.claude/skills/…` or `registry/…` |
| A `bin/` folder or a `version` in the plugin | `bin/` makes claude.ai and Cowork refuse the plugin; a version stops installs following `main`. `check:skills` fails on both |
