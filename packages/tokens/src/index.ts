// The token contract — what a theme must contain.
export {
  BRANDABLE_TOKENS,
  SCHEME_ONLY_TOKENS,
  FIXED_TOKENS,
  CONTRAST_PAIRS,
  NONTEXT_CONTRAST_PAIRS,
} from "./contract.ts";

// What each colour token is for, and the ink that goes on each fill.
export { COLOUR_ROLES, TYPE_ROLE_USE, SIZE_USE, colourDescription, sizeDescription, colourRoleOf, isColourToken, expandGlob } from "./roles.ts";
export type { ColourRole } from "./roles.ts";

// The curated palette (ADR 0008) and the authored type table (ADR 0009).
export { RAMPS, BRAND, NEUTRAL, DARK, BLUE, ORANGE, LAVENDER, GREEN, RED } from "./palette.ts";
export { TYPE_ROLES, STEPPED_ROLES, WEIGHT_LADDER } from "./resolve.ts";
export type { TypeRoleName } from "./resolve.ts";
export type {
  BrandableToken,
  SchemeOnlyToken,
  FixedToken,
  TokenName,
  ResolvedTheme,
} from "./contract.ts";

// What an author supplies.
export { SEED_BOUNDS, SAFE_SEED_VALUE, BASE_SIZE_INFO_BELOW, clamp, validateSeed } from "./seed.ts";
export type {
  ThemeSeed,
  SeedColors,
  SeedTypography,
  SeedShape,
  SeedChrome,
  ShadowIntensity,
  NavStyle,
  SeedValidationIssue,
  WeightName,
} from "./seed.ts";

// Seed → tokens.
// MEDIA_SCRIM_ALPHA is exported because ImageOverlay PAINTS it (`bg-media/72`)
// and its browser test asserts the painted value against this constant. The
// same decision written in two files is a decision that drifts.
// GLASS_LIGHT_UNDER_TEXT for the same reason: @/lib/fx's glass PAINTS that
// light, the resolver derives the glass floor from it, and check:fx holds
// the stylesheet to it.
export {
  resolveTheme, resolveThemePair, missingTokens, MEDIA_SCRIM_ALPHA,
  GLASS_MIN_ALPHA, GLASS_LIGHT_UNDER_TEXT, GLASS_OVERLAY_CLOSE,
} from "./resolve.ts";
export type { Scheme, ResolveOptions, ResolveResult, ResolvedPair, ContrastAdjustment } from "./resolve.ts";

// Non-brandable tokens.
export { MOTION_LEVELS, MOTION_LEVEL_NAMES, MOTION_LEVEL_ATTRIBUTE, type MotionLevelName, type MotionLevelToken } from "./base.ts";
export { FIXED_TOKEN_VALUES, SCHEME_TOKEN_VALUES, REDUCED_MOTION_OVERRIDES, CONTROL_SIZES, CHOICE_ROW_MIN_HEIGHT, ROW_SIZES, DENSITY_TOKENS, CONTROL_FLOOR_PX, DENSITY_STEP_PX } from "./base.ts";
export type { Density } from "./base.ts";

// Emitters.
export { toCss, toStyleObject } from "./emit/css.ts";
export type { CssOptions, ColorScheme } from "./emit/css.ts";

// Diorama's own theme: the seed plus the approved authored role map.
export { THEME_ZERO, ZERO_AUTHORED, resolveZeroPairOptions } from "./themes/zero.ts";

export { PRESETS, presetSeed, resolvePreset } from "./presets.ts";
export type { ThemePreset, PresetName, SeedChanges } from "./presets.ts";

// Colour utilities, exported because the brand-theme editor needs the same
// maths the resolver uses to preview an author's choices.
export {
  parseColor, toHex, formatColor, toOklch, rgbToOklch, oklchToRgb,
  shiftL, towardL, withAlpha, flatten, contrastRatio, readableInkOn,
  legibleOn, isDark, AA_TEXT, AA_LARGE,
} from "./color.ts";
export type { Rgb, Oklch } from "./color.ts";

// Tailwind v4 `@theme inline` emitter.
export { toTailwindTheme } from "./emit/tailwind.ts";
export type { TailwindOptions } from "./emit/tailwind.ts";

// The installable stylesheet — header, `@theme inline`, token layer — that
// both theme-zero.css and `bydiorama-ui theme` write.
export { toThemeStylesheet } from "./emit/stylesheet.ts";
export type { StylesheetOptions } from "./emit/stylesheet.ts";

// TypeScript-constants emitter — for contexts with no CSS variable
// resolution (email HTML, PDF/canvas, chart palettes).
export { toTsConstants } from "./emit/ts.ts";
export type { TsOptions, TsScheme } from "./emit/ts.ts";

// DTCG 2025.10 files (ADR 0032): base, light and dark token files and a
// resolver joining them, for design tools and token pipelines. Every design
// tool's copy of the tokens is generated from these.
export { toDtcg, DTCG_VERSION } from "./emit/dtcg.ts";
export type { DtcgOptions, DtcgOutput, DtcgOmission } from "./emit/dtcg.ts";
