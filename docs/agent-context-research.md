# Agent context research

Date: 2026-12-01. Status: research record. The plan that follows from it is
[`agent-context-plan.md`](agent-context-plan.md).

The question: how to make the design system cheap to load and usable by
models of different capability, from local models to frontier ones, and
whether Markdown patterns, structured data and a relations graph help.

Every repo number below has its command in [Measurements](#measurements).
Token figures are **estimates at four characters per token**; no tokenizer
for the tested models was available. Treat them as ±25%.

## Field evidence

One trial, run by the maintainer and inspected in Paper on 2026-12-01.

- **Setup.** LM Studio, a minimal harness, no system prompt, the Paper
  connector, and one Paper file whose design tokens were the only reference.
  No file from this repo was in context: no skills, no conventions, no
  component reference.
- **Task.** A to-do screen drawn in Paper.
- **Models.** Inkling 2 Mini and Bonsai 27B.
- **Cost.** The first prompt was over 17k tokens.

**Where the 17k went.** Not to the design system. The Paper file holds 27
colour tokens, about 250 tokens as CSS. The rest is the connector: it exposes
36 tools, and the six definitions inspected here average about 1.1 KB, which
extrapolates to roughly 10k tokens for the set; its instructions guide, which
the connector tells a model to load first, is about 4k more. Both figures are
estimates from character counts, and the write tools were not inspected, so
the split is approximate. The conclusion does not depend on it: this repo
contributed almost nothing to that prompt.

**What the two results show.**

| | Inkling 2 Mini | Bonsai 27B |
| --- | --- | --- |
| Accent | the system's `--ui-bg-accent`, with dark text on it | a green matching `--ui-intent-success-fg`, a status colour used as the brand accent |
| Surfaces and borders | bordered rows, selected tab on the sunken ground, control border on the field | plain list, little use of surface roles |
| States | unchecked and checked drawn differently | unchecked items carry a check mark too |
| Layout | fills the frame, ends in a progress bar | content stops halfway down the artboard |

Both invented their components: checkbox, field, tabs, icon button. Nothing
told them a checkbox box is 18px inside a 24px target, how tall a control
is, or which radius a field takes. The file carries **no spacing, radius,
type or control-size tokens**, though the system defines them (`--ui-space`,
`--ui-control`, `--ui-type`, `--ui-stroke` in `theme-zero.css`).

The Paper guide also pulls against a design system: it asks for a mood and a
5–6 colour palette before any drawing, and says a design should not look
"assembled from a component library". It does say to use tokens that exist.
A status colour promoted to accent is consistent with that guidance, though
this is an inference from one run.

**What this changes.** The token cost is the connector's, outside this repo.
The quality gap is ours: models had colours and nothing else. Anything added
must be small, because it sits on top of 17k.

## What the sources say

Confidence reflects how each source was read: **read** means the page was
fetched and its text checked; **snippet** means a search summary only.

| Finding | Source | Confidence |
| --- | --- | --- |
| Repository context files do not generally improve task success and raise inference cost by over 20%. Agents follow the instructions in them. Repository overviews do not help. They are useful for non-standard practices and specific tooling. Developer-written files gained about 4% on one benchmark; generated ones lost 0.5–2%. Removing a repo's other documentation made generated files helpful (+2.7%), which points at redundancy as the cause. | Gloaguen et al., *Evaluating AGENTS.md* (arXiv 2602.11988) | Read (v1 full text, v3 abstract) |
| Requiring structured output (JSON, XML, Markdown) substantially degrades reasoning and writing in open-weight models. Most of the loss comes from the format instruction in the prompt, before any decoder constraint. Recent closed models show little or no loss. Mitigation: reason freely first, format in a second pass. Effect size not in the abstract. | Lee et al., *The Format Tax* (arXiv 2604.03616) | Read (abstract only) |
| Constrained-decoding engines differ in which JSON Schema features they support; six were benchmarked on 10k real schemas. Per-engine results not in the abstract. | Geng et al., *JSONSchemaBench* (arXiv 2501.10868) | Read (abstract only) |
| A compact JSON alternative (TOON) cut tokens by up to 18% at about a 9-point accuracy cost in tool calling on five open-weight models. The format's own benchmark claims about 40% fewer tokens with equal accuracy. | arXiv 2605.29676; TOON project benchmarks | Snippet |
| Models read ASCII layouts far more reliably than they produce them. | *Learning to Draw ASCII Improves Spatial Reasoning* (arXiv 2604.14641) | Snippet |
| For front-end code changes, code input carries more precise information than image input. Image-only input forces a model to infer hierarchy, styles and layout. | *DesignBench* (arXiv 2506.06251); Figma2Code (via Design2Code search) | Snippet |
| Model performance degrades as input grows and as distractors are added, even with perfect retrieval. | Chroma, *Context Rot*; arXiv 2510.05381 | Snippet |
| Storybook MCP on one component library: 12.8% better code usage, 2.76x faster, 27% fewer tokens against a no-MCP baseline. No model, task count or scoring method published. Its docs tool returns props, the first three stories and an index of the rest. Its manifest is JSON generated by static analysis; the schema is declared unstable. | Storybook blog and docs | Read (vendor) |
| The shadcn MCP server works with any shadcn-compatible registry by requesting its index, with no extra work by the registry author. | shadcn registry MCP docs | Snippet |
| json-render constrains a model to a developer-defined catalog and emits a **flat** spec: a root key and an element map with children by id. It is a runtime renderer; a codegen package exists but its output is undocumented. A2UI uses a flat structure for the same reason. | vercel-labs/json-render README; A2UI v0.9 post | Read (README); snippet (A2UI) |
| OpenUI Lang reports about 52% fewer output tokens than two JSON UI formats across seven scenarios. | Thesys OpenUI README | Snippet (vendor) |
| 97% of `llms.txt` files received no requests in May 2026. Of the requests that occur, named AI tools are a minority, led by GPTBot and Claude Code. | Ahrefs study of 137k sites | Snippet |
| Skills load in three levels: metadata, body, bundled files. A bundled script's code never enters context; only its output does. | Anthropic engineering post and platform docs | Snippet |

PLAN.md already records a matching 2026-11-11 finding: per-page Markdown is
what agents request on hosted docs, and `llms.txt` is a small share.

## Not found

- No study comparing text wireframes or structural outlines with screenshots
  as input for UI generation.
- No evidence for or against a relations graph over a design system.
- No independent benchmark of a design-system MCP or of component "cards".
- No effect sizes for the format tax by model size.

These gaps are why the plan measures before it builds.

## Ideas, scrutinised

| Idea | Verdict | Why |
| --- | --- | --- |
| Short per-component cards, generated | Keep | Supported by the context-file study and context-rot work. A prototype card (lead, install, props as types, composition, three avoids) has a median of 1.1 KB against 8.5 KB for today's twin |
| Rules as checks, with the fix in the message | Keep, smaller than assumed | Partly done already: the literal-width message in `check-strokes` names the scale to use, while its dashed-line message only cites a section. 68 lines mention `CONVENTIONS §` or an ADR across 19 check scripts, comments and already-helpful messages included, so that is an upper bound |
| Markdown pattern records: intent, JSX skeleton, snippet | Keep, small | Only three blocks and one screen exist to generate from |
| ASCII wireframes | Optional, small | Models read them acceptably; no evidence they beat an outline. Earlier claim that models read them unreliably was too strong |
| Screenshots as instruction | Demote to verification | Structured input carries more for code tasks; text-only models cannot use them |
| JSON as the reading format | No | Keep JSON for tools and checks. Earlier claim that JSON doubles tokens was overstated |
| Inventing a compact format | No | The one independent result shows an accuracy cost |
| Constrained composition tree for small models | Late experiment only | The format tax falls on exactly the open-weight tier it was meant to help. If tried: flat element map, two passes |
| Relations graph | Derived edges only, plus a few authored | Unproven. `registryDependencies` (73 of 97 items) and the token-consumer check already hold the derived edges |
| Tiered docs per model | No | One generated set with progressive disclosure; the model's budget decides how far it reads |
| Shorter skills | Keep, gated | Four skills exceed the 200-line limit `create-skill` set, and no check enforced it (since replaced by a 12 KB limit in `check:skills`). The heavy context is also what produced the one good result, so each cut needs the eval |

## Measurements

Taken 2026-12-01 on branch `motion/adoption-followups`.

| What | Value | Command |
| --- | --- | --- |
| `AGENTS.md`, `CONVENTIONS.md` | 12,799 B, 27,516 B | `wc -c AGENTS.md CONVENTIONS.md` |
| Component Markdown twins | 69 files; min 1,982 B, median 8,453 B, max 18,281 B | `wc -c apps/site/dist/components/*.md \| sort -n` |
| `llms.txt`, `llms-full.txt` | 7,367 B, 618,538 B | `wc -c apps/site/dist/llms*.txt` |
| Registry items `r/*.json` | 89 files; median 25,901 B, max 112,237 B | `wc -c r/*.json \| sort -n` |
| Prop notes in the catalog | 109,597 B of the 618 KB | sum of `docs.props[*].notes` in `apps/site/src/data/catalog.generated.json` |
| Prototype card | median 1,141 B, p90 1,893 B, max 2,430 B (combobox); 86,066 B for all 69 | same file; lead + install line + `name = default: type` per prop + `composition` + first three `dont` |
| Skill bodies | 134,612 B across 12 `SKILL.md` | `wc -c registry/skills/*/SKILL.md` |
| Skills over 200 lines | design-component 412, add-component 266, polish-interface 248, build-demo-page 208 | `wc -l registry/skills/*/SKILL.md` |
| Skill descriptions | 178–216 characters each | front matter of each `SKILL.md` |
| Check-script lines citing a rule section | 68 across 19 scripts, comments included | `grep -c 'CONVENTIONS §\|ADR 00' scripts/check-*.mjs` |
| Pattern sources | 3 blocks, 1 screen | `ls registry/blocks registry/screens` |
| Items with `registryDependencies` | 73 of 97 | `ui.manifest.json` |

The dist figures come from a build already on disk; rebuild with
`pnpm site:build` before relying on them.

## Sources

- [Evaluating AGENTS.md (arXiv 2602.11988)](https://arxiv.org/abs/2602.11988)
- [The Format Tax (arXiv 2604.03616)](https://arxiv.org/abs/2604.03616)
- [JSONSchemaBench (arXiv 2501.10868)](https://arxiv.org/abs/2501.10868)
- [TOON and TRON against JSON in tool calling (arXiv 2605.29676)](https://arxiv.org/pdf/2605.29676)
- [Learning to Draw ASCII Improves Spatial Reasoning (arXiv 2604.14641)](https://arxiv.org/abs/2604.14641)
- [DesignBench (arXiv 2506.06251)](https://arxiv.org/html/2506.06251v1)
- [Design2Code (arXiv 2403.03163)](https://arxiv.org/abs/2403.03163)
- [Chroma: Context Rot](https://trychroma.com/research/context-rot)
- [Context length alone hurts performance (arXiv 2510.05381)](https://arxiv.org/html/2510.05381v1)
- [Storybook MCP for React](https://storybook.js.org/blog/storybook-mcp-for-react/)
- [Storybook MCP overview](https://storybook.js.org/docs/ai/mcp/overview)
- [shadcn registry MCP](https://ui.shadcn.com/docs/registry/mcp)
- [vercel-labs/json-render](https://github.com/vercel-labs/json-render)
- [A2UI v0.9](https://developers.googleblog.com/a2ui-v0-9-generative-ui/)
- [OpenUI README](https://raw.githubusercontent.com/thesysdev/openui/main/README.md)
- [Ahrefs llms.txt study](https://ahrefs.com/blog/llmstxt-study/)
- [Anthropic: Agent Skills](https://www.anthropic.com/engineering/equipping-agents-for-the-real-world-with-agent-skills)
