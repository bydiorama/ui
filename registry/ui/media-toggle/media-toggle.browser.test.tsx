import { afterEach, describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { createRoot, type Root } from "react-dom/client";
import { act, createRef } from "react";
import type { ReactElement } from "react";

import { MediaToggle } from "./media-toggle.tsx";

let container: HTMLDivElement | null = null;
let root: Root | null = null;

function mount(ui: ReactElement) {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => {
    root!.render(ui);
  });
  return container.querySelector<HTMLButtonElement>('[data-slot="media-toggle"]')!;
}

afterEach(() => {
  act(() => root?.unmount());
  container?.remove();
  root = null;
  container = null;
  vi.restoreAllMocks();
});

const LABELS = { pauseLabel: "Pause background video", playLabel: "Play background video" };

/** A media element whose play/pause we can observe without a real file. */
function fakeVideo() {
  const video = document.createElement("video");
  vi.spyOn(video, "pause").mockImplementation(() => {
    video.dispatchEvent(new Event("pause"));
  });
  vi.spyOn(video, "play").mockImplementation(() => {
    video.dispatchEvent(new Event("play"));
    return Promise.resolve();
  });
  return video;
}

describe("MediaToggle", () => {
  test("the name and glyph say what pressing WILL do", async () => {
    const button = mount(<MediaToggle {...LABELS} defaultIsPaused={false} />);
    expect(button.getAttribute("aria-label")).toBe("Pause background video");
    expect(button.hasAttribute("aria-pressed")).toBe(false);
    await userEvent.click(button);
    expect(button.getAttribute("aria-label")).toBe("Play background video");
    expect(button.dataset.state).toBe("paused");
  });

  test("drives its target and follows the element's own events", async () => {
    const video = fakeVideo();
    const ref = createRef<HTMLVideoElement>();
    (ref as { current: HTMLVideoElement | null }).current = video;
    const button = mount(<MediaToggle {...LABELS} target={ref} defaultIsPaused={false} />);

    await userEvent.click(button);
    expect(video.pause).toHaveBeenCalled();
    expect(button.dataset.state).toBe("paused");

    // Played some other way — the button must not keep saying "Play".
    act(() => {
      video.dispatchEvent(new Event("play"));
    });
    expect(button.dataset.state).toBe("playing");
  });

  test("starts paused, and pauses the video, when reduced motion is asked for", () => {
    vi.spyOn(window, "matchMedia").mockImplementation(
      (query: string) => ({ matches: query.includes("reduce"), media: query }) as MediaQueryList,
    );
    const video = fakeVideo();
    const ref = { current: video };
    const button = mount(<MediaToggle {...LABELS} target={ref} />);
    expect(video.pause).toHaveBeenCalled();
    expect(button.getAttribute("aria-label")).toBe("Play background video");
  });

  test("controlled: reports and does not move on its own", async () => {
    const onPausedChange = vi.fn();
    const button = mount(<MediaToggle {...LABELS} isPaused={false} onPausedChange={onPausedChange} />);
    await userEvent.click(button);
    expect(onPausedChange).toHaveBeenCalledWith(true);
    expect(button.dataset.state).toBe("playing");
  });

  test("a consumer's preventDefault cancels the toggle", async () => {
    const button = mount(<MediaToggle {...LABELS} defaultIsPaused={false} onClick={(e) => e.preventDefault()} />);
    await userEvent.click(button);
    expect(button.dataset.state).toBe("playing");
  });

  test("paints the media family: a round disc, pointer cursor, 32px at md", () => {
    const button = mount(<MediaToggle {...LABELS} />);
    const style = getComputedStyle(button);
    expect(style.borderRadius).not.toBe("0px");
    expect(style.cursor).toBe("pointer");
    expect(button.getBoundingClientRect().width).toBe(32);
  });

  /** The shown glyph's outline, as points measured from the disc's centre. */
  const outline = (button: HTMLElement) => {
    const disc = button.getBoundingClientRect();
    const path = button.querySelector<SVGPathElement>('[data-slot="icon-swap-glyph"][data-state="shown"] path')!;
    const matrix = path.getScreenCTM()!;
    return Array.from({ length: 400 }, (_, i) => {
      const p = path.getPointAtLength((path.getTotalLength() * i) / 400).matrixTransform(matrix);
      return { x: p.x - (disc.left + disc.width / 2), y: p.y - (disc.top + disc.height / 2) };
    });
  };
  const reach = (points: { x: number; y: number }[]) => Math.max(...points.map((p) => Math.hypot(p.x, p.y)));

  describe.each(["md", "lg"] as const)("at %s the disc is the only circle (#67)", (size) => {
    test("Pause is centred, and both glyphs stay a bare symbol inside 16px", () => {
      const pause = outline(mount(<MediaToggle {...LABELS} size={size} defaultIsPaused={false} />));
      const xs = pause.map((p) => p.x), ys = pause.map((p) => p.y);
      expect(Math.min(...xs) + Math.max(...xs)).toBeCloseTo(0, 0);
      expect(Math.min(...ys) + Math.max(...ys)).toBeCloseTo(0, 0);
      // A ring would reach the same distance in every direction. Two bars are
      // taller than they are wide, and nothing crosses the middle.
      expect(Math.max(...ys)).toBeGreaterThan(Math.max(...xs));
      expect(pause.some((p) => Math.abs(p.x) < 0.5)).toBe(false);
    });

    test("Play is centred by eye: its corners are equally far from the disc's centre, to a pixel", () => {
      const play = outline(mount(<MediaToggle {...LABELS} size={size} defaultIsPaused />));
      const left = reach(play.filter((p) => p.x < 0)), right = reach(play.filter((p) => p.x > 0));
      expect(Math.abs(left - right)).toBeLessThan(1);
      // Which puts the triangle's BOX right of centre, not on it.
      const xs = play.map((p) => p.x), ys = play.map((p) => p.y);
      expect((Math.min(...xs) + Math.max(...xs)) / 2).toBeGreaterThan(0.5);
      expect(Math.min(...ys) + Math.max(...ys)).toBeCloseTo(0, 0);
    });

    test.each([false, true])("the glyph takes the ink (paused: %s)", (paused) => {
      const button = mount(<MediaToggle {...LABELS} size={size} defaultIsPaused={paused} />);
      const path = button.querySelector('[data-slot="icon-swap-glyph"][data-state="shown"] path')!;
      const ink = getComputedStyle(button).color;
      expect(ink).not.toBe("rgb(0, 0, 0)");
      expect(getComputedStyle(path).fill).toBe(ink);
    });
  });

  test("the glyph cross-fades through IconSwap, and only the label names the state", async () => {
    const button = mount(<MediaToggle {...LABELS} defaultIsPaused={false} />);
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const swap = button.querySelector('[data-slot="icon-swap"]')!;
    expect(swap.getAttribute("aria-hidden")).toBe("true");
    const glyphs = () => [...swap.querySelectorAll<HTMLElement>('[data-slot="icon-swap-glyph"]')];
    expect(glyphs().map((g) => g.dataset.state)).toEqual(["hidden", "shown"]); // play hidden, pause shown
    await userEvent.click(button);
    await new Promise((r) => requestAnimationFrame(r));
    expect(glyphs().map((g) => g.dataset.state)).toEqual(["shown", "hidden"]);
    const arriving = glyphs()[0]!.getAnimations().map((a) => (a as CSSTransition).transitionProperty);
    expect(arriving).toContain("opacity");
    expect(button.getAttribute("aria-label")).toBe(LABELS.playLabel);
  });
});
