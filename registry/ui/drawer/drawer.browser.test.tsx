import { afterEach, describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { createRoot, type Root } from "react-dom/client";
import { act, useRef, useState } from "react";
import type { ReactElement } from "react";

import { Drawer } from "./drawer.tsx";

let container: HTMLDivElement | null = null;
let root: Root | null = null;

function mount(ui: ReactElement) {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => { root!.render(ui); });
  return container;
}

const panel = () => document.querySelector<HTMLElement>('[data-slot="drawer-content"]');
const scrim = () => document.querySelector<HTMLElement>('[data-slot="drawer-scrim"]');
const handle = () => document.querySelector<HTMLElement>('[data-slot="drawer-handle"]')!;
const trigger = () => document.querySelector<HTMLElement>('[data-slot="drawer-trigger"]')!;

async function settled(el: Element) {
  // Wait for the transition to EXIST before waiting for it to finish.
  //
  // Base UI suppresses transitions for exactly one frame after a surface
  // opens — it writes `style="transition: none"` inline so the panel cannot
  // animate from a stale position — and an inline style beats every class.
  // So `getAnimations()` sampled on that frame returns [], this helper
  // resolves instantly, and the caller reads geometry or computed style in
  // the MIDDLE of the transition it thought it had awaited.
  //
  // That was not theoretical: Select's "opens BELOW the trigger" and "the
  // enter transition ACTUALLY runs on scale" both flaked on main, one or the
  // other on nearly every run, and this is the single cause of both. A panel
  // read while `scale-98` is still applied is 2% smaller and sits 2px lower,
  // which is exactly the 10.35-versus-8 the offset assertion kept reporting.
  for (let i = 0; i < 3 && el.getAnimations().length === 0; i++) {
    await new Promise((resolve) => requestAnimationFrame(() => resolve(null)));
  }
  // Then DRAIN, rather than awaiting one batch. Waiting for a transition to
  // appear can itself let a second one start — Switch's track begins moving
  // between two accent fills during those frames — and a single
  // `Promise.all` returns while that one is still mid-flight, which reads as
  // an interpolated colour that matches no token at all.
  for (let i = 0; i < 5; i++) {
    const running = el.getAnimations();
    if (running.length === 0) break;
    await Promise.all(running.map((a) => a.finished.catch(() => undefined)));
  }
}

/**
 * A fixed pause, for asserting that something does NOT happen (the panel stays
 * open). Never for asserting that it closes: the exit transition runs before the
 * panel unmounts, and on a loaded CI runner that took longer than this pause —
 * "closes" is `expect.poll(() => panel()).toBeNull()` instead.
 */
const rest = () => new Promise((r) => setTimeout(r, 260));

afterEach(() => {
  act(() => root?.unmount());
  container?.remove();
  root = null; container = null;
});

function Basic(props: { isDismissable?: boolean; onOpenChange?: (v: boolean) => void } = {}) {
  return (
    <Drawer {...props}>
      <Drawer.Trigger>Open</Drawer.Trigger>
      <Drawer.Content label="Complete profile">
        <Drawer.Body>
          <Drawer.Title>Complete profile</Drawer.Title>
          <a href="#one">One</a>
        </Drawer.Body>
        <Drawer.Footer>
          <Drawer.Close>Done</Drawer.Close>
        </Drawer.Footer>
      </Drawer.Content>
    </Drawer>
  );
}

/**
 * Drives a real pointer drag on the handle.
 *
 * Dispatched as PointerEvents rather than through userEvent because the
 * component's contract IS the pointer sequence — capture, move, release — and
 * a synthetic click would exercise none of it.
 */
async function drag(from: HTMLElement, dy: number, ms = 400) {
  const box = from.getBoundingClientRect();
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  const opts = { pointerId: 1, pointerType: "touch", bubbles: true, cancelable: true } as const;
  // timeStamp is NOT settable through the event init, and dispatching
  // synthetically puts every event within a millisecond of the last — which
  // made a leisurely 40px drag read as 40px/ms and dismissed the drawer. The
  // gesture's timing is half its meaning, so it is stamped explicitly.
  const t0 = performance.now();
  const send = (type: string, clientY: number, at: number) => {
    const ev = new PointerEvent(type, { ...opts, clientX: x, clientY });
    Object.defineProperty(ev, "timeStamp", { value: t0 + at });
    from.dispatchEvent(ev);
  };

  await act(async () => { send("pointerdown", y, 0); });
  // Two moves, not one: the first proves the panel tracks MID-gesture, which a
  // single jump to the end would skip straight past.
  await act(async () => { send("pointermove", y + dy / 2, ms / 2); });
  const mid = panel() ? getComputedStyle(panel()!).translate : "";
  await act(async () => {
    send("pointermove", y + dy, ms);
    send("pointerup", y + dy, ms);
  });
  return mid;
}

describe("Drawer is a dialog, and Base UI provides the behaviour", () => {
  test("nothing is rendered until it is opened", () => {
    mount(<Basic />);
    expect(panel()).toBeNull();
    expect(scrim()).toBeNull();
  });

  test("it is a named modal dialog with the page behind inert", async () => {
    const c = mount(
      <>
        <button type="button" id="behind">Behind</button>
        <Basic />
      </>,
    );
    await userEvent.click(trigger());
    await settled(panel()!);
    expect(panel()!.getAttribute("role")).toBe("dialog");
    expect(panel()!.getAttribute("aria-label")).toBe("Complete profile");
    const behind = c.querySelector<HTMLElement>("#behind")!;
    expect(behind.closest("[inert], [aria-hidden='true']")).not.toBeNull();
  });

  test("focus moves in on open and RETURNS to the trigger on close", async () => {
    mount(<Basic />);
    const t = trigger();
    await userEvent.click(t);
    await settled(panel()!);
    expect(panel()!.contains(document.activeElement)).toBe(true);
    await userEvent.keyboard("{Escape}");
    // Focus returns when the panel has LEFT, after its exit transition — wait
    // for that, not for a constant a loaded suite can outrun.
    await vi.waitFor(() => expect(document.activeElement).toBe(t), { timeout: 2000 });
  });

  test("isDismissable={false} refuses Escape but NOT the close control", async () => {
    mount(<Basic isDismissable={false} />);
    await userEvent.click(trigger());
    await settled(panel()!);
    await userEvent.keyboard("{Escape}");
    await rest();
    expect(panel()).not.toBeNull();
    await userEvent.click(document.querySelector<HTMLElement>('[data-slot="drawer-close"]')!);
    // Wait for the panel to LEAVE, not for a fixed rest: it unmounts when its
    // exit transition ends, and under a full suite's load that can be later
    // than any constant — the close had worked, the clock had not run out.
    await vi.waitFor(() => expect(panel()).toBeNull(), { timeout: 2000 });
  });
});

describe("Drawer comes from the bottom and is built to be grabbed", () => {
  test("it sits at the bottom, inset, with all four corners rounded", async () => {
    mount(<Basic />);
    await userEvent.click(trigger());
    const p = panel()!;
    await settled(p);
    const style = getComputedStyle(p);
    const box = p.getBoundingClientRect();

    expect(style.position).toBe("fixed");
    // 4px (space-xs) off three edges: the sheet floats the panel inside its
    // window rather than sitting it flush, which is also why it keeps a border
    // where the edge-flush Sheet drops one.
    expect(Math.round(box.left)).toBe(4);
    expect(Math.round(window.innerHeight - box.bottom)).toBe(4);
    for (const corner of [
      style.borderTopLeftRadius,
      style.borderTopRightRadius,
      style.borderBottomLeftRadius,
      style.borderBottomRightRadius,
    ]) {
      expect(corner).toBe("16px");
    }
    // A cap, so a strip of scrim always shows above it — that strip is what
    // says the drawer can be pushed away.
    expect(box.height).toBeLessThanOrEqual(window.innerHeight * 0.8 + 1);
  });

  test("the handle is a real button covering the 32px band, not the 8px bar", async () => {
    mount(<Basic />);
    await userEvent.click(trigger());
    await settled(panel()!);
    const h = handle();
    expect(h.tagName).toBe("BUTTON");
    expect(h.getAttribute("aria-label")).toBe("Close");
    // SC 2.5.8: the bar alone is an 8px target. The band around it is 32.
    expect(Math.round(h.getBoundingClientRect().height)).toBe(32);

    const bar = document.querySelector<HTMLElement>('[data-slot="drawer-handle-bar"]')!;
    const barBox = bar.getBoundingClientRect();
    expect(Math.round(barBox.height)).toBe(8);
    // 30% of the panel, per the sheet.
    expect(barBox.width / panel()!.getBoundingClientRect().width).toBeCloseTo(0.3, 1);
  });

  test("the panel FOLLOWS the finger while dragging", async () => {
    mount(<Basic />);
    await userEvent.click(trigger());
    await settled(panel()!);
    // A short drag: below both thresholds, so it must snap back rather than
    // close — which is what makes the mid-drag reading meaningful.
    const mid = await drag(handle(), 40);
    // Asserted mid-gesture, because a panel that only moved on release would
    // pass every end-state assertion while feeling completely dead.
    expect(mid).not.toBe("none");
    expect(mid).toContain("20px");
    await rest();
    expect(panel()).not.toBeNull();
    expect(getComputedStyle(panel()!).translate).toBe("none");
  });

  test("a long drag DISMISSES it", async () => {
    const onOpenChange = vi.fn();
    mount(<Basic onOpenChange={onOpenChange} />);
    await userEvent.click(trigger());
    await settled(panel()!);
    await drag(handle(), 140);
    // 140 clears the 96px distance threshold on its own.
    await expect.poll(() => panel()).toBeNull();
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  test("a SHORT, FAST flick dismisses it too", async () => {
    mount(<Basic />);
    await userEvent.click(trigger());
    await settled(panel()!);
    const h = handle();
    const box = h.getBoundingClientRect();
    const x = box.left + box.width / 2;
    const y = box.top + box.height / 2;
    const opts = { pointerId: 1, pointerType: "touch", bubbles: true, cancelable: true } as const;
    // 60px — under the distance threshold — but delivered in 20ms, which is
    // 3px/ms. Distance alone would ignore the fastest gesture a user can make.
    await act(async () => {
      h.dispatchEvent(new PointerEvent("pointerdown", { ...opts, clientX: x, clientY: y }));
    });
    const down = performance.now();
    await act(async () => {
      const ev = new PointerEvent("pointerup", { ...opts, clientX: x, clientY: y + 60 });
      Object.defineProperty(ev, "timeStamp", { value: down + 20 });
      h.dispatchEvent(ev);
    });
    await expect.poll(() => panel()).toBeNull();
  });

  test("TAPPING the handle closes it — the alternative SC 2.5.7 requires", async () => {
    mount(<Basic />);
    await userEvent.click(trigger());
    await settled(panel()!);
    // A pointer user who cannot drag must still have a way out, and it has to
    // be the same control rather than a second one hidden elsewhere.
    await userEvent.click(handle());
    await expect.poll(() => panel()).toBeNull();
  });

  test("the handle is keyboard-operable, and does not trap a drag mid-flight", async () => {
    mount(<Basic />);
    await userEvent.click(trigger());
    await settled(panel()!);
    const h = handle();
    h.focus();
    await userEvent.keyboard("{Enter}");
    await expect.poll(() => panel()).toBeNull();
  });

  test("the entrance ACTUALLY animates the panel's position", async () => {
    mount(<Basic />);
    await userEvent.click(trigger());
    const running = panel()!
      .getAnimations()
      .map((a) => (a as CSSTransition).transitionProperty);
    // v4's translate-* writes the standalone `translate` property; a transition
    // naming `transform` would cover nothing and the drawer would appear fully
    // open. Modal and Popover both shipped that defect.
    expect(running).toContain("translate");
  });

  test("the footer STACKS, unlike Modal's row", async () => {
    mount(<Basic />);
    await userEvent.click(trigger());
    await settled(panel()!);
    const footer = document.querySelector<HTMLElement>('[data-slot="drawer-footer"]')!;
    // A drawer is a thumb surface: a full-width target at the bottom of the
    // screen is the easiest thing on it to hit.
    expect(getComputedStyle(footer).flexDirection).toBe("column");
  });

  test("the title is FIXED at 16px, not a fluid role", async () => {
    mount(<Basic />);
    await userEvent.click(trigger());
    await settled(panel()!);
    const title = document.querySelector<HTMLElement>('[data-slot="drawer-title"]')!;
    // title-sm peaks at 16 too, but it is fluid — and a drawer is narrowest on
    // the phone, which is exactly where the sheet draws this at 16.
    expect(getComputedStyle(title).fontSize).toBe("16px");
    // body-lg's own weight (ADR 0020 §3: the table, not the sheet's bold).
    expect(getComputedStyle(title).fontWeight).toBe("500");
  });
});

describe("Drawer re-skins under a brand scope, when given somewhere to live", () => {
  const BRAND = { "--ui-bg-base": "rgb(255, 224, 102)" } as Record<string, string>;

  function Scoped({ withContainer }: { withContainer: boolean }) {
    const [scope, setScope] = useState<HTMLDivElement | null>(null);
    return (
      <div ref={setScope} style={BRAND as React.CSSProperties} id="scope">
        <Drawer>
          <Drawer.Trigger>Open</Drawer.Trigger>
          <Drawer.Content label="Scoped" {...(withContainer ? { container: scope } : {})}>
            <Drawer.Body>Content</Drawer.Body>
          </Drawer.Content>
        </Drawer>
      </div>
    );
  }

  test("WITHOUT container it leaves the scope and paints theme zero", async () => {
    mount(<Scoped withContainer={false} />);
    await userEvent.click(trigger());
    await settled(panel()!);
    expect(panel()!.closest("#scope")).toBeNull();
    expect(getComputedStyle(panel()!).backgroundColor).toBe("rgb(255, 255, 255)");
  });

  test("WITH container it inherits the brand", async () => {
    mount(<Scoped withContainer />);
    await userEvent.click(trigger());
    await settled(panel()!);
    expect(panel()!.closest("#scope")).not.toBeNull();
    expect(getComputedStyle(panel()!).backgroundColor).toBe("rgb(255, 224, 102)");
  });
});

describe("Detents: a drawer can rest at more than one height", () => {
  const Detented = (props: {
    snapPoints?: number[];
    defaultSnapPoint?: number;
    onOpenChange?: (open: boolean) => void;
  }) => (
    <Drawer defaultIsOpen {...(props.onOpenChange ? { onOpenChange: props.onOpenChange } : {})}>
      <Drawer.Content
        label="Complete profile"
        snapPoints={props.snapPoints ?? [0.5, 0.9]}
        {...(props.defaultSnapPoint !== undefined ? { defaultSnapPoint: props.defaultSnapPoint } : {})}
      >
        <p>Body</p>
      </Drawer.Content>
    </Drawer>
  );

  test("the resting height is the detent, as a fraction of the viewport", () => {
    mount(<Detented />);
    const height = panel()!.getBoundingClientRect().height;
    // Asserted as a RELATIONSHIP to the viewport rather than a pixel count —
    // the number is meaningless without the window it is half of, and the
    // test viewport is not the one a person uses.
    expect(height / window.innerHeight).toBeCloseTo(0.5, 1);
    expect(panel()!.getAttribute("data-snap-point")).toBe("0");
  });

  test("a taller detent is taller — the fractions are not decorative", () => {
    mount(<Detented defaultSnapPoint={1} />);
    expect(panel()!.getBoundingClientRect().height / window.innerHeight).toBeCloseTo(0.9, 1);
  });

  test("dragging DOWN steps to the shorter detent instead of dismissing", async () => {
    const onOpenChange = vi.fn();
    mount(<Detented defaultSnapPoint={1} onOpenChange={onOpenChange} />);
    await drag(handle(), 60);
    // The whole point of the detent: a drawer at full height must not go
    // straight off the screen, or the state it exists to offer is skipped and
    // whatever is in the drawer is lost.
    expect(panel()!.getAttribute("data-snap-point")).toBe("0");
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  test("dragging DOWN from the shortest detent dismisses", async () => {
    const onOpenChange = vi.fn();
    mount(<Detented onOpenChange={onOpenChange} />);
    await drag(handle(), 60);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  test("dragging UP steps to the taller detent", async () => {
    mount(<Detented />);
    await drag(handle(), -60);
    expect(panel()!.getAttribute("data-snap-point")).toBe("1");
  });

  test("the panel tracks the finger UPWARD, which it refuses to do without detents", async () => {
    mount(<Detented />);
    const mid = await drag(handle(), -60);
    // Without a taller detent this is deliberately clamped at 0, because
    // rubber-banding up would promise an expansion that cannot happen.
    expect(mid).not.toBe("none");
    expect(mid).toContain("-");
  });

  test("SC 2.5.7: the tap reaches BOTH directions, by wrapping", async () => {
    mount(<Detented />);
    await userEvent.click(handle());
    expect(panel()!.getAttribute("data-snap-point")).toBe("1");
    // At the tallest it wraps back to the shortest, so a pointer user who
    // cannot drag can still collapse it. Without the wrap, "expand" would be
    // the only single-pointer move and 2.5.7 would be half-satisfied.
    await userEvent.click(handle());
    expect(panel()!.getAttribute("data-snap-point")).toBe("0");
  });

  test("the handle stops calling itself Close once it resizes", () => {
    mount(<Detented />);
    expect(handle().getAttribute("aria-label")).toBe("Resize drawer");
  });

  test("no snapPoints keeps the old drawer exactly", async () => {
    const onOpenChange = vi.fn();
    mount(
      <Drawer defaultIsOpen onOpenChange={onOpenChange}>
        <Drawer.Content label="Complete profile"><p>Body</p></Drawer.Content>
      </Drawer>,
    );
    expect(panel()!.getAttribute("data-snap-point")).toBeNull();
    expect(handle().getAttribute("aria-label")).toBe("Close");
    // A tap still closes when there is nowhere to step to.
    await userEvent.click(handle());
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  /**
   * The height transitions a step STARTS, captured at `transitionrun` rather
   * than read after the click resolves — at 200ms the read is a race with the
   * transition finishing (see `transitionsStartedBy` in motion.browser.test).
   */
  async function heightTransitionsStartedBy(el: HTMLElement, interaction: () => Promise<void>) {
    const seen = new Set<CSSTransition>();
    const capture = () => {
      for (const a of el.getAnimations()) {
        if ((a as CSSTransition).transitionProperty === "height") seen.add(a as CSSTransition);
      }
    };
    el.addEventListener("transitionrun", capture);
    await interaction();
    await new Promise((resolve) => requestAnimationFrame(() => resolve(null)));
    capture();
    el.removeEventListener("transitionrun", capture);
    return [...seen];
  }

  /** A token's resolved value in ms, read from the cascade rather than pinned. */
  function tokenMs(token: string) {
    const raw = getComputedStyle(document.documentElement).getPropertyValue(token).trim();
    return raw.endsWith("ms") ? Number.parseFloat(raw) : Number.parseFloat(raw) * 1000;
  }

  /** The computed duration paired with `height` in the panel's transition lists. */
  function heightDuration(el: HTMLElement) {
    const style = getComputedStyle(el);
    const properties = style.transitionProperty.split(",").map((p) => p.trim());
    const durations = style.transitionDuration.split(",").map((d) => d.trim());
    const i = properties.indexOf("height");
    if (i < 0) return null;
    return durations[i % durations.length]!;
  }

  test("a detent step EASES its height at full, and settles at the detent", async () => {
    mount(<Detented />);
    await settled(panel()!);
    const started = await heightTransitionsStartedBy(panel()!, () => userEvent.click(handle()));
    expect(started.length, "a step snapped instead of easing").toBeGreaterThan(0);
    expect(started[0]!.effect!.getComputedTiming().duration).toBe(tokenMs("--ui-duration-base"));
    await settled(panel()!);
    // Asserted only once the glide has finished: mid-flight the panel is
    // somewhere between the two detents by design.
    expect(panel()!.getBoundingClientRect().height / window.innerHeight).toBeCloseTo(0.9, 1);
  });

  test("at reduced the step still eases — height is change in place (ADR 0028 §1)", async () => {
    document.documentElement.setAttribute("data-ui-motion", "reduced");
    try {
      mount(<Detented />);
      await settled(panel()!);
      const started = await heightTransitionsStartedBy(panel()!, () => userEvent.click(handle()));
      expect(started.length).toBeGreaterThan(0);
      expect(started[0]!.effect!.getComputedTiming().duration as number).toBeLessThanOrEqual(
        tokenMs("--ui-duration-base"),
      );
      await settled(panel()!);
      expect(panel()!.getBoundingClientRect().height / window.innerHeight).toBeCloseTo(0.9, 1);
    } finally {
      document.documentElement.removeAttribute("data-ui-motion");
    }
  });

  test("at off the step is 1ms, and still lands on the detent", async () => {
    document.documentElement.setAttribute("data-ui-motion", "off");
    try {
      mount(<Detented />);
      await settled(panel()!);
      // A 1ms transition can end before its own `transitionrun` is delivered,
      // so the computed duration is the assertion, not the event.
      expect(heightDuration(panel()!)).toBe("0.001s");
      await userEvent.click(handle());
      await settled(panel()!);
      expect(panel()!.getBoundingClientRect().height / window.innerHeight).toBeCloseTo(0.9, 1);
    } finally {
      document.documentElement.removeAttribute("data-ui-motion");
    }
  });

  test("while a finger is down there is NO height transition to lag the drag", async () => {
    mount(<Detented />);
    await settled(panel()!);
    const box = handle().getBoundingClientRect();
    const opts = { pointerId: 1, pointerType: "touch", bubbles: true, cancelable: true } as const;
    const at = { clientX: box.left + box.width / 2, clientY: box.top + box.height / 2 };
    await act(async () => { handle().dispatchEvent(new PointerEvent("pointerdown", { ...opts, ...at })); });
    expect(panel()!.hasAttribute("data-dragging")).toBe(true);
    expect(heightDuration(panel()!), "height is still in the transition list mid-drag").toBeNull();
    expect(
      panel()!.getAnimations().filter((a) => (a as CSSTransition).transitionProperty === "height"),
    ).toHaveLength(0);
    await act(async () => { handle().dispatchEvent(new PointerEvent("pointerup", { ...opts, ...at })); });
    expect(panel()!.hasAttribute("data-dragging")).toBe(false);
    expect(heightDuration(panel()!)).not.toBeNull();
  });

  test("an EMPTY snapPoints array falls back rather than rendering nothing", () => {
    mount(<Detented snapPoints={[]} />);
    // A caller computing this list can hand back an empty one, and honouring
    // it literally would mean a zero-height panel.
    expect(panel()!.getAttribute("data-snap-point")).toBeNull();
    expect(panel()!.getBoundingClientRect().height).toBeGreaterThan(0);
  });
});

describe("Drawer.Header is the sheet's chrome band", () => {
  test("48px, with a TRUE uniform 8px inset around a 32px control", async () => {
    mount(
      <Drawer defaultIsOpen>
        <Drawer.Content label="Complete profile">
          <Drawer.Header>
            <button type="button" aria-label="Back" className="size-8 shrink-0" />
            <Drawer.Close render={<button type="button" aria-label="Close" className="size-8 shrink-0" />} />
          </Drawer.Header>
          <Drawer.Body>Content</Drawer.Body>
        </Drawer.Content>
      </Drawer>,
    );
    const band = document.querySelector<HTMLElement>('[data-slot="drawer-header"]')!;
    await settled(band);
    const b = band.getBoundingClientRect();
    expect(b.height).toBe(48);

    /*
      `p-sm` uniform is what makes the height and the padding AGREE — 8 + 32 + 8
      — rather than one of them being a second author of the inset. Header's
      bar carried a `border-b` here until 2026-08-25 and paid the missing pixel
      out as 7.50 above and 8.50 below; the same arithmetic applies to any
      48px band with a 32px child, so it is asserted rather than assumed.
    */
    const kids = [...band.children].map((k) => k.getBoundingClientRect());
    expect(Math.min(...kids.map((k) => k.top)) - b.top).toBe(8);
    expect(b.bottom - Math.max(...kids.map((k) => k.bottom))).toBe(8);
    expect(Math.min(...kids.map((k) => k.left)) - b.left).toBe(8);
    expect(b.right - Math.max(...kids.map((k) => k.right))).toBe(8);
  });

  test("it ADDS to the handle rather than replacing it", async () => {
    mount(
      <Drawer defaultIsOpen>
        <Drawer.Content label="Complete profile">
          <Drawer.Header>
            <Drawer.Close render={<button type="button" aria-label="Close" className="size-8 shrink-0" />} />
          </Drawer.Header>
          <Drawer.Body>Content</Drawer.Body>
        </Drawer.Content>
      </Drawer>,
    );
    // The handle is the drag affordance AND the single-pointer alternative SC
    // 2.5.7 requires of every dragging movement, so composing a band cannot
    // silently take it away. Whether the DESKTOP form drops it is a design
    // question, recorded in the doc rather than answered by this component.
    const handle = document.querySelector<HTMLElement>('[data-slot="drawer-handle"]');
    expect(handle).not.toBeNull();
    const band = document.querySelector<HTMLElement>('[data-slot="drawer-header"]')!;
    expect(handle!.getBoundingClientRect().bottom).toBeLessThanOrEqual(
      band.getBoundingClientRect().top,
    );
  });
});


describe("Drawer.Content chooses where focus lands, in its own terms (#28)", () => {
  // Two controls ahead of the target, so the default (the first tabbable
  // element) and the requested one cannot coincide.
  function Fixture({ useFunctions = false }: { useFunctions?: boolean }) {
    const targetRef = useRef<HTMLButtonElement>(null);
    const afterRef = useRef<HTMLButtonElement>(null);
    return (
      <Drawer>
        <Drawer.Trigger>Open</Drawer.Trigger>
        <button ref={afterRef} type="button">After close</button>
        <Drawer.Content
          label="Fixture" initialFocus={useFunctions ? () => targetRef.current : targetRef}
          finalFocus={useFunctions ? () => afterRef.current : afterRef}
        >
          <button type="button">First</button>
          <button type="button">Second</button>
          <button ref={targetRef} type="button">Target</button>
        </Drawer.Content>
      </Drawer>
    );
  }

  const named = (name: string) =>
    Array.from(document.querySelectorAll<HTMLElement>("button")).find((b) => b.textContent === name)!;

  for (const useFunctions of [false, true]) {
    const form = useFunctions ? "a function" : "a ref";

    test(`initialFocus as ${form} lands on the target, not the first tabbable element`, async () => {
      mount(<Fixture useFunctions={useFunctions} />);
      await userEvent.click(trigger());
      await settled(panel()!);
      await expect.poll(() => document.activeElement?.textContent).toBe("Target");
    });

    test(`finalFocus as ${form} receives focus on close, instead of the trigger`, async () => {
      mount(<Fixture useFunctions={useFunctions} />);
      await userEvent.click(trigger());
      await settled(panel()!);
      await expect.poll(() => document.activeElement?.textContent).toBe("Target");
      await userEvent.keyboard("{Escape}");
      await expect.poll(() => document.activeElement).toBe(named("After close"));
    });
  }

  test("without them the defaults stand, and a function finding nothing keeps them", async () => {
    for (const props of [{}, { initialFocus: () => null, finalFocus: () => null }]) {
      mount(
        <Drawer>
          <Drawer.Trigger>Open</Drawer.Trigger>
          <Drawer.Content label="Fixture" {...props}>
            <button type="button">First</button>
            <button type="button">Target</button>
          </Drawer.Content>
        </Drawer>,
      );
      await userEvent.click(trigger());
      await settled(panel()!);
      await expect.poll(() => panel()!.contains(document.activeElement)).toBe(true);
      expect(document.activeElement?.textContent).not.toBe("Target");
      // The default is the drag handle: it precedes the content, and it is a
      // close button — which is why a drawer often wants initialFocus.
      expect(document.activeElement).toBe(handle());
      await userEvent.keyboard("{Escape}");
      await expect.poll(() => document.activeElement).toBe(trigger());
      act(() => root?.unmount());
      container?.remove();
      root = null; container = null;
    }
  });
});

describe("Drawer.Title keeps its line above a body that overflows", () => {
  test("a title placed straight in the column is one line tall, not squeezed to nothing", async () => {
    mount(
      <Drawer defaultIsOpen>
        <Drawer.Content label="Filters">
          <Drawer.Title>Filters</Drawer.Title>
          <Drawer.Body><div style={{ height: 3000, flexShrink: 0 }} /></Drawer.Body>
        </Drawer.Content>
      </Drawer>,
    );
    await vi.waitFor(() => expect(panel()).not.toBeNull());
    await settled(panel()!);
    const title = document.querySelector<HTMLElement>('[data-slot="drawer-title"]')!;
    expect(title.offsetHeight).toBeGreaterThanOrEqual(Math.floor(parseFloat(getComputedStyle(title).lineHeight)));
    expect(title.offsetHeight).toBeGreaterThan(0);
  });
});
