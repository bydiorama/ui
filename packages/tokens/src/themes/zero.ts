/**
 * Theme zero — Diorama's own look.
 *
 * APPROVED VALUES (Paper handover, 2026-08-03; ADR 0008). The provisional
 * neutrals are gone: the seed below is the approved warm-grey ramp and the
 * brand blue, and `ZERO_AUTHORED` pins every semantic colour role to its
 * approved ramp step.
 *
 * Why an authored map exists at all: for Diorama's own theme, the *design* is
 * the source of truth and the resolver's derivation is an approximation of it.
 * Client brand themes take the pure-derivation path from an ordinary seed —
 * which keeps the honesty rule (if theming breaks for clients it breaks for
 * us first) because both paths share the same contract, completeness check
 * and contrast audit. See ADR 0008 for the boundary: `authored` is not a
 * brand-author surface.
 */

import { BLUE, DARK, GREEN, LAVENDER, NEUTRAL, ORANGE, RED } from "../palette.ts";
import { flatten } from "../color.ts";
import type { ResolvedTheme } from "../contract.ts";
import type { ThemeSeed } from "../seed.ts";

/**
 * An authored dark intent ground, COMPOSITED over the dark surface.
 *
 * The handover writes these as `rgba(...)` literals because a flat Paper file
 * cannot hold a `light-dark()` pair — a transcription convenience, not a
 * decision that the ground is translucent. Left translucent it is: the light
 * column authors opaque ramp-90 steps, and the same token in dark measured
 * 5.68:1 on the page and 7.79:1 on a card, because the ink's ground depended
 * on what a consumer put the Banner or Badge on. The audit only ever sees the
 * page. Composited here, so the measured number is the number everywhere and
 * the two columns are built the same way. The alpha and the ground are both
 * still visible in the call, so the drawn value is not lost.
 *
 * Over the SURFACE, not the page, since the 2026-11-03 dark ramp (ADR 0008
 * amendment): a Badge lives in a Table or a card far more often than on the
 * bare page, and the approved boards tint over the card.
 */
const onDarkSurface = (tint: string) => flatten(tint, DARK[10]);

export const THEME_ZERO: ThemeSeed = {
  colors: {
    bg: NEUTRAL[100],
    surface: NEUTRAL[98],
    muted: NEUTRAL[90],
    textPrimary: NEUTRAL[0],
    textMuted: NEUTRAL[40],
    border: NEUTRAL[80],
    accent: BLUE[80], // #9EDBF3 — THE brand colour.
  },

  // Authored rather than derived (ADR 0006(b)). The dark scheme is WARM INK
  // (ADR 0008, amended 2026-11-03): a near-black page carrying more warm tint
  // than the light ramp, with every surface one clear step above it. It
  // replaces the mid-grey neutral-20 ground, which inverted elevation — the
  // page sat lighter than the cards on it.
  dark: {
    bg: DARK[6],
    surface: DARK[10],
    muted: DARK[10],
    textPrimary: DARK[97],
    textMuted: DARK[66],
    border: DARK[19],
    accent: BLUE[80],
  },

  typography: {
    baseSize: 16,
    // Aspekta is the system's single typeface (ADR 0007) — body and display
    // differ by weight and scale, not by family. The scale itself is the
    // authored table in resolve.ts (ADR 0009).
    fontBody: "Aspekta, ui-sans-serif, system-ui, sans-serif",
    fontDisplay: "Aspekta, ui-sans-serif, system-ui, sans-serif",
  },

  shape: {
    radiusPx: { sm: 4, md: 8, lg: 16, xl: 24, "2xl": 32, pill: 999 },
    borderWidthPx: 1,
    shadow: "standard",
  },

  chrome: {
    navStyle: "page",
    contentWidthPx: 880,
    sectionGap: "4rem",
    logoHeight: "2rem",
  },
};

/**
 * The approved semantic mapping — role → ramp step, exactly as the handover
 * sheet draws it. Colour roles only: type sizes, radii, chrome and shadows
 * derive correctly from the seed already.
 */
export const ZERO_AUTHORED: { light: Partial<ResolvedTheme>; dark: Partial<ResolvedTheme> } = {
  light: {
    // Text
    "--ui-text-primary": NEUTRAL[0],
    "--ui-text-secondary": NEUTRAL[10],
    "--ui-text-muted": NEUTRAL[40],
    "--ui-text-placeholder": NEUTRAL[40],
    "--ui-text-disabled": NEUTRAL[70],
    "--ui-text-inverse": NEUTRAL[95],
    "--ui-text-link": BLUE[40],
    "--ui-text-link-hover": BLUE[20],
    "--ui-text-on-accent": NEUTRAL[0],
    "--ui-text-on-emphasis": NEUTRAL[100],
    "--ui-text-on-muted": NEUTRAL[0],
    "--ui-text-on-danger-solid": NEUTRAL[100],
    // The sheet's own inverse ink over a photograph. Kept verbatim — what the
    // handover got wrong here was the SCRIM's strength, not the ink: at the
    // drawn 48% this pair measures 2.81:1, at the shipped 72% it measures
    // 6.14:1. Pinned in both schemes because a photograph is a photograph.
    "--ui-text-on-media": NEUTRAL[95],
    // The sheet draws neutral-80, which measures 4.62:1 on the shipped scrim —
    // over the line, so the drawing survives. It is pinned as a ROLE rather
    // than left as the raw palette step the sheet reached for.
    "--ui-text-on-media-muted": NEUTRAL[80],

    // Surfaces. Elevation separates by warm tint + shadow, not lightness —
    // the sheet's "ascending visual weight" reading (ADR 0008).
    "--ui-bg-base": NEUTRAL[100],
    "--ui-bg-surface": NEUTRAL[98],
    "--ui-bg-elevated": NEUTRAL[95],
    "--ui-bg-sunken": NEUTRAL[90],
    "--ui-bg-field": NEUTRAL[100],
    // Fields, per GROUND (ADR 0017). On the page the field is flush with it
    // and the hairline does the identifying; on a chrome surface it is a real
    // well, one step below the panel.
    //
    // `field-disabled` and `field-chrome` are the SAME VALUE, and that is the
    // finding rather than a slip: neutral-90 under a white page reads as
    // unavailable, and the identical neutral-90 inside a neutral-95 inspector
    // reads as a well you can type into. A fill means nothing on its own — it
    // means something against the floor it is cut from. Naming them separately
    // is what stops the editor's recessed field being drawn in what the page
    // uses for disabled, which is exactly what happened before this existed.
    "--ui-bg-field-disabled": NEUTRAL[90],
    "--ui-bg-field-chrome": NEUTRAL[90],
    "--ui-bg-field-chrome-disabled": NEUTRAL[80],
    // Theme zero AUTHORS bg-elevated as neutral-95, while the derivation
    // shifts surface lighter — so the aliased nav fill has to be pinned too,
    // or it lands nearly white and the current item disappears.
    // The rail's ramp, pinned for the same reason nav-active-bg is: theme zero
    // authors bg-elevated as neutral-95, so an unpinned derivation lands
    // nearly white and the steps stop separating.
    "--ui-nav-hover-bg": NEUTRAL[98],
    "--ui-nav-active-bg": NEUTRAL[95],
    "--ui-gradient-brand": `linear-gradient(in oklab 270deg, ${BLUE[80]} 0%, ${LAVENDER[80]} 50%, ${RED[80]} 100%)`,
    // The slider ramp exactly as the sheet draws it. Pinned in BOTH schemes
    // because the design is the same sweep on either ground.
    "--ui-gradient-accent": `linear-gradient(in oklab 90deg, ${BLUE[80]} 50%, ${BLUE[70]} 100%)`,
    "--ui-bg-muted": NEUTRAL[90],
    // The Skeleton sheet's sweep peak: 1.19:1 above the well.
    "--ui-bg-placeholder-sheen": NEUTRAL[98],
    "--ui-bg-overlay": NEUTRAL[80],
    // The media ground the sheet draws its scrim from: neutral-0, the ramp own darkest step.
    "--ui-bg-media": NEUTRAL[0],
    // neutral-0 at 72% over white. Written out because it is a COMPOSITE, not
    // a ramp step — `resolve.test.ts` recomputes it from the two values above
    // and fails if this literal ever stops matching.
    "--ui-bg-media-floor": "#5c5b59",
    "--ui-bg-hover": NEUTRAL[90],
    "--ui-bg-active": NEUTRAL[80],
    // The value the sheet already draws for a selected tab. Pinned so the
    // light drawing is unchanged; only dark, which was derived and unreadable,
    // moves. Dark is left to derivation, which now steps the right way.
    "--ui-bg-selected": NEUTRAL[90],
    "--ui-bg-accent": BLUE[80],
    "--ui-bg-accent-hover": BLUE[70],
    "--ui-bg-accent-active": BLUE[60],
    "--ui-bg-accent-subtle": BLUE[90],
    // The Table sheet's selected+hover row, which it drew as a raw hex. Not a
    // palette step: it sits between blue-90 and blue-80, which is the whole
    // reason the design reached for a literal. Pinned so the light drawing is
    // exact; dark is left to derivation.
    "--ui-bg-accent-subtle-hover": "#C3DBE7",
    // NOT pinned to a palette step: blue-60 measures under 3:1 on the sunken
    // well and the audit rejected it. The derivation floors the brand accent
    // at 3:1 instead, which is the whole point of the role.
    "--ui-bg-emphasis": NEUTRAL[0],
    "--ui-bg-emphasis-hover": NEUTRAL[10],
    "--ui-bg-emphasis-active": NEUTRAL[20],
    // The inverse SURFACE, which in light happens to be the same three values
    // emphasis is pinned to — and is a different role all the same: these
    // three invert in dark and emphasis' do not. That is the whole difference,
    // and it is the reason the Stop control could not reuse emphasis.
    "--ui-bg-inverse": NEUTRAL[0],
    "--ui-bg-inverse-hover": NEUTRAL[10],
    "--ui-bg-inverse-active": NEUTRAL[20],
    // The inverse band's muted ink, WARM (Inverse grounds #36, Derived gap
    // closed 2026-11-03). The resolver steps lightness only, so it derived a
    // neutral #A7A7A7 — the one cool grey on a warm band. neutral-70 sits at
    // the same lightness and clears AA on every inverse step: 8.01 on the
    // band, 6.47 on its hover, 4.94 on its pressed fill.
    "--ui-text-inverse-muted": NEUTRAL[70],
    "--ui-bg-danger-solid": RED[40],

    // Borders (ADR 0010)
    "--ui-border-subtle": NEUTRAL[80],
    "--ui-border-default": NEUTRAL[70],
    "--ui-border-control": NEUTRAL[60],
    "--ui-border-strong": NEUTRAL[40],
    "--ui-border-focus": BLUE[40],
    "--ui-focus-ring-color": BLUE[40],

    // Intents — fg on step 40, ground on step 90
    "--ui-intent-success-fg": GREEN[40],
    "--ui-intent-success-bg": GREEN[90],
    "--ui-intent-warning-fg": ORANGE[40],
    "--ui-intent-warning-bg": ORANGE[90],
    "--ui-intent-danger-fg": RED[40],
    "--ui-intent-danger-bg": RED[90],
    "--ui-intent-danger-bg-hover": RED[80],
    "--ui-intent-danger-border": RED[80],
    "--ui-text-on-danger-subtle": RED[20],
    "--ui-intent-info-fg": BLUE[40],
    "--ui-intent-info-bg": BLUE[90],

    // Categorical data — fg 40, ground 90, solid 60
    "--ui-data-informational-fg": BLUE[40],
    "--ui-data-informational-bg": BLUE[90],
    "--ui-data-informational-solid": BLUE[60],
    "--ui-data-commercial-fg": ORANGE[40],
    "--ui-data-commercial-bg": ORANGE[90],
    "--ui-data-commercial-solid": ORANGE[60],
    "--ui-data-transactional-fg": GREEN[40],
    "--ui-data-transactional-bg": GREEN[90],
    "--ui-data-transactional-solid": GREEN[60],
    "--ui-data-navigational-fg": LAVENDER[40],
    "--ui-data-navigational-bg": LAVENDER[90],
    "--ui-data-navigational-solid": LAVENDER[60],
    // Ordinal chart slots (ADR 0023): the vivid set from the Paper Charts
    // page. Pinned so the approved marks are the audit's input, not its output.
    "--ui-data-cat-1-solid": "#099DC4",
    "--ui-data-cat-2-solid": "#DB7605",
    "--ui-data-cat-3-solid": "#837CFE",
    "--ui-data-cat-4-solid": "#01A056",
    "--ui-data-cat-5-solid": "#C35BCB",
    "--ui-data-cat-6-solid": "#018D82",
    "--ui-data-cat-7-solid": "#5C6402",
    "--ui-data-cat-8-solid": "#B82164",
    // The Heatmap's magnitude ramps (ADR 0008, amendment 2026-12-18), from
    // the Paper Heatmap sheet. Step 5 is the sheet's #528BA0, not the
    // Palette's first #51899E: no ink cleared 4.5:1 there (4.43 and 3.50).
    "--ui-data-seq-1": "#D1F1FE",
    "--ui-data-seq-2": "#ABDDF1",
    "--ui-data-seq-3": "#8BC4DB",
    "--ui-data-seq-4": "#6DA8BF",
    "--ui-data-seq-5": "#528BA0",
    "--ui-data-seq-6": "#396879",
    "--ui-data-seq-7": "#224552",
    "--ui-data-div-neg-3": ORANGE[40],
    "--ui-data-div-neg-2": ORANGE[60],
    "--ui-data-div-neg-1": ORANGE[80],
    "--ui-data-div-mid": NEUTRAL[90],
    "--ui-data-div-pos-1": BLUE[80],
    "--ui-data-div-pos-2": BLUE[60],
    "--ui-data-div-pos-3": BLUE[40],
    // A label on each step: the page's ink up to step 5, the inverse ink on
    // the two darkest (the sheet's table, light column).
    "--ui-text-on-data-seq-1": NEUTRAL[0],
    "--ui-text-on-data-seq-2": NEUTRAL[0],
    "--ui-text-on-data-seq-3": NEUTRAL[0],
    "--ui-text-on-data-seq-4": NEUTRAL[0],
    "--ui-text-on-data-seq-5": NEUTRAL[0],
    "--ui-text-on-data-seq-6": NEUTRAL[95],
    "--ui-text-on-data-seq-7": NEUTRAL[95],
    "--ui-text-on-data-div-neg-3": NEUTRAL[95],
    "--ui-text-on-data-div-neg-2": NEUTRAL[0],
    "--ui-text-on-data-div-neg-1": NEUTRAL[0],
    "--ui-text-on-data-div-mid": NEUTRAL[0],
    "--ui-text-on-data-div-pos-1": NEUTRAL[0],
    "--ui-text-on-data-div-pos-2": NEUTRAL[0],
    "--ui-text-on-data-div-pos-3": NEUTRAL[95],
  },

  // WARM INK (ADR 0008, amended 2026-11-03) — the approved Paper boards
  // "B4 Draft, tuned" and "Test layout, Guidelines", role for role. Every
  // neutral is a DARK step; the accent family is unchanged from the handover's
  // dark portal.
  dark: {
    // Inks. The board's own steps, not NEUTRAL's light-scheme values reused:
    // each one measured against the surfaces it actually lands on.
    "--ui-text-secondary": DARK[84],
    "--ui-text-placeholder": DARK[59],
    "--ui-text-disabled": DARK[38],
    "--ui-text-on-muted": DARK[97],
    // Ink on the inverse and emphasis fills, which are PAPER in this scheme.
    // Pinned to the warm ink rather than left to the resolver's #101014, the
    // one cool near-black left in a warm palette.
    "--ui-text-inverse": NEUTRAL[0],
    "--ui-text-inverse-muted": NEUTRAL[40],
    // The destructive fill derives to red-40 on this page, which takes LIGHT
    // ink (5.2:1) — the warm primary rather than the resolver's pure white.
    "--ui-text-on-danger-solid": DARK[97],

    // Surfaces. Elevation goes UP from the page in dark as it does in light —
    // the old mid-grey page sat above its own cards.
    "--ui-bg-elevated": DARK[16],
    // SUNKEN IS A FILL IN DARK, NOT A RECESS — a departure from the approved
    // boards, which only drew it on a Table (avatars, neutral badges). Near
    // black there is no room below the page: a recess the boards' depth
    // (#14110E) measured 1.03:1 against it, so every page-level use — Skeleton,
    // Progress track, the neutral Banner, EmptyState's tile, Thumbnail and
    // AspectRatio placeholders — disappeared. Deep enough to read (L* ~2) it
    // is a hole through every card. A lighter neutral fill reads on all three
    // grounds (page 1.50, surface 1.41, elevated 1.22), carries muted ink at
    // 4.67:1, and agrees with the intent fills, which are lighter than the
    // page too. It sits one step ABOVE `border-subtle`, not on it: DotPattern
    // draws its dots in border-subtle on a sunken container, and at the first
    // fill tried (#33302D, 1.04:1) the dots vanished. 1.12 here, light's 1.16.
    "--ui-bg-sunken": DARK[22],
    // The sweep's peak, 1.79:1 above the sunken fill. The Skeleton sheet first
    // drew DARK[28] (1.22:1, light's step) and review found it too faint.
    "--ui-bg-placeholder-sheen": DARK[38],

    // Fields, per GROUND (ADR 0017, amended 2026-11-03). On the page the field
    // is a shallow well, 1.04:1 under it, and the hairline does the
    // identifying — light's own rule, where the field IS the page. The
    // 2026-10-05 amendment moved the dark field ABOVE the surface because the
    // old one was a hole: neutral-0 at 1.62:1 under its Sheet. At 1.05:1 that
    // failure cannot recur, and the approved boards draw the field as a well.
    //
    // On chrome the well is one panel step down, as in light. Both disabled
    // fills go the OTHER way from their well — a flat fill, not a deeper cut,
    // because a disabled field drawn deeper than an enabled one reads as the
    // more emphatic of the two.
    "--ui-bg-field": DARK[5],
    "--ui-bg-field-disabled": DARK[12],
    "--ui-bg-field-chrome": DARK[10],
    "--ui-bg-field-chrome-disabled": DARK[16],

    // The interaction ramp. Hover must step PAST `elevated`: the chrome
    // control rests on `elevated` and hovers on `bg-hover`, so a hover below
    // the raise reads as the control going dark under the pointer (the fill
    // stack test). The boards drew hover as a 5% wash, which is that defect on
    // the one control they did not draw hovered; the opaque steps here keep
    // the order on every ground.
    "--ui-bg-hover": DARK[18],
    "--ui-bg-active": DARK[20],
    "--ui-bg-selected": DARK[17],

    // Borders (ADR 0010): four opaque steps, measured on the page. Default sits
    // a step further out than the stack strictly needs (1.84:1, the stack asks
    // 1.61) so it clears the sunken fill by more than subtle does: DotPattern's
    // strong opt-in IS border-default on bg-sunken, and at #3E3A36 it measured
    // 1.08:1 there, fainter than the 1.12:1 default it exists to outdo.
    "--ui-border-subtle": DARK[19],
    "--ui-border-default": DARK[28],
    "--ui-border-control": DARK[53],
    "--ui-border-strong": DARK[66],

    // Navigation. The rail is one step above the page — the boards' sidebar —
    // and its current item takes the `elevated` step.
    "--ui-nav-bg": DARK[9],
    "--ui-nav-hover-bg": DARK[12],
    "--ui-nav-active-bg": DARK[16],
    "--ui-nav-ink-muted": DARK[84],
    "--ui-nav-active-ink": DARK[97],
    "--ui-nav-border": DARK[19],

    "--ui-gradient-brand": `linear-gradient(in oklab 270deg, ${BLUE[80]} 0%, ${LAVENDER[80]} 50%, ${RED[80]} 100%)`,
    // The slider ramp exactly as the sheet draws it. Pinned in BOTH schemes
    // because the design is the same sweep on either ground.
    "--ui-gradient-accent": `linear-gradient(in oklab 90deg, ${BLUE[80]} 50%, ${BLUE[70]} 100%)`,
    // The brand blue is the link, the focus ring and the accent at once: on a
    // ground this dark it clears 9.8:1 even on the accent wash, so there is no
    // reason to step down to blue-70 as the mid-grey page needed.
    "--ui-text-link": BLUE[80],
    "--ui-text-link-hover": BLUE[90],
    // Identical to light, and that is the point: the veil over a photograph
    // and the ink on it do not follow the page. Left to derivation, dark would
    // build the scrim from a dark-scheme accent and, worse, `--ui-text-inverse`
    // — which is near-BLACK in dark — is what the sheet reached for.
    "--ui-text-on-media": NEUTRAL[95],
    "--ui-text-on-media-muted": NEUTRAL[80],
    "--ui-bg-media": NEUTRAL[0],
    "--ui-bg-media-floor": "#5c5b59",
    "--ui-text-on-accent": NEUTRAL[0],
    // EMPHASIS INVERTS IN THIS SCHEME (2026-11-03). It stayed neutral-0 in both
    // schemes so the tooltip — its one consumer — would never be mistaken for
    // a menu. On the warm-ink ramp neutral-0 is the surface itself (1.00:1)
    // and the chip vanished. A paper chip keeps the rule the pin existed for:
    // nothing else in dark is a light, borderless fill.
    "--ui-bg-emphasis": NEUTRAL[95],
    "--ui-bg-emphasis-hover": NEUTRAL[90],
    "--ui-bg-emphasis-active": NEUTRAL[80],
    "--ui-text-on-emphasis": NEUTRAL[0],
    // Inverted, as it always was: the page's own ink used as a fill.
    "--ui-bg-inverse": NEUTRAL[95],
    "--ui-bg-inverse-hover": NEUTRAL[90],
    "--ui-bg-inverse-active": NEUTRAL[80],
    "--ui-bg-accent": BLUE[80],
    "--ui-bg-accent-hover": BLUE[70],
    "--ui-bg-accent-active": BLUE[60],
    // A lighter wash than the mid-grey page needed: on near-black the same
    // alpha reads twice as blue.
    "--ui-bg-accent-subtle": "rgba(158, 219, 243, 0.1)",
    // The dark counterpart of the light pin: more accent, not less, because
    // over a dark page hover reads as lighter. Pinned alongside its light twin
    // so the two cannot drift — a role authored in one scheme and derived in
    // the other is the shape of half the defects this file exists to prevent.
    "--ui-bg-accent-subtle-hover": "rgba(158, 219, 243, 0.16)",
    "--ui-bg-accent-legible": BLUE[80],
    "--ui-border-focus": BLUE[80],
    "--ui-focus-ring-color": BLUE[80],
    "--ui-intent-success-fg": GREEN[80],
    "--ui-intent-success-bg": onDarkSurface("rgba(70, 164, 105, 0.16)"),
    "--ui-intent-warning-fg": ORANGE[80],
    "--ui-intent-warning-bg": onDarkSurface("rgba(204, 128, 67, 0.16)"),
    // red-70, not red-80: on near-black red-80 is a pale pink that reads as
    // neutral text, and the destructive item stopped looking destructive.
    "--ui-intent-danger-fg": RED[70],
    "--ui-intent-danger-bg": onDarkSurface("rgba(212, 116, 74, 0.16)"),
    "--ui-intent-danger-bg-hover": onDarkSurface("rgba(212, 116, 74, 0.24)"),
    // NOT composited: this is a BORDER on a tinted surface, not a ground
    // carrying ink, so nothing measures an ink pair against it and letting the
    // panel beneath show through the edge is the drawn behaviour.
    "--ui-intent-danger-border": "rgba(212, 116, 74, 0.36)",
    "--ui-text-on-danger-subtle": RED[80],
    "--ui-intent-info-fg": BLUE[80],
    "--ui-intent-info-bg": onDarkSurface("rgba(87, 153, 177, 0.16)"),
    "--ui-data-informational-fg": BLUE[80],
    "--ui-data-commercial-fg": ORANGE[80],
    "--ui-data-transactional-fg": GREEN[80],
    "--ui-data-navigational-fg": LAVENDER[80],
    // Categorical fills at step 70: the derivation darkened the 60s toward the
    // page, and on near-black they went muddy beside the brand blue.
    "--ui-data-informational-solid": BLUE[70],
    "--ui-data-commercial-solid": ORANGE[70],
    "--ui-data-transactional-solid": GREEN[70],
    "--ui-data-navigational-solid": LAVENDER[70],
    // The vivid dark steps drawn on the Paper Charts page: the same hues,
    // re-toned for the warm-ink surface (4.83:1 or better for slots 1-3).
    "--ui-data-cat-1-solid": "#0993BD",
    "--ui-data-cat-2-solid": "#D57704",
    "--ui-data-cat-3-solid": "#8281FE",
    "--ui-data-cat-4-solid": "#02AE65",
    "--ui-data-cat-5-solid": "#CB63D3",
    "--ui-data-cat-6-solid": "#06A295",
    "--ui-data-cat-7-solid": "#929F01",
    "--ui-data-cat-8-solid": "#D4407B",
    // The ramps re-toned for the warm-ink page: the same hue, lightness
    // running UP from the ground, so step 7 is still the most.
    "--ui-data-seq-1": "#1A3D4A",
    "--ui-data-seq-2": "#2A596B",
    "--ui-data-seq-3": "#3F778C",
    "--ui-data-seq-4": "#5A96AC",
    "--ui-data-seq-5": "#7CB4CB",
    "--ui-data-seq-6": "#A2D3E7",
    "--ui-data-seq-7": "#C8EFFF",
    "--ui-data-div-neg-3": ORANGE[80],
    "--ui-data-div-neg-2": ORANGE[60],
    "--ui-data-div-neg-1": ORANGE[40],
    "--ui-data-div-mid": DARK[22],
    "--ui-data-div-pos-1": BLUE[40],
    "--ui-data-div-pos-2": BLUE[60],
    "--ui-data-div-pos-3": BLUE[80],
    // The page's (light) ink on the three darkest steps, the inverse (warm
    // near-black) from step 4 up.
    "--ui-text-on-data-seq-1": DARK[97],
    "--ui-text-on-data-seq-2": DARK[97],
    "--ui-text-on-data-seq-3": DARK[97],
    "--ui-text-on-data-seq-4": NEUTRAL[0],
    "--ui-text-on-data-seq-5": NEUTRAL[0],
    "--ui-text-on-data-seq-6": NEUTRAL[0],
    "--ui-text-on-data-seq-7": NEUTRAL[0],
    "--ui-text-on-data-div-neg-3": NEUTRAL[0],
    "--ui-text-on-data-div-neg-2": NEUTRAL[0],
    "--ui-text-on-data-div-neg-1": DARK[97],
    "--ui-text-on-data-div-mid": DARK[97],
    "--ui-text-on-data-div-pos-1": DARK[97],
    "--ui-text-on-data-div-pos-2": NEUTRAL[0],
    "--ui-text-on-data-div-pos-3": NEUTRAL[0],
  },
};

/** Theme zero, resolved the approved way. */
export const resolveZeroPairOptions = { authored: ZERO_AUTHORED } as const;
