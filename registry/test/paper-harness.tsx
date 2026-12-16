/**
 * What the Paper render checks share: both halves mounted side by side, and a
 * report of every difference. The tests say what to compare; see
 * `paper.browser.test.tsx` for what a pass does and does not prove.
 */
import { afterEach, expect } from "vitest";
import { userEvent } from "vitest/browser";
import { createRoot, type Root } from "react-dom/client";
import { act, useState, type ReactElement } from "react";

import dark from "../../packages/tokens/dtcg/theme-zero/dark.tokens.json";
import { darkName, paperColors } from "../../scripts/lib/paper-color.mjs";

export const SCHEMES = ["light", "dark"] as const;
const STYLE =
  `:root{${paperColors(dark).map(([name, value]) => `${darkName(name)}:${value}`).join(";")}}` +
  // At rest, not on the way there: a colour read mid-transition matches nothing.
  "*,*::before,*::after{transition:none!important;animation:none!important}";

export interface Case {
  name: string;
  real: ReactElement;
  paper: ReactElement;
}

let root: Root | null = null;
let host: HTMLElement | null = null;

/** Clears the page. The harness does it after each test; a test that mounts twice calls it in between. */
export async function unmount() {
  await act(async () => root?.unmount());
  host?.remove();
  root = host = null;
}
afterEach(unmount);

/** Mounts every case at once, each half in its own 320px row, and returns the two roots per case. */
export async function mount(scheme: (typeof SCHEMES)[number], cases: Case[]) {
  host = document.createElement("div");
  document.body.append(host);
  // The pointer stays where the last test file left it, and what is drawn under
  // it paints hover. Park it in the far corner before anything is drawn.
  const corner = document.createElement("div");
  corner.style.cssText = "position:fixed;right:0;bottom:0;width:4px;height:4px";
  host.append(corner);
  await userEvent.hover(corner);
  corner.remove();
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
          <section key={name} data-case="">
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
    const section = host!.querySelectorAll("[data-case]")[i]!;
    const first = (side: string) => section.querySelector<HTMLElement>(`[data-half="${side}"]`)!.firstElementChild as HTMLElement;
    return { name, real: first("real"), paper: first("paper") };
  });
}

/** An oklab() colour, which is how a Tailwind opacity modifier computes, as the rgba() its Paper color-mix gives. */
function oklabToRgba(_: string, ...parts: string[]) {
  const [l, a, b] = parts.slice(0, 3).map(Number) as [number, number, number];
  const [L, M, S] = [l + 0.3963377774 * a + 0.2158037573 * b, l - 0.1055613458 * a - 0.0638541728 * b, l - 0.0894841775 * a - 1.291485548 * b].map((v) => v ** 3) as [number, number, number];
  const linear = [4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S, -1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S, -0.0041960863 * L - 0.7034186147 * M + 1.707614701 * S];
  const rgb = linear.map((v) => Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055)));
  return `rgba(${rgb.join(", ")}, ${parts[3]})`;
}

/** Drops the shadows Tailwind composes but does not paint, and float noise, so one ring reads the same on both sides. */
function normal(value: string) {
  return value
    .replace(/oklab\(([-\d.e]+) ([-\d.e]+) ([-\d.e]+) \/ ([\d.]+)\)/g, oklabToRgba)
    // A shadow's alpha is a color-mix in Paper, which computes to this form.
    .replace(/color\(srgb ([\d.]+) ([\d.]+) ([\d.]+) \/ ([\d.]+)\)/g, (_, r, g, b, a) => `rgba(${[r, g, b].map((part) => Math.round(Number(part) * 255)).join(", ")}, ${a})`)
    .split(/,\s*(?![^(]*\))/)
    .filter((part) => !/^rgba\(0, 0, 0, 0\) .*px/.test(part) && !/ 0px 0px 0px 0px( inset)?$/.test(part))
    .join(", ")
    // Nothing left to paint is the same as no shadow.
    .replace(/^$/, "none")
    .replace(/-?\d+\.\d+/g, (n) => String(Math.round(Number(n) * 100) / 100));
}

export const BOX = ["backgroundColor", "boxShadow", "borderTopLeftRadius", "borderTopWidth", "borderTopStyle", "borderTopColor"] as const;
export const PADDING = ["paddingLeft", "paddingRight", "paddingTop", "paddingBottom"] as const;
export const TEXT = ["color", "fontFamily", "fontSize", "fontWeight", "lineHeight", "letterSpacing", "fontVariantNumeric"] as const;
export const OUTLINE = ["outlineStyle", "outlineWidth", "outlineColor", "outlineOffset"] as const;
type Style = (typeof BOX)[number] | (typeof PADDING)[number] | (typeof TEXT)[number] | (typeof OUTLINE)[number];

/** Collects differences, so one run lists every one of them instead of the first. */
export class Report {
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

export const layer = (paper: Element, name: string) =>
  paper.getAttribute("layer-name") === name ? paper : paper.querySelector(`[layer-name="${name}"]`);

/** The words as painted, wherever each side put them. */
export function words(element: Element) {
  const text = document.createTreeWalker(element, NodeFilter.SHOW_TEXT).nextNode();
  if (!text) throw new Error("no text to measure");
  const range = document.createRange();
  range.selectNodeContents(text);
  return range;
}

export type Pair = { name: string; real: HTMLElement; paper: HTMLElement };

/** One piece of text that both sides show, or neither does. */
export function compareText(report: Report, at: string, shown: Element | null | undefined, match: Element | null | undefined, { real, paper }: Pair) {
  report.value(at, String(Boolean(shown)), String(Boolean(match)));
  if (!shown || !match) return;
  report.styles(at, shown, match, TEXT);
  report.value(`${at} text`, words(shown).toString(), words(match).toString());
  report.rect(`${at} words`, words(shown), words(match), real, paper);
}

/** One part both sides draw, or neither: its box, and its place in the whole. */
export function comparePart(report: Report, at: string, shown: Element | null | undefined, match: Element | null | undefined, { real, paper }: Pair, props: Parameters<Report["styles"]>[3] = [...BOX, ...PADDING]) {
  report.value(`${at} drawn`, String(Boolean(shown)), String(Boolean(match)));
  if (!shown || !match) return;
  report.rect(at, shown, match, real, paper);
  report.styles(at, shown, match, props);
}

/** Every icon in order: its place, its shape, and its colour where the component picks it. `except` leaves out what is inside a part compared by itself. */
export function compareIcons(report: Report, at: string, { real, paper }: Pair, except = "") {
  // An IconSwap keeps both of its icons rendered, and shows one.
  const [icons, drawn] = [real, paper].map((side) => [...side.querySelectorAll('svg:not([layer-name="Spinner"])')].filter((icon) => icon.checkVisibility({ opacityProperty: true }) && !(except && icon.closest(except)))) as [Element[], Element[]];
  report.value(`${at} icons`, String(icons.length), String(drawn.length));
  icons.forEach((icon, i) => {
    const match = drawn[i];
    if (!match) return;
    report.rect(`${at} icon ${i}`, icon, match, real, paper);
    report.value(`${at} icon ${i} shape`, icon.querySelector("path")!.getAttribute("d")!, match.querySelector("path")!.getAttribute("d")!);
    // A slot's icon keeps its own colour in Paper; only the component's own are compared.
    if (match.hasAttribute("layer-name")) report.value(`${at} icon ${i} colour`, getComputedStyle(icon.querySelector("path")!).fill, getComputedStyle(match.querySelector("path")!).fill);
  });
}

/** Renders a panel whose portal lands in this element instead of the body. */
export function Inside({ children }: { children: (container: HTMLElement) => ReactElement }) {
  const [element, setElement] = useState<HTMLElement | null>(null);
  return <div ref={setElement} style={{ width: "100%" }}>{element && children(element)}</div>;
}

/** Opens the panels one by one and hands each to `compare` with the panel itself as the real side. */
export async function eachPanel(scheme: (typeof SCHEMES)[number], slot: string, cases: Case[], compare: (pair: Pair) => Promise<void> | void) {
  for (const one of cases) {
    const [pair] = await mount(scheme, [one]);
    const find = () => pair!.real.querySelector<HTMLElement>(`[data-slot="${slot}"]`);
    for (let i = 0; i < 40 && !find(); i++) await act(async () => new Promise((done) => setTimeout(done, 25)));
    const real = find();
    if (!real) throw new Error(`${one.name}: the panel never opened`);
    await compare({ ...pair!, real });
    await unmount();
  }
}

const isShown = (element: Element) => element.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !element.closest(".sr-only");
// Count sets each figure in a box of its own, side by side. Together they are one stretch of words.
const isInline = (element: Element) => element.closest('[data-slot="count"]') !== null || /^(inline|contents)$/.test(getComputedStyle(element).display);

interface Run {
  range: Range;
  element: Element;
  block: Element;
  styles: string;
  text: string;
}

/** Every stretch of words in one style, in order. Where one side has two nodes and the other has one, they are the same stretch. */
function runsOf(side: Element): Run[] {
  const runs: Run[] = [];
  const walker = document.createTreeWalker(side, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const element = node.parentElement!;
    const text = node.textContent ?? "";
    if (!text || element.closest("svg, textarea, style") || !isShown(element)) continue;
    let block = element;
    while (block !== side && isInline(block)) block = block.parentElement!;
    const computed = getComputedStyle(element);
    const styles = TEXT.map((prop) => computed[prop]).join("|");
    const last = runs.at(-1);
    if (last && last.block === block && last.styles === styles) {
      last.range.setEnd(node, text.length);
      last.text += text;
      continue;
    }
    const range = document.createRange();
    range.selectNodeContents(node);
    runs.push({ range, element, block, styles, text });
  }
  return runs.filter((run) => run.text.trim());
}

const CORNERS = ["borderTopLeftRadius", "borderTopRightRadius", "borderBottomRightRadius", "borderBottomLeftRadius"] as const;
const EDGES = ["Top", "Right", "Bottom", "Left"] as const;
const CLEAR = /^(rgba\(0, 0, 0, 0\)|transparent)$/;

/** What a box paints, as text, or nothing when it paints nothing. */
function paintOf(element: Element): string {
  const s = getComputedStyle(element);
  const paint: string[] = [];
  if (!CLEAR.test(s.backgroundColor)) paint.push(`fill ${normal(s.backgroundColor)}`);
  if (s.backgroundImage !== "none") paint.push(`image ${normal(s.backgroundImage.replace(/([\d.]+)px/g, (_, px: string) => `${(Number(px) / element.clientHeight) * 100}%`))}`);
  // A ring inside the box in the colour of its own fill cannot be seen.
  const fill = normal(s.backgroundColor);
  const shadow = normal(s.boxShadow).split(/,\s*(?![^(]*\))/).filter((part) => !(part.startsWith(`${fill} 0px 0px 0px `) && part.endsWith("inset"))).join(", ");
  if (shadow && shadow !== "none") paint.push(`shadow ${shadow}`);
  for (const edge of EDGES) {
    if (s[`border${edge}Style`] !== "none" && s[`border${edge}Width`] !== "0px" && !CLEAR.test(s[`border${edge}Color`])) paint.push(`${edge.toLowerCase()} edge ${normal(`${s[`border${edge}Width`]} ${s[`border${edge}Style`]} ${s[`border${edge}Color`]}`)}`);
  }
  if (s.outlineStyle !== "none" && s.outlineWidth !== "0px" && !CLEAR.test(s.outlineColor)) paint.push(`outline ${s.outlineStyle} ${s.outlineWidth} ${s.outlineOffset} ${normal(s.outlineColor)}`);
  if (paint.length) paint.push(`corners ${normal(CORNERS.map((corner) => s[corner]).join(" "))}`);
  return paint.join("; ");
}

/** Every shape of an icon: where it is in the icon, and its paint when the component picks it. */
function shapesOf(icon: Element, hasPaint: boolean): string {
  return [...icon.querySelectorAll("path, circle")]
    .map((shape) => {
      const s = getComputedStyle(shape);
      const place = shape.tagName === "path" ? shape.getAttribute("d") : ["cx", "cy", "r"].map((name) => Math.round(Number(shape.getAttribute(name)) * 100) / 100).join(" ");
      const opacity = Math.round(Number(s.opacity) * 100) / 100;
      const line = s.stroke === "none" ? "" : ` line ${normal(s.stroke)} ${parseFloat(s.strokeWidth)}`;
      return hasPaint ? `${place} fill ${normal(s.fill)}${line} at ${opacity}` : place;
    })
    .join(" | ");
}

/** The same shapes, when every number is the same to the rounding of the last decimal. */
function isSameShape(shown: string, match: string): boolean {
  const NUMBER = /-?\d*\.?\d+/g;
  if (shown.replace(NUMBER, "#") !== match.replace(NUMBER, "#")) return false;
  const matches = match.match(NUMBER) ?? [];
  return (shown.match(NUMBER) ?? []).every((number, i) => Math.abs(Number(number) - Number(matches[i])) < 0.015);
}

/**
 * Everything both sides draw, found by walking them: the words, the painted
 * boxes, the icons and the pictures, in order. Nothing has to be listed, so
 * nothing can be left out. `except` is for boxes the two sides build differently,
 * such as a row that code paints cell by cell, and `exceptWords` for words inside a
 * real field, which are not text on the page. The test compares those itself.
 */
export function compareDrawing(report: Report, { name, real, paper }: Pair, { except = "", exceptWords = "" }: { except?: string; exceptWords?: string } = {}) {
  report.rect(name, real, paper, real, paper);
  const each = <T,>(what: string, find: (side: Element) => T[], compare: (at: string, shown: T, match: T) => void) => {
    const [shown, match] = [find(real), find(paper)];
    report.value(`${name} ${what}s`, String(shown.length), String(match.length));
    shown.forEach((one, i) => match[i] && compare(`${name} ${what} ${i}`, one, match[i]!));
  };
  each("word", (side) => runsOf(side).filter((run) => !(exceptWords && run.element.closest(exceptWords))), (at, shown, match) => {
    const label = `${at} "${shown.text.slice(0, 24)}"`;
    report.value(label, shown.text, match.text);
    report.rect(label, shown.range, match.range, real, paper);
    report.styles(label, shown.element, match.element, TEXT);
  });
  const within = (side: Element, selector: string) => [side, ...side.querySelectorAll(selector)].filter((element) => (element !== side || side.matches(selector)) && isShown(element));
  each(
    "box",
    (side) => within(side, "*").filter((element) => !element.closest("svg") && !(except && element.matches(except)) && element.getBoundingClientRect().width > 0 && paintOf(element) !== ""),
    (at, shown, match) => {
      const label = `${at} (${shown.getAttribute("data-slot") ?? shown.tagName.toLowerCase()} | ${match.getAttribute("layer-name")})`;
      report.rect(label, shown, match, real, paper);
      report.value(`${label} paint`, paintOf(shown), paintOf(match));
    },
  );
  each("icon", (side) => within(side, "svg"), (at, shown, match) => {
    report.rect(at, shown, match, real, paper);
    const isOwn = match.hasAttribute("layer-name");
    const [shapes, matches] = [shapesOf(shown, isOwn), shapesOf(match, isOwn)];
    report.value(`${at} shapes`, shapes, isSameShape(shapes, matches) ? shapes : matches);
  });
  each("picture", (side) => within(side, "img"), (at, shown, match) => report.rect(at, shown, match, real, paper));
}

/** Both halves in a box of the same width, when 320px is too narrow. */
export const wide = (ui: ReactElement, width = 640) => <div style={{ flexShrink: 0, width }}>{ui}</div>;

/** Mounts the cases and compares everything each one draws. */
export async function compareCases(scheme: (typeof SCHEMES)[number], cases: Case[], atLeast: number, options?: Parameters<typeof compareDrawing>[2]) {
  const report = new Report();
  for (const pair of await mount(scheme, cases)) compareDrawing(report, pair, options);
  report.done(atLeast);
}
