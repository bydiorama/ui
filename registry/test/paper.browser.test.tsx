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

import { Avatar, type AvatarProps } from "@/ui/avatar/avatar.tsx";
import { Badge } from "@/ui/badge/badge.tsx";
import { Button, type ButtonProps } from "@/ui/button/button.tsx";
import { Checkbox } from "@/ui/checkbox/checkbox.tsx";
import { Meter, type MeterProps } from "@/ui/meter/meter.tsx";
import { Progress } from "@/ui/progress/progress.tsx";
import { Skeleton } from "@/ui/skeleton/skeleton.tsx";
import { Switch } from "@/ui/switch/switch.tsx";
import { Tabs } from "@/ui/tabs/tabs.tsx";
import { Thumbnail } from "@/ui/thumbnail/thumbnail.tsx";

import dark from "../../packages/tokens/dtcg/theme-zero/dark.tokens.json";
import { darkName, paperColors } from "../../scripts/lib/paper-color.mjs";
import PaperAvatarGroup from "../ui/avatar/avatar-group.paper.tsx";
import PaperAvatar from "../ui/avatar/avatar.paper.tsx";
import PaperBadge from "../ui/badge/badge.paper.tsx";
import PaperButton from "../ui/button/button.paper.tsx";
import PaperCheckbox from "../ui/checkbox/checkbox.paper.tsx";
import PaperMeter from "../ui/meter/meter.paper.tsx";
import PaperProgress from "../ui/progress/progress.paper.tsx";
import PaperSkeleton from "../ui/skeleton/skeleton.paper.tsx";
import PaperSwitch from "../ui/switch/switch.paper.tsx";
import PaperTabsList from "../ui/tabs/tabs-list.paper.tsx";
import PaperTab from "../ui/tabs/tabs-tab.paper.tsx";
import PaperThumbnailGroup from "../ui/thumbnail/thumbnail-group.paper.tsx";
import PaperThumbnail from "../ui/thumbnail/thumbnail.paper.tsx";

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
    // A shadow's alpha is a color-mix in Paper, which computes to this form.
    .replace(/color\(srgb ([\d.]+) ([\d.]+) ([\d.]+) \/ ([\d.]+)\)/g, (_, r, g, b, a) => `rgba(${[r, g, b].map((part) => Math.round(Number(part) * 255)).join(", ")}, ${a})`)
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

// ── Badge ───────────────────────────────────────────────────────────────────

type Pair = { name: string; real: HTMLElement; paper: HTMLElement };

/** One piece of text that both sides show, or neither does. */
function compareText(report: Report, at: string, shown: Element | null | undefined, match: Element | null, { real, paper }: Pair) {
  report.value(at, String(Boolean(shown)), String(Boolean(match)));
  if (!shown || !match) return;
  report.styles(at, shown, match, TEXT);
  report.value(`${at} text`, words(shown).toString(), words(match).toString());
  report.rect(`${at} words`, words(shown), words(match), real, paper);
}

describe.each(SCHEMES)("Badge in %s", (scheme) => {
  test("every look, size and shape, with and without an icon", async () => {
    const report = new Report();
    const LOOKS = [{}, { isSelected: true }, ...(["neutral", "info", "success", "warning", "danger"] as const).map((intent) => ({ intent }))];
    const cases = LOOKS.flatMap((look) =>
      (["md", "sm"] as const).flatMap((size) =>
        (["soft", "full"] as const).flatMap((shape) =>
          [{}, { iconEnd: <Plus size={size === "md" ? 16 : 12} /> }, { icon: <Plus size={size === "md" ? 16 : 12} /> }].map((slot): Case => {
            const shared = { size, shape, ...slot };
            return {
              name: `Badge ${scheme} ${JSON.stringify(look)} ${size} ${shape} ${Object.keys(slot)}`,
              real: <Badge {...look} {...shared}>Ready</Badge>,
              paper: <PaperBadge {...look} {...shared} scheme={scheme}>Ready</PaperBadge>,
            };
          }),
        ),
      ),
    );
    for (const pair of await mount(scheme, cases)) {
      const { name, real, paper } = pair;
      report.rect(name, real, paper, real, paper);
      report.styles(name, real, paper, [...BOX, ...PADDING]);
      compareText(report, `${name} label`, real, layer(paper, "Label"), pair);
      const icons = [real, paper].map((side) => side.querySelector("svg"));
      report.value(`${name} icon`, String(Boolean(icons[0])), String(Boolean(icons[1])));
      if (icons[0] && icons[1]) report.rect(`${name} icon`, icons[0], icons[1], real, paper);
    }
    report.done(cases.length * 25);
  });
});

// ── Avatar ──────────────────────────────────────────────────────────────────

const PHOTO = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='9' height='9'/%3E";

function compareAvatar(report: Report, pair: Pair) {
  const { name, real, paper } = pair;
  const [frame, drawn] = [real.querySelector('[data-slot="avatar-frame"]')!, layer(paper, "Frame")!];
  report.rect(name, real, paper, real, paper);
  report.styles(`${name} frame`, frame, drawn, BOX);
  report.rect(`${name} frame`, frame, drawn, real, paper);
  compareText(report, `${name} initials`, real.querySelector('[data-slot="avatar-initials"]'), layer(paper, "Initials"), pair);
  for (const [slot, part] of [["avatar-image", "Photo"], ["avatar-status", "Status dot"]] as const) {
    const [shown, match] = [real.querySelector(`[data-slot="${slot}"]`), layer(paper, part)];
    report.value(`${name} ${part}`, String(Boolean(shown)), String(Boolean(match)));
    if (!shown || !match) continue;
    report.rect(`${name} ${part}`, shown, match, real, paper);
    if (part === "Photo") report.value(`${name} fit`, getComputedStyle(shown).objectFit, getComputedStyle(match).objectFit);
    else report.styles(`${name} ${part}`, shown, match, [...BOX, ...OUTLINE]);
  }
}

describe.each(SCHEMES)("Avatar in %s", (scheme) => {
  const AVATAR_SIZES = ["lg", "md", "sm"] as const;
  const SHAPES = ["soft", "full"] as const;

  test("every size, shape, form and status", async () => {
    const report = new Report();
    const FORMS: { name: string; src?: string; initials?: string }[] = [
      { name: "Miroslava Vrbová" }, { name: "Cher" }, { name: "  ana  maria de souza " }, { name: "Eva", src: PHOTO }, { name: "Eva", initials: "É" },
    ];
    const cases = AVATAR_SIZES.flatMap((size) =>
      SHAPES.flatMap((shape) =>
        FORMS.flatMap((form) =>
          ([undefined, "success", "neutral", "danger"] as const).map((intent): Case => ({
            name: `Avatar ${scheme} ${size} ${shape} ${JSON.stringify(form).slice(0, 40)} ${intent}`,
            real: <Avatar {...({ ...form, size, shape, ...(intent ? { intent, statusLabel: "Status" } : {}) } as AvatarProps)} />,
            paper: <PaperAvatar {...form} size={size} shape={shape} {...(intent ? { intent } : {})} scheme={scheme} />,
          })),
        ),
      ),
    );
    for (const pair of await mount(scheme, cases)) compareAvatar(report, pair);
    report.done(cases.length * 15);
  });

  test("groups, whole and cut short", async () => {
    const report = new Report();
    const NAMES = ["Miroslava Vrbová", "Tomáš Novák", "Eva Horváthová", "Ján Kováč"];
    const cases = AVATAR_SIZES.flatMap((size) =>
      SHAPES.flatMap((shape) =>
        [0, 2].map((max): Case => ({
          name: `Avatar.Group ${scheme} ${size} ${shape} ${max}`,
          real: (
            <Avatar.Group size={size} shape={shape} {...(max ? { max, overflowLabel: "2 more" } : {})}>
              {NAMES.map((name) => <Avatar key={name} name={name} size={size} shape={shape} />)}
            </Avatar.Group>
          ),
          paper: (
            <PaperAvatarGroup size={size} shape={shape} max={max} scheme={scheme}>
              {NAMES.map((name) => <PaperAvatar key={name} name={name} size={size} shape={shape} scheme={scheme} />)}
            </PaperAvatarGroup>
          ),
        })),
      ),
    );
    for (const pair of await mount(scheme, cases)) {
      const { name, real, paper } = pair;
      report.rect(name, real, paper, real, paper);
      const [seats, drawn] = [[...real.children], [...paper.children]];
      report.value(`${name} seats`, String(seats.length), String(drawn.length));
      seats.forEach((seat, i) => {
        report.rect(`${name} seat ${i}`, seat, drawn[i]!, real, paper);
        report.styles(`${name} seat ${i}`, seat, drawn[i]!, ["boxShadow", "borderTopLeftRadius"]);
      });
      const more = real.querySelector('[data-slot="avatar-overflow"]');
      const match = layer(paper, "Overflow");
      if (more && match) report.styles(`${name} overflow`, more, match, ["backgroundColor"]);
      compareText(report, `${name} count`, more?.firstElementChild, layer(paper, "Count"), pair);
    }
    report.done(cases.length * 22);
  });
});

// ── Switch ──────────────────────────────────────────────────────────────────

function compareSwitch(report: Report, pair: Pair) {
  const { name, real, paper } = pair;
  report.rect(name, real, paper, real, paper);
  for (const [slot, part] of [["track", "Track"], ["thumb", "Thumb"]] as const) {
    const [shown, match] = [real.querySelector(`[data-slot="${slot}"]`)!, layer(paper, part)!];
    report.styles(`${name} ${slot}`, shown, match, BOX);
    report.rect(`${name} ${slot}`, shown, match, real, paper);
  }
  for (const [slot, part] of [["label", "Label"], ["description", "Description"]] as const) {
    const text = real.querySelector(`[data-slot="${slot}"]`);
    compareText(report, `${name} ${slot}`, text?.closest(".sr-only") ? null : text, layer(paper, part), pair);
  }
}

describe.each(SCHEMES)("Switch in %s", (scheme) => {
  const VALUES = [{}, { isChecked: true }];
  const switchCase = (props: object, state: "rest" | "hover" | "focus" = "rest"): Case => ({
    name: `Switch ${scheme} ${JSON.stringify(props)} ${state}`,
    real: <Switch {...props} onCheckedChange={() => {}}>{LABEL}</Switch>,
    paper: <PaperSwitch {...props} scheme={scheme} state={state}>{LABEL}</PaperSwitch>,
  });

  test("every value, layout and description at rest", async () => {
    const report = new Report();
    const layouts = [{}, { labelPlacement: "start" }, { description: DESCRIPTION }, { labelPlacement: "start", description: DESCRIPTION }, { isLabelHidden: true }];
    const cases = VALUES.flatMap((value) => [{}, { isDisabled: true }].flatMap((flags) => layouts.map((layout) => switchCase({ ...value, ...flags, ...layout }))));
    for (const pair of await mount(scheme, cases)) compareSwitch(report, pair);
    report.done(cases.length * 22);
  });

  test.each(["hover", "focus"] as const)("every value, %s", async (state) => {
    const report = new Report();
    const cases = VALUES.flatMap((value) => [value, { ...value, isDisabled: true }]).map((props) => switchCase(props, state));
    for (const pair of await mount(scheme, cases)) {
      const input = pair.real.querySelector("input")!;
      if (state === "hover") await userEvent.hover(pair.real);
      else if (!input.disabled) while (document.activeElement !== input) await userEvent.tab();
      compareSwitch(report, pair);
    }
    await userEvent.unhover(document.body);
    report.done(cases.length * 22);
  });
});

// ── Progress ────────────────────────────────────────────────────────────────

describe.each(SCHEMES)("Progress in %s", (scheme) => {
  test("every size, label and value", async () => {
    const report = new Report();
    const VALUES = [{ value: 0 }, { value: 62 }, { value: 3, max: 4 }, { value: 140 }, { value: 5, max: 0 }];
    const TEXTS = [{}, { hasValueText: true }, { isLabelHidden: true }, { isLabelHidden: true, hasValueText: true }];
    const cases = (["md", "sm", "xs"] as const).flatMap((size) =>
      VALUES.flatMap((value) =>
        TEXTS.map((text): Case => {
          const props = { label: "Usage", size, ...value, ...text };
          return { name: `Progress ${scheme} ${JSON.stringify(props)}`, real: <Progress {...props} />, paper: <PaperProgress {...props} scheme={scheme} /> };
        }),
      ),
    );
    for (const pair of await mount(scheme, cases)) {
      const { name, real, paper } = pair;
      report.rect(name, real, paper, real, paper);
      for (const [slot, part] of [["track", "Track"], ["fill", "Fill"]] as const) {
        const [shown, match] = [real.querySelector(`[data-slot="${slot}"]`)!, layer(paper, part)!];
        report.styles(`${name} ${slot}`, shown, match, BOX);
        report.rect(`${name} ${slot}`, shown, match, real, paper);
      }
      for (const [slot, part] of [["progress-label", "Label"], ["progress-value", "Value"]] as const) {
        const text = real.querySelector(`[data-slot="${slot}"]`);
        compareText(report, `${name} ${slot}`, text?.closest(".sr-only") ? null : text, layer(paper, part), pair);
      }
    }
    report.done(cases.length * 22);
  });

  test("segmented: every size, label and number of steps", async () => {
    const report = new Report();
    const VALUES = [{ value: 0, max: 3 }, { value: 4, max: 6 }, { value: 3.9, max: 6 }, { value: 20, max: 12 }, { value: 1, max: 2.6 }];
    const cases = (["md", "sm", "xs"] as const).flatMap((size) =>
      VALUES.flatMap((value) =>
        [{ hasValueText: true }, { isLabelHidden: true }].map((text): Case => {
          const props = { label: "Steps", variant: "segmented" as const, size, ...value, ...text };
          return { name: `Progress ${scheme} ${JSON.stringify(props)}`, real: <Progress {...props} />, paper: <PaperProgress {...props} scheme={scheme} /> };
        }),
      ),
    );
    for (const pair of await mount(scheme, cases)) {
      const { name, real, paper } = pair;
      report.rect(name, real, paper, real, paper);
      const shown = Array.from(real.querySelector('[data-slot="track"]')!.children);
      const drawn = Array.from(layer(paper, "Segments")!.children);
      report.value(`${name} segments`, String(shown.length), String(drawn.length));
      shown.forEach((segment, step) => {
        report.styles(`${name} segment ${step}`, segment, drawn[step]!, BOX);
        report.rect(`${name} segment ${step}`, segment, drawn[step]!, real, paper);
      });
      const text = real.querySelector('[data-slot="progress-value"]');
      compareText(report, `${name} value`, text, layer(paper, "Value"), pair);
    }
    report.done(cases.length * 22);
  });
});

// ── Meter ───────────────────────────────────────────────────────────────────

describe.each(SCHEMES)("Meter in %s", (scheme) => {
  test("both shapes, every reading, status, target and empty state", async () => {
    const report = new Report();
    const READINGS = [
      { value: 0 }, { value: 30 }, { value: 62 }, { value: 100 }, { value: 900, min: 400, max: 1000 }, { value: -5 },
      { value: 62, isLoading: true }, { value: 412, max: 600, valueText: "412 of 600" },
      { value: null, emptyText: "No data yet" }, { value: null, emptyText: "No data yet", isLoading: true },
    ];
    const STATUSES = [{}, { intent: "warning", statusText: "near limit" }, { intent: "danger", statusText: "over limit" }];
    const LOOKS = [
      {}, { isLabelHidden: true }, { target: 80, targetText: "Goal" }, { target: 40, targetText: "Goal" },
      { shape: "radial" }, { shape: "radial", isLabelHidden: true },
    ];
    const cases = LOOKS.flatMap((look) =>
      READINGS.flatMap((reading) =>
        STATUSES.map((status): Case => {
          const props = { label: "Storage", ...look, ...reading, ...status };
          const { value, ...drawn } = props;
          return {
            name: `Meter ${scheme} ${JSON.stringify(props)}`,
            real: <Meter {...(props as unknown as MeterProps)} />,
            paper: <PaperMeter {...(drawn as object)} {...(value === null ? {} : { value })} scheme={scheme} />,
          };
        }),
      ),
    );
    for (const pair of await mount(scheme, cases)) {
      const { name, real, paper } = pair;
      const at = (slot: string) => real.querySelector(`[data-slot="meter-${slot}"]`);
      report.rect(name, real, paper, real, paper);
      for (const [slot, part] of [["value", "Value"], ["empty", "Empty text"], ["status", "Status text"], ["label", "Label"], ["target-label", "Target text"]] as const) {
        const text = at(slot);
        compareText(report, `${name} ${slot}`, text?.closest(".sr-only") ? null : text, layer(paper, part), pair);
      }
      if (real.dataset.shape === "radial") {
        const parts = [real, paper].map((side) => [...side.querySelectorAll("svg > *")]);
        report.value(`${name} arcs`, String(parts[0]!.length), String(parts[1]!.length));
        parts[0]!.forEach((part, i) => {
          const match = parts[1]![i];
          if (!match) return;
          for (const key of ["stroke", "strokeWidth", "strokeLinecap", "fill"] as const) report.value(`${name} arc ${i} ${key}`, getComputedStyle(part)[key], getComputedStyle(match)[key]);
          for (const key of ["d", "cx", "cy", "r"]) report.value(`${name} arc ${i} ${key}`, part.getAttribute(key) ?? "", match.getAttribute(key) ?? "");
        });
        report.rect(`${name} ring`, real.querySelector("svg")!, paper.querySelector("svg")!, real, paper);
        continue;
      }
      for (const [slot, part] of [["track", "Track"], ["fill", "Fill"], ["target", "Target"]] as const) {
        const [shown, match] = [at(slot), layer(paper, part)];
        report.value(`${name} ${slot}`, String(Boolean(shown)), String(Boolean(match)));
        if (!shown || !match) continue;
        report.rect(`${name} ${slot}`, shown, match, real, paper);
        if (slot === "target") {
          for (const key of ["borderLeftWidth", "borderLeftColor", "borderLeftStyle"] as const) report.value(`${name} target ${key}`, getComputedStyle(shown)[key], getComputedStyle(match)[key]);
        } else report.styles(`${name} ${slot}`, shown, match, BOX);
      }
    }
    report.done(cases.length * 20);
  });
});

// ── Skeleton ────────────────────────────────────────────────────────────────

test.each(SCHEMES)("Skeleton in %s", async (scheme) => {
  const report = new Report();
  const [pair] = await mount(scheme, [{ name: `Skeleton ${scheme}`, real: <Skeleton />, paper: <PaperSkeleton scheme={scheme} /> }]);
  report.rect("Skeleton", pair!.real, pair!.paper, pair!.real, pair!.paper);
  report.styles("Skeleton", pair!.real, pair!.paper, BOX);
  report.done(8);
});

// ── Thumbnail ───────────────────────────────────────────────────────────────

describe.each(SCHEMES)("Thumbnail in %s", (scheme) => {
  const thumbnailCase = (isLoading: boolean, state: "rest" | "hover" | "focus"): Case => ({
    name: `Thumbnail ${scheme} ${isLoading ? "loading " : ""}${state}`,
    real: <Thumbnail src={PHOTO} alt="Plan" isLoading={isLoading} onRemove={() => {}} removeLabel="Remove Plan" />,
    paper: <PaperThumbnail src={PHOTO} isLoading={isLoading} state={state} scheme={scheme} />,
  });

  test.each(["rest", "hover", "focus"] as const)("picture and loading, %s", async (state) => {
    const report = new Report();
    const cases = [false, true].map((isLoading) => thumbnailCase(isLoading, state));
    for (const { name, real, paper } of await mount(scheme, cases)) {
      const remove = real.querySelector("button")!;
      if (state === "hover") await userEvent.hover(real);
      if (state === "focus") while (document.activeElement !== remove) await userEvent.tab();
      report.rect(name, real, paper, real, paper);
      const [frame, drawn] = [real.querySelector('[data-slot="thumbnail-frame"]')!, layer(paper, "Frame")!];
      report.rect(`${name} frame`, frame, drawn, real, paper);
      report.styles(`${name} frame`, frame, drawn, [...BOX, ...OUTLINE]);

      const [image, picture] = [real.querySelector("img"), layer(paper, "Picture")];
      report.value(`${name} picture`, String(Boolean(image)), String(Boolean(picture)));
      if (image && picture) report.rect(`${name} picture`, image, picture, real, paper);
      const [spinner, ring] = [real.querySelector('[data-slot="thumbnail-spinner"]'), layer(paper, "Spinner")];
      report.value(`${name} spinner`, String(Boolean(spinner)), String(Boolean(ring)));
      if (spinner && ring) {
        report.rect(`${name} spinner`, spinner, ring, real, paper);
        const [edge, [track, arc]] = [getComputedStyle(spinner), [...ring.children].map((part) => getComputedStyle(part))];
        report.value(`${name} spinner track`, edge.borderBottomColor, track!.stroke);
        report.value(`${name} spinner arc`, edge.borderTopColor, arc!.stroke);
      }

      const match = layer(paper, "Remove");
      report.value(`${name} remove`, String(getComputedStyle(remove).opacity === "1"), String(Boolean(match)));
      if (match) {
        report.rect(`${name} remove`, remove, match, real, paper);
        report.styles(`${name} remove`, remove, match, [...BOX, ...PADDING]);
        const [icon, cross] = [remove.querySelector("svg")!, layer(match, "Cross")!];
        report.rect(`${name} cross`, icon, cross, real, paper);
        report.value(`${name} cross`, icon.querySelector("path")!.getAttribute("d")!, cross.querySelector("path")!.getAttribute("d")!);
        report.value(`${name} cross colour`, getComputedStyle(remove).color, getComputedStyle(cross).fill);
      }
    }
    await userEvent.unhover(document.body);
    report.done(cases.length * 20);
  });

  test("groups, spaced, stacked, spread and cut short", async () => {
    const report = new Report();
    const FILES = ["a", "b", "c", "d"];
    const LOOKS = [{ isStacked: false }, { isStacked: true }, { isStacked: true, state: "hover" as const }];
    const cases = LOOKS.flatMap(({ isStacked, state }) =>
      [0, 2].map((max): Case => ({
        name: `Thumbnail.Group ${scheme} ${isStacked} ${state} ${max}`,
        real: (
          <Thumbnail.Group isStacked={isStacked} {...(max ? { max, overflowLabel: "2 more" } : {})}>
            {FILES.map((file) => <Thumbnail key={file} src={PHOTO} alt={file} />)}
          </Thumbnail.Group>
        ),
        paper: (
          <PaperThumbnailGroup isStacked={isStacked} max={max} scheme={scheme} {...(state ? { state } : {})}>
            {FILES.map((file) => <PaperThumbnail key={file} src={PHOTO} scheme={scheme} />)}
          </PaperThumbnailGroup>
        ),
      })),
    );
    for (const pair of await mount(scheme, cases)) {
      const { name, real, paper } = pair;
      if (name.includes("hover")) await userEvent.hover(real);
      report.rect(name, real, paper, real, paper);
      const [seats, drawn] = [[...real.children], [...paper.children]];
      report.value(`${name} seats`, String(seats.length), String(drawn.length));
      seats.forEach((seat, i) => report.rect(`${name} seat ${i}`, seat, drawn[i]!, real, paper));
      const [more, match] = [real.querySelector('[data-slot="thumbnail-overflow"]'), layer(paper, "Overflow")];
      if (more && match) report.styles(`${name} overflow`, more, match, [...BOX, ...OUTLINE]);
      compareText(report, `${name} count`, more?.firstElementChild, layer(paper, "Count"), pair);
    }
    await userEvent.unhover(document.body);
    report.done(cases.length * 18);
  });
});

// ── Defaults ────────────────────────────────────────────────────────────────

test("the defaults of every component that needs no more than its content", async () => {
  const report = new Report();
  const cases: Case[] = [
    { name: "Badge default", real: <Badge isSelected={false}>Badge</Badge>, paper: <PaperBadge /> },
    { name: "Avatar default", real: <Avatar name="Miroslava Vrbová" />, paper: <PaperAvatar /> },
    { name: "Switch default", real: <Switch>Email notifications</Switch>, paper: <PaperSwitch /> },
    { name: "Progress default", real: <Progress label="Usage" value={62} />, paper: <PaperProgress /> },
    { name: "Meter default", real: <Meter label="Storage" value={62} />, paper: <PaperMeter /> },
    { name: "Thumbnail default", real: <Thumbnail src={PHOTO} alt="" />, paper: <PaperThumbnail /> },
    {
      name: "Avatar.Group default",
      real: (
        <Avatar.Group>
          {["Miroslava Vrbová", "Tomáš Novák", "Eva Horváthová"].map((name) => <Avatar key={name} name={name} />)}
        </Avatar.Group>
      ),
      paper: <PaperAvatarGroup />,
    },
    {
      name: "Thumbnail.Group default",
      real: <Thumbnail.Group>{["a", "b", "c"].map((file) => <Thumbnail key={file} src={PHOTO} alt={file} />)}</Thumbnail.Group>,
      paper: <PaperThumbnailGroup />,
    },
  ];
  for (const { name, real, paper } of await mount("light", cases)) {
    report.rect(name, real, paper, real, paper);
    report.value(`${name} layers`, real.querySelector(".sr-only") ? "" : real.innerText.replace(/\s+/g, " "), real.querySelector(".sr-only") ? "" : paper.innerText.replace(/\s+/g, " "));
  }
  report.done(cases.length * 5);
});
