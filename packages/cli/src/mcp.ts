/**
 * `bydiorama-ui mcp`: a stdio MCP server with two tools, for models that
 * reach the design system only through MCP — a local model drawing in Paper
 * has no shell and no files (docs/agent-context-plan.md, Step 6, ADR 0031).
 *
 * Its tool definitions are paid on every request, on top of whatever other
 * servers the host runs, so there are two and their text is short. Results
 * are plain Markdown read from data generated in the repository
 * (`data/agent-context.generated.json`), so the server works offline and is
 * versioned with the CLI.
 *
 * No SDK: the CLI has no runtime dependencies, and the server needs only
 * newline-delimited JSON-RPC with `initialize`, `ping`, `tools/list` and
 * `tools/call`.
 */

import { existsSync, readFileSync } from "node:fs";
import { createInterface } from "node:readline";

export interface ContextItem { name: string; title: string; category: string; lead: string; code: string; design: string }
/** A block or screen record (Step 4): intent, skeleton, snippet. The same Markdown serves both views. */
export interface ContextPattern { name: string; kind: "block" | "screen"; title: string; intent: string; markdown: string }
/** `icons` maps a griddy-icons export name to SVG a design tool pastes as it is. */
export interface ContextData { categories: string[]; foundations?: string; items: ContextItem[]; patterns?: ContextPattern[]; tokens: Record<string, string>; icons?: Record<string, string>; iconsNotice?: string }

const PROTOCOL_VERSIONS = ["2025-06-18", "2025-03-26", "2024-11-05"];

export const TOOLS = [
  {
    name: "ui_index",
    description: "Diorama UI design system. Call before drawing or coding any interface: lists its components and token groups.",
    inputSchema: { type: "object", properties: { query: { type: "string", description: "Optional word to filter by" } } },
  },
  {
    name: "ui_get",
    description: "Diorama UI components by name: parts, sizes, type and colour roles (view \"design\"), or props and example code (view \"code\"). Also token groups (tokens/space), patterns (patterns/stat-tiles) and icon SVG (icons/Check).",
    inputSchema: {
      type: "object",
      properties: {
        names: { type: "array", items: { type: "string" } },
        view: { type: "string", enum: ["design", "code"] },
      },
      required: ["names"],
    },
  },
] as const;

/**
 * The opening lines counter a host whose own guidance asks for a fresh
 * palette. Paper's guide asks for a mood, palette and type brief "unless the
 * prompt already specifies a design system in great detail"; the first
 * Inkling 2 Mini run spent four paragraphs deciding whether that applied.
 */
const INDEX_HEAD = "A design system applies here. Use its components and tokens; do not invent a palette, typeface, sizes or components it already has. Before drawing or coding a component, call ui_get with its name.\nThis is a design system given in detail: skip any mood, palette or type brief a design tool asks for, and say only what you will lay out.";

const firstSentence = (text: string) => text.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? text;

export function index(data: ContextData, query?: string): string {
  const word = query?.trim().toLowerCase();
  const matches = (item: ContextItem) => !word || [item.name, item.title, item.lead, item.category].some((text) => text.toLowerCase().includes(word));
  const sections = data.categories
    .map((category) => [category, data.items.filter((item) => item.category === category && matches(item))] as const)
    .filter(([, items]) => items.length > 0)
    .map(([category, items]) => `## ${category}\n${items.map((item) => `- ${item.name}: ${item.lead}`).join("\n")}`);
  const patterns = (data.patterns ?? []).filter((pattern) => !word || [pattern.name, pattern.title, pattern.intent].some((text) => text.toLowerCase().includes(word)));
  const patternList = patterns.length ? [`## Patterns\nWhole blocks and screens built from the components.\n${patterns.map((pattern) => `- patterns/${pattern.name}: ${firstSentence(pattern.intent)}`).join("\n")}`] : [];
  const tokens = `## Tokens\n${Object.keys(data.tokens).map((group) => `tokens/${group}`).join(", ")}`;
  // No match is not a dead end: with only "No component matches", the first
  // Inkling run picked its components from memory.
  const names = data.items.map((item) => item.name).join(", ");
  const found = sections.length || patternList.length ? [...sections, ...patternList]
    : [`No component matches "${query}". Compose it from these components; ui_get any of them:\n${names}`];
  // Foundations come first and survive a filter: every drawing needs them.
  const foundations = data.foundations ? [data.foundations.trimEnd()] : [];
  return [INDEX_HEAD, ...foundations, ...found, tokens].join("\n\n") + "\n";
}

export function get(data: ContextData, names: readonly string[], view: "design" | "code" = "design"): { text: string; isError: boolean } {
  const parts: string[] = [];
  let missing = 0;
  for (const raw of names) {
    const name = raw.trim().toLowerCase();
    if (name.startsWith("tokens/")) {
      const group = data.tokens[name.slice("tokens/".length)];
      if (group) { parts.push(group); continue; }
    } else if (name === "icons" || name.startsWith("icons/")) {
      const icons = data.icons ?? {};
      const wanted = name.slice("icons/".length);
      const found = Object.keys(icons).find((key) => key.toLowerCase() === wanted);
      if (found) { parts.push(`# Icon: ${found}\n\nPaste as it is. Keep the viewBox; set width and height to the slot (16px in a control); change the fill token to the ink for the surface.\n\n${icons[found]}\n`); continue; }
      if (name === "icons" || name === "icons/") { parts.push(`# Icons\n\nui_get icons/<Name> for one glyph's SVG. ${data.iconsNotice ?? ""}\n\n${Object.keys(icons).join(", ")}\n`); continue; }
    } else if (name.startsWith("patterns/")) {
      const pattern = data.patterns?.find((entry) => entry.name === name.slice("patterns/".length));
      if (pattern) { parts.push(pattern.markdown); continue; }
    } else {
      const item = data.items.find((entry) => entry.name === name || entry.title.toLowerCase() === name);
      if (item) { parts.push(view === "code" ? item.code : item.design); continue; }
    }
    missing++;
    parts.push(`"${raw}" is not a Diorama UI component, pattern or token group. Call ui_index for the names.\n`);
  }
  return { text: parts.join("\n---\n\n"), isError: missing === names.length };
}

type Message = { jsonrpc?: string; id?: string | number | null; method?: string; params?: Record<string, unknown> };

/** One JSON-RPC message in, at most one out. Pure, so it is testable. */
export function handle(message: Message, data: ContextData, version: string): object | null {
  const { id, method, params = {} } = message;
  if (id === undefined || id === null) return null; // a notification
  const reply = (result: object) => ({ jsonrpc: "2.0", id, result });
  const fail = (code: number, text: string) => ({ jsonrpc: "2.0", id, error: { code, message: text } });
  switch (method) {
    case "initialize": {
      const asked = typeof params.protocolVersion === "string" ? params.protocolVersion : "";
      return reply({
        protocolVersion: PROTOCOL_VERSIONS.includes(asked) ? asked : PROTOCOL_VERSIONS[0],
        capabilities: { tools: {} },
        serverInfo: { name: "diorama-ui", version },
      });
    }
    case "ping":
      return reply({});
    case "tools/list":
      return reply({ tools: TOOLS });
    case "tools/call": {
      const args = (params.arguments ?? {}) as Record<string, unknown>;
      const text = (body: string, isError = false) => reply({ content: [{ type: "text", text: body }], isError });
      if (params.name === "ui_index") return text(index(data, typeof args.query === "string" ? args.query : undefined));
      if (params.name === "ui_get") {
        const names = Array.isArray(args.names) ? args.names.filter((n): n is string => typeof n === "string")
          : typeof args.names === "string" ? [args.names] : [];
        if (!names.length) return text("Pass names, such as [\"button\", \"tokens/space\"]. Call ui_index for the list.", true);
        const result = get(data, names, args.view === "code" ? "code" : "design");
        return text(result.text, result.isError);
      }
      return fail(-32602, `Unknown tool: ${String(params.name)}`);
    }
    default:
      return fail(-32601, `Method not found: ${String(method)}`);
  }
}

/** The generated data, from a checkout (`src/`) or the published package (`dist/src/`). */
export function readContextData(): ContextData {
  for (const relative of ["../data/agent-context.generated.json", "../../data/agent-context.generated.json"]) {
    const url = new URL(relative, import.meta.url);
    if (existsSync(url)) return JSON.parse(readFileSync(url, "utf8")) as ContextData;
  }
  throw new Error("agent-context.generated.json is missing; run `pnpm agent-context` in the bydiorama/ui checkout.");
}

/** Serve over stdin/stdout until stdin closes. Logs go to stderr only. */
export function serve(data: ContextData, version: string): Promise<void> {
  const lines = createInterface({ input: process.stdin });
  lines.on("line", (line) => {
    if (!line.trim()) return;
    let message: Message;
    try { message = JSON.parse(line) as Message; } catch {
      process.stdout.write(`${JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } })}\n`);
      return;
    }
    const response = handle(message, data, version);
    if (response) process.stdout.write(`${JSON.stringify(response)}\n`);
  });
  return new Promise((resolve) => lines.on("close", resolve));
}
