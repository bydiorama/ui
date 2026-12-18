/**
 * Do the Paper components for the text fields, Select, Combobox and Color
 * picker look like the components? (ADR 0034) The same check as
 * `paper.browser.test.tsx`.
 */
import { beforeAll, describe, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { act, type ComponentProps, type ReactElement } from "react";
import { Eye, Plus, Search } from "griddy-icons";

import { Button } from "@/ui/button/button.tsx";
import { ColorPicker } from "@/ui/color-picker/color-picker.tsx";
import { Combobox, ComboboxAction, type ComboboxProps } from "@/ui/combobox/combobox.tsx";
import { Input } from "@/ui/input/input.tsx";
import { NumberField, type NumberFieldProps } from "@/ui/number-field/number-field.tsx";
import { Select } from "@/ui/select/select.tsx";
import { Textarea } from "@/ui/textarea/textarea.tsx";

import PaperButton from "../ui/button/button.paper.tsx";
import PaperColorPickerArea from "../ui/color-picker/color-picker-area.paper.tsx";
import PaperColorPickerSwatch from "../ui/color-picker/color-picker-swatch.paper.tsx";
import PaperColorPickerTrack from "../ui/color-picker/color-picker-track.paper.tsx";
import PaperColorPicker from "../ui/color-picker/color-picker.paper.tsx";
import PaperComboboxAction from "../ui/combobox/combobox-action.paper.tsx";
import PaperComboboxGroup from "../ui/combobox/combobox-group.paper.tsx";
import PaperComboboxOption from "../ui/combobox/combobox-option.paper.tsx";
import PaperCombobox from "../ui/combobox/combobox.paper.tsx";
import PaperInput from "../ui/input/input.paper.tsx";
import PaperNumberField from "../ui/number-field/number-field.paper.tsx";
import PaperSelectOption from "../ui/select/select-option.paper.tsx";
import PaperSelect from "../ui/select/select.paper.tsx";
import PaperTextarea from "../ui/textarea/textarea.paper.tsx";
import { BOX, compareIcons, comparePart, compareText, Inside, layer, mount, PADDING, Report, SCHEMES, unmount, type Pair } from "./paper-harness.tsx";

beforeAll(() => page.viewport(1280, 900));

/** What Paper passes for a list slot someone emptied: null, not an empty list. */
const EMPTIED = null as unknown as ReactElement[];
type Scheme = (typeof SCHEMES)[number];
const SIZES = ["lg", "md", "sm"] as const;
const box = (ui: ReactElement, width = 300) => <div style={{ flexShrink: 0, width }}>{ui}</div>;
const settle = () => act(async () => new Promise((done) => setTimeout(done, 60)));
const slotted = (root: Element, slot: string) => root.querySelector<HTMLElement>(`[data-slot="${slot}"]`);
const glyph = (Icon: typeof Plus, fill: string) => (
  <svg width="16" height="16" viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
    <path d={pathOf(Icon)} style={{ fill }} />
  </svg>
);
/** A griddy icon's path, so the Paper half's slots hold the same glyph. */
const PATHS = new Map<typeof Plus, string>();
const pathOf = (Icon: typeof Plus) => PATHS.get(Icon)!;
beforeAll(async () => {
  for (const Icon of [Eye, Plus, Search]) {
    const [pair] = await mount("light", [{ name: "icon", real: <Icon />, paper: <i /> }]);
    PATHS.set(Icon, pair!.real.querySelector("path")!.getAttribute("d")!);
    await unmount();
  }
});

/** Mounts one pair, puts the code's side in a state, compares, and clears the page. */
async function one(scheme: Scheme, name: string, real: ReactElement, paper: ReactElement, act_: (pair: Pair) => Promise<void> | void, compare: (pair: Pair) => Promise<void> | void, width?: number) {
  const [outer] = await mount(scheme, [{ name: `${name} ${scheme}`, real: box(real, width), paper: box(paper, width) }]);
  await act_(outer!);
  const real_ = outer!.real.querySelector<HTMLElement>('[data-slot="select"], [data-slot="color-picker"]') ?? (outer!.real.firstElementChild as HTMLElement);
  await compare({ ...outer!, real: real_, paper: outer!.paper.firstElementChild as HTMLElement });
  await userEvent.unhover(document.body);
  await unmount();
}

/** A field's words against its value or its placeholder, which is a pseudo-element with its own colour. */
function compareValue(report: Report, at: string, field: HTMLInputElement | HTMLTextAreaElement, drawn: HTMLElement, { real, paper }: Pair, isSized = true) {
  const isEmpty = field.value === "";
  if (isSized) {
    const [a, b] = [field.getBoundingClientRect(), drawn.getBoundingClientRect()];
    const [ra, rb] = [real.getBoundingClientRect(), paper.getBoundingClientRect()];
    report.value(`${at} left`, (a.x - ra.x).toFixed(1), (b.x - rb.x).toFixed(1));
    report.value(`${at} width`, a.width.toFixed(1), b.width.toFixed(1));
    // An input's box and a line of text differ in height, and sit on one centre.
    report.value(`${at} centre`, (a.y + a.height / 2 - ra.y).toFixed(1), (b.y + b.height / 2 - rb.y).toFixed(1));
  }
  report.value(`${at} colour`, getComputedStyle(field, isEmpty ? "::placeholder" : undefined).color, getComputedStyle(drawn).color);
  report.styles(at, field, drawn, ["fontFamily", "fontSize", "fontWeight", "letterSpacing"]);
  report.value(`${at} text`, isEmpty ? field.placeholder : field.value, drawn.textContent!);
}

/** The label, the control and the messages, which every field has. */
function compareFrame(report: Report, pair: Pair, slots: { label: string; control: string; error: string; helper: string }, control: string) {
  const { name, real, paper } = pair;
  const root = slots.error === "error" ? [] : [...BOX, ...PADDING];
  comparePart(report, name, real, paper, pair, root as never);
  const label = real.querySelector(`[data-slot="${slots.label}"]:not(.sr-only)`);
  const drawn = [...paper.children].find((child) => child.getAttribute("layer-name") === "Label");
  compareText(report, `${name} label`, label, drawn, pair);
  compareText(report, `${name} required`, label?.firstElementChild, drawn?.firstElementChild, pair);
  comparePart(report, `${name} control`, slotted(real, slots.control), layer(paper, control), pair);
  for (const [slot, part] of [[slots.error, "Error"], [slots.helper, "Helper"]] as const) compareText(report, `${name} ${part}`, slotted(real, slot), [...paper.children].find((child) => child.getAttribute("layer-name") === part), pair);
}

/** Gradients have no one computed colour, so two copies are put on the same spot in turn, and their pictures compared: the most any channel of any pixel may differ. */
async function comparePixels(report: Report, at: string, scheme: Scheme, real: Element, paper: Element, most: number) {
  const picture = async (element: Element, colorScheme: string) => {
    const stage = document.createElement("div");
    // The test page is shown scaled, so only the same spot is blurred the same way.
    Object.assign(stage.style, { position: "fixed", top: "0", left: "0", zIndex: "9999", display: "flex", boxSizing: "border-box", width: `${element.getBoundingClientRect().width + 20}px`, padding: "10px", background: "#808080", colorScheme });
    stage.append(element.cloneNode(true));
    document.body.append(stage);
    const shot = (await page.screenshot({ element: stage, base64: true, save: false })) as unknown as string | { base64: string };
    stage.remove();
    const bitmap = await createImageBitmap(await (await fetch(`data:image/png;base64,${typeof shot === "string" ? shot : shot.base64}`)).blob());
    const context = new OffscreenCanvas(bitmap.width, bitmap.height).getContext("2d")!;
    context.drawImage(bitmap, 0, 0);
    return context.getImageData(0, 0, bitmap.width, bitmap.height);
  };
  const [a, b] = [await picture(real, scheme), await picture(paper, "light")];
  report.value(`${at} picture`, `${a.width}x${a.height}`, `${b.width}x${b.height}`);
  if (a.data.length !== b.data.length) return;
  let [off, where] = [0, 0];
  // The rim is left out: a clipped corner and a painted one soften differently.
  const scale = a.height / (real.getBoundingClientRect().height + 20);
  const isRim = (i: number, length: number) => i < 14 * scale || i > length - 14 * scale;
  for (let i = 0; i < a.data.length; i++) {
    if (isRim((i >> 2) % a.width, a.width) || isRim(Math.floor((i >> 2) / a.width), a.height)) continue;
    const step = Math.abs(a.data[i]! - b.data[i]!);
    if (step > off) [off, where] = [step, i >> 2];
  }
  report.value(`${at} pixels differ by ${most} of 255 at most`, "true", off <= most ? "true" : `by ${off} at ${where % a.width},${Math.floor(where / a.width)}`);
}

const INPUT = { label: "label", control: "control", error: "error", helper: "helper" };
const prefixed = (name: string, control: string) => ({ label: `${name}-label`, control: `${name}-${control}`, error: `${name}-error`, helper: `${name}-helper` });

describe.each(SCHEMES)("Input in %s", (scheme) => {
  const compare = (report: Report) => (pair: Pair) => {
    compareFrame(report, pair, INPUT, "Control");
    compareValue(report, `${pair.name} value`, slotted(pair.real, "input") as HTMLInputElement, layer(pair.paper, "Value") as HTMLElement, pair);
    compareIcons(report, pair.name, pair);
  };
  const reach = (state: string) => async ({ real }: Pair) => {
    if (state === "hover") await userEvent.hover(slotted(real, "control")!);
    if (state === "focus") await act(async () => slotted(real, "input")!.focus());
  };

  test.each(SIZES)("states at %s", async (size) => {
    const report = new Report();
    for (const state of ["rest", "hover", "focus"] as const)
      for (const surface of ["page", "chrome"] as const)
        for (const over of [{}, { isDisabled: true }, { isInvalid: true }, { value: "Diorama", isRequired: true, helperText: "Enter your registered company name" }, { value: "Diorama", isDisabled: true, isLabelHidden: true }, { errorText: "This field is required", helperText: "As on your invoices" }])
          await one(
            scheme,
            `Input ${size} ${state} ${surface} ${JSON.stringify(over)}`,
            <Input label="Company name" placeholder="Company name" size={size} surface={surface} readOnly {...over} />,
            <PaperInput scheme={scheme} size={size} surface={surface} state={state} {...over} />,
            reach(state),
            compare(report),
          );
    report.done(1000);
  });

  test.each(["brand", "soft", "full"] as const)("shape %s, with icons and buttons", async (shape) => {
    const report = new Report();
    const real = shape === "brand" ? {} : { shape };
    for (const size of SIZES) {
      await one(
        scheme,
        `Input ${shape} ${size} icons`,
        <Input label="Password" helperText="Eight or more" defaultValue="Diorama" size={size} {...real} icon={<Search />} iconEnd={<Eye />} />,
        <PaperInput label="Password" helperText="Eight or more" value="Diorama" scheme={scheme} size={size} shape={shape} icon={glyph(Search, "red")} iconEnd={glyph(Eye, "red")} />,
        () => {},
        compare(report),
      );
      const button = size === "lg" ? "md" : "sm";
      await one(
        scheme,
        `Input ${shape} ${size} button`,
        <Input label="Task" placeholder="Add a task…" size={size} {...real} iconEnd={<Button size={button} icon={<Plus />}>Add</Button>} />,
        <PaperInput label="Task" placeholder="Add a task…" scheme={scheme} size={size} shape={shape} hasEndButton iconEnd={<PaperButton size={button} scheme={scheme} icon={glyph(Plus, "red")}>Add</PaperButton>} />,
        () => {},
        (pair) => {
          compare(report)(pair);
          comparePart(report, `${pair.name} button`, slotted(pair.real, "button"), layer(pair.paper, "Button"), pair);
        },
      );
    }
    report.done(150);
  });
});

describe.each(SCHEMES)("Number field in %s", (scheme) => {
  const SLOTS = prefixed("number-field", "control");
  const compare = (report: Report) => (pair: Pair) => {
    compareFrame(report, pair, SLOTS, "Control");
    compareValue(report, `${pair.name} value`, slotted(pair.real, "number-field-input") as HTMLInputElement, layer(pair.paper, "Value") as HTMLElement, pair);
    for (const [kind, name] of [["decrement", "Decrement"], ["increment", "Increment"]] as const) {
      const cell = slotted(pair.real, `number-field-${kind}`);
      const drawn = layer(pair.paper, name);
      comparePart(report, `${pair.name} ${kind}`, cell, drawn, pair);
      comparePart(report, `${pair.name} ${kind} face`, cell?.firstElementChild, drawn && layer(drawn, "Face"), pair);
    }
    compareIcons(report, pair.name, pair);
  };
  // The code takes a number and formats it; Paper takes the text it shows.
  const CASES: [string, Partial<NumberFieldProps>, ComponentProps<typeof PaperNumberField>][] = [
    ["value", { defaultValue: 4 }, { value: "4" }],
    ["empty", { placeholder: "0" }, { value: "", placeholder: "0" }],
    ["at min", { defaultValue: 1, min: 1, max: 12 }, { value: "1", min: "1", max: "12" }],
    ["at max", { defaultValue: 12, min: 1, max: 12, isRequired: true, helperText: "Up to twelve" }, { value: "12", min: "1", max: "12", isRequired: true, helperText: "Up to twelve" }],
    ["formatted", { defaultValue: 1200, locale: "en-US", formatOptions: { style: "currency", currency: "USD" } }, { value: "$1,200.00" }],
    ["disabled", { defaultValue: 4, isDisabled: true }, { value: "4", isDisabled: true }],
    ["read-only", { defaultValue: 4, isReadOnly: true }, { value: "4", isReadOnly: true }],
    ["invalid", { defaultValue: 0, isInvalid: true }, { value: "0", isInvalid: true }],
    ["error", { defaultValue: 0, errorText: "Enter at least 1 guest", helperText: "Up to twelve" }, { value: "0", errorText: "Enter at least 1 guest", helperText: "Up to twelve" }],
    ["hidden label", { defaultValue: 3, isLabelHidden: true, isDisabled: true }, { value: "3", isLabelHidden: true, isDisabled: true }],
  ];

  // One test per size and state: all three states in one test mount 60 pairs,
  // which on CI came within 0.1s of the 15s test timeout.
  const RUNS = SIZES.flatMap((size) => (["rest", "hover", "focus"] as const).map((state) => [size, state] as const));
  test.each(RUNS)("%s, %s", async (size, state) => {
    const report = new Report();
    for (const surface of ["page", "chrome"] as const)
      for (const [name, real, paper] of CASES)
        await one(
          scheme,
          `Number field ${size} ${state} ${surface} ${name}`,
          <NumberField label="Guests" decrementLabel="Fewer guests" incrementLabel="More guests" size={size} surface={surface} {...real} />,
          <PaperNumberField scheme={scheme} size={size} surface={surface} state={state} {...paper} />,
          async ({ real: side }) => {
            if (state === "hover") await userEvent.hover(slotted(side, "number-field-input")!);
            if (state === "focus") await act(async () => slotted(side, "number-field-input")!.focus());
          },
          compare(report),
        );
    report.done(500);
  });
});

describe.each(SCHEMES)("Textarea in %s", (scheme) => {
  test.each(SIZES)("states at %s", async (size) => {
    const report = new Report();
    for (const state of ["rest", "hover", "focus"] as const)
      for (const surface of ["page", "chrome"] as const)
        for (const over of [{}, { rows: 3, isDisabled: true }, { isInvalid: true }, { value: "First line\nSecond line", rows: 4, isRequired: true, helperText: "Up to 120 words" }, { value: "My message", isDisabled: true, isLabelHidden: true }, { errorText: "This field is required", helperText: "Up to 120 words", rows: 1 }])
          await one(
            scheme,
            `Textarea ${size} ${state} ${surface} ${JSON.stringify(over)}`,
            <Textarea label="Message" placeholder="Your message" size={size} surface={surface} readOnly {...over} />,
            <PaperTextarea scheme={scheme} size={size} surface={surface} state={state} {...over} />,
            async ({ real }) => {
              if (state === "hover") await userEvent.hover(slotted(real, "control")!);
              if (state === "focus") await act(async () => slotted(real, "textarea")!.focus());
            },
            (pair) => {
              compareFrame(report, pair, INPUT, "Control");
              const [field, drawn] = [slotted(pair.real, "textarea") as HTMLTextAreaElement, layer(pair.paper, "Value") as HTMLElement];
              comparePart(report, `${pair.name} value`, field, drawn, pair, PADDING);
              compareValue(report, `${pair.name} value`, field, drawn, pair, false);
              report.styles(`${pair.name} value`, field, drawn, ["lineHeight"]);
            },
          );
    report.done(1000);
  });
});

const PANEL = '[data-slot$="-panel"], [layer-name="Panel"]';
/** An open panel against itself, and how far under the field it starts: Base UI puts it on a whole pixel. */
function comparePanel(report: Report, { name, paper }: Pair, trigger: Element, shown: HTMLElement, field: string, except = ""): Pair {
  const match = layer(paper, "Panel") as HTMLElement;
  const gap = (panel: Element, from: Element) => String(Math.round(panel.getBoundingClientRect().top - from.getBoundingClientRect().bottom));
  report.value(`${name} panel gap`, gap(shown, trigger), gap(match, layer(paper, field)!));
  const pair = { name: `${name} panel`, real: shown, paper: match };
  comparePart(report, pair.name, shown, match, pair);
  compareIcons(report, pair.name, pair, except);
  return pair;
}
const open = async (trigger: HTMLElement) => {
  await act(async () => trigger.click());
  await settle();
  await userEvent.unhover(document.body);
  await settle();
};
/** Opening highlights a row, and Paper's rows are at rest. */
const openAtRest = async (trigger: HTMLElement) => {
  await open(trigger);
  document.querySelectorAll("[data-highlighted]").forEach((row) => row.removeAttribute("data-highlighted"));
};

describe.each(SCHEMES)("Select in %s", (scheme) => {
  const NAMES = ["Brand concept", "Brand development", "Brand guidelines", "Brand strategy"];
  const ROLES = [
    { value: "Viewer", label: "Viewer", description: "Can look at every file in the project and leave a note on it" },
    { value: "Editor", label: "Editor", description: "Can change files" },
  ];

  function compareField(report: Report, pair: Pair) {
    // In code the chevron sits a few pixels high, on the text's baseline. Paper centres it, so centre it here too.
    slotted(pair.real, "select-icon")!.style.display = "flex";
    compareFrame(report, pair, prefixed("select", "trigger"), "Trigger");
    const value = slotted(pair.real, "select-value")!;
    const inner = value.querySelector(".text-ink-placeholder") ?? value;
    compareText(report, `${pair.name} value`, inner, layer(pair.paper, "Value"), pair);
    compareIcons(report, pair.name, pair, PANEL);
  }

  test.each(SIZES)("the field at %s", async (size) => {
    const report = new Report();
    for (const state of ["rest", "hover", "focus"] as const)
      for (const value of ["", "Brand strategy"])
        for (const over of [{}, { isDisabled: true }, { isInvalid: true, isLabelHidden: true }, { errorText: "Choose a service", helperText: "You can change it later" }])
          await one(
            scheme,
            `Select ${size} ${state} ${value} ${JSON.stringify(over)}`,
            <Select label="Services" size={size} items={NAMES.map((name) => ({ value: name, label: name }))} defaultValue={value || null} {...over} />,
            <PaperSelect scheme={scheme} size={size} state={state} value={value} {...over} />,
            async ({ real }) => {
              const trigger = slotted(real, "select-trigger")!;
              if (state === "hover") await userEvent.hover(trigger);
              for (let i = 0; state === "focus" && i < 4 && document.activeElement !== trigger; i++) await userEvent.tab();
            },
            (pair) => compareField(report, pair),
          );
    report.done(600);
  });

  test("open", async () => {
    const report = new Report();
    const long = ["A service with a name that is much longer than its own field", "Short"];
    for (const [items, value, text] of [
      [NAMES.map((name) => ({ value: name, label: name })), "Brand concept", NAMES.join(", ")],
      [long.map((name) => ({ value: name, label: name })), "", long.join(", ")],
      [ROLES, "Editor", ROLES.map((role) => `${role.label}: ${role.description}`).join(", ")],
    ] as const)
      await one(
        scheme,
        `Select open ${value}`,
        <Inside>{(container) => <Select label="Services" items={[...items]} defaultValue={value || null} container={container} />}</Inside>,
        <PaperSelect scheme={scheme} state="open" value={value} items={text} />,
        ({ real }) => openAtRest(slotted(real, "select-trigger")!),
        (pair) => {
          const panel = comparePanel(report, pair, slotted(pair.real, "select-trigger")!, slotted(document.body, "select-panel")!, "Trigger");
          compareOptions(report, panel);
        },
      );
    report.done(100);
  });

  function compareOptions(report: Report, panel: Pair) {
    const [options, rows] = [panel.real.querySelectorAll('[data-slot="select-option"]'), panel.paper.querySelectorAll('[layer-name="Select option"]')];
    report.value(`${panel.name} options`, String(options.length), String(rows.length));
    options.forEach((option, i) => {
      comparePart(report, `${panel.name} option ${i}`, option, rows[i], panel);
      compareText(report, `${panel.name} option ${i} label`, slotted(option, "select-option-text")!.firstElementChild, layer(rows[i]!, "Label"), panel);
      compareText(report, `${panel.name} option ${i} description`, slotted(option, "select-option-description"), layer(rows[i]!, "Description"), panel);
    });
  }

  test.each(["rest", "hover"] as const)("an option, %s", async (state) => {
    const report = new Report();
    for (const isSelected of [false, true])
      for (const isDisabled of [false, true])
        for (const description of ["", "Can change files"])
          await one(
            scheme,
            `Select option ${state}${isSelected ? " selected" : ""}${isDisabled ? " disabled" : ""} ${description}`,
            <Inside>{(container) => <Select label="Services" items={[{ value: "a", label: "Brand strategy", isDisabled, ...(description ? { description } : {}) }]} defaultValue={isSelected ? "a" : null} container={container} />}</Inside>,
            <div style={{ width: 290 }}><PaperSelectOption scheme={scheme} state={state} isSelected={isSelected} isDisabled={isDisabled} description={description} /></div>,
            async ({ real }) => {
              await (state === "rest" ? openAtRest : open)(slotted(real, "select-trigger")!);
              if (state === "hover") await userEvent.hover(slotted(document.body, "select-option")!);
              await settle();
            },
            ({ name, paper }) => {
              const pair = { name, real: slotted(document.body, "select-option")!, paper: layer(paper, "Select option") as HTMLElement };
              comparePart(report, name, pair.real, pair.paper, pair);
              compareText(report, `${name} label`, slotted(pair.real, "select-option-text")!.firstElementChild, layer(pair.paper, "Label"), pair);
              compareText(report, `${name} description`, slotted(pair.real, "select-option-description"), layer(pair.paper, "Description"), pair);
              compareIcons(report, name, pair);
            },
          );
    report.done(100);
  });
});

describe.each(SCHEMES)("Combobox in %s", (scheme) => {
  const PEOPLE = ["Josef Müller-Brockmann", "Johannes Gutenberg", "Joseph-Marie Jacquard"];
  const items = PEOPLE.map((label) => ({ value: label, label }));
  const rows = (names: string[]) => names.map((name) => <PaperComboboxOption key={name} scheme={scheme}>{name}</PaperComboboxOption>);

  function compareField(report: Report, pair: Pair) {
    compareFrame(report, pair, prefixed("combobox", "control"), "Control");
    compareValue(report, `${pair.name} value`, slotted(pair.real, "combobox-input") as HTMLInputElement, layer(pair.paper, "Value") as HTMLElement, pair);
    comparePart(report, `${pair.name} clear`, slotted(pair.real, "combobox-clear"), layer(pair.paper, "Clear"), pair);
    compareIcons(report, pair.name, pair, PANEL);
  }

  test.each(SIZES)("the field at %s", async (size) => {
    const report = new Report();
    for (const state of ["rest", "hover", "focus", "clear"] as const)
      for (const shape of ["soft", "full"] as const)
        for (const inputValue of ["", "Johannes Gutenberg"])
          for (const over of [{}, { isDisabled: true, hasTrigger: shape === "soft" }, { isInvalid: true, isLabelHidden: true, surface: "chrome" as const }, { isRequired: true, errorText: "Choose a person", helperText: "By name" }]) {
            if (state === "clear" && (inputValue === "" || over.isDisabled)) continue;
            await one(
              scheme,
              `Combobox ${size} ${state} ${shape} ${inputValue} ${JSON.stringify(over)}`,
              <Combobox label="Person" placeholder="Search people" size={size} shape={shape} items={items} defaultInputValue={inputValue} icon={<Search />} {...over} />,
              <PaperCombobox scheme={scheme} size={size} shape={shape} state={state} inputValue={inputValue} icon={glyph(Search, "red")} {...over} />,
              async ({ real }) => {
                if (state === "hover") await userEvent.hover(slotted(real, "combobox-control")!);
                if (state === "clear") await userEvent.hover(slotted(real, "combobox-clear")!);
                if (state === "focus") await act(async () => slotted(real, "combobox-input")!.focus());
              },
              (pair) => compareField(report, pair),
            );
          }
    report.done(1500);
  });

  async function opened(report: Report, name: string, real: Partial<ComboboxProps>, paper: Parameters<typeof PaperCombobox>[0]) {
    await one(
      scheme,
      `Combobox open ${name}`,
      <Combobox label="Person" placeholder="Search people" items={items} {...real} />,
      <PaperCombobox scheme={scheme} state="open" {...paper} />,
      async ({ real: shown }) => {
        const input = slotted(shown, "combobox-input")!;
        await act(async () => input.focus());
        await openAtRest(slotted(shown, "combobox-trigger")!);
      },
      (pair) => {
        // In code the panel's empty container is a child of the field, so an open field is one gap taller.
        slotted(pair.real, "combobox-panel")!.closest<HTMLElement>('[data-slot="combobox"] > *')!.style.marginTop = "-8px";
        compareField(report, pair);
        const panel = comparePanel(report, pair, slotted(pair.real, "combobox-control")!, slotted(pair.real, "combobox-panel")!, "Control");
        const pick = (slot: string, part: string) => [panel.real.querySelectorAll(`[data-slot="${slot}"]`), panel.paper.querySelectorAll(`[layer-name="${part}"]`)] as const;
        const [options, drawn] = [panel.real.querySelectorAll('[role="option"]'), panel.paper.querySelectorAll('[layer-name="Combobox option"], [layer-name="Combobox action"]')];
        report.value(`${panel.name} rows`, String(options.length), String(drawn.length));
        options.forEach((option, i) => {
          const isAction = drawn[i]!.getAttribute("layer-name") === "Combobox action";
          comparePart(report, `${panel.name} row ${i}`, option, drawn[i], panel, isAction ? BOX : undefined);
          compareText(report, `${panel.name} row ${i} label`, option.querySelector(".truncate"), layer(drawn[i]!, "Label"), panel);
        });
        const [groups, labels] = pick("combobox-group-label", "Label row");
        report.value(`${panel.name} groups`, String(groups.length), String(labels.length));
        groups.forEach((group, i) => {
          comparePart(report, `${panel.name} group ${i}`, group, labels[i], panel);
          compareText(report, `${panel.name} group ${i} label`, group, labels[i]!.firstElementChild, panel);
        });
        const status = panel.real.querySelector('[data-slot="combobox-status"]:not(.sr-only)');
        // Base UI ends a repeated status with an invisible character, so it is read out again.
        const said = status && document.createTreeWalker(status, NodeFilter.SHOW_TEXT).nextNode();
        if (said) said.nodeValue = said.nodeValue!.replace("\u2060", "");
        comparePart(report, `${panel.name} status`, status, layer(panel.paper, "Status"), panel);
        compareText(report, `${panel.name} status`, status?.querySelector(".flex-1"), layer(panel.paper, "Status text"), panel);
        const [spinner, turn] = [slotted(panel.real, "combobox-spinner"), layer(panel.paper, "Spinner")];
        comparePart(report, `${panel.name} spinner`, spinner, turn, panel, []);
        if (spinner) report.value(`${panel.name} spinner colour`, getComputedStyle(spinner).borderRightColor, getComputedStyle(turn!).stroke);
      },
    );
  }

  test("open, with options, groups and an action", async () => {
    const report = new Report();
    const action = <ComboboxAction icon={<Search />} onAction={() => {}}>Search everything for “Jo”</ComboboxAction>;
    const drawnAction = <PaperComboboxAction scheme={scheme} icon={glyph(Search, "red")}>Search everything for “Jo”</PaperComboboxAction>;
    await opened(report, "flat", {}, { children: rows(PEOPLE) });
    await opened(report, "long", { items: [{ value: "a", label: "A person whose name is much longer than the field is" }] }, { children: rows(["A person whose name is much longer than the field is"]) });
    await opened(
      report,
      "selected",
      { defaultValue: "Johannes Gutenberg", items: [...items, { value: "d", label: "Ada Lovelace", isDisabled: true }, { value: "l", label: "Read about printing", href: "/printing" }] },
      {
        inputValue: "Johannes Gutenberg",
        children: [
          <PaperComboboxOption key="1" scheme={scheme}>{PEOPLE[0]!}</PaperComboboxOption>,
          <PaperComboboxOption key="2" scheme={scheme} isSelected>{PEOPLE[1]!}</PaperComboboxOption>,
          <PaperComboboxOption key="3" scheme={scheme}>{PEOPLE[2]!}</PaperComboboxOption>,
          <PaperComboboxOption key="4" scheme={scheme} isDisabled>Ada Lovelace</PaperComboboxOption>,
          <PaperComboboxOption key="5" scheme={scheme} isLink>Read about printing</PaperComboboxOption>,
        ],
      },
    );
    await opened(
      report,
      "groups",
      { items: [{ label: "Designers", items: items.slice(0, 1) }, { label: "Inventors", items: items.slice(1) }], action },
      {
        children: [
          <div key="groups" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <PaperComboboxGroup scheme={scheme} label="Designers">{rows(PEOPLE.slice(0, 1))}</PaperComboboxGroup>
            <PaperComboboxGroup scheme={scheme} label="Inventors">{rows(PEOPLE.slice(1))}</PaperComboboxGroup>
          </div>,
        ],
        action: drawnAction,
      },
    );
    report.done(200);
  });

  test("open, with no options", async () => {
    const report = new Report();
    const action = <ComboboxAction onAction={() => {}}>Add a person</ComboboxAction>;
    await opened(report, "loading", { items: [], isLoading: true }, { children: EMPTIED, isLoading: true });
    await opened(report, "empty", { items: [], action }, { children: EMPTIED, action: <PaperComboboxAction scheme={scheme}>Add a person</PaperComboboxAction> });
    await opened(report, "error", { items: [], listError: "People did not load", onRetryAction: () => {} }, { listError: "People did not load" });
    await opened(report, "error alone", { items: [], listError: "People did not load" }, { listError: "People did not load", retryLabel: "" });
    report.done(100);
  });

  test("a highlighted row", async () => {
    const report = new Report();
    for (const over of [{}, { isDisabled: true }, { isLink: true }, { isSelected: true }])
      await one(
        scheme,
        `Combobox option hover ${JSON.stringify(over)}`,
        <Combobox label="Person" items={[{ value: "a", label: "Johannes Gutenberg", isDisabled: "isDisabled" in over, ...("isLink" in over ? { href: "/a" } : {}) }]} defaultValue={"isSelected" in over ? "a" : null} />,
        <div style={{ width: 290 }}><PaperComboboxOption scheme={scheme} state="hover" {...over} /></div>,
        async ({ real }) => {
          await open(slotted(real, "combobox-trigger")!);
          await userEvent.hover(real.querySelector('[role="option"]')!);
          await settle();
        },
        ({ name, real, paper }) => {
          const pair = { name, real: real.querySelector<HTMLElement>('[role="option"]')!, paper: layer(paper, "Combobox option") as HTMLElement };
          comparePart(report, name, pair.real, pair.paper, pair);
          compareText(report, `${name} label`, pair.real.querySelector(".truncate"), layer(pair.paper, "Label"), pair);
          compareIcons(report, name, pair);
        },
      );
    await one(
      scheme,
      "Combobox action hover",
      <Combobox label="Person" items={[]} action={<ComboboxAction onAction={() => {}}>Search everything</ComboboxAction>} />,
      <div style={{ width: 290 }}><PaperComboboxAction scheme={scheme} state="hover" /></div>,
      async ({ real }) => {
        await open(slotted(real, "combobox-trigger")!);
        await userEvent.hover(slotted(real, "combobox-action")!);
        await settle();
      },
      ({ name, real, paper }) => {
        const pair = { name, real: slotted(real, "combobox-action")!, paper: layer(paper, "Combobox action") as HTMLElement };
        comparePart(report, name, pair.real, pair.paper, pair, BOX);
        compareText(report, `${name} label`, slotted(pair.real, "combobox-action-label"), layer(pair.paper, "Label"), pair);
      },
    );
    report.done(60);
  });
});

describe.each(SCHEMES)("Color picker in %s", (scheme) => {
  const SWATCHES = ["#1B6C84", "#EF9E80", "#B3DFA4", "#1D1B19", "#FFFFFF"];
  const named = SWATCHES.map((value) => ({ value, label: value }));

  async function compareField(report: Report, pair: Pair) {
    // As in Select, the code's chevron sits on the text's baseline and Paper's on the centre.
    slotted(pair.real, "color-picker-icon")!.style.display = "flex";
    compareFrame(report, pair, prefixed("color-picker", "trigger"), "Trigger");
    const value = slotted(pair.real, "color-picker-value")!;
    compareText(report, `${pair.name} value`, value.firstElementChild ?? value, layer(pair.paper, "Value"), pair);
    const [chip, drawn] = [slotted(pair.real, "color-picker-chip")!, layer(pair.paper, "Chip")!];
    comparePart(report, `${pair.name} chip`, chip, drawn, pair, ["borderTopLeftRadius"]);
    if (chip.firstElementChild || drawn.childElementCount) comparePart(report, `${pair.name} chip colour`, chip.firstElementChild, layer(drawn, "Colour"), pair, BOX);
    else report.styles(`${pair.name} chip`, chip, drawn, ["backgroundColor"]);
    compareIcons(report, pair.name, pair, `${PANEL}, [layer-name="Chip"]`);
  }

  test.each(SIZES)("the field at %s", async (size) => {
    const report = new Report();
    for (const state of ["rest", "hover", "focus"] as const)
      for (const value of ["", "#1b6c84"])
        for (const over of [{}, { isDisabled: true }, { isInvalid: true, isLabelHidden: true }, { hasAlpha: true, errorText: "Choose a colour", helperText: "For links" }])
          await one(
            scheme,
            `Color picker ${size} ${state} ${value} ${JSON.stringify(over)}`,
            <ColorPicker label="Accent colour" size={size} defaultValue={value || null} {...over} />,
            <PaperColorPicker scheme={scheme} size={size} state={state} value={value} {...over} />,
            async ({ real }) => {
              const trigger = slotted(real, "color-picker-trigger")!;
              if (state === "hover") await userEvent.hover(trigger);
              for (let i = 0; state === "focus" && i < 4 && document.activeElement !== trigger; i++) await userEvent.tab();
            },
            (pair) => compareField(report, pair),
          );
    report.done(600);
  });

  test("the swatch variant", async () => {
    const report = new Report();
    for (const size of SIZES)
      for (const isDisabled of [false, true])
        await one(
          scheme,
          `Color picker swatch ${size}${isDisabled ? " disabled" : ""}`,
          <ColorPicker label="Accent colour" variant="swatch" size={size} defaultValue="#1B6C84" isDisabled={isDisabled} />,
          <PaperColorPicker scheme={scheme} variant="swatch" size={size} isDisabled={isDisabled} />,
          () => {},
          (pair) => {
            const button = slotted(pair.real, "color-picker-trigger") ?? pair.real.querySelector("button");
            comparePart(report, pair.name, button, layer(pair.paper, "Button"), pair);
            comparePart(report, `${pair.name} chip`, slotted(pair.real, "color-picker-chip"), layer(pair.paper, "Chip"), pair, ["borderTopLeftRadius"]);
          },
        );
    report.done(60);
  });

  test("open", async () => {
    const report = new Report();
    for (const [value, over] of [["#1B6C84", {}], ["", { isInvalid: true }], ["#1B6C8480", { hasAlpha: true, isSwatched: true }], ["#EF9E80", { isPaletteOnly: true, isSwatched: true }]] as [string, { isInvalid?: boolean; hasAlpha?: boolean; isPaletteOnly?: boolean; isSwatched?: boolean }][]) {
      const { isSwatched, ...shared } = over;
      await one(
        scheme,
        `Color picker open ${value}`,
        <Inside>{(container) => <ColorPicker label="Accent colour" defaultValue={value || null} {...shared} {...(isSwatched ? { swatches: named } : {})} container={container} />}</Inside>,
        <PaperColorPicker scheme={scheme} value={value} isOpen {...shared} swatches={isSwatched ? SWATCHES : []} />,
        async ({ real }) => {
          await open(slotted(real, "color-picker-trigger")!);
          await act(async () => (document.activeElement as HTMLElement).blur());
        },
        async (pair) => {
          await compareField(report, pair);
          const shown = slotted(document.body, "color-picker-panel")!;
          const panel = comparePanel(report, pair, slotted(pair.real, "color-picker-trigger")!, shown, "Trigger", '[layer-name="Checker"]');
          const area = slotted(shown, "color-picker-area");
          comparePart(report, `${panel.name} area`, area, layer(panel.paper, "Color picker area"), panel, ["borderTopLeftRadius", "backgroundColor"]);
          comparePart(report, `${panel.name} thumb`, slotted(shown, "color-picker-area-thumb"), area && layer(panel.paper, "Thumb"), panel, BOX);
          const tracks = [...panel.paper.querySelectorAll('[layer-name="Color picker track"]')];
          for (const [i, slot] of ["color-picker-hue", "color-picker-alpha"].entries()) {
            comparePart(report, `${panel.name} ${slot}`, slotted(shown, slot), tracks[i], panel, []);
            comparePart(report, `${panel.name} ${slot} thumb`, slotted(shown, `${slot}-thumb`), tracks[i] && layer(tracks[i]!, "Thumb"), panel, BOX);
            // The checker's squares blur where the page is scaled, by 25 at most in light. Shifted by a square, they are 49 off.
            if (tracks[i]) await comparePixels(report, `${panel.name} ${slot}`, scheme, slotted(shown, slot)!, tracks[i]!, i === 1 && scheme === "light" ? 26 : 14);
          }
          if (area) await comparePixels(report, `${panel.name} area`, scheme, area, layer(panel.paper, "Color picker area")!, 14);
          const [inputs, fields] = [shown.querySelectorAll<HTMLInputElement>('[data-slot="input"]'), panel.paper.querySelectorAll('[layer-name="Input"]')];
          report.value(`${panel.name} inputs`, String(inputs.length), String(fields.length));
          inputs.forEach((input, i) => {
            comparePart(report, `${panel.name} input ${i}`, input.parentElement, layer(fields[i]!, "Control"), panel);
            compareValue(report, `${panel.name} input ${i}`, input, layer(fields[i]!, "Value") as HTMLElement, panel);
          });
          compareText(report, `${panel.name} swatches`, slotted(shown, "color-picker-swatches")?.firstElementChild, layer(panel.paper, "Swatches label"), panel);
          const [swatches, drawn] = [shown.querySelectorAll('[data-slot="color-picker-swatch"]'), panel.paper.querySelectorAll('[layer-name="Color picker swatch"]')];
          report.value(`${panel.name} swatches`, String(swatches.length), String(drawn.length));
          swatches.forEach((swatch, i) => comparePart(report, `${panel.name} swatch ${i}`, swatch, drawn[i], panel, BOX));
        },
        340,
      );
    }
    report.done(200);
  });

  test("the panel's controls in their states", async () => {
    const report = new Report();
    const picker = <Inside>{(container) => <ColorPicker label="Accent colour" defaultValue="#1B6C84" hasAlpha swatches={named} container={container} />}</Inside>;
    const cases: [string, ReactElement, (panel: HTMLElement) => Promise<HTMLElement>, string][] = [
      ["area focus", <PaperColorPickerArea key="a" scheme={scheme} state="focus" />, async (panel) => { await userEvent.keyboard("{Shift}"); slotted(panel, "color-picker-area")!.focus(); return slotted(panel, "color-picker-area-thumb")!; }, "Thumb"],
      ["hue focus", <PaperColorPickerTrack key="h" scheme={scheme} state="focus" />, async (panel) => { await userEvent.tab(); return slotted(panel, "color-picker-hue-thumb")!; }, "Thumb"],
      ["opacity focus", <PaperColorPickerTrack key="o" kind="opacity" scheme={scheme} state="focus" />, async (panel) => { await userEvent.tab(); await userEvent.tab(); return slotted(panel, "color-picker-alpha-thumb")!; }, "Thumb"],
      ["swatch rest", <PaperColorPickerSwatch key="r" value="#EF9E80" scheme={scheme} />, async (panel) => panel.querySelectorAll<HTMLElement>('[data-slot="color-picker-swatch"]')[1]!, "Color picker swatch"],
      ["swatch hover", <PaperColorPickerSwatch key="v" value="#EF9E80" scheme={scheme} state="hover" />, async (panel) => { const swatch = panel.querySelectorAll<HTMLElement>('[data-slot="color-picker-swatch"]')[1]!; await userEvent.hover(swatch); return swatch; }, "Color picker swatch"],
      ["swatch selected", <PaperColorPickerSwatch key="s" isSelected scheme={scheme} state="hover" />, async (panel) => { const swatch = slotted(panel, "color-picker-swatch")!; await userEvent.hover(swatch); return swatch; }, "Color picker swatch"],
      ["swatch focus", <PaperColorPickerSwatch key="f" isSelected scheme={scheme} state="focus" />, async (panel) => { for (let i = 0; i < 8 && !slotted(panel, "color-picker-swatch")!.contains(document.activeElement); i++) await userEvent.tab(); return slotted(panel, "color-picker-swatch")!; }, "Color picker swatch"],
    ];
    for (const [name, paper, reach, part] of cases)
      await one(
        scheme,
        `Color picker ${name}`,
        picker,
        <div style={{ width: 286 }}>{paper}</div>,
        ({ real }) => open(slotted(real, "color-picker-trigger")!),
        async (pair) => {
          const panel = slotted(document.body, "color-picker-panel")!;
          slotted(panel, "color-picker-area")!.focus();
          const shown = await act(() => reach(panel));
          await settle();
          const match = layer(pair.paper, part) as HTMLElement;
          const own = { name: pair.name, real: shown, paper: match };
          comparePart(report, pair.name, shown, match, own, BOX);
        },
        340,
      );
    report.done(60);
  });

  test("any hex code reads, Paper reads the same", async () => {
    const report = new Report();
    for (const value of ["#abc", "#abcd", "1B6C84", "#1B6C8480", "red", "#12345"])
      await one(
        scheme,
        `Color picker value ${value}`,
        <ColorPicker label="Accent colour" defaultValue={value} hasAlpha />,
        <PaperColorPicker scheme={scheme} value={value} hasAlpha />,
        () => {},
        (pair) => compareField(report, pair),
      );
    expect(report.compared).toBeGreaterThan(50);
    report.done(50);
  });
});
