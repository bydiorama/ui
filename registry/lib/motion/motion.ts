import { useState } from "react";

/**
 * The three timings this library actually animates at.
 *
 * A transition here is always two decisions: WHICH properties move, and HOW
 * LONG they take. The first is genuinely per-component — a Switch moves a
 * transform, a Progress bar moves a width — and belongs at the call site. The
 * second was written out by hand fifty times, identically, and belongs here.
 *
 *   className={cn("transition-[background-color,color]", motionMicro)}
 *
 * WHY THE PROPERTY LIST IS NOT A PARAMETER, even though that would read
 * better: Tailwind compiles the class names it finds by SCANNING SOURCE TEXT.
 * A recipe built as `` `transition-[${properties}]` `` produces a string at
 * runtime that the scanner never saw, so the rule is never generated and the
 * element does not animate — with nothing failing anywhere. The split below is
 * the one that keeps every class name a literal in a file Tailwind reads.
 *
 * WHAT THE FIFTY USES REVEALED. The token layer offers four easings and four
 * `--ui-motion-*` intents pairing a duration with one. Measured across every
 * distributed file, the library uses **`--ui-ease-out` fifty times out of
 * fifty**, and the four intent tokens have **zero consumers** — including
 * `--ui-motion-standard`, which pairs `--ui-duration-base` with
 * `--ui-ease-default`, an easing nothing in the library has ever reached for.
 *
 * That disagreement is settled (ADR 0028 §7, 2026-11-26): the tokens follow
 * the components. `--ui-motion-micro`, `-standard` and `-deliberate` now name
 * the same duration and `--ui-ease-out` as the three recipes below, so the
 * recipe IS its intent, spelt as two utilities because Tailwind has no single
 * utility for a duration-and-easing pair. `check:motion` reads both sides and
 * fails if they ever differ again.
 */

/** Interaction feedback — hover, focus, press, a colour or a ring settling. */
export const motionMicro = "duration-(--ui-duration-fast) ease-(--ui-ease-out)";

/** A surface arriving or leaving — a panel, a scrim, a height, a bar's fill. */
export const motionStandard = "duration-(--ui-duration-base) ease-(--ui-ease-out)";

/**
 * An unfolding rather than a state flip.
 *
 * Thumbnail's stacked group is the only user and reaches it through a `[&>*]:`
 * variant, which cannot use this constant — a variant has to prefix every
 * utility it applies to, and these are plain ones. Kept because the step is
 * real and the next component that unfolds should not re-derive it.
 */
export const motionDeliberate = "duration-(--ui-duration-slow) ease-(--ui-ease-out)";

/**
 * A Base UI `Collapsible.Panel` opening and closing its height — one recipe,
 * so every disclosure folds the same way (ADR 0028 §6, one implementation).
 *
 * Reads `--collapsible-panel-height`, the measurement Base UI publishes; it
 * resets the variable to `auto` once a panel has opened, so content that grows
 * afterwards (a streamed list) is never clipped. Height is change in place, so
 * it keeps its ease at `reduced` (ADR 0028 §1).
 *
 * A panel inside a flex parent with a `gap` also takes
 * `data-[starting-style]:-mt-<gap> data-[ending-style]:-mt-<gap>`, so a closed
 * panel contributes nothing and its unmount does not snap the gap away —
 * `margin-top` is in the transition list for exactly that.
 *
 * It clips with `overflow-clip`, not `overflow-hidden`: both cut the fold, but
 * hidden also makes the panel a scroll container, which `scrollIntoView()` or
 * `focus()` on a row inside can scroll mid-fold, sliding the list up and back
 * while the height opens. A clipped panel cannot be scrolled, so the page
 * scrolls instead. ChatSources found this first and overrode the recipe.
 *
 * Accordion is not a consumer: it reads `--accordion-panel-height`. One literal
 * string on purpose — Tailwind only compiles class names it finds in source.
 */
export const motionCollapsiblePanel =
  "overflow-clip h-(--collapsible-panel-height) transition-[height,margin-top] duration-(--ui-duration-base) ease-(--ui-ease-out) data-[starting-style]:h-0 data-[ending-style]:h-0";

/**
 * A value arriving where its placeholder stood (ADR 0028 §8, the Skeleton
 * sheet): the wells leave in one frame and the value fades in on Presence's
 * fade — opacity 0 → 1 on `--ui-duration-base` with `--ui-ease-out`. A change
 * in place, so it keeps its ease at Reduced; Off turns it to 1ms.
 *
 * `starting:` is CSS `@starting-style`, so it plays when the element is
 * INSERTED — which is why it goes only on content that replaced a
 * placeholder, never on a first render: pair it with `useLoadingReveal`.
 */
export const motionReveal = "transition-[opacity] duration-(--ui-duration-base) ease-(--ui-ease-out) starting:opacity-0";

/**
 * Whether content arriving now should take `motionReveal`: true once the
 * component has been loading, so a value present on the first render appears
 * at once and only one that replaced a placeholder fades in (the Skeleton
 * sheet: "the reveal belongs to the change from loading, not to the value").
 *
 * It stays true after the reveal. The class only acts when an element is
 * inserted, so leaving it on costs nothing, and dropping it mid-fade would
 * snap the value to full opacity.
 */
export function useLoadingReveal(isLoading: boolean): boolean {
  const [hasLoaded, setHasLoaded] = useState(isLoading);
  if (isLoading && !hasLoaded) setHasLoaded(true);
  return hasLoaded && !isLoading;
}

/**
 * A duration or delay token in milliseconds, resolved on the element that will
 * move — the motion level can change it per region, so the root's value is not
 * the element's. For Web Animations API timings, which take numbers.
 */
export function tokenMs(element: Element, token: string): number {
  const raw = getComputedStyle(element).getPropertyValue(token).trim();
  return raw.endsWith("ms") ? Number.parseFloat(raw) : Number.parseFloat(raw) * 1000;
}

/**
 * Hover intent — the wait BEFORE anything happens.
 *
 * These are the first timings in the library that are not durations, and the
 * distinction is the whole reason they are numbers here rather than
 * `--ui-duration-*` tokens beside the rest.
 *
 * A duration answers "how long does this change take" and is consumed by CSS,
 * which is why the token layer can carry it and collapse it under
 * `prefers-reduced-motion`. A DELAY answers "how long does the interface wait
 * before deciding the pointer meant it", nothing is animating while it runs,
 * and it is consumed by a JavaScript prop — Base UI's tooltip takes a number
 * of milliseconds. A CSS custom property cannot be read by one without a
 * `getComputedStyle` round trip per trigger, so a `--ui-delay-*` token would
 * have been a token nothing could consume, which is worse than a token nothing
 * does.
 *
 * They are named for the BEHAVIOUR rather than for Tooltip: a hover-opened
 * menu, a preview card and a link peek all want the same threshold, and each
 * one that picks its own is a second answer to a question with one.
 *
 * Reduced motion deliberately does NOT collapse these. An open delay is intent,
 * not movement — removing it would fire six tooltips at a reader crossing a
 * toolbar, which is more motion for someone who asked for less.
 *
 * `check:motion` rejects a numeric literal passed to `delay`, `closeDelay` or
 * `timeout` anywhere in `registry/ui`, so these are the only way to spell them.
 */

/** How long a pointer must rest before a hover-opened surface appears. */
export const HOVER_INTENT_DELAY_MS = 600;

/**
 * How long one waits before closing. Zero: there is nothing inside a tooltip to
 * travel to, so a close delay would only be the chip refusing to get out of the
 * way. A Menu lingers because you have to reach it.
 */
export const HOVER_INTENT_CLOSE_MS = 0;

/**
 * After one closes, its neighbours open instantly for this long.
 *
 * The pair only works together: the threshold without the skip window turns a
 * toolbar into eight separate 600ms waits. Base UI's own default is 400; 300 is
 * the sheet's, and tighter suits a row of icon buttons read left to right.
 */
export const HOVER_INTENT_SKIP_MS = 300;

/**
 * The motion level an element is under (ADR 0028) — the one question every
 * JavaScript-driven animation asks before it moves.
 *
 * The CSS decides; this only reads the answer. The token layer resolves the
 * OS preference and every `[data-ui-motion]` on the way down to one value of
 * `--ui-motion-level`, so the precedence lives in exactly one place and a
 * script cannot disagree with the stylesheet about it. Read it from the
 * element that will move, not from the document: a region may be quieter
 * than the page.
 *
 * - `full` — animate.
 * - `reduced` — nothing travels and nothing loops: skip a slide, a smooth
 *   scroll, a ticking clock; a change in place may still ease.
 * - `off` — skip it.
 *
 * Without the token layer (a test page, a stylesheet not yet loaded) it falls
 * back to the OS preference, which is what the tokens would have said. On the
 * server it answers `full`: callers render the resting state first either way,
 * so the markup cannot disagree.
 */
export type MotionLevel = "full" | "reduced" | "off";

const REDUCE_QUERY = "(prefers-reduced-motion: reduce)";

export function motionLevel(element?: Element | null): MotionLevel {
  if (typeof window === "undefined") return "full";
  const target = element ?? document.documentElement;
  const value = getComputedStyle(target).getPropertyValue("--ui-motion-level").trim();
  if (value === "full" || value === "reduced" || value === "off") return value;
  return typeof window.matchMedia === "function" && window.matchMedia(REDUCE_QUERY).matches ? "reduced" : "full";
}

/**
 * Calls `notify` whenever any element's level may have changed: the OS
 * preference flipped, or a `data-ui-motion` attribute was set, changed or
 * removed anywhere in the document. Returns the unsubscribe function. For a
 * long-lived animation (a clock, a shader) — a one-shot simply asks
 * `motionLevel()` when it starts.
 *
 * Shaped for React's `useSyncExternalStore`:
 *
 *   const level = useSyncExternalStore(subscribeMotionLevel, () => motionLevel(ref.current), () => "full");
 */
export function subscribeMotionLevel(notify: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const query = typeof window.matchMedia === "function" ? window.matchMedia(REDUCE_QUERY) : null;
  query?.addEventListener("change", notify);
  const observer = new MutationObserver(notify);
  observer.observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ["data-ui-motion"] });
  return () => {
    query?.removeEventListener("change", notify);
    observer.disconnect();
  };
}
