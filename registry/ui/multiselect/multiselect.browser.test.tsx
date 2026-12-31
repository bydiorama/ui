import { afterEach, describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { createRoot, type Root } from "react-dom/client";
import { act } from "react";
import type { ReactElement } from "react";

import { Input } from "@/ui/input/input.tsx";
import { Multiselect, type MultiselectItem } from "./multiselect.tsx";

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

const trigger = () => document.querySelector<HTMLElement>('[data-slot="multiselect-trigger"]')!;
const panel = () => document.querySelector<HTMLElement>('[data-slot="multiselect-panel"]');
const options = () => Array.from(document.querySelectorAll<HTMLElement>('[data-slot="multiselect-option"]'));
const chips = () => Array.from(document.querySelectorAll<HTMLElement>('[data-slot="badge"]'));

afterEach(() => {
  act(() => root?.unmount());
  container?.remove();
  root = null;
  container = null;
  document.documentElement.removeAttribute("data-ui-motion");
});

const value = () => document.querySelector<HTMLElement>('[data-slot="multiselect-value"]')!;
const count = () => value().querySelector<HTMLElement>('[data-slot="count"]');
const option = (label: string) => options().find((o) => o.textContent?.includes(label))!;
const box = (row: HTMLElement) => row.querySelector<HTMLElement>('[data-slot="multiselect-option-box"]')!;

const frames = (n = 2) =>
  new Promise<void>((resolve) => {
    const step = (left: number) => (left ? requestAnimationFrame(() => step(left - 1)) : resolve());
    step(n);
  });

/** Every transition that STARTS on `el` or under it, captured as it runs. */
function recordTransitions(el: Element) {
  const seen: { target: Element; property: string }[] = [];
  const onRun = (e: Event) => seen.push({ target: e.target as Element, property: (e as TransitionEvent).propertyName });
  el.addEventListener("transitionrun", onRun);
  return { seen, stop: () => el.removeEventListener("transitionrun", onRun) };
}

async function openList() {
  await userEvent.click(trigger());
  await vi.waitFor(() => expect(panel()).not.toBeNull());
  await frames(2);
}

const ITEMS: MultiselectItem[] = [
  { value: "concept", label: "Brand Concept", isDisabled: true },
  { value: "development", label: "Brand Development" },
  { value: "guidelines", label: "Brand Guidelines" },
  { value: "strategy", label: "Brand Strategy" },
  { value: "stationery", label: "Stationery" },
];

function Basic(props: Partial<React.ComponentProps<typeof Multiselect>> = {}) {
  return <Multiselect label="Services" items={ITEMS} {...props} />;
}

describe("The behaviour layer carries the combobox contract", () => {
  test("the trigger is named by the label, not a placeholder", () => {
    mount(<Basic />);
    const t = trigger();
    const labelledBy = t.getAttribute("aria-labelledby")!;
    expect(document.getElementById(labelledBy)?.textContent).toBe("Services");
  });

  test("opening exposes a multi-selectable listbox", async () => {
    mount(<Basic />);
    expect(panel()).toBeNull();
    const field = trigger().parentElement!;
    const closedHeight = field.getBoundingClientRect().height;

    await userEvent.click(trigger());
    await vi.waitFor(() => expect(panel()).not.toBeNull());

    expect(field.getBoundingClientRect().height).toBe(closedHeight);
    const list = document.querySelector('[data-slot="multiselect-list"]')!;
    // aria-multiselectable is the difference between this and a Select, and
    // it is precisely the sort of attribute a hand-rolled version forgets.
    expect(list.getAttribute("aria-multiselectable")).toBe("true");
    expect(options()).toHaveLength(ITEMS.length);
  });

  test("selecting keeps the list open and adds a chip", async () => {
    const onValueChange = vi.fn();
    mount(<Basic onValueChange={onValueChange} />);
    await userEvent.click(trigger());
    await vi.waitFor(() => expect(panel()).not.toBeNull());

    await userEvent.click(options()[2]!);
    expect(onValueChange).toHaveBeenCalledWith(["guidelines"]);
    // A multiselect that closes on each pick makes choosing three things a
    // three-round-trip job.
    expect(panel()).not.toBeNull();

    await vi.waitFor(() => expect(chips().map((c) => c.textContent)).toContain("Brand Guidelines"));
  });

  test("the search filters the list", async () => {
    mount(<Basic />);
    await userEvent.click(trigger());
    await vi.waitFor(() => expect(panel()).not.toBeNull());

    const search = document.querySelector<HTMLInputElement>('[data-slot="multiselect-search"]')!;
    await userEvent.fill(search, "strat");
    await vi.waitFor(() => expect(options()).toHaveLength(1));
    expect(options()[0]!.textContent).toContain("Brand Strategy");
  });

  test("a disabled option cannot be chosen", async () => {
    const onValueChange = vi.fn();
    mount(<Basic onValueChange={onValueChange} />);
    await userEvent.click(trigger());
    await vi.waitFor(() => expect(panel()).not.toBeNull());

    const disabled = options()[0]!;
    expect(disabled.getAttribute("data-disabled")).not.toBeNull();
    await userEvent.click(disabled, { force: true });
    expect(onValueChange).not.toHaveBeenCalled();
  });

  test("Escape closes and returns focus to the trigger", async () => {
    mount(<Basic />);
    const t = trigger();
    await userEvent.click(t);
    await vi.waitFor(() => expect(panel()).not.toBeNull());

    await userEvent.keyboard("{Escape}");
    await vi.waitFor(() => expect(panel()).toBeNull());
    expect(document.activeElement).toBe(t);
  });

  test("a chip's remove button is named and deselects", async () => {
    const onValueChange = vi.fn();
    mount(<Basic defaultValue={["guidelines"]} onValueChange={onValueChange} />);

    await vi.waitFor(() => expect(chips()).toHaveLength(1));
    const remove = chips()[0]!.querySelector<HTMLElement>("[aria-label]")!;
    // "Remove Brand Guidelines", not "Close" — the name is read out of context.
    expect(remove.getAttribute("aria-label")).toBe("Remove Brand Guidelines");

    await userEvent.click(remove);
    expect(onValueChange).toHaveBeenCalledWith([]);
  });
});

describe("The multiselect paints the designed surface", () => {
  test("the trigger matches Input's control geometry", () => {
    // Asserted as a RELATIONSHIP, not as numbers: the claim is that the
    // trigger reuses Input's control surface rather than re-deriving it, so
    // the two must agree even if the shared value changes. Absolute numbers
    // here would pass while the two silently drifted apart.
    mount(
      <>
        <Basic />
        <Input label="Reference" />
      </>,
    );
    const t = getComputedStyle(trigger());
    const control = getComputedStyle(document.querySelector('[data-slot="control"]')!);

    expect(t.height).toBe(control.height);
    expect(t.borderRadius).toBe(control.borderRadius);
    expect(t.borderTopWidth).toBe(control.borderTopWidth);
    expect(t.borderTopColor).toBe(control.borderTopColor);
    expect(t.height).toBe("48px");
  });

  /**
   * #16, which Multiselect had exactly as Select did: a hard-coded
   * `text-body-md` followed the size map and won the merge, so md and sm
   * rendered 14px whatever the map said. Asserted as a relationship against
   * Input's value, at every size.
   */
  test("the trigger's value type matches Input's value at every size", () => {
    for (const size of ["lg", "md", "sm"] as const) {
      const c = mount(
        <>
          <Basic size={size} />
          <Input label="Reference" size={size} defaultValue="Diorama" />
        </>,
      );
      const value = getComputedStyle(c.querySelector<HTMLElement>('[data-slot="multiselect-value"]')!);
      const input = getComputedStyle(c.querySelector<HTMLElement>('[data-slot="input"]')!);
      expect(value.fontSize, `${size} font-size`).toBe(input.fontSize);
      expect(value.lineHeight, `${size} line-height`).toBe(input.lineHeight);
      expect(getComputedStyle(trigger()).height, `${size} height`).toBe(
        getComputedStyle(c.querySelector('[data-slot="control"]')!).height,
      );
      act(() => root?.unmount());
      container?.remove();
      root = null;
      container = null;
    }
  });

  test("the selected option's box uses the accent role, not a palette step", async () => {
    mount(<Basic defaultValue={["guidelines"]} />);
    await userEvent.click(trigger());
    await vi.waitFor(() => expect(panel()).not.toBeNull());

    const selected = options().find((o) => o.getAttribute("data-selected") !== null)!;
    const box = selected.querySelector<HTMLElement>('[data-slot="multiselect-option-box"]')!;
    // The sheet drew --ui-blue-80 with a --ui-neutral-100 tick, which measures
    // 1.51:1. The roles resolve to the same fill with an 11.35:1 tick.
    expect(getComputedStyle(box).backgroundColor).toBe("rgb(158, 219, 243)");
    expect(getComputedStyle(box).color).toBe("rgb(29, 27, 25)");
  });

  test("the empty state appears when nothing matches", async () => {
    mount(<Basic />);
    await userEvent.click(trigger());
    await vi.waitFor(() => expect(panel()).not.toBeNull());

    const search = document.querySelector<HTMLInputElement>('[data-slot="multiselect-search"]')!;
    await userEvent.fill(search, "zzzz");
    await vi.waitFor(() =>
      expect(document.querySelector('[data-slot="multiselect-empty"]')?.textContent).toBe("No matches"),
    );
  });
});

describe("Rows, the box and the count ease (ADR 0028)", () => {
  test("toggling an option eases the box's fill AND edge, as Checkbox's does", async () => {
    mount(<Basic />);
    await openList();
    const row = option("Brand Strategy");
    const recorder = recordTransitions(box(row));
    await userEvent.click(row);
    await vi.waitFor(() => expect(row.getAttribute("data-selected")).not.toBeNull());
    await frames(2);
    recorder.stop();
    const onBox = recorder.seen.filter((t) => t.target === box(row)).map((t) => t.property);
    expect(onBox).toContain("background-color");
    // border-color is a shorthand; the transition runs per side.
    expect(onBox.some((p) => /^border-(top|right|bottom|left)-color$/.test(p)), onBox.join()).toBe(true);
  });

  test("the option row eases its fill at micro", async () => {
    mount(<Basic />);
    await openList();
    const row = option("Brand Guidelines");
    expect(getComputedStyle(row).transitionProperty).toBe("background-color");
    const raw = getComputedStyle(document.documentElement).getPropertyValue("--ui-duration-fast").trim();
    const fast = raw.endsWith("ms") ? Number.parseFloat(raw) / 1000 : Number.parseFloat(raw);
    expect(Number.parseFloat(getComputedStyle(row).transitionDuration)).toBeCloseTo(fast, 5);
  });

  test("three selected read as plain text, and the number is a Count", async () => {
    mount(<Basic />);
    await openList();
    for (const label of ["Brand Development", "Brand Guidelines", "Brand Strategy"]) {
      await userEvent.click(option(label));
    }
    await vi.waitFor(() => expect(value().textContent).toBe("3 selected"));
    expect(count()).not.toBeNull();
    expect(count()!.textContent).toBe("3");
  });

  test("selecting a fourth rolls the changed digit", async () => {
    mount(<Basic defaultValue={["development", "guidelines", "strategy"]} />);
    await openList();
    expect(value().textContent).toBe("3 selected");
    const before = count();
    await userEvent.click(option("Stationery"));
    await vi.waitFor(() => expect(value().textContent).toBe("4 selected"));
    // The same Count, so it knows the previous value; its arriving digit and
    // the old digit's ghost are both moving — the number did not snap.
    expect(count()).toBe(before);
    const moving = count()!.getAnimations({ subtree: true });
    expect(moving.length, "nothing moving under the count").toBeGreaterThan(0);
    expect(count()!.querySelector('[data-slot="count-ghost"]')?.getAttribute("data-char")).toBe("3");
  });

  test("at Off the digit still changes, at 1ms", async () => {
    document.documentElement.setAttribute("data-ui-motion", "off");
    mount(<Basic defaultValue={["development", "guidelines", "strategy"]} />);
    await openList();
    await userEvent.click(option("Stationery"));
    await vi.waitFor(() => expect(value().textContent).toBe("4 selected"));
    const char = count()!.querySelector<HTMLElement>('[data-slot="count-char"]')!;
    expect(getComputedStyle(char).transitionDuration).toBe("0.001s");
  });

  test("the first render with a selection is still", async () => {
    mount(<Basic defaultValue={["development", "guidelines"]} />);
    await frames(2);
    expect(value().textContent).toBe("2 selected");
    expect(count()!.getAnimations({ subtree: true })).toHaveLength(0);
    expect(count()!.querySelectorAll('[data-slot="count-ghost"]')).toHaveLength(0);
  });

  test("a narrow field still truncates the value inside the trigger", async () => {
    mount(
      <div style={{ width: "1px" }}>
        <Basic defaultValue={["development", "guidelines", "strategy"]} />
      </div>,
    );
    await frames(2);
    const t = trigger();
    // The root's own min width is the floor; the trigger never overflows it,
    // and the value stops before the chevron.
    expect(t.scrollWidth).toBeLessThanOrEqual(t.clientWidth);
    expect(getComputedStyle(value()).textOverflow).toBe("ellipsis");
    const chevron = t.querySelector("svg")!.getBoundingClientRect();
    expect(value().getBoundingClientRect().right).toBeLessThanOrEqual(chevron.left);
  });
});

describe("Multiselect's panel stays inside the brand scope", () => {
  test("the panel portals into the component's OWN root, so it inherits", async () => {
    const c = mount(
      <div style={{ "--ui-bg-surface": "rgb(255, 224, 102)" } as React.CSSProperties} id="scope">
        <Multiselect label="Assets" items={ITEMS} />
      </div>,
    );
    await userEvent.click(trigger());
    const p = panel()!;
    // Theme tokens are INHERITED custom properties. Modal, Popover and Sheet
    // portal to document.body and need a `container` prop to get back inside
    // a brand scope; this one portals to its own root, which is already there
    // — so it re-skins with no caller action. Asserted rather than assumed,
    // because "it portals somewhere sensible" is exactly the kind of claim
    // that stops being true without anyone noticing.
    expect(p.closest("#scope")).not.toBeNull();
    expect(getComputedStyle(p).backgroundColor).toBe("rgb(255, 224, 102)");
    void c;
  });
});

describe("A disabled option looks disabled", () => {
  test("its box is sunken, and the pointer does not light the row", async () => {
    mount(<Basic defaultValue={["guidelines"]} />);
    await openList();
    const off = option("Brand Concept");
    const on = option("Brand Development");
    expect(getComputedStyle(box(off)).backgroundColor).not.toBe(getComputedStyle(box(on)).backgroundColor);
    const rest = getComputedStyle(off).backgroundColor;
    await userEvent.hover(off);
    await frames(2);
    await Promise.all(off.getAnimations().map((a) => a.finished));
    expect(getComputedStyle(off).backgroundColor).toBe(rest);
    await userEvent.hover(on);
    await vi.waitFor(() => expect(getComputedStyle(on).backgroundColor).not.toBe(rest));
    // A chosen option has a fill of its own, and lights like any other.
    await Promise.all(on.getAnimations().map((a) => a.finished));
    const lit = getComputedStyle(on).backgroundColor;
    await userEvent.hover(option("Brand Guidelines"));
    await vi.waitFor(() => expect(getComputedStyle(option("Brand Guidelines")).backgroundColor).toBe(lit));
  });
});
