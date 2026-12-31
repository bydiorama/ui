/**
 * Do the Paper components for choosing and setting a value look like the
 * components? (ADR 0034) The same check as `paper.browser.test.tsx`.
 */
import { beforeAll, describe, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { act, type ComponentProps, type ReactElement } from "react";

import { Button } from "@/ui/button/button.tsx";
import { ImageEdit } from "@/ui/image-edit/image-edit.tsx";
import { MediaToggle } from "@/ui/media-toggle/media-toggle.tsx";
import { Radio } from "@/ui/radio/radio.tsx";
import { RangeSlider } from "@/ui/range-slider/range-slider.tsx";
import { Slider, type SliderProps } from "@/ui/slider/slider.tsx";

import PaperButton from "../ui/button/button.paper.tsx";
import PaperImageEdit from "../ui/image-edit/image-edit.paper.tsx";
import PaperMediaToggle from "../ui/media-toggle/media-toggle.paper.tsx";
import PaperRadioGroup from "../ui/radio/radio-group.paper.tsx";
import PaperRadio from "../ui/radio/radio.paper.tsx";
import PaperRangeSlider from "../ui/range-slider/range-slider.paper.tsx";
import PaperSlider from "../ui/slider/slider.paper.tsx";
import { BOX, compareIcons, comparePart, compareText, layer, mount, PADDING, Report, SCHEMES, unmount, type Case, type Pair } from "./paper-harness.tsx";

beforeAll(() => page.viewport(1280, 900));

const STATES = ["rest", "hover", "focus"] as const;
type State = (typeof STATES)[number];
const box = (ui: ReactElement, width = 320) => <div style={{ flexShrink: 0, width }}>{ui}</div>;
const inner = (outer: Pair): Pair => ({ ...outer, real: outer.real.firstElementChild as HTMLElement, paper: outer.paper.firstElementChild as HTMLElement });
const slotted = (root: Element, slot: string) => root.querySelector<HTMLElement>(`[data-slot="${slot}"]`);
/** What is there to be read by a screen reader only is not drawn. */
const visible = (element: Element | null) => (element && !element.closest(".sr-only") ? element : null);
/** Frames the two halves, moves the pointer or the focus to `target`, compares, and puts both back. */
async function inState(scheme: (typeof SCHEMES)[number], one: Case, state: State, target: (real: HTMLElement) => HTMLElement, compare: (pair: Pair) => void) {
  const [outer] = await mount(scheme, [{ ...one, real: box(one.real), paper: box(one.paper) }]);
  const pair = inner(outer!);
  if (state === "hover") await userEvent.hover(target(pair.real));
  if (state === "focus") {
    // Focus from a script shows a ring only after a key was pressed.
    await userEvent.keyboard("{Shift}");
    await act(async () => target(pair.real).focus());
  }
  compare(pair);
  await userEvent.unhover(document.body);
  await unmount();
}

// ── Radio ───────────────────────────────────────────────────────────────────

const DESCRIPTION = "People you invite to the workspace later can open it too.";

function compareRadio(report: Report, at: string, real: Element, paper: Element, pair: Pair) {
  const [circle, drawn] = [slotted(real, "control")!, layer(paper, "Circle")!];
  report.rect(at, real, paper, pair.real, pair.paper);
  comparePart(report, `${at} circle`, circle, drawn, pair, BOX);
  const dot = slotted(circle, "dot")!;
  comparePart(report, `${at} dot`, getComputedStyle(dot).visibility === "visible" ? dot : null, layer(drawn, "Dot"), pair, ["backgroundColor", "borderTopLeftRadius"]);
  compareText(report, `${at} label`, slotted(real, "label"), layer(paper, "Label"), pair);
  compareText(report, `${at} description`, slotted(real, "radio-description"), layer(paper, "Description"), pair);
}

function compareRadioGroup(report: Report, pair: Pair) {
  const { name, real, paper } = pair;
  report.rect(name, real, paper, real, paper);
  compareText(report, `${name} label`, visible(slotted(real, "radio-group-label")), [...paper.children].find((part) => part.getAttribute("layer-name") === "Label"), pair);
  compareText(report, `${name} error`, slotted(real, "radio-group-error"), layer(paper, "Error"), pair);
  compareText(report, `${name} helper`, slotted(real, "radio-group-helper"), layer(paper, "Helper"), pair);
  const [options, drawn] = [real.querySelectorAll('[data-slot="radio"]'), paper.querySelectorAll('[layer-name="Radio"]')];
  report.value(`${name} options`, String(options.length), String(drawn.length));
  options.forEach((option, i) => drawn[i] && compareRadio(report, `${name} option ${i}`, option, drawn[i], pair));
}

describe.each(SCHEMES)("Radio in %s", (scheme) => {
  const radioCase = ({ state = "rest", at = 0, isDescribed = false, isDisabled = false, ...group }: { state?: State; at?: number; isDescribed?: boolean; isDisabled?: boolean; orientation?: "vertical" | "horizontal"; isLabelHidden?: boolean; errorText?: string; helperText?: string }): Case => {
    const option = (i: number) => ({ ...(isDescribed && i !== 1 ? { description: DESCRIPTION } : {}) });
    const drawn = (i: number) => ({ ...option(i), scheme, isDisabled: isDisabled || i === 2, isInvalid: Boolean(group.errorText), state: i === at ? state : "rest" } as const);
    return {
      name: `Radio ${scheme} ${JSON.stringify(group)} ${state} ${at} ${isDescribed ? "described" : ""} ${isDisabled ? "disabled" : ""}`,
      real: (
        <Radio.Group label="Who can open this file?" defaultValue="a" isDisabled={isDisabled} {...group}>
          <Radio value="a" {...option(0)}>Everyone</Radio>
          <Radio value="b" {...option(1)}>Only my team</Radio>
          <Radio value="c" isDisabled {...option(2)}>Only me</Radio>
        </Radio.Group>
      ),
      paper: (
        <PaperRadioGroup label="Who can open this file?" scheme={scheme} hasDescriptions={isDescribed} {...group}>
          {[
            <PaperRadio key="a" isSelected {...drawn(0)}>Everyone</PaperRadio>,
            <PaperRadio key="b" {...drawn(1)}>Only my team</PaperRadio>,
            <PaperRadio key="c" {...drawn(2)}>Only me</PaperRadio>,
          ]}
        </PaperRadioGroup>
      ),
    };
  };

  test("every layout, message and description at rest", async () => {
    const report = new Report();
    const texts = [{}, { errorText: "Choose who can open it." }, { helperText: "You can change this later." }, { errorText: "Choose who can open it.", helperText: "You can change this later." }];
    const cases = (["vertical", "horizontal"] as const).flatMap((orientation) =>
      texts.flatMap((text) => [{}, { isLabelHidden: true }, { isDescribed: true }, { isDisabled: true }].map((look) => radioCase({ orientation, ...text, ...look }))),
    );
    for (const pair of await mount(scheme, cases.map((one) => ({ ...one, real: box(one.real), paper: box(one.paper) })))) compareRadioGroup(report, inner(pair));
    report.done(cases.length * 60);
  });

  test.each(["hover", "focus"] as const)("%s, on each option, valid and not", async (state) => {
    const report = new Report();
    for (const errorText of ["", "Choose who can open it."])
      for (const at of [0, 1, 2]) {
        const one = radioCase({ state, at, ...(errorText ? { errorText } : {}) });
        const find = (real: HTMLElement) => real.querySelectorAll<HTMLElement>(state === "hover" ? '[data-slot="radio"]' : "input")[at]!;
        await inState(scheme, one, state, find, (pair) => compareRadioGroup(report, pair));
      }
    report.done(6 * 60);
  });
});

// ── Slider ──────────────────────────────────────────────────────────────────

const SIZES = ["sm", "md", "lg", "xl"] as const;

function compareThumb(report: Report, at: string, shown: Element | null, match: Element | null, pair: Pair) {
  comparePart(report, at, shown, match, pair, BOX);
}

function compareSlider(report: Report, pair: Pair) {
  const { name, real, paper } = pair;
  const isInline = real.querySelector('[data-variant="inline"]') !== null;
  report.rect(name, real, paper, real, paper);
  compareText(report, `${name} label`, visible(slotted(real, "slider-label")), layer(paper, "Label"), pair);
  compareText(report, `${name} value`, slotted(real, "slider-value"), layer(paper, "Value"), pair);
  comparePart(report, `${name} track`, slotted(real, isInline ? "slider-control" : "slider-track"), layer(paper, isInline ? "Bar" : "Track"), pair, BOX);
  const [fill, drawnFill] = [slotted(real, "slider-fill"), layer(paper, "Fill")];
  // A round start is written as 9999px of a 16px bar, and both sides draw the same curve.
  comparePart(report, `${name} fill`, fill, drawnFill, pair, ["backgroundColor", "borderTopLeftRadius"]);
  if (fill && drawnFill && !isInline) {
    const isMirrored = getComputedStyle(fill).scale.startsWith("-1");
    const image = getComputedStyle(fill).backgroundImage;
    report.value(`${name} fill ramp`, isMirrored ? image.replace("90deg", "270deg") : image, getComputedStyle(drawnFill).backgroundImage);
  }
  // A line in code is the start edge of a box with no width, and a filled box in Paper.
  const line = (at: string, shown: Element | null | undefined, match: Element | null) => {
    report.value(`${at} drawn`, String(Boolean(shown)), String(Boolean(match)));
    if (!shown || !match) return;
    report.rect(at, shown, match, real, paper);
    report.value(`${at} colour`, getComputedStyle(shown).borderLeftColor, getComputedStyle(match).backgroundColor);
  };
  const marks = real.querySelectorAll('[data-slot="slider-origin"]');
  line(`${name} origin`, marks[0], layer(paper, isInline ? "Origin top" : "Origin"));
  if (isInline) line(`${name} origin end`, marks[1], layer(paper, "Origin bottom"));
  if (isInline) line(`${name} handle`, slotted(real, "slider-thumb"), layer(paper, "Handle"));
  else compareThumb(report, `${name} thumb`, slotted(real, "slider-thumb"), layer(paper, "Thumb"), pair);
  const steppers = paper.querySelectorAll('[layer-name="Chrome control"]');
  comparePart(report, `${name} decrement`, slotted(real, "slider-decrement"), steppers[0], pair);
  comparePart(report, `${name} increment`, slotted(real, "slider-increment"), steppers[1], pair);
  compareIcons(report, name, pair, '[data-slot="button"], [layer-name="Button"]');
  compareText(report, `${name} start`, slotted(real, "slider-pole-start"), layer(paper, "Start label"), pair);
  compareText(report, `${name} end`, slotted(real, "slider-pole-end"), layer(paper, "End label"), pair);
}

describe.each(SCHEMES)("Slider in %s", (scheme) => {
  type Look = Partial<Omit<ComponentProps<typeof PaperSlider>, "origin" | "scheme">> & { origin?: number };
  const sliderCase = ({ origin, formatValue, ...look }: Look, state: State = "rest"): Case => {
    const steppers = look.hasSteppers ? { decrementLabel: "Less", incrementLabel: "More" } : {};
    const real = { label: "Opacity", value: 40, ...look, ...steppers, ...(origin === undefined ? {} : { origin }), ...(formatValue ? { formatValue: () => formatValue } : {}) } as SliderProps;
    return {
      name: `Slider ${scheme} ${JSON.stringify({ origin, formatValue, ...look })} ${state}`,
      real: <Slider {...real} />,
      paper: <PaperSlider label="Opacity" value={40} {...look} scheme={scheme} state={state} {...(origin === undefined ? {} : { origin: String(origin) })} {...(formatValue ? { formatValue } : {})} />,
    };
  };
  const LOOKS: Look[] = [
    {}, { value: 0 }, { value: 100 }, { isDisabled: true }, { isLabelHidden: true }, { hasValueText: false }, { isLabelHidden: true, hasValueText: false },
    { origin: 50 }, { origin: 50, value: 50 }, { origin: 50, value: 80 }, { origin: 50, isDisabled: true }, { min: -50, max: 50, origin: 0, value: -20 },
    { formatValue: "40%" }, { max: 5000, value: 1200 }, { value: 300 },
  ];
  const TRACK_LOOKS: Look[] = [
    { hasSteppers: true }, { hasSteppers: true, value: 0 }, { hasSteppers: true, value: 100 }, { hasSteppers: true, isDisabled: true },
    { startLabel: "Casual", endLabel: "Formal" }, { startLabel: "Casual", endLabel: "Formal", origin: 50 }, { startLabel: "Casual", endLabel: "Formal", origin: 50, value: 70 },
    { startLabel: "Casual", endLabel: "Formal", isDisabled: true }, { startLabel: "A long start that takes more than its half of the row", endLabel: "Formal" },
  ];
  const framed = (one: Case): Case => ({ ...one, real: box(one.real), paper: box(one.paper) });

  test.each(SIZES)("a track, %s", async (size) => {
    const report = new Report();
    const cases = [...LOOKS, ...TRACK_LOOKS].map((look) => framed(sliderCase({ ...look, size })));
    for (const pair of await mount(scheme, cases)) compareSlider(report, inner(pair));
    report.done(cases.length * 30);
  });

  test.each(["sm", "md", "lg"] as const)("inline, %s", async (size) => {
    const report = new Report();
    const cases = [...LOOKS, { label: "A label that is too long for the bar that it is in, so it is cut" }].map((look) => framed(sliderCase({ ...look, size, variant: "inline" })));
    for (const pair of await mount(scheme, cases)) compareSlider(report, inner(pair));
    report.done(cases.length * 25);
  });

  test("a control after the track", async () => {
    const report = new Report();
    const [outer] = await mount(scheme, [
      {
        name: `Slider ${scheme} with a control`,
        real: box(<Slider label="Opacity" value={40} size="xl" valueControl={<Button variant="secondary">Reset</Button>} />),
        paper: box(<PaperSlider scheme={scheme} label="Opacity" value={40} size="xl" valueControl={<PaperButton scheme={scheme} variant="secondary">Reset</PaperButton>} />),
      },
    ]);
    const pair = inner(outer!);
    compareSlider(report, pair);
    report.rect("control", slotted(pair.real, "button") ?? pair.real.querySelector("button")!, layer(pair.paper, "Button")!, pair.real, pair.paper);
    report.done(30);
  });

  test.each(["hover", "focus"] as const)("%s", async (state) => {
    const report = new Report();
    const looks: Look[] = [{ size: "sm" }, { size: "lg" }, { size: "xl" }, { isDisabled: true }, { origin: 50 }, { variant: "inline" }, { variant: "inline", origin: 50 }, { variant: "inline", isDisabled: true }];
    for (const look of looks) {
      const find = (real: HTMLElement) => (state === "hover" ? slotted(real, "slider-control")! : real.querySelector<HTMLElement>("input")!);
      await inState(scheme, sliderCase(look, state), state, find, (pair) => compareSlider(report, pair));
    }
    report.done(looks.length * 25);
  });
});

// ── Range slider ────────────────────────────────────────────────────────────

describe.each(SCHEMES)("Range slider in %s", (scheme) => {
  function compareRange(report: Report, pair: Pair) {
    const { name, real, paper } = pair;
    report.rect(name, real, paper, real, paper);
    compareText(report, `${name} label`, visible(slotted(real, "slider-label")), layer(paper, "Label"), pair);
    compareText(report, `${name} value`, slotted(real, "slider-value"), layer(paper, "Value"), pair);
    comparePart(report, `${name} track`, slotted(real, "slider-track"), layer(paper, "Track"), pair, BOX);
    comparePart(report, `${name} fill`, slotted(real, "slider-fill"), layer(paper, "Fill"), pair, ["backgroundColor", "borderTopLeftRadius", "borderTopRightRadius" as never]);
    const thumbs = real.querySelectorAll('[data-slot="slider-thumb"]');
    compareThumb(report, `${name} start`, thumbs[0]!, layer(paper, "Start thumb"), pair);
    compareThumb(report, `${name} end`, thumbs[1]!, layer(paper, "End thumb"), pair);
  }
  type Look = { value?: [number, number]; max?: number; size?: (typeof SIZES)[number]; isDisabled?: boolean; isLabelHidden?: boolean; hasValueText?: boolean };
  const rangeCase = ({ value = [20, 60], ...look }: Look, state: State = "rest"): Case => ({
    name: `Range slider ${scheme} ${value.join("–")} ${JSON.stringify(look)} ${state}`,
    real: <RangeSlider label="Price" startThumbLabel="From" endThumbLabel="To" value={value} {...look} />,
    paper: <PaperRangeSlider label="Price" value={value.join(", ")} {...look} scheme={scheme} state={state} />,
  });

  test("every size and look at rest", async () => {
    const report = new Report();
    const looks: Look[] = [{}, { value: [0, 100] }, { value: [50, 50] }, { value: [1200, 4800], max: 5000 }, { isDisabled: true }, { isLabelHidden: true }, { hasValueText: false }, { isLabelHidden: true, hasValueText: false }];
    const cases = SIZES.flatMap((size) => looks.map((look) => rangeCase({ ...look, size }))).map((one) => ({ ...one, real: box(one.real), paper: box(one.paper) }));
    for (const pair of await mount(scheme, cases)) compareRange(report, inner(pair));
    report.done(cases.length * 35);
  });

  test.each(["hover", "focus"] as const)("%s, on the start thumb", async (state) => {
    const report = new Report();
    for (const look of [{}, { size: "lg" as const }, { isDisabled: true }])
      await inState(scheme, rangeCase(look, state), state, (real) => (state === "hover" ? slotted(real, "slider-thumb")! : real.querySelector<HTMLElement>("input")!), (pair) => compareRange(report, pair));
    report.done(3 * 35);
  });
});

// ── Media toggle ────────────────────────────────────────────────────────────

describe.each(SCHEMES)("Media toggle in %s", (scheme) => {
  test.each(STATES)("%s, both symbols and sizes", async (state) => {
    const report = new Report();
    for (const size of ["md", "lg"] as const)
      for (const isPaused of [false, true]) {
        const one = {
          name: `Media toggle ${scheme} ${size} ${isPaused ? "paused" : "playing"} ${state}`,
          real: <MediaToggle isPaused={isPaused} size={size} playLabel="Play" pauseLabel="Pause" />,
          paper: <PaperMediaToggle isPaused={isPaused} size={size} scheme={scheme} state={state} />,
        };
        await inState(scheme, one, state, (real) => real, (pair) => {
          comparePart(report, pair.name, pair.real, pair.paper, pair);
          compareIcons(report, pair.name, pair);
        });
      }
    report.done(4 * 20);
  });
});

// ── Image edit ──────────────────────────────────────────────────────────────

describe.each(SCHEMES)("Image edit in %s", (scheme) => {
  const PICTURE = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900"><rect width="1600" height="900" fill="orange"/></svg>')}`;

  function compareImageEdit(report: Report, pair: Pair) {
    const { name, real, paper } = pair;
    report.rect(name, real, paper, real, paper);
    comparePart(report, `${name} stage`, slotted(real, "image-edit-stage"), layer(paper, "Stage"), pair, BOX);
    // The rotated box of each picture: code scales the whole stage, Paper sizes it.
    report.rect(`${name} picture`, slotted(real, "image-edit-image")!, layer(paper, "Picture")!, real, paper);
    const [crop, drawn] = [slotted(real, "image-edit-crop")!, layer(paper, "Window")!];
    comparePart(report, `${name} window`, crop, drawn, pair, ["borderTopLeftRadius", "borderTopWidth", "borderTopStyle", "borderTopColor"]);
    const arms = (root: Element, wide: boolean) => [...root.querySelectorAll(wide ? ".w-3\\.5" : ".h-3\\.5")];
    const pairs = [[arms(crop, true), "Corner arm"], [arms(crop, false), "Corner leg"]] as const;
    for (const [marks, part] of pairs) {
      const shown = drawn.querySelectorAll(`[layer-name="${part}"]`);
      report.value(`${name} ${part}s`, String(marks.length), String(shown.length));
      marks.forEach((mark, i) => shown[i] && comparePart(report, `${name} ${part} ${i}`, mark, shown[i], pair, ["backgroundColor"]));
    }
    const [controls, rows] = [real.querySelectorAll('[data-slot="image-edit-control"]'), ["Zoom", "Rotation"].map((part) => [...paper.children].find((row) => row.getAttribute("layer-name") === part)).filter(Boolean) as Element[]];
    report.value(`${name} controls`, String(controls.length), String(rows.length));
    controls.forEach((control, i) => {
      const row = rows[i]!;
      const at = `${name} control ${i}`;
      report.rect(at, control, row, real, paper);
      compareText(report, `${at} label`, slotted(control, "image-edit-control-label"), layer(row, "Label"), pair);
      compareText(report, `${at} value`, slotted(control, "image-edit-control-value"), layer(row, "Value"), pair);
      compareSlider(report, { name: `${at} slider`, real: slotted(control, "slider")!, paper: layer(row, "Slider") as HTMLElement });
    });
  }
  const editCase = (look: ComponentProps<typeof PaperImageEdit>, state: "rest" | "focus" | "dragging" = "rest"): Case => ({
    name: `Image edit ${scheme} ${JSON.stringify(look)} ${state}`,
    real: box(<ImageEdit src={PICTURE} alt="" {...(look as object)} />, 384),
    paper: box(<PaperImageEdit src={PICTURE} {...look} scheme={scheme} state={state} />, 384),
  });
  const settled = () => act(async () => new Promise((done) => setTimeout(done, 150)));

  test("both windows, zoomed and turned", async () => {
    const report = new Report();
    const cases = [{}, { shape: "circle" }, { zoom: 128, hasRotation: true, rotation: -12 }, { shape: "circle", zoom: 300, hasRotation: true, rotation: 45 }, { hasRotation: true, rotation: 45, zoomLabel: "Size", rotationLabel: "Turn" }] as const;
    const outers = await mount(scheme, cases.map((look) => editCase(look)));
    await settled();
    for (const outer of outers) compareImageEdit(report, inner(outer));
    report.done(cases.length * 60);
  });

  test("focus, and the thirds while dragging", async () => {
    const report = new Report();
    const [outer] = await mount(scheme, [editCase({}, "focus")]);
    await settled();
    const pair = inner(outer!);
    await userEvent.tab();
    compareImageEdit(report, pair);
    await unmount();

    const [held] = await mount(scheme, [editCase({}, "dragging")]);
    await settled();
    const dragged = inner(held!);
    const stage = slotted(dragged.real, "image-edit-stage")!;
    // `userEvent` cannot hold a pointer, so read while the click's delay does.
    stage.addEventListener("pointerdown", () => requestAnimationFrame(() => {
      const thirds = slotted(dragged.real, "image-edit-thirds")!;
      const drawn = [...dragged.paper.querySelectorAll('[layer-name="Upright third"], [layer-name="Level third"]')];
      report.value("thirds", String(thirds.children.length), String(drawn.length));
      [...thirds.children].forEach((line, i) => {
        comparePart(report, `third ${i}`, line, drawn[i], dragged, ["backgroundColor"]);
        report.value(`third ${i} opacity`, getComputedStyle(thirds).opacity, getComputedStyle(drawn[i]!).opacity);
      });
    }), { once: true });
    await userEvent.click(stage, { delay: 250 });
    report.done(85);
  });
});

// ── Defaults ────────────────────────────────────────────────────────────────

test("each one's defaults", async () => {
  const report = new Report();
  const outers = await mount("light", [
    { name: "Slider default", real: box(<Slider label="Opacity" defaultValue={40} />), paper: box(<PaperSlider />) },
    { name: "Media toggle default", real: box(<MediaToggle playLabel="Play" pauseLabel="Pause" defaultIsPaused={false} />), paper: box(<PaperMediaToggle />) },
    {
      name: "Radio default",
      real: box(<Radio.Group label="Who can open this file?" defaultValue="a"><Radio value="a">Everyone in the workspace</Radio><Radio value="b">Only my team</Radio><Radio value="c">Only me</Radio></Radio.Group>),
      paper: box(<PaperRadioGroup />),
    },
  ]);
  const [slider, toggle, radio] = outers.map(inner) as [Pair, Pair, Pair];
  compareSlider(report, slider);
  comparePart(report, toggle.name, toggle.real, toggle.paper, toggle, [...BOX, ...PADDING]);
  compareRadioGroup(report, radio);
  report.done(100);
});
