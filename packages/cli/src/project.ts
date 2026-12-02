/**
 * The project the MCP server answers for (ADR 0033): its theme stylesheet and
 * the components it has changed. Read once, at start, and never written.
 *
 * Once installed, the system is source in the consumer's project, which they
 * may adapt (ADR 0001). An edited stylesheet is what their app renders, so
 * its values are what a model draws with; a component they changed may no longer match the shipped
 * description, so its views say so and name the file.
 */

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { hashContent } from "./hash.ts";
import { findAtAliasBase, resolveTargetPath } from "./target-path.ts";
import { readTheme, type ThemeText } from "./theme-text.ts";

export interface ProjectContext {
  root: string;
  /** The theme the project imports, parsed, and where it came from. */
  theme?: { stylesheet: string; source: string; text: ThemeText };
  /** Registry item → its files (relative to the root) that differ from what was locked, or were forked. */
  modified: Record<string, string[]>;
  /** What could not be read, said once at the top of the index. */
  notes: string[];
}

const readJson = (path: string): Record<string, unknown> | null => {
  if (!existsSync(path)) return null;
  try { return JSON.parse(readFileSync(path, "utf8")) as Record<string, unknown>; } catch { return null; }
};

/** Aliases and the `@/` base, from ui.config.json or a shadcn components.json with a tsconfig `@/*` path. */
function aliasesOf(root: string): { aliases: Record<string, string>; base: string } | null {
  const own = readJson(join(root, "ui.config.json"));
  if (own && typeof own.sourceRoot === "string" && own.aliases && typeof own.aliases === "object") {
    return { aliases: own.aliases as Record<string, string>, base: own.sourceRoot };
  }
  const legacy = readJson(join(root, "components.json"));
  const tsconfig = readJson(join(root, "tsconfig.json"));
  const base = findAtAliasBase((tsconfig?.compilerOptions as { paths?: Record<string, string[]> } | undefined)?.paths);
  return legacy?.aliases && base ? { aliases: legacy.aliases as Record<string, string>, base } : null;
}

/**
 * The project at `root`, or null when nothing there says it uses the system
 * (no ui.config.json, ui.lock.json or components.json): the server then
 * answers for theme zero, as before.
 */
export function readProject(root: string): ProjectContext | null {
  const config = readJson(join(root, "ui.config.json"));
  const lock = readJson(join(root, "ui.lock.json"));
  if (!config && !lock && !existsSync(join(root, "components.json"))) return null;
  const project: ProjectContext = { root, modified: {}, notes: [] };
  const paths = aliasesOf(root);
  const resolveTarget = (target: string) => {
    try { return paths ? resolveTargetPath(target, paths.aliases, paths.base) : null; } catch { return null; }
  };
  const items = (lock?.items ?? {}) as Record<string, { files?: Record<string, string>; forked?: Record<string, string> }>;

  // The stylesheet: the one `theme` recorded, else the installed theme zero.
  const recorded = config?.theme as { stylesheet?: unknown; preset?: unknown; seed?: unknown } | undefined;
  let stylesheet: string | null = null;
  let source = "";
  if (recorded && typeof recorded.stylesheet === "string") {
    stylesheet = recorded.stylesheet;
    source = typeof recorded.preset === "string" ? `generated from the ${recorded.preset} preset` : typeof recorded.seed === "string" ? `generated from ${recorded.seed}` : "recorded in ui.config.json";
  } else {
    const target = Object.keys(items["theme-zero-css"]?.files ?? {}).find((name) => name.endsWith(".css"));
    stylesheet = target ? resolveTarget(target) : null;
    source = "theme zero, as installed";
  }
  if (stylesheet) {
    const path = join(root, stylesheet);
    if (!existsSync(path)) project.notes.push(`The theme stylesheet ${stylesheet} is missing, so values are theme zero's.`);
    else {
      try {
        project.theme = { stylesheet, source, text: readTheme(readFileSync(path, "utf8")) };
      } catch (error) {
        project.notes.push(`${stylesheet} could not be read as a theme (${(error as Error).message}), so values are theme zero's.`);
      }
    }
  } else {
    project.notes.push("No theme stylesheet is recorded or installed, so values are theme zero's. `npx @bydiorama/ui theme --preset <name> --out <css>` writes and records one.");
  }

  // Components whose files are not what was locked: edited, forked or removed.
  for (const [name, item] of Object.entries(items)) {
    if (name === "theme-zero-css") continue;
    const changed: string[] = [];
    for (const [target, locked] of Object.entries(item.files ?? {})) {
      const path = resolveTarget(target);
      if (!path) continue;
      const full = join(root, path);
      const forked = item.forked && Object.hasOwn(item.forked, target);
      if (forked || !existsSync(full) || hashContent(readFileSync(full, "utf8")) !== locked) changed.push(path);
    }
    if (changed.length) project.modified[name] = changed;
  }
  return project;
}
