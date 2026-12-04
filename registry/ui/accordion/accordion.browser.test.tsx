import { afterEach, describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { createRoot, type Root } from "react-dom/client";
import { act } from "react";
import type { ReactElement } from "react";
import { InfoCircle } from "griddy-icons";

import { Accordion } from "./accordion.tsx";

let container: HTMLDivElement | null = null;
let root: Root | null = null;

function mount(ui: ReactElement) {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => {
    root!.render(ui);
  });
  return container!;
}

function unmount() {
  act(() => root?.unmount());
  container?.remove();
  root = null;
  container = null;
}

afterEach(unmount);

const triggers = () => [...document.querySelectorAll<HTMLElement>('[data-slot="accordion-trigger"]')];
const panels = () => [...document.querySelectorAll<HTMLElement>('[data-slot="accordion-panel"]')];

function Basic(props: Partial<Parameters<typeof Accordion>[0]> = {}) {
  return (
    <Accordion {...props}>
      {["one", "two", "three"].map((value) => (
        <Accordion.Item key={value} value={value}>
          <Accordion.Trigger icon={<InfoCircle />}>{`Question ${value}`}</Accordion.Trigger>
          <Accordion.Panel>{`Answer ${value}`}</Accordion.Panel>
        </Accordion.Item>
      ))}
    </Accordion>
  );
}

/** Wait out the height transition before reading a computed value. */
async function settled(element: Element) {
  await Promise.all(element.getAnimations().map((a) => a.finished.catch(() => undefined)));
}

describe("Accordion structure matches the sheet's anatomy", () => {
  test("every part the sheet names exists in the DOM", () => {
    const c = mount(<Basic defaultValue={["one"]} />);
    for (const slot of [
      "accordion",
      "accordion-item",
      "accordion-header",
      "accordion-trigger",
      "accordion-label",
      "accordion-indicator",
      "accordion-panel",
      "accordion-panel-inner",
    ]) {
      expect(c.querySelector(`[data-slot="${slot}"]`), slot).not.toBeNull();
    }
  });

  test("the trigger is a real button INSIDE a heading, not a styled div", () => {
    const c = mount(<Basic />);
    const header = c.querySelector('[data-slot="accordion-header"]')!;
    const trigger = c.querySelector('[data-slot="accordion-trigger"]')!;

    // An accordion whose headers are not headings is a stack of buttons: a
    // screen-reader user loses the ability to navigate the list by heading.
    expect(header.tagName).toBe("H3");
    expect(trigger.tagName).toBe("BUTTON");
    expect(header.contains(trigger)).toBe(true);
  });

  test("headingLevel changes the element, and is not guessed", () => {
    mount(<Basic headingLevel={2} />);
    expect(document.querySelector('[data-slot="accordion-header"]')!.tagName).toBe("H2");
    unmount();

    mount(<Basic headingLevel={5} />);
    expect(document.querySelector('[data-slot="accordion-header"]')!.tagName).toBe("H5");
  });
});

describe("Accordion ARIA and keyboard", () => {
  test("the trigger owns the panel and reports its own state", async () => {
    const c = mount(<Basic />);
    const [first] = triggers();

    expect(first!.getAttribute("aria-expanded")).toBe("false");
    await userEvent.click(first!);
    expect(first!.getAttribute("aria-expanded")).toBe("true");

    const controlled = first!.getAttribute("aria-controls");
    expect(controlled).toBeTruthy();
    const panel = c.querySelector(`#${CSS.escape(controlled!)}`);
    expect(panel).not.toBeNull();
    // The panel points back at the trigger, which is what makes the pair
    // navigable in both directions.
    expect(panel!.getAttribute("aria-labelledby")).toBe(first!.id);
  });

  /**
   * Tab, not arrows — and that is worth an assertion rather than an omission.
   *
   * The first version of this file asserted arrow-key navigation between
   * headers and used it as the reason to build on the behaviour layer at all.
   * It failed: `loopFocus` is accepted as a prop but the accordion has no key
   * handler, confirmed in the source and then here. Arrow keys are OPTIONAL
   * in the APG accordion pattern, so Tab-only conforms — but the claim had to
   * go, and this pins what actually happens so the next person does not
   * rediscover it as a bug.
   */
  test("Tab walks the triggers; arrows deliberately do nothing", async () => {
    mount(<Basic />);
    const [a, b] = triggers();

    a!.focus();
    await userEvent.keyboard("{ArrowDown}");
    expect(document.activeElement).toBe(a);

    await userEvent.keyboard("{Tab}");
    expect(document.activeElement).toBe(b);
  });

  test("Enter and Space both toggle, because it is a real button", async () => {
    mount(<Basic />);
    const [first] = triggers();
    first!.focus();

    await userEvent.keyboard("{Enter}");
    expect(first!.getAttribute("aria-expanded")).toBe("true");
    await userEvent.keyboard(" ");
    expect(first!.getAttribute("aria-expanded")).toBe("false");
  });

  /**
   * ARIA-disabled, not the native attribute — and the difference is not
   * cosmetic. The behaviour layer keeps the trigger FOCUSABLE so assistive
   * tech can still reach it and hear that it is unavailable, which means
   * `disabled:` and `enabled:` variants match nothing. Both were used here
   * first and were dead classes.
   */
  test("isDisabled marks the trigger unavailable without hiding it", async () => {
    const c = mount(<Basic isDisabled />);
    const [first] = triggers();

    expect(first!.getAttribute("aria-disabled")).toBe("true");
    expect(first!.hasAttribute("disabled")).toBe(false);
    // Still reachable: a control that vanishes from the tab order cannot
    // explain itself.
    expect(first!.tabIndex).toBe(0);
    expect(getComputedStyle(first!).cursor).toBe("not-allowed");

    // Playwright refuses to click an aria-disabled element, and it is right
    // to — dispatch natively, because what is being proved is that the
    // handler refuses.
    act(() => {
      first!.click();
    });
    expect(first!.getAttribute("aria-expanded")).toBe("false");
    expect(c.querySelector('[data-slot="accordion-panel"]')).toBeNull();
  });
});

describe("Accordion open behaviour", () => {
  test("single by default — opening one closes the other", async () => {
    mount(<Basic />);
    const [a, b] = triggers();

    await userEvent.click(a!);
    expect(a!.getAttribute("aria-expanded")).toBe("true");
    await userEvent.click(b!);
    // The sheet draws exactly one panel open, and the behaviour layer
    // defaults this way too — asserted rather than assumed.
    expect(a!.getAttribute("aria-expanded")).toBe("false");
    expect(b!.getAttribute("aria-expanded")).toBe("true");
  });

  test("isMultiple keeps both open", async () => {
    mount(<Basic isMultiple />);
    const [a, b] = triggers();

    await userEvent.click(a!);
    await userEvent.click(b!);
    expect(a!.getAttribute("aria-expanded")).toBe("true");
    expect(b!.getAttribute("aria-expanded")).toBe("true");
  });

  test("onValueChange reports the open SET and nothing from the behaviour layer", async () => {
    const onValueChange = vi.fn();
    mount(<Basic onValueChange={onValueChange} />);

    await userEvent.click(triggers()[1]!);
    expect(onValueChange).toHaveBeenCalledTimes(1);
    // Exactly one argument, and it is a plain array. Forwarding the callback
    // whole would hand consumers a Base UI event object as public API.
    expect(onValueChange.mock.calls[0]).toHaveLength(1);
    expect(onValueChange.mock.calls[0]![0]).toEqual(["two"]);
  });

  test("controlled value wins over interaction", async () => {
    mount(<Basic value={["one"]} />);
    const [a, b] = triggers();
    expect(a!.getAttribute("aria-expanded")).toBe("true");

    await userEvent.click(b!);
    // No onValueChange handler, so nothing moves — the prop is the state.
    expect(b!.getAttribute("aria-expanded")).toBe("false");
    expect(a!.getAttribute("aria-expanded")).toBe("true");
  });
});

describe("Accordion paints the designed surface", () => {
  test("the panel animates its HEIGHT from the measurement, not a constant", async () => {
    mount(<Basic />);
    const [first] = triggers();
    await userEvent.click(first!);

    const panel = panels()[0]!;
    await settled(panel);
    const inner = panel.querySelector<HTMLElement>('[data-slot="accordion-panel-inner"]')!;

    // A constant cap would fit the test viewport and pass a "is it visible"
    // assertion. What distinguishes a MEASURED height is that it equals the
    // content — change the content and the number has to follow.
    expect(parseFloat(getComputedStyle(panel).height)).toBeCloseTo(inner.offsetHeight, 0);
    expect(inner.offsetHeight).toBeGreaterThan(0);
    // It clips, which is what makes a height transition possible at all.
    expect(getComputedStyle(panel).overflow).toBe("hidden");
  });

  test("the height transition RUNS — the declaration alone proves nothing", async () => {
    const c = mount(<Basic />);
    // A closed panel is not mounted at all, so there is nothing to listen on
    // until the click: the listener goes on the container, and the panel's
    // event bubbles up to it.
    expect(panels()).toHaveLength(0);

    // transitionProperty reads identically whether or not anything animates.
    // This used to read getAnimations() on the line after the awaited click,
    // and on a loaded CI runner it found none on a panel that had animated
    // (ui#109). transitionrun fires when the browser creates the transition,
    // so it cannot be missed, as the closing test below already listens.
    const ran: string[] = [];
    c.addEventListener("transitionrun", (e) => {
      if ((e.target as Element).matches('[data-slot="accordion-panel"]')) ran.push(e.propertyName);
    });
    await userEvent.click(triggers()[0]!);
    await vi.waitFor(() => expect(ran).toContain("height"));
  });

  test("the chevron rotates, and `rotate` is what is transitioned", async () => {
    mount(<Basic />);
    const indicator = document.querySelector('[data-slot="accordion-indicator"]') as HTMLElement;
    const before = getComputedStyle(indicator).rotate;

    await userEvent.click(triggers()[0]!);
    await settled(indicator);
    expect(getComputedStyle(indicator).rotate).not.toBe(before);
    // v4 writes the standalone property, so a transition naming `transform`
    // would cover nothing and the chevron would snap.
    expect(getComputedStyle(indicator).transitionProperty).toContain("rotate");
  });

  /**
   * Hover, asserted rather than assumed.
   *
   * This state was written twice and was DEAD both times: `enabled:hover:` and
   * `disabled:` match nothing here, because the behaviour layer marks a
   * disabled trigger with aria-disabled and keeps it enabled natively. Nothing
   * in this file would have noticed — the classes compiled, the tokens
   * resolved, and no test ever hovered anything.
   */
  test("hover paints on an available PLAIN row and NOT on a disabled one", async () => {
    const c = mount(
      <Accordion>
        <Accordion.Item value="a">
          <Accordion.Trigger>Available</Accordion.Trigger>
          <Accordion.Panel>A</Accordion.Panel>
        </Accordion.Item>
        <Accordion.Item value="b" isDisabled>
          <Accordion.Trigger>Unavailable</Accordion.Trigger>
          <Accordion.Panel>B</Accordion.Panel>
        </Accordion.Item>
      </Accordion>,
    );
    const [available, unavailable] = triggers();
    const resting = getComputedStyle(available!).backgroundColor;

    await userEvent.hover(available!);
    await settled(available!);
    expect(getComputedStyle(available!).backgroundColor).not.toBe(resting);

    // A disabled row is still hoverable — deliberately, so a tooltip can
    // explain why — but it must not look available.
    await userEvent.hover(unavailable!);
    await settled(unavailable!);
    expect(getComputedStyle(unavailable!).backgroundColor).toBe(resting);
    expect(c.querySelectorAll('[data-slot="accordion-trigger"]')).toHaveLength(2);
  });

  /**
   * The card's hover, which is a DIFFERENT element from the plain one's.
   *
   * The review's finding, in one sentence: a fill on the trigger is inset 8px
   * horizontally by the header's `px-sm` and 8px vertically by the item's own
   * padding, so hovering a card painted a smaller rounded rectangle floating
   * inside it. Asserting the item CHANGES is not enough — the defect changed a
   * background too, just the wrong element's. Both halves are checked.
   */
  test("the card variant lights the whole TILE, and not the trigger", async () => {
    mount(
      <Accordion variant="card">
        <Accordion.Item value="a">
          <Accordion.Trigger>Available</Accordion.Trigger>
          <Accordion.Panel>A</Accordion.Panel>
        </Accordion.Item>
      </Accordion>,
    );
    const item = document.querySelector<HTMLElement>('[data-slot="accordion-item"]')!;
    const trigger = triggers()[0]!;
    const itemResting = getComputedStyle(item).backgroundColor;
    const triggerResting = getComputedStyle(trigger).backgroundColor;

    await userEvent.hover(trigger);
    await settled(item);

    expect(getComputedStyle(item).backgroundColor).not.toBe(itemResting);
    // The half that was wrong before: the trigger must stay transparent, or
    // there are two fills and the smaller one is visible on top of the larger.
    expect(getComputedStyle(trigger).backgroundColor).toBe(triggerResting);
  });

  test("a disabled card does not light, and the guard is the ITEM's own attribute", async () => {
    mount(
      <Accordion variant="card">
        <Accordion.Item value="a" isDisabled>
          <Accordion.Trigger>Unavailable</Accordion.Trigger>
          <Accordion.Panel>A</Accordion.Panel>
        </Accordion.Item>
      </Accordion>,
    );
    const item = document.querySelector<HTMLElement>('[data-slot="accordion-item"]')!;
    // `not-data-disabled:` only guards anything if the attribute is there —
    // the behaviour layer sets it on the item alongside the trigger's
    // aria-disabled, and a variant keyed to an attribute nobody writes is the
    // `enabled:`/`disabled:` failure again with a different spelling.
    expect(item.hasAttribute("data-disabled")).toBe(true);

    const resting = getComputedStyle(item).backgroundColor;
    await userEvent.hover(triggers()[0]!);
    await settled(item);
    expect(getComputedStyle(item).backgroundColor).toBe(resting);
  });

  /**
   * Why the fill hangs off `:has([data-slot=accordion-trigger]:hover)` and not
   * the item's own `:hover`. An open card can hold a form; tinting the tile
   * because the pointer is inside a text field says "clicking here toggles the
   * panel", which is not true of that pixel.
   */
  test("hovering an OPEN panel's content does not light the tile", async () => {
    mount(
      <Accordion variant="card" defaultValue={["a"]}>
        <Accordion.Item value="a">
          <Accordion.Trigger>Available</Accordion.Trigger>
          <Accordion.Panel>
            <button type="button">Something inside the panel</button>
          </Accordion.Panel>
        </Accordion.Item>
      </Accordion>,
    );
    const item = document.querySelector<HTMLElement>('[data-slot="accordion-item"]')!;
    await settled(item);
    const resting = getComputedStyle(item).backgroundColor;

    await userEvent.hover(document.querySelector('[data-slot="accordion-panel-inner"] button')!);
    await settled(item);
    expect(getComputedStyle(item).backgroundColor).toBe(resting);

    // …and the trigger still does light it, so the assertion above is about
    // WHERE the pointer is and not about the rule being dead.
    await userEvent.hover(triggers()[0]!);
    await settled(item);
    expect(getComputedStyle(item).backgroundColor).not.toBe(resting);
  });

  test("closing animates too — the exit is not a disappearance", async () => {
    mount(<Basic defaultValue={["one"]} />);
    const panel = panels()[0]!;
    await settled(panel);

    // data-[ending-style]:h-0 only does anything if the panel is still mounted
    // while it collapses: an unanimated exit unmounts it and no transition
    // ever runs. Listen rather than sample afterwards — under CI load the
    // click's round trip can outlast the whole collapse, and the panel is
    // gone before getAnimations() could see it.
    const ran: string[] = [];
    panel.addEventListener("transitionrun", (e) => ran.push(e.propertyName));
    await userEvent.click(triggers()[0]!);
    await vi.waitFor(() => expect(ran).toContain("height"));
  });

  test("Panel className lands on the INNER container, not the animating box", () => {
    const c = mount(
      <Accordion defaultValue={["one"]}>
        <Accordion.Item value="one">
          <Accordion.Trigger>Q</Accordion.Trigger>
          <Accordion.Panel className="gap-xs">A</Accordion.Panel>
        </Accordion.Item>
      </Accordion>,
    );
    // The documented split: restyling the content must not be able to reach
    // the height transition and break it.
    expect(c.querySelector('[data-slot="accordion-panel"]')!.className).not.toContain("gap-xs");
    expect(c.querySelector('[data-slot="accordion-panel-inner"]')!.className).toContain("gap-xs");
  });

  test("the icon slot is sized by the COMPONENT at the sheet's 16px", () => {
    const c = mount(<Basic />);
    const svg = c.querySelector('[data-slot="accordion-trigger"] svg') as SVGElement;
    // griddy renders width/height="24" as attributes; an unsized slot ships
    // that. One CSS class beats a presentation attribute.
    expect(getComputedStyle(svg).width).toBe("16px");
    expect(getComputedStyle(svg).height).toBe("16px");
  });

  test("the card variant fills the ITEM and the plain one does not", () => {
    mount(<Basic variant="plain" />);
    const plain = getComputedStyle(document.querySelector('[data-slot="accordion-item"]')!);
    const plainFill = plain.backgroundColor;
    const plainRadius = plain.borderRadius;
    unmount();

    mount(<Basic variant="card" />);
    const card = getComputedStyle(document.querySelector('[data-slot="accordion-item"]')!);
    // Assert they DIFFER, not merely that each is internally consistent —
    // two variants that render identically is the Badge failure.
    expect(card.backgroundColor).not.toBe(plainFill);
    expect(card.borderRadius).not.toBe(plainRadius);
    expect(card.backgroundColor).toBe("rgb(246, 243, 240)");
    expect(card.borderRadius).toBe("8px");
  });

  /**
   * The card is inset 20px on all four sides — the review's second finding.
   *
   * It had been 20 horizontally and 16 vertically, because the item's padding
   * was `py-xs` against a horizontal lane that two other elements author
   * (`px-sm` on the header and the panel, plus `p-md` on the trigger and the
   * panel inner). Nothing in the source shows that: the three paddings live in
   * three components and only add up after layout. Measured from the CARD's
   * border box, which is the edge a reader sees.
   */
  test("the card insets its content 20px on every side", async () => {
    mount(
      <Accordion variant="card" defaultValue={["one"]}>
        <Accordion.Item value="one">
          <Accordion.Trigger icon={<InfoCircle />}>Question</Accordion.Trigger>
          <Accordion.Panel>Answer</Accordion.Panel>
        </Accordion.Item>
      </Accordion>,
    );
    const item = document.querySelector<HTMLElement>('[data-slot="accordion-item"]')!;
    await settled(item);
    const trigger = document.querySelector<HTMLElement>('[data-slot="accordion-trigger"]')!;
    const inner = document.querySelector<HTMLElement>('[data-slot="accordion-panel-inner"]')!;

    const card = item.getBoundingClientRect();
    const t = trigger.getBoundingClientRect();
    const i = inner.getBoundingClientRect();
    const pad = (el: HTMLElement, side: "Top" | "Right" | "Bottom" | "Left") =>
      Number.parseFloat(getComputedStyle(el)[`padding${side}` as "paddingTop"]);

    // Content edge = the child's border box plus the child's OWN padding, so
    // this is where ink starts rather than where a box does.
    expect(t.top - card.top + pad(trigger, "Top")).toBeCloseTo(20, 1);
    expect(t.left - card.left + pad(trigger, "Left")).toBeCloseTo(20, 1);
    expect(card.right - t.right + pad(trigger, "Right")).toBeCloseTo(20, 1);
    expect(i.left - card.left + pad(inner, "Left")).toBeCloseTo(20, 1);
    expect(card.right - i.right + pad(inner, "Right")).toBeCloseTo(20, 1);
    expect(card.bottom - i.bottom + pad(inner, "Bottom")).toBeCloseTo(20, 1);
  });

  test("the trigger's label is the sheet's 13px at body-sm's own weight, clamped to one line", () => {
    const c = mount(<Basic />);
    const trigger = c.querySelector('[data-slot="accordion-trigger"]') as HTMLElement;
    const label = c.querySelector('[data-slot="accordion-label"]') as HTMLElement;
    const style = getComputedStyle(trigger);

    expect(style.fontSize).toBe("13px");
    // The ROLE's weight (TYPE_ROLES body-sm: 500). The sheet drew it bold;
    // the table is the source of truth since ADR 0020 §3.
    expect(style.fontWeight).toBe("500");
    expect(getComputedStyle(label).webkitLineClamp).toBe("1");
  });
});

describe("Accordion focus indicator is painted, not just declared", () => {
  test("keyboard focus draws a real outline", async () => {
    mount(<Basic />);
    const [first] = triggers();

    await userEvent.keyboard("{Tab}");
    // Walk to the trigger rather than assuming it is Nth.
    while (document.activeElement !== first && document.activeElement !== document.body) {
      await userEvent.keyboard("{Tab}");
    }
    expect(document.activeElement).toBe(first);

    const style = getComputedStyle(first!);
    // `outline-none` on an element that owns its ring poisons the style and
    // the ring draws in `none`. That has shipped here before.
    expect(style.outlineStyle).toBe("solid");
    expect(parseFloat(style.outlineWidth)).toBeGreaterThan(0);
  });
});
