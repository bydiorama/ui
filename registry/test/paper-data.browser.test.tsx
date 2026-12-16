/**
 * Do the Paper components for status and data look like the components? (ADR
 * 0034) The same check as `paper.browser.test.tsx`.
 */
import { beforeAll, describe, test } from "vitest";
import { page, userEvent } from "vitest/browser";

import { StatDelta, StatFigure, StatTiles, type StatDeltaProps } from "@/blocks/stat-tiles/stat-tiles.tsx";
import { Sparkline } from "@/ui/sparkline/sparkline.tsx";
import { Badge } from "@/ui/badge/badge.tsx";
import { EmptyState } from "@/ui/empty-state/empty-state.tsx";
import { StatusMatrix } from "@/ui/status-matrix/status-matrix.tsx";
import { Table, type TableColumn } from "@/ui/table/table.tsx";

import PaperStatDelta from "../blocks/stat-tiles/stat-delta.paper.tsx";
import PaperStatFigure from "../blocks/stat-tiles/stat-figure.paper.tsx";
import PaperStatTile from "../blocks/stat-tiles/stat-tile.paper.tsx";
import PaperStatTiles from "../blocks/stat-tiles/stat-tiles.paper.tsx";
import PaperBadge from "../ui/badge/badge.paper.tsx";
import PaperEmptyState from "../ui/empty-state/empty-state.paper.tsx";
import PaperSparkline from "../ui/sparkline/sparkline.paper.tsx";
import PaperStatusMatrix from "../ui/status-matrix/status-matrix.paper.tsx";
import PaperTableCell from "../ui/table/table-cell.paper.tsx";
import PaperTableHeaderCell from "../ui/table/table-header-cell.paper.tsx";
import PaperTableHeaderRow from "../ui/table/table-header-row.paper.tsx";
import PaperTableRow from "../ui/table/table-row.paper.tsx";
import PaperTable from "../ui/table/table.paper.tsx";
import { compareCases, compareDrawing, mount, Report, SCHEMES, wide, type Case } from "./paper-harness.tsx";

beforeAll(() => page.viewport(1600, 900));

describe.each(SCHEMES)("Status matrix in %s", (scheme) => {
  test("every status, both sizes", async () => {
    const STATUSES = ["waiting", "typing", "thinking", "working", "streaming", "done", "failed", "stopped"] as const;
    await compareCases(
      scheme,
      STATUSES.flatMap((status) =>
        (["md", "sm"] as const).map((size) => ({
          name: `${status} ${size}`,
          real: <StatusMatrix status={status} size={size} isHeld />,
          paper: <PaperStatusMatrix scheme={scheme} status={status} size={size} />,
        })),
      ),
      STATUSES.length * 2 * 5,
    );
  });

  test("progress", async () => {
    // Halves round to the even dot in code: 2 of 100 is half a dot, and so is 6.
    const VALUES = [[0, 100], [2, 100], [6, 100], [10, 100], [48, 100], [100, 100], [130, 100], [3, 8], [1, 0]] as const;
    await compareCases(
      scheme,
      VALUES.map(([value, max]) => ({
        name: `progress ${value} of ${max}`,
        real: <StatusMatrix status="progress" value={value} max={max} isHeld />,
        paper: <PaperStatusMatrix scheme={scheme} status="progress" value={value} max={max} />,
      })),
      VALUES.length * 5,
    );
  });
});

describe.each(SCHEMES)("Sparkline in %s", (scheme) => {
  const SERIES = [
    ["12, 18, 15, 22, 19, 27", [12, 18, 15, 22, 19, 27]],
    ["5, 5, 5", [5, 5, 5]],
    ["7", [7]],
    ["4, -3, 6, -8, 2", [4, -3, 6, -8, 2]],
    ["3, , 5, 7, , 4", [3, NaN, 5, 7, NaN, 4]],
    ["-2, -6, -4", [-2, -6, -4]],
    ["", []],
  ] as const;

  test.each(["line", "area", "column"] as const)("%s", async (variant) => {
    await compareCases(
      scheme,
      SERIES.flatMap(([text, data]) =>
        (["md", "sm", "xs"] as const).map((size, i) => ({
          name: `${variant} ${size} ${text}`,
          real: <Sparkline data={data} label="Sign-ups" description="Sign-ups by month" variant={variant} size={size} series={(i + 1) as 1} />,
          paper: <PaperSparkline scheme={scheme} data={text} variant={variant} size={size} series={(i + 1) as 1} />,
        })),
      ),
      SERIES.length * 3 * 4,
    );
  });

  test("no marker, a set scale, loading, and every series", async () => {
    const data = [12, 18, 15, 22];
    const text = "12, 18, 15, 22";
    const real = { data, label: "Sign-ups", description: "Sign-ups by month" };
    await compareCases(
      scheme,
      [
        { name: "no marker", real: <Sparkline {...real} hasEndMarker={false} />, paper: <PaperSparkline scheme={scheme} data={text} hasEndMarker={false} /> },
        { name: "a gap, no marker", real: <Sparkline {...real} data={[3, NaN, 5]} hasEndMarker={false} />, paper: <PaperSparkline scheme={scheme} data="3, , 5" hasEndMarker={false} /> },
        { name: "scale", real: <Sparkline {...real} domain={[0, 40]} />, paper: <PaperSparkline scheme={scheme} data={text} domain="0, 40" /> },
        { name: "narrow scale", real: <Sparkline {...real} domain={[14, 16]} />, paper: <PaperSparkline scheme={scheme} data={text} domain="14, 16" /> },
        { name: "loading", real: <Sparkline {...real} size="sm" isLoading />, paper: <PaperSparkline scheme={scheme} size="sm" isLoading /> },
        ...([4, 5, 6, 7, 8] as const).map((series) => ({
          name: `series ${series}`,
          real: <Sparkline {...real} variant="area" series={series} />,
          paper: <PaperSparkline scheme={scheme} data={text} variant="area" series={series} />,
        })),
      ],
      60,
    );
  });
});

describe.each(SCHEMES)("Stat tiles in %s", (scheme) => {
  const UP: StatDeltaProps = { change: 0.12, comparison: "vs last month" };
  const DELTAS: [StatDeltaProps, Parameters<typeof PaperStatDelta>[0]][] = [
    [UP, {}],
    [{ ...UP, change: -0.04 }, { change: "4%", direction: "down" }],
    [{ ...UP, polarity: "down-is-good" }, { polarity: "down-is-good" }],
    [{ ...UP, change: -0.04, polarity: "down-is-good" }, { change: "4%", direction: "down", polarity: "down-is-good" }],
    [{ ...UP, change: 0 }, { direction: "flat" }],
  ];
  const STROKE = [12, 18, 15, 22];

  test("the delta, and the figure with it", async () => {
    await compareCases(
      scheme,
      [
        ...DELTAS.map(([real, paper], i) => ({ name: `delta ${i}`, real: <StatDelta {...real} />, paper: <PaperStatDelta scheme={scheme} {...paper} /> })),
        { name: "figure", real: <StatFigure value="1,284" delta={UP} />, paper: <PaperStatFigure scheme={scheme} /> },
        { name: "figure loading", real: <StatFigure value="" delta={UP} isLoading />, paper: <PaperStatFigure scheme={scheme} isLoading /> },
      ],
      100,
    );
  });

  const trend = <Sparkline data={STROKE} label="Sign-ups" description="By month" size="sm" />;
  const paperTrend = <PaperSparkline scheme={scheme} data={STROKE.join()} size="sm" />;
  const tiles = (n: number) =>
    Array.from({ length: n }, (_, i) => (
      <StatTiles.Tile key={i} label={["Sign-ups", "Orders", "Refunds", "Reviews"][i]!} value={["1,284", "312", "9", "48"][i]!} delta={DELTAS[i]![0]} {...(i === 0 ? { trend } : {})} />
    ));
  const paperTiles = (n: number, share: "full" | "half" | "third" | "quarter", perRow: number, isTrendUnder = false) =>
    Array.from({ length: n }, (_, i) => (
      <PaperStatTile
        key={i}
        scheme={scheme}
        share={share === "third" || share === "quarter" || share === "full" ? share : n === 3 && i === 2 ? "full" : "half"}
        hasStartLine={i % perRow !== 0}
        hasTopLine={i >= perRow}
        isTrendUnder={isTrendUnder}
        label={["Sign-ups", "Orders", "Refunds", "Reviews"][i]!}
        value={["1,284", "312", "9", "48"][i]!}
        delta={<PaperStatDelta scheme={scheme} {...DELTAS[i]![1]} />}
        {...(i === 0 ? { trend: paperTrend } : {})}
      />
    ));

  test.each([[1, 600, "full", 1], [2, 640, "half", 2], [3, 900, "third", 3], [3, 640, "half", 2], [4, 1200, "quarter", 4], [4, 700, "half", 2], [4, 343, "half", 2]] as const)("%i tiles in %ipx", async (n, width, share, perRow) => {
    await compareCases(
      scheme,
      [{ name: `${n} in ${width}`, real: wide(<StatTiles>{tiles(n)}</StatTiles>, width), paper: wide(<PaperStatTiles scheme={scheme}>{paperTiles(n, share, perRow, width / perRow < 268)}</PaperStatTiles>, width) }],
      40,
    );
  });

  test("loading, and no reading", async () => {
    await compareCases(
      scheme,
      [
        {
          name: "loading and empty",
          real: wide(
            <StatTiles>
              <StatTiles.Tile label="Sign-ups" value="" isLoading />
              <StatTiles.Tile label="Orders" value={null} />
            </StatTiles>,
            640,
          ),
          paper: wide(
            <PaperStatTiles scheme={scheme}>
              <PaperStatTile scheme={scheme} share="half" isLoading />
              <PaperStatTile scheme={scheme} share="half" hasStartLine label="Orders" value="" />
            </PaperStatTiles>,
            640,
          ),
        },
      ],
      40,
    );
  });
});

describe.each(SCHEMES)("Table in %s", (scheme) => {
  const ROWS = [
    { id: "a", name: "Spring launch", owner: "Mara Lind", posters: "1,284" },
    { id: "b", name: "Autumn fair", owner: "Ivo Karas", posters: "312" },
    { id: "c", name: "Studio move", owner: "Lena Holt", posters: "96" },
  ];
  type Row = (typeof ROWS)[number];
  // What a caller puts in a cell or in the details is a block here: a loose word sits on the cell's own text line, which a slot has none of.
  const COLUMNS: TableColumn<Row>[] = [
    { key: "name", header: "Name", isSortable: true, cell: (row) => row.name },
    { key: "owner", header: "Owner", cell: (row) => row.owner },
    { key: "posters", header: "Posters", isSortable: true, isNumeric: true, width: 120, cell: (row) => row.posters },
    { key: "status", header: "Status", isHeaderHidden: true, width: 96, align: "end", cell: () => <div className="flex justify-end"><Badge>Live</Badge></div> },
  ];
  const LENGTHS = ["medium", "short", "long"] as const;
  type Size = "lg" | "md" | "sm";

  interface Shown {
    size?: Size;
    isSelectable?: boolean;
    selected?: string[];
    disabled?: string;
    isLoading?: boolean;
    sort?: { columnKey: string; direction: "ascending" | "descending" };
    details?: string;
    isEmpty?: boolean;
    state?: "hover" | "focus";
    headState?: "hover" | "focus";
  }

  const makeCase = (name: string, { size = "md", isSelectable = false, selected = [], disabled, isLoading = false, sort, details, isEmpty = false, state, headState }: Shown): Case => {
    const selectable = isSelectable ? ({ isSelectable: true, getRowLabel: (row: Row) => row.name, selectAllLabel: "Select all", selectedIds: selected } as const) : {};
    const head = (key: string) => (sort?.columnKey === key ? sort.direction : "none");
    const cell = { scheme, size } as const;
    const row = { ...cell, isLoading };
    return {
      name,
      real: (
        <div className="font-body" style={{ flexShrink: 0, width: 640 }}>
          <Table
            caption="Campaigns"
            columns={COLUMNS}
            rows={isEmpty ? [] : ROWS}
            getRowId={(one) => one.id}
            size={size}
            isLoading={isLoading}
            isRowDisabled={(one) => one.id === disabled}
            empty={<EmptyState title="No campaigns" description="Clear the filter to see them all." />}
            {...(sort ? { sort } : {})}
            {...(details ? { rowDetails: (one: Row) => (one.id === details ? <div className="text-footnote">Printed in two runs</div> : null) } : {})}
            {...selectable}
          />
        </div>
      ),
      paper: (
        <div style={{ flexShrink: 0, width: 640 }}>
          <PaperTable
            scheme={scheme}
            head={
              <PaperTableHeaderRow
                {...cell}
                isSelectable={isSelectable}
                selection={selected.length === 0 ? "none" : selected.length === ROWS.length ? "all" : "some"}
                cells={[
                  <PaperTableHeaderCell key="1" {...cell} isFirst={!isSelectable} isSortable sort={head("name")} {...(headState ? { state: headState } : {})} />,
                  <PaperTableHeaderCell key="2" {...cell} header="Owner" />,
                  <PaperTableHeaderCell key="3" {...cell} header="Posters" isSortable align="end" width={120} sort={head("posters")} />,
                  <PaperTableHeaderCell key="4" {...cell} header="Status" isHeaderHidden align="end" width={96} />,
                ]}
              />
            }
            {...(isEmpty ? { empty: <PaperEmptyState scheme={scheme} title="No campaigns" description="Clear the filter to see them all." /> } : {})}
            rows={ROWS.map((one, i) => {
              const each = { ...row, isDisabled: one.id === disabled };
              const length = (index: number) => ({ loadingLength: LENGTHS[(i + index) % 3]! });
              return (
                <PaperTableRow
                  key={one.id}
                  {...each}
                  isSelectable={isSelectable}
                  isSelected={selected.includes(one.id)}
                  isFirst={i === 0}
                  isLast={i === ROWS.length - 1}
                  {...(state && i === 0 ? { state } : {})}
                  {...(details === one.id
                    ? {
                        details: (
                          <div style={{ fontFamily: "var(--ui-font-body)", fontSize: "var(--ui-text-footnote)", lineHeight: "var(--ui-text-footnote-leading)", letterSpacing: "var(--ui-text-footnote-tracking)", color: scheme === "dark" ? "var(--ui-dark-text-secondary)" : "var(--ui-text-secondary)" }}>
                            Printed in two runs
                          </div>
                        ),
                      }
                    : {})}
                  cells={[
                    <PaperTableCell key="1" {...each} {...length(0)} isFirst={!isSelectable} isPrimary>{one.name}</PaperTableCell>,
                    <PaperTableCell key="2" {...each} {...length(1)}>{one.owner}</PaperTableCell>,
                    <PaperTableCell key="3" {...each} {...length(2)} isNumeric width={120}>{one.posters}</PaperTableCell>,
                    <PaperTableCell key="4" {...each} {...length(3)} align="end" width={96} content={<PaperBadge scheme={scheme}>Live</PaperBadge>} />,
                  ]}
                />
              );
            })}
          />
        </div>
      ),
    };
  };

  const PAINT = ["backgroundColor", "borderBottomWidth", "borderBottomStyle", "borderBottomColor"] as const;
  /** Code paints a row on its cells, because a table row cannot have corners. Paper paints the row. */
  function compareRows(report: Report, { name, real, paper }: { name: string; real: HTMLElement; paper: HTMLElement }) {
    const rows = [...real.querySelectorAll("tbody tr")];
    const drawn = [...paper.querySelectorAll('[layer-name="Cells"], [layer-name="Details"], [layer-name="Empty"]')];
    report.value(`${name} rows`, String(rows.length), String(drawn.length));
    rows.forEach((row, i) => {
      const match = drawn[i];
      if (!match) return;
      const at = `${name} row ${i}`;
      report.rect(at, row, match, real, paper);
      const [first, last, painted] = [row.firstElementChild!, row.lastElementChild!, match].map((element) => getComputedStyle(element)) as [CSSStyleDeclaration, CSSStyleDeclaration, CSSStyleDeclaration];
      report.value(`${at} first corner`, first.borderTopLeftRadius, painted.borderTopLeftRadius);
      report.value(`${at} last corner`, last.borderTopRightRadius, painted.borderTopRightRadius);
      const ring = getComputedStyle(row);
      for (const prop of ["outlineStyle", "outlineWidth", "outlineOffset", "outlineColor"] as const) {
        if (ring.outlineStyle !== "none" || painted.outlineStyle !== "none") report.value(`${at} ${prop}`, ring[prop], painted[prop]);
      }
      for (const one of row.children) {
        const cell = getComputedStyle(one);
        for (const prop of PAINT) {
          if (prop.startsWith("border") && cell.borderBottomWidth === "0px" && painted.borderBottomWidth === "0px") continue;
          report.value(`${at} ${prop}`, cell[prop], painted[prop]);
        }
      }
    });
  }
  const EXCEPT = 'th, td, tr, [layer-name="Cells"], [layer-name="Details"], [layer-name="Empty"]';

  const compareTables = (report: Report, pairs: Awaited<ReturnType<typeof mount>>) => {
    for (const pair of pairs) {
      const inner = { name: pair.name, real: pair.real.firstElementChild as HTMLElement, paper: pair.paper.firstElementChild as HTMLElement };
      compareDrawing(report, inner, { except: EXCEPT });
      compareRows(report, inner);
    }
  };

  test("sizes, sort, selection, details, loading and empty", async () => {
    const cases = [
      ...(["lg", "md", "sm"] as const).flatMap((size) => [
        makeCase(`${size}`, { size }),
        makeCase(`${size} selectable`, { size, isSelectable: true, selected: ["b"], disabled: "c" }),
        makeCase(`${size} details`, { size, details: "b" }),
        makeCase(`${size} loading`, { size, isLoading: true }),
      ]),
      makeCase("ascending", { sort: { columnKey: "name", direction: "ascending" } }),
      makeCase("descending, at the end", { sort: { columnKey: "posters", direction: "descending" } }),
      makeCase("all selected", { isSelectable: true, selected: ["a", "b", "c"] }),
      makeCase("none selected, details last", { isSelectable: true, details: "c" }),
      makeCase("selected with details", { isSelectable: true, selected: ["b"], details: "b" }),
      makeCase("loading, selectable", { isSelectable: true, isLoading: true }),
      makeCase("empty", { isEmpty: true }),
    ];
    const report = new Report();
    compareTables(report, await mount(scheme, cases));
    report.done(cases.length * 100);
  });

  test.each([
    ["row hover", { isSelectable: true, state: "hover" }, "tbody tr td:nth-child(3)"],
    ["selected row hover", { isSelectable: true, selected: ["a"], state: "hover" }, "tbody tr td:nth-child(3)"],
    ["sort hover", { headState: "hover" }, "th button"],
  ] as const)("%s", async (name, shown, target) => {
    const pairs = await mount(scheme, [makeCase(name, { ...shown, ...("selected" in shown ? { selected: [...shown.selected] } : { selected: [] }) })]);
    await userEvent.hover(pairs[0]!.real.querySelector(target)!);
    const report = new Report();
    compareTables(report, pairs);
    report.done(100);
  });

  test.each([
    ["row focus", { isSelectable: true, state: "focus" }, "tbody [role=checkbox], tbody input"],
    ["sort focus", { headState: "focus" }, "th button"],
  ] as const)("%s", async (name, shown, target) => {
    const pairs = await mount(scheme, [makeCase(name, shown)]);
    await userEvent.keyboard("{Tab}");
    pairs[0]!.real.querySelector<HTMLElement>(target)!.focus();
    const report = new Report();
    compareTables(report, pairs);
    report.done(100);
  });
});
