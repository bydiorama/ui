import { afterEach, describe, expect, test } from "vitest";
import { userEvent } from "vitest/browser";
import { createRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { act, createRef } from "react";
import type { ReactElement } from "react";

import { resolveThemePair, toStyleObject } from "@bydiorama/tokens";

import { Heatmap, type HeatmapSelection } from "./heatmap.tsx";

const HOURS = ["00", "02", "04", "06", "08", "10", "12", "14", "16", "18", "20", "22"] as const;
const COLUMNS = HOURS.map((h) => ({ key: `h${h}` as const, label: `${h}:00` }));
type Row = { day: string } & Partial<Record<`h${(typeof HOURS)[number]}`, number | null>>;
const week = (day: string, v: readonly (number | null)[]): Row =>
  Object.fromEntries([["day", day], ...HOURS.map((h, i) => [`h${h}`, v[i] ?? null])]) as Row;
const SEARCHES: Row[] = [
  week("Mon", [40, 20, 60, 420, 940, 880, 760, 820, 640, 380, 220, 100]),
  week("Tue", [50, 30, 80, 460, 1010, 920, 800, 860, 700, 400, 240, 110]),
  week("Wed", [45, 25, 70, 440, 980, 900, 780, 840, 680, 390, 230, 1200]),
];
/** One value in each of the seven bins of 0–1,200 (bins are 171.4 wide). */
const LADDER = [week("All", [0, 200, 380, 560, 740, 920, 1200, 100, 300, 500, 700, 1100])];
const SEQ_STEPS = ["seq-1", "seq-2", "seq-3", "seq-4", "seq-5", "seq-6", "seq-7"];

const CHANGE = [
  { topic: "Brand", q1: 0.12, q2: 0.41 },
  { topic: "Support", q1: 0, q2: -0.09 },
  { topic: "Rivals", q1: -0.32, q2: null as number | null },
];
const QUARTERS = [{ key: "q1", label: "Q1" }, { key: "q2", label: "Q2" }] as const;

function tokenColor(name: string, scheme: "light" | "dark" = "light"): string {
  const probe = document.createElement("div");
  probe.style.colorScheme = scheme;
  probe.style.color = `var(${name})`;
  document.body.appendChild(probe);
  const value = getComputedStyle(probe).color;
  probe.remove();
  return value;
}

/** WCAG 2.x contrast between two computed `rgb()` colours. */
function contrast(a: string, b: string): number {
  const lum = (c: string) => {
    const [r, g, bl] = c.match(/[\d.]+/g)!.slice(0, 3).map((n) => {
      const v = Number(n) / 255;
      return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * bl!;
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}

let container: HTMLDivElement | null = null;
let root: Root | null = null;

/** Render into the mounted root, then let the ResizeObserver report the real
 *  width, and the label and tick measurements settle. */
async function render(ui: ReactElement) {
  act(() => root!.render(ui));
  for (let i = 0; i < 2; i++) {
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    await act(async () => {});
  }
}

/** 774px: the Chart anatomy sheet's frame, so the plot is 724px wide. */
async function mount(ui: ReactElement, width = 774, scheme: "light" | "dark" = "light") {
  container = document.createElement("div");
  container.style.width = `${width}px`;
  container.style.colorScheme = scheme;
  document.body.appendChild(container);
  root = createRoot(container);
  await render(ui);
  const all = (slot: string) => [...container!.querySelectorAll<HTMLElement>(`[data-slot="${slot}"]`)];
  const q = (slot: string) => all(slot)[0]!;
  return { q, all, container: container! };
}

afterEach(() => {
  act(() => root?.unmount());
  container?.remove();
  root = null;
  container = null;
});

const searches = (extra: Partial<Parameters<typeof Heatmap<Row>>[0]> = {}) => (
  <Heatmap
    label="Searches by hour"
    description="Searches peak mid-morning on weekdays."
    data={SEARCHES}
    y="day"
    yLabel="Day"
    columns={COLUMNS}
    valueLabel="Searches per hour"
    domain={[0, 1200]}
    {...extra}
  />
);

describe("Heatmap frames the grid the way Chart frames a plot", () => {
  test("a figure named by its title and described by its takeaway, on Chart's frame", async () => {
    const { q } = await mount(searches());
    const figure = q("heatmap");
    expect(figure.tagName).toBe("FIGURE");
    expect(document.getElementById(figure.getAttribute("aria-labelledby")!)!.textContent).toBe("Searches by hour");
    expect(document.getElementById(figure.getAttribute("aria-describedby")!)!.textContent).toContain("mid-morning");
    const s = getComputedStyle(figure);
    expect(s.backgroundColor).toBe(tokenColor("--ui-bg-surface"));
    expect(s.paddingTop).toBe("24px");
    expect(s.borderTopLeftRadius).toBe("8px");
  });

  test("the sheet's grid: a 40px row lane, 28px cells 2px apart, radius-sm", async () => {
    const { all } = await mount(searches());
    const [mon, tue] = all("heatmap-row");
    const cells = [...mon!.querySelectorAll<HTMLElement>('[data-slot="heatmap-cell"]')];
    expect(cells).toHaveLength(12);
    const label = mon!.querySelector<HTMLElement>('[data-slot="heatmap-row-label"]')!;
    expect(label.getBoundingClientRect().width).toBe(40);
    expect(cells[0]!.getBoundingClientRect().left - label.getBoundingClientRect().right).toBe(2);
    const [a, b] = cells.map((c) => c.getBoundingClientRect());
    expect(a!.height).toBe(28);
    expect(Math.round((b!.left - a!.right) * 100) / 100).toBe(2);
    expect(Math.round(tue!.getBoundingClientRect().top - mon!.getBoundingClientRect().bottom)).toBe(2);
    expect(getComputedStyle(cells[0]!).borderTopLeftRadius).toBe("4px");
    expect(getComputedStyle(label).color).toBe(tokenColor("--ui-text-muted"));
  });

  test("the legend: the measure, seven steps in order, and the domain's ends", async () => {
    const { q, all } = await mount(searches());
    expect(q("heatmap-legend-title").textContent).toBe("Searches per hour");
    const steps = all("heatmap-legend-step");
    expect(steps.map((s) => s.dataset.step)).toEqual(SEQ_STEPS);
    expect(steps.map((s) => getComputedStyle(s).backgroundColor)).toEqual(SEQ_STEPS.map((s) => tokenColor(`--ui-data-${s}`)));
    expect(steps[0]!.getBoundingClientRect().height).toBe(12);
    expect(q("heatmap-legend-ends").textContent).toBe("01,200");
    expect(q("heatmap").textContent).toContain("Searches per hour: from 0 to 1,200");
  });

  test("column names thin out at a narrow width, and never overlap", async () => {
    const { all } = await mount(searches(), 360);
    const ticks = all("heatmap-tick").map((t) => t.getBoundingClientRect());
    expect(ticks.length).toBeGreaterThan(1);
    expect(ticks.length).toBeLessThan(12);
    for (let i = 1; i < ticks.length; i++) expect(ticks[i]!.left).toBeGreaterThanOrEqual(ticks[i - 1]!.right + 8);
    const axis = all("heatmap-x-axis")[0]!.getBoundingClientRect();
    expect(ticks.at(-1)!.right).toBeLessThanOrEqual(axis.right + 0.5);
  });
});

describe("the fill is the value: seven equal bins on the magnitude ramp", () => {
  test("sequential: each value takes its bin's step, painted in that step's token", async () => {
    const { all } = await mount(
      <Heatmap label="x" description="y" data={LADDER} y="day" yLabel="Day" columns={COLUMNS} valueLabel="v" domain={[0, 1200]} />,
    );
    const cells = all("heatmap-cell");
    expect(cells.slice(0, 7).map((c) => c.dataset.step)).toEqual(SEQ_STEPS);
    for (const cell of cells.slice(0, 7)) {
      expect(getComputedStyle(cell).backgroundColor).toBe(tokenColor(`--ui-data-${cell.dataset.step}`));
    }
  });

  test("the domain defaults to the data's extent", async () => {
    const { all } = await mount(
      <Heatmap label="x" description="y" data={[{ day: "a", h00: 10, h02: 20 } as Row]} y="day" yLabel="Day" columns={COLUMNS.slice(0, 2)} valueLabel="v" />,
    );
    expect(all("heatmap-cell").map((c) => c.dataset.step)).toEqual(["seq-1", "seq-7"]);
  });

  test("diverging: symmetric about the midpoint, so zero is the middle step and the ends are the arms' ends", async () => {
    const { all, q } = await mount(
      <Heatmap scale="diverging" label="x" description="y" data={CHANGE} y="topic" yLabel="Topic" columns={QUARTERS} valueLabel="Change"
        format={{ style: "percent", signDisplay: "exceptZero" }} />,
    );
    // Reach 0.41 either side: Brand 0.12 → pos-1, 0.41 → pos-3; Support 0 → mid,
    // −0.09 → neg-1; Rivals −0.32 → neg-3, and a missing value.
    expect(all("heatmap-cell").map((c) => c.dataset.step)).toEqual(["div-pos-1", "div-pos-3", "div-mid", "div-neg-1", "div-neg-3", "none"]);
    for (const cell of all("heatmap-cell").slice(0, 5)) {
      expect(getComputedStyle(cell).backgroundColor).toBe(tokenColor(`--ui-data-${cell.dataset.step}`));
    }
    expect(q("heatmap-legend-ends").textContent).toBe("-41%0%+41%");
  });

  test("a missing value has no fill, only a subtle outline", async () => {
    const { all } = await mount(
      <Heatmap scale="diverging" label="x" description="y" data={CHANGE} y="topic" yLabel="Topic" columns={QUARTERS} valueLabel="Change" />,
    );
    const missing = all("heatmap-cell").at(-1)!;
    const s = getComputedStyle(missing);
    expect(s.backgroundColor).toBe("rgba(0, 0, 0, 0)");
    expect(s.borderTopColor).toBe(tokenColor("--ui-border-subtle"));
  });
});

describe("cell labels print in the ink each step pairs with", () => {
  for (const scheme of ["light", "dark"] as const) {
    test(`every sequential step's label clears 4.5:1 on its fill (${scheme})`, async () => {
      const { all } = await mount(
        <Heatmap label="x" description="y" data={LADDER} y="day" yLabel="Day" columns={COLUMNS} valueLabel="v" domain={[0, 1200]} hasCellLabels />,
        774,
        scheme,
      );
      const cells = all("heatmap-cell").slice(0, 7);
      expect(cells.map((c) => c.querySelector('[data-slot="heatmap-cell-label"]')?.textContent)).toEqual(["0", "200", "380", "560", "740", "920", "1,200"]);
      for (const cell of cells) {
        const ink = getComputedStyle(cell.querySelector('[data-slot="heatmap-cell-label"]')!).color;
        expect(ink).toBe(tokenColor(`--ui-text-on-data-${cell.dataset.step}`, scheme));
        expect(contrast(ink, getComputedStyle(cell).backgroundColor)).toBeGreaterThanOrEqual(4.5);
      }
    });

    test(`every diverging step's label clears 4.5:1 on its fill (${scheme})`, async () => {
      const values = [-3, -2, -1, 0, 1, 2, 3];
      const keys = values.map((_, i) => ({ key: `c${i}` as const, label: `C${i}` }));
      const row = Object.fromEntries([["name", "r"], ...values.map((v, i) => [`c${i}`, v])]) as Record<string, string | number>;
      const { all } = await mount(
        <Heatmap scale="diverging" label="x" description="y" data={[row]} y="name" yLabel="Row" columns={keys} valueLabel="v" domain={[-3.5, 3.5]} hasCellLabels />,
        774,
        scheme,
      );
      const cells = all("heatmap-cell");
      expect(cells.map((c) => c.dataset.step)).toEqual(["div-neg-3", "div-neg-2", "div-neg-1", "div-mid", "div-pos-1", "div-pos-2", "div-pos-3"]);
      for (const cell of cells) {
        const ink = getComputedStyle(cell.querySelector('[data-slot="heatmap-cell-label"]')!).color;
        expect(ink).toBe(tokenColor(`--ui-text-on-data-${cell.dataset.step}`, scheme));
        expect(contrast(ink, getComputedStyle(cell).backgroundColor)).toBeGreaterThanOrEqual(4.5);
      }
    });
  }

  test("labels are label-sm at 600, and absent unless asked for", async () => {
    const { all } = await mount(searches({ hasCellLabels: true }));
    const label = all("heatmap-cell-label")[0]!;
    expect(getComputedStyle(label).fontWeight).toBe("600");
    expect(getComputedStyle(label).fontSize).toBe("12px");
    act(() => root!.render(searches()));
    expect(container!.querySelector('[data-slot="heatmap-cell-label"]')).toBeNull();
  });

  test("when the widest value does not fit a cell, no cell prints one", async () => {
    const { container: c } = await mount(searches({ hasCellLabels: true }), 360);
    expect(c.querySelector('[data-slot="heatmap-cell-label"]')).toBeNull();
  });

  test("a brand's sequential ramp keeps its labels legible too", async () => {
    const brand = toStyleObject(
      resolveThemePair({
        colors: { bg: "#fffdf5", surface: "#ffffff", muted: "#f4ecd8", textPrimary: "#1a1400", textMuted: "#6b5d3f", border: "rgba(26, 20, 0, 0.12)", accent: "#ffe066" },
      }),
    ) as React.CSSProperties;
    const { all } = await mount(
      <div style={brand}>
        <Heatmap label="x" description="y" data={LADDER} y="day" yLabel="Day" columns={COLUMNS} valueLabel="v" domain={[0, 1200]} hasCellLabels />
      </div>,
    );
    for (const cell of all("heatmap-cell").slice(0, 7)) {
      const ink = getComputedStyle(cell.querySelector('[data-slot="heatmap-cell-label"]')!).color;
      expect(contrast(ink, getComputedStyle(cell).backgroundColor)).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe("Heatmap is one tab stop with arrow keys and announcements", () => {
  test("Tab reaches the toggle, then the grid on its first cell, announced", async () => {
    const { q } = await mount(searches());
    await userEvent.keyboard("{Tab}{Tab}");
    expect(document.activeElement).toBe(q("heatmap-plot"));
    await expect.poll(() => q("heatmap-announcer").textContent).toBe("Mon, 00:00, Searches per hour 40");
    expect(q("heatmap-cell").dataset.active).toBe("");
  });

  test("arrows walk the grid, Home and End the row, Ctrl+Home and Ctrl+End the grid, Escape clears", async () => {
    const { q } = await mount(searches());
    await userEvent.keyboard("{Tab}{Tab}");
    const said = async (keys: string, text: string) => {
      await userEvent.keyboard(keys);
      await expect.poll(() => q("heatmap-announcer").textContent).toBe(text);
    };
    await said("{ArrowRight}", "Mon, 02:00, Searches per hour 20");
    await said("{ArrowDown}", "Tue, 02:00, Searches per hour 30");
    await said("{ArrowUp}{ArrowUp}", "Mon, 02:00, Searches per hour 20");
    await said("{End}", "Mon, 22:00, Searches per hour 100");
    await said("{ArrowRight}", "Mon, 22:00, Searches per hour 100");
    await said("{Home}", "Mon, 00:00, Searches per hour 40");
    await said("{Control>}{End}{/Control}", "Wed, 22:00, Searches per hour 1,200");
    await said("{Control>}{Home}{/Control}", "Mon, 00:00, Searches per hour 40");
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => q("heatmap-tooltip")).toBeUndefined();
    expect(q("heatmap-focus-ring")).toBeUndefined();
    expect(document.activeElement).toBe(q("heatmap-plot"));
  });

  test("the plot is ringed itself while no cell is, and the next arrow rings a cell again", async () => {
    const { q } = await mount(searches());
    const outline = () => {
      const s = getComputedStyle(q("heatmap-plot"));
      return s.outlineStyle === "none" ? "none" : `${s.outlineWidth} ${s.outlineStyle} ${s.outlineColor}`;
    };
    await userEvent.keyboard("{Tab}{Tab}");
    expect(q("heatmap-focus-ring")).toBeDefined();
    expect(outline()).toBe("none");
    await userEvent.keyboard("{Escape}");
    expect(q("heatmap-focus-ring")).toBeUndefined();
    expect(outline()).toBe(`2px solid ${tokenColor("--ui-border-focus")}`);
    await userEvent.keyboard("{ArrowDown}");
    expect(q("heatmap-focus-ring").parentElement!.dataset).toMatchObject({ row: "1", column: "0" });
    expect(q("heatmap-tooltip-title").textContent).toBe("Tue, 00:00");
    expect(outline()).toBe("none");
  });

  test("arrows after a click ring the cell they reach, starting from the clicked one", async () => {
    const { q, all } = await mount(searches({ onSelect: () => {} }));
    await userEvent.click(all("heatmap-cell")[13]!);
    expect(document.activeElement).toBe(q("heatmap-plot"));
    expect(q("heatmap-focus-ring")).toBeUndefined();
    await userEvent.keyboard("{ArrowRight}");
    expect(q("heatmap-focus-ring").parentElement!.dataset).toMatchObject({ row: "1", column: "2" });
    await expect.poll(() => q("heatmap-announcer").textContent).toBe("Tue, 04:00, Searches per hour 80");
    // Escape hands the ring to the plot here too: the keyboard is in use now.
    await userEvent.keyboard("{Escape}");
    expect(getComputedStyle(q("heatmap-plot")).outlineStyle).toBe("solid");
  });

  test("the focus ring is inset: focus ink at the cell's edge, then the surface, inside the cell", async () => {
    const { q } = await mount(searches());
    await userEvent.keyboard("{Tab}{Tab}{ArrowRight}");
    const ring = q("heatmap-focus-ring");
    const cell = ring.parentElement!;
    expect(cell.dataset.column).toBe("1");
    expect(ring.getBoundingClientRect()).toEqual(cell.getBoundingClientRect());
    const shadow = getComputedStyle(ring).boxShadow;
    expect(shadow).toContain(`${tokenColor("--ui-border-focus")} 0px 0px 0px 2px inset`);
    expect(shadow).toContain(`${tokenColor("--ui-bg-surface")} 0px 0px 0px 4px inset`);
  });

  test("the tooltip follows the keyboard: row and column, the step's key, the value", async () => {
    const { q } = await mount(searches());
    await userEvent.keyboard("{Tab}{Tab}{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}");
    const tip = q("heatmap-tooltip");
    expect(tip.getAttribute("aria-hidden")).toBe("true");
    expect(q("heatmap-tooltip-title").textContent).toBe("Mon, 08:00");
    expect(q("heatmap-tooltip-value").textContent).toBe("940");
    expect(getComputedStyle(q("heatmap-tooltip-key")).backgroundColor).toBe(tokenColor("--ui-data-seq-6"));
    expect(getComputedStyle(tip).backgroundColor).toBe(tokenColor("--ui-bg-elevated"));
    // Above the cell, not over it.
    const cell = container!.querySelector<HTMLElement>('[data-slot="heatmap-cell"][data-active]')!;
    expect(tip.getBoundingClientRect().bottom).toBeLessThanOrEqual(cell.getBoundingClientRect().top);
  });

  test("hovering a cell shows its tooltip; leaving hides it", async () => {
    const { q, all } = await mount(searches());
    await userEvent.hover(all("heatmap-cell")[13]!);
    await expect.poll(() => q("heatmap-tooltip-title")?.textContent).toBe("Tue, 02:00");
    await userEvent.unhover(q("heatmap-plot"));
    await userEvent.hover(q("heatmap-title"));
    await expect.poll(() => q("heatmap-tooltip")).toBeUndefined();
  });

  test("a missing value is announced as a dash, like Chart's", async () => {
    const { q } = await mount(
      <Heatmap scale="diverging" label="x" description="y" data={CHANGE} y="topic" yLabel="Topic" columns={QUARTERS} valueLabel="Change" />,
    );
    await userEvent.keyboard("{Tab}{Tab}{Control>}{End}{/Control}");
    await expect.poll(() => q("heatmap-announcer").textContent).toBe("Rivals, Q2, Change —");
  });

  test("the table view holds every value", async () => {
    const { q, container: c } = await mount(searches());
    const toggle = c.querySelector<HTMLButtonElement>('button[aria-label="View as table"]')!;
    expect(toggle.getAttribute("aria-pressed")).toBe("false");
    await userEvent.click(toggle);
    expect(toggle.getAttribute("aria-pressed")).toBe("true");
    const table = q("heatmap-table").querySelector("table")!;
    expect([...table.querySelectorAll("thead th")].slice(0, 3).map((t) => t.textContent)).toEqual(["Day", "00:00", "02:00"]);
    expect([...table.querySelectorAll("tbody tr")[2]!.children].map((td) => td.textContent).at(-1)).toBe("1,200");
    expect(table.querySelectorAll("tbody tr")).toHaveLength(3);
    expect(table.querySelector("caption")!.textContent).toBe("Searches by hour");
    expect(c.querySelector('[data-slot="heatmap-plot"]')).toBeNull();
  });
});

describe("onSelect: Enter, Space or a click picks a cell", () => {
  test("Enter and Space select the focused cell and move nothing", async () => {
    const picked: HeatmapSelection<Row>[] = [];
    const { q } = await mount(searches({ onSelect: (s) => picked.push(s) }));
    await userEvent.keyboard("{Tab}{Tab}{ArrowDown}{ArrowRight}");
    await expect.poll(() => q("heatmap-announcer").textContent).toBe("Tue, 02:00, Searches per hour 30");
    await userEvent.keyboard("{Enter}");
    await userEvent.keyboard(" ");
    expect(picked).toEqual([
      { rowIndex: 1, row: SEARCHES[1], column: "h02", value: 30 },
      { rowIndex: 1, row: SEARCHES[1], column: "h02", value: 30 },
    ]);
    expect(document.activeElement).toBe(q("heatmap-plot"));
  });

  test("a click selects the cell under the pointer, with the pointer cursor", async () => {
    const picked: HeatmapSelection<Row>[] = [];
    const { q, all } = await mount(searches({ onSelect: (s) => picked.push(s) }));
    expect(getComputedStyle(q("heatmap-plot")).cursor).toBe("pointer");
    await userEvent.click(all("heatmap-cell")[28]!);
    expect(picked).toEqual([{ rowIndex: 2, row: SEARCHES[2], column: "h08", value: 980 }]);
  });

  test("Enter after a click selects the clicked cell again, and rings it", async () => {
    const picked: HeatmapSelection<Row>[] = [];
    const { q, all } = await mount(searches({ onSelect: (s) => picked.push(s) }));
    await userEvent.click(all("heatmap-cell")[28]!);
    await userEvent.keyboard("{Enter}");
    const clicked = { rowIndex: 2, row: SEARCHES[2], column: "h08", value: 980 };
    expect(picked).toEqual([clicked, clicked]);
    expect(q("heatmap-focus-ring").parentElement!.dataset).toMatchObject({ row: "2", column: "4" });
  });

  test("Enter with no cell focused selects nothing", async () => {
    const picked: HeatmapSelection<Row>[] = [];
    await mount(searches({ onSelect: (s) => picked.push(s) }));
    await userEvent.keyboard("{Tab}{Tab}{ArrowRight}{Escape}{Enter}");
    await userEvent.keyboard(" ");
    expect(picked).toEqual([]);
  });

  test("without onSelect, Enter does nothing and the plot keeps the default cursor", async () => {
    const { q } = await mount(searches());
    await userEvent.keyboard("{Tab}{Tab}{ArrowRight}{Enter}");
    await expect.poll(() => q("heatmap-announcer").textContent).toBe("Mon, 02:00, Searches per hour 20");
    expect(getComputedStyle(q("heatmap-plot")).cursor).toBe("auto");
  });
});

describe("the data can change under a reader", () => {
  const FEW = COLUMNS.slice(0, 3);

  test("a focused cell whose column is gone is dropped: the plot takes the ring, Enter selects nothing", async () => {
    const picked: HeatmapSelection<Row>[] = [];
    const onSelect = (s: HeatmapSelection<Row>) => picked.push(s);
    const { q } = await mount(searches({ onSelect }));
    await userEvent.keyboard("{Tab}{Tab}{End}");
    expect(q("heatmap-focus-ring").parentElement!.dataset.column).toBe("11");
    await render(searches({ onSelect, columns: FEW }));
    expect(q("heatmap-focus-ring")).toBeUndefined();
    expect(q("heatmap-tooltip")).toBeUndefined();
    expect(getComputedStyle(q("heatmap-plot")).outlineStyle).toBe("solid");
    await userEvent.keyboard("{Enter}");
    expect(picked).toEqual([]);
    await userEvent.keyboard("{ArrowRight}");
    expect(q("heatmap-tooltip-title").textContent).toBe("Mon, 02:00");
  });

  test("a hovered cell whose column is gone takes its tooltip with it", async () => {
    const { q, all } = await mount(searches());
    await userEvent.hover(all("heatmap-cell")[11]!);
    await expect.poll(() => q("heatmap-tooltip-title")?.textContent).toBe("Mon, 22:00");
    await render(searches({ columns: FEW }));
    expect(all("heatmap-cell")).toHaveLength(9);
    // The pointer may be over another cell now; it is never over the old one.
    expect(q("heatmap-tooltip-title")?.textContent).not.toBe("Mon, 22:00");
  });

  test("columns removed while focus is elsewhere: Tab back lands on the first cell", async () => {
    const filtered = (columns: typeof COLUMNS) => (
      <>
        <button type="button" id="range">Range</button>
        {searches({ columns })}
      </>
    );
    const { q } = await mount(filtered(COLUMNS));
    await userEvent.keyboard("{Tab}{Tab}{Tab}{End}");
    await userEvent.keyboard("{Shift>}{Tab}{Tab}{/Shift}");
    expect(document.activeElement!.id).toBe("range");
    await render(filtered(FEW));
    await userEvent.keyboard("{Tab}{Tab}");
    await expect.poll(() => q("heatmap-announcer").textContent).toBe("Mon, 00:00, Searches per hour 40");
    expect(q("heatmap-focus-ring").parentElement!.dataset).toMatchObject({ row: "0", column: "0" });
  });

  test("a focused cell whose row is gone is dropped the same way", async () => {
    const picked: HeatmapSelection<Row>[] = [];
    const onSelect = (s: HeatmapSelection<Row>) => picked.push(s);
    const { q } = await mount(searches({ onSelect }));
    await userEvent.keyboard("{Tab}{Tab}{Control>}{End}{/Control}");
    await render(searches({ onSelect, data: SEARCHES.slice(0, 1) }));
    expect(q("heatmap-tooltip")).toBeUndefined();
    await userEvent.keyboard("{Enter}");
    expect(picked).toEqual([]);
  });

  test("a grid emptied while focused comes back without a ring nobody is on", async () => {
    const { q } = await mount(searches());
    await userEvent.keyboard("{Tab}{Tab}{ArrowRight}");
    await render(searches({ data: [], emptyText: "No searches yet" }));
    expect(document.activeElement).toBe(document.body);
    await render(searches());
    expect(q("heatmap-focus-ring")).toBeUndefined();
    expect(q("heatmap-tooltip")).toBeUndefined();
  });

  test("labels measured too wide are tried again when the values change", async () => {
    const wide = { style: "currency", currency: "MWK", currencyDisplay: "code", maximumFractionDigits: 0 } as const;
    const pair = (value: number, format?: Intl.NumberFormatOptions) => (
      <Heatmap label="x" description="y" data={[{ day: "a", h00: value, h02: value } as Row]} y="day" yLabel="Day"
        columns={COLUMNS.slice(0, 2)} valueLabel="v" hasCellLabels locale="en-US" {...(format ? { format } : {})} />
    );
    // 58px cells: seven characters pass the guess, and "MWK 888" measures wider.
    const { q, all } = await mount(pair(888, wide), 210);
    expect(all("heatmap-cell-label")).toHaveLength(0);
    await render(pair(1));
    expect(all("heatmap-cell-label").map((l) => l.textContent)).toEqual(["1", "1"]);
    // Values that change behind the table are measured when the grid is back.
    await userEvent.click(q("heatmap-table-toggle"));
    await render(pair(888, wide));
    await userEvent.click(q("heatmap-table-toggle"));
    expect(all("heatmap-cell")).toHaveLength(2);
    expect(all("heatmap-cell-label")).toHaveLength(0);
  });

  test("a grid that starts empty measures its width when the data arrives", async () => {
    const { q, all } = await mount(searches({ data: [] }), 360);
    await render(searches());
    // Laid out at the 640px default, the names would run past the 360px frame.
    const last = all("heatmap-tick").at(-1)!.getBoundingClientRect();
    expect(last.right).toBeLessThanOrEqual(q("heatmap-x-axis").getBoundingClientRect().right + 0.5);
  });

  test("emptied in the table view: the message shows, and the table returns with the data", async () => {
    const { q, container: c } = await mount(searches());
    await userEvent.click(q("heatmap-table-toggle"));
    await render(searches({ data: [], emptyText: "No searches yet" }));
    expect(q("heatmap-empty").textContent).toBe("No searches yet");
    expect(c.querySelector('[data-slot="heatmap-table"]')).toBeNull();
    await render(searches());
    expect(c.querySelector('[data-slot="heatmap-table"]')).not.toBeNull();
  });
});

describe("states, forwarding and the server", () => {
  test("empty: the message, no grid or legend, and a disabled toggle", async () => {
    const { q, container: c } = await mount(searches({ data: [], emptyText: "No searches yet" }));
    expect(q("heatmap-empty").textContent).toBe("No searches yet");
    expect(c.querySelector('[data-slot="heatmap-plot"]')).toBeNull();
    expect(c.querySelector('[data-slot="heatmap-legend"]')).toBeNull();
    expect(c.querySelector('button[aria-label="View as table"]')!.hasAttribute("disabled") || c.querySelector('button[aria-label="View as table"]')!.getAttribute("aria-disabled") === "true").toBe(true);
  });

  test("className, ref and the rest land on the figure", async () => {
    const ref = createRef<HTMLElement>();
    const { q } = await mount(searches({ className: "max-w-xl", ref, id: "searches", "aria-busy": true } as never));
    const figure = q("heatmap");
    expect(ref.current).toBe(figure);
    expect(figure.classList.contains("max-w-xl")).toBe(true);
    expect(figure.id).toBe("searches");
    expect(figure.getAttribute("aria-busy")).toBe("true");
  });

  test("no columns is refused", () => {
    expect(() => renderToString(searches({ columns: [] }))).toThrow(/at least one column/);
  });

  test("the server renders every cell at the default width, the same each time", () => {
    const html = renderToString(searches({ hasCellLabels: true }));
    expect(html).toBe(renderToString(searches({ hasCellLabels: true })));
    expect(html.match(/data-slot="heatmap-cell"/g)).toHaveLength(36);
    expect(html).toContain(">1,200<");
  });
});
