import { PRESETS, THEME_ZERO, type ThemeSeed } from "@bydiorama/tokens";

// The site's looks are the system's presets (packages/tokens/src/presets.ts,
// ADR 0033), first approved as Paper seeds in docs/site-design-brief.md §5.5.
// Zero is resolved separately, through its authored map. Stress is the
// site's own contrast check, not a preset.
export const themePresets: Record<string, ThemeSeed> = {
  graphite: PRESETS.graphite.seed,
  hockney: PRESETS.hockney.seed,
  mono: PRESETS.mono.seed,
  soft: PRESETS.soft.seed,
  stress: { ...THEME_ZERO, colors: { ...THEME_ZERO.colors, accent: "#FFF2A6" }, dark: { ...THEME_ZERO.dark!, accent: "#FFF2A6" } },
};
