import type { APIRoute } from "astro";

// The DTCG 2025.10 token files (ADR 0032), served as they are checked in:
// /tokens/base.tokens.json, light, dark and theme-zero.resolver.json. A design
// tool imports these; `pnpm check:dtcg` keeps them equal to the emitter.
const files = import.meta.glob<string>("../../../../../packages/tokens/dtcg/theme-zero/*.json", { eager: true, query: "?raw", import: "default" });
const byName = Object.fromEntries(Object.entries(files).map(([path, content]) => [path.split("/").at(-1)!.replace(/\.json$/, ""), content]));
export function getStaticPaths() { return Object.keys(byName).map(file => ({ params: { file } })); }
export const GET: APIRoute = ({ params }) => new Response(byName[params.file!], { headers: { "Content-Type": "application/json; charset=utf-8", "Access-Control-Allow-Origin": "*" } });
