/**
 * `bydiorama-ui mcp`: a stdio MCP server, for models that reach the design
 * system only through MCP — a local model drawing in Paper has no shell and
 * no files (docs/agent-context-plan.md, Step 6, ADR 0031).
 *
 * Its tool definitions are paid on every request, on top of whatever other
 * servers the host runs, so there are three and their text is short. Results
 * are plain Markdown read from data generated in the repository
 * (`data/agent-context.generated.json`), so the server works offline and is
 * versioned with the CLI.
 *
 * Run in a project, or given one with `--project`, it answers for that
 * project: the values of its own theme stylesheet, edited or not, and a note
 * on each component it changed (ADR 0033). `ui_theme` swaps the theme for
 * the rest of the session, in memory. The server never writes to disk.
 *
 * No SDK: the CLI has no runtime dependencies, and the server needs only
 * newline-delimited JSON-RPC with `initialize`, `ping`, `tools/list` and
 * `tools/call`.
 */

import { existsSync, readFileSync } from "node:fs";
import { createInterface } from "node:readline";
import type { ProjectContext } from "./project.ts";
import { runUiTheme, themesIndex, themeView, withModified, withTheme } from "./theme-view.ts";

export interface ContextItem { name: string; title: string; category: string; lead: string; code: string; design: string }
/** A block or screen record (Step 4): intent, skeleton, snippet. The same Markdown serves both views. */
export interface ContextPattern { name: string; kind: "block" | "screen"; title: string; intent: string; markdown: string }
/** `icons` maps a griddy-icons export name to SVG a design tool pastes as it is. */
export interface ContextData {
  categories: string[]; foundations?: string; items: ContextItem[]; patterns?: ContextPattern[]; tokens: Record<string, string>;
  icons?: Record<string, string>; iconsNotice?: string;
  /** `ui_get effects` and `effects/<name>`: the list from `EFFECTS`, and each effect's code and drawing. */
  effects?: { index: string; views: Record<string, string> };
}

/**
 * What the server answers from: the generated data with the current theme's
 * values in it, and a line saying which theme that is. `ui_theme` replaces
 * both; `base` and `project` stay as read at start.
 */
export interface Session {
  base: ContextData;
  data: ContextData;
  /** The theme the answers use, as a phrase: "theme zero", "the hockney preset". */
  current: string;
  /** Lines the index prints under its opening, about the project. */
  context: string[];
  project?: ProjectContext;
}

export function createSession(base: ContextData, project?: ProjectContext | null): Session {
  if (!project) return { base, data: base, current: "theme zero", context: [] };
  const themed = project.theme ? withTheme(base, project.theme.text) : base;
  const changed = Object.keys(project.modified);
  const current = project.theme ? `this project's theme, ${project.theme.stylesheet} (${project.theme.source})` : "theme zero";
  return {
    base, project, current,
    data: withModified(themed, project.modified),
    context: [
      ...(project.theme ? [`Values are this project's own, read from ${project.theme.stylesheet} (${project.theme.source}, and the project's to edit): use them over any you remember.`] : []),
      ...(changed.length ? [`Changed in this project: ${changed.join(", ")}. Their pages name the files; where a file disagrees with its page, the file is right.`] : []),
      ...project.notes,
    ],
  };
}

const PROTOCOL_VERSIONS = ["2025-06-18", "2025-03-26", "2024-11-05"];

export const TOOLS = [
  {
    name: "ui_index",
    description: "Diorama UI design system. Call before drawing or coding any interface: lists its components and token groups.",
    inputSchema: { type: "object", properties: { query: { type: "string", description: "Optional word to filter by" } } },
  },
  {
    name: "ui_get",
    description: "Diorama UI components by name: parts, sizes, type and colour roles (view \"design\"), or props and example code (view \"code\"). Also tokens/space, patterns/stat-tiles, icons/Check, themes and effects.",
    inputSchema: {
      type: "object",
      properties: {
        names: { type: "array", items: { type: "string" } },
        view: { type: "string", enum: ["design", "code"] },
      },
      required: ["names"],
    },
  },
  {
    name: "ui_theme",
    description: "Use a Diorama UI theme for this session: a preset (ui_get themes) with any seed fields changed. Returns its values, a design tool's tokens (format \"tokens\") or the seed for code (\"seed\").",
    inputSchema: {
      type: "object",
      properties: {
        preset: { type: "string" },
        seed: { type: "object", description: "colors, dark, neutrals, typography (fontDisplay, fontBody), shape (controlShape, shadow, radiusPx), chrome" },
        format: { type: "string", enum: ["summary", "tokens", "seed"] },
      },
    },
  },
] as const;

/**
 * The opening lines counter a host whose own guidance asks for a fresh
 * palette. Paper's guide asks for a mood, palette and type brief "unless the
 * prompt already specifies a design system in great detail"; the first
 * Inkling 2 Mini run spent four paragraphs deciding whether that applied.
 *
 * The skip was obeyed, and it was the only rule that said it outranks the
 * tool. On a landing-page hero the same model kept the rest of Paper's
 * style advice against the foundations it had read: tracked capitals on
 * three labels, "one brand moment" as an accent-coloured headline word, a
 * glow behind the product card and a heavier shadow than the Card's
 * (bydiorama/ui-evals, results/2026-12-02-step-6.md, run 4). So the line
 * now names those too.
 *
 * Haiku 5.5 drew a hero with every colour typed as the hex its token holds
 * and the text in Inter: on the system by eye, bound to nothing, so a theme
 * change would leave it behind (bydiorama/ui-evals,
 * results/2026-12-04-step-6-hero.md). Only "take every colour from a token"
 * was said, which a typed value seems to satisfy.
 */
const INDEX_HEAD = "A design system applies here. Use its components and tokens; do not invent a palette, typeface, sizes or components it already has. Before drawing or coding a component, call ui_get with its name.\nThis is a design system given in detail: skip any mood, palette or type brief a design tool asks for, and say only what you will lay out. Draw with references to the file's tokens, var(--ui-text-primary) and var(--ui-font-body), never the value one holds: a typed value looks the same and stops following the theme. Where the tool's style advice differs, these rules win: labels and eyebrows in sentence case, emphasis by size and weight rather than an accent-coloured word, and a glow, gradient or shadow only where a component's or an effect's view draws one. When the brief names a brand or a look, apply a preset with ui_theme (ui_get themes) rather than choosing colours yourself.";

/**
 * How a screen is put together, where no component decides it. Each line
 * answers a note on the Inkling 2 Mini to-do run: done tasks listed above
 * open ones, a side column spread down the page's height to fill it, and
 * rules drawn between list rows (bydiorama/ui-evals, results/2026-12-02-step-6.md).
 *
 * The hero line: a pattern's reference site measured its heading at about
 * 78px and its line box at 132px, and Inkling 2 Mini argued 48px against
 * them 45 times without drawing again. A hero that kept to the scale and
 * added nothing in its place read as plain to the tester, so the line says
 * where a hero's weight comes from instead (bydiorama/ui-evals,
 * results/2026-12-04-step-6-hero.md, runs 5 and Haiku 5.5).
 *
 * "Pin its last item to the foot": a hero drawn for the library's own
 * homepage kept every value on the scale and was sent back as unevenly
 * spaced. Its copy column was set to space-between at the product's height,
 * which pushed a line of proof about 200px below the actions. The rule had
 * been read, and pinning one item was not seen as spreading
 * (bydiorama/ui-evals, results/2026-12-05-homepage-heroes.md). How a hero's
 * copy sits beside its product is a pattern's to say (bydiorama/ui-patterns),
 * not this section's.
 */
const COMPOSITION = "## Composition\n- Order a list by what the reader acts on next: open items above done ones.\n- Let content end where it ends: do not stretch a column to the page's height, spread its items apart to fill it or pin its last item to the foot.\n- Space separates the rows of a list; draw a rule only where a component's own design has one.\n- A hero's headline takes the largest type size, --ui-text-display-lg; a larger heading in a reference maps to it. The hero stands out by what it shows instead: the product drawn large from its components, and one effect where the eye lands (ink on the headline, sheen on the primary action).";

/**
 * The words a model reaches for when it does not know a component's name.
 * On a landing-page hero the model fetched Button, Card, Checkbox and
 * SiteHeader, which it could name, and drew what it called a "tag chip" and
 * a "progress bar" by hand: 11px tags in the wrong fill and a 4px bar
 * (bydiorama/ui-evals, results/2026-12-02-step-6.md, run 4). The index
 * matches these words and shows them beside the names.
 */
export const ALIASES: Readonly<Record<string, readonly string[]>> = {
  badge: ["chip", "tag", "status label"],
  banner: ["alert", "callout", "notice"],
  combobox: ["autocomplete"],
  "empty-state": ["zero state", "blank state"],
  input: ["text field"],
  menu: ["dropdown menu"],
  meter: ["gauge"],
  modal: ["dialog"],
  progress: ["progress bar"],
  select: ["dropdown"],
  sheet: ["side panel"],
  "site-header": ["navbar", "top bar"],
  skeleton: ["loading placeholder"],
  "stat-tiles": ["KPI", "metric"],
  switch: ["toggle"],
  toast: ["notification", "snackbar"],
};

const firstSentence = (text: string) => text.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? text;
const named = (name: string) => (ALIASES[name] ? `${name} (${ALIASES[name]!.join(", ")})` : name);

export function index(data: ContextData, query?: string, context: readonly string[] = []): string {
  const word = query?.trim().toLowerCase();
  const matches = (item: ContextItem) => !word || [item.name, item.title, item.lead, item.category, ...(ALIASES[item.name] ?? [])].some((text) => text.toLowerCase().includes(word));
  const sections = data.categories
    .map((category) => [category, data.items.filter((item) => item.category === category && matches(item))] as const)
    .filter(([, items]) => items.length > 0)
    .map(([category, items]) => `## ${category}\n${items.map((item) => `- ${named(item.name)}: ${item.lead}`).join("\n")}`);
  const patterns = (data.patterns ?? []).filter((pattern) => !word || [pattern.name, pattern.title, pattern.intent].some((text) => text.toLowerCase().includes(word)));
  const patternList = patterns.length ? [`## Patterns\nWhole blocks and screens built from the components.\n${patterns.map((pattern) => `- patterns/${pattern.name}: ${firstSentence(pattern.intent)}`).join("\n")}`] : [];
  const tokens = `## Tokens\n${Object.keys(data.tokens).map((group) => `tokens/${group}`).join(", ")}\n\n## Themes and effects\nthemes: presets a brand starts from (ui_theme applies one). effects: glass, grain, sheen and others, and where each goes.`;
  // No match is not a dead end: with only "No component matches", the first
  // Inkling run picked its components from memory.
  const names = data.items.map((item) => named(item.name)).join(", ");
  const found = sections.length || patternList.length ? [...sections, ...patternList]
    : [`No component matches "${query}". Compose it from these components; ui_get any of them:\n${names}`];
  // Foundations and composition come first and survive a filter: every drawing needs them.
  const foundations = data.foundations ? [data.foundations.trimEnd()] : [];
  return [INDEX_HEAD, ...(context.length ? [context.join("\n")] : []), ...foundations, COMPOSITION, ...found, tokens].join("\n\n") + "\n";
}

export function get(data: ContextData, names: readonly string[], view: "design" | "code" = "design", current = "theme zero"): { text: string; isError: boolean } {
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
      // The hero run fetched Check, then drew ArrowRight and Plus from memory;
      // its plus came out as a T (bydiorama/ui-evals, 2026-12-02-step-6.md, run 4).
      if (name === "icons" || name === "icons/") { parts.push(`# Icons\n\nThe glyphs served for drawing: ui_get icons/<Name> gives one as SVG. Fetch every glyph the drawing needs now, in one call (names ["icons/Plus", "icons/ArrowRight"]): a glyph typed from memory is never the same path. In code, import any griddy-icons export by name; this list is not the whole set. ${data.iconsNotice ?? ""}\n\n${Object.keys(icons).join(", ")}\n`); continue; }
    } else if (name === "themes" || name.startsWith("themes/")) {
      const found = name.startsWith("themes/") ? themeView(name.slice("themes/".length)) : themesIndex(current);
      if (found) { parts.push(found); continue; }
    } else if (name === "effects" || name.startsWith("effects/")) {
      const effects = data.effects;
      const found = !effects ? undefined : name.startsWith("effects/") ? effects.views[name.slice("effects/".length)] : effects.index;
      if (found) { parts.push(found); continue; }
    } else if (name.startsWith("patterns/")) {
      const pattern = data.patterns?.find((entry) => entry.name === name.slice("patterns/".length));
      if (pattern) { parts.push(pattern.markdown); continue; }
    } else {
      const item = data.items.find((entry) => entry.name === name || entry.title.toLowerCase() === name);
      if (item) { parts.push(view === "code" ? item.code : item.design); continue; }
    }
    missing++;
    const alias = Object.keys(ALIASES).find((key) => ALIASES[key]!.some((word) => word.toLowerCase() === name));
    parts.push(alias ? `"${raw}" is called ${alias} here: ui_get "${alias}".\n` : `"${raw}" is not a Diorama UI component, pattern, token group, theme or effect. Call ui_index for the names.\n`);
  }
  return { text: parts.join("\n---\n\n"), isError: missing === names.length };
}

type Message = { jsonrpc?: string; id?: string | number | null; method?: string; params?: Record<string, unknown> };

/**
 * One JSON-RPC message in, at most one out. Testable: the only state is the
 * session, which `ui_theme` updates. Given bare data, it answers for theme
 * zero with a session of its own.
 */
export function handle(message: Message, sessionOrData: Session | ContextData, version: string): object | null {
  const session = "base" in sessionOrData ? sessionOrData : createSession(sessionOrData);
  const data = session.data;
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
      if (params.name === "ui_index") return text(index(data, typeof args.query === "string" ? args.query : undefined, session.context));
      if (params.name === "ui_get") {
        const names = Array.isArray(args.names) ? args.names.filter((n): n is string => typeof n === "string")
          : typeof args.names === "string" ? [args.names] : [];
        if (!names.length) return text("Pass names, such as [\"button\", \"tokens/space\"]. Call ui_index for the list.", true);
        const result = get(data, names, args.view === "code" ? "code" : "design", session.current);
        return text(result.text, result.isError);
      }
      if (params.name === "ui_theme") {
        const result = runUiTheme(args);
        if (result.theme) {
          session.data = withModified(withTheme(session.base, result.theme), session.project?.modified ?? {});
          session.current = result.label!;
          session.context = [
            `Values are ${result.label}'s, applied with ui_theme in this session.${session.project?.theme ? ` The project's own stylesheet, ${session.project.theme.stylesheet}, is unchanged.` : ""}`,
            ...session.context.filter((line) => !line.startsWith("Values are")),
          ];
        }
        return text(result.text, result.isError);
      }
      return fail(-32602, `Unknown tool: ${String(params.name)}`);
    }
    default:
      return fail(-32601, `Method not found: ${String(method)}`);
  }
}

/** The generated data, from a checkout (`src/`) or the published package (`dist/cli/src/`). */
export function readContextData(): ContextData {
  for (const relative of ["../data/agent-context.generated.json", "../../../data/agent-context.generated.json"]) {
    const url = new URL(relative, import.meta.url);
    if (existsSync(url)) return JSON.parse(readFileSync(url, "utf8")) as ContextData;
  }
  throw new Error("agent-context.generated.json is missing; run `pnpm agent-context` in the bydiorama/ui checkout.");
}

/** Serve over stdin/stdout until stdin closes. Logs go to stderr only. */
export function serve(session: Session, version: string): Promise<void> {
  const lines = createInterface({ input: process.stdin });
  lines.on("line", (line) => {
    if (!line.trim()) return;
    let message: Message;
    try { message = JSON.parse(line) as Message; } catch {
      process.stdout.write(`${JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } })}\n`);
      return;
    }
    const response = handle(message, session, version);
    if (response) process.stdout.write(`${JSON.stringify(response)}\n`);
  });
  return new Promise((resolve) => lines.on("close", resolve));
}
