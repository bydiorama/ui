import { afterEach, describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { createRoot, type Root } from "react-dom/client";
import { act } from "react";
import type { ReactElement } from "react";

import { Popover } from "./popover.tsx";

let container: HTMLDivElement | null = null;
let root: Root | null = null;

function mount(ui: ReactElement) {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => {
    root!.render(ui);
  });
  return container;
}

/** The panel is portalled, so it is never inside the mount container. */
const panel = () => document.querySelector<HTMLElement>('[data-slot="popover-content"]');
const trigger = () => document.querySelector<HTMLElement>('[data-slot="popover-trigger"]')!;

const frame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

async function settled(element: Element) {
  // A `data-starting-style` transition only registers on the frame AFTER the
  // panel mounts, so a bare getAnimations() can come back empty on a slow
  // runner and the panel gets measured mid-scale (0.98 × 32 = 31.36px). Let it
  // start, then wait until nothing is left running.
  await frame();
  await frame();
  for (let pass = 0; pass < 5; pass++) {
    const running = element.getAnimations();
    if (running.length === 0) return;
    await Promise.all(running.map((a) => a.finished.catch(() => undefined)));
    await frame();
  }
}

afterEach(() => {
  act(() => root?.unmount());
  container?.remove();
  root = null;
  container = null;
});

function Basic(props: { onOpenChange?: (isOpen: boolean) => void } = {}) {
  return (
    <Popover {...props}>
      <Popover.Trigger>Open popover</Popover.Trigger>
      <Popover.Content>
        <Popover.Title>Popover contents</Popover.Title>
        <Popover.Description>Exports use the template set in Brand profile.</Popover.Description>
      </Popover.Content>
    </Popover>
  );
}

describe("The behaviour layer does the behaviour", () => {
  test("the trigger announces the relationship before anything opens", () => {
    mount(<Basic />);
    const t = trigger();

    expect(t.getAttribute("aria-expanded")).toBe("false");
    expect(t.getAttribute("aria-haspopup")).toBe("dialog");
    expect(panel()).toBeNull();
  });

  test("clicking opens the panel and flips aria-expanded", async () => {
    mount(<Basic />);
    await userEvent.click(trigger());

    expect(panel()).not.toBeNull();
    expect(trigger().getAttribute("aria-expanded")).toBe("true");
  });

  test("Escape closes and returns focus to the trigger", async () => {
    mount(<Basic />);
    await userEvent.click(trigger());
    expect(panel()).not.toBeNull();

    await userEvent.keyboard("{Escape}");

    // Focus restoration is the thing hand-rolled popovers get wrong: the panel
    // unmounts and focus falls to <body>, stranding a keyboard user at the
    // top of the document.
    await vi.waitFor(() => expect(panel()).toBeNull());
    expect(document.activeElement).toBe(trigger());
  });

  test("an outside click dismisses", async () => {
    mount(<Basic />);
    await userEvent.click(trigger());
    expect(panel()).not.toBeNull();

    await userEvent.click(document.body);
    await vi.waitFor(() => expect(panel()).toBeNull());
  });

  test("onOpenChange reports a boolean, not the library's event object", async () => {
    const onOpenChange = vi.fn();
    mount(<Basic onOpenChange={onOpenChange} />);

    await userEvent.click(trigger());
    // The wrapper narrows Base UI's (open, eventDetails) to our own contract.
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(onOpenChange.mock.calls[0]).toHaveLength(1);
  });
});

describe("The trigger slot is never wrapped (CONVENTIONS §3)", () => {
  test("a rendered element keeps its own tag, classes and accessible name", async () => {
    mount(
      <Popover>
        <Popover.Trigger
          render={
            <button type="button" className="my-own-class" aria-label="Open the details">
              Details
            </button>
          }
        />
        <Popover.Content>
          <Popover.Title>Details</Popover.Title>
        </Popover.Content>
      </Popover>,
    );

    const t = trigger();
    expect(t.tagName).toBe("BUTTON");
    expect(t.classList.contains("my-own-class")).toBe(true);
    expect(t.getAttribute("aria-label")).toBe("Open the details");
    // It gained the wiring without losing itself.
    expect(t.getAttribute("aria-expanded")).toBe("false");
  });
});

describe("The panel paints the designed surface", () => {
  test("geometry and elevation resolve — numeric utilities the gate cannot check", async () => {
    mount(<Basic />);
    await userEvent.click(trigger());
    const p = panel()!;
    await settled(p);
    const style = getComputedStyle(p);

    // `rounded-lg`, `min-w-80` and `p-lg` are numeric or theme-mapped; only a
    // browser proves the rule actually matched the element. 16 = Card's
    // corner (#40), deliberately not concentric with a radius-md child.
    expect(style.borderRadius).toBe("16px");
    expect(style.minWidth).toBe("320px");
    expect(style.padding).toBe("16px");

    // bg-elevated (neutral-95) with the hairline that carries the boundary —
    // the fill alone measures 1.11:1 against a white page.
    expect(style.backgroundColor).toBe("rgb(246, 243, 240)");
    expect(style.borderTopColor).toBe("rgb(218, 212, 206)");
    expect(style.boxShadow).not.toBe("none");
  });

  test("unboxed content is inset one step inside the 32px radius", async () => {
    mount(<Basic />);
    await userEvent.click(trigger());
    await settled(panel()!);

    const title = document.querySelector<HTMLElement>('[data-slot="popover-title"]')!;
    const description = document.querySelector<HTMLElement>('[data-slot="popover-description"]')!;

    // The rule the design encodes: bare text steps in by --ui-space-sm so it
    // does not crowd the corner arc; boxed children stay flush at p-lg.
    expect(getComputedStyle(title).paddingLeft).toBe("8px");
    expect(getComputedStyle(title).paddingRight).toBe("8px");
    expect(getComputedStyle(description).paddingLeft).toBe("8px");
  });

  test("title and description use the designed roles", async () => {
    mount(<Basic />);
    await userEvent.click(trigger());
    await settled(panel()!);

    const title = getComputedStyle(document.querySelector('[data-slot="popover-title"]')!);
    // title-sm is a FLUID role (ADR 0009): a band, not a value, so the only
    // honest assertion is the band. The floor is the part that broke — it
    // shrank to 11.52px, under the scale's own 12px minimum, which is what
    // ADR 0009 exists to prevent.
    const titlePx = Number.parseFloat(title.fontSize);
    expect(titlePx).toBeGreaterThanOrEqual(12);
    expect(titlePx).toBeLessThanOrEqual(16);
    expect(title.fontWeight).toBe("600");

    const description = getComputedStyle(
      document.querySelector('[data-slot="popover-description"]')!,
    );
    // body-md in secondary ink, per the actions sheet — the only place a
    // description is actually drawn.
    expect(description.fontSize).toBe("14px");
    expect(description.color).toBe("rgb(47, 44, 41)");
  });

  test("the motion utilities actually compiled — the gate cannot see these", async () => {
    // `scale-95`, `origin-(--transform-origin)` and the arbitrary
    // `transition-[opacity,transform]` are numeric or arbitrary, so
    // check:utilities skips all three by design. An unknown utility emits NO
    // css and nothing reports it — the failure mode that killed the press
    // animation once already.
    mount(<Basic />);
    await userEvent.click(trigger());
    const p = panel()!;
    await settled(p);
    const style = getComputedStyle(p);

    expect(style.transitionDuration).not.toBe("0s");
    expect(style.transitionProperty).toContain("opacity");
    // This line used to read `toContain("transform")`, and it PASSED for as
    // long as the panel's entrance was broken: the declaration was exactly
    // what it claimed, and `transform` simply is not the property Tailwind
    // v4's scale-* writes. Asserting a declared value proves the class
    // reached the DOM, nothing more — the test below asserts the animation.
    expect(style.transitionProperty).toContain("scale");
    // Base UI writes --transform-origin on the popup so the panel grows from
    // the trigger. Still "50% 50%" would mean the utility never matched.
    expect(style.transformOrigin).not.toBe("50% 50%");

    // Read the COMPILED CSS for the scale step, rather than probing a bare
    // class from this file: Tailwind only compiles what it finds when scanning
    // source, and the component uses the VARIANT form, so a bare `scale-95`
    // set here would be absent even when the component's rule exists — a probe
    // that fails for the wrong reason is worse than no probe.
    const rules: string[] = [];
    for (const sheet of Array.from(document.styleSheets)) {
      try {
        for (const rule of Array.from(sheet.cssRules)) rules.push(rule.cssText);
      } catch {
        // Cross-origin sheet — nothing of ours lives there.
      }
    }
    const scaleRule = rules.find(
      (text) => text.includes("starting-style") && text.includes("scale"),
    );
    expect(scaleRule, "no compiled rule pairs starting-style with a scale").toBeDefined();
    expect(scaleRule).toMatch(/--tw-scale-|scale\(/);
  });

  test("the title names the panel for assistive tech", async () => {
    mount(<Basic />);
    await userEvent.click(trigger());

    const p = panel()!;
    const labelledBy = p.getAttribute("aria-labelledby");
    expect(labelledBy).toBeTruthy();
    expect(document.getElementById(labelledBy!)?.dataset["slot"]).toBe("popover-title");
  });
});

describe("Popover's entrance is animated, not merely declared", () => {
  test("the enter transition ACTUALLY runs on scale", async () => {
    mount(<Basic />);
    await userEvent.click(trigger());
    // The transition registers on the frame after mount, not synchronously.
    await frame();
    const running = panel()!
      .getAnimations()
      .map((a) => (a as CSSTransition).transitionProperty);
    // v4's scale-* sets the standalone `scale` property, which
    // `transition-[opacity,transform]` did not cover — the panel popped to
    // full size while only opacity eased. Same defect as Modal's, same fix,
    // and `check:utilities` now refuses the pattern outright.
    expect(running).toContain("scale");
  });
});

describe("variant=\"list\" is Menu's surface with dense rows (#55)", () => {
  function List({ maxRows, withSearch = true }: { maxRows?: number; withSearch?: boolean }) {
    return (
      <Popover>
        <Popover.Trigger>Tags</Popover.Trigger>
        <Popover.Content variant="list" aria-label="Tags">
          {withSearch && <Popover.Search label="Filter tags" />}
          <Popover.List {...(maxRows !== undefined ? { maxRows } : {})} aria-label="Tags">
            {["Brand audit", "Brand guidelines", "Brand refresh 2027", "Embrace", "Exports", "Templates"].map((t) => (
              <Popover.Row key={t} {...(t === "Brand audit" ? { trailing: <svg data-testid="check" /> } : {})}>{t}</Popover.Row>
            ))}
          </Popover.List>
          <Popover.Footer>
            <Popover.Row icon={<svg data-testid="plus" />}>Create tag</Popover.Row>
          </Popover.Footer>
        </Popover.Content>
      </Popover>
    );
  }

  test("the panel is Menu's surface: 280 wide, radius-md, bg-surface, no padding of its own", async () => {
    mount(<List />);
    await userEvent.click(trigger());
    const p = panel()!;
    await settled(p);
    const style = getComputedStyle(p);
    expect(p.getAttribute("data-variant")).toBe("list");
    expect(style.borderRadius).toBe("8px");
    expect(p.getBoundingClientRect().width).toBe(280);
    expect(style.minWidth).not.toBe("320px");
    expect(style.paddingTop).toBe("0px");
    expect(style.paddingLeft).toBe("0px");
    expect(style.rowGap).toBe("normal");
    expect(style.overflow).toBe("hidden");
    // bg-surface, not the content panel's bg-elevated.
    expect(style.backgroundColor).not.toBe("rgb(246, 243, 240)");
    expect(style.boxShadow).not.toBe("none");
  });

  test("it is still a dialog, named by the caller", async () => {
    mount(<List />);
    await userEvent.click(trigger());
    const p = panel()!;
    expect(p.getAttribute("role")).toBe("dialog");
    expect(p.getAttribute("aria-label")).toBe("Tags");
  });

  test("the search takes initial focus, is labelled, and is a 36px row under a hairline", async () => {
    mount(<List />);
    await userEvent.click(trigger());
    const p = panel()!;
    await settled(p);
    const input = p.querySelector<HTMLInputElement>('[data-slot="popover-search"] input')!;
    expect(document.activeElement).toBe(input);
    expect(input.labels?.[0]?.textContent).toBe("Filter tags");
    const row = p.querySelector<HTMLElement>('[data-slot="popover-search"]')!;
    expect(row.getBoundingClientRect().height).toBe(36);
    expect(getComputedStyle(row).borderBottomWidth).toBe("1px");
  });

  test("without a search, focus goes to the panel as before", async () => {
    mount(<List withSearch={false} />);
    await userEvent.click(trigger());
    const p = panel()!;
    await settled(p);
    expect(p.contains(document.activeElement)).toBe(true);
  });

  test("rows are DENSE: 32px, and every label, glyph and the search glyph share a 12px lane", async () => {
    mount(<List />);
    await userEvent.click(trigger());
    const p = panel()!;
    await settled(p);
    // Measured inside the panel's 1px border, where the sheet measures.
    const left = p.getBoundingClientRect().left + p.clientLeft;
    const lane = (el: Element) => Math.round(el.getBoundingClientRect().left - left);
    const rows = Array.from(p.querySelectorAll<HTMLElement>('[data-slot="popover-list"] [data-slot="popover-row"]'));
    for (const row of rows) expect(row.getBoundingClientRect().height).toBe(32);
    // Flush: no gap between rows.
    expect(rows[1]!.getBoundingClientRect().top - rows[0]!.getBoundingClientRect().bottom).toBeCloseTo(0, 0);
    expect(lane(rows[0]!.querySelector('[data-slot="popover-row-label"]')!)).toBe(12);
    expect(lane(p.querySelector('[data-slot="popover-search"] svg')!)).toBe(12);
    expect(lane(p.querySelector('[data-testid="plus"]')!)).toBe(12);
    // The typed text and the footer's label share the second lane.
    expect(lane(p.querySelector('[data-slot="popover-search"] input')!)).toBe(
      lane(p.querySelector('[data-slot="popover-footer"] [data-slot="popover-row-label"]')!),
    );
  });

  test("maxRows caps the LIST, which scrolls; the search and footer stay put", async () => {
    mount(<List maxRows={4} />);
    await userEvent.click(trigger());
    const p = panel()!;
    await settled(p);
    const list = p.querySelector<HTMLElement>('[data-slot="popover-list"]')!;
    // 4 × 32 + 4 + 4.
    expect(list.getBoundingClientRect().height).toBe(136);
    expect(list.scrollHeight).toBeGreaterThan(list.clientHeight);
    expect(getComputedStyle(list).overflowY).toBe("auto");
    expect(getComputedStyle(p.querySelector('[data-slot="popover-footer"]')!).borderTopWidth).toBe("1px");
  });

  test("a row is a real button, and the caller's highlight paints Menu's fill", async () => {
    function Highlighted() {
      return (
        <Popover defaultIsOpen>
          <Popover.Trigger>Tags</Popover.Trigger>
          <Popover.Content variant="list" aria-label="Tags">
            <Popover.List>
              <Popover.Row isHighlighted>On</Popover.Row>
              <Popover.Row>Off</Popover.Row>
            </Popover.List>
          </Popover.Content>
        </Popover>
      );
    }
    mount(<Highlighted />);
    const [on, off] = Array.from(document.querySelectorAll<HTMLElement>('[data-slot="popover-row"]'));
    expect(on!.tagName).toBe("BUTTON");
    expect(on!.getAttribute("type")).toBe("button");
    expect(getComputedStyle(on!).backgroundColor).not.toBe(getComputedStyle(off!).backgroundColor);
  });

  test("the content variant is unchanged", async () => {
    mount(<Basic />);
    await userEvent.click(trigger());
    const p = panel()!;
    await settled(p);
    expect(p.getAttribute("data-variant")).toBe("content");
    expect(getComputedStyle(p).borderRadius).toBe("16px");
    expect(getComputedStyle(p).padding).toBe("16px");
  });
});
