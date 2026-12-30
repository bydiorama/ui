/**
 * The theme resolver: seed → every brandable token.
 *
 * `resolveTheme` returns `ResolvedTheme`, which is `Record<BrandableToken,
 * string>`. That type is the whole design (ADR 0006): adding a token to the
 * contract without teaching this file to derive it does not compile, so the
 * "some tokens are branded, some silently are not" failure that produced two
 * parallel component vocabularies cannot recur.
 *
 * Several derivations here are ported deliberately rather than reinvented —
 * they encode failures that were expensive to find the first time. Each is
 * commented where it happens.
 */

import {
  BRANDABLE_TOKENS, CONTRAST_PAIRS, NONTEXT_CONTRAST_PAIRS,
  type BrandableToken, type ResolvedTheme,
} from "./contract.ts";
import { BLUE, GREEN, LAVENDER, ORANGE, RED } from "./palette.ts";
import {
  AA_TEXT, contrastRatio, flatten, isDark, legibleOn, oklchToRgb, formatColor,
  readableInkOn, shiftL, toOklch, towardL, withAlpha,
} from "./color.ts";
import {
  SEED_BOUNDS, clamp, seedNumber, validateSeed,
  type SeedColors, type SeedValidationIssue, type ThemeSeed, type WeightName,
} from "./seed.ts";

/** The two inks every "which ink reads here" decision chooses between. */
const INKS = ["#101014", "#ffffff"] as const;

/**
 * Meaning-bearing hues — the approved ramps' step 40, the AA-safe foreground
 * step (ADR 0008). Fixed rather than accent-derived so "danger" is red in
 * every theme; only their tone moves, to stay legible on the theme's page.
 */
const INTENT_HUES = {
  success: GREEN[40],
  warning: ORANGE[40],
  danger: RED[40],
  info: BLUE[40],
} as const;

/**
 * Categorical data hues. Curated, NOT derived from the accent (ADR 0006(a)):
 * a ramp generated from one accent goes muddy for red or orange brands, and
 * categories a reader cannot tell apart have failed at the only job they have.
 * The approved ramps' step 40, re-toned per background for legibility.
 */
const DATA_HUES = {
  informational: BLUE[40],
  commercial: ORANGE[40],
  transactional: GREEN[40],
  navigational: LAVENDER[40],
} as const;

/**
 * The eight ORDINAL categorical slots charts assign series to, in this order
 * and never cycled (ADR 0023). Curated like `DATA_HUES`, but deliberately NOT
 * on the brand ramps: the ramps' step 40 gives four or five usable hues and
 * misses the 0.10 OKLCH chroma floor a categorical mark needs to be told
 * apart, so these are gamut-max chroma at a shared lightness band (ADR 0008,
 * amendment 2026-11-10). Order is chosen so ADJACENT slots stay apart under
 * protan and deutan simulation — the palette test measures it.
 *
 * Drawn and approved on the Paper Charts page ("Data viz --- Palette").
 */
export const DATA_CAT_HUES = [
  "#099DC4", // 1 cyan
  "#DB7605", // 2 orange
  "#837CFE", // 3 violet
  "#01A056", // 4 green
  "#C35BCB", // 5 magenta
  "#018D82", // 6 teal
  "#5C6402", // 7 olive
  "#B82164", // 8 raspberry
] as const;

/**
 * The same eight hues re-toned for a dark page — the dark column of the Paper
 * Charts page. A dark ground is chosen by its LIGHTNESS, not by the scheme
 * flag, so a dark brand identity in its light scheme gets these too. Kept as
 * a second curated row rather than derived: lifting the light olive to 3:1 on
 * near-black lands it on top of the teal beside it (ΔE 13.9, under the 15
 * floor the palette test holds every theme to).
 */
export const DATA_CAT_HUES_DARK = [
  "#0993BD", "#D57704", "#8281FE", "#02AE65", "#CB63D3", "#06A295", "#929F01", "#D4407B",
] as const;

/**
 * The sequential ramp's OKLCH lightness, step 1 → 7 (ADR 0008, amendment
 * 2026-12-18). Read off the approved Heatmap sheet: about 0.1 apart, opening
 * a little towards the far end where the eye separates dark steps less well.
 * Light runs DOWN from the page, dark runs UP from it, so step 7 is always
 * the furthest from the ground and "more" reads the same way in both.
 *
 * Light step 5 sits at 0.61, not 0.60. Between about 0.57 and 0.61 neither a
 * near-black nor a near-white ink clears 4.5:1 — the sheet's first #51899E
 * measured 4.43 and 3.50 — so a label there has no ink. `dataInk` below still
 * guarantees one for any brand; the ladder just keeps theme zero's own inks.
 */
export const DATA_SEQ_L = {
  light: [0.94, 0.87, 0.79, 0.7, 0.61, 0.49, 0.37],
  dark: [0.34, 0.44, 0.54, 0.64, 0.74, 0.84, 0.93],
} as const;

/**
 * Each step's chroma as a share of the accent's. The middle of the ramp
 * carries the accent's own chroma and the ends less, as the sheet draws it:
 * a pale step at full chroma reads as a second accent, and a dark one goes
 * muddy. Capped, so a saturated brand gets a ramp, not a neon strip.
 */
const DATA_SEQ_CHROMA = {
  light: [0.54, 0.84, 0.95, 1, 0.95, 0.83, 0.65],
  dark: [0.65, 0.84, 0.95, 1, 0.95, 0.83, 0.65],
} as const;
const DATA_SEQ_CHROMA_MAX = 0.14;

/**
 * The diverging arms: two CURATED hues, never the brand's (ADR 0006(a) — a
 * brand whose accent is orange would otherwise lose one side). Orange for
 * below the reference, blue for above, on the tone-matched ramps so step k
 * on one arm is as light as step k on the other. Light walks 80 → 60 → 40
 * away from the page; dark walks 40 → 60 → 80, the same distance the other
 * way. The midpoint is a neutral step derived from the surface.
 */
const DATA_DIV_ARMS = {
  light: { neg: [ORANGE[80], ORANGE[60], ORANGE[40]], pos: [BLUE[80], BLUE[60], BLUE[40]] },
  dark: { neg: [ORANGE[40], ORANGE[60], ORANGE[80]], pos: [BLUE[40], BLUE[60], BLUE[80]] },
} as const;

/** The sequential ramp from the accent's hue: fixed lightness, scaled chroma. */
export function dataSeqRamp(accent: string, dark: boolean): string[] {
  const base = toOklch(accent) ?? { L: 0.5, C: 0, h: 0, a: 1 };
  const scheme = dark ? "dark" : "light";
  const C = Math.min(base.C, DATA_SEQ_CHROMA_MAX);
  return DATA_SEQ_L[scheme].map((L, i) =>
    formatColor(oklchToRgb({ L, C: C * DATA_SEQ_CHROMA[scheme][i]!, h: base.h, a: 1 })),
  );
}

/**
 * The ink for a value printed on a data step: whichever of the page's two
 * inks clears AA there, the stronger first. Neither does on a step in the
 * dead band around L 0.59 for a brand whose inks are soft (a grey body ink,
 * an off-white inverse), so the fallback is pure black or white, one of which
 * clears 4.58:1 on any colour. The audit then has nothing to move: nudging an
 * ink with `legibleOn` steers by the ground's lightness, and on a mid ground
 * that steers a light ink darker, which can never pass.
 */
export function dataInk(step: string, inks: readonly [string, string]): string {
  const [first, second] = [...inks].sort((a, b) => contrastRatio(b, step) - contrastRatio(a, step));
  for (const ink of [first!, second!]) if (contrastRatio(ink, step) >= AA_TEXT) return ink;
  return readableInkOn(step, ["#000000", "#ffffff"]);
}

/**
 * How opaque the media SCRIM is at full strength — the alpha `--ui-bg-media`
 * is painted at when it veils a picture rather than sitting behind one.
 *
 * 0.72, and the number is a CONFORMANCE FLOOR rather than a taste decision.
 * Text over a photograph has to clear AA against the worst photograph it will
 * ever be given, which is a white one — so the guarantee is whatever the ink
 * measures once composited over white. The approved sheet draws 48%, where its
 * own two inks measure 2.81:1 and 2.11:1; at 72% the same two inks measure
 * 6.14:1 and 4.62:1 and nothing else about the drawing changes.
 *
 * Exported because the component paints it (`bg-media/72`) and the
 * browser test asserts the painted value against this constant — a literal in
 * two places is a literal that drifts.
 */
export const MEDIA_SCRIM_ALPHA = 0.72;

/**
 * How opaque a bar affixed over scrolling content stays.
 *
 * 0.90, and like `MEDIA_SCRIM_ALPHA` it is a CONFORMANCE FLOOR rather than a
 * taste decision — the design drew 0.72 and that is where it was caught. A
 * Header's CURRENT item RECEDES to `--ui-text-muted` (see `header.doc.ts`),
 * which is body text with the least headroom in the whole bar, and the worst
 * ground it can be read on is the page's own ink scrolled under it. At 0.72
 * that pair measures 3.23:1 — under AA, while measuring 5.93:1 on the page
 * everyone was judging it against. 0.85 is still short at 4.36:1. 0.90 clears
 * it at 4.84:1, and the bar's primary ink is over 14:1 there.
 *
 * The blur behind the bar does not enter this arithmetic. A backdrop blur
 * smears what is underneath; it does not lighten it, so the composite this
 * number governs is the same blurred or not.
 *
 * Exported for the same reason as `MEDIA_SCRIM_ALPHA`: a literal in two
 * places is a literal that drifts.
 */
export const AFFIX_BG_ALPHA = 0.9;

/**
 * The least a glass surface's tint may be, whatever the brand's inks allow.
 *
 * Contrast is necessary, not sufficient: a card at 50% over a busy photograph
 * can clear 4.5:1 and still be tiring to read, because the backdrop moves
 * under the words even blurred. 0.78 is the overlay tint the effects lab
 * settled on before the per-brand floor existed (ADR 0022). Every brand
 * measured so far derives ABOVE it — theme zero 0.89 light, 0.91 dark — so
 * today this is a guard for a brand with unusually strong inks.
 */
export const GLASS_MIN_ALPHA = 0.78;

/**
 * The most white light the glass material may lay UNDER text in the dark
 * scheme: the specular wash, the top grade and the inner bloom of `@/lib/fx`'s
 * glass, composited where they overlap. `check:fx` holds fx/glass.css to it.
 *
 * Light only brightens. Dark ink on a light pane GAINS from it, so the light
 * scheme's worst case is no light at all and its wash is free to be bright.
 * Light ink on a dark pane loses, so this value enters the dark floor: the
 * effects lab measured muted ink at 4.57:1 → 4.02:1 under a 4% wash at the
 * floor the pane had without it.
 */
export const GLASS_LIGHT_UNDER_TEXT = 0.04;

/**
 * How far the OVERLAY glass tint closes the gap between the surface tint and
 * opaque: `a + GLASS_OVERLAY_CLOSE × (1 − a)`, rounded up to a hundredth.
 * Theme zero: 0.90 → 0.96 light, 0.92 → 0.97 dark (ADR 0022, amendment).
 *
 * A panel that opens over content the reader was in the middle of has to win
 * over it, so the overlay is the thickest pane. It is the same surface as the
 * glass tint at a higher alpha, so it carries the inks wherever that tint
 * does — resolve.test.ts pins both halves of that.
 */
export const GLASS_OVERLAY_CLOSE = 0.6;

/**
 * A glass tint for one fill and the inks it carries, and the worst ground it
 * can produce (see the contract).
 *
 * The alpha is DERIVED, the opposite of `AFFIX_BG_ALPHA`'s fixed 0.9: a bar
 * is chrome and should look the same in every brand, while glass is a
 * material whose whole point is to be as clear as the brand's inks allow.
 * Searched between GLASS_MIN_ALPHA and 1 for the least alpha at which every
 * ink clears AA on the floor, then rounded UP to a hundredth so the shipped
 * value is never the boundary. If even an opaque fill cannot carry the
 * inks, the alpha is 1 and `auditContrast` moves the ink, as for any ground.
 *
 * The floor is built over an ABSOLUTE extreme, never over an ink: the inks
 * are audited against it, so a floor built from them would be circular (the
 * affix floor's lesson, pinned in resolve.test.ts). In dark it adds the white
 * light the material lays under text — `GLASS_LIGHT_UNDER_TEXT` for a
 * surface, none for the nav frame, which paints no light under its text.
 */
function glassTint(
  fill: string,
  inks: readonly string[],
  scheme: Scheme,
  lightUnderText: number,
  /** No thinner than this, whatever the inks allow. */
  atLeast = GLASS_MIN_ALPHA,
): { tint: string; floor: string; alpha: number } {
  const dark = scheme === "dark";
  const floorAt = (alpha: number) => {
    const behind = flatten(withAlpha(fill, alpha), dark ? "#ffffff" : "#000000");
    return dark && lightUnderText > 0 ? flatten(withAlpha("#ffffff", lightUnderText), behind) : behind;
  };
  const clears = (alpha: number) => inks.every((ink) => contrastRatio(ink, floorAt(alpha)) >= AA_TEXT);

  let alpha = 1;
  if (clears(GLASS_MIN_ALPHA)) alpha = GLASS_MIN_ALPHA;
  else if (clears(1)) {
    let lo = GLASS_MIN_ALPHA;
    let hi = 1;
    for (let i = 0; i < 20; i++) {
      const mid = (lo + hi) / 2;
      if (clears(mid)) hi = mid;
      else lo = mid;
    }
    alpha = Math.min(1, Math.ceil(hi * 100) / 100);
  }
  alpha = Math.max(alpha, atLeast);
  return { tint: withAlpha(fill, alpha), floor: floorAt(alpha), alpha };
}

/** The overlay tier's alpha for a surface tint at `alpha` (see GLASS_OVERLAY_CLOSE). */
export function glassOverlayAlpha(alpha: number): number {
  // Rounded to a ten-thousandth first, so float noise (0.96000000001) cannot
  // push the ceiling up a whole hundredth.
  const raw = Math.round((alpha + GLASS_OVERLAY_CLOSE * (1 - alpha)) * 10000) / 10000;
  return Math.min(1, Math.ceil(raw * 100) / 100);
}

/**
 * Every glass token for one scheme (ADR 0022): the surface tint and its
 * floor, the overlay tint (the same surface, thicker), and the nav frame's
 * own tint and floor — derived from the nav's fill and inks, because a brand
 * may colour its nav, and the surface tint under nav ink is a pair nobody
 * audited — at no less than the surface glass's alpha.
 */
type GlassToken =
  | "--ui-bg-glass"
  | "--ui-bg-glass-floor"
  | "--ui-bg-glass-overlay"
  | "--ui-nav-bg-glass"
  | "--ui-nav-bg-glass-floor";

function glassTokens(theme: Omit<ResolvedTheme, GlassToken>, scheme: Scheme): Record<GlassToken, string> {
  const surface = theme["--ui-bg-surface"];
  const glass = glassTint(surface, [theme["--ui-text-primary"], theme["--ui-text-muted"]], scheme, GLASS_LIGHT_UNDER_TEXT);
  // Never thinner than the surface glass: a frame is the quietest pane in
  // the view, and a nav's strong ink would otherwise let it derive down to
  // GLASS_MIN_ALPHA (theme zero: 0.78), busier than the content it frames.
  const nav = glassTint(theme["--ui-nav-bg"], [theme["--ui-nav-ink"], theme["--ui-nav-ink-muted"]], scheme, 0, glass.alpha);
  return {
    "--ui-bg-glass": glass.tint,
    "--ui-bg-glass-floor": glass.floor,
    "--ui-bg-glass-overlay": withAlpha(surface, glassOverlayAlpha(glass.alpha)),
    "--ui-nav-bg-glass": nav.tint,
    "--ui-nav-bg-glass-floor": nav.floor,
  };
}

const SHADOW_SCALE = {
  none: 0,
  subtle: 0.6,
  standard: 1,
  strong: 1.6,
} as const;

/**
 * The lightness ceiling for a shadow's ink (ADR 0016). Theme zero's own
 * #1D1B19 sits just under it, which is where the number came from — the
 * approved elevation language defines "dark enough", and every other brand is
 * held to it rather than to its own type colour.
 */
const SHADOW_INK_MAX_L = 0.24;

export type Scheme = "light" | "dark";

export interface ResolveOptions {
  /** Which scheme to resolve. Defaults to whichever the seed's own page is. */
  scheme?: Scheme;
  /**
   * @internal — theme zero only (ADR 0008).
   *
   * An authored role map layered over the derivation, because the approved
   * design IS the source of truth for Diorama's own theme and the derivation
   * approximates it. Both guarantees still hold: completeness is checked on
   * the merged result, and the contrast audit runs AFTER the merge, so an
   * authored value that fails AA is corrected exactly like a derived one.
   *
   * This is not a brand-author surface. Brand themes are plain `ThemeSeed`
   * JSON and never reach this option (ADR 0006(d) still stands); the theme
   * intake layer accepts seeds, not resolver options.
   */
  authored?: Partial<ResolvedTheme>;
}

/** A pair the contrast audit had to move, so the UI can say so out loud. */
export interface ContrastAdjustment {
  token: BrandableToken;
  against: BrandableToken;
  from: string;
  to: string;
  ratioBefore: number;
  ratioAfter: number;
}

export interface ResolveResult {
  theme: ResolvedTheme;
  /** Empty when the author's colours all cleared AA unaided. */
  adjustments: ContrastAdjustment[];
  /** Seed problems (`severity: "error"`), plus explanations of valid values
   *  authors are known to misread (`"info"`). A seed with issues still
   *  resolves — using fallbacks — so a bad value degrades rather than
   *  blanking a page. */
  issues: SeedValidationIssue[];
}

// ── Scheme derivation ───────────────────────────────────────────────────

/**
 * Build the counterpart scheme when an author has not supplied one.
 *
 * Structural roles are re-derived from the accent's hue at low chroma rather
 * than inverted: inverting a palette produces washed-out mud, whereas a neutral
 * ramp carrying a hint of the brand's hue reads as the same brand with the
 * lights off. Author-supplied colours (ADR 0006(b)) always beat this.
 */
function deriveCounterpart(colors: SeedColors, target: Scheme): SeedColors {
  const accent = toOklch(colors.accent);
  const hue = accent?.h ?? 0;
  const tint = Math.min(accent?.C ?? 0, 0.02);

  const neutral = (L: number, C = tint) => formatColor(oklchToRgb({ L, C, h: hue, a: 1 }));

  if (target === "dark") {
    return {
      bg: neutral(0.16),
      surface: neutral(0.21),
      muted: neutral(0.26),
      textPrimary: neutral(0.95, Math.min(tint, 0.008)),
      textMuted: neutral(0.72, Math.min(tint, 0.008)),
      border: withAlpha("#ffffff", 0.14),
      // An accent legible on the page it will actually sit on.
      accent: legibleOn(colors.accent, neutral(0.16), 3),
      // `derive` floors the link at AA against this page.
      ...(colors.link !== undefined ? { link: colors.link } : {}),
    };
  }

  return {
    bg: neutral(0.99, Math.min(tint, 0.004)),
    surface: neutral(1, 0),
    muted: neutral(0.96, Math.min(tint, 0.006)),
    textPrimary: neutral(0.2, Math.min(tint, 0.01)),
    textMuted: neutral(0.5, Math.min(tint, 0.008)),
    border: withAlpha("#000000", 0.12),
    accent: legibleOn(colors.accent, neutral(0.99), 3),
    ...(colors.link !== undefined ? { link: colors.link } : {}),
  };
}

/** The colour set to resolve from, honouring authored schemes first. */
function colorsFor(seed: ThemeSeed, scheme: Scheme): SeedColors {
  const primary = seed.colors;
  const primaryScheme: Scheme = isDark(primary.bg) ? "dark" : "light";

  if (scheme === primaryScheme) return primary;
  // An authored dark scheme without a link of its own keeps the brand's link
  // rather than falling back to its accent; `derive` floors it on the dark page.
  if (seed.dark && scheme === "dark") return seed.dark.link === undefined && primary.link !== undefined ? { ...seed.dark, link: primary.link } : seed.dark;
  if (seed.dark && scheme === "light" && isDark(seed.dark.bg)) return primary;
  return deriveCounterpart(primary, scheme);
}

// ── Typography ──────────────────────────────────────────────────────────

/**
 * The authored type table (ADR 0009, approved handover 2026-08-03).
 *
 * The scale is hand-tuned, not modular — no single ratio reproduces
 * 48/32/24/20/16/14/13/12, and each role carries its own leading, weight and
 * tracking. `px` is what the resolver emits (scaled by the seed's `baseSize`);
 * the other attributes are data for the component layer, which pairs them with
 * the shared `--ui-weight-*` / `--ui-leading-*` / `--ui-tracking-*` tokens.
 * There is no `code-sm` role: without a mono face it duplicated `body-sm`
 * (ADR 0011).
 */
export const TYPE_ROLES = {
  "--ui-text-display-lg": { px: 48, leading: 1.35, weight: 500, tracking: "-0.02em" },
  "--ui-text-display-md": { px: 32, leading: 1.35, weight: 500, tracking: "-0.02em" },
  "--ui-text-title-lg": { px: 24, leading: 1.35, weight: 500, tracking: "-0.02em" },
  "--ui-text-title-md": { px: 20, leading: 1.25, weight: 550, tracking: "-0.02em" },
  "--ui-text-title-sm": { px: 16, leading: 1.35, weight: 600, tracking: "-0.02em" },
  "--ui-text-body-lg": { px: 16, leading: 1.55, weight: 500, tracking: "-0.02em" },
  "--ui-text-body-md": { px: 14, leading: 1.55, weight: 400, tracking: "-0.02em" }, // base target
  "--ui-text-body-sm": { px: 13, leading: 1.35, weight: 500, tracking: "-0.02em" },
  "--ui-text-label-md": { px: 13, leading: 1.3, weight: 600, tracking: "-0.02em" },
  "--ui-text-label-sm": { px: 12, leading: 1.3, weight: 600, tracking: "-0.02em" },
  "--ui-text-caption": { px: 12, leading: 1.35, weight: 600, tracking: "-0.02em" },
  // Quiet supporting text at the floor — field help, a table footnote, a
  // legal line, a timestamp, a chart tick (#59, decided on the Footnote role
  // sheet, 2026-11-23). Caption's size, leading and tracking at REGULAR
  // weight: at 600 a line under a control reads as a second label. Thirteen
  // parts drew 12/400 through declared exceptions before it had a name.
  "--ui-text-footnote": { px: 12, leading: 1.35, weight: 400, tracking: "-0.02em" },
  "--ui-text-button-lg": { px: 16, leading: 1, weight: 600, tracking: "-0.02em" },
  "--ui-text-button-sm": { px: 12, leading: 1, weight: 600, tracking: "-0.02em" },
  // A headline number in a fixed-width surface — a stat tile, a chart
  // card's figure (Stat tiles and Chart card sheet, 2026-11-11). FIXED, not
  // fluid: title-lg shrinks to ~17px on a phone inside a tile that does not
  // shrink. 24/30 at 600; components add `tabular-nums` themselves.
  "--ui-text-figure": { px: 24, leading: 1.25, weight: 600, tracking: "-0.02em" },
  // The DENSE family (ADR 0026): regular-weight running text at the sizes a
  // 28–32px row holds. The table had a 13px and a 12px step only at 500 and
  // 600 (body-sm, label-*, caption), so a dense screen that wanted 13 or 12
  // REGULAR wrote `text-[13px]/4 font-normal` at the call site — the first
  // dense consumer did, eleven times. Additive: no existing role moves.
  "--ui-text-dense-md": { px: 13, leading: 1.35, weight: 400, tracking: "-0.02em" },
  "--ui-text-dense-sm": { px: 12, leading: 1.35, weight: 400, tracking: "-0.02em" },
} as const;

/** A role's name as the utilities spell it: `--ui-text-body-md` → `body-md`. */
export type TypeRoleName = keyof typeof TYPE_ROLES extends `--ui-text-${infer Name}` ? Name : never;

/**
 * Density-stepped roles (ADR 0026): a role whose VALUE is one table role at
 * default and comfortable density and another under compact.
 *
 * Not new rows of the table — each is a choice BETWEEN two rows, made by the
 * density mode. The Tailwind emitter composes each attribute as
 * `calc(A + (B − A) × var(--ui-type-step))`, where `--ui-type-step` is the
 * density-bound switch (0, or 1 under compact). The mix is evaluated on the
 * element that names the utility, against the role tokens IN SCOPE there, so
 * a brand's baseSize and weights reach the stepped value at every nesting —
 * including a brand scope inside a compact page, which re-binding the role
 * tokens themselves under `[data-ui-density]` would reset (ADR 0020, I2).
 *
 * Every step stays inside the table: what a compact row renders is always a
 * role the table already authorises, never an interpolated size.
 */
export const STEPPED_ROLES = {
  /** A row of text: a menu, context-menu or option row's label, and the value in a md field. */
  row: { default: "body-md", compact: "dense-md" },
  /** A Sidebar row: items, section headings, a layer's title, the profile name. */
  "nav-row": { default: "body-lg", compact: "body-sm" },
  /** A field's visible label: Input, Textarea, Select, Multiselect, Combobox, DatePicker. */
  "field-label": { default: "label-md", compact: "label-sm" },
} as const satisfies Record<string, { default: TypeRoleName; compact: TypeRoleName }>;

/** Roles that scale with the viewport. Body and below stay fixed, because
 *  fluid body text makes line length unpredictable. */
/** The smallest size the scale admits at all (ADR 0009): caption / label-sm. */
const SCALE_FLOOR_PX = 12;

const FLUID_ROLES = new Set<string>([
  "--ui-text-display-lg", "--ui-text-display-md",
  "--ui-text-title-lg", "--ui-text-title-md", "--ui-text-title-sm",
]);

// 4 places, not 3: every whole-px size divided by a 16px base terminates
// within four decimals (1/16 = 0.0625), so 3 turned the designed 13px label
// into 0.813rem — 13.008px in the browser. Sub-pixel, but it makes a
// px-for-px comparison against the design sheet impossible to assert.
const round = (n: number, places = 4) => Number(n.toFixed(places));

/** Linear interpolation between 375px and 1440px viewports, expressed so the
 *  browser does the work: `clamp(min, intercept + slope·vw, max)`. */
function fluid(minRem: number, maxRem: number): string {
  const MIN_VW = 23.4375; // 375px
  const MAX_VW = 90; // 1440px
  const slope = (maxRem - minRem) / (MAX_VW - MIN_VW);
  const intercept = minRem - slope * MIN_VW;
  return `clamp(${round(minRem)}rem, ${round(intercept)}rem + ${round(slope * 100, 2)}vw, ${round(maxRem)}rem)`;
}

function typeScale(seed: ThemeSeed): Record<keyof typeof TYPE_ROLES, string> {
  const baseSize = clamp(
    seedNumber(seed.typography?.baseSize, SEED_BOUNDS.baseSize.default),
    SEED_BOUNDS.baseSize.min,
    SEED_BOUNDS.baseSize.max,
  );
  // The table is authored at baseSize 16; a brand's baseSize scales every
  // role proportionally. `ratio` is reserved (ADR 0009) and ignored here.
  const factor = baseSize / SEED_BOUNDS.baseSize.default;

  const out = {} as Record<keyof typeof TYPE_ROLES, string>;
  for (const [token, role] of Object.entries(TYPE_ROLES) as [keyof typeof TYPE_ROLES, (typeof TYPE_ROLES)[keyof typeof TYPE_ROLES]][]) {
    const max = (role.px * factor) / 16;
    // A flat 72% shrink has no idea what it is shrinking. On `title-sm` (16px)
    // it resolved to 11.52px on a narrow viewport — under the scale's OWN 12px
    // floor, which ADR 0009 set after an 11px label pushed the small button
    // below the WCAG target size. Fluid roles may shrink, never below the
    // floor, and never past their own maximum on a tiny base size.
    const floor = (SCALE_FLOOR_PX * factor) / 16;
    const min = Math.min(max, Math.max(max * 0.72, floor));
    out[token] = FLUID_ROLES.has(token) ? fluid(min, max) : `${round(max)}rem`;
  }
  return out;
}

// ── Focus geometry ──────────────────────────────────────────────────────

/** The gap between a control and its focus indicator. Fixed rather than a
 *  knob: nothing asks to move it, and the width is where brands differ. */
const FOCUS_RING_OFFSET_PX = 2;

/** A gap in the page colour, then the ring — as a box-shadow list. */
function focusRing(gap: string, color: string, offsetPx: number, widthPx: number): string {
  return `0 0 0 ${offsetPx}px ${gap}, 0 0 0 ${offsetPx + widthPx}px ${color}`;
}

/**
 * Aspekta's weight ladder (ADR 0007: the variable axis makes 450 and 550 real
 * cuts). `TYPE_ROLES` states weights as numbers on this ladder; a brand's
 * `typography.weights` re-points a step, and every role on it follows.
 */
export const WEIGHT_LADDER: Record<WeightName, number> = {
  regular: 400, book: 450, medium: 500, semibold: 550, bold: 600,
};

/** The two trackings in the system, as `TYPE_ROLES` and the utilities name them. */
const TRACKINGS = { tight: "-0.02em", normal: "-0.01em" } as const;

type RoleToken = keyof typeof TYPE_ROLES;
type RoleAttributeToken = `${RoleToken}-${"weight" | "leading" | "tracking"}`;
type TypeAttributeToken =
  | RoleAttributeToken
  | `--ui-weight-${WeightName}`
  | `--ui-tracking-${keyof typeof TRACKINGS}`;

/**
 * Every role's weight, leading and tracking, plus the ladders they sit on
 * (ADR 0020 §3). The table is the source of truth — decided 2026-09-24 over
 * "what components render is the truth" — so a role's attributes come from
 * `TYPE_ROLES` alone and components stop choosing them per call site.
 */
function typeAttributes(seed: ThemeSeed): Record<TypeAttributeToken, string> {
  const knobs = seed.typography?.weights ?? {};
  const weights = Object.fromEntries(
    (Object.keys(WEIGHT_LADDER) as WeightName[]).map((name) => [
      name,
      Math.round(clamp(seedNumber(knobs[name], WEIGHT_LADDER[name]), SEED_BOUNDS.weight.min, SEED_BOUNDS.weight.max)),
    ]),
  ) as Record<WeightName, number>;
  const ownSpacing = seed.typography?.tracking === "font";
  const tracking = (value: string) => (ownSpacing ? "0em" : value);

  const out = {
    "--ui-tracking-tight": tracking(TRACKINGS.tight),
    "--ui-tracking-normal": tracking(TRACKINGS.normal),
  } as Record<TypeAttributeToken, string>;
  for (const name of Object.keys(WEIGHT_LADDER) as WeightName[]) {
    out[`--ui-weight-${name}`] = String(weights[name]);
  }
  for (const [token, role] of Object.entries(TYPE_ROLES) as [RoleToken, (typeof TYPE_ROLES)[RoleToken]][]) {
    const step = (Object.keys(WEIGHT_LADDER) as WeightName[]).find((name) => WEIGHT_LADDER[name] === role.weight);
    if (!step) throw new Error(`TYPE_ROLES ${token}: weight ${role.weight} is not a step of the ladder`);
    out[`${token}-weight`] = String(weights[step]);
    out[`${token}-leading`] = String(role.leading);
    out[`${token}-tracking`] = tracking(role.tracking);
  }
  return out;
}

// ── The derivation ──────────────────────────────────────────────────────

/**
 * Below this OKLCH chroma a colour is grey. One 8-bit sRGB unit off the grey
 * axis is already more than this (`#fffffe` measures 0.0013), so nothing an
 * author can type as a tint falls under it — only a value that IS neutral
 * (`#ffffff`, `#fafafa`) does. Theme zero's lightest warm step, neutral-98
 * (`#FDFCFB`, 0.0017), is a tint and stays one.
 */
export const ACHROMATIC_CHROMA = 0.001;

/**
 * The most chroma a borrowed hue brings to the surface steps. The warm-grey
 * ramp theme zero authors those steps from carries 0.005–0.0105 between
 * neutral-95 and neutral-80 (its elevated … active); 0.012 is that ramp with
 * a little headroom. A saturated page (a yellow ground behind white cards)
 * must tint its hover, not turn it into a second accent.
 */
export const BORROWED_STEP_CHROMA_MAX = 0.012;

export interface SurfaceSteps {
  /** The surface moved `delta` in OKLCH lightness — `shiftL`, from the base. */
  shift(delta: number): string;
  /** The surface moved a fraction `t` of the way to `to`'s lightness — `towardL`. */
  toward(to: string, t: number): string;
}

/**
 * The surface steps — every role that is "the surface, a little lighter or
 * darker" — and what they are derived FROM.
 *
 * `shiftL` keeps hue and chroma and only moves lightness, so a pure-white
 * surface produced pure-grey steps whatever the page around it was: a warm
 * `#f3f1ec` page with `#ffffff` cards derived hover `#eeeeee`, active
 * `#dedede`, selected `#d4d4d4` — cold greys on a warm UI, the one place
 * the brand's temperature was lost. White is a perfectly reasonable thing to
 * author for a card; it is not a statement that the card's hover is grey.
 *
 * So an achromatic surface takes its hue — and the page's chroma, capped —
 * from the PAGE (`bg`), not from `muted`:
 *  - `bg` is the ground every surface sits on, and what a step is read
 *    against; the derivation already decides direction (`up`) and the light
 *    field on it.
 *  - `muted` "may be light or dark independently of the page" (seed.ts): a
 *    slate block on a cream page is a deliberate second colour, and borrowing
 *    it would tint a light hover slate-blue.
 * A neutral page leaves the steps neutral — that UI is grey on purpose. A
 * surface with any hue of its own gets `shiftL`/`towardL` on itself, so its
 * steps are exactly what they always were (theme zero's included). Only the
 * steps change; `--ui-bg-surface` is still the authored value. Lightness is
 * the same as the grey step's, so the separations are too, and every
 * measured floor — elevated against surface, the field pairs, the contrast
 * audit — runs afterwards on the values that ship.
 *
 * `page` is the page by default; a seed with `neutrals: "ink"` passes the
 * body ink instead, which is how a white page with white cards gets warm
 * steps without making every neutral page's steps warm.
 *
 * This also warms the light scheme the resolver DERIVES for a dark-only
 * brand: `deriveCounterpart` gives it a pure-white surface on a page tinted
 * with the accent's hue, so its steps now carry that hue too.
 */
export function surfaceSteps(surface: string, page: string): SurfaceSteps {
  const s = toOklch(surface);
  const p = toOklch(page);
  if (!s || !p || s.C >= ACHROMATIC_CHROMA || p.C < ACHROMATIC_CHROMA) {
    return { shift: (delta) => shiftL(surface, delta), toward: (to, t) => towardL(surface, to, t) };
  }
  // Built from OKLCH, never from a hex of the tinted base: at the top of the
  // range (a white card, L = 1) no tint is representable, so the base would
  // round-trip to #ffffff and every step would come back grey again. The tint
  // only exists once a step has moved lightness away from the edge.
  const C = Math.min(p.C, BORROWED_STEP_CHROMA_MAX);
  const at = (L: number) => formatColor(oklchToRgb({ L: Math.min(1, Math.max(0, L)), C, h: p.h, a: s.a }));
  return {
    shift: (delta) => at(s.L + delta),
    toward: (to, t) => {
      const target = toOklch(to);
      return target ? at(s.L + (target.L - s.L) * t) : surface;
    },
  };
}

function derive(seed: ThemeSeed, colors: SeedColors): ResolvedTheme {
  const dark = isDark(colors.bg);
  // Which way "raised" and "recessed" point — decided on the BACKGROUND,
  // because that is what a reader means by a dark page.
  const up = dark ? 1 : -1;
  const accent = colors.accent;
  // The chart slots' curated row for this ground (ADR 0023).
  const catHues = dark ? DATA_CAT_HUES_DARK : DATA_CAT_HUES;

  // The strongest filled action (primary button, checked box, tooltip).
  //
  // Its hover and active states step AWAY FROM THEIR OWN INK, not toward the
  // reader. Keying on the page's scheme breaks whenever fill and page disagree:
  // a mid-tone accent on a light page takes dark ink, and darkening the fill on
  // :active walks it toward that ink until the pressed label falls under AA.
  // Deriving direction from the ink keeps contrast monotonic across all three
  // states, so one ink serves them all — which it must, because a label that
  // changes colour on press is worse than either failure.
  const emphasisInk = readableInkOn(accent, INKS);
  const awayFromInk = emphasisInk === INKS[0] ? 1 : -1;

  // A link is text, so it has to clear AA against the page — which a brand's
  // raw accent frequently does not. Its own seed colour when the brand has
  // one, so an ink primary action can sit beside coloured links.
  const link = legibleOn(colors.link ?? accent, colors.bg);

  // A spectrum from the brand's own accent: same lightness and chroma, hue
  // rotated, so any seed produces a coherent three-stop sweep instead of
  // inheriting Diorama's. `in oklab` keeps the midpoint from going muddy the
  // way an sRGB interpolation does between distant hues.
  const spectrum = (() => {
    const base = toOklch(colors.accent);
    if (!base) return null;
    const at = (deg: number) =>
      formatColor(oklchToRgb({ ...base, h: (base.h + deg + 360) % 360 }));
    return [at(0), at(70), at(150)] as const;
  })();
  const brandGradient = spectrum
    ? `linear-gradient(in oklab 270deg, ${spectrum[0]} 0%, ${spectrum[1]} 50%, ${spectrum[2]} 100%)`
    : `linear-gradient(in oklab 270deg, ${accent} 0%, ${accent} 100%)`;


  // Every surface STEP (elevated, sunken, hover, active, selected, the dark
  // page field) is a lightness move from the surface — carrying the page's
  // hue when the surface has none of its own. See `surfaceSteps`.
  // `neutrals: "ink"` borrows the ink's hue instead, for a white-on-white
  // brand whose greys are warm (seed.ts).
  const steps = surfaceSteps(colors.surface, seed.neutrals === "ink" ? colors.textPrimary : colors.bg);

  // The Heatmap's magnitude ramps (ADR 0008, amendment 2026-12-18), and the
  // ink a value printed on each step takes. The midpoint is a neutral step
  // from the surface 40% of the way to the nearer first arm step, so it is
  // always nearer the page than either arm and still visibly a cell —
  // neutral-90 in light and the sunken step in dark, for theme zero.
  const seqRamp = dataSeqRamp(accent, dark);
  const arms = DATA_DIV_ARMS[dark ? "dark" : "light"];
  const surfaceL = toOklch(colors.surface)?.L ?? 1;
  const nearerArm = [arms.neg[0], arms.pos[0]].sort(
    (a, b) => Math.abs((toOklch(a)?.L ?? 0) - surfaceL) - Math.abs((toOklch(b)?.L ?? 0) - surfaceL),
  )[0]!;
  const divRamp = [arms.neg[2], arms.neg[1], arms.neg[0], steps.toward(nearerArm, 0.4), arms.pos[0], arms.pos[1], arms.pos[2]] as const;
  const cellInks = [colors.textPrimary, readableInkOn(colors.textPrimary, INKS)] as const;
  const onStep = (step: string) => dataInk(step, cellInks);

  /**
   * The raised surface, and the two ways the obvious one-liner was wrong.
   *
   * 1. IT MUST STAY INSIDE THE INTERACTION RAMP. `bg-hover` and `bg-active`
   *    step 0.05 and 0.10 away from the surface, and in DARK elevation moves
   *    the same way they do — so a 0.06 raise landed BETWEEN them. Measured
   *    against `bg-surface` in theme zero's dark scheme: elevated 1.247,
   *    hover 1.210. Every ramp in the library built as elevated → hover →
   *    active therefore inverted at its first rung, at a separation of 1.031
   *    — Header.Item's four-step item ramp, the chrome control's rest →
   *    hover, and Multiselect's selected-vs-highlighted rows. Light never
   *    showed it because theme zero AUTHORS light elevation (neutral-95,
   *    1.079) and the derivation moves light elevation the other way from
   *    hover entirely. 0.03 puts dark where light has always been (1.121),
   *    inside `bg-hover` in both schemes.
   *
   * 2. IT MUST ACTUALLY MOVE. A surface already at the top of the lightness
   *    range cannot be raised, so the role silently collapsed onto
   *    `bg-surface`. For a modal that is survivable — its border and shadow
   *    carry the separation. For the two things in this system that are a
   *    FILL WITH NO EDGE, the chrome control and a Header item's hover, it
   *    means no control and no hover feedback at all; the stress brand
   *    (surface #ffffff) reproduces it exactly. When the raise measures as
   *    nothing, go the other way rather than emit a value identical to the
   *    thing it floats over.
   */
  const elevated = (() => {
    const raised = steps.shift(dark ? 0.03 : 0.02);
    if (contrastRatio(raised, colors.surface) >= 1.02) return raised;
    return steps.shift(-0.03);
  })();
  const sunken = steps.shift(dark ? -0.03 : -0.04);
  /** The loading sweep's peak — see its entry in the theme below. */
  const placeholderSheen = dark
    ? towardL(sunken, colors.textPrimary, 0.22)
    : (toOklch(colors.surface)?.L ?? 0) > (toOklch(colors.bg)?.L ?? 0)
      ? colors.surface
      : colors.bg;

  /**
   * FIELDS ARE A GROUND-AND-STATE MATRIX, not one fill (ADR 0017).
   *
   * A field is a well cut from whatever contains it, and the derivation for
   * `--ui-bg-field` reads the PAGE. Put the same control on a chrome surface —
   * an inspector, an island, a bottom sheet — and the well has to be cut from
   * that floor instead. Until these existed, an editor panel on `bg-elevated`
   * reached for `bg-sunken`, which is the value a DISABLED field is filled
   * with: a recessed field and an unavailable one, the same colour, on the one
   * ground where both appear.
   *
   * Each value is floored by MEASUREMENT rather than authored as a step, so a
   * brand whose surfaces sit close together cannot collapse a pair into one
   * fill. Direction is toward the theme's ink because that is the axis with
   * range in either scheme — the size of the move is what carries meaning
   * here, not which way it went.
   */
  const separateFrom = (from: string, min: number) => {
    for (const t of [0.06, 0.09, 0.13, 0.18, 0.25]) {
      const candidate = towardL(from, colors.textPrimary, t);
      if (contrastRatio(candidate, from) >= min) return candidate;
    }
    return towardL(from, colors.textPrimary, 0.32);
  };
  // In dark the page field sits HALFWAY between `surface` and `elevated`
  // (ADR 0017, amended 2026-10-05). It was `surface - 0.06`, under every
  // ground in the scheme — 1.62:1 against a `bg-base` Sheet — so a form read
  // as a column of holes cut through the panel. Halfway between the two
  // panel steps it equals no ground a field can land on, and, as in light
  // (where the white field IS the white page), the hairline draws its edge.
  const field = dark ? steps.toward(elevated, 0.5) : colors.bg;
  const fieldDisabled = separateFrom(field, 1.12);
  const fieldChrome = separateFrom(elevated, 1.08);
  const fieldChromeDisabled = separateFrom(fieldChrome, 1.12);

  const shape = seed.shape ?? {};
  const px = (n: number) => (n === 0 ? "0" : `${Math.round(n)}px`);
  const radiusKnob = (key: keyof typeof SEED_BOUNDS.radiusPx) =>
    clamp(seedNumber(shape.radiusPx?.[key], SEED_BOUNDS.radiusPx[key].default), SEED_BOUNDS.radiusPx[key].min, SEED_BOUNDS.radiusPx[key].max);
  const radius = {
    sm: radiusKnob("sm"), md: radiusKnob("md"), lg: radiusKnob("lg"),
    xl: radiusKnob("xl"), "2xl": radiusKnob("2xl"), pill: radiusKnob("pill"),
  };

  // Strokes (ADR 0020 §2). NOT through `px()`, which rounds — it would turn
  // the 1.5px hairline into 2px. A width is emitted to two decimals.
  const strokePx = (n: number) => `${Number(n.toFixed(2))}px`;
  const strokeBase = clamp(seedNumber(shape.borderWidthPx, SEED_BOUNDS.borderWidthPx.default), SEED_BOUNDS.borderWidthPx.min, SEED_BOUNDS.borderWidthPx.max);
  const focusWidth = clamp(seedNumber(shape.focusRingWidthPx, SEED_BOUNDS.focusRingWidthPx.default), SEED_BOUNDS.focusRingWidthPx.min, SEED_BOUNDS.focusRingWidthPx.max);

  // Layered translucent shadows (CONVENTIONS §6, ADR 0016).
  // The xl geometry is the approved modal's shadow; sm is the raised-control
  // micro-lift from the handover components sheet.
  const intensity = SHADOW_SCALE[shape.shadow ?? "standard"];

  /**
   * A shadow is OCCLUSION — light that did not arrive — so its ink is dark in
   * both schemes.
   *
   * This used to be `colors.textPrimary`, which inverts: in theme zero's dark
   * scheme that resolves to #F6F3F0, so every elevated surface in the library
   * cast a *white glow*, and because the offsets are positive the glow pooled
   * BELOW the element — exactly where occlusion belongs. A light pool under a
   * card reads as a reflection, not depth, and it was wrong on all four steps
   * in every brand at once. Nothing caught it: `check:contrast` measures ink
   * on grounds, and a shadow is neither.
   *
   * Nor is it the ink in LIGHT. The first run of the test below failed on the
   * low-contrast stress seed, whose `textPrimary` is a mid grey (#8A8A8A): its
   * shadows were grey smudges. A shadow does not get paler because a brand's
   * type does — so the ink is a CEILING, not a copy. Start from the theme's
   * own darkest colour (its ink in light, its page in dark) and floor it to
   * near-black, keeping hue and chroma so a brand's shadow stays that brand's
   * colour rather than reverting to neutral. Theme zero's #1D1B19 already sits
   * under the ceiling, so its light values are unchanged to the byte.
   */
  const shadowInk = (() => {
    const source = dark ? colors.bg : colors.textPrimary;
    const c = toOklch(source);
    if (!c) return "#000000";
    return c.L <= SHADOW_INK_MAX_L ? source : formatColor(oklchToRgb({ ...c, L: SHADOW_INK_MAX_L }));
  })();

  /**
   * Dark needs MORE opacity for the same read, not the same.
   *
   * The two surfaces a shadow separates sit far apart in light (#FFFFFF page,
   * #1D1B19 ink — the whole range to spend) and close together in dark (page
   * #423E3A, surface #2F2C29). At the light alphas the dark shadow measures as
   * nothing against the page it falls on, which is how "elevation separates by
   * tint, the shadow is a whisper" quietly became "in dark there is only tint".
   */
  const depth = intensity * (dark ? 1.6 : 1);

  /**
   * `cast` is which way the light comes from: 1 for a surface floating above
   * the page (everything), -1 for one anchored to the BOTTOM edge of the
   * viewport — a bottom sheet, a docked drawer. A downward shadow on a surface
   * flush with the bottom of the screen falls off-screen and the surface has
   * no edge at all, which is why every drawer in the editor sheets hand-wrote
   * a negated copy of `--ui-shadow-lg`. It is the same elevation, lit from the
   * other side, so it is derived here rather than authored twice.
   */
  const shadow = (
    layers: Array<[y: number, blur: number, spread: number, alpha: number]>,
    cast: 1 | -1 = 1,
  ) =>
    intensity === 0
      ? "none"
      : layers
          .map(([y, blur, spread, alpha]) => {
            const grow = (n: number) => round(n * intensity, 2);
            const ink = withAlpha(shadowInk, round(alpha * depth, 3));
            return spread === 0
              ? `0 ${grow(y * cast)}px ${grow(blur)}px ${ink}`
              : `0 ${grow(y * cast)}px ${grow(blur)}px ${grow(spread)}px ${ink}`;
          })
          .join(", ");

  /** The four elevation steps, as geometry. `shadow()` inks and casts them. */
  const ELEVATION = {
    sm: [[0.5, 1.5, 0, 0.16]],
    md: [[1, 3, 0, 0.14], [0.5, 1.5, 0, 0.08]],
    lg: [[8, 24, -4, 0.09], [2, 8, 0, 0.05]],
    xl: [[20, 25, -5, 0.1], [10, 10, -5, 0.04]],
  } as const satisfies Record<string, ReadonlyArray<readonly [number, number, number, number]>>;
  const step = (k: keyof typeof ELEVATION, cast: 1 | -1 = 1) =>
    shadow(ELEVATION[k].map((l) => [...l] as [number, number, number, number]), cast);

  const type = typeScale(seed);

  // Chrome. A rail is the one surface that may legitimately break from the
  // page — a brand block down the left is a recognised identity move — so the
  // styles span "same as the page" to "solid accent", and each derives its ink
  // from the surface it actually lands on.
  const navStyle = seed.chrome?.navStyle ?? "page";
  const navBg =
    navStyle === "accent" ? accent
    : navStyle === "tinted" ? shiftL(colors.bg, dark ? 0.04 : -0.03)
    : colors.bg;
  const navInk = navStyle === "accent" ? emphasisInk : colors.textPrimary;
  /**
   * The rail's active fill, hoisted because the active INK has to be floored
   * against it. Flooring against the rail instead put `tinted` at 4.36:1 —
   * under AA — since the ink sits on the tint, not on the rail beneath it.
   *
   * `page` steps the rail toward its own ink rather than reusing the elevated
   * surface: that derivation moves the wrong way in light and produced a
   * 1.00:1 fill, i.e. no visible current state for any unauthored brand.
   */
  const navActiveBg =
    navStyle === "accent"
      ? shiftL(accent, awayFromInk * 0.1)
      : navStyle === "tinted"
        // A wash of accent over the SAME step `page` takes, not over the bare
        // rail: 14% of a pale accent on white measured 1.05:1, so the tint
        // carried the hue but none of the separation. Composited here so the
        // value is opaque — contrast against a translucent fill is undefined
        // until something flattens it, and every consumer would have to.
        ? flatten(withAlpha(accent, 0.14), shiftL(navBg, dark ? 0.06 : -0.04))
        : shiftL(navBg, dark ? 0.06 : -0.04);

  /**
   * The other two rungs of the same ladder — half a step under the pointer,
   * half a step past `active` when the current row is also hovered.
   *
   * The family had exactly ONE fill until a rail had to tell hover from
   * current without a label to change weight, and the first answer was a 2px
   * marker down the row's leading edge. A rule inside a control is clutter,
   * and this library had already said so once: Menu.Separator is "SPACE, not
   * a rule". Depth was the channel that did not exist, so depth is what was
   * added — same derivation, same direction, at 0.5x and 1.5x the step.
   */
  const navHoverBg =
    navStyle === "accent"
      ? shiftL(accent, awayFromInk * 0.05)
      : navStyle === "tinted"
        ? flatten(withAlpha(accent, 0.07), shiftL(navBg, dark ? 0.03 : -0.02))
        : shiftL(navBg, dark ? 0.03 : -0.02);


  const dangerSolid = legibleOn(INTENT_HUES.danger, colors.bg, 3);

  // The accent, floored at 3:1 against the SUNKEN well. Hoisted out of the
  // object literal because the slider ramp below has to start from exactly
  // this value: two copies of the expression drifted the moment one of them
  // was written from memory, and a ramp anchored 0.2 off the floor starts
  // under it.
  const accentLegible = legibleOn(accent, sunken, 3);

  // The SLIDER's fill. Two stops along the brand's OWN accent, stepping away
  // from the ink, so every brand gets the pale-to-deep sweep the design asks
  // for rather than Diorama's. It is deliberately NOT anchored to
  // --ui-bg-accent-legible: that would darken the ramp until the gradient
  // stopped reading as one, and the fill is not what identifies this control
  // — the thumb's ring is, and that ring keeps the legible role. See the
  // slider doc's contrastPairs for the measured numbers and the reasoning.
  // Derived here from the PRE-audit accent so the token always has a value,
  // then rebuilt from the audited role once the audit has run — see
  // `syncAccentGradient` below. It cannot hold a `var()`: the TS emitter ships
  // these as plain literals for contexts with no CSS variable resolution
  // (email, PDF, charts), and a gate asserts no var() survives.
  const accentGradient = accentRamp(accent, awayFromInk);

  /**
   * The MEDIA ground, and the one derivation in this file that deliberately
   * ignores both `dark` AND the accent's lightness.
   *
   * Every other surface here answers "which way is the page facing"; a
   * photograph faces neither way. Inverting it in dark mode would make it a
   * WHITE wash, and the caption would then need dark ink over an image that is
   * usually not pale — so the same drawing fails in one scheme whichever ink
   * is chosen.
   *
   * And it must not follow the BRAND either, which is the trap
   * `--ui-bg-emphasis` falls into: that role IS the accent, so an editor stage
   * painted with it resolves to #ffe066 under a pale-yellow seed. Built like
   * `deriveCounterpart`'s dark ground instead — near-black at the brand's own
   * hue and almost no chroma — so a themed portal's media surfaces carry a
   * hint of its colour without ever going light.
   */
  const scrimInk = (() => {
    const base = toOklch(accent);
    return formatColor(
      oklchToRgb({ L: 0.16, C: Math.min(base?.C ?? 0, 0.02), h: base?.h ?? 0, a: 1 }),
    );
  })();
  // The worst case, made opaque so it can be measured. See the contract.
  const scrimFloor = flatten(withAlpha(scrimInk, MEDIA_SCRIM_ALPHA), "#ffffff");
  const onScrim = readableInkOn(scrimFloor, INKS);

  /**
   * The affix pair — a bar pinned over scrolling content, and the worst ground
   * that bar can produce. Same construction as the media pair above, for the
   * same reason (see the contract), and composited over the same kind of
   * thing: an ABSOLUTE extreme rather than a role.
   *
   * Media's floor is its veil over white because the worst photograph is a
   * white one. This floor is the bar over BLACK in light and over WHITE in
   * dark, because the worst thing that can scroll under a bar is the darkest
   * — or, in dark, lightest — mark a page can contain, and a page can contain
   * a photograph.
   *
   * `colors.textPrimary` was the obvious choice and it is CIRCULAR: the ink is
   * audited against this very floor, so `auditContrast` can move it afterwards
   * and leave the floor describing a colour the theme no longer ships. The
   * assertion in `resolve.test.ts` caught exactly that on the low-contrast
   * stress seed — #e6e6e6 built, #e0e0e0 recomputed. An extreme cannot drift,
   * and it is the more conservative number anyway.
   */
  const affixBg = withAlpha(colors.bg, AFFIX_BG_ALPHA);
  const affixFloor = flatten(affixBg, dark ? "#ffffff" : "#000000");

  // The glass tokens are derived from the finished theme, below.
  const theme: Omit<ResolvedTheme, GlassToken> = {
    // Text
    "--ui-text-primary": colors.textPrimary,
    "--ui-text-secondary": towardL(colors.textPrimary, colors.textMuted, 0.5),
    "--ui-text-muted": colors.textMuted,
    "--ui-text-disabled": towardL(colors.textMuted, colors.bg, 0.45),
    "--ui-text-placeholder": towardL(colors.textMuted, colors.bg, 0.3),
    "--ui-text-inverse": readableInkOn(colors.textPrimary, INKS),
    // The inverse band's second line (#36): stepped 35% toward the band for
    // hierarchy, then floored for AA against the band's HOVER step — the
    // lighter of the two grounds it sits on, so the worse case. Same shape
    // as --ui-text-on-media-muted.
    "--ui-text-inverse-muted": legibleOn(
      towardL(readableInkOn(colors.textPrimary, INKS), colors.textPrimary, 0.35),
      towardL(colors.textPrimary, colors.bg, 0.08),
      AA_TEXT,
    ),
    "--ui-text-link": link,
    "--ui-text-link-hover": shiftL(link, up * 0.08),
    "--ui-text-on-accent": readableInkOn(accent, INKS),
    "--ui-text-on-emphasis": emphasisInk,
    // A brand may set the muted block dark or light independently of the page,
    // so text-primary alone would be dark-on-dark.
    "--ui-text-on-muted": readableInkOn(colors.muted, INKS),
    "--ui-text-on-danger-solid": readableInkOn(dangerSolid, INKS),
    // Floored against the worst case, not against the ink — so a brand whose
    // scrim came out lighter gets a lighter caption rather than a failing one.
    "--ui-text-on-media": legibleOn(onScrim, scrimFloor, AA_TEXT),
    // The second line. Stepped 35% toward the ground for hierarchy, then
    // floored: a caption's byline is TEXT, and WCAG exempts disabled controls,
    // not quiet ones. The sheet used a raw --ui-neutral-80 here.
    "--ui-text-on-media-muted": legibleOn(towardL(onScrim, scrimFloor, 0.35), scrimFloor, AA_TEXT),

    // Surfaces. Elevated is raised rather than recessed wherever raising is
    // possible, and always INSIDE the interaction ramp — see the `elevated`
    // derivation above for both rules and the measurements behind them.
    "--ui-bg-base": colors.bg,
    "--ui-bg-surface": colors.surface,
    "--ui-bg-elevated": elevated,
    "--ui-bg-sunken": sunken,
    // A field is RECESSED from whatever contains it, and the surface scale
    // inverts between schemes: in light that means the page's lightest value.
    // In dark it USED to mean going further down than any panel, which read
    // as a hole; it now sits between `surface` and `elevated`, equal to no
    // ground (see `field` above). Painting a field with `bg-base` made it
    // identical to its container in dark, and that is still the thing to avoid.
    //
    // "Whatever contains it" was the unexamined half. This pair is derived
    // from the PAGE, so it only holds when the page is what contains the
    // field. Put the same field on a chrome surface — an inspector, an island,
    // a bottom sheet — and the well has to be cut from THAT floor instead; the
    // `-chrome` pair below is that same relation measured against `elevated`.
    // Until it existed, an editor panel reached for `bg-sunken`, which is what
    // a DISABLED field is filled with, so a recessed field and an unavailable
    // one were the same colour on the one ground where both appear (ADR 0017).
    "--ui-bg-field": field,
    // Named rather than reaching for `bg-sunken`: a state is not a surface,
    // and pointing a state at a surface role is what let the two collide.
    "--ui-bg-field-disabled": fieldDisabled,
    "--ui-bg-field-chrome": fieldChrome,
    "--ui-bg-field-chrome-disabled": fieldChromeDisabled,
    "--ui-bg-muted": colors.muted,
    // The loading sweep's peak (ADR 0028 §8), up from the well so it
    // brightens it in both schemes. In light the band rises all the way to
    // the lightest ground the brand has — the page, or its cards where those
    // are lighter (the warm-page stress brand: its well sits ABOVE its page,
    // so a band that stopped at the page darkened it). Its strength is then
    // the well's own depth; there is nothing lighter to reach for. In dark
    // there is room above the well, and the band takes a larger step toward the ink on
    // purpose: the same ratio reads fainter near black, and the Skeleton
    // sheet's review rejected light's step there as too faint.
    "--ui-bg-placeholder-sheen": placeholderSheen,
    "--ui-bg-overlay": withAlpha(dark ? "#000000" : colors.textPrimary, 0.55),
    "--ui-bg-hover": steps.shift(up * 0.05),
    "--ui-bg-active": steps.shift(up * 0.1),
    // Between hover and active in size, and — unlike `sunken` — it follows
    // `up`, so it darkens a light track and LIGHTENS a dark one. A selected
    // item has to read as chosen in both schemes, and "recessed" only reads
    // in the one where the page has room below the surface.
    "--ui-bg-selected": steps.shift(up * 0.13),
    "--ui-bg-accent": accent,
    // Same "step away from your own ink" rule as emphasis, for the same
    // reason: keeps the label's contrast monotonic across all three states.
    "--ui-bg-accent-hover": shiftL(accent, awayFromInk * 0.06),
    "--ui-bg-accent-active": shiftL(accent, awayFromInk * 0.11),
    "--ui-bg-accent-subtle": withAlpha(accent, 0.12),
    // Deepened by the same proportion `--ui-intent-danger-bg-hover` deepens its
    // tint (0.14 -> 0.22). Derived from the accent rather than by darkening the
    // resolved subtle value, so it steps the right way in both schemes: over a
    // dark page more accent means LIGHTER, which is what hover has to mean
    // there.
    "--ui-bg-accent-subtle-hover": withAlpha(accent, 0.2),
    // Floored against the SUNKEN well, which is the darkest neutral a fill
    // sits on; clearing that clears the lighter grounds too.
    "--ui-bg-accent-legible": accentLegible,
    "--ui-bg-media": scrimInk,
    "--ui-bg-media-floor": scrimFloor,
    "--ui-bg-affix": affixBg,
    "--ui-bg-affix-floor": affixFloor,
    "--ui-bg-emphasis": accent,
    "--ui-bg-emphasis-hover": shiftL(accent, awayFromInk * 0.06),
    "--ui-bg-emphasis-active": shiftL(accent, awayFromInk * 0.11),
    // The page's OWN INK, used as a fill — see the contract for why this is
    // not `--ui-bg-emphasis`. It inverts with the scheme for free because
    // `colors.textPrimary` does, and its ink is `--ui-text-inverse`, which is
    // already derived as `readableInkOn(colors.textPrimary)`.
    //
    // Hover and active step TOWARD THE PAGE rather than away from their own
    // ink. Emphasis' rule cannot apply here: this fill is the extreme of the
    // scale by construction, so "away from the ink" has nowhere left to go —
    // in light it is already the darkest neutral. Theme zero authors exactly
    // this direction (neutral-0 → 10 → 20), and stepping toward the ground is
    // what makes the two states visible in both schemes.
    "--ui-bg-inverse": colors.textPrimary,
    "--ui-bg-inverse-hover": towardL(colors.textPrimary, colors.bg, 0.08),
    "--ui-bg-inverse-active": towardL(colors.textPrimary, colors.bg, 0.16),
    "--ui-bg-danger-solid": dangerSolid,
    "--ui-gradient-brand": brandGradient,
    "--ui-gradient-accent": accentGradient,

    // Borders and focus (ADR 0010: subtle → default → control → strong).
    // Control is opaque, not an alpha hairline: it must MEASURE at 3:1
    // (SC 1.4.11), and contrast against a translucent value is only defined
    // after compositing — so it is composited by construction.
    "--ui-border-subtle": colors.border,
    // Derived the same way as `control` and `strong`, not as an alpha
    // hairline. As `inkBorder(0.14)` it composited to 1.48:1 on the dark
    // ground — indistinguishable from `subtle` at 1.48:1 — so two of ADR
    // 0010's four steps were the same colour in dark while looking distinct in
    // light. The floor is 2:1, which is what theme zero's light scheme already
    // authors (neutral-70, 2.14:1); this makes every scheme land there rather
    // than only the one someone checked.
    "--ui-border-default": legibleOn(towardL(colors.textPrimary, colors.bg, 0.72), colors.bg, 2),
    "--ui-border-control": legibleOn(towardL(colors.textPrimary, colors.bg, 0.55), colors.bg, 3),
    // Strong must MEASURE stronger than control, not merely be named so. As a
    // 0.3 alpha hairline it composited to 1.78:1 on the dark ground while
    // control — which is floored at 3:1 — sat at 3.09:1, so the stack inverted
    // in dark and a mixed checkbox lost its box entirely. Same construction as
    // control, one step nearer the ink and one floor higher.
    "--ui-border-strong": legibleOn(towardL(colors.textPrimary, colors.bg, 0.35), colors.bg, 4.5),
    // Focus has to be SEEN, so it uses the legible accent, not the raw one.
    "--ui-border-focus": link,
    "--ui-focus-ring-color": link,
    // Spelled out rather than composed from other vars: whether a nested
    // var() re-resolves against a themed scope is exactly the kind of
    // substitution-timing detail no one should have to be right about.
    // Recomposed by `resolveTheme` after authoring and the contrast audit,
    // so the geometry and the final ring colour can never disagree.
    "--ui-focus-ring": focusRing(colors.bg, link, FOCUS_RING_OFFSET_PX, focusWidth),
    "--ui-focus-ring-width": strokePx(focusWidth),
    "--ui-focus-ring-offset": strokePx(FOCUS_RING_OFFSET_PX),

    // Intents.
    //
    // The grounds are COMPOSITED, not translucent — the same rule
    // `--ui-border-control` follows a few lines up, for the same reason:
    // contrast against a translucent value is only defined once something
    // flattens it, and here that something is whatever a consumer puts the
    // badge on. The audit flattens over `bg-base`, so a 14% tint measured
    // ~4.8:1 there and then went UNDER AA the moment the same Badge sat on a
    // Table's `bg-elevated` mat or a `bg-sunken` well — measured on the
    // pale-yellow stress brand: warning 4.87 on the page, 4.57 on elevated,
    // 4.47 on sunken; danger 4.75 / 4.45 / 4.36. Nothing was wrong with the
    // ink; the ground moved under it. Theme zero's authored light intents are
    // already opaque ramp-90 steps, so this makes every brand behave the way
    // the designed theme always has, and makes the audited number the number
    // a consumer actually gets.
    "--ui-intent-success-fg": legibleOn(INTENT_HUES.success, colors.bg),
    "--ui-intent-success-bg": flatten(withAlpha(INTENT_HUES.success, 0.14), colors.bg),
    "--ui-intent-warning-fg": legibleOn(INTENT_HUES.warning, colors.bg),
    "--ui-intent-warning-bg": flatten(withAlpha(INTENT_HUES.warning, 0.14), colors.bg),
    "--ui-intent-danger-fg": legibleOn(INTENT_HUES.danger, colors.bg),
    "--ui-intent-danger-bg": flatten(withAlpha(INTENT_HUES.danger, 0.14), colors.bg),
    "--ui-intent-danger-bg-hover": flatten(withAlpha(INTENT_HUES.danger, 0.22), colors.bg),
    "--ui-intent-danger-border": withAlpha(INTENT_HUES.danger, 0.32),
    // Deeper than -fg: measured against the tint it actually sits on, at the
    // stricter floor a filled control deserves.
    "--ui-text-on-danger-subtle": legibleOn(
      INTENT_HUES.danger,
      flatten(withAlpha(INTENT_HUES.danger, 0.14), colors.bg),
      7,
    ),
    "--ui-intent-info-fg": legibleOn(INTENT_HUES.info, colors.bg),
    "--ui-intent-info-bg": flatten(withAlpha(INTENT_HUES.info, 0.14), colors.bg),

    // Categorical data
    "--ui-data-informational-fg": legibleOn(DATA_HUES.informational, colors.bg),
    "--ui-data-informational-bg": withAlpha(DATA_HUES.informational, 0.14),
    "--ui-data-informational-solid": legibleOn(DATA_HUES.informational, colors.bg, 3),
    "--ui-data-commercial-fg": legibleOn(DATA_HUES.commercial, colors.bg),
    "--ui-data-commercial-bg": withAlpha(DATA_HUES.commercial, 0.14),
    "--ui-data-commercial-solid": legibleOn(DATA_HUES.commercial, colors.bg, 3),
    "--ui-data-transactional-fg": legibleOn(DATA_HUES.transactional, colors.bg),
    "--ui-data-transactional-bg": withAlpha(DATA_HUES.transactional, 0.14),
    "--ui-data-transactional-solid": legibleOn(DATA_HUES.transactional, colors.bg, 3),
    "--ui-data-navigational-fg": legibleOn(DATA_HUES.navigational, colors.bg),
    "--ui-data-navigational-bg": withAlpha(DATA_HUES.navigational, 0.14),
    "--ui-data-navigational-solid": legibleOn(DATA_HUES.navigational, colors.bg, 3),

    // Categorical data, ordinal slots (ADR 0023). Same recipe as the named
    // roles: the mark at 3:1 (SC 1.4.11), the ink at AA, the wash at 14%.
    "--ui-data-cat-1-fg": legibleOn(catHues[0], colors.bg),
    "--ui-data-cat-1-bg": withAlpha(catHues[0], 0.14),
    "--ui-data-cat-1-solid": legibleOn(catHues[0], colors.bg, 3),
    "--ui-data-cat-2-fg": legibleOn(catHues[1], colors.bg),
    "--ui-data-cat-2-bg": withAlpha(catHues[1], 0.14),
    "--ui-data-cat-2-solid": legibleOn(catHues[1], colors.bg, 3),
    "--ui-data-cat-3-fg": legibleOn(catHues[2], colors.bg),
    "--ui-data-cat-3-bg": withAlpha(catHues[2], 0.14),
    "--ui-data-cat-3-solid": legibleOn(catHues[2], colors.bg, 3),
    "--ui-data-cat-4-fg": legibleOn(catHues[3], colors.bg),
    "--ui-data-cat-4-bg": withAlpha(catHues[3], 0.14),
    "--ui-data-cat-4-solid": legibleOn(catHues[3], colors.bg, 3),
    "--ui-data-cat-5-fg": legibleOn(catHues[4], colors.bg),
    "--ui-data-cat-5-bg": withAlpha(catHues[4], 0.14),
    "--ui-data-cat-5-solid": legibleOn(catHues[4], colors.bg, 3),
    "--ui-data-cat-6-fg": legibleOn(catHues[5], colors.bg),
    "--ui-data-cat-6-bg": withAlpha(catHues[5], 0.14),
    "--ui-data-cat-6-solid": legibleOn(catHues[5], colors.bg, 3),
    "--ui-data-cat-7-fg": legibleOn(catHues[6], colors.bg),
    "--ui-data-cat-7-bg": withAlpha(catHues[6], 0.14),
    "--ui-data-cat-7-solid": legibleOn(catHues[6], colors.bg, 3),
    "--ui-data-cat-8-fg": legibleOn(catHues[7], colors.bg),
    "--ui-data-cat-8-bg": withAlpha(catHues[7], 0.14),
    "--ui-data-cat-8-solid": legibleOn(catHues[7], colors.bg, 3),

    // Magnitude ramps (ADR 0008, amendment 2026-12-18): fill, then the ink a
    // value printed on it takes. Step 1 is the least and nearest the page.
    "--ui-data-seq-1": seqRamp[0]!,
    "--ui-data-seq-2": seqRamp[1]!,
    "--ui-data-seq-3": seqRamp[2]!,
    "--ui-data-seq-4": seqRamp[3]!,
    "--ui-data-seq-5": seqRamp[4]!,
    "--ui-data-seq-6": seqRamp[5]!,
    "--ui-data-seq-7": seqRamp[6]!,
    "--ui-data-div-neg-3": divRamp[0],
    "--ui-data-div-neg-2": divRamp[1],
    "--ui-data-div-neg-1": divRamp[2],
    "--ui-data-div-mid": divRamp[3],
    "--ui-data-div-pos-1": divRamp[4],
    "--ui-data-div-pos-2": divRamp[5],
    "--ui-data-div-pos-3": divRamp[6],
    "--ui-text-on-data-seq-1": onStep(seqRamp[0]!),
    "--ui-text-on-data-seq-2": onStep(seqRamp[1]!),
    "--ui-text-on-data-seq-3": onStep(seqRamp[2]!),
    "--ui-text-on-data-seq-4": onStep(seqRamp[3]!),
    "--ui-text-on-data-seq-5": onStep(seqRamp[4]!),
    "--ui-text-on-data-seq-6": onStep(seqRamp[5]!),
    "--ui-text-on-data-seq-7": onStep(seqRamp[6]!),
    "--ui-text-on-data-div-neg-3": onStep(divRamp[0]),
    "--ui-text-on-data-div-neg-2": onStep(divRamp[1]),
    "--ui-text-on-data-div-neg-1": onStep(divRamp[2]),
    "--ui-text-on-data-div-mid": onStep(divRamp[3]),
    "--ui-text-on-data-div-pos-1": onStep(divRamp[4]),
    "--ui-text-on-data-div-pos-2": onStep(divRamp[5]),
    "--ui-text-on-data-div-pos-3": onStep(divRamp[6]),

    // Shape
    "--ui-control-radius-sm": px(shape.controlShape === "full" ? radius.pill : radius.sm),
    "--ui-control-radius-md": px(shape.controlShape === "full" ? radius.pill : radius.md),
    "--ui-field-shape-inset": shape.controlShape === "full" ? "var(--ui-space-xs)" : "0px",
    "--ui-field-shape-end-sm": shape.controlShape === "full" ? "calc(var(--ui-space-xs) - var(--ui-stroke-hairline))" : "var(--ui-field-sm-inset)",
    "--ui-field-shape-end-md": shape.controlShape === "full" ? "calc(var(--ui-space-sm) - var(--ui-stroke-hairline))" : "var(--ui-field-md-inset)",
    "--ui-field-shape-end-lg": shape.controlShape === "full" ? "calc(var(--ui-space-sm) - var(--ui-stroke-hairline))" : "var(--ui-field-lg-inset)",
    "--ui-radius-sm": px(radius.sm),
    "--ui-radius-md": px(radius.md),
    "--ui-radius-lg": px(radius.lg),
    "--ui-radius-xl": px(radius.xl),
    "--ui-radius-2xl": px(radius["2xl"]),
    "--ui-radius-full": px(radius.pill),
    "--ui-stroke-default": strokePx(strokeBase),
    "--ui-stroke-hairline": strokePx(strokeBase * 1.5),
    "--ui-stroke-thick": strokePx(strokeBase * 2),
    // Four steps, each with a ROLE rather than a size (ADR 0016): sm is the
    // raised control, md the attached panel, lg the surface floating free of
    // the layout, xl the surface that has taken the whole screen. sm is the
    // approved elevation language (Modal Example: 0 0.5px 1.5px ink@0.16 —
    // surfaces separate by tint, the shadow is a whisper); the larger steps
    // were engineering defaults until the editor sheets gave them consumers.
    "--ui-shadow-sm": step("sm"),
    "--ui-shadow-md": step("md"),
    "--ui-shadow-lg": step("lg"),
    "--ui-shadow-xl": step("xl"),
    // The same four elevations lit from below, for a surface anchored to the
    // BOTTOM edge of the viewport. Not a fifth step — the same step, cast the
    // other way, so the pair can never drift apart.
    "--ui-shadow-sm-up": step("sm", -1),
    "--ui-shadow-md-up": step("md", -1),
    "--ui-shadow-lg-up": step("lg", -1),
    "--ui-shadow-xl-up": step("xl", -1),

    // Typography
    "--ui-font-body": seed.typography?.fontBody ?? "Aspekta, ui-sans-serif, system-ui, sans-serif",
    "--ui-font-display": seed.typography?.fontDisplay ?? "Aspekta, ui-sans-serif, system-ui, sans-serif",
    ...type,
    ...typeAttributes(seed),

    // Chrome
    "--ui-nav-bg": navBg,
    "--ui-nav-ink": navInk,
    // `secondary`, not `muted`: the sheet renders second-level items in
    // secondary ink, and muted was a step too faint for a whole nav level.
    "--ui-nav-ink-muted": navStyle === "accent" ? withAlpha(navInk, 0.72) : towardL(colors.textPrimary, colors.textMuted, 0.5),
    "--ui-nav-border": navStyle === "accent" ? withAlpha(navInk, 0.16) : colors.border,
    // Unavailable, and it must READ as unavailable rather than merely quiet:
    // half-way between the muted ink and the rail itself, so it sits clearly
    // below --ui-nav-ink-muted without vanishing. WCAG exempts disabled
    // controls from contrast, which is a permission and not a target.
    "--ui-nav-ink-disabled": towardL(navInk, navBg, 0.62),
    "--ui-nav-hover-bg": navHoverBg,
    "--ui-nav-active-bg": navActiveBg,
    // The active label is TEXT ON THE RAIL, so it clears AA against the rail's
    // own background rather than the page's.
    // Floored against the FILL it sits on, composited first — contrast against
    // a translucent value is undefined until it is. The sheet used
    // --ui-text-placeholder here, the faintest role in the scale, which made
    // the current page less prominent than its unselected siblings.
    //
    // There is deliberately no fourth fill for "current AND hovered", and the
    // reason is a constraint rather than a shrug. A step past `active-bg` is
    // an accent WASH under `tinted`, so with a dark accent it lands darker and
    // with a light one lighter — the two grounds straddle the ink, `legibleOn`
    // flips to the opposite ink for one of them, and no single value clears
    // both. Three fills the resolver can always satisfy beat four that break a
    // brand style. Header can afford its fourth step because the page family
    // has three independent surface roles; the nav family has one and derives
    // the rest.
    "--ui-nav-active-ink":
      navStyle === "accent"
        ? navInk
        : legibleOn(colors.textPrimary, flatten(navActiveBg, navBg), AA_TEXT),
    "--ui-nav-width": "17rem",
    // 3rem, and the number is DRAWN rather than chosen. It shipped as 3.5rem
    // while nothing rendered it — a reserved guess — and two written records
    // then disagreed with it and with each other (48px in TODO, 50px in
    // sidebar.doc). The artboard settles it: the rail declares no width at all,
    // it is `fit-content` around a row of `space-sm` padding on the shared 32px
    // chrome control, so 8 + 32 + 8 = 48. A token nothing consumes is a guess
    // until the first component measures it (ADR 0015).
    "--ui-nav-rail-width": "3rem",
    // 26rem is the 416px the Modal sheet draws. lg is DERIVED for
    // content-heavy dialogs; no second width is drawn.
    "--ui-dialog-width-md": "26rem",
    "--ui-dialog-width-lg": "40rem",
    "--ui-content-width": `${clamp(seedNumber(seed.chrome?.contentWidthPx, SEED_BOUNDS.contentWidthPx.default), SEED_BOUNDS.contentWidthPx.min, SEED_BOUNDS.contentWidthPx.max)}px`,
    "--ui-section-gap": seed.chrome?.sectionGap ?? "4rem",
    "--ui-logo-height": seed.chrome?.logoHeight ?? "2rem",
  };

  // Recomputed in `resolveTheme` once an authored map has landed, so an
  // authored surface, nav or ink is the one every alpha is derived from.
  return Object.assign(theme, glassTokens(theme, dark ? "dark" : "light"));
}

/**
 * The slider ramp: two stops along the accent, stepping AWAY FROM THE INK.
 *
 * One function so the pre-audit derivation and the post-audit rebuild cannot
 * describe two different ramps. The far stop moves away from the ink — darker
 * in a light scheme, lighter in a dark one — so it can only gain contrast
 * against the track, never lose it; only the near stop needs the floor, and
 * the near stop is the audited role.
 */
function accentRamp(nearStop: string, awayFromInk: number): string {
  return `linear-gradient(in oklab 90deg, ${nearStop} 0%, ${shiftL(nearStop, awayFromInk * -0.09)} 100%)`;
}

// ── Contrast audit ──────────────────────────────────────────────────────

/**
 * Walk every declared pair and nudge the foreground until it clears AA.
 *
 * Adjustments are returned, not swallowed: a theme editor can then tell the
 * author "we adjusted your link colour for legibility" instead of silently
 * shipping either a contrast failure or a colour they did not choose.
 */
function auditContrast(theme: ResolvedTheme): ContrastAdjustment[] {
  const adjustments: ContrastAdjustment[] = [];

  const audit = (
    pairs: ReadonlyArray<readonly [BrandableToken, BrandableToken]>,
    floor: number,
  ) => {
    for (const [fgToken, bgToken] of pairs) {
      const fg = theme[fgToken];
      // Translucent backgrounds are composited over the page first — contrast
      // against something you can see through is not a defined quantity.
      const bg = flatten(theme[bgToken], theme["--ui-bg-base"]);

      const before = contrastRatio(fg, bg);
      if (before >= floor) continue;

      const fixed = legibleOn(fg, bg, floor);
      const after = contrastRatio(fixed, bg);
      if (fixed === fg) continue;

      theme[fgToken] = fixed;
      adjustments.push({ token: fgToken, against: bgToken, from: fg, to: fixed, ratioBefore: round(before, 2), ratioAfter: round(after, 2) });
    }
  };

  // Text first: if it moves --ui-border-focus's source colour the non-text
  // pass re-checks the result, never the other way around.
  audit(CONTRAST_PAIRS, AA_TEXT);
  // WCAG 2.2 SC 1.4.11 — non-text boundaries that identify a control.
  audit(NONTEXT_CONTRAST_PAIRS, 3);

  return adjustments;
}

// ── Public API ──────────────────────────────────────────────────────────

export function resolveTheme(seed: ThemeSeed, options: ResolveOptions = {}): ResolveResult {
  const issues = validateSeed(seed);
  const scheme = options.scheme ?? (isDark(seed.colors.bg) ? "dark" : "light");
  const colors = colorsFor(seed, scheme);

  const theme = options.authored
    ? { ...derive(seed, colors), ...options.authored }
    : derive(seed, colors);
  // Glass is derived from the inks it carries, so it is derived from the
  // inks the theme SHIPS: after an authored map has landed (theme zero
  // authors its surface and its inks) and after the audit, which only ever
  // moves an ink AWAY from its ground. Derived before the audit too, so the
  // audit holds a pair that exists; that value is never thinner than the
  // final one, so the audit has nothing to move for glass unless even an
  // opaque surface cannot carry the ink — then it moves the ink, as for any
  // ground, and the alpha stays 1.
  // Glass is derived HERE rather than in `derive`, so an authored surface,
  // nav or ink is the one every glass alpha is derived from.
  const deriveGlass = () => Object.assign(theme, glassTokens(theme, scheme));
  deriveGlass();
  const adjustments = auditContrast(theme);
  deriveGlass();

  // `--ui-focus-ring` is DERIVED-ONLY (ADR 0020 §2): it always gets
  // recomposed below, from its own colour/width/offset, so it can never
  // disagree with the tokens that state its geometry. An authored value here
  // would be silently discarded by that recomposition — which is exactly how
  // theme zero used to author this string by hand, twice, beside the two
  // tokens it duplicated. Flagged rather than silent, so the next edit to an
  // authored map does not reintroduce that trap unnoticed.
  if (options.authored && "--ui-focus-ring" in options.authored) {
    issues.push({
      path: "authored.--ui-focus-ring",
      severity: "error",
      message:
        "is derived from --ui-focus-ring-color, -width and -offset and is always recomposed — " +
        "author --ui-focus-ring-color instead, this value is discarded",
    });
  }

  // The composite ring LAST: after an authored ring colour or page colour
  // has landed and after the audit may have nudged the colour, so the
  // box-shadow draws exactly the colour and width the other tokens state.
  theme["--ui-focus-ring"] = focusRing(
    theme["--ui-bg-base"],
    theme["--ui-focus-ring-color"],
    parseFloat(theme["--ui-focus-ring-offset"]),
    parseFloat(theme["--ui-focus-ring-width"]),
  );

  return { theme, adjustments, issues };
}

export interface ResolvedPair {
  light: ResolvedTheme;
  dark: ResolvedTheme;
  adjustments: { light: ContrastAdjustment[]; dark: ContrastAdjustment[] };
  issues: SeedValidationIssue[];
}

/** Both schemes at once — what the CSS emitter needs to write `light-dark()`. */
export function resolveThemePair(
  seed: ThemeSeed,
  options: { authored?: { light?: Partial<ResolvedTheme>; dark?: Partial<ResolvedTheme> } } = {},
): ResolvedPair {
  const light = resolveTheme(seed, { scheme: "light", ...(options.authored?.light ? { authored: options.authored.light } : {}) });
  const dark = resolveTheme(seed, { scheme: "dark", ...(options.authored?.dark ? { authored: options.authored.dark } : {}) });
  return {
    light: light.theme,
    dark: dark.theme,
    adjustments: { light: light.adjustments, dark: dark.adjustments },
    issues: light.issues,
  };
}

/** Tokens the resolver failed to produce. Always empty if it type-checks —
 *  exported so tests can assert that at runtime too, for the JS consumers who
 *  do not get the compile-time guarantee. */
export function missingTokens(theme: ResolvedTheme): BrandableToken[] {
  return BRANDABLE_TOKENS.filter((t) => {
    const value = theme[t];
    return value === undefined || value === "";
  });
}
