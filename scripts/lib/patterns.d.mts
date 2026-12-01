// Types for patterns.mjs. See that file for why it stays plain `.mjs`.

export const PATTERN_MAX_BYTES: number;
/** The public site's origin, as in apps/site/astro.config.mjs. */
export const SITE_ORIGIN: string;
/** The site path of a pattern's reference render: `/patterns/<name>.png`. */
export function renderPath(name: string): string;

export interface PatternManifest {
  items: { name: string; type: string; status: string; files: { path: string; target: string }[] }[];
}

export interface PatternRecord {
  name: string;
  kind: "block" | "screen";
  title: string;
  /** One or two sentences: what the pattern is for. */
  intent: string;
  /** Manifest items the skeleton uses, sorted. */
  uses: string[];
  /** The story the skeleton was read from. */
  story: string;
  markdown: string;
}

/** `files` must hold the source of every item the story renders, so exports and parts can be checked. */
export function skeleton(
  src: string,
  file: string,
  manifest: PatternManifest,
  files?: Record<string, string>,
): { story: string; text: string; uses: string[] };

/** Drops site-only classes (`specimen-*`, `example-*`) from a site example. */
export function stripSiteClasses(code: string): string;

export function patternRecords(options: {
  manifest: PatternManifest;
  /**
   * Repo-relative path → contents: each block's and screen's `*.stories.tsx`,
   * each block's `*.doc.ts`, and the source of every item a story renders.
   */
  files: Record<string, string>;
  example?: (name: string) => string;
  /** The install command for one or more space-separated item names. */
  install?: (names: string) => string;
}): PatternRecord[];

export function readPatternFiles(root: string, manifest?: PatternManifest): Record<string, string>;
export function buildPatterns(root: string, options?: { install?: (names: string) => string }): PatternRecord[];
