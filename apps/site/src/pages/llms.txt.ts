import type { APIRoute } from "astro";
import { catalog } from "../lib/catalog";
import { patterns } from "../lib/patterns";
export const GET: APIRoute = () => new Response([
  "# Diorama UI", "", "React components distributed as source. Keep design decisions explicit, use semantic tokens, and own the code you install.",
  "", "Each component below links its card: install line, props, composition, what to avoid and one example. Read the cards you need. Each card links the full reference; open it only for a component you are stuck on.",
  "", "## Start here", "- [Getting started](/docs/)", "- [Working with agents](/docs/agents/)", "- [Motion levels](/docs/motion/)",
  "- [Tokens](/tokens.md): the typeface, the size scales, what each colour is for and the ink on each fill, then every token's value. Read it before drawing or styling anything.",
  "- [Token files](/tokens/theme-zero.resolver.json): the same tokens as DTCG 2025.10 JSON for a design tool or token pipeline: base.tokens.json, light.tokens.json and dark.tokens.json, joined by the resolver.",
  "- [Complete component reference](/llms-full.txt): every full reference in one file, several hundred KB. For search and offline use, not for loading whole.",
  "", "## Components", ...catalog.items.map(item => `- [${item.title}](/components/${item.name}.card.md): ${item.lead}`),
  "", "## Patterns", "How blocks and screens put components together: intent, a JSX skeleton, a snippet and a reference render.",
  ...patterns.map(record => `- [${record.title}](/patterns/${record.name}.md) (${record.kind}): ${record.intent.split(/(?<=\.)\s/)[0]}`),
].join("\n"), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
