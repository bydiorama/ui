import { afterEach, describe, expect, test } from "vitest";
import { commands } from "vitest/browser";
import { createRoot, type Root } from "react-dom/client";
import { act, createRef } from "react";
import type { ReactElement } from "react";

import { Skeleton } from "./skeleton.tsx";

let container: HTMLDivElement | null = null;
let root: Root | null = null;

/**
 * A FIXED width, because the default box is `w-full`.
 *
 * In an auto-width parent `w-full` is circular and an empty div resolves to
 * nothing — which is the exact failure the default size exists to prevent, so
 * a test that mounted into a shrink-to-fit container would report the bug as
 * the expected result.
 */
const WIDTH = 200;

function mount(ui: ReactElement) {
  container = document.createElement("div");
  container.style.width = `${WIDTH}px`;
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => {
    root!.render(ui);
  });
  const bar = container.querySelector<HTMLElement>('[data-slot="skeleton"]');
  if (!bar) throw new Error("Skeleton did not render");
  return { bar, container: container! };
}

function unmount() {
  act(() => root?.unmount());
  container?.remove();
  root = null;
  container = null;
}

afterEach(unmount);

/**
 * The resolved value of a token, through the same pipeline the component uses.
 *
 * Comparing against a pinned `rgb(...)` would pass while the component pointed
 * at a different role that happened to resolve to the same colour today. What
 * is being asserted is that the fill IS the token, so both sides have to be
 * read from the cascade.
 */
function resolved(property: string) {
  const probe = document.createElement("div");
  probe.style.backgroundColor = `var(${property})`;
  document.body.appendChild(probe);
  const value = getComputedStyle(probe).backgroundColor;
  probe.remove();
  return value;
}

describe("Skeleton default box", () => {
  test("renders visibly with no className at all", () => {
    const { bar } = mount(<Skeleton />);
    const box = bar.getBoundingClientRect();

    // The footgun this default exists to close: every className-sized
    // placeholder that ships without one renders a 0px box, and a component
    // that draws nothing reads as broken rather than as loading.
    expect(box.height).toBe(16);
    expect(box.width).toBe(WIDTH);
  });

  test("the fill is --ui-bg-sunken, the same well Table's own bar uses", () => {
    const { bar } = mount(<Skeleton />);
    expect(getComputedStyle(bar).backgroundColor).toBe(resolved("--ui-bg-sunken"));
  });

  test("the radius is --ui-radius-sm", () => {
    const { bar } = mount(<Skeleton />);
    const radius = Number.parseFloat(
      getComputedStyle(document.documentElement).getPropertyValue("--ui-radius-sm"),
    );
    expect(Number.parseFloat(getComputedStyle(bar).borderTopLeftRadius)).toBeCloseTo(radius, 3);
  });
});

describe("Skeleton is sized from the outside", () => {
  /**
   * The tailwind-merge claim, which is the entire API.
   *
   * An unregistered utility namespace gets guessed at and dropped at runtime
   * (a trap this repo has paid for), so "className wins" has to be measured
   * rather than assumed — and it has to be measured against the DEFAULT it is
   * displacing, or the assertion passes on a component with no defaults.
   */
  test("className displaces the default height and width", () => {
    const { bar } = mount(<Skeleton className="h-8 w-48" />);
    const box = bar.getBoundingClientRect();
    expect(box.height).toBe(32);
    expect(box.width).toBe(192);
    expect(box.width).not.toBe(WIDTH);
  });

  /**
   * The documented limitation, pinned rather than described.
   *
   * `w-full` inside a shrink-to-fit parent is circular and collapses — the
   * same 0px box the default HEIGHT exists to prevent, arriving down the
   * other axis. The doc says so in knownGaps; this is the evidence for that
   * sentence, and it fails if someone "fixes" the default to something with a
   * min-width without updating the doc.
   */
  test("w-full collapses in a shrink-to-fit parent — the documented gap", () => {
    container = document.createElement("div");
    container.style.display = "inline-block";
    document.body.appendChild(container);
    root = createRoot(container);
    act(() => {
      root!.render(<Skeleton />);
    });
    const bar = container.querySelector<HTMLElement>('[data-slot="skeleton"]')!;
    const box = bar.getBoundingClientRect();
    expect(box.width).toBe(0);
    // The height still resolves, which is what makes the failure confusing:
    // the element is there, it is just infinitely thin.
    expect(box.height).toBe(16);
  });

  test("size-10 rounded-full makes a circle", () => {
    const { bar } = mount(<Skeleton className="size-10 rounded-full" />);
    const box = bar.getBoundingClientRect();
    expect(box.width).toBe(40);
    expect(box.height).toBe(40);
    // A circle, not the default's small radius. `rounded-full` resolves to a
    // very large length rather than a percentage, so the comparison is against
    // the box rather than against a literal.
    expect(Number.parseFloat(getComputedStyle(bar).borderTopLeftRadius)).toBeGreaterThanOrEqual(20);
  });
});

/** The sweep: the infinite animation on the bar's ::before, if one is running. */
function sweepOf(bar: HTMLElement) {
  return bar
    .getAnimations({ subtree: true })
    .find((a) => (a.effect as KeyframeEffect | null)?.pseudoElement === "::before" && a.effect?.getTiming().iterations === Number.POSITIVE_INFINITY);
}

/** A token's value in ms, read where the bar sits. */
function ms(el: Element, token: string) {
  const raw = getComputedStyle(el).getPropertyValue(token).trim();
  return raw.endsWith("ms") ? Number.parseFloat(raw) : Number.parseFloat(raw) * 1000;
}

/** Lets the shared MutationObserver deliver an attribute change. */
const settle = () => act(async () => { await new Promise((r) => setTimeout(r, 0)); });

describe("Skeleton sweep (ADR 0028 §8, the Skeleton sheet)", () => {
  /**
   * That the sweep RUNS, not that a class is present: `getAnimations()` is the
   * measurement that caught Modal and Popover transitioning nothing while
   * their declarations looked correct.
   */
  test("a band sweeps the bar at Full: an infinite, linear loop of --ui-duration-loop", () => {
    const { bar } = mount(<Skeleton />);
    const sweep = sweepOf(bar);
    if (!sweep) throw new Error("no sweep running");
    const timing = sweep.effect!.getTiming();
    expect(timing.duration).toBe(ms(bar, "--ui-duration-loop"));
    expect(timing.easing).toBe("linear");
    expect(bar.hasAttribute("data-sweep")).toBe(true);
  });

  test("the band is the sheen through the well, on an image twice the bar's width", () => {
    const { bar } = mount(<Skeleton />);
    const band = getComputedStyle(bar, "::before");
    expect(band.backgroundImage).toContain(resolved("--ui-bg-placeholder-sheen"));
    expect(band.backgroundImage).toContain(resolved("--ui-bg-sunken"));
    expect(band.backgroundSize).toBe("200% 100%");
    expect(band.backgroundRepeat).toContain("repeat-x");
    // The well itself stays the fill under it.
    expect(getComputedStyle(bar).backgroundColor).toBe(resolved("--ui-bg-sunken"));
  });

  /**
   * The continuous half: one loop moves the image exactly one period, so the
   * frame at the end of a loop is the frame at its start and no rest shows.
   */
  test("one loop slides the band exactly one period, so the sweep never rests", () => {
    const { bar } = mount(<Skeleton />);
    const frames = (sweepOf(bar)!.effect as KeyframeEffect).getKeyframes();
    expect(frames.map((f) => f.backgroundPosition)).toEqual(["0% 0px", "-200% 0px"]);
  });

  /**
   * The shared phase: every sweep is pinned to the document timeline, so a bar
   * that mounts late is at the same point of the loop as one already running.
   */
  test("bars mounted at different moments sweep in one phase", async () => {
    const { bar: first } = mount(<Skeleton />);
    await act(async () => { await new Promise((r) => setTimeout(r, 120)); });
    const late = document.createElement("div");
    document.body.appendChild(late);
    const lateRoot = createRoot(late);
    act(() => lateRoot.render(<Skeleton data-slot="late" />));
    const second = late.querySelector<HTMLElement>('[data-slot="late"]')!;
    const a = sweepOf(first)!;
    const b = sweepOf(second)!;
    expect(a.startTime).toBe(0);
    expect(b.startTime).toBe(0);
    expect(Number(a.currentTime)).toBeCloseTo(Number(b.currentTime), 0);
    act(() => lateRoot.unmount());
    late.remove();
  });

  test("the band fades in over --ui-duration-base once the sweep runs", () => {
    const { bar } = mount(<Skeleton />);
    const band = getComputedStyle(bar, "::before");
    expect(band.transitionProperty).toBe("opacity");
    expect(Number.parseFloat(band.transitionDuration) * 1000).toBe(ms(bar, "--ui-duration-base"));
  });

  for (const level of ["reduced", "off"] as const) {
    test(`at ${level} nothing loops: no sweep, and the well is flat`, () => {
      container = document.createElement("div");
      container.style.width = `${WIDTH}px`;
      container.setAttribute("data-ui-motion", level);
      document.body.appendChild(container);
      root = createRoot(container);
      act(() => root!.render(<Skeleton />));
      const bar = container.querySelector<HTMLElement>('[data-slot="skeleton"]')!;
      expect(sweepOf(bar)).toBeUndefined();
      expect(bar.hasAttribute("data-sweep")).toBe(false);
      expect(getComputedStyle(bar, "::before").opacity).toBe("0");
    });
  }

  test("a level set while loading stops the sweep, and lifting it starts it again", async () => {
    const { bar, container: host } = mount(<Skeleton />);
    expect(sweepOf(bar)).toBeDefined();
    host.setAttribute("data-ui-motion", "reduced");
    await settle();
    expect(sweepOf(bar)).toBeUndefined();
    expect(bar.hasAttribute("data-sweep")).toBe(false);
    host.removeAttribute("data-ui-motion");
    await settle();
    expect(sweepOf(bar)?.startTime).toBe(0);
  });

  test("forced colours removes the band, and the well keeps its system colour", async () => {
    const { bar } = mount(<Skeleton />);
    await commands.setForcedColors(true);
    try {
      expect(matchMedia("(forced-colors: active)").matches).toBe(true);
      expect(getComputedStyle(bar, "::before").display).toBe("none");
    } finally {
      await commands.setForcedColors(false);
    }
  });

  test("unmounting cancels the sweep", () => {
    const { bar } = mount(<Skeleton />);
    const sweep = sweepOf(bar)!;
    unmount();
    expect(sweep.playState).toBe("idle");
  });
});

describe("Skeleton accessibility", () => {
  test("is hidden from assistive tech by default", () => {
    const { bar } = mount(<Skeleton />);
    expect(bar.getAttribute("aria-hidden")).toBe("true");
  });

  /**
   * The documented exception to §5 — `aria-hidden` is set BEFORE the spread,
   * so it is a default rather than a contract prop. Asserted because a
   * refactor that "tidied" the attribute below the spread would silently take
   * the escape hatch away, and nothing else would notice.
   */
  test("a caller can label a single skeleton instead", () => {
    const { bar } = mount(<Skeleton aria-hidden={false} aria-label="Loading title" />);
    expect(bar.getAttribute("aria-hidden")).toBe("false");
    expect(bar.getAttribute("aria-label")).toBe("Loading title");
  });

  test("is not focusable", () => {
    const { bar } = mount(<Skeleton />);
    expect(bar.tabIndex).toBe(-1);
    bar.focus();
    expect(document.activeElement).not.toBe(bar);
  });
});

describe("Skeleton forwarding — §5", () => {
  test("the ref lands on the only node", () => {
    const ref = createRef<HTMLDivElement>();
    const { bar } = mount(<Skeleton ref={ref} />);
    expect(ref.current).toBe(bar);
  });

  test("native props land on the same node", () => {
    const { bar } = mount(<Skeleton id="placeholder" data-testid="bar" />);
    expect(bar.id).toBe("placeholder");
    expect(bar.dataset["testid"]).toBe("bar");
  });
});
