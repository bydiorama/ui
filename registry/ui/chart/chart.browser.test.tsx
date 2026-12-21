import { afterEach, describe, expect, test } from "vitest";
import { commands, userEvent } from "vitest/browser";
import { createRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { act } from "react";
import type { ReactElement } from "react";

import { AreaChart, BarChart, Chart, Histogram, LineChart, ScatterPlot } from "./chart.tsx";

const PRINTED = [
  { year: 1957, posters: 120, books: 80 },
  { year: 1961, posters: 180, books: 140 },
  { year: 1964, posters: 240, books: 130 },
  { year: 1967, posters: 210, books: 190 },
  { year: 1972, posters: 320, books: 220 },
  { year: 1975, posters: 280, books: 260 },
];
const TWO = [
  { key: "posters" as const, label: "Posters" },
  { key: "books" as const, label: "Books" },
];

function tokenColor(name: string): string {
  const probe = document.createElement("div");
  probe.style.color = `var(${name})`;
  document.body.appendChild(probe);
  const value = getComputedStyle(probe).color;
  probe.remove();
  return value;
}

let container: HTMLDivElement | null = null;
let root: Root | null = null;

/** Mounted so the plot is the anatomy sheet's 684px SVG: 684 + an 8px gap +
 *  the 32px tick column + 2 × 24px inset + 2 × 1px border = 774 — the sheet's
 *  own frame width (chart.geometry.json). */
async function mount(ui: ReactElement, width = 774) {
  container = document.createElement("div");
  container.style.width = `${width}px`;
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => root!.render(ui));
  // Let the ResizeObserver report the real width and re-render.
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  await act(async () => {});
  const all = (slot: string) => [...container!.querySelectorAll<SVGElement & HTMLElement>(`[data-slot="${slot}"]`)];
  const q = (slot: string) => all(slot)[0]!;
  return { q, all, container: container! };
}

afterEach(() => {
  act(() => root?.unmount());
  container?.remove();
  root = null;
  container = null;
});

/** The outline a box paints, or "none". */
function outline(el: Element): string {
  const s = getComputedStyle(el);
  return s.outlineStyle === "none" ? "none" : `${s.outlineWidth} ${s.outlineStyle} ${s.outlineColor}`;
}

/** The bar the focus ring is centred on: its series, and its category. */
function ringedBar(q: (slot: string) => Element, all: (slot: string) => HTMLElement[]) {
  const centre = (el: Element) => {
    const r = el.getBoundingClientRect();
    return r.left + r.width / 2;
  };
  const ring = q("chart-focus-ring") as Element | undefined;
  if (!ring) return null;
  const at = centre(ring);
  for (const group of all("chart-series")) {
    const index = [...group.querySelectorAll("path")].findIndex((bar) => Math.abs(centre(bar) - at) < 0.5);
    if (index >= 0) return { series: group.dataset.series, index };
  }
  return null;
}

const bars = () => (
  <BarChart label="Printed work by year" description="Posters led books in every year and peaked in 1972." data={PRINTED} x="year" xLabel="Year" series={TWO} />
);

describe("Chart frames the data the way the anatomy sheet does", () => {
  test("a figure named by its title and described by its takeaway", async () => {
    const { q } = await mount(bars());
    const figure = q("chart");
    expect(figure.tagName).toBe("FIGURE");
    expect(document.getElementById(figure.getAttribute("aria-labelledby")!)!.textContent).toBe("Printed work by year");
    expect(document.getElementById(figure.getAttribute("aria-describedby")!)!.textContent).toContain("peaked in 1972");
    const s = getComputedStyle(figure);
    expect(s.backgroundColor).toBe(tokenColor("--ui-bg-surface"));
    expect(s.paddingTop).toBe("24px");
    expect(s.borderTopLeftRadius).toBe("8px");
  });

  test("the sheet's plot: 684px wide, 0–400 in five ticks, bars 24px wide and 2px apart", async () => {
    const { q, all } = await mount(bars());
    expect(q("chart-plot").getBoundingClientRect().width).toBe(684);
    expect(all("chart-tick").slice(0, 5).map((t) => t.textContent)).toEqual(["0", "100", "200", "300", "400"]);
    // The sheet's first two bars: x 32 and 58, 24 wide, the posters bar to 120.
    const [p0] = all("chart-series")[0]!.querySelectorAll("path");
    const [b0] = all("chart-series")[1]!.querySelectorAll("path");
    const pb = p0!.getBBox();
    const bb = b0!.getBBox();
    expect([pb.x, pb.width]).toEqual([32, 24]);
    expect(bb.x - (pb.x + pb.width)).toBe(2);
    expect(pb.y).toBe(168);
  });

  test("the legend keys differ in shape as well as colour", async () => {
    const { all } = await mount(bars());
    const keys = all("chart-legend-item").map((li) => li.querySelector("path")!.getAttribute("d"));
    expect(keys).toHaveLength(2);
    expect(keys[0]).not.toBe(keys[1]);
    const fills = all("chart-legend-item").map((li) => getComputedStyle(li.querySelector("path")!).fill);
    expect(fills[0]).toBe(tokenColor("--ui-data-cat-1-solid"));
    expect(fills[1]).toBe(tokenColor("--ui-data-cat-2-solid"));
  });

  test("one series needs no legend", async () => {
    const { container: c } = await mount(<BarChart label="x" description="y" data={PRINTED} x="year" xLabel="Year" series={[TWO[0]!]} />);
    expect(c.querySelector('[data-slot="chart-legend"]')).toBeNull();
  });

  test("grid in border-subtle, the baseline one role stronger, ticks at 400 in muted ink", async () => {
    const { q } = await mount(bars());
    expect(getComputedStyle(q("chart-grid")).stroke).toBe(tokenColor("--ui-border-subtle"));
    expect(getComputedStyle(q("chart-baseline")).stroke).toBe(tokenColor("--ui-border-default"));
    const tick = getComputedStyle(q("chart-tick"));
    expect(tick.color).toBe(tokenColor("--ui-text-muted"));
    expect(tick.fontWeight).toBe("400");
    expect(tick.fontVariantNumeric).toContain("tabular-nums");
  });

  test("a pinned slot keeps a series' colour when the others are filtered out", async () => {
    const { all } = await mount(
      <BarChart label="x" description="y" data={PRINTED} x="year" xLabel="Year" series={[{ key: "books", label: "Books", slot: 2 }]} />,
    );
    expect(getComputedStyle(all("chart-bar")[0]!).fill).toBe(tokenColor("--ui-data-cat-2-solid"));
  });

  test("more than eight series is refused, not cycled", () => {
    const many = Array.from({ length: 9 }, (_, i) => ({ key: "posters" as const, label: `S${i}` }));
    expect(() => renderToString(<BarChart label="x" description="y" data={PRINTED} x="year" xLabel="Year" series={many} />)).toThrow(/one to eight/);
  });
});

describe('variant="plain" prints the plot alone and says the same to a screen reader', () => {
  const plain = () => (
    <BarChart variant="plain" label="Printed work by year" description="Posters led books in every year and peaked in 1972." data={PRINTED} x="year" xLabel="Year" series={TWO} />
  );
  const printed = (el: Element) => {
    const r = el.getBoundingClientRect();
    return r.width > 1 && r.height > 1;
  };

  test("no frame, and none of the chrome the framed chart prints", async () => {
    const { q, container: c } = await mount(plain());
    const s = getComputedStyle(q("chart"));
    expect(s.backgroundColor).toBe("rgba(0, 0, 0, 0)");
    expect(s.borderTopWidth).toBe("0px");
    expect(s.paddingTop).toBe("0px");
    for (const slot of ["chart-legend", "chart-y-axis", "chart-x-axis", "chart-tick", "chart-table-toggle", "chart-direct-label"]) {
      expect(c.querySelector(`[data-slot="${slot}"]`), slot).toBeNull();
    }
    expect(printed(q("chart-title"))).toBe(false);
    expect(printed(q("chart-description"))).toBe(false);
  });

  test("the plot takes the whole width the axis column held, and keeps its marks, grid and baseline", async () => {
    const framed = await mount(bars());
    const framedWidth = framed.q("chart-plot").getBoundingClientRect().width;
    act(() => root!.unmount());
    container!.remove();
    const { q, all } = await mount(plain());
    // 774 with no border, padding or 32px tick column + 8px gap.
    expect(q("chart-plot").getBoundingClientRect().width).toBe(774);
    expect(q("chart-plot").getBoundingClientRect().width).toBeGreaterThan(framedWidth);
    expect(all("chart-bar").length).toBe(PRINTED.length * TWO.length);
    expect(getComputedStyle(q("chart-grid")).stroke).toBe(tokenColor("--ui-border-subtle"));
    expect(q("chart-baseline")).toBeTruthy();
  });

  test("the same name, description and every value, in a hidden table that is not a tab stop", async () => {
    const { q } = await mount(plain());
    const figure = q("chart");
    expect(document.getElementById(figure.getAttribute("aria-labelledby")!)!.textContent).toBe("Printed work by year");
    expect(document.getElementById(figure.getAttribute("aria-describedby")!)!.textContent).toContain("peaked in 1972");
    const table = q("chart-table");
    expect(printed(table)).toBe(false);
    const cells = [...table.querySelectorAll("tbody tr")].map((tr) => [...tr.children].map((td) => td.textContent));
    expect(cells[4]).toEqual(["1972", "320", "220"]);
    expect(table.querySelector("caption")!.textContent).toBe("Printed work by year");
    expect(table.querySelectorAll("[tabindex]").length).toBe(0);
  });

  test("the plot is still the first and only tab stop, with its announcements", async () => {
    const { q } = await mount(plain());
    await userEvent.keyboard("{Tab}");
    expect(document.activeElement).toBe(q("chart-plot"));
    await expect.poll(() => q("chart-announcer").textContent).toBe("1957, Posters, 120");
  });
});

describe("Chart is one tab stop with arrow keys and announcements", () => {
  test("Tab enters the plot on the first value and announces it", async () => {
    const { q } = await mount(bars());
    await userEvent.keyboard("{Tab}{Tab}{Tab}{Tab}");
    expect(document.activeElement).toBe(q("chart-plot"));
    await expect.poll(() => q("chart-announcer").textContent).toBe("1957, Posters, 120");
    expect(q("chart-focus-ring")).toBeTruthy();
  });

  test("← → walk categories, ↑ ↓ walk series, Home and End jump, Escape clears", async () => {
    const { q } = await mount(bars());
    await userEvent.keyboard("{Tab}{Tab}{Tab}{Tab}");
    await expect.poll(() => q("chart-announcer").textContent).toBe("1957, Posters, 120");
    const said = async (keys: string, text: string) => {
      await userEvent.keyboard(keys);
      await expect.poll(() => q("chart-announcer").textContent).toBe(text);
    };
    await said("{ArrowRight}", "1961, Posters, 180");
    await said("{ArrowUp}", "1961, Books, 140");
    await said("{End}", "1975, Books, 260");
    await said("{ArrowRight}", "1975, Books, 260");
    await said("{Home}", "1957, Books, 80");
    await said("{ArrowDown}", "1957, Posters, 120");
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => q("chart-tooltip")).toBeUndefined();
    expect(document.activeElement).toBe(q("chart-plot"));
  });

  test("the plot is ringed itself while no point is, and the next arrow rings a point again", async () => {
    const { q, all } = await mount(bars());
    await userEvent.keyboard("{Tab}{Tab}{Tab}{Tab}");
    expect(q("chart-focus-ring")).toBeDefined();
    expect(outline(q("chart-plot"))).toBe("none");
    await userEvent.keyboard("{Escape}");
    expect(q("chart-focus-ring")).toBeUndefined();
    expect(outline(q("chart-plot"))).toBe(`2px solid ${tokenColor("--ui-border-focus")}`);
    await userEvent.keyboard("{ArrowRight}");
    await expect.poll(() => q("chart-announcer").textContent).toBe("1961, Posters, 180");
    expect(ringedBar(q, all)).toEqual({ series: "posters", index: 1 });
    expect(q("chart-tooltip-title").textContent).toBe("1961");
    expect(outline(q("chart-plot"))).toBe("none");
  });

  test("a missing value has no bar to ring, so the plot wears the outline", async () => {
    const gap = PRINTED.map((row) => (row.year === 1961 ? { ...row, posters: null } : row));
    const { q } = await mount(<BarChart label="Printed work by year" description="1961 is missing." data={gap} x="year" xLabel="Year" series={TWO} />);
    await userEvent.keyboard("{Tab}{Tab}{Tab}{Tab}{ArrowRight}");
    await expect.poll(() => q("chart-announcer").textContent).toBe("1961, Posters, —");
    expect(q("chart-focus-ring")).toBeUndefined();
    expect(outline(q("chart-plot"))).toBe(`2px solid ${tokenColor("--ui-border-focus")}`);
    await userEvent.keyboard("{ArrowRight}");
    expect(q("chart-focus-ring")).toBeDefined();
    expect(outline(q("chart-plot"))).toBe("none");
  });

  test("a line's missing value and a stack's zero have no mark either", async () => {
    const plotOutline = () => `2px solid ${tokenColor("--ui-border-focus")}`;
    const gap = PRINTED.map((row) => (row.year === 1961 ? { ...row, posters: null } : row));
    const line = await mount(<LineChart label="Printed work by year" description="1961 is missing." data={gap} x="year" xLabel="Year" series={TWO} />);
    await userEvent.keyboard("{Tab}{Tab}{Tab}{Tab}");
    expect(line.q("chart-focus-ring")).toBeDefined();
    await userEvent.keyboard("{ArrowRight}");
    await expect.poll(() => line.q("chart-announcer").textContent).toBe("1961, Posters, —");
    expect(line.q("chart-focus-ring")).toBeUndefined();
    expect(outline(line.q("chart-plot"))).toBe(plotOutline());
    act(() => root!.unmount());
    container!.remove();

    const zero = PRINTED.map((row) => (row.year === 1961 ? { ...row, posters: 0 } : row));
    const stack = await mount(<BarChart label="Printed work by year" description="None in 1961." data={zero} x="year" xLabel="Year" series={TWO} isStacked />);
    await userEvent.keyboard("{Tab}{Tab}{Tab}{Tab}");
    expect(stack.q("chart-focus-ring")).toBeDefined();
    await userEvent.keyboard("{ArrowRight}");
    await expect.poll(() => stack.q("chart-announcer").textContent).toBe("1961, Posters, 0");
    expect(stack.q("chart-focus-ring")).toBeUndefined();
    expect(outline(stack.q("chart-plot"))).toBe(plotOutline());
  });

  test("arrows after a click that selects nothing ring the point they reach", async () => {
    // No onSelect: the click only gives the plot focus.
    const { q, all } = await mount(bars());
    const plot = q("chart-plot");
    await userEvent.click(plot, { position: { x: 114 * 4 + 57, y: 100 } });
    expect(document.activeElement).toBe(plot);
    expect(q("chart-focus-ring")).toBeUndefined();
    await userEvent.keyboard("{ArrowRight}");
    expect(ringedBar(q, all)).toEqual({ series: "posters", index: 1 });
    // The pointer still rests on 1972: the tooltip follows the keyboard.
    expect(q("chart-tooltip-title").textContent).toBe("1961");
    await userEvent.keyboard("{Escape}");
    expect(outline(plot)).toBe(`2px solid ${tokenColor("--ui-border-focus")}`);
  });

  test("the focused band is highlighted, the ring wraps its bar, and the tooltip shows every series", async () => {
    const { q, all } = await mount(bars());
    await userEvent.keyboard("{Tab}{Tab}{Tab}{Tab}{ArrowRight}");
    const band = q("chart-highlight");
    expect(getComputedStyle(band).fill).toBe(tokenColor("--ui-bg-hover"));
    const ring = q("chart-focus-ring");
    expect(getComputedStyle(ring).stroke).toBe(tokenColor("--ui-border-focus"));
    expect(getComputedStyle(ring).strokeWidth).toBe("2px");
    const tip = q("chart-tooltip");
    expect(tip.getAttribute("aria-hidden")).toBe("true");
    expect(all("chart-tooltip-value").map((v) => v.textContent)).toEqual(["180", "140"]);
    expect(getComputedStyle(tip).backgroundColor).toBe(tokenColor("--ui-bg-elevated"));
  });

  test("hovering a band shows its tooltip; leaving hides it", async () => {
    const { q, all } = await mount(bars());
    const plot = q("chart-plot");
    const r = plot.getBoundingClientRect();
    await userEvent.hover(plot, { position: { x: 114 * 4 + 57, y: r.height / 2 } });
    await expect.poll(() => all("chart-tooltip-value").map((v) => v.textContent)).toEqual(["320", "220"]);
    await userEvent.unhover(plot);
    await expect.poll(() => q("chart-tooltip")).toBeUndefined();
  });

  test("the table view holds every value", async () => {
    const { q, container: c } = await mount(bars());
    const toggle = c.querySelector<HTMLButtonElement>('button[aria-label="View as table"]')!;
    expect(toggle.getAttribute("aria-pressed")).toBe("false");
    await userEvent.click(toggle);
    expect(toggle.getAttribute("aria-pressed")).toBe("true");
    const table = q("chart-table").querySelector("table")!;
    expect([...table.querySelectorAll("th")].slice(0, 3).map((t) => t.textContent)).toEqual(["Year", "Posters", "Books"]);
    expect(table.textContent).toContain("320");
    expect(table.querySelectorAll("tbody tr")).toHaveLength(6);
  });
});

describe("onSelect: Enter, Space or a click picks a point", () => {
  type Picked = { index: number; row: (typeof PRINTED)[number]; series: string | null };
  const selectable = (picked: Picked[], series = TWO) => (
    <BarChart label="Printed work by year" description="Posters led books in every year and peaked in 1972." data={PRINTED} x="year" xLabel="Year"
      series={series} onSelect={(s) => picked.push(s)} />
  );

  test("Enter and Space select the focused point, with its row and series, and move nothing", async () => {
    const picked: Picked[] = [];
    const { q } = await mount(selectable(picked));
    await userEvent.keyboard("{Tab}{Tab}{Tab}{Tab}{ArrowRight}{ArrowUp}");
    await expect.poll(() => q("chart-announcer").textContent).toBe("1961, Books, 140");
    await userEvent.keyboard("{Enter}");
    await userEvent.keyboard(" ");
    expect(picked).toEqual([
      { index: 1, row: PRINTED[1], series: "books" },
      { index: 1, row: PRINTED[1], series: "books" },
    ]);
    // Selecting is not moving: focus and the announcement stay put.
    expect(document.activeElement).toBe(q("chart-plot"));
    expect(q("chart-announcer").textContent).toBe("1961, Books, 140");
  });

  test("a click selects the category under the pointer; series is null when the band holds several", async () => {
    const picked: Picked[] = [];
    const { q } = await mount(selectable(picked));
    const plot = q("chart-plot");
    expect(getComputedStyle(plot).cursor).toBe("pointer");
    await userEvent.click(plot, { position: { x: 114 * 4 + 57, y: plot.getBoundingClientRect().height / 2 } });
    expect(picked).toEqual([{ index: 4, row: PRINTED[4], series: null }]);
  });

  test("with one series a click names it", async () => {
    const picked: Picked[] = [];
    const { q } = await mount(selectable(picked, [TWO[0]!]));
    const plot = q("chart-plot");
    await userEvent.click(plot, { position: { x: 57, y: plot.getBoundingClientRect().height / 2 } });
    expect(picked).toEqual([{ index: 0, row: PRINTED[0], series: "posters" }]);
  });

  test("Enter after a click selects the clicked category, and rings it", async () => {
    const picked: Picked[] = [];
    const { q, all } = await mount(selectable(picked));
    await userEvent.click(q("chart-plot"), { position: { x: 114 * 4 + 57, y: 100 } });
    // A click is not the keyboard: nothing is ringed until a key is pressed.
    expect(q("chart-focus-ring")).toBeUndefined();
    await userEvent.keyboard("{Enter}");
    expect(picked).toEqual([
      { index: 4, row: PRINTED[4], series: null },
      { index: 4, row: PRINTED[4], series: "posters" },
    ]);
    expect(ringedBar(q, all)).toEqual({ series: "posters", index: 4 });
    await userEvent.keyboard("{ArrowRight}");
    await expect.poll(() => q("chart-announcer").textContent).toBe("1975, Posters, 280");
  });

  test("a click keeps the series the keyboard was on, and moves its ring", async () => {
    const picked: Picked[] = [];
    const { q, all } = await mount(selectable(picked));
    await userEvent.keyboard("{Tab}{Tab}{Tab}{Tab}{ArrowUp}");
    await userEvent.click(q("chart-plot"), { position: { x: 114 * 2 + 57, y: 100 } });
    expect(ringedBar(q, all)).toEqual({ series: "books", index: 2 });
    await userEvent.keyboard("{Enter}");
    expect(picked.at(-1)).toEqual({ index: 2, row: PRINTED[2], series: "books" });
  });

  test("a click that narrows the data drops the clicked point: no tooltip for it, and Enter selects nothing", async () => {
    const picked: Picked[] = [];
    const onSelect = (selection: Picked) => {
      picked.push(selection);
      act(() => root!.render(chart(PRINTED.slice(0, 2))));
    };
    const chart = (data: typeof PRINTED) => (
      <BarChart label="Printed work by year" description="Posters led." data={data} x="year" xLabel="Year" series={TWO} isStacked onSelect={onSelect} />
    );
    const { q } = await mount(chart(PRINTED));
    await userEvent.click(q("chart-plot"), { position: { x: 114 * 5 + 57, y: 100 } });
    expect(picked).toHaveLength(1);
    expect(q("chart-tooltip")).toBeUndefined();
    await userEvent.keyboard("{Enter}");
    expect(picked).toHaveLength(1);
    expect(outline(q("chart-plot"))).toBe(`2px solid ${tokenColor("--ui-border-focus")}`);
    await userEvent.keyboard("{ArrowRight}");
    await expect.poll(() => q("chart-announcer").textContent).toBe("1961, Posters, 180");
  });

  test("a click moves a visible ring and its announcement together", async () => {
    const { q, all } = await mount(selectable([]));
    await userEvent.keyboard("{Tab}{Tab}{Tab}{Tab}{ArrowRight}");
    await expect.poll(() => q("chart-announcer").textContent).toBe("1961, Posters, 180");
    await userEvent.click(q("chart-plot"), { position: { x: 114 * 4 + 57, y: 100 } });
    expect(ringedBar(q, all)).toEqual({ series: "posters", index: 4 });
    expect(q("chart-announcer").textContent).toBe("1972, Posters, 320");
  });

  test("Enter announces a clicked point as it rings it", async () => {
    const { q } = await mount(selectable([]));
    await userEvent.click(q("chart-plot"), { position: { x: 114 * 4 + 57, y: 100 } });
    // Nothing is ringed yet, so nothing is said.
    expect(q("chart-announcer").textContent).toBe("");
    await userEvent.keyboard("{Enter}");
    expect(q("chart-focus-ring")).toBeDefined();
    expect(q("chart-announcer").textContent).toBe("1972, Posters, 320");
  });

  test.each([
    ["loading", { isLoading: true }],
    ["empty", { data: [] as typeof PRINTED }],
  ])("a plot that goes %s and comes back is not ringed, and follows the pointer", async (_, away) => {
    const chart = (extra: { isLoading?: boolean; data?: typeof PRINTED } = {}) => (
      <BarChart label="Printed work by year" description="Posters led." data={PRINTED} x="year" xLabel="Year" series={TWO} onSelect={() => {}} {...extra} />
    );
    const { q, all } = await mount(chart());
    await userEvent.click(q("chart-plot"), { position: { x: 114 * 2 + 57, y: 100 } });
    await userEvent.keyboard("{Enter}");
    expect(ringedBar(q, all)).toEqual({ series: "posters", index: 2 });
    act(() => root!.render(chart(away)));
    // The plot is no tab stop now, so the browser takes the focus off it.
    await expect.poll(() => document.activeElement).toBe(document.body);
    expect(q("chart-tooltip")).toBeUndefined();
    act(() => root!.render(chart()));
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    expect(q("chart-focus-ring")).toBeUndefined();
    expect(q("chart-tooltip")).toBeUndefined();
    await userEvent.hover(q("chart-plot"), { position: { x: 57, y: 100 } });
    await expect.poll(() => q("chart-tooltip-title")?.textContent).toBe("1957");
  });

  test("a table opened without moving focus does not leave the plot ringed", async () => {
    const { q } = await mount(selectable([]));
    await userEvent.keyboard("{Tab}{Tab}{Tab}{Tab}");
    expect(q("chart-focus-ring")).toBeDefined();
    // element.click() does not focus the button, so the plot is never blurred.
    act(() => q("chart-table-toggle").click());
    expect(q("chart-plot")).toBeUndefined();
    act(() => q("chart-table-toggle").click());
    expect(q("chart-plot")).toBeDefined();
    expect(q("chart-focus-ring")).toBeUndefined();
    expect(q("chart-tooltip")).toBeUndefined();
  });

  test("the keyboard stays on the clicked row when rows go or move, whatever array they come in", async () => {
    const picked: Picked[] = [];
    // New rows in a new array every render, as an app that maps its data makes them.
    const chart = (data: typeof PRINTED) => (
      <BarChart label="Printed work by year" description="Posters led." data={data.map((row) => ({ ...row }))} x="year" xLabel="Year" series={TWO} onSelect={(s) => picked.push(s)} />
    );
    const { q, all } = await mount(chart(PRINTED));
    await userEvent.click(q("chart-plot"), { position: { x: 114 * 2 + 57, y: 100 } });
    act(() => root!.render(chart(PRINTED.slice(2))));
    await userEvent.keyboard("{Enter}");
    expect(picked.at(-1)).toEqual({ index: 0, row: PRINTED[2], series: "posters" });
    expect(ringedBar(q, all)).toEqual({ series: "posters", index: 0 });
    act(() => root!.render(chart([...PRINTED].reverse())));
    expect(ringedBar(q, all)).toEqual({ series: "posters", index: 3 });
    await userEvent.keyboard("{Enter}");
    expect(picked.at(-1)).toEqual({ index: 3, row: PRINTED[2], series: "posters" });
  });

  test("a click that swaps the rows for others leaves Enter with nothing to select", async () => {
    const picked: Picked[] = [];
    const chart = (data: typeof PRINTED) => (
      <BarChart label="Printed work by year" description="Posters led." data={data} x="year" xLabel="Year" series={TWO} onSelect={(s) => picked.push(s)} />
    );
    const { q } = await mount(chart(PRINTED));
    await userEvent.click(q("chart-plot"), { position: { x: 114 * 2 + 57, y: 100 } });
    act(() => root!.render(chart(PRINTED.map((row) => ({ ...row, year: row.year + 100 })))));
    await userEvent.keyboard("{Enter}");
    expect(picked).toHaveLength(1);
    expect(q("chart-focus-ring")).toBeUndefined();
    expect(outline(q("chart-plot"))).toBe(`2px solid ${tokenColor("--ui-border-focus")}`);
  });

  test("on a time axis the keyboard stays on its date when the dates around it change how it prints", async () => {
    const picked: Array<{ row: { when: Date } }> = [];
    const at = (year: number, month: number, n: number) => ({ when: new Date(Date.UTC(year, month, 1)), n });
    const chart = (data: Array<ReturnType<typeof at>>) => (
      <LineChart xScale="time" label="Posters printed" description="Output rose." data={data} x="when" xLabel="Year" series={[{ key: "n", label: "Posters" }]} onSelect={(s) => picked.push(s)} />
    );
    const { q } = await mount(chart([at(1957, 0, 4), at(1961, 0, 6), at(1964, 0, 9)]));
    await userEvent.keyboard("{Tab}{Tab}{ArrowRight}");
    await expect.poll(() => q("chart-announcer").textContent).toBe("1961, Posters, 6");
    act(() => root!.render(chart([at(1957, 0, 4), at(1957, 6, 5), at(1961, 0, 6), at(1964, 0, 9)])));
    expect(q("chart-focus-ring")).toBeDefined();
    expect(q("chart-tooltip-title").textContent).toBe("Jan 1961");
    await userEvent.keyboard("{Enter}");
    expect(picked.map((s) => s.row.when.toISOString().slice(0, 7))).toEqual(["1961-01"]);
  });

  test("a series the app takes away takes the keyboard's point with it", async () => {
    // A line: its ring is read off the series itself, so a stale one throws.
    const picked: Picked[] = [];
    const chart = (series: typeof TWO) => (
      <LineChart label="Printed work by year" description="Posters led." data={PRINTED} x="year" xLabel="Year" series={series} onSelect={(s) => picked.push(s)} />
    );
    const { q } = await mount(chart(TWO));
    await userEvent.keyboard("{Tab}{Tab}{Tab}{Tab}{ArrowUp}");
    await expect.poll(() => q("chart-announcer").textContent).toBe("1957, Books, 80");
    act(() => root!.render(chart([TWO[0]!])));
    expect(q("chart-focus-ring")).toBeUndefined();
    expect(outline(q("chart-plot"))).toBe(`2px solid ${tokenColor("--ui-border-focus")}`);
    await userEvent.keyboard("{Enter}");
    expect(picked).toEqual([]);
  });

  test("a click with no place on the plot selects the ringed point, or nothing", async () => {
    const picked: Picked[] = [];
    const { q, all } = await mount(selectable(picked));
    act(() => q("chart-plot").click());
    expect(picked).toEqual([]);
    await userEvent.keyboard("{Tab}{Tab}{Tab}{Tab}{ArrowRight}{ArrowRight}{ArrowRight}");
    act(() => q("chart-plot").click());
    expect(picked).toEqual([{ index: 3, row: PRINTED[3], series: "posters" }]);
    expect(ringedBar(q, all)).toEqual({ series: "posters", index: 3 });
  });

  test("Enter with no point focused selects nothing", async () => {
    const picked: Picked[] = [];
    await mount(selectable(picked));
    await userEvent.keyboard("{Tab}{Tab}{Tab}{Tab}{ArrowRight}{Escape}{Enter}");
    await userEvent.keyboard(" ");
    expect(picked).toEqual([]);
  });

  test("without onSelect, Enter does nothing and the plot keeps the default cursor", async () => {
    const { q } = await mount(bars());
    await userEvent.keyboard("{Tab}{Tab}{Tab}{Tab}{ArrowRight}{Enter}");
    await expect.poll(() => q("chart-announcer").textContent).toBe("1961, Posters, 180");
    expect(getComputedStyle(q("chart-plot")).cursor).toBe("auto");
  });
});

describe("xScale=\"time\": points sit at their dates", () => {
  // The Chart card sheet's years, unevenly spaced: 2, 2, 4, 2, then 6 years.
  const DATED = [1951, 1953, 1955, 1959, 1961, 1967].map((y, i) => ({ when: new Date(Date.UTC(y, 0, 1)), n: [210, 260, 240, 330, 390, 470][i]! }));
  const dated = (rows: { when: Date; n: number }[] = DATED) => (
    <LineChart xScale="time" label="Posters printed" description="Output rose." data={rows} x="when" xLabel="Year" series={[{ key: "n", label: "Posters" }]} />
  );
  const xs = (d: string) => [...d.matchAll(/[ML]\s*([\d.]+)[ ,]/g)].map((m) => Number(m[1]));

  test("the gap between points is proportional to the time between them", async () => {
    const { q } = await mount(dated());
    const x = xs(q("chart-line").getAttribute("d")!);
    expect(x).toHaveLength(6);
    const perYear = (x[5]! - x[0]!) / 16;
    // Category spacing would make every step equal; time makes 1955→1959 twice 1951→1953.
    expect(x[1]! - x[0]!).toBeCloseTo(2 * perYear, 0);
    expect(x[3]! - x[2]!).toBeCloseTo(4 * perYear, 0);
    expect(x[5]! - x[4]!).toBeCloseTo(6 * perYear, 0);
  });

  test("ticks fall on whole years, not on the data points, and read as years", async () => {
    const { q } = await mount(dated());
    const labels = [...q("chart-x-axis").querySelectorAll('[data-slot="chart-tick"]')].map((t) => t.textContent);
    expect(labels.length).toBeGreaterThan(1);
    for (const l of labels) expect(l).toMatch(/^\d{4}$/);
    // 1955 and 1960 are on a 5-year step; 1960 is not a data point.
    expect(labels).toContain("1960");
  });

  test("the table, tooltip and announcement print each point's own date", async () => {
    const { q, container: c } = await mount(dated());
    await userEvent.keyboard("{Tab}{Tab}{End}");
    await expect.poll(() => q("chart-announcer").textContent).toBe("1967, Posters, 470");
    await userEvent.click(c.querySelector<HTMLButtonElement>('button[aria-label="View as table"]')!);
    const firstColumn = [...q("chart-table").querySelectorAll("tbody tr")].map((r) => r.firstElementChild!.textContent);
    expect(firstColumn).toEqual(["1951", "1953", "1955", "1959", "1961", "1967"]);
  });

  test("the server and the browser print the same markup — dates are UTC", async () => {
    expect(renderToString(dated())).toBe(renderToString(dated()));
    expect(renderToString(dated())).toContain(">1960<");
  });

  test("it refuses what it cannot draw honestly: strings, unsorted rows, bars", async () => {
    const strings = [{ when: "1951-01-01", n: 1 }, { when: "1953-01-01", n: 2 }];
    expect(() => renderToString(
      <LineChart xScale="time" label="x" description="y" data={strings} x="when" xLabel="Year" series={[{ key: "n", label: "N" }]} />,
    )).toThrow(/needs a Date/);
    expect(() => renderToString(dated([DATED[1]!, DATED[0]!]))).toThrow(/ascending/);
    expect(() => renderToString(
      <Chart xScale="time" label="x" description="y" data={DATED} x="when" xLabel="Year" series={[{ key: "n", label: "N" }]}><Chart.Bars /></Chart>,
    )).toThrow(/a bar is a category/);
  });
});

describe("Lines, areas and rules", () => {
  const rows = [
    { year: 1967, posters: 140, books: 105, signage: 250 },
    { year: 1969, posters: 150, books: 160, signage: 180 },
    { year: 1972, posters: 310, books: 205, signage: 60 },
  ];
  const three = [...TWO, { key: "signage" as const, label: "Signage" }];

  test("2px solid lines, a ringed marker and a direct label at each end", async () => {
    const { all } = await mount(<LineChart size="sm" label="x" description="y" data={rows} x="year" xLabel="Year" series={three} />);
    const lines = all("chart-line");
    expect(lines).toHaveLength(3);
    for (const l of lines) {
      const s = getComputedStyle(l);
      expect(s.strokeWidth).toBe("2px");
      expect(s.strokeDasharray).toBe("none");
      expect(s.strokeLinejoin).toBe("round");
    }
    expect(all("chart-direct-label").map((l) => l.textContent)).toEqual(["Posters", "Books", "Signage"]);
  });

  test("a name too long for the 96px lane drops the direct labels instead of painting past the frame", async () => {
    // The service-portal stand-in screen: a domain as a series name ran out of
    // its card and over the next one's row labels.
    const long = [
      { key: "posters" as const, label: "muller-brockmann.example" },
      { key: "books" as const, label: "Books" },
    ];
    const { all, container } = await mount(<LineChart size="sm" label="x" description="y" data={rows} x="year" xLabel="Year" series={long} />);
    await act(async () => {});
    expect(all("chart-direct-label")).toHaveLength(0);
    // The plot takes the lane back, and the legend still names every line.
    const svg = container.querySelector("svg")!;
    const plot = all("chart-line").map((l) => l.getBoundingClientRect().right);
    expect(Math.max(...plot)).toBeGreaterThan(svg.getBoundingClientRect().right - 8);
    expect(all("chart-legend-item").map((l) => l.textContent)).toEqual(["muller-brockmann.example", "Books"]);
  });

  test("a name the character count lets through is still measured, and dropped when it overflows", async () => {
    // Twelve characters pass the 6px-a-glyph guess (72 ≤ 80); twelve Ws do not fit.
    const wide = [
      { key: "posters" as const, label: "WWWWWWWWWWWW" },
      { key: "books" as const, label: "Books" },
    ];
    const { all } = await mount(<LineChart size="sm" label="x" description="y" data={rows} x="year" xLabel="Year" series={wide} />);
    await act(async () => {});
    expect(all("chart-direct-label")).toHaveLength(0);
  });

  test("the server drops a plainly long name too, so hydration does not move the plot", () => {
    const html = renderToString(
      <LineChart size="sm" label="x" description="y" data={rows} x="year" xLabel="Year" series={[{ key: "posters", label: "muller-brockmann.example" }]} />,
    );
    expect(html).not.toContain("chart-direct-label");
  });

  test("a missing value breaks the line instead of bridging it", async () => {
    const { all } = await mount(
      <LineChart label="x" description="y" data={[{ y: 1, v: 1 }, { y: 2, v: 2 }, { y: 3, v: null }, { y: 4, v: 3 }, { y: 5, v: 2 }]} x="y" xLabel="Y" series={[{ key: "v", label: "V" }]} />,
    );
    expect(all("chart-line")).toHaveLength(2);
  });

  test("a rule is solid border-strong, carries its label, and widens the axis to fit", async () => {
    const { q, all } = await mount(
      <Chart size="sm" label="x" description="y" data={rows} x="year" xLabel="Year" series={[TWO[0]!]}>
        <Chart.Lines />
        <Chart.Rule value={500} label="Target 500" />
      </Chart>,
    );
    const rule = q("chart-rule").querySelector("path")!;
    expect(getComputedStyle(rule).stroke).toBe(tokenColor("--ui-border-strong"));
    expect(getComputedStyle(rule).strokeDasharray).toBe("none");
    expect(q("chart-rule-label").textContent).toBe("Target 500");
    expect(Number(all("chart-tick").at(2)!.textContent!.replace(/\D/g, ""))).toBeGreaterThanOrEqual(500);
    expect(q("chart-rule-label").dataset.placement).toBe("above");
  });

  test("a line ending just over the rule moves its label under the rule, clear of the line", async () => {
    // The service-portal stand-in screen: a share ending a few points over its
    // basket average ran straight through "Basket average 25%".
    const near = [
      { year: 1967, posters: 300 },
      { year: 1969, posters: 320 },
      { year: 1972, posters: 345 },
    ];
    const { q, all } = await mount(
      <Chart size="sm" label="x" description="y" data={near} x="year" xLabel="Year" series={[{ key: "posters", label: "Posters" }]}>
        <Chart.Lines />
        <Chart.Rule value={320} label="Target 320" />
      </Chart>,
    );
    const label = q("chart-rule-label");
    expect(label.dataset.placement).toBe("below");
    const box = label.getBoundingClientRect();
    const rule = q("chart-rule").querySelector("path")!.getBoundingClientRect();
    expect(box.top).toBeGreaterThan(rule.bottom);
    // No part of the line passes through the label's box.
    const line = all("chart-line")[0]! as unknown as SVGPathElement;
    const svg = line.ownerSVGElement!.getBoundingClientRect();
    for (let t = 0; t <= line.getTotalLength(); t += 1) {
      const p = line.getPointAtLength(t);
      const [px, py] = [svg.left + p.x, svg.top + p.y];
      const inside = px >= box.left && px <= box.right && py >= box.top && py <= box.bottom;
      expect(inside).toBe(false);
    }
  });

  test("stacked areas are bands, one per series, under the lines", async () => {
    const { all } = await mount(<AreaChart isStacked size="sm" label="x" description="y" data={rows} x="year" xLabel="Year" series={three} />);
    expect(all("chart-area")).toHaveLength(3);
    expect(getComputedStyle(all("chart-area")[0]!).fill).toBe(tokenColor("--ui-data-cat-1-bg"));
  });
});

describe("The fading wash and the headline (Stat tiles and Chart card sheet)", () => {
  const one = [{ key: "posters" as const, label: "Posters" }];

  test("wash=fade grades the slot's own solid colour from 28% to clear", async () => {
    const { q, all } = await mount(<AreaChart wash="fade" label="x" description="y" data={PRINTED} x="year" xLabel="Year" series={one} />);
    expect(q("chart-areas").getAttribute("data-wash")).toBe("fade");
    const area = all("chart-area")[0]!;
    const id = area.getAttribute("fill")!.match(/^url\(#(.+)\)$/)![1]!;
    const gradient = document.getElementById(id)!;
    expect(gradient.tagName.toLowerCase()).toBe("lineargradient");
    // Top to bottom, so it fades towards the baseline, not across it.
    expect([gradient.getAttribute("x2"), gradient.getAttribute("y2")]).toEqual(["0", "1"]);
    const [top, bottom] = [...gradient.querySelectorAll("stop")].map((st) => getComputedStyle(st));
    expect(top!.stopColor).toBe(tokenColor("--ui-data-cat-1-solid"));
    expect(top!.stopOpacity).toBe("0.28");
    expect(bottom!.stopColor).toBe(tokenColor("--ui-data-cat-1-solid"));
    expect(bottom!.stopOpacity).toBe("0");
    // The flat wash role is NOT also painted underneath.
    expect(getComputedStyle(area).fill).not.toBe(tokenColor("--ui-data-cat-1-bg"));
  });

  test("the flat wash stays the default, and stacked bands stay flat whatever they are given", async () => {
    const { all, q } = await mount(
      <Chart isStacked label="x" description="y" data={PRINTED} x="year" xLabel="Year" series={TWO}>
        <Chart.Areas wash="fade" />
      </Chart>,
    );
    expect(q("chart-areas").getAttribute("data-wash")).toBe("flat");
    expect(getComputedStyle(all("chart-area")[0]!).fill).toBe(tokenColor("--ui-data-cat-1-bg"));
  });

  test("a headline takes the description's printed place; the description stays the accessible one", async () => {
    const { q } = await mount(
      <AreaChart headline={<span data-testid="figure">2,370</span>} label="Printed work" description="Doubled since 1957." data={PRINTED} x="year" xLabel="Year" series={one} />,
    );
    const description = q("chart-description");
    // Still the figure's description…
    expect(q("chart").getAttribute("aria-describedby")).toBe(description.id);
    expect(description.textContent).toBe("Doubled since 1957.");
    // …but painted nowhere: clipped to a 1px box.
    expect(description.getBoundingClientRect().width).toBeLessThanOrEqual(1);
    // The headline sits 4px under the title, where the description was.
    const title = q("chart-title").getBoundingClientRect();
    const headline = q("chart-headline");
    expect(headline.getBoundingClientRect().top - title.bottom).toBe(0);
    expect(getComputedStyle(headline).paddingTop).toBe("4px");
  });

  test("without a headline, the description is printed as before", async () => {
    const { q } = await mount(bars());
    expect(q("chart-description").getBoundingClientRect().width).toBeGreaterThan(100);
    expect(q("chart-headline")).toBeUndefined();
  });
});

describe("Chart's data states keep the frame", () => {
  test("loading: skeleton marks in bg-sunken, no axis text, aria-busy, table toggle off", async () => {
    const { q, container: c } = await mount(<BarChart isLoading label="x" description="y" data={PRINTED} x="year" xLabel="Year" series={TWO} />);
    expect(q("chart").getAttribute("aria-busy")).toBe("true");
    expect(c.querySelectorAll('[data-slot="chart-tick"]')).toHaveLength(0);
    expect(q("chart-plot").getAttribute("tabindex")).toBeNull();
  });

  /**
   * ADR 0028 §8: the marks are Skeletons — HTML, so they sweep in the page's
   * one phase — at the rects the bars take, standing on the svg's baseline
   * with their data end rounded like a bar's.
   */
  test("loading: the marks are Skeletons standing on the baseline, data end rounded", async () => {
    const { q, all } = await mount(<BarChart isLoading label="x" description="y" data={PRINTED} x="year" xLabel="Year" series={TWO} />);
    const marks = all("chart-skeleton-mark");
    expect(marks).toHaveLength(6);
    const baseline = q("chart-skeleton-baseline").getBoundingClientRect();
    for (const mark of marks) {
      const s = getComputedStyle(mark);
      expect(s.backgroundColor).toBe(tokenColor("--ui-bg-sunken"));
      expect(s.borderTopLeftRadius).toBe("4px");
      expect(s.borderBottomLeftRadius).toBe("0px");
      // The baseline is a 1px stroke centred at height + 0.5; a bar — and so
      // its placeholder — stands at `height`, the stroke's top edge.
      expect(mark.getBoundingClientRect().bottom).toBeCloseTo(baseline.top - 0.5, 1);
    }
    expect(q("chart-skeleton-mark").getAnimations({ subtree: true }).length).toBeGreaterThan(0);
  });

  test("the plot fades in when loading ends, and never on a first render", async () => {
    const fading = () =>
      q("chart-marks").getAnimations().find((a) => (a as CSSTransition).transitionProperty === "opacity");
    const { q } = await mount(bars());
    expect(fading()).toBeUndefined();
    act(() => root!.render(<BarChart isLoading label="x" description="y" data={PRINTED} x="year" xLabel="Year" series={TWO} />));
    act(() => root!.render(bars()));
    const fade = fading();
    expect(fade).toBeDefined();
    const [from] = (fade!.effect as KeyframeEffect).getKeyframes();
    expect(from!.opacity).toBe("0");
  });

  test("empty: the baseline and the message, at the same height", async () => {
    const { q } = await mount(<BarChart emptyText="No work in this range" label="x" description="y" data={[] as typeof PRINTED} x="year" xLabel="Year" series={TWO} />);
    expect(q("chart-empty").textContent).toBe("No work in this range");
    expect(q("chart-plot").getBoundingClientRect().height).toBe(241);
  });

  test("the server renders the same SVG as the first client render (ADR 0023 §7)", () => {
    const a = renderToString(bars());
    const b = renderToString(bars());
    expect(a).toBe(b);
    expect(a).toContain('data-slot="chart-bar"');
    expect(a).not.toContain("NaN");
  });
});

describe("Chart forwards per §5", () => {
  test("className, ref and native props land on the figure", async () => {
    let node: HTMLElement | null = null;
    const { q } = await mount(
      <BarChart ref={(n) => { node = n; }} className="max-w-xl" data-testid="c" label="x" description="y" data={PRINTED} x="year" xLabel="Year" series={TWO} />,
    );
    const el = q("chart");
    expect(node).toBe(el);
    expect(el.classList.contains("max-w-xl")).toBe(true);
    expect(el.dataset.testid).toBe("c");
  });
});

/** The Bar sheet's horizontal specimen: four designers, ranked. */
const RANKED = [
  { name: "Josef Müller-Brockmann", posters: 342 },
  { name: "Massimo Vignelli", posters: 270 },
  { name: "Adrian Frutiger", posters: 198 },
  { name: "Otl Aicher", posters: 135 },
];
const rows = () => (
  <BarChart
    orientation="horizontal"
    label="Posters by designer"
    description="Müller-Brockmann made the most."
    data={RANKED}
    x="name"
    xLabel="Designer"
    series={[{ key: "posters", label: "Posters" }]}
  />
);

describe("Category names on the x axis never run together", () => {
  const CATS = ["Posters", "Typography", "Wayfinding", "Branding", "Pictograms"].map((category, i) => ({ category, n: 10 + i }));
  const chart = <BarChart label="x" description="y" data={CATS} x="category" xLabel="Category" series={[{ key: "n", label: "Searches" }]} />;
  const boxes = (all: (slot: string) => HTMLElement[]) =>
    all("chart-tick")
      .filter((t) => t.closest('[data-slot="chart-x-axis"]'))
      .map((t) => t.getBoundingClientRect());

  test("on a phone-width frame they thin out, each clear of the next", async () => {
    // The stand-in screen at 320px printed "PostersTypographyWayfinding…".
    const { all } = await mount(chart, 288);
    const ticks = boxes(all);
    expect(ticks.length).toBeLessThan(5);
    expect(ticks.length).toBeGreaterThan(1);
    ticks.slice(1).forEach((b, i) => expect(b.left - ticks[i]!.right).toBeGreaterThanOrEqual(4));
  });

  test("at the sheet's width every category keeps its name", async () => {
    const { all } = await mount(chart);
    expect(boxes(all)).toHaveLength(5);
  });
});

describe("Horizontal bars are the Bar sheet's ranked rows", () => {
  test("on a phone-width frame the name lane yields, so the bars keep room", async () => {
    // The stand-in screen at 320px: a fixed 168px lane left the bars 8px.
    const { q } = await mount(rows(), 288);
    const row = q("chart-plot-row").getBoundingClientRect().width;
    expect(q("chart-y-axis").getBoundingClientRect().width).toBeCloseTo(row * 0.4, 0);
    expect(q("chart-plot").getBoundingClientRect().width).toBeGreaterThan(row * 0.5);
  });

  test("a 168px name lane, 24px bars 16px apart, the value at each tip, no axis", async () => {
    const { q, all } = await mount(rows());
    const names = all("chart-tick");
    expect(names.map((n) => n.textContent)).toEqual(RANKED.map((r) => r.name));
    expect(q("chart-y-axis").getBoundingClientRect().width).toBe(168);
    const barBoxes = all("chart-bar").map((b) => b.getBoundingClientRect());
    expect(barBoxes.map((b) => b.height)).toEqual([24, 24, 24, 24]);
    expect(barBoxes.slice(1).map((b, i) => b.top - barBoxes[i]!.top)).toEqual([40, 40, 40]);
    // Each name centres on its bar.
    names.forEach((n, i) => {
      const r = n.getBoundingClientRect();
      expect(r.top + r.height / 2).toBe(barBoxes[i]!.top + 12);
    });
    // Bars share one scale, longest first, all from the same start.
    expect(new Set(barBoxes.map((b) => b.left)).size).toBe(1);
    expect(barBoxes.map((b) => b.width)).toEqual([...barBoxes.map((b) => b.width)].sort((a, b) => b - a));
    // The value: label-sm 600 in primary ink, 8px past the tip.
    const values = all("chart-value");
    expect(values.map((v) => v.textContent)).toEqual(["342", "270", "198", "135"]);
    const v = getComputedStyle(values[0]!);
    expect(v.fill).toBe(tokenColor("--ui-text-primary"));
    expect(v.fontWeight).toBe("600");
    expect(Math.round(values[0]!.getBoundingClientRect().left - barBoxes[0]!.right)).toBe(8);
    // The longest value stays inside the plot.
    expect(values[0]!.getBoundingClientRect().right).toBeLessThanOrEqual(q("chart-plot").getBoundingClientRect().right);
    // No grid, no baseline, no x axis, no legend: the rows carry it all.
    for (const slot of ["chart-grid", "chart-baseline", "chart-x-axis", "chart-legend"]) expect(all(slot)).toHaveLength(0);
  });

  test("↓ ↑ walk the rows, Home and End jump; the band and ring follow, no tooltip", async () => {
    const { q } = await mount(rows());
    await userEvent.keyboard("{Tab}{Tab}");
    await expect.poll(() => q("chart-announcer").textContent).toBe("Josef Müller-Brockmann, Posters, 342");
    const said = async (keys: string, text: string) => {
      await userEvent.keyboard(keys);
      await expect.poll(() => q("chart-announcer").textContent).toBe(text);
    };
    await said("{ArrowDown}", "Massimo Vignelli, Posters, 270");
    await said("{ArrowRight}", "Massimo Vignelli, Posters, 270");
    await said("{End}", "Otl Aicher, Posters, 135");
    await said("{ArrowUp}", "Adrian Frutiger, Posters, 198");
    await said("{Home}", "Josef Müller-Brockmann, Posters, 342");
    const band = q("chart-highlight").getBoundingClientRect();
    const bar = q("chart-bar").getBoundingClientRect();
    expect(band.top).toBe(bar.top - 8);
    expect(band.height).toBe(40);
    const ring = q("chart-focus-ring").getBoundingClientRect();
    expect(ring.height).toBeGreaterThan(bar.height);
    expect(q("chart-tooltip")).toBeUndefined();
  });

  test("a negative value grows left from zero, its value on the outside", async () => {
    const { all } = await mount(
      <BarChart
        orientation="horizontal"
        label="Change"
        description="Aicher fell."
        data={[{ name: "Vignelli", change: 60 }, { name: "Aicher", change: -40 }]}
        x="name"
        xLabel="Designer"
        series={[{ key: "change", label: "Change" }]}
      />,
    );
    const [up, down] = all("chart-bar").map((b) => b.getBoundingClientRect());
    expect(Math.round(down!.right)).toBe(Math.round(up!.left));
    const [, label] = all("chart-value");
    expect(label!.getBoundingClientRect().right).toBeLessThan(down!.left);
  });

  test("more than one series, stacking or a rule is refused", () => {
    expect(() =>
      renderToString(
        <Chart label="x" description="y" data={PRINTED} x="year" xLabel="Year" series={TWO}>
          <Chart.Bars orientation="horizontal" />
        </Chart>,
      ),
    ).toThrow(/one series/);
  });

  test("loading reserves four rows of sunken marks", async () => {
    const { q, all } = await mount(
      <BarChart orientation="horizontal" isLoading label="x" description="y" data={[] as typeof RANKED} x="name" xLabel="Designer" series={[{ key: "posters", label: "Posters" }]} />,
    );
    expect(q("chart-skeleton").children).toHaveLength(4);
    const first = q("chart-skeleton-mark");
    expect(getComputedStyle(first).borderTopRightRadius).toBe("4px");
    expect(getComputedStyle(first).borderTopLeftRadius).toBe("0px");
    expect(q("chart-plot").getBoundingClientRect().height).toBe(4 * 40 - 16 + 1);
    expect(all("chart-tick")).toHaveLength(0);
  });
});

describe("Chart's row skeleton under dir=rtl", () => {
  /**
   * The plot is drawn in physical coordinates — bars grow rightward from
   * x = 0 in either direction — so the placeholder's rounded data end must be
   * physical too. A logical `rounded-e` put it on the bar's base in RTL.
   */
  test("the rounded end stays on the right, where the bar's data end is", async () => {
    const { q } = await mount(
      <div dir="rtl">
        <BarChart orientation="horizontal" isLoading label="x" description="y" data={[] as typeof RANKED} x="name" xLabel="Designer" series={[{ key: "posters", label: "Posters" }]} />
      </div>,
    );
    const mark = getComputedStyle(q("chart-skeleton-mark"));
    expect(mark.borderTopRightRadius).toBe("4px");
    expect(mark.borderTopLeftRadius).toBe("0px");
  });
});

describe("Forced colours keep series apart without colour", () => {
  afterEach(async () => {
    await commands.setForcedColors(false);
  });

  test("slot 1 is solid system ink, slot 2 the sheet's 45° hatch inside an outline", async () => {
    const { all } = await mount(bars());
    // Read before emulating: in forced colours the probe's own colour is forced too.
    const slot1 = tokenColor("--ui-data-cat-1-solid");
    await commands.setForcedColors(true);
    expect(matchMedia("(forced-colors: active)").matches).toBe(true);
    const [posters, books] = all("chart-series");
    const ink = getComputedStyle(posters!.querySelector("path")!);
    const hatch = getComputedStyle(books!.querySelector("path")!);
    // CanvasText resolves to a real colour, not the slot's.
    expect(ink.fill).not.toBe(slot1);
    expect(ink.fill).toMatch(/^rgb/);
    expect(hatch.fill).toMatch(/^url\("?#.+-2"?\)$/);
    expect(hatch.stroke).toBe(ink.fill);
    // The pattern exists and is the 45° family: lines rising left to right.
    const id = hatch.fill.match(/#([^")]+)/)![1]!;
    const pattern = document.getElementById(id)!;
    expect(pattern.tagName.toLowerCase()).toBe("pattern");
    expect(pattern.querySelector("path")!.getAttribute("d")).toContain("l6-6");
  });

  test("the legend keys wear the same fills as their marks", async () => {
    const { all } = await mount(bars());
    await commands.setForcedColors(true);
    const keys = all("chart-legend-item").map((li) => getComputedStyle(li.querySelector("path")!).fill);
    const marks = all("chart-series").map((g) => getComputedStyle(g.querySelector("path")!).fill);
    expect(keys).toEqual(marks);
  });

  test("all eight slots get eight different fills", async () => {
    const data = [{ c: "a", s1: 1, s2: 2, s3: 3, s4: 4, s5: 5, s6: 6, s7: 7, s8: 8 }];
    const series = (["s1", "s2", "s3", "s4", "s5", "s6", "s7", "s8"] as const).map((key) => ({ key, label: key }));
    const { all } = await mount(<BarChart label="x" description="y" data={data} x="c" xLabel="C" series={series} />);
    await commands.setForcedColors(true);
    const fills = all("chart-series").map((g) => getComputedStyle(g.querySelector("path")!).fill);
    const patterns = fills.slice(1).map((f) => document.getElementById(f.match(/#([^")]+)/)![1]!)!.innerHTML);
    expect(new Set(fills).size).toBe(8);
    expect(new Set(patterns).size).toBe(7);
  });

  test("out of forced colours, the slot colours are untouched", async () => {
    const { all } = await mount(bars());
    expect(getComputedStyle(all("chart-series")[1]!.querySelector("path")!).fill).toBe(tokenColor("--ui-data-cat-2-solid"));
  });
});

describe("Hovering a legend entry dims the other series (Bar sheet: Interaction)", () => {
  const opacities = (all: (slot: string) => (SVGElement & HTMLElement)[]) =>
    all("chart-series").map((g) => getComputedStyle(g).opacity);

  test("bars: the others drop to 0.32, the hovered one stays whole, leaving restores", async () => {
    const { all } = await mount(bars());
    expect(opacities(all)).toEqual(["1", "1"]);
    const [, books] = all("chart-legend-item");
    await userEvent.hover(books!);
    await expect.poll(() => opacities(all)).toEqual(["0.32", "1"]);
    await userEvent.unhover(books!);
    await expect.poll(() => opacities(all)).toEqual(["1", "1"]);
  });

  test("lines and their washes dim together", async () => {
    const { all } = await mount(
      <AreaChart label="x" description="y" data={PRINTED} x="year" xLabel="Year" series={TWO} />,
    );
    await userEvent.hover(all("chart-legend-item")[0]!);
    await expect.poll(() => all("chart-area").map((a) => getComputedStyle(a).opacity)).toEqual(["1", "0.32"]);
    expect(opacities(all)).toEqual(["1", "0.32"]);
  });
});

describe("The tooltip is on the overlay layer", () => {
  test("fixed on --ui-z-tooltip, inside the chart's own figure, and not cut by a clipping parent", async () => {
    // A 60px clipping box. Focus scrolls it so the plot's top is at the top
    // of the box; the card, 16px into the plot and ~70px tall, ends past the
    // clip — where an absolutely positioned card would have been cut.
    const { q } = await mount(
      <div style={{ height: 60, overflow: "hidden" }}>{bars()}</div>,
      // Narrower than the test frame (414px): the positioner measures the real
      // window now, and a chart wider than it would shift the card to fit.
      400,
    );
    await userEvent.keyboard("{Tab}{Tab}{Tab}{Tab}{End}");
    await expect.poll(() => q("chart-tooltip")).toBeTruthy();
    const card = q("chart-tooltip");
    const positioner = card.parentElement!;
    expect(getComputedStyle(positioner).position).toBe("fixed");
    const probe = document.createElement("div");
    probe.style.zIndex = "var(--ui-z-tooltip)";
    probe.style.position = "relative";
    document.body.appendChild(probe);
    expect(getComputedStyle(positioner).zIndex).toBe(getComputedStyle(probe).zIndex);
    probe.remove();
    // Portalled into the figure, so a brand scope on any ancestor still reaches it.
    expect(q("chart").contains(card)).toBe(true);
    // The last band sits right of centre, so the card opens to its LEFT.
    const band = q("chart-highlight").getBoundingClientRect();
    const box = card.getBoundingClientRect();
    expect(Math.round(band.left - box.right)).toBe(8);
    // The card reaches past the clipping box…
    expect(box.bottom).toBeGreaterThan(q("chart").parentElement!.getBoundingClientRect().bottom);
    // …and is painted there: hit-testing a point below the clip finds it, not
    // whatever is behind. (The card ignores the pointer by design; switched on
    // for this probe only, since elementFromPoint skips pointer-events: none.)
    card.style.pointerEvents = "auto";
    const hit = document.elementFromPoint(box.left + box.width / 2, box.bottom - 4);
    expect(card.contains(hit) || hit === card).toBe(true);
  });
});

describe("The legend toggles series (Bar sheet: Legend toggle)", () => {
  const boxes = (c: HTMLElement) => [...c.querySelectorAll<HTMLInputElement>('[data-slot="chart-legend-item"] input[type="checkbox"]')];

  test("each entry is a native checkbox named by its series, checked while shown", async () => {
    const { container: c } = await mount(bars());
    const [posters, books] = boxes(c);
    expect([posters!.checked, books!.checked]).toEqual([true, true]);
    // The label is the checkbox's name: the visible series name.
    expect(posters!.labels?.[0]?.textContent).toBe("Posters");
  });

  test("hiding a series regroups the bars and keeps the axis domain", async () => {
    const { all, container: c } = await mount(bars());
    const ticks = () => all("chart-tick").map((t) => t.textContent);
    const before = ticks();
    expect(all("chart-series")).toHaveLength(2);
    const box = (i: number) => all("chart-series")[i]!.querySelector("path")!.getBoundingClientRect();
    // The first band's centre: midway across the pair of bars.
    const bandCentre = (box(0).left + box(1).right) / 2;
    const booksBefore = box(1).left;
    await userEvent.click(all("chart-legend-item")[0]!);
    await expect.poll(() => all("chart-series").map((g) => g.dataset.series)).toEqual(["books"]);
    expect(boxes(c)[0]!.checked).toBe(false);
    // The group closes up: Books alone centres on its band rather than
    // standing beside a hole.
    expect(box(0).left).toBeLessThan(booksBefore);
    expect(Math.abs((box(0).left + box(0).right) / 2 - bandCentre)).toBeLessThan(1);
    // The axis was read off both series: the bars that stay do not jump.
    expect(ticks()).toEqual(before);
    await userEvent.click(all("chart-legend-item")[0]!);
    await expect.poll(() => all("chart-series")).toHaveLength(2);
  });

  test("a hidden entry: outlined key in its slot colour, muted name", async () => {
    const { all } = await mount(bars());
    await userEvent.click(all("chart-legend-item")[1]!);
    const books = all("chart-legend-item")[1]!;
    await expect.poll(() => books.dataset.hidden).toBe("");
    const key = getComputedStyle(books.querySelector("path")!);
    expect(key.fill).toBe("none");
    expect(key.stroke).toBe(tokenColor("--ui-data-cat-2-solid"));
    expect(getComputedStyle(books.querySelector('[data-slot="chart-legend-label"]')!).color).toBe(tokenColor("--ui-text-muted"));
    const shown = all("chart-legend-item")[0]!.querySelector('[data-slot="chart-legend-label"]')!;
    expect(getComputedStyle(shown).color).toBe(tokenColor("--ui-text-secondary"));
  });

  test("the last shown series cannot be hidden: aria-disabled, still focusable", async () => {
    const { all, container: c } = await mount(bars());
    await userEvent.click(all("chart-legend-item")[0]!);
    const books = boxes(c)[1]!;
    await expect.poll(() => books.getAttribute("aria-disabled")).toBe("true");
    // Playwright waits on an aria-disabled target; a reader's click does not.
    await userEvent.click(all("chart-legend-item")[1]!, { force: true });
    expect(books.checked).toBe(true);
    expect(all("chart-series")).toHaveLength(1);
    expect(books.disabled).toBe(false);
    expect(getComputedStyle(all("chart-legend-item")[1]!).cursor).toBe("not-allowed");
  });

  test("Space toggles from the keyboard, and the entry paints the focus ring", async () => {
    const { all, container: c } = await mount(bars());
    await userEvent.keyboard("{Tab}{Tab}");
    const [posters] = boxes(c);
    expect(document.activeElement).toBe(posters);
    const entry = all("chart-legend-item")[0]!;
    const ring = getComputedStyle(entry);
    expect(ring.outlineStyle).toBe("solid");
    expect(ring.outlineWidth).toBe("2px");
    expect(ring.outlineColor).toBe(tokenColor("--ui-border-focus"));
    await userEvent.keyboard(" ");
    await expect.poll(() => all("chart-series").map((g) => g.dataset.series)).toEqual(["books"]);
  });

  test("every entry is a 24px target; hover fills it", async () => {
    const { all } = await mount(bars());
    const entry = all("chart-legend-item")[0]!;
    // 4 + 16.2 + 4: the footnote's line is 16.2px (#59), so the entry is a
    // fifth of a pixel over the sheet's 24. It must never be UNDER 24.
    const h = entry.getBoundingClientRect().height;
    expect(h).toBeGreaterThanOrEqual(24);
    expect(h).toBeCloseTo(24, 0);
    await userEvent.hover(entry);
    await expect.poll(() => getComputedStyle(entry).backgroundColor).toBe(tokenColor("--ui-bg-hover"));
  });

  test("the table still lists a hidden series", async () => {
    const { all, container: c } = await mount(bars());
    await userEvent.click(all("chart-legend-item")[1]!);
    await userEvent.click(c.querySelector<HTMLButtonElement>('button[aria-label="View as table"]')!);
    await expect.poll(() => [...c.querySelectorAll("th")].map((th) => th.textContent)).toContain("Books");
  });

  test("the keyboard walks only the shown series", async () => {
    const { q, all } = await mount(bars());
    await userEvent.click(all("chart-legend-item")[0]!);
    // Two legend entries, then the plot.
    await userEvent.keyboard("{Tab}{Tab}{Tab}{Tab}{ArrowUp}");
    await expect.poll(() => q("chart-announcer").textContent).toBe("1957, Books, 80");
  });
});

describe("An event rule runs down the plot (the stand-in screen's \"Repositioned\")", () => {
  test("at a category: solid, border-strong, the plot's full height, centred on the category", async () => {
    const { q } = await mount(
      <Chart size="sm" label="x" description="y" data={PRINTED} x="year" xLabel="Year" series={[TWO[0]!]}>
        <Chart.Lines />
        <Chart.Rule at="1967" label="Repositioned" />
      </Chart>,
    );
    const rule = q("chart-rule");
    expect(rule.dataset.axis).toBe("x");
    const path = rule.querySelector("path")!;
    expect(getComputedStyle(path).stroke).toBe(tokenColor("--ui-border-strong"));
    expect(getComputedStyle(path).strokeDasharray).toBe("none");
    const box = path.getBoundingClientRect();
    expect(Math.round(box.height)).toBe(160);
    // The 1967 tick is centred on the same x.
    const tick = [...container!.querySelectorAll<HTMLElement>('[data-slot="chart-x-axis"] [data-slot="chart-tick"]')].find((t) => t.textContent === "1967")!;
    const t = tick.getBoundingClientRect();
    expect(Math.abs(box.left + box.width / 2 - (t.left + t.width / 2))).toBeLessThan(1.5);
    expect(q("chart-rule-label").textContent).toBe("Repositioned");
  });

  test("near the plot's end the label turns to the line's left, so it never overhangs the frame", async () => {
    const { q } = await mount(
      <Chart size="sm" label="x" description="y" data={PRINTED} x="year" xLabel="Year" series={[TWO[0]!]}>
        <Chart.Lines />
        <Chart.Rule at="1975" label="Repositioned" />
      </Chart>,
    );
    const label = q("chart-rule-label");
    expect(label.dataset.placement).toBe("start");
    expect(label.getBoundingClientRect().right).toBeLessThanOrEqual(q("chart-plot").getBoundingClientRect().right);
  });

  test("on a time axis it sits at its date, between the rows", async () => {
    const rows = [1951, 1953, 1961].map((y, i) => ({ when: new Date(Date.UTC(y, 0, 1)), n: [100, 200, 300][i]! }));
    const { q } = await mount(
      <Chart xScale="time" size="sm" label="x" description="y" data={rows} x="when" xLabel="Year" series={[{ key: "n", label: "Posters" }]}>
        <Chart.Lines />
        <Chart.Rule at={new Date(Date.UTC(1956, 0, 1))} label="New press" />
      </Chart>,
    );
    // The x axis spans the plotted width (the direct-label lane excluded).
    const axis = q("chart-x-axis").getBoundingClientRect();
    const x = q("chart-rule").querySelector("path")!.getBoundingClientRect().left - axis.left;
    // 1956 is half-way from 1951 to 1961 (to within a leap day).
    expect(Math.abs(x - axis.width / 2)).toBeLessThan(4);
  });

  test("an `at` that names nothing on the axis is refused, not silently dropped", () => {
    const quiet = console.error;
    console.error = () => {};
    try {
      expect(() =>
        renderToString(
          <Chart label="x" description="y" data={PRINTED} x="year" xLabel="Year" series={[TWO[0]!]}>
            <Chart.Lines />
            <Chart.Rule at="1999" label="Nothing" />
          </Chart>,
        ),
      ).toThrow(/must name a category/);
    } finally {
      console.error = quiet;
    }
  });
});

describe("A percent stack fills every category to 100%", () => {
  const percent = () => (
    <BarChart
      label="Share of printed work"
      description="Posters were most of the output every year."
      data={PRINTED}
      x="year"
      xLabel="Year"
      series={TWO}
      isStacked={{ isPercent: true }}
    />
  );

  test("the value axis runs 0–100% and every column reaches the top", async () => {
    const { q, all } = await mount(percent());
    expect(all("chart-tick").slice(0, 5).map((t) => t.textContent)).toEqual(["0%", "25%", "50%", "75%", "100%"]);
    const plot = q("chart-plot").getBoundingClientRect();
    const tops = all("chart-series")[1]!.querySelectorAll("path");
    for (const p of tops) expect(Math.round(p.getBoundingClientRect().top - plot.top)).toBe(0);
  });

  test("the announcement says the share, then the value; the table keeps the values", async () => {
    const { q } = await mount(percent());
    await userEvent.keyboard("{Tab}{Tab}{Tab}{Tab}");
    // 1957: 120 of 200 posters = 60%.
    await expect.poll(() => q("chart-announcer").textContent).toBe("1957, Posters, 60% (120)");
    await userEvent.click(q("chart-table-toggle"));
    expect(q("chart-table").textContent).toContain("120");
    expect(q("chart-table").textContent).not.toContain("60%");
  });

  test("a negative value is refused: it has no share of a whole", () => {
    const quiet = console.error;
    console.error = () => {};
    try {
      expect(() =>
        renderToString(
          <BarChart label="x" description="y" data={[{ year: 1, posters: -1, books: 2 }]} x="year" xLabel="Year" series={TWO} isStacked={{ isPercent: true }} />,
        ),
      ).toThrow(/negative value has no share/);
    } finally {
      console.error = quiet;
    }
  });
});

describe("A scatter places each reading by x and y", () => {
  // Shuffled on purpose: the plot sorts by x.
  const BRANDS = [
    { share: 31, growth: 12, searches: 900, name: "Tschichold" },
    { share: 8, growth: 4, searches: 100, name: "Crouwel" },
    { share: 22, growth: -6, searches: 400, name: "Frutiger" },
  ];
  const scatter = (extra: Record<string, unknown> = {}) => (
    <ScatterPlot
      label="Market map"
      description="Larger brands grew faster."
      data={BRANDS}
      x="share"
      xLabel="Share"
      xFormat={{ style: "unit", unit: "percent" }}
      series={[{ key: "growth", label: "Growth" }]}
      {...extra}
    />
  );

  test("the x axis hugs the data, dots sit at their values, no crosshair, no direct label", async () => {
    const { q, all } = await mount(scatter());
    const xs = all("chart-tick").filter((t) => t.closest('[data-slot="chart-x-axis"]')).map((t) => t.textContent);
    expect(xs[0]).not.toBe("0%");
    expect(all("chart-dot")).toHaveLength(3);
    expect(container!.querySelector('[data-slot="chart-direct-label"]')).toBeNull();
    // Left to right in x order, whatever order the rows came in.
    const lefts = all("chart-dot").map((d) => d.getBoundingClientRect().left);
    expect([...lefts].sort((a, b) => a - b)).toEqual(lefts);
    await userEvent.hover(all("chart-dot")[0]!);
    expect(container!.querySelector('[data-slot="chart-crosshair"]')).toBeNull();
    void q;
  });

  test("the keyboard walks dots in x order and names the x it measures", async () => {
    const { q } = await mount(scatter());
    await userEvent.keyboard("{Tab}{Tab}");
    await expect.poll(() => q("chart-announcer").textContent).toBe("Share 8%, Growth, 4");
    await userEvent.keyboard("{ArrowRight}");
    await expect.poll(() => q("chart-announcer").textContent).toBe("Share 22%, Growth, -6");
  });

  test("onSelect gets the row's index in the data as given, not as sorted", async () => {
    const picked: number[] = [];
    const { q } = await mount(scatter({ onSelect: (s: { index: number }) => picked.push(s.index) }));
    await userEvent.keyboard("{Tab}{Tab}{Enter}");
    expect(picked).toEqual([1]);
    void q;
  });

  test("Enter after a click selects the clicked dot, and the arrows go on from it", async () => {
    const picked: number[] = [];
    const { q, all } = await mount(scatter({ onSelect: (s: { index: number }) => picked.push(s.index) }));
    const plot = q("chart-plot").getBoundingClientRect();
    const dot = all("chart-dot")[2]!.getBoundingClientRect();
    await userEvent.click(q("chart-plot"), {
      position: { x: dot.left + dot.width / 2 - plot.left, y: dot.top + dot.height / 2 - plot.top },
    });
    await userEvent.keyboard("{Enter}");
    expect(picked).toEqual([0, 0]);
    expect(q("chart-focus-ring")).toBeDefined();
    await userEvent.keyboard("{ArrowLeft}");
    await expect.poll(() => q("chart-announcer").textContent).toBe("Share 22%, Growth, -6");
  });

  test("a dot that moved is dropped when another shares its x", async () => {
    const picked: number[] = [];
    const chart = (data: typeof BRANDS) => scatter({ data, onSelect: (s: { index: number }) => picked.push(s.index) });
    const { q } = await mount(chart(BRANDS));
    await userEvent.keyboard("{Tab}{Tab}{ArrowRight}");
    await expect.poll(() => q("chart-announcer").textContent).toBe("Share 22%, Growth, -6");
    // Two dots at 22% now, and neither where the focused one was.
    const twin = { share: 22, growth: 9, searches: 50, name: "Twin" };
    act(() => root!.render(chart([...BRANDS, twin, { ...twin, share: 1 }, { ...twin, share: 2 }])));
    expect(q("chart-focus-ring")).toBeUndefined();
    await userEvent.keyboard("{Enter}");
    expect(picked).toEqual([]);
  });

  test("Enter after a click on empty ground does not select the dot of an earlier visit", async () => {
    const picked: number[] = [];
    const { q } = await mount(
      <>
        {scatter({ onSelect: (s: { index: number }) => picked.push(s.index) })}
        <button type="button" data-slot="elsewhere">Elsewhere</button>
      </>,
    );
    await userEvent.keyboard("{Tab}{Tab}{ArrowRight}");
    expect(q("chart-focus-ring")).toBeDefined();
    // With its ring showing, the dot is still the reader's place.
    await userEvent.click(q("chart-plot"), { position: { x: 340, y: 20 } });
    expect(q("chart-focus-ring")).toBeDefined();
    await userEvent.click(q("elsewhere"));
    await userEvent.click(q("chart-plot"), { position: { x: 340, y: 20 } });
    await userEvent.keyboard("{Enter}");
    expect(picked).toEqual([]);
    expect(outline(q("chart-plot"))).toBe(`2px solid ${tokenColor("--ui-border-focus")}`);
  });

  test("a bubble's area follows its measure, which the table and announcement carry", async () => {
    const { q, all } = await mount(scatter({ areaKey: "searches", areaLabel: "Searches" }));
    const sizes = all("chart-dot").map((d) => d.getBoundingClientRect().width);
    // 100, 400, 900 searches: areas 1 : 4 : 9 above the smallest dot.
    expect(sizes[0]!).toBeLessThan(sizes[1]!);
    expect(sizes[1]!).toBeLessThan(sizes[2]!);
    await userEvent.keyboard("{Tab}{Tab}");
    await expect.poll(() => q("chart-announcer").textContent).toBe("Share 8%, Growth, 4, Searches 100");
    await userEvent.click(q("chart-table-toggle"));
    expect(q("chart-table").textContent).toContain("Searches");
    expect(q("chart-table").textContent).toContain("900");
  });

  test("two rules quarter it: a value rule across, an `at` rule down", async () => {
    const { all } = await mount(
      <Chart xScale="linear" label="x" description="y" data={BRANDS} x="share" xLabel="Share" series={[{ key: "growth", label: "Growth" }]}>
        <Chart.Dots />
        <Chart.Rule value={0} label="No growth" />
        <Chart.Rule at={20} label="Leaders" />
      </Chart>,
    );
    expect(all("chart-rule").map((r) => r.dataset.axis ?? "y")).toEqual(["y", "x"]);
  });

  test("bars on a linear axis are refused", () => {
    const quiet = console.error;
    console.error = () => {};
    try {
      expect(() =>
        renderToString(
          <Chart xScale="linear" label="x" description="y" data={BRANDS} x="share" xLabel="Share" series={[{ key: "growth", label: "Growth" }]}>
            <Chart.Bars />
          </Chart>,
        ),
      ).toThrow(/a bar is a category/);
    } finally {
      console.error = quiet;
    }
  });
});

describe("A histogram's bins touch", () => {
  // Every bin holds a reading: an empty bin draws no bar to measure.
  const READINGS = [3, 7, 12, 14, 18, 19, 21, 22, 27, 33, 41];
  const hist = () => <Histogram label="Poster widths" description="Most posters are 10–30 cm." values={READINGS} binCount={4} xLabel="Width (cm)" />;

  test("bins are named by nice ranges and count every reading", async () => {
    const { all } = await mount(hist());
    const names = all("chart-tick").filter((t) => t.closest('[data-slot="chart-x-axis"]')).map((t) => t.textContent);
    expect(names[0]).toBe("0–10");
    expect(all("chart-bar")).toHaveLength(5);
  });

  test("each bar fills its band, 2px from the next", async () => {
    const { all } = await mount(hist());
    const boxes = all("chart-bar").map((b) => b.getBoundingClientRect());
    for (let i = 1; i < boxes.length; i++) {
      expect(Math.round(boxes[i]!.left - boxes[i - 1]!.right)).toBe(2);
    }
  });

  test("the table lists each bin and its count", async () => {
    const { q } = await mount(hist());
    await userEvent.click(q("chart-table-toggle"));
    expect(q("chart-table").textContent).toContain("10–20");
    expect(q("chart-table").textContent).toContain("Count");
  });
});

describe("A scatter whose values never reach zero", () => {
  test("keeps its baseline on the plot's floor, not off the plot", async () => {
    const far = [
      { share: 40, growth: 52 },
      { share: 60, growth: 71 },
    ];
    const { q } = await mount(
      <ScatterPlot label="x" description="y" data={far} x="share" xLabel="Share" series={[{ key: "growth", label: "Growth" }]} />,
    );
    const base = q("chart-baseline").getBoundingClientRect();
    const plot = q("chart-plot").getBoundingClientRect();
    expect(base.top).toBeGreaterThanOrEqual(plot.top);
    expect(base.bottom).toBeLessThanOrEqual(plot.bottom + 1);
    // The lowest tick is not zero: the axis hugs the data.
    expect(container!.querySelector('[data-slot="chart-y-axis"] [data-slot="chart-tick"]')!.textContent).not.toBe("0");
  });
});

describe("Every marker shape fits its 8px key (legend and tooltip)", () => {
  // Eight series, so the legend and the tooltip draw all eight shapes.
  const KEYS = ["a", "b", "c", "d", "e", "f", "g", "h"] as const;
  const DATA = [1957, 1961, 1964].map((year, i) => Object.fromEntries([["year", year], ...KEYS.map((k, j) => [k, 10 + i * 3 + j * 5])]));
  const EIGHT = KEYS.map((key) => ({ key, label: key.toUpperCase() }));
  const outside = (svgs: SVGSVGElement[]) =>
    svgs.flatMap((svg) => {
      const b = svg.querySelector("path")!.getBBox();
      // An svg's overflow is hidden, so anything past its 8px box is cut off.
      expect(getComputedStyle(svg).overflow).toBe("hidden");
      const r2 = (n: number) => Math.round(n * 100) / 100;
      const [x0, y0, x1, y1] = [r2(b.x), r2(b.y), r2(b.x + b.width), r2(b.y + b.height)];
      return x0 < 0 || y0 < 0 || x1 > 8 || y1 > 8 ? [`${svg.querySelector("path")!.getAttribute("d")} → ${x0},${y0} … ${x1},${y1}`] : [];
    });

  test("no legend key is drawn past its box", async () => {
    const { all } = await mount(<LineChart label="x" description="y" data={DATA} x="year" xLabel="Year" series={EIGHT} />);
    const keys = all("chart-legend-key") as unknown as SVGSVGElement[];
    expect(keys).toHaveLength(8);
    expect(outside(keys)).toEqual([]);
  });

  test("a hidden series' outlined key stays inside its box: inset by half the stroke, round-joined", async () => {
    const { all } = await mount(<LineChart label="x" description="y" data={DATA} x="year" xLabel="Year" series={EIGHT} />);
    // Hide every shape but the circle (one series must stay shown).
    for (const entry of all("chart-legend-item").slice(1)) await userEvent.click(entry);
    await expect.poll(() => all("chart-legend-item").filter((e) => e.querySelector("input")!.checked).length).toBe(1);
    const keys = (all("chart-legend-key") as unknown as SVGSVGElement[]).slice(1);
    const hairline = parseFloat(getComputedStyle(keys[0]!.querySelector("path")!).strokeWidth);
    for (const svg of keys) {
      const path = svg.querySelector("path")!;
      const s = getComputedStyle(path);
      expect(s.fill).toBe("none");
      // A mitred join reaches past the inset at an acute corner; a round one
      // reaches exactly half the stroke, which the inset already leaves clear.
      expect(s.strokeLinejoin).toBe("round");
      const b = path.getBBox();
      const half = hairline / 2;
      expect(b.x).toBeGreaterThanOrEqual(half - 0.01);
      expect(b.y).toBeGreaterThanOrEqual(half - 0.01);
      expect(b.x + b.width).toBeLessThanOrEqual(8 - half + 0.01);
      expect(b.y + b.height).toBeLessThanOrEqual(8 - half + 0.01);
    }
  });

  test("no tooltip key is drawn past its box", async () => {
    const { q } = await mount(<LineChart label="x" description="y" data={DATA} x="year" xLabel="Year" series={EIGHT} />, 400);
    await userEvent.hover(q("chart-plot"));
    await expect.poll(() => q("chart-tooltip")).toBeTruthy();
    const keys = [...q("chart-tooltip").querySelectorAll<SVGSVGElement>('[data-slot="chart-tooltip-row"] > svg')];
    expect(keys).toHaveLength(8);
    expect(outside(keys)).toEqual([]);
  });

  test("every ring is its mark's own outline, stroked 2px clear in the surface", async () => {
    // The ring was the shape scaled from r 4 to r 6, which is 2px only where
    // an edge sits r from the centre: the triangle's slants were 1.21px, the
    // plus's arms 0.8px. A stroke on the mark's outline is 2px on every edge.
    // Hovered, so the crosshair rings a marker on all eight lines.
    const { q, all } = await mount(<LineChart label="x" description="y" data={DATA} x="year" xLabel="Year" series={EIGHT} />);
    await userEvent.hover(q("chart-plot"));
    await expect.poll(() => all("chart-marker-ring").length).toBe(8);
    const rings = all("chart-marker-ring");
    const surface = tokenColor("--ui-bg-surface");
    for (const ring of rings) {
      expect(ring.getAttribute("d")).toBe(ring.nextElementSibling!.getAttribute("d"));
      const s = getComputedStyle(ring);
      expect([s.fill, s.stroke, s.strokeWidth, s.strokeLinejoin]).toEqual([surface, surface, "4px", "miter"]);
    }
  });
});
