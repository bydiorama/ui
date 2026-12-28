import { forwardRef, useId, type HTMLAttributes } from "react";

import { cn } from "@/lib/cn";
import { motionStandard } from "@/lib/motion";

import type { SlotSeam } from "@/lib/data-slot";
export type ProgressSize = "md" | "sm" | "xs";

/**
 * `solid` is the default because it is the one that survives contact with a
 * brand: the fill is a meaningful graphic and must clear 3:1, which the accent
 * role guarantees and a three-stop sweep cannot. `gradient` is the sheet's
 * brand expression, for the hero case where progress IS the screen.
 *
 * `segmented` is for a task counted in steps: one segment per step of `max`,
 * and the value text reads "4/6" instead of a percentage.
 */
export type ProgressVariant = "solid" | "gradient" | "segmented";

/**
 * Track heights from the sheet: 20px and 8px, plus the 6px the Image Upload
 * sheet draws inside a file row.
 *
 * `xs` exists so that row does not hand-roll a track. A bar drawn by hand has
 * no `role="progressbar"`, no `aria-valuenow`, and — the reason this matters
 * here — no reason to use `--ui-bg-accent-legible`: the upload sheet fills its
 * own track with `--ui-bg-accent`, which measures 1.24:1 against the well in
 * light, the exact SC 1.4.11 failure the legible role was added to fix.
 * Reusing Progress makes that unrepeatable rather than merely discouraged.
 */
const SIZE = {
  md: "h-4",
  sm: "h-2",
  xs: "h-1.5",
} as const satisfies Record<ProgressSize, string>;

interface ProgressOwnProps {
  /** Current value, clamped into 0…max. */
  value: number;
  /**
   * Required — a bar with no name announces only a number (§10). Use
   * `isLabelHidden` when the design shows none.
   */
  label: string;
  isLabelHidden?: boolean;
  /** Shows the percentage beside the label, or "4/6" when segmented. */
  hasValueText?: boolean;
  size?: ProgressSize;
}

/**
 * `max` is the number of segments, so `segmented` requires it: the default of
 * 100 would draw a hundred slivers.
 */
type ProgressLook =
  | { variant?: Exclude<ProgressVariant, "segmented">; max?: number }
  | {
      variant: "segmented";
      /** The number of steps, and of segments. A whole number; keep it to about a dozen. */
      max: number;
    };

export type ProgressProps = ProgressOwnProps &
  ProgressLook &
  Omit<HTMLAttributes<HTMLDivElement>, keyof ProgressOwnProps> &
  // A composition seam (ADR 0014 §5): ChatProgress and ImageUpload render
  // a Progress as their own part and give it that part's name.
  SlotSeam;

/**
 * A determinate progress bar.
 *
 * The bar is a `<div role="progressbar">` rather than `<progress>`: the native
 * element cannot be styled to this design across browsers, and unlike a
 * checkbox or a button it brings no behaviour to lose — a progress bar has no
 * interaction to inherit. The ARIA it does need is three attributes, all set
 * here and asserted in a real browser.
 */
export const Progress = forwardRef<HTMLDivElement, ProgressProps>(function Progress(
  {
    value,
    max = 100,
    label,
    isLabelHidden = false,
    hasValueText = false,
    size = "md",
    variant = "solid",
    "data-slot": dataSlot = "progress",
    className,
    ...rest
  },
  ref,
) {
  const labelId = useId();
  // Clamped rather than trusted: a fill wider than its track is a layout bug
  // that only shows up with real data.
  const isSegmented = variant === "segmented";
  const rawMax = max > 0 ? max : 100;
  // A step is done or it is not, so both numbers are whole when segmented and
  // the bar, the text and the announcement cannot disagree.
  const safeMax = isSegmented ? Math.max(1, Math.round(rawMax)) : rawMax;
  const inRange = Math.min(Math.max(value, 0), safeMax);
  const clamped = isSegmented ? Math.floor(inRange) : inRange;
  const percent = (clamped / safeMax) * 100;
  const valueText = isSegmented ? `${clamped}/${safeMax}` : `${Math.round(percent)}%`;

  return (
    <div
      ref={ref}
      data-slot={dataSlot}
      data-size={size}
      data-variant={variant}
      className={cn("flex w-full flex-col gap-sm", className)}
      {...rest}
    >
      <div
        className={cn(
          "flex items-center justify-between gap-sm",
          // Removed from the flow entirely when nothing is visible, so the
          // gap does not reserve empty space above the track.
          isLabelHidden && !hasValueText && "sr-only",
        )}
      >
        <span
          id={labelId}
          data-slot="progress-label"
          className={cn(
            "flex-1 text-body-sm font-body text-ink-muted",
            isLabelHidden && "sr-only",
          )}
        >
          {label}
        </span>
        {hasValueText && (
          <span
            data-slot="progress-value"
            className="text-body-sm font-body text-ink-secondary"
          >
            {valueText}
          </span>
        )}
      </div>

      <div
        data-slot="track"
        role="progressbar"
        aria-labelledby={labelId}
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={safeMax}
        // Without it a screen reader turns 4 of 6 into "67 percent".
        aria-valuetext={isSegmented ? valueText : undefined}
        className={cn(
          "relative w-full",
          isSegmented ? "flex gap-0.5" : "overflow-hidden rounded-full bg-sunken",
          SIZE[size],
        )}
      >
        {isSegmented ? (
          Array.from({ length: safeMax }, (_, step) => {
            const isDone = step < clamped;
            return (
              <div
                key={step}
                // A finished step is the `fill` slot, so an effect that paints
                // the fill paints the finished steps and leaves the rest.
                data-slot={isDone ? "fill" : "segment"}
                className={cn(
                  "h-full min-w-0 flex-1 rounded-sm",
                  isDone ? "bg-accent-legible" : "bg-sunken",
                  "transition-[background-color]", motionStandard,
                )}
              />
            );
          })
        ) : (
          <div
            data-slot="fill"
            // Width, not transform: scaling would squash the rounded ends into
            // ellipses. The transition enumerates its property (§8).
            style={{ width: `${percent}%` }}
            className={cn(
              "h-full rounded-full",
              // The gradient is a background-IMAGE, so it needs the image type
              // hint — `bg-(--ui-gradient-brand)` would set a background-COLOUR
              // to a gradient string and paint nothing at all.
              variant === "gradient" ? "bg-(image:--ui-gradient-brand)" : "bg-accent-legible",
              "transition-[width]", motionStandard,
            )}
          />
        )}
      </div>
    </div>
  );
});
