#!/usr/bin/env node
// Every Tailwind utility a registry component uses must resolve to a variable
// the token theme actually emits.
//
// This catches the quietest failure mode in a token-bound component library:
// `hover:bg-accent-hover` against a theme with no `--color-accent-hover`
// produces no CSS at all. Nothing errors, nothing looks broken in review — the
// button simply has no hover state. Types cannot see it (they are strings),
// lint cannot see it (it is valid syntax), and a screenshot only shows it if
// someone happens to hover the right element.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT } from "./lib/manifest.mjs";
import { classesIn, stripComments, walk } from "./lib/classes.mjs";

const { toTailwindTheme, TYPE_ROLES, STEPPED_ROLES } = await import(
  join(ROOT, "packages/tokens/src/index.ts")
);

/**
 * The type sizes, from the type table itself. This was a name pattern
 * (`body-…`, `title-…`, `caption`) until `--ui-text-figure`, the first role
 * outside it: the pattern missed `text-figure`, the ink-intent fallback at
 * the end of the table caught it, and the gate demanded `--color-figure` —
 * a correct utility rejected because the list of roles lived here twice.
 */
// The density-stepped roles (ADR 0026) — `text-row`, `text-nav-row` — are
// sizes in the same namespace, minted from STEPPED_ROLES by the emitter.
const TYPE_SIZE_NAMES = [
  ...Object.keys(TYPE_ROLES).map((t) => t.replace(/^--ui-text-/, "")),
  ...Object.keys(STEPPED_ROLES),
];
const TYPE_SIZE = new RegExp(`^text-(${TYPE_SIZE_NAMES.join("|")})$`);

const declared = new Set(
  [...toTailwindTheme().matchAll(/^\s*(--[\w-]+):/gm)].map((m) => m[1]),
);

/**
 * Every `--ui-*` the token layer emits, from the contract rather than from the
 * Tailwind theme.
 *
 * The theme above is the UTILITY namespace (`--color-*`, `--spacing-*`); its
 * values are `var(--ui-*)`, and several contract tokens deliberately mint no
 * utility at all (`--ui-focus-ring`, the durations, the easings). Rule C below
 * needs the other list — what a component may legally reach for with the
 * parens syntax.
 */
const { BRANDABLE_TOKENS, FIXED_TOKENS, SCHEME_ONLY_TOKENS } = await import(
  join(ROOT, "packages/tokens/src/contract.ts")
);
const contractTokens = new Set([...BRANDABLE_TOKENS, ...FIXED_TOKENS, ...SCHEME_ONLY_TOKENS]);

/**
 * Stroke-width names the emitter declares (ADR 0020 §2), read from its own
 * output so this list cannot drift from it. `border-`, `ring-` and `outline-`
 * each carry colours AND widths; Tailwind tries the colour namespace first and
 * falls back to the width one, so a width name has to be routed BEFORE the
 * colour patterns below or it is reported as a missing colour. A misspelt
 * width still fails — it falls through to the colour route and names the
 * `--color-*` it could not find.
 */
const widthNames = (ns) =>
  [...declared].filter((k) => k.startsWith(ns)).map((k) => k.slice(ns.length)).join("|") || "(?!)";

/** Utility prefix → the theme namespace it resolves against. */
const NAMESPACES = [
  [new RegExp(`^border(?:-[xytrbles])?-(${widthNames("--border-width-")})$`), "--border-width-"],
  [new RegExp(`^ring-(${widthNames("--ring-width-")})$`), "--ring-width-"],
  [new RegExp(`^outline-(${widthNames("--outline-width-")})$`), "--outline-width-"],
  // A NAMED offset must exist; numeric offsets are the built-in scale.
  [/^-?outline-offset-([a-z][\w-]*)$/, "--outline-offset-"],
  // `bg-linear-to-b` is a GRADIENT DIRECTION, not a colour, and the bare
  // `bg-(.+)` pattern resolved it against `--color-linear-to-b` and failed the
  // build for writing a correct gradient. Both halves of this gate were wrong
  // about gradients at once: it rejected the shorthand and, one line further
  // down, had no `from-`/`via-`/`to-` namespace at all — so every colour STOP
  // in a gradient was unchecked, and `via-nonsense-role` passed silently while
  // emitting nothing. ImageOverlay is the first component to draw one.
  // `bg-repeat-x` is the background's TILING, not a colour (Skeleton's sweep,
  // the first component to tile one): Tailwind's background-repeat keywords
  // join the gradient words the colour pattern must not read as roles.
  [/^bg-(?!linear\b|linear-|radial\b|radial-|conic\b|conic-|gradient-|(?:no-)?repeat(?:-(?:x|y|round|space))?$)(.+)$/, "--color-"],
  // The gradient stops themselves. A percentage or length position
  // (`from-0%`, `to-90%`) starts with a digit and is waved through below as a
  // built-in, exactly as `ring-1` and `p-0` are.
  [/^(?:from|via|to)-(.+)$/, "--color-"],
  // SVG paint. Absent until Sparkline, the first component to draw its marks
  // as SVG shapes rather than boxes — so a `stroke-data-cat-9-solid` typo
  // would have emitted nothing and drawn an invisible line. Widths are never
  // utilities here: a stroke width is `var(--ui-stroke-*)` in a style object
  // (check:strokes), so everything after the prefix is a colour.
  [/^(?:fill|stroke)-(.+)$/, "--color-"],
  [/^text-ink-(.+)$/, "--color-ink-"],
  [TYPE_SIZE, "--text-"],
  // The ring OFFSET: a number is a width (the digit rule below waves it
  // through; check:strokes rejects any but 0), anything else is a colour.
  // Without this entry `ring-offset-0` fell to the ring colour pattern and
  // asked for `--color-offset-0`.
  [/^ring-offset-(.+)$/, "--color-"],
  [/^ring-(.+)$/, "--color-"],
  // Border COLOUR (widths/styles are numeric or keywords, filtered below).
  // Absent until Input arrived, because Button draws its resting edge with a
  // ring — so every border-* colour in the library was going unchecked.
  // The separate model's cell gap, which is a LENGTH. It must come BEFORE the
  // border-colour pattern below (the loop breaks on the first match) and it is
  // ROUTED rather than skipped: probing the first version of this fix — a bare
  // `(?!spacing-)` — showed `border-spacing-nope` sailing through, so the
  // exemption had traded one false positive for a false negative. Table is the
  // first component to need the separate model, because it is the first to
  // round a row's corners and `border-radius` does not apply under collapse.
  [/^border-spacing-(.+)$/, "--spacing-"],
  // The negative lookahead is the SIDE KEYWORD on its own. `border-b` is
  // Tailwind's 1px bottom border — a WIDTH — and this pattern read the `b` as
  // a colour name and demanded `--color-b`. Every border in the library until
  // now was either a full box (`border`) or a coloured side
  // (`border-b-elevated`), so nothing had ever written the bare form; Table's
  // row divider is the first, and the gate rejected a correct utility.
  // `border-b-elevated` and `border-elevated` still resolve their colour.
  //
  // The SECOND lookahead is a sided WIDTH — `border-t-0`, `border-x-2`. The
  // loop already waves through a key starting with a digit, so a bare
  // `border-0` was always safe; what it could not survive was the optional
  // side group BACKTRACKING. Given `border-t-0` the group matches `t-`, the
  // capture then fails on `0`, the engine drops the group and re-runs the
  // capture from `t` — which happily takes `t-0` and demands `--color-t-0`.
  // The digit guard has to sit outside the optional group for that reason;
  // inside it, backtracking simply steps around it. NavRail is the first to
  // write a sided zero (a Section suppresses its own divider at the top of
  // the rail), and this is the fourth blind spot the `border-*` namespace has
  // had — it stays the most error-prone pattern here because it is the one
  // prefix carrying colours, widths, styles AND a length.
  [/^border-(?![xytrbles]$)(?![xytrbles]-\d)(?:[xytrbles]-)?([a-z][\w-]*)$/, "--color-"],
  // `outline-offset-*` and the line styles are built-ins, not colours.
  [/^outline-(?!offset-|solid|dashed|dotted|double)(.+)$/, "--color-"],
  // Every spacing-namespace prefix, not a sample of them. `mt-` was absent
  // until Checkbox needed an optical nudge, so a `mt-lg` typo would have
  // emitted nothing and gone unreported — the exact failure this gate exists
  // to catch, one prefix to the left of where it was looking.
  [
    // `inset-x`/`inset-y` come BEFORE `inset`: alternation is left-to-right,
    // so a bare `inset` would match first and look up `--spacing-y-0`. Sheet
    // was the first component to want `inset-y-0` and reported it as missing.
    // `gap-x`/`gap-y` before `gap`, for the reason `inset-x` precedes
    // `inset`: given `gap-x-lg`, a bare `gap` matches first, the capture
    // takes `x-lg` and the gate demands `--spacing-x-lg`. StatTiles is the
    // first to set the two axes of a grid gap apart.
    /^(?:gap-x|gap-y|gap|p|px|py|pt|pb|pl|pr|ps|pe|m|mx|my|mt|mb|ml|mr|ms|me|space-x|space-y|size|w|h|min-w|min-h|max-w|max-h|inset-x|inset-y|inset|top|bottom|left|right|start|end|translate-x|translate-y|scroll-m|scroll-p)-(.+)$/,
    "--spacing-",
  ],
  // The LOGICAL corners too — `rounded-e-sm` (end), `rounded-ss-sm` (start
  // start). The first one written (Chart's row skeleton, later made physical
  // for RTL) was rejected: the capture took `e-sm` and demanded
  // `--radius-e-sm`, failing a correct utility.
  [/^rounded(?:-(?:[trbl]{1,2}|[se]{1,2}))?-(.+)$/, "--radius-"],
  [/^shadow-(.+)$/, "--shadow-"],
  [/^font-(body|display)$/, "--font-"],
  [/^font-(thin|light|regular|book|normal|medium|semibold|bold|black)$/, "--font-weight-"],
  [/^leading-(.+)$/, "--leading-"],
  [/^tracking-(.+)$/, "--tracking-"],
  // Intent inks — `text-danger`, `text-success`, `text-info`. LAST, so the
  // type-role and ink-role patterns above win first; the loop breaks on the
  // first match. Absent until Banner used the full intent set, which means
  // every `text-<intent>` in Badge and Input had been going unchecked since
  // Badge shipped: a `text-dangr` typo would have emitted nothing, silently.
  [/^text-([a-z][\w-]*)$/, "--color-"],
];

/** Tailwind keywords and bare scales that need no theme variable. */
const BUILTIN = new Set([
  "transparent", "current", "inherit", "initial", "unset", "none", "auto",
  "full", "px", "screen", "fit", "min", "max", "offset", "inset", "hidden",
  // Line styles and table keywords that share the border- prefix.
  "solid", "dashed", "dotted", "double", "collapse", "separate",
  // Text alignment, wrapping and overflow keywords share the text- prefix
  // with the intent inks, and are built-ins rather than theme colours.
  "left", "center", "right", "justify", "start", "end",
  "wrap", "nowrap", "balance", "pretty", "ellipsis", "clip",
]);

/**
 * A SIZING utility whose key is a spacing step. It resolves — which is why the
 * namespace check above waves it through — but to 4-32px, and the author
 * almost certainly meant Tailwind's container scale.
 *
 * Tailwind v4 reads `max-w-<name>` from `--container-*` and falls back to
 * `--spacing-*`. This system emits no `--container-*` and names its spacing
 * steps `sm`/`md`/`lg`, exactly the container scale's names — so `max-w-md`
 * silently compiles to `max-width: var(--ui-space-md)`, 12px. Modal shipped
 * `max-w-md` and `max-w-xl` for its two sizes, and both dialogs rendered at
 * the same 320px because `min-w-80` beat a 12px cap. Every gate was green:
 * the CSS existed, the variable existed, and nothing compared the two sizes.
 *
 * Widths and heights therefore take a purpose-named chrome token (`max-w-nav`,
 * `max-w-dialog-md`) or an explicit value — never a bare spacing step.
 */
// WIDTHS only. Tailwind's container scale is width-oriented, so `max-w-md` is
// the ambiguous one; `h-sm` has no competing meaning and is how the Drawer's
// handle binds the 8px height its sheet actually specifies. Narrowed after the
// rule fired on that legitimate use — a gate that cannot tell a real value
// from a mistake teaches people to work around it.
const SIZING = /^(?:size|w|min-w|max-w)-(.+)$/;
const SPACING_STEPS = new Set(["xs", "sm", "md", "lg", "xl", "2xl", "3xl", "4xl"]);

/**
 * Motion that is declared and never runs.
 *
 * Tailwind v4's `scale-*`, `translate-*` and `rotate-*` set the STANDALONE CSS
 * properties (`scale: 98% 98%`), not `transform`. So `transition-property:
 * transform` covers none of them — which is exactly why Tailwind's own
 * `transition-transform` expands to `transform, translate, scale, rotate`.
 *
 * Modal and Popover both wrote `transition-[opacity,transform]` beside
 * `data-[starting-style]:scale-98`, and Button wrote its press scale beside a
 * colour-only list. Every one compiled, every gate was green, and the only
 * property actually transitioning was opacity — measured with getAnimations()
 * in Chromium, which is where this became a fact rather than a theory.
 *
 * Two rules, because they catch different halves:
 *  A — a transition list naming `transform` is always wrong here.
 *  B — an ENTER/EXIT scale, translate or rotate must be covered by a
 *      transition, or the surface snaps into place at full size.
 *
 * B is scoped to `data-[starting-style]`/`data-[ending-style]` on purpose.
 * Button's press scale is deliberately NOT transitioned — "press feedback
 * should snap, not ease" — and a broader rule flagged that considered choice
 * as a defect. An entrance that does not animate is always a mistake; a state
 * change that snaps can be a decision.
 */
/**
 * A focus ring drawn with `box-shadow` and nothing else.
 *
 * Forced-colors mode (Windows High Contrast) forces `box-shadow` to `none` —
 * so `shadow-(--ui-focus-ring)` is not merely re-coloured there, it is gone,
 * and the indicator ceases to exist for the users who most depend on it.
 * Eleven of the twelve components shipped exactly that; only Button, which
 * draws its ring with `outline`, survived.
 *
 * The fix is an `outline` under a `forced-colors:` variant, which costs
 * nothing outside forced colours because it never applies there.
 */
const FOCUS_RING = "shadow-(--ui-focus-ring)";
const FORCED_FALLBACK = /forced-colors:outline/;

// Both spellings of "these properties transition": the shorthand utility and
// the longhand arbitrary property. Toast is why the longhand exists here — it
// splits durations PER PROPERTY (`[transition-duration:…,…]`), which the
// shorthand cannot express and which fights the shorthand's own default
// duration/easing declarations if the two are mixed. The single capture group
// is normalised in `transitionListsIn` below.
const TRANSITION_LIST = /^(?:transition-\[([^\]]+)\]|\[transition-property:([^\]]+)\])$/;
const COVERS_TRANSFORM = new Set(["transition-transform", "transition-all"]);
// `starting:` is CSS @starting-style, Presence's spelling of the same entrance.
const ENTER_EXIT = /(?:data-\[(?:starting|ending)-style\]|\bstarting):-?(scale|translate|rotate)-/g;

/**
 * Component-level custom properties (CONVENTIONS §6) — the ONE styling surface
 * every gate here was blind to.
 *
 * `--ui-{component}-{part}-{property}` is sanctioned as the override surface
 * below the token layer, and both of its spellings are ARBITRARY values, which
 * this gate skips by design: `[--ui-chat-message-bubble-max-width:75%]` declares
 * one and `max-w-(--ui-chat-message-bubble-max-width)` reads it. Skipping is
 * right for the VALUE — the whole point is that a component names its own — and
 * wrong for the NAME, because a misspelling on either side emits nothing, looks
 * exactly like the working version in review, and falls back to whatever the
 * property's absence leaves behind. That is the same failure this file's header
 * describes, one layer down.
 *
 * Three rules, because it fails three ways:
 *
 *   C1  a READ of a property that is neither a contract token nor declared
 *       anywhere in the registry — a typo, resolving to nothing.
 *   C2  a DECLARATION in a component that nothing in that component reads —
 *       dead, and usually the other half of a C1 typo.
 *   C3  a DECLARATION in a story that overrides a property no component
 *       declares — an override of nothing, which is exactly how a
 *       story comes to demonstrate a customisation surface that is not there.
 */
// Any CSS type hint, not only `image:`. Tailwind's typed form —
// `border-(length:--ui-x)`, `bg-(color:--ui-x)` — is how a utility whose
// namespace is ambiguous reads a variable, and with only `image:` known a
// misspelt `(length:--ui-strok-default)` was never read as a read at all: it
// fell back silently, the exact failure CONVENTIONS §6 names. Found by the
// ADR 0020 plan review, probed failing-first.
const COMPONENT_PROP_READ = /\((?:[a-z-]+:)?(--ui-[\w-]+)\)/g;

/**
 * A declaration has TWO spellings, and the first version of this rule knew one.
 *
 * The arbitrary-property class `[--x:12px]` is the common one. The other is a
 * `style` object — `{ "--ui-table-body-radius": "calc(…)" }` — which is what a
 * component reaches for when the VALUE has to be computed, since an arbitrary
 * class cannot hold a `calc()` with spaces in it. Table has done exactly that
 * since it shipped, and the first run of this rule reported it as a read of a
 * property nobody declares: a false positive, on the one file that had already
 * solved the problem properly.
 *
 * Recorded rather than quietly fixed, because it is the first-of-its-kind rule
 * landing on a gate instead of a component — the second spelling existed
 * before the check did.
 */
const COMPONENT_PROP_DECLARED =
  /\[(--ui-[\w-]+):[^\]]*\]|["'](--ui-[\w-]+)["']\s*:/g;

const errors = [];
let checkedFiles = 0;
let checkedClasses = 0;
let checkedProps = 0;

// Read once, in one pass: rule C is CROSS-FILE — a property is declared in a
// component and overridden from a story — so it cannot be answered while
// walking.
// The site's live examples are scanned too: they are the code a consumer
// copies from a component's page, so a utility that resolves to the wrong
// token there ships just as surely (Presence's example once read `max-w-sm`
// as 8px and collapsed to a column of single words).
const sources = [...walk(join(ROOT, "registry")), ...walk(join(ROOT, "apps/site/src/examples"))]
  .map((file) => file.slice(ROOT.length + 1))
  // cn.ts is merge CONFIGURATION: its strings are tailwind-merge group
  // identifiers — "text-color", "font-size", "leading" — not classes. Reading
  // them as utilities reported `--color-color` as missing, which is true and
  // meaningless. The rest of registry/lib is real styling and is scanned.
  .filter((rel) => rel !== "registry/lib/cn/cn.ts")
  .map((rel) => {
    const source = stripComments(readFileSync(join(ROOT, rel), "utf8"));
    return {
      rel,
      source,
      classes: classesIn(source),
      isStory: /\.stories\.tsx$/.test(rel),
      declares: new Set([...source.matchAll(COMPONENT_PROP_DECLARED)].map((m) => m[1] ?? m[2])),
      reads: new Set([...source.matchAll(COMPONENT_PROP_READ)].map((m) => m[1])),
    };
  });

/** Every component property the LIBRARY declares — stories cannot mint one. */
const componentProps = new Set(
  sources.filter((f) => !f.isStory).flatMap((f) => [...f.declares]),
);
// The effects layer declares its knobs in its STYLESHEETS, on the effect's
// class (`.fx-gradient { --ui-fx-gradient-angle: auto; }`), not in a component. A
// story or an app overriding one reaches a real declaration.
for (const file of walk(join(ROOT, "registry/lib"), [], /\.css$/)) {
  const css = readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, " ");
  for (const m of css.matchAll(/(--ui-fx-[\w-]+)\s*:/g)) componentProps.add(m[1]);
}

for (const { rel, source, classes, isStory } of sources) {
  checkedFiles++;

  // A box-shadow focus ring needs an outline fallback for forced colours.
  if (source.includes(FOCUS_RING) && !FORCED_FALLBACK.test(source)) {
    errors.push(
      `${rel}: draws its focus ring with ${FOCUS_RING} but has no \`forced-colors:outline\` fallback. ` +
        `Add focus-visible:forced-colors:outline focus-visible:forced-colors:outline-focus beside it ` +
        `(registry/ui/tabs/tabs.tsx is a model). Forced-colors mode forces box-shadow to none, so ` +
        `the indicator disappears in Windows High Contrast.`,
    );
  }

  // Rule A: `transform` in a transition list transitions nothing here.
  const lists = [...classes]
    .map((c) => c.match(TRANSITION_LIST))
    .filter(Boolean)
    .map((m) => [m[0], m[1] ?? m[2]]);
  for (const list of lists) {
    if (/\btransform\b/.test(list[1])) {
      errors.push(
        `${rel}: "${list[0]}" lists \`transform\`. Name \`scale\`, \`translate\` or \`rotate\` in the list, ` +
          `or use transition-transform. In Tailwind v4 those utilities set the standalone properties, ` +
          `so a \`transform\` entry transitions nothing.`,
      );
    }
  }
  // Rule B: an enter/exit transform must be covered by some transition.
  const covered = [...classes].some((c) => COVERS_TRANSFORM.has(c));
  for (const property of new Set([...source.matchAll(ENTER_EXIT)].map((m) => m[1]))) {
    if (covered || lists.some((l) => new RegExp(`\\b${property}\\b`).test(l[1]))) continue;
    errors.push(
      `${rel}: enters or exits with \`${property}-*\` but no transition names \`${property}\`. ` +
        `Add \`${property}\` to the transition list, or use transition-transform; ` +
        `without one the surface snaps into place.`,
    );
  }

  for (const rawCls of classes) {
    // `-ml-xs` resolves the SAME theme key as `ml-xs`; the sign is Tailwind's,
    // not the token's. Normalise it away for the lookup so a negative utility
    // is checked exactly as its positive twin is.
    const cls = rawCls.startsWith("-") ? rawCls.slice(1) : rawCls;
    // Arbitrary values name their own value and bypass the theme by design,
    // in BOTH syntaxes: brackets for literals (`ring-[1.5px]`) and parens for
    // custom properties (`shadow-(--ui-focus-ring)`). Skipping only brackets
    // made every parens utility a false positive — which is also the syntax
    // the motion tokens had to move to, so the two are easy to conflate.
    if (cls.includes("[") || cls.includes("(")) continue;
    const sizing = cls.match(SIZING);
    if (sizing && SPACING_STEPS.has(sizing[1])) {
      errors.push(
        `${rel}: "${rawCls}" resolves to the SPACING step --ui-space-${sizing[1]}, not a width. ` +
          `For a control or icon square use size-control-sm|md|lg or size-nav-rail-item; for a dialog or ` +
          `nav width use a chrome token (max-w-dialog-md, max-w-dialog-lg, max-w-nav); for a text measure ` +
          `use max-w-(--ui-measure-prose). Otherwise use an explicit value such as max-w-[24rem] or w-full, ` +
          `or declare [--ui-<component>-max-width:...] on the component and read it with max-w-(--ui-<component>-max-width).`,
      );
      continue;
    }
    // A bare z step in a component is a stacking decision made OUTSIDE the
    // scale. The library shipped --ui-z-* with no consumer while every
    // component hard-coded z-50/z-30 — and the unconsumed scale's guess
    // (sticky above dropdown) contradicted the shipped, working order. The
    // scale is the single place stacking is decided; components read it as
    // z-(--ui-z-sticky|dropdown|overlay|modal|toast|tooltip), which the
    // parens skip above already admits. Stories stay free to stack demo
    // scaffolding; distributed source does not. Known escape: `z-[60]` is an
    // arbitrary value and skips this rule like every bracket form — the
    // browser suite's computed-value assertions are the second net there.
    if (!isStory && /(?:^|:)z-\d+$/.test(cls)) {
      errors.push(
        `${rel}: "${rawCls}" hard-codes a z-index step. Use z-(--ui-z-sticky|overlay|modal|toast|dropdown|tooltip), ` +
          `picking the role from the Stacking table in CONVENTIONS §7a, so the order is decided once, in tokens ` +
          `(registry/ui/z-scale.browser.test.tsx asserts each consumer's computed value).`,
      );
      continue;
    }
    for (const [pattern, namespace] of NAMESPACES) {
      const match = cls.match(pattern);
      if (!match) continue;
      // `bg-accent/10` is the accent colour at 10% — the opacity modifier is
      // not part of the token name, so strip it before the lookup or every
      // tinted utility reports as missing.
      const key = match[1].replace(/\/\d+(\.\d+)?$/, "");
      checkedClasses++;
      // Numeric keys are Tailwind's built-in scale (ring-1, p-0, size-6).
      if (BUILTIN.has(key) || /^\d/.test(key)) break;
      if (!declared.has(namespace + key)) {
        errors.push(
          `${rel}: "${rawCls}" needs ${namespace}${key}, which the token theme does not emit. ` +
            `Fix the spelling to a name the theme does emit (minted in ` +
            `packages/tokens/src/emit/tailwind.ts). No utility is created for a missing name, so a new ` +
            `role has to be added to the token layer first.`,
        );
      }
      break;
    }
  }
}

// Rule C: component-level custom properties, in all three directions.
for (const { rel, isStory, declares, reads } of sources) {
  for (const name of reads) {
    checkedProps++;
    if (contractTokens.has(name) || componentProps.has(name)) continue;
    errors.push(
      `${rel}: reads "${name}", which is neither a token the theme emits nor a property any ` +
        `component declares. Fix the spelling to match the declaring component's [--ui-...:value] ` +
        `or a contract token (packages/tokens/src/contract.ts), or declare it where it is owned. ` +
        `As written it resolves to nothing and the utility silently falls back.`,
    );
  }
  for (const name of declares) {
    checkedProps++;
    if (isStory) {
      // A story may only OVERRIDE. Minting one here demonstrates a
      // customisation surface the component does not have.
      if (!componentProps.has(name)) {
        errors.push(
          `${rel}: sets "${name}", which no component declares. Override a property a component ` +
            `declares (fix the spelling), or declare it in the component first; a story cannot ` +
            `mint one, so this override reaches nothing.`,
        );
      }
      continue;
    }
    if (!reads.has(name) && !contractTokens.has(name)) {
      errors.push(
        `${rel}: declares "${name}" and never reads it. Fix the spelling of the read ` +
          `(max-w-(${name}) and the like) or delete the declaration; CONVENTIONS §6 properties ` +
          `exist to be consumed by the component that owns them.`,
      );
    }
  }
}

/* ------------------------------------------------------------------ *
 * RULE D — cn() knows every spacing name the emitter mints.
 *
 * tailwind-merge only removes a conflicting utility it can CLASSIFY. A
 * spacing name it has not been told about is not in the width group, so
 * `cn("w-dialog-md", "w-full")` keeps BOTH classes, stylesheet order
 * decides, and the §5 forwarding rule — a consumer's className wins — is
 * quietly false for that one dimension. No build error, no missing CSS.
 *
 * That shipped twice. First for the base scale (`px-6` could not displace
 * `px-md`), then again for the four purpose-named chrome widths when the
 * emitter minted them and this list was not updated. Both times the fix was
 * one line and the diagnosis was hours, because nothing points at it.
 *
 * cn.ts cannot derive the list at runtime: it SHIPS to consumers as
 * `lib/cn.ts`, and `@bydiorama/tokens` is a workspace package that appears
 * in registry/ only in stories and tests. So the list stays literal and the
 * drift becomes a build failure here instead — the ground rule about typed
 * sources over prose, applied to a comment that was already asking for it.
 * ------------------------------------------------------------------ */

const CN_PATH = join(ROOT, "registry/lib/cn/cn.ts");
const cnSource = readFileSync(CN_PATH, "utf8");

// The `spacing: [ … ]` array inside cn.ts's `extend.theme`.
const spacingList = cnSource.match(/spacing:\s*\[([^\]]*)\]/);
if (!spacingList) {
  errors.push(
    `registry/lib/cn/cn.ts: no theme.spacing list found. Restore the \`spacing: [ ... ]\` array in ` +
      `extend.theme, listing every --spacing-* name the emitter mints. Without it tailwind-merge ` +
      `cannot classify this system's spacing names, so every consumer override of a ` +
      `component's padding, width or gap silently keeps both classes.`,
  );
} else {
  const registered = new Set(
    [...spacingList[1].matchAll(/["']([^"']+)["']/g)].map((m) => m[1]),
  );
  const minted = [...declared]
    .filter((name) => name.startsWith("--spacing-"))
    .map((name) => name.slice("--spacing-".length));

  for (const name of minted) {
    if (!registered.has(name)) {
      errors.push(
        `registry/lib/cn/cn.ts: the theme mints --spacing-${name} but cn() does not ` +
          `register "${name}". tailwind-merge cannot classify it, so ` +
          `cn("w-${name}", "w-full") keeps BOTH and the cascade decides — a consumer ` +
          `cannot override it through className. Add it to extend.theme.spacing.`,
      );
    }
  }
  // The other direction: a name registered here that the emitter stopped
  // minting is a claim about a token that no longer exists.
  for (const name of registered) {
    if (!declared.has(`--spacing-${name}`)) {
      errors.push(
        `registry/lib/cn/cn.ts: registers "${name}" but the theme mints no ` +
          `--spacing-${name}. Remove it, or the list is describing a token that is gone.`,
      );
    }
  }
}

if (errors.length) {
  console.error("Utilities that do not do what they say:\n");
  for (const e of errors) console.error(`  - ${e}`);
  console.error("\nEach one compiles. None of them has the effect its name implies.");
  process.exit(1);
}

console.log(
  `utilities ok — ${checkedClasses} themed utilities and ${checkedProps} component custom property use(s) across ${checkedFiles} component file(s) all resolve`,
);
