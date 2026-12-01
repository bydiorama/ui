import type { APIRoute } from "astro";
import { patterns } from "../../lib/patterns";
export function getStaticPaths() { return patterns.map(record => ({ params: { name: record.name }, props: { record } })); }
export const GET: APIRoute = ({ props }) => new Response(props.record.markdown, { headers: { "Content-Type": "text/markdown; charset=utf-8" } });
