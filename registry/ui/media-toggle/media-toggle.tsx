import {
  forwardRef,
  useEffect,
  type ButtonHTMLAttributes,
  type MouseEvent,
  type RefObject,
} from "react";
import { Pause, Play } from "griddy-icons";

import { chromeControl } from "@/lib/chrome-control";
import { cn } from "@/lib/cn";
import { IconSwap } from "@/ui/icon-swap";
import { motionLevel } from "@/lib/motion";
import { composeEventHandlers } from "@/lib/compose-event-handlers";
import { useControllableState } from "@/hooks/use-controllable-state";

import type { OwnedSlot } from "@/lib/data-slot";
export type MediaToggleSize = "md" | "lg";

export interface MediaToggleProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "type" | "aria-label" | "aria-pressed">, OwnedSlot {
  /**
   * The video (or audio) this control drives. With it, the toggle calls
   * `play()`/`pause()` itself and follows the element's own `play`/`pause`
   * events, so a video paused some other way never leaves the button lying.
   * Without it, the toggle only reports `onPausedChange` and the caller acts.
   */
  target?: RefObject<HTMLMediaElement | null> | undefined;
  /** Controlled state. */
  isPaused?: boolean | undefined;
  /**
   * Uncontrolled starting state. When omitted, the toggle starts PLAYING —
   * unless the viewer asks for reduced motion, in which case it pauses the
   * target on mount and starts paused.
   */
  defaultIsPaused?: boolean | undefined;
  onPausedChange?: ((isPaused: boolean) => void) | undefined;
  /** Accessible name while playing — what pressing will do. "Pause background video". */
  pauseLabel: string;
  /** Accessible name while paused. "Play background video". */
  playLabel: string;
  /** md 32 (default) or lg 44 for touch. */
  size?: MediaToggleSize | undefined;
}

/**
 * Both glyphs, kept rendered by IconSwap so a toggle cross-fades.
 *
 * The bare symbols: the disc is the only circle (#67). Solid, because an
 * outlined Pause is four thin lines at 16px. griddy hard-codes Pause's fill to
 * black, so the path takes the ink from CSS, which beats the attribute;
 * check:licensing accepts Pause only with that class on it.
 *
 * Play needs no nudge. griddy already draws the triangle 0.8px right of its
 * box's centre, so its corners are equally far from the disc's centre to
 * within a pixel, and a smaller nudge would only soften its edge.
 */
const GLYPHS = { play: <Play filled />, pause: <Pause filled className="[&_path]:fill-current" /> };

const SIZE: Record<MediaToggleSize, string> = {
  md: "size-control-md",
  lg: "size-control-lg",
};

/**
 * The pause control WCAG 2.2.2 asks of any video that starts on its own and
 * runs past five seconds — an ambient hero, a background loop (#36).
 *
 * The chrome-control recipe (a fill with no edge, §7b), made round and moved
 * onto the media family: `--ui-bg-media` with `--ui-text-on-media` (15.53:1).
 * Media does not flip with the scheme, so neither does this — it reads the
 * same over the video in light and dark. The caller places it, conventionally
 * bottom-end at space-lg.
 *
 * The glyph and the name both say what pressing WILL do: Pause while playing,
 * Play while paused. That is the media-player convention, and it is why this
 * is a plain button with a changing name rather than a toggle button with
 * aria-pressed — "Pause, pressed" reads as a contradiction.
 */
export const MediaToggle = forwardRef<HTMLButtonElement, MediaToggleProps>(function MediaToggle(
  {
    target,
    isPaused: isPausedProp,
    defaultIsPaused,
    onPausedChange,
    pauseLabel,
    playLabel,
    size = "md",
    className,
    onClick,
    ...rest
  },
  ref,
) {
  const [isPaused, setIsPaused] = useControllableState({
    value: isPausedProp,
    defaultValue: defaultIsPaused ?? false,
    onChange: onPausedChange,
  });

  // Below `full` (ADR 0028), an ambient video should not start moving at
  // all: it is a loop. Read at the video, which may sit in a quieter region
  // than the page. Only when the caller left the start state to us — an
  // explicit default wins.
  useEffect(() => {
    if (defaultIsPaused !== undefined || isPausedProp !== undefined) return;
    if (motionLevel(target?.current) === "full") return;
    target?.current?.pause();
    setIsPaused(true);
    // Mount-only by design: a preference change mid-visit is the viewer's
    // to act on with this very button.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Follow the element, so the button never disagrees with the video —
  // paused by the browser's own controls, ended, or blocked by autoplay.
  useEffect(() => {
    const media = target?.current;
    if (!media) return;
    const onPlay = () => setIsPaused(false);
    const onPause = () => setIsPaused(true);
    media.addEventListener("play", onPlay);
    media.addEventListener("pause", onPause);
    return () => {
      media.removeEventListener("play", onPlay);
      media.removeEventListener("pause", onPause);
    };
  }, [target, setIsPaused]);

  const handleClick = () => {
    const next = !isPaused;
    const media = target?.current;
    if (media) {
      // play() rejects when autoplay policy refuses it; the element then
      // stays paused and its own `pause` state is already what we show.
      if (next) media.pause();
      else void media.play().catch(() => setIsPaused(true));
    }
    setIsPaused(next);
  };

  return (
    <button
      {...rest}
      ref={ref}
      type="button"
      data-slot="media-toggle"
      data-state={isPaused ? "paused" : "playing"}
      aria-label={isPaused ? playLabel : pauseLabel}
      onClick={composeEventHandlers<MouseEvent<HTMLButtonElement>>(onClick, handleClick)}
      className={cn(
        chromeControl(),
        SIZE[size],
        "rounded-full bg-media text-ink-on-media",
        "enabled:hover:bg-media-floor enabled:active:bg-media-floor",
        className,
      )}
    >
      {/* IconSwap cross-fades the two (ADR 0028) and is aria-hidden: the
          label says the state. */}
      <IconSwap icons={GLYPHS} show={isPaused ? "play" : "pause"} />
    </button>
  );
});
