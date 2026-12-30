/** Compile-time contract tests. `tsc --noEmit` is the runner. */
import { Heatmap } from "./heatmap.tsx";

const rows = [{ day: "Mon", h00: 40, h02: 180 }];
const columns = [
  { key: "h00", label: "00:00" },
  { key: "h02", label: "02:00" },
] as const;

export function Valid() {
  return (
    <>
      <Heatmap label="Searches" description="Peak at noon." data={rows} y="day" yLabel="Day" columns={columns} valueLabel="Searches" />
      <Heatmap
        label="Change"
        description="Weekends fell."
        data={rows}
        y="day"
        yLabel="Day"
        columns={columns}
        valueLabel="Change"
        scale="diverging"
        midpoint={0}
        domain={[-200, 200]}
        format={{ signDisplay: "exceptZero" }}
        locale="en-GB"
        hasCellLabels
        emptyText="No searches yet"
        tableLabel="Show the numbers"
        onSelect={(s) => s.row.day}
        className="max-w-xl"
      />
    </>
  );
}

export function Invalid() {
  /* @ts-expect-error description is required — the takeaway is the point of the chart */
  const a = <Heatmap label="Searches" data={rows} y="day" yLabel="Day" columns={columns} valueLabel="Searches" />;
  /* @ts-expect-error a column reads a field the rows have */
  const b = <Heatmap label="Searches" description="x" data={rows} y="day" yLabel="Day" columns={[{ key: "h04", label: "04:00" }]} valueLabel="Searches" />;
  /* @ts-expect-error the row names come from a field the rows have */
  const c = <Heatmap label="Searches" description="x" data={rows} y="weekday" yLabel="Day" columns={columns} valueLabel="Searches" />;
  /* @ts-expect-error the legend and every announcement need to say what a value measures */
  const d = <Heatmap label="Searches" description="x" data={rows} y="day" yLabel="Day" columns={columns} />;
  /* @ts-expect-error the table's first column needs a header */
  const e = <Heatmap label="Searches" description="x" data={rows} y="day" columns={columns} valueLabel="Searches" />;
  /* @ts-expect-error two ramps exist, never a third */
  const f = <Heatmap label="Searches" description="x" data={rows} y="day" yLabel="Day" columns={columns} valueLabel="Searches" scale="rainbow" />;
  /* @ts-expect-error format is Intl options, never a d3-format string (ADR 0023 §1) */
  const g = <Heatmap label="Searches" description="x" data={rows} y="day" yLabel="Day" columns={columns} valueLabel="Searches" format=",.0f" />;
  /* @ts-expect-error onSelect hands back the caller's own row type — a field the rows lack is an error */
  const h = <Heatmap label="Searches" description="x" data={rows} y="day" yLabel="Day" columns={columns} valueLabel="Searches" onSelect={(s) => s.row.week} />;
  /* @ts-expect-error data-slot is the component's own */
  const i = <Heatmap data-slot="mine" label="Searches" description="x" data={rows} y="day" yLabel="Day" columns={columns} valueLabel="Searches" />;
  return [a, b, c, d, e, f, g, h, i];
}
