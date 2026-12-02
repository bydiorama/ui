import { afterEach, describe, expect, test } from "vitest";
import { userEvent } from "vitest/browser";
import { createRoot, type Root } from "react-dom/client";
import { act } from "react";
import type { ReactElement } from "react";

import { resolveThemePair, THEME_ZERO } from "@bydiorama/tokens";

import { ArrowRight } from "griddy-icons";

import { Button } from "@/ui/button/button.tsx";
import { Input } from "./input.tsx";

/**
 * Wait out any running transition before reading computed style.
 *
 * Without this, a computed-style read immediately after a state change
 * returns the value the property is transitioning FROM — so an assertion that
 * a focus border changed fails against a component that works perfectly. The
 * transition is real, the test was racing it.
 */
async function settled(element: Element) {
  await Promise.all(element.getAnimations().map((a) => a.finished.catch(() => undefined)));
}

/**
 * Contract assertions in a REAL browser (CONVENTIONS §10). Computed style is
 * the only layer that can see a class deleted at runtime or a focus ring
 * drawn in `style: none` — both of which have shipped here before.
 */
let container: HTMLDivElement | null = null;
let root: Root | null = null;

function mount(ui: ReactElement) {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => {
    root!.render(ui);
  });
  const input = container.querySelector("input");
  const control = container.querySelector('[data-slot="control"]');
  const label = container.querySelector("label");
  if (!input || !control || !label) throw new Error("Input did not render");
  return { input, control: control as HTMLElement, label, container: container! };
}

afterEach(() => {
  act(() => root?.unmount());
  container?.remove();
  root = null;
  container = null;
});

describe("Input labelling and description", () => {
  test("the label is a real label — clicking it focuses the field", async () => {
    const { input, label } = mount(<Input label="Company name" />);

    expect(label.htmlFor).toBe(input.id);
    expect(input.id).not.toBe("");
    await userEvent.click(label);
    expect(document.activeElement).toBe(input);
  });

  test("isLabelHidden keeps the label in the accessibility tree", () => {
    const { label } = mount(<Input label="Company name" isLabelHidden />);

    expect(label.textContent).toContain("Company name");
    // sr-only, not display:none — a hidden-from-everything label is no label.
    const style = getComputedStyle(label);
    expect(style.display).not.toBe("none");
    expect(style.visibility).not.toBe("hidden");
    expect(label.getBoundingClientRect().width).toBeLessThanOrEqual(1);
  });

  test("two instances on one page get distinct ids", () => {
    const { container: c } = mount(
      <>
        <Input label="First" />
        <Input label="Second" />
      </>,
    );
    const [a, b] = [...c.querySelectorAll("input")];
    expect(a!.id).not.toBe(b!.id);
  });

  test("error is announced before helper, and both are described", () => {
    const { input } = mount(
      <Input label="Email" helperText="We never share this" errorText="This field is required" />,
    );

    const ids = (input.getAttribute("aria-describedby") ?? "").split(" ");
    expect(ids).toHaveLength(2);
    const texts = ids.map((id) => document.getElementById(id)?.textContent);
    expect(texts[0]).toBe("This field is required");
    expect(texts[1]).toBe("We never share this");
  });

  test("errorText alone marks the field invalid", () => {
    const { input } = mount(<Input label="Email" errorText="Required" />);
    expect(input.getAttribute("aria-invalid")).toBe("true");
  });

  test("error wiring wins while consumer descriptions are composed", () => {
    const { input } = mount(
      <Input
        label="Email"
        errorText="Required"
        aria-invalid={false}
        aria-describedby="external-description"
      />,
    );
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(input.getAttribute("aria-describedby")?.split(" ")).toEqual([
      `${input.id}-error`,
      "external-description",
    ]);
  });

  test("a valid field carries no aria-invalid and no stale describedby", () => {
    const { input } = mount(<Input label="Email" />);
    expect(input.getAttribute("aria-invalid")).toBeNull();
    expect(input.getAttribute("aria-describedby")).toBeNull();
  });
});

describe("Input states", () => {
  test("isDisabled blocks typing and leaves the tab order", async () => {
    const { input } = mount(<Input label="Company name" isDisabled />);

    expect(input.disabled).toBe(true);
    input.focus();
    expect(document.activeElement).not.toBe(input);
    expect(getComputedStyle(input).cursor).toBe("not-allowed");
  });

  test("typing updates an uncontrolled field", async () => {
    const { input } = mount(<Input label="Company name" defaultValue="" />);
    input.focus();
    await userEvent.keyboard("Diorama");
    expect(input.value).toBe("Diorama");
  });
});

/**
 * The two failure modes that have shipped in this library before: an
 * indicator that is declared but never painted, and a size class deleted by
 * the class merger. Both are invisible to types, lint and the source.
 */
describe("Input focus indicator is painted, not just declared", () => {
  test("focusing the field paints a ring and moves the border", async () => {
    const { input, control } = mount(<Input label="Company name" />);

    const resting = getComputedStyle(control).borderColor;
    input.focus();
    await settled(control);

    const focused = getComputedStyle(control);
    expect(focused.borderColor).not.toBe(resting);
    // A shadow of "none" is the exact shape of the Button focus-ring bug.
    expect(focused.boxShadow).not.toBe("none");
    expect(focused.boxShadow).toContain("rgb");
  });

  test("an invalid field's border differs from resting", () => {
    const valid = mount(<Input label="Email" />);
    const restingColor = getComputedStyle(valid.control).borderColor;
    act(() => root?.unmount());
    container?.remove();

    const invalid = mount(<Input label="Email" errorText="Required" />);
    expect(getComputedStyle(invalid.control).borderColor).not.toBe(restingColor);
  });

  test("aria-invalid set at runtime, with no React render, paints the same edge (#34)", () => {
    const declared = mount(<Input label="Email" errorText="Required" />);
    declared.control.style.transition = "none";
    const invalidColor = getComputedStyle(declared.control).borderColor;
    act(() => root?.unmount());
    container?.remove();

    // What a vanilla validation script does on a page that never hydrated.
    const scripted = mount(<Input label="Email" />);
    scripted.control.style.transition = "none";
    scripted.control.querySelector("input")!.setAttribute("aria-invalid", "true");
    expect(getComputedStyle(scripted.control).borderColor).toBe(invalidColor);
  });
});

describe("Input forwarding contract (CONVENTIONS §5)", () => {
  test("className lands on the outermost node, so sizing the field works", () => {
    const { container: c, control } = mount(<Input label="X" className="w-64" />);
    const field = c.querySelector('[data-slot="field"]') as HTMLElement;

    expect(field.className).toContain("w-64");
    expect(getComputedStyle(field).width).toBe("256px");
    // The control is w-full, so it follows the field rather than fighting it.
    expect(getComputedStyle(control).width).toBe("256px");
  });

  test("native props go to the input, not the wrapper", () => {
    const { input, container: c } = mount(
      <Input label="X" type="email" placeholder="you@example.com" maxLength={12} />,
    );
    const field = c.querySelector('[data-slot="field"]') as HTMLElement;

    expect(input.type).toBe("email");
    expect(input.placeholder).toBe("you@example.com");
    expect(input.maxLength).toBe(12);
    expect(field.getAttribute("placeholder")).toBeNull();
  });
});

describe("Input typography matches the design sheet", () => {
  // md is body-md (14px), not caption: the owner's frames draw every 40px
  // field value at 14px, and Input at 12 beside Select at 14 is what #16 was.
  test.each([
    ["lg", "48px", "14px"],
    ["md", "40px", "14px"],
    ["sm", "32px", "12px"],
  ] as const)("size %s is %s tall with a %s value", (size, height, fontSize) => {
    const { input, control } = mount(<Input label="Task title" size={size} />);

    expect(getComputedStyle(control).height).toBe(height);
    expect(getComputedStyle(input).fontSize).toBe(fontSize);
  });

  test("every size clears the 24px WCAG 2.5.8 target floor", () => {
    for (const size of ["lg", "md", "sm"] as const) {
      const { control } = mount(<Input label="Task title" size={size} />);
      expect(parseFloat(getComputedStyle(control).height)).toBeGreaterThanOrEqual(24);
      act(() => root?.unmount());
      container?.remove();
    }
  });
});

/**
 * `shape` (#18). Every assertion here is a RELATIONSHIP — full against soft,
 * the circle against the capsule — because the numbers move with density and
 * the claims do not.
 */
describe("Input shape", () => {
  const unmount = () => {
    act(() => root?.unmount());
    container?.remove();
    root = null;
    container = null;
  };

  test("soft is the default, and full is a capsule at every size", () => {
    for (const size of ["lg", "md", "sm"] as const) {
      const soft = mount(<Input label="Search" size={size} />);
      expect(soft.control.getAttribute("data-shape")).toBe("theme");
      const softRadius = parseFloat(getComputedStyle(soft.control).borderTopLeftRadius);
      unmount();

      const full = mount(<Input label="Search" size={size} shape="full" />);
      const style = getComputedStyle(full.control);
      // rounded-full is a huge radius the box clamps to half its height —
      // so assert what is PAINTED: a radius at least half the height.
      const height = parseFloat(style.height);
      expect(parseFloat(style.borderTopLeftRadius), size).toBeGreaterThanOrEqual(height / 2);
      expect(parseFloat(style.borderTopLeftRadius), size).toBeGreaterThan(softRadius);
      unmount();
    }
  });

  test("full widens the inline inset so the text clears the curve, and keeps the height", () => {
    for (const size of ["lg", "md", "sm"] as const) {
      const soft = getComputedStyle(mount(<Input label="Search" size={size} />).control);
      const [softInset, softHeight] = [parseFloat(soft.paddingLeft), soft.height];
      unmount();
      const full = getComputedStyle(mount(<Input label="Search" size={size} shape="full" />).control);
      // One spacing step (4px) wider, on both sides when nothing trails.
      expect(parseFloat(full.paddingLeft) - softInset, size).toBe(4);
      expect(full.paddingRight, size).toBe(full.paddingLeft);
      expect(full.height, size).toBe(softHeight);
      unmount();
    }
  });

  test("the full inset still moves with density", () => {
    const c = mount(
      <>
        <Input label="Default" shape="full" />
        <div data-ui-density="compact">
          <Input label="Compact" shape="full" />
        </div>
      </>,
    ).container;
    const [def, compact] = [...c.querySelectorAll<HTMLElement>('[data-slot="control"]')];
    expect(parseFloat(getComputedStyle(compact!).paddingLeft)).toBeLessThan(
      parseFloat(getComputedStyle(def!).paddingLeft),
    );
  });

  /**
   * The pill search field: a round submit one Button size under the field.
   * A circle reads as concentric with the capsule only when it sits the same
   * distance from the edge at the END as at the TOP. The top gap comes from
   * centring, (field − button) / 2; the end gap from the padding the field
   * collapses to. Before the collapse the end gap was the 16/12/12 text inset
   * plus the edge, against a top gap of 8/8/4.
   *
   * Tolerance 0.5px: the end padding subtracts the 1.5px hairline TOKEN, and
   * Chromium floors the border to 1px at dPR 1. At dPR 2 the two are equal.
   */
  test.each([
    ["lg", "md"],
    ["md", "sm"],
    ["sm", "sm"],
  ] as const)("a %s field holds a round %s Button concentrically at every density", (size, buttonSize) => {
    for (const density of ["default", "compact", "comfortable"]) {
      const { control, container } = mount(
        <Input
          label="Search"
          isLabelHidden
          size={size}
          shape="full"
          iconEnd={
            <Button size={buttonSize} shape="full" isIconOnly aria-label="Search" icon={<ArrowRight />} />
          }
        />,
      );
      container.dataset.uiDensity = density;
      const field = control.getBoundingClientRect();
      const button = control.querySelector("button")!.getBoundingClientRect();

      const top = button.top - field.top;
      const bottom = field.bottom - button.bottom;
      const end = field.right - button.right;
      expect(Math.abs(top - bottom), `${density} centred`).toBeLessThan(0.01);
      expect(Math.abs(end - top), `${density} end ${end} vs top ${top}`).toBeLessThanOrEqual(0.5);
      // And it is a circle inside the capsule, not clipped by it.
      expect(button.width).toBe(button.height);
      expect(top).toBeGreaterThan(0);
      unmount();
    }
  });

  /**
   * The soft field (theme zero's default, and shape="soft"): the Button keeps
   * its own radius and the field's corner is derived around it, so the gap
   * between the two curves is even. Concentric means the field's radius is
   * the Button's plus the gap, and the end gap equals the top one. Checked
   * at every density, because the gap moves with the height tokens.
   */
  test.each([
    ["lg", "md"],
    ["md", "sm"],
    ["sm", "sm"],
  ] as const)("a soft %s field wraps a %s Button concentrically at every density", (size, buttonSize) => {
    for (const density of ["default", "compact", "comfortable"]) {
      for (const shape of [undefined, "soft"] as const) {
        const { control, container } = mount(
          <Input
            label="Task"
            isLabelHidden
            size={size}
            {...(shape ? { shape } : {})}
            iconEnd={<Button size={buttonSize}>Add</Button>}
          />,
        );
        container.dataset.uiDensity = density;
        const label = `${density} ${shape ?? "theme"}`;
        const field = control.getBoundingClientRect();
        const buttonEl = control.querySelector("button")!;
        const button = buttonEl.getBoundingClientRect();
        const top = button.top - field.top;
        const end = field.right - button.right;
        const outer = parseFloat(getComputedStyle(control).borderTopRightRadius);
        const inner = parseFloat(getComputedStyle(buttonEl).borderTopRightRadius);
        expect(Math.abs(top - (field.bottom - button.bottom)), `${label} centred`).toBeLessThan(0.01);
        expect(Math.abs(end - top), `${label} end ${end} vs top ${top}`).toBeLessThanOrEqual(0.5);
        expect(outer - top, `${label} radius ${outer} around ${inner}`).toBeCloseTo(inner, 1);
        unmount();
      }
    }
  });

  test("a bare <button> at the end keeps the field's own corner", () => {
    const bare = parseFloat(getComputedStyle(mount(<Input label="Password" />).control).borderTopLeftRadius);
    unmount();
    const { control } = mount(
      <Input label="Password" type="password" iconEnd={<button type="button" aria-label="Show password">·</button>} />,
    );
    expect(parseFloat(getComputedStyle(control).borderTopLeftRadius)).toBe(bare);
  });

  test("the collapse is for a trailing BUTTON only — a glyph keeps the text inset", () => {
    const { control } = mount(
      <Input label="Search" shape="full" iconEnd={<ArrowRight aria-hidden="true" />} />,
    );
    const style = getComputedStyle(control);
    expect(style.paddingRight).toBe(style.paddingLeft);
  });
});


describe("Brand-shaped fields", () => {
  test.each([undefined, "soft", "full"] as const)("shape %s preserves the explicit override and pill inset", (shape) => {
    const { control, container } = mount(<Input label="Name" size="md" {...(shape ? { shape } : {})} />);
    const pair = resolveThemePair({ ...THEME_ZERO, shape: { controlShape: "full", radiusPx: { md: 12 } } });
    for (const [key, value] of Object.entries(pair.light)) container.style.setProperty(key, value);
    const style = getComputedStyle(control);
    expect(parseFloat(style.borderTopLeftRadius)).toBe(shape === "soft" ? 12 : parseFloat(pair.light["--ui-radius-full"]));
    expect(parseFloat(style.paddingLeft)).toBe(shape === "soft" ? 8 : 12);
    expect(control.getBoundingClientRect().height).toBe(40);
  });
});

describe("Brand capsules retain the explicit capsule's density and end-control geometry", () => {
  test.each(["default", "compact", "comfortable"])("%s density", (density) => {
    const { container } = mount(<><Input label="Themed" size="md" iconEnd={<Button shape="full" size="sm" isIconOnly aria-label="Submit themed" icon={<ArrowRight />} />} /><Input label="Explicit" size="md" shape="full" iconEnd={<Button shape="full" size="sm" isIconOnly aria-label="Submit explicit" icon={<ArrowRight />} />} /></>);
    const pair = resolveThemePair({ ...THEME_ZERO, shape: { controlShape: "full" } });
    for (const [key, value] of Object.entries(pair.light)) container.style.setProperty(key, value);
    container.dataset.uiDensity = density;
    const controls = [...container.querySelectorAll('[data-slot="control"]')].map(el => getComputedStyle(el));
    for (const property of ["height", "paddingLeft", "paddingRight", "borderTopLeftRadius"] as const) {
      expect(controls[0]![property]).toBe(controls[1]![property]);
    }
  });
});

/**
 * The message row: errorText and helperText fold in and out through Presence
 * (kind "collapse"), so nothing below the field jumps when validation speaks.
 * The field's resting geometry is the contract that move must not change: the
 * root's `gap-sm` became a margin on each child, which only shows if a number
 * moves — so the numbers are asserted here as RELATIONSHIPS to the token.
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
/**
 * Where a one-line message's TEXT line starts: its bottom less one line. Read
 * this way so the assertion is about what a reader sees, whatever gives the
 * row its room (a margin before, a spacer inside the folding box now).
 */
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

describe("Input messages fold in and out", () => {
  afterEach(() => document.documentElement.removeAttribute("data-ui-motion"));

  test.each(["default", "compact"])(
    "at rest (%s density) the label, control, error and helper sit --ui-space-sm apart",
    (density) => {
      mount(
        <div data-ui-density={density}>
          <Input label="Email" helperText="We never share this" errorText="Required" />
        </div>,
      );
      const sm = tokenPx("--ui-space-sm");
      expect(sm).toBe(8);
      expect(box("control").top - box("label").bottom).toBeCloseTo(sm, 1);
      expect(lineTop("error") - box("control").bottom).toBeCloseTo(sm, 1);
      expect(lineTop("helper") - box("error").bottom).toBeCloseTo(sm, 1);
      expect(box("field").bottom).toBeCloseTo(box("helper").bottom, 1);
    },
  );

  test("with no error the helper sits --ui-space-sm under the control, and with neither the field ends at it", () => {
    mount(<Input label="Email" helperText="We never share this" />);
    expect(lineTop("helper") - box("control").bottom).toBeCloseTo(tokenPx("--ui-space-sm"), 1);
    expect(box("field").bottom).toBeCloseTo(box("helper").bottom, 1);
    act(() => root?.unmount());
    container?.remove();
    mount(<Input label="Email" />);
    expect(box("field").bottom).toBeCloseTo(box("control").bottom, 1);
    expect(box("control").top - box("label").bottom).toBeCloseTo(tokenPx("--ui-space-sm"), 1);
  });

  test("a hidden label is out of flow, so the control starts at the field's top", () => {
    mount(<Input label="Search" isLabelHidden errorText="Required" />);
    expect(box("control").top).toBeCloseTo(box("field").top, 1);
    expect(lineTop("error") - box("control").bottom).toBeCloseTo(tokenPx("--ui-space-sm"), 1);
  });

  test("an error set after mount folds in: entering, with a height transition from 0 at full", async () => {
    document.documentElement.setAttribute("data-ui-motion", "full");
    mount(<Input label="Email" />);
    await shown();
    const rest = box("field").height;
    let state: string | undefined;
    let grewAtOnce = Number.NaN;
    const seen = await transitionsOn(
      () => part("error"),
      () => {
        rerender(<Input label="Email" errorText="Required" />);
        state = part("error")?.dataset.presence;
        grewAtOnce = box("field").height - rest;
      },
    );
    expect(state).toBe("entering");
    // Nothing below the field jumps: in the frame the error arrives, the
    // field has not grown at all — the whole row, its 8px included, opens.
    expect(grewAtOnce).toBe(0);
    const height = seen.get("height");
    expect(height, `ran: ${[...seen.keys()].join(", ")}`).toBeDefined();
    expect(String((height!.effect as KeyframeEffect).getKeyframes()[0]!.height)).toBe("0px");
    expect(height!.effect!.getTiming().duration).toBe(tokenMs("--ui-duration-base"));
    // Nothing else gives the row room: its 8px is inside the height that
    // opens, so no margin or padding snaps open ahead of it.
    for (const property of ["margin-top", "padding-top"]) {
      expect(seen.has(property), `${property} moved`).toBe(false);
      expect(getComputedStyle(part("error")!)[property === "margin-top" ? "marginTop" : "paddingTop"]).toBe("0px");
    }
  });

  test("a changed message updates in place rather than replaying", async () => {
    mount(<Input label="Email" errorText="Required" />);
    await shown();
    const before = part("error");
    rerender(<Input label="Email" errorText="Too short" />);
    expect(part("error")).toBe(before);
    expect(part("error")!.dataset.presence).toBe("present");
    expect(part("error")!.textContent).toBe("Too short");
  });

  test("a cleared error leaves inert and hidden, is described no more at once, and gives back exactly its room", async () => {
    document.documentElement.setAttribute("data-ui-motion", "full");
    const { input } = mount(<Input label="Email" />);
    await shown();
    const rest = box("field").height;
    rerender(<Input label="Email" errorText="Required" />);
    await until("error", "present");
    expect(box("field").height).toBeGreaterThan(rest);

    rerender(<Input label="Email" />);
    const error = part("error")!;
    expect(error.dataset.presence).toBe("leaving");
    expect(error.inert).toBe(true);
    expect(error.getAttribute("aria-hidden")).toBe("true");
    expect(input.getAttribute("aria-describedby")).toBeNull();
    expect(input.getAttribute("aria-invalid")).toBeNull();

    await until("error", null);
    expect(box("field").height).toBe(rest);
  });

  test("at off the fold runs at 1ms, and the row still leaves only once it has run", async () => {
    document.documentElement.setAttribute("data-ui-motion", "off");
    mount(<Input label="Email" helperText="We never share this" />);
    await shown();
    const rest = box("field").height;
    rerender(<Input label="Email" helperText="We never share this" errorText="Required" />);
    const durations = getComputedStyle(part("error")!).transitionDuration.split(", ");
    expect(new Set(durations)).toEqual(new Set(["0.001s"]));
    await until("error", "present");

    rerender(<Input label="Email" helperText="We never share this" />);
    expect(part("error")!.dataset.presence).toBe("leaving");
    expect(new Set(getComputedStyle(part("error")!).transitionDuration.split(", "))).toEqual(new Set(["0.001s"]));
    await until("error", null);
    expect(box("field").height).toBe(rest);
  });
});
