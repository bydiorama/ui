/**
 * Do the Paper components look like the components? (ADR 0034)
 *
 * Each case mounts a component and its Paper source side by side in Chromium
 * and compares what was laid out and painted: the box, the text, the icon, and
 * every colour, for each variant, size, state and scheme.
 *
 * WHAT IT DOES NOT PROVE. This is Chromium, not Paper. Paper drops some valid
 * styles without an error (a border whose width is a token is one), so
 * `check:paper` refuses the known ones and a person looks at a screenshot
 * after each push.
 *
 * The dark side is set with the `scheme` prop and `--ui-dark-*` tokens, so the
 * Paper half is always mounted in a LIGHT page: a colour that forgot its dark
 * token would otherwise resolve correctly here and be wrong in Paper.
 */
import { afterEach, describe, expect, test } from "vitest";
import { userEvent } from "vitest/browser";
import { createRoot, type Root } from "react-dom/client";
import { act, type ReactElement } from "react";
import { Plus } from "griddy-icons";

import { Button, type ButtonProps } from "@/ui/button/button.tsx";
import { Checkbox } from "@/ui/checkbox/checkbox.tsx";
import { Tabs } from "@/ui/tabs/tabs.tsx";

import dark from "../../packages/tokens/dtcg/theme-zero/dark.tokens.json";
import { darkName, paperColors } from "../../scripts/lib/paper-color.mjs";
import PaperButton from "../ui/button/button.paper.tsx";
import PaperCheckbox from "../ui/checkbox/checkbox.paper.tsx";
import PaperTabsList from "../ui/tabs/tabs-list.paper.tsx";
import PaperTab from "../ui/tabs/tabs-tab.paper.tsx";

const SCHEMES = ["light", "dark"] as const;
const STYLE =
  `:root{${paperColors(dark).map(([name, value]) => `${darkName(name)}:${value}`).join(";")}}` +
  // At rest, not on the way there: a colour read mid-transition matches nothing.
  "*,*::before,*::after{transition:none!important;animation:none!important}";

interface Case {
  name: string;
  real: ReactElement;
  paper: ReactElement;
}

let root: Root | null = null;
let host: HTMLElement | null = null;

afterEach(async () => {
  await act(async () => root?.unmount());
  host?.remove();
  root = host = null;
});

/** Mounts every case at once, each half in its own 320px row, and returns the two roots per case. */
async function mount(scheme: (typeof SCHEMES)[number], cases: Case[]) {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  const half = (side: string, colorScheme: string, ui: ReactElement) => (
    <div data-half={side} style={{ colorScheme, display: "flex", alignItems: "flex-start", width: 320, padding: 8 }}>
      {ui}
    </div>
  );
  await act(async () =>
    root!.render(
      <>
        <style>{STYLE}</style>
        {cases.map(({ name, real, paper }) => (
          <section key={name}>
            {half("real", scheme, real)}
            {half("paper", "light", paper)}
          </section>
        ))}
      </>,
    ),
  );
  await Promise.all([document.fonts.load("600 12px Aspekta"), document.fonts.load("500 13px Aspekta")]);
  await document.fonts.ready;
  return cases.map(({ name }, i) => {
    const section = host!.querySelectorAll("section")[i]!;
    const first = (side: string) => section.querySelector<HTMLElement>(`[data-half="${side}"]`)!.firstElementChild as HTMLElement;
    return { name, real: first("real"), paper: first("paper") };
  });
}

/** Drops the shadows Tailwind composes but does not paint, and float noise, so one ring reads the same on both sides. */
function normal(value: string) {
  return value
    .split(/,\s*(?![^(]*\))/)
    .filter((part) => !/^rgba\(0, 0, 0, 0\) .*px/.test(part) && !/ 0px 0px 0px 0px( inset)?$/.test(part))
    .join(", ")
    .replace(/-?\d+\.\d+/g, (n) => String(Math.round(Number(n) * 100) / 100));
}

const BOX = ["backgroundColor", "boxShadow", "borderTopLeftRadius", "borderTopWidth", "borderTopStyle", "borderTopColor"] as const;
const PADDING = ["paddingLeft", "paddingRight", "paddingTop", "paddingBottom"] as const;
const TEXT = ["color", "fontFamily", "fontSize", "fontWeight", "lineHeight", "letterSpacing", "fontVariantNumeric"] as const;
const OUTLINE = ["outlineStyle", "outlineWidth", "outlineColor", "outlineOffset"] as const;
type Style = (typeof BOX)[number] | (typeof PADDING)[number] | (typeof TEXT)[number] | (typeof OUTLINE)[number];

/** Collects differences, so one run lists every one of them instead of the first. */
class Report {
  readonly lines: string[] = [];
  compared = 0;

  value(name: string, real: string | undefined, paper: string | undefined) {
    this.compared++;
    if (real !== paper) this.lines.push(`${name}: code ${real} | Paper ${paper}`);
  }
  styles(name: string, real: Element, paper: Element, props: readonly Style[]) {
    const [a, b] = [getComputedStyle(real), getComputedStyle(paper)];
    // A border that is not drawn still has a computed colour, and it means nothing.
    const isBorderless = a.borderTopStyle === "none" || a.borderTopWidth === "0px";
    for (const prop of props) {
      if (/^border(Style|TopColor|TopStyle)/.test(prop) && isBorderless && b.borderTopWidth === "0px") continue;
      this.value(`${name} ${prop}`, normal(a[prop]), normal(b[prop]));
    }
  }
  /** Size, and position inside the component. */
  rect(name: string, real: Element | Range, paper: Element | Range, realRoot: Element, paperRoot: Element) {
    const [a, b, ra, rb] = [real, paper, realRoot, paperRoot].map((part) => part.getBoundingClientRect()) as [DOMRect, DOMRect, DOMRect, DOMRect];
    const sides = { left: [a.x - ra.x, b.x - rb.x], top: [a.y - ra.y, b.y - rb.y], width: [a.width, b.width], height: [a.height, b.height] };
    for (const [side, [x, y]] of Object.entries(sides)) {
      this.compared++;
      if (Math.abs(x! - y!) > 0.1) this.lines.push(`${name} ${side}: code ${x!.toFixed(2)} | Paper ${y!.toFixed(2)}`);
    }
  }
  done(atLeast: number) {
    if (this.lines.length) {
      const more = this.lines.length > 40 ? `\n…and ${this.lines.length - 40} more` : "";
      throw new Error(`${this.lines.length} difference(s) between the code and its Paper source:\n${this.lines.slice(0, 40).join("\n")}${more}`);
    }
    // A selector that matches nothing would otherwise compare nothing and pass.
    expect(this.compared).toBeGreaterThanOrEqual(atLeast);
  }
}

const layer = (paper: Element, name: string) =>
  paper.getAttribute("layer-name") === name ? paper : paper.querySelector(`[layer-name="${name}"]`);

/** The words as painted, wherever each side put them. */
function words(element: Element) {
  const text = document.createTreeWalker(element, NodeFilter.SHOW_TEXT).nextNode();
  if (!text) throw new Error("no text to measure");
  const range = document.createRange();
  range.selectNodeContents(text);
  return range;
}

// ── Button ──────────────────────────────────────────────────────────────────

const VARIANTS = ["primary", "secondary", "outline", "ghost", "danger", "inverse"] as const;
const SIZES = ["lg", "md", "sm"] as const;
const PRESENTATIONS = [
  {},
  { isDisabled: true },
  { isBusy: true },
  { isFullWidth: true },
  { icon: true },
  { icon: true, iconEnd: true },
  { isIconOnly: true, icon: true },
  { isIconOnly: true, isBusy: true },
] as const;

type Flags = { isDisabled?: boolean; isBusy?: boolean; isFullWidth?: boolean; isIconOnly?: boolean; icon?: boolean; iconEnd?: boolean };
type ButtonShapeProp = "brand" | "soft" | "full";

function buttonCase(
  scheme: (typeof SCHEMES)[number],
  variant: (typeof VARIANTS)[number],
  size: (typeof SIZES)[number],
  shape: ButtonShapeProp,
  { icon, iconEnd, ...flags }: Flags = {},
  state: "rest" | "hover" | "pressed" | "focus" = "rest",
): Case {
  const slots = { ...(icon ? { icon: <Plus size={16} /> } : {}), ...(iconEnd ? { iconEnd: <Plus size={16} /> } : {}) };
  const shared = { variant, size, ...flags, ...slots };
  const real = { ...shared, ...(shape === "brand" ? {} : { shape }), ...(flags.isIconOnly ? { "aria-label": "Add" } : { children: "Continue" }) };
  return {
    name: `Button ${[scheme, variant, size, shape, ...Object.keys(flags), ...Object.keys(slots), state].join(" ")}`,
    real: <Button {...(real as ButtonProps)} />,
    paper: <PaperButton {...shared} shape={shape} scheme={scheme} state={state}>Continue</PaperButton>,
  };
}

function compareButton(report: Report, { name, real, paper }: { name: string; real: HTMLElement; paper: HTMLElement }, isPressed = false) {
  report.styles(name, real, paper, [...BOX, ...PADDING]);
  const label = layer(paper, "Label");
  if (label) report.styles(`${name} label`, real, label, TEXT);
  else report.value(`${name} label`, real.textContent ?? "", "");
  if (document.activeElement === real) report.styles(name, real, paper, OUTLINE);
  // The press scale is not drawn, so a pressed button is compared by its paint.
  if (isPressed) return;
  report.rect(name, real, paper, real, paper);
  if (label) report.rect(`${name} words`, words(real), words(label), real, paper);

  const spinner = real.querySelector('[data-slot="button-spinner"]');
  const drawn = layer(paper, "Spinner");
  report.value(`${name} spinner`, String(Boolean(spinner)), String(Boolean(drawn)));
  if (spinner && drawn) {
    report.rect(`${name} spinner`, spinner, drawn, real, paper);
    report.value(`${name} spinner colour`, getComputedStyle(spinner).borderRightColor, getComputedStyle(drawn).stroke);
    report.value(`${name} spinner stroke`, getComputedStyle(spinner).borderRightWidth, getComputedStyle(drawn).strokeWidth);
  }
  const icons = [real, paper].map((side) => [...side.querySelectorAll('svg:not([layer-name="Spinner"])')]);
  report.value(`${name} icons`, String(icons[0]!.length), String(icons[1]!.length));
  icons[0]!.forEach((icon, i) => icons[1]![i] && report.rect(`${name} icon ${i}`, icon, icons[1]![i]!, real, paper));
}

describe.each(SCHEMES)("Button in %s", (scheme) => {
  test("every variant, size, shape and presentation at rest", async () => {
    const report = new Report();
    const cases = VARIANTS.flatMap((variant) =>
      SIZES.flatMap((size) =>
        (["brand", "soft", "full"] as const).flatMap((shape) => PRESENTATIONS.map((flags) => buttonCase(scheme, variant, size, shape, flags))),
      ),
    );
    for (const pair of await mount(scheme, cases)) compareButton(report, pair);
    report.done(cases.length * 15);
  });

  test.each(["hover", "pressed", "focus"] as const)("every variant, %s", async (state) => {
    const report = new Report();
    const cases = VARIANTS.flatMap((variant) => [{}, { isDisabled: true }].map((flags) => buttonCase(scheme, variant, "md", "brand", flags, state)));
    for (const pair of await mount(scheme, cases)) {
      const { real } = pair;
      if (real.hasAttribute("disabled")) {
        // Out of the tab order and ignoring the pointer: it must not change.
        compareButton(report, pair);
      } else if (state === "pressed") {
        // `userEvent` cannot hold a pointer, so read while the click's delay does.
        let wasHeld = false;
        const read = () => requestAnimationFrame(() => {
          wasHeld = real.matches(":active");
          if (wasHeld) compareButton(report, pair, true);
        });
        real.addEventListener("pointerdown", read, { once: true });
        await userEvent.click(real, { delay: 250 });
        expect(wasHeld, `${pair.name}: the press was never observed`).toBe(true);
      } else {
        if (state === "hover") await userEvent.hover(real);
        else while (document.activeElement !== real) await userEvent.tab();
        expect(real.matches(state === "hover" ? ":hover" : ":focus-visible")).toBe(true);
        compareButton(report, pair);
      }
    }
    await userEvent.unhover(document.body);
    report.done(cases.length * 15);
  });
});

test("Button's defaults", async () => {
  const report = new Report();
  const [pair] = await mount("light", [{ name: "Button default", real: <Button>Button</Button>, paper: <PaperButton /> }]);
  compareButton(report, pair!);
  report.done(15);
});

// ── Checkbox ────────────────────────────────────────────────────────────────

const LABEL = "Send me product updates";
const DESCRIPTION = "A short summary each month, with nothing that belongs to a team you have left.";

function compareCheckbox(report: Report, { name, real, paper }: { name: string; real: HTMLElement; paper: HTMLElement }) {
  const [box, drawnBox] = [real.querySelector('[data-slot="control"]')!, layer(paper, "Box")!];
  report.rect(name, real, paper, real, paper);
  report.styles(`${name} box`, box, drawnBox, BOX);
  report.rect(`${name} box`, box, drawnBox, real, paper);

  const glyph = box.querySelector("svg")!;
  const mark = layer(paper, "Mark");
  report.value(`${name} mark`, String(getComputedStyle(glyph).visibility === "visible"), String(Boolean(mark)));
  if (mark) {
    report.rect(`${name} mark`, glyph, mark, real, paper);
    report.value(`${name} mark glyph`, glyph.querySelector("path")!.getAttribute("d")!, mark.querySelector("path")!.getAttribute("d")!);
    report.value(`${name} mark colour`, getComputedStyle(box).color, getComputedStyle(mark).fill);
  }
  for (const [slot, drawn] of [["label", "Label"], ["description", "Description"]] as const) {
    const text = real.querySelector(`[data-slot="${slot}"]`);
    const shown = text && !text.closest(".sr-only") ? text : null;
    const match = layer(paper, drawn);
    report.value(`${name} ${slot}`, String(Boolean(shown)), String(Boolean(match)));
    if (!shown || !match) continue;
    report.styles(`${name} ${slot}`, shown, match, TEXT);
    report.rect(`${name} ${slot} words`, words(shown), words(match), real, paper);
  }
}

describe.each(SCHEMES)("Checkbox in %s", (scheme) => {
  const VALUES = [{}, { isChecked: true }, { isIndeterminate: true }, { isChecked: true, isIndeterminate: true }];
  const checkboxCase = (props: object, state: "rest" | "hover" | "focus" = "rest"): Case => ({
    name: `Checkbox ${scheme} ${JSON.stringify(props)} ${state}`,
    real: <Checkbox {...props} onCheckedChange={() => {}}>{LABEL}</Checkbox>,
    paper: <PaperCheckbox {...props} scheme={scheme} state={state}>{LABEL}</PaperCheckbox>,
  });

  test("every value, layout and description at rest", async () => {
    const report = new Report();
    const layouts = [{}, { labelPlacement: "start" }, { description: DESCRIPTION }, { labelPlacement: "start", description: DESCRIPTION }, { isLabelHidden: true }];
    const cases = VALUES.flatMap((value) => [{}, { isDisabled: true }].flatMap((flags) => layouts.map((layout) => checkboxCase({ ...value, ...flags, ...layout }))));
    for (const pair of await mount(scheme, cases)) compareCheckbox(report, pair);
    report.done(cases.length * 15);
  });

  test.each(["hover", "focus"] as const)("every value, %s", async (state) => {
    const report = new Report();
    const cases = VALUES.flatMap((value) => [value, { ...value, isDisabled: true }]).map((props) => checkboxCase(props, state));
    for (const pair of await mount(scheme, cases)) {
      const input = pair.real.querySelector("input")!;
      if (state === "hover") await userEvent.hover(pair.real);
      else if (!input.disabled) while (document.activeElement !== input) await userEvent.tab();
      compareCheckbox(report, pair);
    }
    await userEvent.unhover(document.body);
    report.done(cases.length * 15);
  });
});

test("Checkbox's defaults", async () => {
  const report = new Report();
  const [pair] = await mount("light", [{ name: "Checkbox default", real: <Checkbox>{LABEL}</Checkbox>, paper: <PaperCheckbox /> }]);
  compareCheckbox(report, pair!);
  report.done(15);
});

// ── Tabs ────────────────────────────────────────────────────────────────────

function compareTabs(report: Report, { name, real, paper }: { name: string; real: HTMLElement; paper: HTMLElement }) {
  const list = real.querySelector('[data-slot="tabs-list"]')!;
  report.styles(`${name} list`, list, paper, [...BOX, ...PADDING]);
  report.rect(`${name} list`, list, paper, list, paper);
  const tabs = [...list.querySelectorAll('[role="tab"]')];
  const drawn = [...paper.querySelectorAll('[layer-name="Tab"]')];
  report.value(`${name} tabs`, String(tabs.length), String(drawn.length));
  tabs.forEach((tab, i) => {
    const [match, at] = [drawn[i]!, `${name} tab ${i}`];
    const isSelected = tab.getAttribute("aria-selected") === "true";
    report.styles(at, tab, match, [...BOX.filter((prop) => prop !== "backgroundColor"), ...PADDING]);
    report.rect(at, tab, match, list, paper);
    // At full motion one indicator under the tabs paints the selected fill.
    const indicator = list.querySelector('[data-slot="tabs-indicator"]')!;
    report.styles(at, isSelected ? indicator : tab, match, ["backgroundColor", "borderTopLeftRadius"]);
    if (isSelected) report.rect(`${at} fill`, indicator, match, list, paper);
    const label = layer(match, "Label")!;
    report.styles(`${at} label`, tab, label, TEXT);
    report.rect(`${at} words`, words(tab), words(label), list, paper);
    const [count, chip] = [tab.querySelector('[data-slot="tabs-count"]'), layer(match, "Count")];
    report.value(`${at} count`, String(Boolean(count)), String(Boolean(chip)));
    if (!count || !chip) return;
    report.styles(`${at} count`, count, chip, [...BOX, ...PADDING]);
    report.styles(`${at} count`, count.querySelector('[data-slot="count"]')!, chip, TEXT);
    report.rect(`${at} count`, count, chip, list, paper);
  });
}

describe.each(SCHEMES)("Tabs in %s", (scheme) => {
  const LOOKS = (["enclosed", "ghost"] as const).flatMap((variant) => (["horizontal", "vertical"] as const).map((orientation) => ({ variant, orientation })));
  type State = "rest" | "hover" | "focus";
  /** `states` draws one Paper tab in the state the test then puts the real tab in. */
  const tabsCase = (look: (typeof LOOKS)[number], states: State[] = []): Case => {
    const shared = (i: number) => ({ ...look, scheme, state: states[i] ?? "rest" });
    return {
      name: `Tabs ${scheme} ${look.variant} ${look.orientation} ${states.join("/")}`,
      real: (
        <Tabs defaultValue="a" {...look}>
          <Tabs.List>
            <Tabs.Tab value="a">Overview</Tabs.Tab>
            <Tabs.Tab value="b" count={12}>Files</Tabs.Tab>
            <Tabs.Tab value="c" count={3}>Notes</Tabs.Tab>
            <Tabs.Tab value="d" isDisabled>Admin</Tabs.Tab>
          </Tabs.List>
        </Tabs>
      ),
      paper: (
        <PaperTabsList {...look} scheme={scheme}>
          {[
            <PaperTab key="a" {...shared(0)} isSelected>Overview</PaperTab>,
            <PaperTab key="b" {...shared(1)} count="12">Files</PaperTab>,
            <PaperTab key="c" {...shared(2)} count="3">Notes</PaperTab>,
            <PaperTab key="d" {...shared(3)} isDisabled>Admin</PaperTab>,
          ]}
        </PaperTabsList>
      ),
    };
  };
  const tab = (real: HTMLElement, i: number) => real.querySelectorAll<HTMLElement>('[role="tab"]')[i]!;

  test("every variant and orientation at rest", async () => {
    const report = new Report();
    for (const pair of await mount(scheme, LOOKS.map((look) => tabsCase(look)))) compareTabs(report, pair);
    report.done(LOOKS.length * 100);
  });

  test("hover, on an open and on the disabled tab", async () => {
    const report = new Report();
    for (const index of [1, 3]) {
      const states = [0, 1, 2, 3].map((i) => (i === index ? "hover" : "rest")) as State[];
      for (const pair of await mount(scheme, LOOKS.map((look) => tabsCase(look, states)))) {
        await userEvent.hover(tab(pair.real, index));
        compareTabs(report, pair);
      }
      await userEvent.unhover(document.body);
      await act(async () => root?.unmount());
      host?.remove();
    }
    report.done(LOOKS.length * 200);
  });

  test("focus, on the selected tab", async () => {
    const report = new Report();
    for (const pair of await mount(scheme, LOOKS.map((look) => tabsCase(look, ["focus"])))) {
      while (document.activeElement !== tab(pair.real, 0)) await userEvent.tab();
      compareTabs(report, pair);
    }
    report.done(LOOKS.length * 100);
  });
});

test("Tabs' defaults", async () => {
  const report = new Report();
  const [pair] = await mount("light", [
    {
      name: "Tabs default",
      real: (
        <Tabs defaultValue="a">
          <Tabs.List>
            <Tabs.Tab value="a">Overview</Tabs.Tab>
            <Tabs.Tab value="b" count={12}>Files</Tabs.Tab>
            <Tabs.Tab value="c">Activity</Tabs.Tab>
          </Tabs.List>
        </Tabs>
      ),
      paper: <PaperTabsList />,
    },
  ]);
  compareTabs(report, pair!);
  report.done(80);
});
