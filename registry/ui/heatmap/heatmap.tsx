"use client";

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type Ref,
  type RefObject,
} from "react";
import { Tooltip as BaseTooltip } from "@base-ui/react/tooltip";
import { ChartTable } from "griddy-icons";

import { cn } from "@/lib/cn";
import { Button } from "@/ui/button";
import { Table, type TableColumn } from "@/ui/table";

import type { OwnedSlot } from "@/lib/data-slot";

/**
 * `sequential`: one hue, seven steps from least to most — a count, a rate, a
 * duration. `diverging`: two arms around a midpoint that means something
 * (zero change, a target, a national average), three steps each way and a
 * neutral middle.
 */
export type HeatmapScale = "sequential" | "diverging";

/** A column of cells: which field of each row it reads, and what it is called. */
export interface HeatmapColumn<Row> {
  key: keyof Row & string;
  /** The column's name: on the axis (when there is room), in the tooltip, the announcement and the table header. */
  label: string;
}

/** What `onSelect` receives: the cell's row and column, and its value. */
export interface HeatmapSelection<Row> {
  /** The row's position in `data`. */
  rowIndex: number;
  /** The row itself, so the caller does not look it up again. */
  row: Row;
  /** The column's `key`. */
  column: string;
  /** The cell's value, or `null` when it has none. */
  value: number | null;
}

type Step = 1 | 2 | 3 | 4 | 5 | 6 | 7;
const STEPS: readonly Step[] = [1, 2, 3, 4, 5, 6, 7];

/* Literal class maps: Tailwind sees only whole class names, never `bg-${x}`.
   Each step's fill and the ink a value printed on it takes — the pair the
   contract audits (CONTRAST_PAIRS), so a label never has to measure. */
const RAMP = {
  sequential: {
    name: { 1: "seq-1", 2: "seq-2", 3: "seq-3", 4: "seq-4", 5: "seq-5", 6: "seq-6", 7: "seq-7" },
    bg: {
      1: "bg-data-seq-1", 2: "bg-data-seq-2", 3: "bg-data-seq-3", 4: "bg-data-seq-4",
      5: "bg-data-seq-5", 6: "bg-data-seq-6", 7: "bg-data-seq-7",
    },
    ink: {
      1: "text-ink-on-data-seq-1", 2: "text-ink-on-data-seq-2", 3: "text-ink-on-data-seq-3", 4: "text-ink-on-data-seq-4",
      5: "text-ink-on-data-seq-5", 6: "text-ink-on-data-seq-6", 7: "text-ink-on-data-seq-7",
    },
  },
  diverging: {
    name: { 1: "div-neg-3", 2: "div-neg-2", 3: "div-neg-1", 4: "div-mid", 5: "div-pos-1", 6: "div-pos-2", 7: "div-pos-3" },
    bg: {
      1: "bg-data-div-neg-3", 2: "bg-data-div-neg-2", 3: "bg-data-div-neg-1", 4: "bg-data-div-mid",
      5: "bg-data-div-pos-1", 6: "bg-data-div-pos-2", 7: "bg-data-div-pos-3",
    },
    ink: {
      1: "text-ink-on-data-div-neg-3", 2: "text-ink-on-data-div-neg-2", 3: "text-ink-on-data-div-neg-1", 4: "text-ink-on-data-div-mid",
      5: "text-ink-on-data-div-pos-1", 6: "text-ink-on-data-div-pos-2", 7: "text-ink-on-data-div-pos-3",
    },
  },
} as const satisfies Record<HeatmapScale, Record<"name" | "bg" | "ink", Record<Step, string>>>;

/** The server and the first client render lay out at this width, so the
 *  markup agrees until the browser measures the real one. */
const DEFAULT_WIDTH = 640;
/** The row-name lane: the sheet's 40px, then the 2px cell gap. */
const ROW_LANE = 40;
const CELL_GAP = 2;
/** A footnote glyph's narrowest plausible advance and a tick's breathing
 *  room — the first guess at what an axis label needs, before measurement. */
const GLYPH_MIN = 6;
const TICK_GAP = 8;
/** A cell label's guess per character (label-sm, 600) and its side room. */
const LABEL_GLYPH = 7;
const LABEL_ROOM = 8;

/** The focus ring goes INSIDE the cell: 2px focus ink at the edge, then a 2px
 *  surface gap. Cells sit 2px apart, so a ring outside spilled onto the
 *  neighbours and the cells painted after it covered part of it (sheet,
 *  "Focus in a packed grid"). */
const FOCUS_RING: CSSProperties = {
  boxShadow:
    "inset 0 0 0 var(--ui-focus-ring-width) var(--ui-border-focus), inset 0 0 0 calc(var(--ui-focus-ring-width) * 2) var(--ui-bg-surface)",
};

interface Cell {
  row: number;
  column: number;
}

/**
 * The step a value falls in: seven equal bins over the domain, the ends
 * clamped. A diverging domain is symmetric about its midpoint, so the middle
 * bin straddles it and "the same distance either side" is the same step.
 */
function stepOf(v: number, lo: number, hi: number): Step {
  if (!(hi > lo)) return 4;
  const i = Math.floor(((v - lo) / (hi - lo)) * 7);
  return (Math.max(0, Math.min(6, i)) + 1) as Step;
}

interface HeatmapOwnProps<Row> {
  /** Rows of cells, top to bottom. */
  data: readonly Row[];
  /** The field that names each row ("Mon"). */
  y: keyof Row & string;
  /** Required — what the rows are ("Day"): the table's first column header. */
  yLabel: string;
  /** The columns of cells, start to end: which field each reads and its name. */
  columns: readonly HeatmapColumn<Row>[];
  /** Required — what a cell's value measures ("Searches per hour"): the legend's title and every announcement. */
  valueLabel: string;
  /** Required — the visible title, and the heatmap's accessible name. */
  label: string;
  /** Required — the takeaway a person wrote ("Searches peak mid-morning on weekdays"). */
  description: string;
  /** `sequential` (default) or `diverging` around `midpoint`. */
  scale?: HeatmapScale;
  /**
   * The values the ramp spans. Defaults to the data's extent. Values outside
   * it take the end step. Pin it when two heatmaps must be read against each
   * other, or when the data's extent would make a small range look dramatic.
   */
  domain?: readonly [number, number];
  /** Diverging only: the value the neutral middle step sits on. Defaults to 0. */
  midpoint?: number;
  /** `Intl.NumberFormat` options for values and the legend. Never a format string. */
  format?: Intl.NumberFormatOptions;
  /** The locale for `format`. Pass it when the server's may differ from the reader's. */
  locale?: string;
  /**
   * Print each value in its cell, in the ink that clears AA on that step.
   * Off by default: the fill, the tooltip, the announcement and the table
   * carry the value (sheet: "Fill alone carries value"). When the widest
   * value does not fit a cell, no cell prints one.
   */
  hasCellLabels?: boolean;
  /** Shown in place of the grid when `data` has no rows. */
  emptyText?: string;
  /** The table toggle's accessible name. */
  tableLabel?: string;
  /**
   * Called when a reader picks a cell: Enter or Space on the focused cell, or
   * a click. The heatmap keeps no selected state and draws none — the caller
   * acts on it. Without it, Enter and clicks do nothing.
   */
  onSelect?: (selection: HeatmapSelection<Row>) => void;
  ref?: Ref<HTMLElement>;
}

export type HeatmapProps<Row> = HeatmapOwnProps<Row> &
  Omit<HTMLAttributes<HTMLElement>, keyof HeatmapOwnProps<Row> | "title"> & OwnedSlot;

/**
 * A grid of cells whose fill shows a value: rows by columns, on the
 * sequential or diverging magnitude ramp. The Chart family's frame — title
 * and takeaway, a view-as-table toggle, a legend — around one tab stop: arrow
 * keys walk the cells, each move is announced politely as "row, column,
 * measure value", and a tooltip follows the pointer and the keyboard.
 */
export function Heatmap<Row>(props: HeatmapProps<Row>) {
  const {
    data,
    y: yKey,
    yLabel,
    columns,
    valueLabel,
    label,
    description,
    scale = "sequential",
    domain,
    midpoint = 0,
    format: formatOptions,
    locale,
    hasCellLabels = false,
    emptyText,
    tableLabel = "View as table",
    onSelect,
    className,
    ref,
    ...rest
  } = props;

  if (columns.length < 1) {
    throw new Error("<Heatmap> needs at least one column: a cell is a row's value in a column.");
  }

  const titleId = useId();
  const descriptionId = useId();
  const [isTable, setIsTable] = useState(false);
  const [width, setWidth] = useState(DEFAULT_WIDTH);
  const [hover, setHover] = useState<Cell | null>(null);
  const [focus, setFocus] = useState<Cell | null>(null);
  const [isFocused, setIsFocused] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  // The width and values whose printed labels were measured too wide; at any
  // other width, or with other values, they are tried again.
  const [overflowingLabels, setOverflowingLabels] = useState<string | null>(null);
  const [tickNeed, setTickNeed] = useState<{ key: string; px: number } | null>(null);
  const plotRef = useRef<HTMLDivElement>(null);
  // The figure, kept as state so the tooltip can portal into it, and handed
  // on to the caller's ref.
  const [frame, setFrame] = useState<HTMLElement | null>(null);
  const frameRef = useCallback(
    (node: HTMLElement | null) => {
      setFrame(node);
      if (typeof ref === "function") ref(node);
      else if (ref) ref.current = node;
    },
    [ref],
  );

  const rowCount = data.length;
  const columnCount = columns.length;
  const isEmpty = rowCount === 0;
  // An emptied heatmap shows its message, not a table with no rows. The
  // toggle's choice is kept, so the table returns with the data.
  const showsTable = isTable && !isEmpty;
  const hasPlot = !isTable && !isEmpty;

  useEffect(() => {
    const el = plotRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(([entry]) => {
      const w = Math.round(entry?.contentRect.width ?? 0);
      if (w > 0) setWidth(w);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [hasPlot]);

  // A plot that goes away takes its focus and pointer with it, and React
  // reports neither: without this the next plot would mount already ringed.
  if (!hasPlot && (isFocused || hover)) {
    setIsFocused(false);
    setHover(null);
  }

  const format = useMemo(() => {
    const nf = new Intl.NumberFormat(locale, formatOptions);
    return (v: number) => nf.format(v);
  }, [locale, formatOptions]);

  const rowNames = useMemo(() => data.map((row) => String(row[yKey])), [data, yKey]);
  const values = useMemo(
    () =>
      data.map((row) =>
        columns.map((c) => {
          const v = row[c.key];
          return typeof v === "number" ? v : v == null || v === "" ? Number.NaN : Number(v);
        }),
      ),
    [data, columns],
  );

  const isDiverging = scale === "diverging";
  // The ramp's span. A diverging one is symmetric about the midpoint, so a
  // step means the same distance on either side.
  const { lo, hi } = useMemo(() => {
    const finite = values.flat().filter(Number.isFinite);
    if (isDiverging) {
      const ends = domain ?? (finite.length ? [Math.min(...finite), Math.max(...finite)] : [midpoint, midpoint]);
      const reach = Math.max(Math.abs(ends[0] - midpoint), Math.abs(ends[1] - midpoint));
      return { lo: midpoint - reach, hi: midpoint + reach };
    }
    if (domain) return { lo: domain[0], hi: domain[1] };
    return finite.length ? { lo: Math.min(...finite), hi: Math.max(...finite) } : { lo: 0, hi: 0 };
  }, [values, isDiverging, domain, midpoint]);
  const ramp = RAMP[scale];
  const stepAt = (r: number, c: number): Step | null => {
    const v = values[r]?.[c];
    return v === undefined || !Number.isFinite(v) ? null : stepOf(v, lo, hi);
  };
  const valueText = (r: number, c: number): string => {
    const v = values[r]?.[c];
    return v === undefined || !Number.isFinite(v) ? "—" : format(v);
  };

  // Cells are kept as positions, and the data can shrink under them: one that
  // is no longer in the grid is no cell.
  const inGrid = (cell: Cell | null) => (cell && cell.row < rowCount && cell.column < columnCount ? cell : null);
  const focusCell = inGrid(focus);
  // The cell that wears the ring. With none, the plot wears one itself, so
  // keyboard focus is never invisible (SC 2.4.7).
  const ringedCell = isFocused ? focusCell : null;
  const active = ringedCell ?? inGrid(hover);

  // The cells share the width left of the row lane, 2px apart.
  const cellsWidth = Math.max(0, width - ROW_LANE - CELL_GAP);
  const pitch = (cellsWidth + CELL_GAP) / columnCount;
  const cellWidth = pitch - CELL_GAP;

  // A cell label is printed only when the widest one fits every cell: a guess
  // from the character count first (so the server and the first client render
  // agree), then measurement.
  const labelTexts = useMemo(() => values.flat().map((v) => (Number.isFinite(v) ? format(v) : "—")), [values, format]);
  const widestValue = labelTexts.reduce((n, t) => Math.max(n, t.length), 0);
  const labelKey = `${width}\u0000${labelTexts.join("\u0000")}`;
  const hasLabels =
    hasPlot && hasCellLabels && widestValue * LABEL_GLYPH + LABEL_ROOM <= cellWidth && overflowingLabels !== labelKey;
  // Before paint: changing values are measured again each time, and labels
  // that do not fit must not flash.
  useLayoutEffect(() => {
    if (!hasLabels) return;
    const labels = plotRef.current?.querySelectorAll<HTMLElement>('[data-slot="heatmap-cell-label"]') ?? [];
    const room = cellWidth - LABEL_ROOM;
    if ([...labels].some((l) => l.getBoundingClientRect().width > room)) setOverflowingLabels(labelKey);
  }, [hasLabels, cellWidth, labelKey]);

  // Column names thin out rather than run together: every stride-th column,
  // its name set at the column's start, as the sheet's axis is. A name with
  // no room before the end is dropped; it is still in the tooltip, the
  // announcement and the table.
  const columnKey = columns.map((c) => c.label).join("\u0000");
  const longestColumn = columns.reduce((n, c) => Math.max(n, c.label.length), 0);
  const tickGuess = longestColumn * GLYPH_MIN + TICK_GAP;
  const tickSpacing = tickNeed?.key === columnKey ? Math.max(tickGuess, tickNeed.px) : tickGuess;
  const stride = Math.max(1, Math.ceil(tickSpacing / Math.max(1, pitch)));
  const ticks = columns.flatMap((c, i) =>
    i % stride === 0 && (columnCount - i) * pitch >= tickSpacing - CELL_GAP ? [{ i, label: c.label, x: i * pitch }] : [],
  );
  useEffect(() => {
    const spans = plotRef.current?.parentElement?.querySelectorAll<HTMLElement>('[data-slot="heatmap-x-axis"] [data-slot="heatmap-tick"]') ?? [];
    const widest = [...spans].reduce((w, t) => Math.max(w, t.getBoundingClientRect().width), 0);
    if (widest === 0) return;
    const px = Math.ceil(widest) + TICK_GAP;
    if (px > tickSpacing) setTickNeed({ key: columnKey, px });
  }, [columnKey, tickSpacing, width, hasPlot]);

  const announce = (cell: Cell) => {
    setAnnouncement(`${rowNames[cell.row]}, ${columns[cell.column]!.label}, ${valueLabel} ${valueText(cell.row, cell.column)}`);
  };
  const move = (next: Cell) => {
    setFocus(next);
    setIsFocused(true);
    announce(next);
  };
  const select = (cell: Cell) => {
    if (!onSelect) return;
    const v = values[cell.row]![cell.column]!;
    onSelect({ rowIndex: cell.row, row: data[cell.row]!, column: columns[cell.column]!.key, value: Number.isFinite(v) ? v : null });
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const cur = focusCell ?? { row: 0, column: 0 };
    const lastRow = rowCount - 1;
    const lastColumn = columnCount - 1;
    if (onSelect && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      // Only the cell a reader is on, and ringed: after Escape there is none.
      if (focusCell) {
        setIsFocused(true);
        select(focusCell);
      }
      return;
    }
    const isCtrl = event.ctrlKey || event.metaKey;
    const keys: Record<string, () => Cell | null> = {
      ArrowRight: () => ({ ...cur, column: Math.min(lastColumn, cur.column + 1) }),
      ArrowLeft: () => ({ ...cur, column: Math.max(0, cur.column - 1) }),
      ArrowDown: () => ({ ...cur, row: Math.min(lastRow, cur.row + 1) }),
      ArrowUp: () => ({ ...cur, row: Math.max(0, cur.row - 1) }),
      // A grid's convention: Home and End stay in the row; with Ctrl they go
      // to the first and last cell of the whole grid.
      Home: () => (isCtrl ? { row: 0, column: 0 } : { ...cur, column: 0 }),
      End: () => (isCtrl ? { row: lastRow, column: lastColumn } : { ...cur, column: lastColumn }),
      Escape: () => null,
    };
    const handler = keys[event.key];
    if (!handler) return;
    event.preventDefault();
    const next = handler();
    if (next) move(next);
    else {
      setFocus(null);
      setIsFocused(false);
    }
  };

  /** The cell under a pointer, read from the event itself. */
  const cellAt = (event: { target: EventTarget }): Cell | null => {
    const el = (event.target as Element).closest?.('[data-slot="heatmap-cell"]');
    if (!(el instanceof HTMLElement)) return null;
    return { row: Number(el.dataset.row), column: Number(el.dataset.column) };
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const cell = cellAt(event);
    setHover((h) => (cell && h && h.row === cell.row && h.column === cell.column ? h : cell));
  };
  const onClick = (event: MouseEvent<HTMLDivElement>) => {
    const cell = cellAt(event);
    if (!cell) return;
    // The keyboard carries on from the cell the pointer picked.
    setFocus(cell);
    select(cell);
  };

  const legendText = isDiverging
    ? `${valueLabel}: from ${format(lo)} through ${format(midpoint)} to ${format(hi)}`
    : `${valueLabel}: from ${format(lo)} to ${format(hi)}`;

  return (
    <figure
      ref={frameRef}
      data-slot="heatmap"
      data-scale={scale}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      className={cn("flex flex-col gap-lg rounded-md border border-edge-subtle bg-surface p-xl", className)}
      {...rest}
    >
      <div data-slot="heatmap-head" className="flex items-start gap-lg">
        <div className="flex min-w-0 flex-1 flex-col">
          <span id={titleId} data-slot="heatmap-title" className="font-body text-label-md text-ink-primary">
            {label}
          </span>
          <p id={descriptionId} data-slot="heatmap-description" className="font-body text-body-sm text-ink-muted">
            {description}
          </p>
        </div>
        <Button
          data-slot="heatmap-table-toggle"
          variant="secondary"
          size="md"
          isIconOnly
          aria-label={tableLabel}
          aria-pressed={showsTable}
          isDisabled={isEmpty}
          icon={<ChartTable aria-hidden />}
          onClick={() => setIsTable((t) => !t)}
        />
      </div>

      {showsTable ? (
        <HeatmapDataTable
          caption={label}
          yLabel={yLabel}
          rowNames={rowNames}
          columns={columns}
          values={values}
          format={format}
        />
      ) : (
        <>
          {!isEmpty && (
            <div data-slot="heatmap-legend" className="flex w-56 max-w-full flex-col gap-sm">
              <span className="sr-only">{legendText}</span>
              <span data-slot="heatmap-legend-title" aria-hidden="true" className="font-body text-label-sm text-ink-primary">
                {valueLabel}
              </span>
              <span data-slot="heatmap-legend-ramp" aria-hidden="true" className="flex h-3 gap-0.5 forced-color-adjust-none">
                {STEPS.map((s) => (
                  <span
                    key={s}
                    data-slot="heatmap-legend-step"
                    data-step={ramp.name[s]}
                    className={cn("flex-1", ramp.bg[s], s === 1 && "rounded-s-sm", s === 7 && "rounded-e-sm")}
                  />
                ))}
              </span>
              <span
                data-slot="heatmap-legend-ends"
                aria-hidden="true"
                className="grid grid-cols-3 font-body text-footnote tabular-nums text-ink-muted"
              >
                <span className="text-start">{format(lo)}</span>
                <span className="text-center">{isDiverging ? format(midpoint) : null}</span>
                <span className="text-end">{format(hi)}</span>
              </span>
            </div>
          )}

          <div data-slot="heatmap-plot-column" className="flex flex-col gap-sm">
            {isEmpty ? (
              <p data-slot="heatmap-empty" className="grid min-h-32 place-items-center font-body text-body-sm text-ink-muted">
                {emptyText}
              </p>
            ) : (
              <div
                ref={plotRef}
                data-slot="heatmap-plot"
                tabIndex={0}
                role="group"
                aria-labelledby={titleId}
                aria-describedby={descriptionId}
                onKeyDown={onKeyDown}
                onFocus={(e) => {
                  if (!e.currentTarget.matches(":focus-visible")) return;
                  move(focusCell ?? { row: 0, column: 0 });
                }}
                onBlur={() => setIsFocused(false)}
                onPointerMove={onPointerMove}
                onPointerLeave={() => setHover(null)}
                onClick={onSelect ? onClick : undefined}
                className={cn(
                  "relative flex flex-col gap-0.5 rounded-sm",
                  ringedCell
                    ? "focus-visible:outline-none"
                    : "focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-edge-focus",
                  onSelect && "cursor-pointer",
                )}
              >
                {data.map((_, r) => (
                  <div key={r} data-slot="heatmap-row" aria-hidden="true" className="flex items-center gap-0.5">
                    <span
                      data-slot="heatmap-row-label"
                      style={{ width: ROW_LANE }}
                      className="shrink-0 truncate font-body text-footnote text-ink-muted"
                      title={rowNames[r]}
                    >
                      {rowNames[r]}
                    </span>
                    {columns.map((c, ci) => {
                      const step = stepAt(r, ci);
                      const isActive = active?.row === r && active.column === ci;
                      return (
                        <span
                          key={c.key}
                          data-slot="heatmap-cell"
                          data-row={r}
                          data-column={ci}
                          data-step={step === null ? "none" : ramp.name[step]}
                          data-active={isActive ? "" : undefined}
                          className={cn(
                            "relative flex h-7 min-w-0 flex-1 items-center justify-center rounded-sm forced-color-adjust-none",
                            step === null ? "border border-edge-subtle text-ink-muted" : [ramp.bg[step], ramp.ink[step]],
                          )}
                        >
                          {hasLabels && (
                            <span data-slot="heatmap-cell-label" className="font-body text-label-sm whitespace-nowrap tabular-nums">
                              {valueText(r, ci)}
                            </span>
                          )}
                          {isActive && ringedCell && (
                            <span data-slot="heatmap-focus-ring" className="pointer-events-none absolute inset-0 rounded-sm" style={FOCUS_RING} />
                          )}
                        </span>
                      );
                    })}
                  </div>
                ))}
                {active && (
                  <HeatmapTooltip
                    plot={plotRef}
                    frame={frame}
                    cell={active}
                    title={`${rowNames[active.row]}, ${columns[active.column]!.label}`}
                    value={valueText(active.row, active.column)}
                    stepClass={(() => {
                      const s = stepAt(active.row, active.column);
                      return s === null ? "border border-edge-subtle" : ramp.bg[s];
                    })()}
                  />
                )}
              </div>
            )}

            {!isEmpty && (
              <div
                data-slot="heatmap-x-axis"
                aria-hidden="true"
                style={{ marginInlineStart: ROW_LANE + CELL_GAP }}
                className="relative h-4"
              >
                {ticks.map((t) => (
                  <span
                    key={t.i}
                    data-slot="heatmap-tick"
                    style={{ insetInlineStart: Math.round(t.x) }}
                    className="absolute top-0 font-body text-footnote whitespace-nowrap tabular-nums text-ink-muted"
                  >
                    {t.label}
                  </span>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      <div data-slot="heatmap-announcer" aria-live="polite" className="sr-only">
        {announcement}
      </div>
    </figure>
  );
}

/**
 * The cell's row and column and its value, above the cell. aria-hidden: the
 * live region has already said the focused value.
 */
function HeatmapTooltip({
  plot,
  frame,
  cell,
  title,
  value,
  stepClass,
}: {
  plot: RefObject<HTMLDivElement | null>;
  frame: HTMLElement | null;
  cell: Cell;
  title: string;
  value: string;
  stepClass: string;
}) {
  // Measured from the cell at the moment the positioner asks, so it follows
  // scrolling and a resize.
  const anchor = {
    getBoundingClientRect: () =>
      plot.current
        ?.querySelector(`[data-slot="heatmap-cell"][data-row="${cell.row}"][data-column="${cell.column}"]`)
        ?.getBoundingClientRect() ?? new DOMRect(),
  };
  return (
    <BaseTooltip.Root open>
      {/* Portalled into the heatmap's own figure: theme tokens are inherited,
          so a card on document.body would leave a brand scope. */}
      <BaseTooltip.Portal {...(frame ? { container: frame } : {})}>
        <BaseTooltip.Positioner
          anchor={anchor}
          positionMethod="fixed"
          side="top"
          align="center"
          sideOffset={8}
          collisionPadding={8}
          className="pointer-events-none z-(--ui-z-tooltip)"
        >
          <BaseTooltip.Popup
            data-slot="heatmap-tooltip"
            aria-hidden="true"
            className="flex max-h-(--available-height) max-w-(--available-width) w-max flex-col gap-xs overflow-hidden rounded-md border border-edge-subtle bg-elevated px-md py-sm shadow-md"
          >
            <span data-slot="heatmap-tooltip-title" className="font-body text-footnote text-ink-muted">
              {title}
            </span>
            <span data-slot="heatmap-tooltip-row" className="flex items-center gap-sm">
              <span data-slot="heatmap-tooltip-key" className={cn("size-3 shrink-0 rounded-sm forced-color-adjust-none", stepClass)} />
              <span data-slot="heatmap-tooltip-value" className="font-body text-label-md tabular-nums text-ink-primary">
                {value}
              </span>
            </span>
          </BaseTooltip.Popup>
        </BaseTooltip.Positioner>
      </BaseTooltip.Portal>
    </BaseTooltip.Root>
  );
}

interface TableRow {
  id: string;
  name: string;
  values: number[];
}

/** The heatmap's data as a Table: the alternative that holds every value. */
function HeatmapDataTable<Row>({
  caption,
  yLabel,
  rowNames,
  columns,
  values,
  format,
}: {
  caption: string;
  yLabel: string;
  rowNames: string[];
  columns: readonly HeatmapColumn<Row>[];
  values: number[][];
  format: (v: number) => string;
}) {
  const rows: TableRow[] = rowNames.map((name, i) => ({ id: `${i}`, name, values: values[i]! }));
  const tableColumns: TableColumn<TableRow>[] = [
    // A key no field can take, so a value column called "name" cannot collide.
    { key: "__row", header: yLabel, isPrimary: true, cell: (r) => r.name },
    ...columns.map((c, ci) => ({
      key: c.key,
      header: c.label,
      isNumeric: true,
      align: "end" as const,
      cell: (r: TableRow) => (Number.isFinite(r.values[ci]!) ? format(r.values[ci]!) : "—"),
    })),
  ];
  return (
    <div data-slot="heatmap-table">
      <Table caption={caption} columns={tableColumns} rows={rows} getRowId={(r) => r.id} size="sm" />
    </div>
  );
}
