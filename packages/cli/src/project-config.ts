import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { findAtAliasBase } from "./target-path.ts";

export const DEFAULT_REGISTRY = "https://raw.githubusercontent.com/bydiorama/ui/main/r/{name}.json";
export interface ProjectConfig {
  sourceRoot: string;
  aliases: Record<string, string>;
  registries: Record<string, string>;
  theme?: ProjectTheme;
}

/**
 * The project's theme (ADR 0033): the stylesheet it imports, and what that
 * stylesheet was generated from. `theme` writes it with the stylesheet. The
 * stylesheet is the truth — the consumer may edit it — and `preset`/`seed`
 * are where it came from.
 */
export interface ProjectTheme {
  stylesheet: string;
  preset?: string;
  seed?: string;
}

function readTheme(value: unknown): ProjectTheme | undefined {
  if (!value || typeof value !== "object") return undefined;
  const theme = value as Record<string, unknown>;
  if (typeof theme.stylesheet !== "string") return undefined;
  return {
    stylesheet: theme.stylesheet,
    ...(typeof theme.preset === "string" ? { preset: theme.preset } : {}),
    ...(typeof theme.seed === "string" ? { seed: theme.seed } : {}),
  };
}

/** The theme ui.config.json records, or null when there is no config or no theme. Never throws on a missing file. */
export async function readProjectTheme(cwd: string): Promise<ProjectTheme | null> {
  return readTheme((await readJson(join(cwd, "ui.config.json")))?.theme) ?? null;
}

/**
 * Records the theme in ui.config.json, keeping every other field and its
 * order. Returns false when the project has no ui.config.json (it was never
 * `init`-ed): the stylesheet is still written, and nothing else is created.
 */
export async function writeProjectTheme(cwd: string, theme: ProjectTheme): Promise<boolean> {
  const path = join(cwd, "ui.config.json");
  const own = await readJson(path);
  if (!own) return false;
  await writeFile(path, JSON.stringify({ ...own, theme }, null, 2) + "\n", "utf8");
  return true;
}

async function readJson(path: string): Promise<Record<string, unknown> | null> {
  try { return JSON.parse(await readFile(path, "utf8")) as Record<string, unknown>; }
  catch (error) { if ((error as NodeJS.ErrnoException).code === "ENOENT") return null; throw error; }
}

function validateSourceRoot(value: string) {
  if (/^[\\/]|^[A-Za-z]:|(?:^|[\\/])\.\.(?:[\\/]|$)/.test(value)) throw Error("sourceRoot must be a relative directory inside your project.");
  return value.replace(/^\.\//, "").replace(/\/$/, "") || ".";
}

async function sourceRoot(cwd: string): Promise<string> {
  const config = await readJson(join(cwd, "tsconfig.json"));
  const compiler = config?.compilerOptions as { paths?: Record<string, string[]> } | undefined;
  const base = findAtAliasBase(compiler?.paths);
  if (!base) throw Error('No "@/*" path in tsconfig.json. Run init with --src <source-directory>, and configure the same alias in your app.');
  return validateSourceRoot(base);
}

export async function readProjectConfig(cwd: string): Promise<ProjectConfig> {
  const own = await readJson(join(cwd, "ui.config.json"));
  if (own) {
    if (own.version !== 1 || typeof own.sourceRoot !== "string" || !own.aliases || typeof own.aliases !== "object") throw Error("Invalid ui.config.json. Expected version, sourceRoot and aliases from bydiorama-ui init.");
    const theme = readTheme(own.theme);
    return { sourceRoot: validateSourceRoot(own.sourceRoot), aliases: own.aliases as Record<string, string>, registries: { "@bydiorama": DEFAULT_REGISTRY, ...(own.registries as Record<string, string> | undefined) }, ...(theme ? { theme } : {}) };
  }
  const legacy = await readJson(join(cwd, "components.json"));
  if (!legacy?.aliases) throw Error("Run bydiorama-ui init first, or supply an existing shadcn components.json.");
  return { sourceRoot: await sourceRoot(cwd), aliases: legacy.aliases as Record<string, string>, registries: { "@bydiorama": DEFAULT_REGISTRY, ...(legacy.registries as Record<string, string> | undefined) } };
}

/** Creates only the owned config. Existing app configuration and source stay intact. */
export async function initProject(cwd: string, src?: string): Promise<{ created: boolean; config: ProjectConfig }> {
  if (await readJson(join(cwd, "ui.config.json"))) return { created: false, config: await readProjectConfig(cwd) };
  const legacy = await readJson(join(cwd, "components.json"));
  const config: ProjectConfig = {
    sourceRoot: src !== undefined ? validateSourceRoot(src) : await sourceRoot(cwd),
    aliases: { ui: "@/ui", lib: "@/lib", hooks: "@/hooks", styles: "@/styles", ...(legacy?.aliases as Record<string, string> | undefined) },
    registries: { "@bydiorama": DEFAULT_REGISTRY, ...(legacy?.registries as Record<string, string> | undefined) },
  };
  try { await writeFile(join(cwd, "ui.config.json"), JSON.stringify({ version: 1, ...config }, null, 2) + "\n", { flag: "wx" }); }
  catch (error) { if ((error as NodeJS.ErrnoException).code === "EEXIST") return { created: false, config: await readProjectConfig(cwd) }; throw error; }
  return { created: true, config };
}
