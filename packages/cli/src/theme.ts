/**
 * `theme`: a brand seed → the installable stylesheet, the same file
 * `theme-zero.css` is for Diorama's own theme.
 *
 * Before this existed every brand-themed app hand-wrote a script that
 * imported `../ui/packages/tokens/src/index.ts` by path and called
 * `resolveThemePair` + `toTailwindTheme` + `toCss` itself — three calls
 * whose order, scope and header each app re-decided. The composition now
 * lives in `@bydiorama/tokens` (`toThemeStylesheet`), shared with
 * `scripts/build-theme-css.mjs`, and this command is the one caller a
 * consumer runs.
 *
 * WHERE THE TOKENS COME FROM. `@bydiorama/tokens` is unpublished (issue
 * #30) and ships TypeScript source, so the CLI's build compiles it in
 * (`./tokens.ts`, ADR 0033): the command resolves a seed or a preset with no
 * checkout and no runtime dependency. `--registry-path <checkout>` still
 * loads the tokens from a checkout instead, for a tokens change not yet
 * released in this CLI.
 *
 * Everything that touches a disk or a module loader comes in through
 * `ThemeIo`, so the tests run the real resolver against in-memory files.
 */

import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname, extname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";
import * as bundledTokens from "./tokens.ts";

export const THEME_SCHEMES = ["auto", "light", "dark"] as const;
export type ThemeScheme = (typeof THEME_SCHEMES)[number];

/** The slice of `@bydiorama/tokens` this command calls — structural, so a
 *  checkout's tokens (`--registry-path`) load in place of the compiled-in copy. */
export interface ThemeIssue {
  path: string;
  message: string;
  severity: "error" | "info";
}
export interface ThemeAdjustment {
  token: string;
  against: string;
  ratioBefore: number;
  ratioAfter: number;
}
export interface ResolvedPairLike {
  light: Record<string, string>;
  dark: Record<string, string>;
  adjustments: { light: ThemeAdjustment[]; dark: ThemeAdjustment[] };
  issues: ThemeIssue[];
}
export interface TokensModule {
  resolveThemePair(seed: never): ResolvedPairLike;
  toThemeStylesheet(pair: never, options: { header: readonly string[]; scheme?: ThemeScheme }): string;
  /** Absent in a checkout older than ADR 0033. */
  PRESETS?: Record<string, unknown>;
  resolvePreset?(name: never): ResolvedPairLike;
}

export class ThemeCommandError extends Error {}

/** The tokens entry relative to a checkout root. */
export const TOKENS_ENTRY = join("packages", "tokens", "src", "index.ts");

/**
 * Where to import `@bydiorama/tokens` from: a checkout named by
 * `--registry-path`, or `null` for the copy compiled into this CLI.
 */
export function resolveTokensEntry(options: {
  registryPath?: string | undefined;
  exists: (path: string) => boolean;
}): string | null {
  if (options.registryPath === undefined) return null;
  const entry = resolve(options.registryPath, TOKENS_ENTRY);
  if (!options.exists(entry)) {
    throw new ThemeCommandError(
      `--registry-path ${options.registryPath} has no ${TOKENS_ENTRY.split(sep).join("/")} — is it a bydiorama/ui checkout?`,
    );
  }
  return entry;
}

/**
 * The seed a module exports: `--export <name>` if given, else `default`, else
 * `seed`, else the one export shaped like a seed. Ambiguity is an error —
 * guessing between two seeds is how an app ships the wrong brand.
 */
export function pickSeed(mod: Record<string, unknown>, exportName?: string): { seed: unknown; exportName: string } {
  const isSeed = (v: unknown) =>
    typeof v === "object" && v !== null && typeof (v as { colors?: unknown }).colors === "object" && (v as { colors?: unknown }).colors !== null;

  if (exportName !== undefined) {
    if (!(exportName in mod)) {
      throw new ThemeCommandError(`The seed file has no export \`${exportName}\` (it exports: ${Object.keys(mod).join(", ") || "nothing"}).`);
    }
    if (!isSeed(mod[exportName])) throw new ThemeCommandError(`Export \`${exportName}\` is not a ThemeSeed — it has no \`colors\` object.`);
    return { seed: mod[exportName], exportName };
  }
  for (const name of ["default", "seed"]) {
    if (isSeed(mod[name])) return { seed: mod[name], exportName: name };
  }
  const shaped = Object.keys(mod).filter((k) => isSeed(mod[k]));
  if (shaped.length === 1) return { seed: mod[shaped[0]!], exportName: shaped[0]! };
  throw new ThemeCommandError(
    shaped.length === 0
      ? "The seed file exports no ThemeSeed (an object with a `colors` object) — export one as `default` or `seed`."
      : `The seed file exports several seeds (${shaped.join(", ")}) — pick one with --export <name>.`,
  );
}

const SCHEME_LINE: Record<ThemeScheme, string> = {
  auto: "Tailwind compiles. Light and dark follow prefers-color-scheme.",
  light: "Tailwind compiles. The scheme is forced to light (--scheme light).",
  dark: "Tailwind compiles. The scheme is forced to dark (--scheme dark).",
};

/** A path as written in the header and the regenerate command: relative to
 *  the app root, `/`-separated, and unable to close the comment it sits in. */
const label = (cwd: string, path: string) => relative(cwd, path).split(sep).join("/").replaceAll("*/", "*\\/");

/** The GENERATED header. No date or revision: `--check` compares bytes, and a
 *  header that changes on every run is a file that is always stale. */
export function themeHeader(options: { seedLabel: string; outLabel: string; scheme: ThemeScheme; exportName?: string | undefined; preset?: string | undefined }): string[] {
  const command = [
    "bydiorama-ui theme",
    options.preset !== undefined ? `--preset ${options.preset}` : `--seed ${options.seedLabel}`,
    `--out ${options.outLabel}`,
    ...(options.scheme !== "auto" ? [`--scheme ${options.scheme}`] : []),
    ...(options.exportName !== undefined ? [`--export ${options.exportName}`] : []),
  ].join(" ");
  return [
    "Brand theme — the @bydiorama/ui token layer and the Tailwind v4 theme that",
    `maps utilities onto it, resolved from ${options.preset !== undefined ? `the ${options.preset} preset` : options.seedLabel}.`,
    "GENERATED by `bydiorama-ui theme` from @bydiorama/tokens. It is yours to",
    "edit; regenerating replaces your edits, so change the seed and rerun:",
    "",
    `  ${command}`,
    "",
    "Import it once, after `@import \"tailwindcss\";`, in the stylesheet",
    SCHEME_LINE[options.scheme],
  ];
}

export interface ThemeIo {
  loadTokens(): Promise<TokensModule>;
  /** A `.json` seed as `{ default: parsed }`; anything else as its module namespace. */
  loadSeedModule(absPath: string): Promise<Record<string, unknown>>;
  readFile(absPath: string): Promise<string | null>;
  writeFile(absPath: string, content: string): Promise<void>;
}

export interface ThemeOptions {
  cwd: string;
  /** A seed file, or `preset`: exactly one. */
  seed?: string | undefined;
  preset?: string | undefined;
  out: string;
  scheme?: ThemeScheme;
  check?: boolean;
  exportName?: string | undefined;
}

export interface ThemeResult {
  /** `written` / `current` / `stale` (with --check) — or `rejected`: the seed
   *  has `error` issues and nothing was written or compared. */
  status: "written" | "current" | "stale" | "rejected";
  outLabel: string;
  seedLabel: string;
  /** The stylesheet and seed file relative to the cwd, `/`-separated, for ui.config.json. */
  stylesheet: string;
  seedFile?: string | undefined;
  preset?: string | undefined;
  command: string;
  issues: ThemeIssue[];
  adjustments: { light: ThemeAdjustment[]; dark: ThemeAdjustment[] };
}

export async function runTheme(options: ThemeOptions, io: ThemeIo): Promise<ThemeResult> {
  const scheme = options.scheme ?? "auto";
  if (!THEME_SCHEMES.includes(scheme)) {
    throw new ThemeCommandError(`--scheme must be one of ${THEME_SCHEMES.join(", ")} (got "${String(scheme)}").`);
  }
  if ((options.seed === undefined) === (options.preset === undefined)) {
    throw new ThemeCommandError("Pass --seed <file> or --preset <name>, not both.");
  }
  const outPath = isAbsolute(options.out) ? options.out : resolve(options.cwd, options.out);
  const outLabel = label(options.cwd, outPath);
  const tokens = await io.loadTokens();

  let pair: ResolvedPairLike;
  let seedLabel: string;
  let exportName: string | undefined;
  let seedFile: string | undefined;
  if (options.preset !== undefined) {
    if (!tokens.PRESETS || !tokens.resolvePreset) throw new ThemeCommandError("These tokens have no presets; drop --registry-path or update the checkout.");
    if (!Object.hasOwn(tokens.PRESETS, options.preset)) {
      throw new ThemeCommandError(`No preset "${options.preset}". Presets: ${Object.keys(tokens.PRESETS).join(", ")}.`);
    }
    pair = tokens.resolvePreset(options.preset as never);
    seedLabel = `preset ${options.preset}`;
  } else {
    const seedPath = isAbsolute(options.seed!) ? options.seed! : resolve(options.cwd, options.seed!);
    seedLabel = label(options.cwd, seedPath);
    seedFile = seedLabel;
    const picked = pickSeed(await io.loadSeedModule(seedPath), options.exportName);
    exportName = picked.exportName;
    pair = tokens.resolveThemePair(picked.seed as never);
  }
  const header = themeHeader({ seedLabel, outLabel, scheme, preset: options.preset, exportName: options.exportName === undefined ? undefined : exportName });
  const command = header.find((line) => line.startsWith("  bydiorama-ui theme"))!.trim();
  const base = { outLabel, seedLabel, stylesheet: outLabel, seedFile, preset: options.preset, command, issues: pair.issues, adjustments: pair.adjustments };

  // An `error` issue means the resolver fell back or the value is unsafe to
  // serialise. Writing anyway would ship a theme the author did not choose
  // with a green build — the silent failure seed intake exists to prevent.
  if (pair.issues.some((i) => i.severity !== "info")) return { status: "rejected", ...base };

  const css = tokens.toThemeStylesheet(pair as never, { header, scheme });
  if (options.check) {
    const current = await io.readFile(outPath);
    return { status: current === css ? "current" : "stale", ...base };
  }
  await io.writeFile(outPath, css);
  return { status: "written", ...base };
}

/** The real disk and module loader, for `bin/ui.ts`. `null` loads the tokens compiled into this CLI. */
export function nodeThemeIo(tokensEntry: string | null): ThemeIo {
  const importModule = async (absPath: string) => {
    try {
      return (await import(pathToFileURL(absPath).href)) as Record<string, unknown>;
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === "ERR_UNKNOWN_FILE_EXTENSION") {
        throw new ThemeCommandError(
          `Cannot import ${absPath}: this Node does not strip TypeScript. Run the CLI with \`node --experimental-strip-types\` (Node ≥ 22.6).`,
        );
      }
      throw err;
    }
  };
  return {
    loadTokens: async () => (tokensEntry === null ? bundledTokens : (await importModule(tokensEntry)) as unknown as TokensModule),
    loadSeedModule: async (absPath) => {
      if (extname(absPath).toLowerCase() === ".json") {
        let raw: string;
        try {
          raw = await readFile(absPath, "utf8");
        } catch (err) {
          if ((err as NodeJS.ErrnoException).code === "ENOENT") throw new ThemeCommandError(`No seed file at ${absPath}.`);
          throw err;
        }
        return { default: JSON.parse(raw) as unknown };
      }
      try {
        return await importModule(absPath);
      } catch (err) {
        if ((err as NodeJS.ErrnoException).code === "ERR_MODULE_NOT_FOUND" && (err as Error).message.includes(absPath)) {
          throw new ThemeCommandError(`No seed file at ${absPath}.`);
        }
        throw err;
      }
    },
    readFile: async (absPath) => {
      try {
        return await readFile(absPath, "utf8");
      } catch (err) {
        if ((err as NodeJS.ErrnoException).code === "ENOENT") return null;
        throw err;
      }
    },
    writeFile: async (absPath, content) => {
      await mkdir(dirname(absPath), { recursive: true });
      await writeFile(absPath, content, "utf8");
    },
  };
}
