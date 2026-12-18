import { afterEach, describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { createRoot, type Root } from "react-dom/client";
import { act, useState, type ReactElement } from "react";

import { Input } from "@/ui/input/input.tsx";
import { NumberField, type NumberFieldProps } from "./number-field.tsx";

/**
 * Contract assertions in real Chromium (CONVENTIONS §10): the spinbutton's
 * keyboard, its ARIA, the label and message wiring, and the surface it
 * claims to share with Input — compared against a live Input, not numbers.
 */
async function settled(element: Element) {
  await Promise.all(element.getAnimations().map((a) => a.finished.catch(() => undefined)));
}

let container: HTMLDivElement | null = null;
let root: Root | null = null;

const LABELS = { decrementLabel: "Fewer guests", incrementLabel: "More guests" } as const;

function mount(ui: ReactElement) {
  container = document.createElement("div");
  container.style.width = "320px";
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => root!.render(ui));
  const c = container;
  const q = <T extends HTMLElement>(slot: string) => c.querySelector<T>(`[data-slot="${slot}"]`)!;
  return {
    container: c,
    input: q<HTMLInputElement>("number-field-input"),
    control: q("number-field-control"),
    label: c.querySelector("label")!,
    decrement: q<HTMLButtonElement>("number-field-decrement"),
    increment: q<HTMLButtonElement>("number-field-increment"),
  };
}

function Field(props: Partial<NumberFieldProps>) {
  return <NumberField label="Guests" {...LABELS} {...props} />;
}

afterEach(() => {
  act(() => root?.unmount());
  container?.remove();
  root = null;
  container = null;
});

describe("NumberField is a spinbutton", () => {
  test("role, value, bounds and value text are on the input", () => {
    const { input } = mount(<Field defaultValue={4} min={1} max={12} />);
    expect(input.getAttribute("role")).toBe("spinbutton");
    expect(input.getAttribute("aria-valuenow")).toBe("4");
    expect(input.getAttribute("aria-valuemin")).toBe("1");
    expect(input.getAttribute("aria-valuemax")).toBe("12");
    expect(input.getAttribute("aria-valuetext")).toBe("4");
    // The behaviour layer's English role description is removed: the role says it.
    expect(input.getAttribute("aria-roledescription")).toBeNull();
  });

  test("the value text is the formatted value, as shown", () => {
    const { input } = mount(
      <Field defaultValue={1200} locale="en-US" formatOptions={{ style: "currency", currency: "USD" }} />,
    );
    expect(input.value).toBe("$1,200.00");
    expect(input.getAttribute("aria-valuetext")).toBe("$1,200.00");
    expect(input.getAttribute("aria-valuenow")).toBe("1200");
  });

  test("an empty field has no value now and no value text", () => {
    const { input } = mount(<Field placeholder="0" />);
    expect(input.value).toBe("");
    expect(input.getAttribute("aria-valuenow")).toBeNull();
    expect(input.getAttribute("aria-valuetext")).toBeNull();
  });

  test("the buttons carry the caller's names and stay out of the tab order", () => {
    const { decrement, increment } = mount(<Field defaultValue={2} />);
    expect(decrement.getAttribute("aria-label")).toBe("Fewer guests");
    expect(increment.getAttribute("aria-label")).toBe("More guests");
    expect(decrement.tabIndex).toBe(-1);
    expect(increment.tabIndex).toBe(-1);
  });
});

describe("NumberField keyboard", () => {
  test("Arrow Up and Down step by step", async () => {
    const onValueChange = vi.fn();
    const { input } = mount(<Field defaultValue={4} step={2} onValueChange={onValueChange} />);
    input.focus();
    await userEvent.keyboard("{ArrowUp}");
    expect(input.getAttribute("aria-valuenow")).toBe("6");
    await userEvent.keyboard("{ArrowDown}{ArrowDown}");
    expect(input.getAttribute("aria-valuenow")).toBe("2");
    expect(onValueChange).toHaveBeenLastCalledWith(2);
  });

  test("Page Up and Page Down step by largeStep", async () => {
    const { input } = mount(<Field defaultValue={20} largeStep={5} />);
    input.focus();
    await userEvent.keyboard("{PageUp}");
    expect(input.getAttribute("aria-valuenow")).toBe("25");
    expect(input.value).toBe("25");
    await userEvent.keyboard("{PageDown}{PageDown}");
    expect(input.getAttribute("aria-valuenow")).toBe("15");
  });

  // A large step lands on the large grid, as a small one lands on the step's:
  // 12 goes to 20, not 22. What this proves is that the TEXT follows — a
  // value set around the behaviour layer left "12" showing after typing.
  test("Page Up after typing steps from the typed number and shows the result", async () => {
    const { input } = mount(<Field defaultValue={1} />);
    input.focus();
    input.select();
    await userEvent.keyboard("12");
    expect(input.getAttribute("aria-valuenow")).toBe("12");
    await userEvent.keyboard("{PageUp}");
    expect(input.getAttribute("aria-valuenow")).toBe("20");
    expect(input.value).toBe("20");
  });

  test("Page Up and Page Down stop at the bounds", async () => {
    const { input } = mount(<Field defaultValue={95} min={0} max={100} />);
    input.focus();
    await userEvent.keyboard("{PageUp}");
    expect(input.getAttribute("aria-valuenow")).toBe("100");
    await userEvent.keyboard("{Home}");
    await userEvent.keyboard("{PageDown}");
    expect(input.getAttribute("aria-valuenow")).toBe("0");
  });

  test("Home and End jump to min and max", async () => {
    const { input } = mount(<Field defaultValue={4} min={1} max={12} />);
    input.focus();
    await userEvent.keyboard("{End}");
    expect(input.getAttribute("aria-valuenow")).toBe("12");
    await userEvent.keyboard("{Home}");
    expect(input.getAttribute("aria-valuenow")).toBe("1");
  });

  test("a stepped value lands on the step grid", async () => {
    const { input } = mount(<Field defaultValue={1.3} step={0.5} />);
    input.focus();
    await userEvent.keyboard("{ArrowUp}");
    expect(input.getAttribute("aria-valuenow")).toBe("1.5");
  });

  test("typing a number sets the value; clearing it gives null", async () => {
    const onValueChange = vi.fn();
    const { input } = mount(<Field defaultValue={3} onValueChange={onValueChange} />);
    input.focus();
    input.select();
    await userEvent.keyboard("42");
    expect(onValueChange).toHaveBeenLastCalledWith(42);
    await userEvent.keyboard("{Backspace}{Backspace}");
    expect(onValueChange).toHaveBeenLastCalledWith(null);
  });

  test("a value typed past max is clamped when the field is left", async () => {
    const { input } = mount(<Field defaultValue={3} max={10} />);
    input.focus();
    input.select();
    await userEvent.keyboard("50");
    await act(async () => input.blur());
    expect(input.value).toBe("10");
  });
});

describe("NumberField buttons", () => {
  test("a press steps once, and the button turns off at the bound", async () => {
    const { input, decrement, increment } = mount(<Field defaultValue={2} min={1} max={3} />);
    await userEvent.click(increment);
    expect(input.getAttribute("aria-valuenow")).toBe("3");
    expect(increment.disabled).toBe(true);
    expect(decrement.disabled).toBe(false);
    await userEvent.click(decrement);
    await userEvent.click(decrement);
    expect(input.getAttribute("aria-valuenow")).toBe("1");
    expect(decrement.disabled).toBe(true);
  });

  test("controlled: the parent decides", async () => {
    function Controlled() {
      const [value, setValue] = useState<number | null>(5);
      return (
        <>
          <Field value={value} onValueChange={setValue} />
          <output data-testid="out">{String(value)}</output>
        </>
      );
    }
    const { input, increment, container: c } = mount(<Controlled />);
    await userEvent.click(increment);
    expect(c.querySelector("[data-testid=out]")!.textContent).toBe("6");
    expect(input.value).toBe("6");
  });

  test("a controlled value that never moves keeps the field where it is", async () => {
    const { input, increment } = mount(<Field value={5} />);
    await userEvent.click(increment);
    expect(input.value).toBe("5");
  });
});

describe("NumberField states", () => {
  test("isDisabled: off, out of the tab order, buttons off", () => {
    const { input, decrement, increment } = mount(<Field defaultValue={2} isDisabled />);
    expect(input.disabled).toBe(true);
    input.focus();
    expect(document.activeElement).not.toBe(input);
    expect(decrement.disabled).toBe(true);
    expect(increment.disabled).toBe(true);
    expect(getComputedStyle(input).cursor).toBe("not-allowed");
    expect(getComputedStyle(increment).cursor).toBe("not-allowed");
  });

  test("isReadOnly: focusable, the keys change nothing, buttons off", async () => {
    const rest = mount(<Field defaultValue={2} />);
    const onFace = getComputedStyle(rest.increment.firstElementChild!).backgroundColor;
    act(() => root?.unmount());
    container?.remove();

    const { input, increment } = mount(<Field defaultValue={2} isReadOnly />);
    expect(input.readOnly).toBe(true);
    input.focus();
    expect(document.activeElement).toBe(input);
    await userEvent.keyboard("{ArrowUp}{PageUp}");
    expect(input.getAttribute("aria-valuenow")).toBe("2");
    // Base UI keeps a read-only stepper enabled and says it is off with
    // aria-disabled, so the face keys off both.
    expect(increment.getAttribute("aria-disabled")).toBe("true");
    await userEvent.click(increment, { force: true });
    expect(input.getAttribute("aria-valuenow")).toBe("2");
    expect(getComputedStyle(increment.firstElementChild!).backgroundColor).not.toBe(onFace);
    expect(getComputedStyle(increment).cursor).toBe("not-allowed");
  });

  test("isRequired sets the native attribute and an aria-hidden mark", () => {
    const { input, label } = mount(<Field isRequired />);
    expect(input.required).toBe(true);
    const mark = label.querySelector("span")!;
    expect(mark.getAttribute("aria-hidden")).toBe("true");
  });

  test("errorText marks it invalid, and is announced before the helper", () => {
    const { input } = mount(<Field helperText="Up to twelve" errorText="Enter at least 1 guest" />);
    expect(input.getAttribute("aria-invalid")).toBe("true");
    const ids = (input.getAttribute("aria-describedby") ?? "").split(" ");
    expect(ids.map((id) => document.getElementById(id)?.textContent)).toEqual(["Enter at least 1 guest", "Up to twelve"]);
  });

  test("a valid field has no aria-invalid and no describedby", () => {
    const { input } = mount(<Field />);
    expect(input.getAttribute("aria-invalid")).toBeNull();
    expect(input.getAttribute("aria-describedby")).toBeNull();
  });

  test("a form gets the number under its name", () => {
    const { container: c } = mount(
      <form>
        <Field name="guests" defaultValue={7} />
      </form>,
    );
    const data = new FormData(c.querySelector("form")!);
    expect(data.get("guests")).toBe("7");
  });
});

describe("NumberField labelling", () => {
  test("the label is a real label: clicking it focuses the input", async () => {
    const { input, label } = mount(<Field />);
    expect(label.htmlFor).toBe(input.id);
    await userEvent.click(label);
    expect(document.activeElement).toBe(input);
  });

  test("isLabelHidden keeps the label in the accessibility tree", () => {
    const { label } = mount(<Field isLabelHidden />);
    expect(getComputedStyle(label).display).not.toBe("none");
    expect(label.getBoundingClientRect().width).toBeLessThanOrEqual(1);
  });
});

describe("NumberField paints its states", () => {
  test("focus moves the edge and paints the ring", async () => {
    const { input, control } = mount(<Field />);
    const resting = getComputedStyle(control).borderColor;
    input.focus();
    await settled(control);
    const focused = getComputedStyle(control);
    expect(focused.borderColor).not.toBe(resting);
    expect(focused.boxShadow).toContain("rgb");
  });

  test("invalid and disabled each differ from rest", async () => {
    const rest = mount(<Field />);
    const restEdge = getComputedStyle(rest.control).borderColor;
    const restFill = getComputedStyle(rest.control).backgroundColor;
    act(() => root?.unmount());
    container?.remove();

    const invalid = mount(<Field errorText="Required" />);
    await settled(invalid.control);
    expect(getComputedStyle(invalid.control).borderColor).not.toBe(restEdge);
    act(() => root?.unmount());
    container?.remove();

    const off = mount(<Field isDisabled />);
    await settled(off.control);
    expect(getComputedStyle(off.control).backgroundColor).not.toBe(restFill);
  });

  test("hover lifts an available stepper's face, and not one that is off", async () => {
    const { decrement, increment } = mount(<Field defaultValue={0} min={0} />);
    const face = (button: HTMLElement) => button.firstElementChild!;
    const before = getComputedStyle(face(increment)).backgroundColor;
    await userEvent.hover(increment);
    await settled(face(increment));
    expect(getComputedStyle(face(increment)).backgroundColor).not.toBe(before);
    const off = getComputedStyle(face(decrement)).backgroundColor;
    await userEvent.hover(decrement);
    await settled(face(decrement));
    expect(getComputedStyle(face(decrement)).backgroundColor).toBe(off);
    await userEvent.unhover(decrement);
  });

  test("a stepper at its bound is drawn off, the other is not", () => {
    const { decrement, increment } = mount(<Field defaultValue={0} min={0} />);
    const face = (button: HTMLElement) => getComputedStyle(button.firstElementChild!);
    expect(face(decrement).backgroundColor).not.toBe(face(increment).backgroundColor);
    expect(face(decrement).color).not.toBe(face(increment).color);
  });
});

describe("NumberField geometry", () => {
  test("its control is Input's surface at every size", () => {
    for (const size of ["lg", "md", "sm"] as const) {
      const { container: c, control } = mount(
        <div>
          <Field size={size} defaultValue={4} />
          <Input label="Company" size={size} />
        </div>,
      );
      const input = getComputedStyle(c.querySelector('[data-slot="control"]')!);
      const field = getComputedStyle(control);
      for (const prop of ["height", "borderTopWidth", "borderTopColor", "borderTopLeftRadius", "backgroundColor", "fontSize"] as const) {
        expect(field[prop], `${size} ${prop}`).toBe(input[prop]);
      }
      // The label sits on the same lane as Input's, so a form's labels line up.
      const [a, b] = [c.querySelectorAll("label")[0]!, c.querySelectorAll("label")[1]!].map((l) => getComputedStyle(l).paddingLeft);
      expect(a, `${size} label lane`).toBe(b);
      act(() => root?.unmount());
      container?.remove();
    }
  });

  test("the sizes differ from each other", () => {
    const heights = (["lg", "md", "sm"] as const).map((size) => {
      const { control } = mount(<Field size={size} />);
      const h = control.getBoundingClientRect().height;
      act(() => root?.unmount());
      container?.remove();
      return h;
    });
    expect(heights).toEqual([48, 40, 32]);
  });

  test("each stepper is a square cell, its face 2px inside, concentric with the field", () => {
    for (const size of ["lg", "md", "sm"] as const) {
      const { control, decrement, increment } = mount(<Field size={size} defaultValue={4} />);
      const inner = control.clientHeight;
      for (const button of [decrement, increment]) {
        const cell = button.getBoundingClientRect();
        const face = button.firstElementChild!.getBoundingClientRect();
        // The width is the field height minus the declared 1.5px hairline twice;
        // the height is the field's inside, where Chromium floors the hairline
        // to 1px at DPR 1. At DPR 2 the two agree.
        expect(cell.height, `${size} cell height`).toBe(inner);
        expect(Math.abs(cell.width - (control.getBoundingClientRect().height - 3)), `${size} cell width`).toBeLessThan(0.01);
        expect(face.left - cell.left).toBeCloseTo(2, 1);
        expect(cell.bottom - face.bottom).toBeCloseTo(2, 1);
      }
      const outer = parseFloat(getComputedStyle(control).borderTopLeftRadius);
      const faceRadius = parseFloat(getComputedStyle(decrement.firstElementChild!).borderTopLeftRadius);
      expect(faceRadius).toBeCloseTo(outer - 1.5 - 2, 1);
      act(() => root?.unmount());
      container?.remove();
    }
  });

  test("every stepper target clears 24px", () => {
    const { decrement } = mount(<div data-ui-density="compact"><Field size="sm" /></div>);
    const { width, height } = decrement.getBoundingClientRect();
    expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
  });

  test("the value is centred, in tabular figures", () => {
    const { input } = mount(<Field defaultValue={4} />);
    const style = getComputedStyle(input);
    expect(style.textAlign).toBe("center");
    expect(style.fontVariantNumeric).toBe("tabular-nums");
  });
});

describe("NumberField forwarding (CONVENTIONS §5)", () => {
  test("className lands on the outermost node; the ref is the input", () => {
    let ref: HTMLInputElement | null = null;
    const { container: c, input } = mount(<NumberField ref={(el) => { ref = el; }} label="Seats" {...LABELS} className="w-48" />);
    const root_ = c.querySelector<HTMLElement>('[data-slot="number-field"]')!;
    expect(root_).toBe(c.firstElementChild);
    expect(getComputedStyle(root_).width).toBe("192px");
    expect(ref).toBe(input);
  });

  test("a caller's describedby is kept after the field's own", () => {
    const { input } = mount(<Field errorText="Required" aria-describedby="summary" />);
    expect(input.getAttribute("aria-describedby")?.split(" ")).toEqual([`${input.id}-error`, "summary"]);
  });
});
