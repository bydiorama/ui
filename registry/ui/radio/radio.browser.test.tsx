import { afterEach, describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { createRoot, type Root } from "react-dom/client";
import { act, useRef } from "react";
import type { ReactElement } from "react";

import { Radio, RadioGroup } from "./radio.tsx";
import { Checkbox } from "../checkbox/checkbox.tsx";

let container: HTMLDivElement | null = null;
let root: Root | null = null;

function render(ui: ReactElement) {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => {
    root!.render(ui);
  });
  return container;
}

function mount(ui: ReactElement) {
  const el = render(ui);
  const fieldset = el.querySelector<HTMLFieldSetElement>('[data-slot="radio-group"]')!;
  const options = el.querySelector<HTMLElement>('[data-slot="radio-group-options"]')!;
  const inputs = [...el.querySelectorAll<HTMLInputElement>('[data-slot="input"]')];
  const controls = [...el.querySelectorAll<HTMLElement>('[data-slot="control"]')];
  const labels = [...el.querySelectorAll<HTMLLabelElement>('[data-slot="radio"]')];
  if (!fieldset || !options || !inputs.length) throw new Error("RadioGroup did not render its parts");
  return { el, fieldset, options, inputs, controls, labels };
}

/**
 * A computed style read at t=0 returns the PRE-transition value, so a working
 * focus ring reads as broken. Wait for the animations to finish first.
 */
async function settled(element: Element) {
  await Promise.all(element.getAnimations().map((a) => a.finished.catch(() => undefined)));
}

const THREE = (
  <Radio.Group label="Reviewer" defaultValue="tschichold">
    <Radio value="brockmann">Josef Müller-Brockmann</Radio>
    <Radio value="tschichold">Jan Tschichold</Radio>
    <Radio value="crouwel">Wim Crouwel</Radio>
  </Radio.Group>
);

afterEach(() => {
  act(() => root?.unmount());
  container?.remove();
  root = null;
  container = null;
});


test("RadioGroup is the same component as Radio.Group (#97)", () => {
  expect(RadioGroup).toBe(Radio.Group);
});

describe("the platform does the work", () => {
  test("renders a fieldset, a legend and real radio inputs", () => {
    const { fieldset, el, inputs } = mount(THREE);

    expect(fieldset.tagName).toBe("FIELDSET");
    expect(el.querySelector('[data-slot="radio-group-label"]')!.tagName).toBe("LEGEND");
    for (const input of inputs) {
      expect(input.tagName).toBe("INPUT");
      expect(input.type).toBe("radio");
      // sr-only clips it; it must NOT be display:none, or it leaves the tab order.
      expect(getComputedStyle(input).display).not.toBe("none");
    }
  });

  test("every option shares one generated name — that is what makes them a group", () => {
    const { inputs } = mount(THREE);
    const names = new Set(inputs.map((i) => i.name));

    expect(names.size).toBe(1);
    expect([...names][0]).toBeTruthy();
  });

  test("two groups on one page get DIFFERENT generated names", () => {
    const el = render(
      <>
        <Radio.Group label="One">
          <Radio value="a">A</Radio>
        </Radio.Group>
        <Radio.Group label="Two">
          <Radio value="a">A</Radio>
        </Radio.Group>
      </>,
    );
    const [first, second] = [...el.querySelectorAll<HTMLInputElement>('[data-slot="input"]')];

    // Shared names would make these ONE set: arrow keys would jump between the
    // groups and choosing in one would clear the other.
    expect(first!.name).not.toBe(second!.name);
  });

  test("the set is one tab stop, entered at the selected option", async () => {
    const { inputs } = mount(THREE);

    await userEvent.keyboard("{Tab}");
    expect(document.activeElement).toBe(inputs[1]);

    // Tab LEAVES the group rather than moving to the next option.
    await userEvent.keyboard("{Tab}");
    expect(document.activeElement).not.toBe(inputs[2]);
  });

  test("arrow keys move AND select, without a key handler of our own", async () => {
    const onValueChange = vi.fn();
    const el = render(
      <Radio.Group label="Reviewer" defaultValue="tschichold" onValueChange={onValueChange}>
        <Radio value="brockmann">Josef Müller-Brockmann</Radio>
        <Radio value="tschichold">Jan Tschichold</Radio>
        <Radio value="crouwel">Wim Crouwel</Radio>
      </Radio.Group>,
    );
    const inputs = [...el.querySelectorAll<HTMLInputElement>('[data-slot="input"]')];

    await userEvent.keyboard("{Tab}");
    await userEvent.keyboard("{ArrowDown}");

    expect(document.activeElement).toBe(inputs[2]);
    expect(inputs[2]!.checked).toBe(true);
    expect(onValueChange).toHaveBeenLastCalledWith("crouwel");
  });

  test("the label is part of the control — clicking the words selects", async () => {
    const onValueChange = vi.fn();
    const el = render(
      <Radio.Group label="Reviewer" onValueChange={onValueChange}>
        <Radio value="brockmann">Josef Müller-Brockmann</Radio>
        <Radio value="crouwel">Wim Crouwel</Radio>
      </Radio.Group>,
    );
    const text = el.querySelectorAll<HTMLElement>('[data-slot="label"]')[1]!;

    await userEvent.click(text);

    expect(onValueChange).toHaveBeenLastCalledWith("crouwel");
  });

  test("a <Radio> outside a group refuses to render rather than announcing nothing", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() =>
      act(() => {
        const el = document.createElement("div");
        createRoot(el).render(<Radio value="a">Orphan</Radio>);
      }),
    ).toThrow(/Radio\.Group/);
    error.mockRestore();
  });
});

describe("selection", () => {
  test("controlled: the caller's value wins and the component does not move on its own", async () => {
    const onValueChange = vi.fn();
    const { inputs } = mount(
      <Radio.Group label="Reviewer" value="brockmann" onValueChange={onValueChange}>
        <Radio value="brockmann">Josef Müller-Brockmann</Radio>
        <Radio value="crouwel">Wim Crouwel</Radio>
      </Radio.Group>,
    );

    await userEvent.click(inputs[1]!.closest("label")!);

    expect(onValueChange).toHaveBeenLastCalledWith("crouwel");
    // The parent refused to update, so nothing moved. A component that flipped
    // anyway is the bug useControllableState exists to prevent.
    expect(inputs[0]!.checked).toBe(true);
    expect(inputs[1]!.checked).toBe(false);
  });

  test("uncontrolled: it owns its own state", async () => {
    const { inputs } = mount(THREE);

    await userEvent.click(inputs[2]!.closest("label")!);

    expect(inputs[2]!.checked).toBe(true);
    expect(inputs[1]!.checked).toBe(false);
  });
});

describe("geometry, as the sheet lays it out", () => {
  test("the circle is 18px and the dot is 8px", () => {
    const { controls, el } = mount(THREE);
    const control = controls[1]!;

    expect(control.getBoundingClientRect().width).toBeCloseTo(18, 1);
    expect(control.getBoundingClientRect().height).toBeCloseTo(18, 1);
    // --ui-radius-full is 999px in this system, not Tailwind's 9999.
    expect(getComputedStyle(control).borderRadius).toBe("999px");

    const dot = el.querySelector<HTMLElement>('[data-slot="dot"]')!;
    expect(dot.getBoundingClientRect().width).toBeCloseTo(8, 1);
    expect(dot.getBoundingClientRect().height).toBeCloseTo(8, 1);
  });

  test("the ROW clears SC 2.5.8, which the 18px circle alone does not", () => {
    const { labels } = mount(THREE);
    // 18px circle beside a 13px/130% line ≈ 17px would be a 19px target.
    // min-h-6 = 24 is what closes the 5px gap.
    expect(labels[0]!.getBoundingClientRect().height).toBeGreaterThanOrEqual(24);
  });

  test("the group's gap steps from 8 to 12 when an option carries a description", () => {
    const plain = mount(THREE);
    expect(getComputedStyle(plain.options).rowGap).toBe("8px");

    act(() => root?.unmount());
    container?.remove();

    const described = mount(
      <Radio.Group label="Delivery" defaultValue="grid">
        <Radio value="grid" description="Typeset to the twelve-column module.">
          Grid systems
        </Radio>
        <Radio value="alphabet">New Alphabet</Radio>
      </Radio.Group>,
    );
    // If the `has-*` pair failed to compile this reads 8px and nothing else
    // in the suite would notice — the whole reason it is asserted.
    expect(getComputedStyle(described.options).rowGap).toBe("12px");
  });

  test("a described row aligns to the top so the circle lands on the label's first line", () => {
    const plain = mount(THREE);
    expect(getComputedStyle(plain.labels[0]!).alignItems).toBe("center");

    act(() => root?.unmount());
    container?.remove();

    const described = mount(
      <Radio.Group label="Delivery" defaultValue="grid">
        <Radio value="grid" description="Typeset to the twelve-column module.">
          Grid systems
        </Radio>
      </Radio.Group>,
    );
    expect(getComputedStyle(described.labels[0]!).alignItems).toBe("flex-start");
  });

  test("horizontal lays the options in a row at 24px", () => {
    const { options } = mount(
      <Radio.Group label="Status" orientation="horizontal" defaultValue="active">
        <Radio value="active">Active</Radio>
        <Radio value="pending">Pending</Radio>
      </Radio.Group>,
    );

    expect(getComputedStyle(options).flexDirection).toBe("row");
    expect(getComputedStyle(options).columnGap).toBe("24px");
  });
});

describe("Radio and Checkbox are one family, so assert the RELATIONSHIP", () => {
  test("identical control size and border width — the pair sits in one column", () => {
    // Both UNSELECTED: a selected radio beside an unchecked box would compare
    // the accent fill against the resting one and fail for the wrong reason.
    const el = render(
      <>
        <Radio.Group label="Reviewer">
          <Radio value="a">Radio</Radio>
        </Radio.Group>
        <Checkbox>Checkbox</Checkbox>
      </>,
    );
    const circle = el.querySelectorAll<HTMLElement>('[data-slot="control"]')[0]!;
    const box = el.querySelectorAll<HTMLElement>('[data-slot="control"]')[1]!;

    const a = getComputedStyle(circle);
    const b = getComputedStyle(box);

    // Pinning 18px and 1px on each would pass while the two silently drifted
    // apart, which is the only failure that matters here.
    expect(a.width).toBe(b.width);
    expect(a.height).toBe(b.height);
    expect(a.borderTopWidth).toBe(b.borderTopWidth);
    expect(a.backgroundColor).toBe(b.backgroundColor);
    expect(a.borderTopColor).toBe(b.borderTopColor);
  });

  test("only the SHAPE differs", () => {
    const el = render(
      <>
        <Radio.Group label="Reviewer">
          <Radio value="a">Radio</Radio>
        </Radio.Group>
        <Checkbox>Checkbox</Checkbox>
      </>,
    );
    const circle = el.querySelectorAll<HTMLElement>('[data-slot="control"]')[0]!;
    const box = el.querySelectorAll<HTMLElement>('[data-slot="control"]')[1]!;

    expect(getComputedStyle(circle).borderRadius).not.toBe(getComputedStyle(box).borderRadius);
  });
});

describe("states are drawn, and they DIFFER", () => {
  test("selected and unselected are not the same fill", () => {
    const { controls } = mount(THREE);
    const unselected = getComputedStyle(controls[0]!);
    const selected = getComputedStyle(controls[1]!);

    expect(selected.backgroundColor).not.toBe(unselected.backgroundColor);
    expect(selected.borderTopColor).not.toBe(unselected.borderTopColor);
  });

  test("keyboard focus draws the ring on the circle, since the input is clipped", async () => {
    const { controls, inputs } = mount(THREE);
    const control = controls[1]!;

    const before = getComputedStyle(control).boxShadow;
    await userEvent.keyboard("{Tab}");
    expect(document.activeElement).toBe(inputs[1]);

    await settled(control);
    const after = getComputedStyle(control).boxShadow;
    expect(after).not.toBe(before);
    expect(after).not.toBe("none");
  });

  test("a disabled group disables every input, through the fieldset", () => {
    const { fieldset, inputs, labels } = mount(
      <Radio.Group label="Reviewer" defaultValue="a" isDisabled>
        <Radio value="a">Selected</Radio>
        <Radio value="b">Unselected</Radio>
      </Radio.Group>,
    );

    expect(fieldset.disabled).toBe(true);
    for (const input of inputs) expect(input.disabled).toBe(true);
    expect(getComputedStyle(labels[0]!).cursor).toBe("not-allowed");
    // NEVER pointer-events: none — it removes the hover that would explain why
    // the control is unavailable (craft rule 16).
    expect(getComputedStyle(labels[0]!).pointerEvents).not.toBe("none");
  });

  test("one disabled option leaves the rest operable", () => {
    const { inputs } = mount(
      <Radio.Group label="Reviewer" defaultValue="a">
        <Radio value="a">Available</Radio>
        <Radio value="b" isDisabled>
          Unavailable
        </Radio>
      </Radio.Group>,
    );

    expect(inputs[0]!.disabled).toBe(false);
    expect(inputs[1]!.disabled).toBe(true);
  });

  test("a disabled SELECTED option keeps its dot — the choice still has to be readable", () => {
    const { el } = mount(
      <Radio.Group label="Reviewer" defaultValue="a" isDisabled>
        <Radio value="a">Selected</Radio>
      </Radio.Group>,
    );

    expect(el.querySelector('[data-slot="dot"]')).not.toBeNull();
  });

  test("an invalid edge holds while the option is hovered", async () => {
    const { controls, labels } = mount(
      <Radio.Group label="Licence" errorText="Choose a licence.">
        <Radio value="ofl">Open Font Licence</Radio>
      </Radio.Group>,
    );
    const edge = () => getComputedStyle(controls[0]!).borderTopColor;
    const resting = edge();

    await userEvent.hover(labels[0]!);
    await Promise.all(controls[0]!.getAnimations().map((one) => one.finished));
    expect(labels[0]!.matches(":hover")).toBe(true);
    expect(edge()).toBe(resting);
    await userEvent.unhover(labels[0]!);
  });

  test("invalid moves the resting edge and wires the message to every input", () => {
    const { el, inputs, controls } = mount(
      <Radio.Group label="Licence" errorText="Choose a licence.">
        <Radio value="ofl">Open Font Licence</Radio>
        <Radio value="proprietary">Proprietary</Radio>
      </Radio.Group>,
    );
    const error = el.querySelector<HTMLElement>('[data-slot="radio-group-error"]')!;

    expect(error.textContent).toBe("Choose a licence.");
    for (const input of inputs) {
      expect(input.getAttribute("aria-invalid")).toBe("true");
      // On the INPUT, not the fieldset: fieldset descriptions are read
      // inconsistently and the input is what takes focus.
      expect(input.getAttribute("aria-describedby")).toBe(error.id);
    }

    act(() => root?.unmount());
    container?.remove();

    const valid = mount(
      <Radio.Group label="Licence">
        <Radio value="ofl">Open Font Licence</Radio>
      </Radio.Group>,
    );
    expect(getComputedStyle(controls[0]!).borderTopColor).not.toBe(
      getComputedStyle(valid.controls[0]!).borderTopColor,
    );
  });
});

describe("forwarding (CONVENTIONS §5)", () => {
  test("the group's ref is the fieldset; the option's is its input", () => {
    let groupNode: HTMLFieldSetElement | null = null;
    let optionNode: HTMLInputElement | null = null;

    function Probe() {
      const group = useRef<HTMLFieldSetElement>(null);
      const option = useRef<HTMLInputElement>(null);
      groupNode = group.current;
      optionNode = option.current;
      return (
        <Radio.Group label="Reviewer" ref={group}>
          <Radio value="a" ref={option}>
            A
          </Radio>
        </Radio.Group>
      );
    }

    const el = render(<Probe />);
    // Read after commit rather than during render.
    act(() => {});
    groupNode = el.querySelector<HTMLFieldSetElement>('[data-slot="radio-group"]');
    optionNode = el.querySelector<HTMLInputElement>('[data-slot="input"]');

    expect(groupNode!.tagName).toBe("FIELDSET");
    expect(optionNode!.tagName).toBe("INPUT");
    // The whole point of §5's exception: a ref to a wrapper cannot be focused.
    optionNode!.focus();
    expect(document.activeElement).toBe(optionNode);
  });

  test("className lands on the outermost node of each part", () => {
    const { fieldset, labels } = mount(
      <Radio.Group label="Reviewer" className="w-full">
        <Radio value="a" className="opacity-70">
          A
        </Radio>
      </Radio.Group>,
    );

    expect(fieldset.classList.contains("w-full")).toBe(true);
    expect(labels[0]!.classList.contains("opacity-70")).toBe(true);
  });

  test("native input props reach the input, and the group owns `name`", () => {
    const { inputs } = mount(
      <Radio.Group label="Reviewer" name="reviewer">
        <Radio value="a" required>
          A
        </Radio>
      </Radio.Group>,
    );

    expect(inputs[0]!.required).toBe(true);
    expect(inputs[0]!.name).toBe("reviewer");
  });
});

describe("Selection needs no JavaScript (#34)", () => {
  test("moving the native selection paints the circle without a React render", () => {
    const { inputs, controls } = mount(THREE);
    controls[0]!.style.transition = "none";
    const rest = getComputedStyle(controls[0]!).backgroundColor;
    inputs[0]!.checked = true;
    expect(getComputedStyle(controls[0]!).backgroundColor).not.toBe(rest);
    const dot = controls[0]!.querySelector<HTMLElement>('[data-slot="dot"]')!;
    expect(getComputedStyle(dot).visibility).toBe("visible");
    // The previously selected option let go of its fill, also without React.
    const other = controls[1]!.querySelector<HTMLElement>('[data-slot="dot"]')!;
    expect(getComputedStyle(other).visibility).toBe("hidden");
  });
});

/**
 * The group's messages fold in and out through Presence. The group's 12px
 * column gap became each message's own room, and the resting geometry must
 * not move — asserted as relationships to the token, measured before the
 * change: the legend sits flush on the options (a fieldset's rendered legend
 * is outside its flex content box, so the gap never reached it).
 */
const frames = (n = 2) =>
  new Promise<void>((resolve) => {
    const step = (left: number) => (left ? requestAnimationFrame(() => step(left - 1)) : resolve());
    step(n);
  });
/** On screen before it changes: a transition needs a computed style to start from. */
const shown = () => frames(2);

function rerender(ui: ReactElement) {
  act(() => root!.render(ui));
}

/** A length token in px, resolved through a probe — tokens may be authored in rem. */
function tokenPx(token: string) {
  const probe = document.createElement("div");
  probe.style.width = `var(${token})`;
  document.body.appendChild(probe);
  const px = probe.getBoundingClientRect().width;
  probe.remove();
  return px;
}

function tokenMs(token: string) {
  const raw = getComputedStyle(document.documentElement).getPropertyValue(token).trim();
  return raw.endsWith("ms") ? Number.parseFloat(raw) : Number.parseFloat(raw) * 1000;
}

const part = (name: string) => container!.querySelector<HTMLElement>(`[data-slot="${name}"]`);
const box = (name: string) => part(name)!.getBoundingClientRect();
/** Where a one-line message's text line starts: its bottom less one line. */
const lineTop = (name: string) => box(name).bottom - Number.parseFloat(getComputedStyle(part(name)!).lineHeight);

/** Every transition the element starts, captured at `transitionrun`, by property. */
async function transitionsOn(target: () => Element | null, change: () => void) {
  const seen = new Map<string, CSSTransition>();
  const capture = (event: Event) => {
    const el = target();
    if (!el || event.target !== el) return;
    for (const a of el.getAnimations()) seen.set((a as CSSTransition).transitionProperty, a as CSSTransition);
  };
  document.addEventListener("transitionrun", capture, true);
  change();
  await frames(3);
  document.removeEventListener("transitionrun", capture, true);
  return seen;
}

/** Until the slot's data-presence reads `state`, or it is gone for `null`. */
async function until(name: string, state: string | null) {
  for (let i = 0; i < 120; i++) {
    const el = part(name);
    if (state === null ? !el : el?.dataset.presence === state) return;
    await frames(1);
  }
  throw new Error(`[data-slot="${name}"] never reached ${String(state)}`);
}

function Group({ errorText, helperText, isLabelHidden }: { errorText?: string; helperText?: string; isLabelHidden?: boolean }) {
  return (
    <Radio.Group
      label="Licence"
      {...(isLabelHidden ? { isLabelHidden } : {})}
      {...(errorText ? { errorText } : {})}
      {...(helperText ? { helperText } : {})}
    >
      <Radio value="ofl">Open Font Licence</Radio>
      <Radio value="proprietary">Proprietary</Radio>
    </Radio.Group>
  );
}

describe("RadioGroup messages fold in and out", () => {
  afterEach(() => document.documentElement.removeAttribute("data-ui-motion"));

  test.each(["default", "compact", "comfortable"])(
    "at rest (%s density) the legend, options, error and helper sit --ui-space-md apart",
    (density) => {
      render(
        <div data-ui-density={density}>
          <Group errorText="Choose a licence." helperText="You can change it later." />
        </div>,
      );
      const md = tokenPx("--ui-space-md");
      expect(md).toBe(12);
      expect(box("radio-group-options").top - box("radio-group-label").bottom).toBeCloseTo(md, 1);
      expect(lineTop("radio-group-error") - box("radio-group-options").bottom).toBeCloseTo(md, 1);
      expect(lineTop("radio-group-helper") - box("radio-group-error").bottom).toBeCloseTo(md, 1);
      expect(box("radio-group").bottom).toBeCloseTo(box("radio-group-helper").bottom, 1);
    },
  );

  test.each([
    ["a horizontal group", { orientation: "horizontal" as const }, undefined],
    ["options with a description", {}, "What it costs."],
  ])("%s keeps the same 12px under its legend (#65)", (_, props, description) => {
    render(
      <Radio.Group label="Licence" {...props}>
        <Radio value="ofl" {...(description ? { description } : {})}>Open Font Licence</Radio>
        <Radio value="proprietary">Proprietary</Radio>
      </Radio.Group>,
    );
    expect(box("radio-group-options").top - box("radio-group-label").bottom).toBeCloseTo(tokenPx("--ui-space-md"), 1);
  });

  test("with no message the group ends at its options", () => {
    render(<Group />);
    expect(box("radio-group").bottom).toBeCloseTo(box("radio-group-options").bottom, 1);
  });

  test("a hidden legend is out of flow, so the options start at the group's top", () => {
    render(<Group isLabelHidden errorText="Choose a licence." />);
    expect(box("radio-group-options").top).toBeCloseTo(box("radio-group").top, 1);
    expect(lineTop("radio-group-error") - box("radio-group-options").bottom).toBeCloseTo(tokenPx("--ui-space-md"), 1);
  });

  test("an error set after mount folds in: entering, with a height transition from 0 at full", async () => {
    document.documentElement.setAttribute("data-ui-motion", "full");
    render(<Group />);
    await shown();
    const rest = box("radio-group").height;
    let state: string | undefined;
    let grewAtOnce = Number.NaN;
    const seen = await transitionsOn(
      () => part("radio-group-error"),
      () => {
        rerender(<Group errorText="Choose a licence." />);
        state = part("radio-group-error")?.dataset.presence;
        grewAtOnce = box("radio-group").height - rest;
      },
    );
    expect(state).toBe("entering");
    // Nothing below the group jumps: the 12px opens with the row.
    expect(grewAtOnce).toBe(0);
    const height = seen.get("height");
    expect(height, `ran: ${[...seen.keys()].join(", ")}`).toBeDefined();
    expect(String((height!.effect as KeyframeEffect).getKeyframes()[0]!.height)).toBe("0px");
    expect(height!.effect!.getTiming().duration).toBe(tokenMs("--ui-duration-base"));
  });

  test("a changed message updates in place rather than replaying", async () => {
    render(<Group errorText="Choose a licence." />);
    await shown();
    const before = part("radio-group-error");
    rerender(<Group errorText="Choose one licence." />);
    expect(part("radio-group-error")).toBe(before);
    expect(part("radio-group-error")!.dataset.presence).toBe("present");
  });

  test("a cleared error leaves inert and hidden, is described no more at once, and gives back exactly its room", async () => {
    document.documentElement.setAttribute("data-ui-motion", "full");
    render(<Group />);
    await shown();
    const rest = box("radio-group").height;
    rerender(<Group errorText="Choose a licence." />);
    await until("radio-group-error", "present");
    expect(box("radio-group").height).toBeGreaterThan(rest);

    rerender(<Group />);
    const error = part("radio-group-error")!;
    expect(error.dataset.presence).toBe("leaving");
    expect(error.inert).toBe(true);
    expect(error.getAttribute("aria-hidden")).toBe("true");
    for (const input of container!.querySelectorAll('[data-slot="input"]')) {
      expect(input.getAttribute("aria-describedby")).toBeNull();
      expect(input.getAttribute("aria-invalid")).toBeNull();
    }

    await until("radio-group-error", null);
    expect(box("radio-group").height).toBe(rest);
  });

  test("at off the fold runs at 1ms, and the row still leaves only once it has run", async () => {
    document.documentElement.setAttribute("data-ui-motion", "off");
    render(<Group />);
    await shown();
    const rest = box("radio-group").height;
    rerender(<Group errorText="Choose a licence." />);
    expect(new Set(getComputedStyle(part("radio-group-error")!).transitionDuration.split(", "))).toEqual(
      new Set(["0.001s"]),
    );
    await until("radio-group-error", "present");

    rerender(<Group />);
    expect(part("radio-group-error")!.dataset.presence).toBe("leaving");
    await until("radio-group-error", null);
    expect(box("radio-group").height).toBe(rest);
  });
});
