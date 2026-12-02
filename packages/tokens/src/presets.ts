/**
 * Presets: named seeds a brand starts from (ADR 0033).
 *
 * A preset is a `ThemeSeed` and nothing more. A model or an author picks one
 * and changes any seed field; the resolver derives every token and audits
 * contrast, so a changed preset is as safe as the original (ADR 0006). No
 * preset overrides a single token.
 *
 * These are the site's looks, moved here so the site, the CLI's `theme
 * --preset`, the MCP server and the skills read one list. They show the range
 * of the system; they are not taken from any client or product.
 */

import type { ResolvedPair } from "./resolve.ts";
import { resolveThemePair } from "./resolve.ts";
import type { ThemeSeed } from "./seed.ts";
import { resolveZeroPairOptions, THEME_ZERO } from "./themes/zero.ts";

export interface ThemePreset {
  /** Display name. */
  title: string;
  /** Two or three words for the look, the way a design brief names a mood. */
  mood: string;
  /** What it suits, and what to watch for. One sentence each. */
  suits: string;
  seed: ThemeSeed;
}

export const PRESETS = {
  zero: {
    title: "Zero",
    mood: "pale sky studio",
    suits: "Product apps and the system's default. Warm neutrals with one pale sky accent; dark ink on the accent.",
    seed: THEME_ZERO,
  },
  graphite: {
    title: "Graphite",
    mood: "flat graphite print",
    suits: "Calm tools and documentation with no chroma. The accent is a dark grey, so status colours are the only colour on screen.",
    seed: {
      colors: { bg: "#F3F3F2", surface: "#F8F8F7", muted: "#E7E7E6", textPrimary: "#3B3B3A", textMuted: "#6A6A69", border: "#D9D9D8", accent: "#585857" },
      dark: { bg: "#1E1E1E", surface: "#252525", muted: "#2B2B2B", textPrimary: "#D4D4D3", textMuted: "#9A9A99", border: "#3A3A3A", accent: "#C4C4C3" },
      shape: { radiusPx: { sm: 4, md: 6, lg: 12, xl: 16, "2xl": 24 }, shadow: "none" },
    },
  },
  hockney: {
    title: "Hockney",
    mood: "pool-side capsule",
    suits: "Consumer apps and marketing sites. Pill controls, a blush surface and a clear blue accent.",
    seed: {
      colors: { bg: "#FFFFFF", surface: "#FAEBE6", muted: "#F5DED7", textPrimary: "#1D1D1F", textMuted: "#6E6E73", border: "#E6E3E1", accent: "#1672C4" },
      dark: { bg: "#0E1620", surface: "#15202C", muted: "#1C2836", textPrimary: "#F2F1EE", textMuted: "#A3A9B1", border: "#2A3644", accent: "#5CB8F0" },
      shape: { controlShape: "full", radiusPx: { sm: 6, md: 12, lg: 20, xl: 28, "2xl": 36 }, shadow: "subtle" },
    },
  },
  mono: {
    title: "Mono",
    mood: "ink on paper",
    suits: "Editorial pages and developer tools. Black on white with near-square corners; the accent is ink.",
    seed: {
      colors: { bg: "#FFFFFF", surface: "#FAFAFA", muted: "#F0F0F0", textPrimary: "#0A0A0A", textMuted: "#666666", border: "#E3E3E3", accent: "#111111" },
      dark: { bg: "#0A0A0A", surface: "#131313", muted: "#1E1E1E", textPrimary: "#F4F4F4", textMuted: "#A3A3A3", border: "#2C2C2C", accent: "#F4F4F4" },
      shape: { radiusPx: { sm: 3, md: 5, lg: 8, xl: 12, "2xl": 16 }, shadow: "none" },
    },
  },
  soft: {
    title: "Soft",
    mood: "warm stone",
    suits: "Quiet content sites. Warm greys, rounder corners and a low-key stone accent, which carries dark ink.",
    seed: {
      colors: { bg: "#F7F5F2", surface: "#FBFAF8", muted: "#EDE9E4", textPrimary: "#2B2724", textMuted: "#6F6861", border: "#E2DCD5", accent: "#B7B0A9" },
      dark: { bg: "#1C1A18", surface: "#24211F", muted: "#2D2A27", textPrimary: "#EFEBE6", textMuted: "#A8A099", border: "#3A3633", accent: "#B7B0A9" },
      shape: { radiusPx: { sm: 8, md: 12, lg: 18, xl: 24, "2xl": 32 }, shadow: "subtle" },
    },
  },
} as const satisfies Record<string, ThemePreset>;

export type PresetName = keyof typeof PRESETS;

/** Seed fields a preset is changed by: any of them, each optional. */
export interface SeedChanges {
  colors?: Partial<ThemeSeed["colors"]>;
  dark?: Partial<NonNullable<ThemeSeed["dark"]>>;
  typography?: ThemeSeed["typography"];
  shape?: Omit<NonNullable<ThemeSeed["shape"]>, "radiusPx"> & { radiusPx?: NonNullable<NonNullable<ThemeSeed["shape"]>["radiusPx"]> };
  chrome?: ThemeSeed["chrome"];
  neutrals?: ThemeSeed["neutrals"];
}

const isEmpty = (value: object | undefined): boolean => !value || Object.values(value).every((v) => v === undefined || (typeof v === "object" && v !== null && isEmpty(v)));

/** A preset's seed with `changes` laid over it, field by field. */
export function presetSeed(name: PresetName, changes: SeedChanges = {}): ThemeSeed {
  const base: ThemeSeed = PRESETS[name].seed;
  const seed: ThemeSeed = {
    ...base,
    colors: { ...base.colors, ...changes.colors },
    ...(base.dark || changes.dark ? { dark: { ...(base.dark ?? base.colors), ...changes.dark } } : {}),
    ...(base.typography || changes.typography ? { typography: { ...base.typography, ...changes.typography } } : {}),
    ...(base.chrome || changes.chrome ? { chrome: { ...base.chrome, ...changes.chrome } } : {}),
    ...(changes.neutrals !== undefined ? { neutrals: changes.neutrals } : {}),
  };
  if (base.shape || changes.shape) {
    const radiusPx = base.shape?.radiusPx || changes.shape?.radiusPx ? { ...base.shape?.radiusPx, ...changes.shape?.radiusPx } : undefined;
    seed.shape = { ...base.shape, ...changes.shape, ...(radiusPx ? { radiusPx } : {}) };
  }
  return seed;
}

/**
 * A preset resolved, with `changes` laid over it. Zero unchanged resolves
 * through its authored map, as theme-zero.css does; changed, it is a seed
 * like any other, because the authored values were chosen for its colours.
 */
export function resolvePreset(name: PresetName, changes: SeedChanges = {}): ResolvedPair {
  const seed = presetSeed(name, changes);
  return name === "zero" && isEmpty(changes) ? resolveThemePair(seed, resolveZeroPairOptions) : resolveThemePair(seed);
}
