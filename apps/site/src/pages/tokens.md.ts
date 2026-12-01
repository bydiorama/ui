import type { APIRoute } from "astro";
import { COLOUR_ROLES } from "@bydiorama/tokens";
import themeCss from "../../../../registry/themes/theme-zero/theme-zero.css?raw";
import { readTheme, tokenReference } from "../../../../scripts/lib/agent-context.mjs";

// The token reference for agents (docs/agent-context-plan.md, Step 6): the
// same foundations and groups the MCP server returns, for a harness that
// reads URLs instead.
export const GET: APIRoute = () => new Response(tokenReference(readTheme(themeCss), COLOUR_ROLES), { headers: { "Content-Type": "text/markdown; charset=utf-8" } });
