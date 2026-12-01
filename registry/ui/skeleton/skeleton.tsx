"use client";

import { forwardRef, useCallback, useEffect, useRef, type HTMLAttributes, type Ref } from "react";

import { cn } from "@/lib/cn";
import { motionLevel, subscribeMotionLevel, tokenMs } from "@/lib/motion";

import type { SlotSeam } from "@/lib/data-slot";
/**
 * `SlotSeam` — a composition seam (ADR 0014 §5): Table renders its loading
 * bars as Skeletons named `table-skeleton`, Sparkline its box as
 * `sparkline-skeleton`, and so on.
 */
export type SkeletonProps = HTMLAttributes<HTMLDivElement> & SlotSeam;

/**
 * The sweep: the band's image is twice the bar's width (sheen · well · sheen),
 * so moving it by -200% of the position range slides it exactly one period to
 * the right. With `repeat-x` the next band is already entering as one leaves,
 * which is what makes the sweep continuous (ADR 0028 §8, the Skeleton sheet).
 */
const SWEEP: Keyframe[] = [{ backgroundPosition: "0% 0" }, { backgroundPosition: "-200% 0" }];

/**
 * Every sweep on the page shares ONE motion-level subscription. Table renders
 * a bar per cell while loading; one MutationObserver per bar would be dozens
 * watching the same attribute.
 */
const sweeps = new Set<() => void>();
let unsubscribe: (() => void) | null = null;
function watch(sync: () => void) {
  sweeps.add(sync);
  unsubscribe ??= subscribeMotionLevel(() => sweeps.forEach((s) => s()));
  return () => {
    sweeps.delete(sync);
    if (sweeps.size === 0) {
      unsubscribe?.();
      unsubscribe = null;
    }
  };
}

/**
 * A placeholder standing in for content that has not arrived.
 *
 * Deliberately the smallest component in the library: one element, no
 * variants, sized entirely from the outside. A skeleton is a rectangle whose
 * only job is to be the shape of the thing that is loading, and every attempt
 * to give that a vocabulary — `SkeletonText`, `SkeletonAvatar`, a `lines`
 * prop — ends up re-describing the layout it is standing in for. `className`
 * already says `h-4 w-32` better than a prop can, which is why shadcn/ui's
 * Skeleton is shaped this way too and why this one stays compatible with it.
 *
 * Drawn on the `Component --- Skeleton` sheet (ADR 0028 §8). A band of
 * `--ui-bg-placeholder-sheen` travels through the `--ui-bg-sunken` well, left
 * to right, linear, one band per `--ui-duration-loop`, with no rest between
 * bands. Every sweep on the page runs in ONE phase: CSS cannot align
 * animations that start at different moments, so the sweep is a Web
 * Animations API animation pinned to the document timeline (`startTime` 0),
 * and a bar that mounts late joins the others mid-stride instead of starting
 * its own. That is the whole reason this is a client component.
 *
 * The band lives on `::before` so it can fade in. The server renders the flat
 * well; once the client pins the phase the band fades in over
 * `--ui-duration-base` rather than appearing mid-bar. Below Full (ADR 0028
 * §5) nothing starts: the well stays flat, and the shape — with `aria-busy`
 * on the loading region — says "loading" on its own.
 */
export const Skeleton = forwardRef<HTMLDivElement, SkeletonProps>(function Skeleton(
  { "data-slot": dataSlot = "skeleton", className, ...rest },
  ref,
) {
  const own = useRef<HTMLDivElement | null>(null);
  const setRef = useCallback(
    (el: HTMLDivElement | null) => {
      own.current = el;
      assign(ref, el);
    },
    [ref],
  );

  useEffect(() => {
    const el = own.current;
    if (!el || typeof el.animate !== "function") return;
    let sweep: Animation | null = null;
    const sync = () => {
      const isFull = motionLevel(el) === "full";
      if (isFull && !sweep) {
        const duration = tokenMs(el, "--ui-duration-loop");
        if (!(duration > 0)) return;
        sweep = el.animate(SWEEP, { duration, iterations: Infinity, easing: "linear", pseudoElement: "::before" });
        // The shared phase: as if every sweep began when the page did.
        sweep.startTime = 0;
        el.setAttribute("data-sweep", "");
      } else if (!isFull && sweep) {
        sweep.cancel();
        sweep = null;
        el.removeAttribute("data-sweep");
      }
    };
    sync();
    const stop = watch(sync);
    return () => {
      stop();
      sweep?.cancel();
      el.removeAttribute("data-sweep");
    };
  }, []);

  return (
    <div
      ref={setRef}
      data-slot={dataSlot}
      /*
       * Before the spread, not after — the one deliberate exception to §5's
       * "contract props win".
       *
       * A skeleton is decorative by default: a screen reader announcing a
       * dozen empty boxes says nothing a user can act on, and the honest
       * announcement belongs on the REGION that is loading, as `aria-busy`,
       * which only the caller can place. But a caller who has one skeleton
       * standing for one named thing may legitimately want to label it, and a
       * contract prop that wins here would make that impossible rather than
       * merely unusual. So this is a default, and the doc says which attribute
       * to reach for instead.
       */
      aria-hidden="true"
      className={cn(
        // A visible default. `<Skeleton />` with no className renders a
        // full-width line at body height rather than collapsing to a 0px box
        // that looks like a broken component — the footgun in every
        // className-sized placeholder. Both are displaced cleanly by
        // tailwind-merge, so `className="size-10 rounded-full"` is an avatar.
        // `relative` holds the band; a caller's `absolute` displaces it and
        // still holds it.
        "relative h-4 w-full rounded-sm",
        // The same well AspectRatio, Thumbnail and Avatar put behind absent
        // media. A placeholder is a recessed surface; it is not a disabled
        // control, and reaching for a state role here is the mistake ADR 0017
        // records.
        "bg-sunken",
        // The band: sheen · well · sheen across an image twice the bar's
        // width, so the bar always holds one rising and one falling half of
        // it. Sized to the bar, so a wide bar and a narrow one keep the same
        // phase. Transparent until the sweep is running (`data-sweep`), then
        // faded in — the server's flat well never jumps to mid-band.
        "before:pointer-events-none before:absolute before:inset-0 before:rounded-[inherit] before:content-['']",
        "before:bg-linear-to-r before:from-placeholder-sheen before:via-sunken before:to-placeholder-sheen",
        "before:[background-size:200%_100%] before:bg-repeat-x",
        "before:opacity-0 before:transition-opacity before:duration-(--ui-duration-base) before:ease-(--ui-ease-out)",
        "data-sweep:before:opacity-100",
        // Forced colours paints the well in a system colour; a band drawn in
        // brand colours over it would be noise, as fx-shimmer reverts too.
        "forced-colors:before:hidden",
        className,
      )}
      {...rest}
    />
  );
});

function assign<T>(ref: Ref<T> | undefined, value: T | null) {
  if (typeof ref === "function") ref(value);
  else if (ref) (ref as { current: T | null }).current = value;
}
