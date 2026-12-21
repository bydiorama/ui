import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";

import { resolveThemePair, toStyleObject, THEME_ZERO, ZERO_AUTHORED, type ThemeSeed } from "@bydiorama/tokens";

import { Heatmap } from "./heatmap.tsx";

// Generic props: the looser Meta/StoryObj form (add-component traps).
const meta: Meta<typeof Heatmap> = {
  title: "UI/Heatmap",
  component: Heatmap,
  parameters: { layout: "padded" },
};

export default meta;
type Story = StoryObj<typeof Heatmap>;

/** The Heatmap sheet's specimen: searches per two hours, Monday to Sunday. */
const HOURS = ["00", "02", "04", "06", "08", "10", "12", "14", "16", "18", "20", "22"] as const;
const COLUMNS = HOURS.map((h) => ({ key: `h${h}` as const, label: `${h}:00` }));
type HourKey = `h${(typeof HOURS)[number]}`;
type SearchRow = { day: string } & Record<HourKey, number | null>;
const week = (day: string, v: readonly (number | null)[]): SearchRow =>
  Object.fromEntries([["day", day], ...HOURS.map((h, i) => [`h${h}`, v[i] ?? null])]) as SearchRow;
const SEARCHES: SearchRow[] = [
  week("Mon", [40, 20, 60, 420, 940, 880, 760, 820, 640, 380, 220, 100]),
  week("Tue", [50, 30, 80, 460, 1010, 920, 800, 860, 700, 400, 240, 110]),
  week("Wed", [45, 25, 70, 440, 980, 900, 780, 840, 680, 390, 230, 120]),
  week("Thu", [60, 30, 90, 480, 1060, 960, 820, 880, 720, 420, 260, 130]),
  week("Fri", [70, 40, 80, 400, 900, 820, 700, 640, 520, 360, 300, 180]),
  week("Sat", [120, 80, 60, 140, 320, 460, 520, 500, 440, 380, 340, 220]),
  week("Sun", [110, 70, 50, 120, 280, 420, 480, 460, 420, 400, 300, 160]),
];

/** A change against last year: the diverging ramp around zero. */
const CHANGE = [
  { topic: "Brand terms", q1: 0.12, q2: 0.18, q3: 0.26, q4: 0.41 },
  { topic: "Product", q1: 0.04, q2: 0.09, q3: 0.02, q4: 0.15 },
  { topic: "Pricing", q1: -0.06, q2: 0.01, q3: 0.07, q4: 0.11 },
  { topic: "Support", q1: -0.14, q2: -0.09, q3: -0.03, q4: 0 },
  { topic: "Rivals", q1: -0.21, q2: -0.27, q3: -0.18, q4: -0.32 },
  { topic: "Careers", q1: 0.02, q2: -0.04, q3: null, q4: -0.11 },
];
const QUARTERS = [
  { key: "q1", label: "Q1" },
  { key: "q2", label: "Q2" },
  { key: "q3", label: "Q3" },
  { key: "q4", label: "Q4" },
] as const;

export const Playground: Story = {
  render: () => (
    <Heatmap
      style={{ maxWidth: 774 }}
      label="Searches by hour"
      description="Searches peak mid-morning on weekdays and flatten at the weekend."
      data={SEARCHES}
      y="day"
      yLabel="Day"
      columns={COLUMNS}
      valueLabel="Searches per hour"
      domain={[0, 1200]}
    />
  ),
};

/** Each value printed in the ink its step pairs with — dark on the light
 *  steps, light on the dark ones, switched per step and per scheme. */
export const CellLabels: Story = {
  render: () => (
    <Heatmap
      style={{ maxWidth: 774 }}
      label="Searches by hour"
      description="Thursday at 08:00 is the busiest two hours of the week."
      data={SEARCHES}
      y="day"
      yLabel="Day"
      columns={COLUMNS}
      valueLabel="Searches per hour"
      domain={[0, 1200]}
      format={{ maximumFractionDigits: 0 }}
      hasCellLabels
    />
  ),
};

/** Around a midpoint that means something: no change on last year. */
export const Diverging: Story = {
  render: () => (
    <Heatmap
      style={{ maxWidth: 560 }}
      scale="diverging"
      label="Change in searches on last year"
      description="Brand searches grew every quarter; searches for rivals fell."
      data={CHANGE}
      y="topic"
      yLabel="Topic"
      columns={QUARTERS}
      valueLabel="Change on last year"
      format={{ style: "percent", signDisplay: "exceptZero" }}
      hasCellLabels
      onSelect={fn()}
    />
  ),
};

/** A missing value, a grid too narrow for its labels, and no data at all. */
export const States: Story = {
  render: () => (
    <div className="flex max-w-[774px] flex-col gap-xl">
      <Heatmap
        label="Searches, with a gap"
        description="Tuesday night's log is missing."
        data={[SEARCHES[0]!, week("Tue", [50, 30, null, 460, 1010, 920, 800, 860, 700, 400, 240, 110])]}
        y="day"
        yLabel="Day"
        columns={COLUMNS}
        valueLabel="Searches per hour"
        domain={[0, 1200]}
        hasCellLabels
      />
      <div style={{ width: 360 }}>
        <Heatmap
          label="Too narrow for labels"
          description="Labels drop when the widest value does not fit a cell."
          data={SEARCHES.slice(0, 3)}
          y="day"
          yLabel="Day"
          columns={COLUMNS}
          valueLabel="Searches per hour"
          domain={[0, 1200]}
          hasCellLabels
        />
      </div>
      <Heatmap
        label="Searches by hour"
        description="Nothing has been searched yet."
        data={[]}
        y="day"
        yLabel="Day"
        columns={COLUMNS}
        valueLabel="Searches per hour"
        emptyText="No searches yet"
      />
    </div>
  ),
};

/** A pale-yellow accent: the sequential ramp takes the brand's hue at the
 *  same lightness steps; the diverging arms stay orange and blue. */
const STRESS_BRAND: ThemeSeed = {
  colors: {
    bg: "#fffdf5", surface: "#ffffff", muted: "#f4ecd8",
    textPrimary: "#1a1400", textMuted: "#6b5d3f",
    border: "rgba(26, 20, 0, 0.12)", accent: "#ffe066",
  },
};

export const BrandThemed: Story = {
  render: () => {
    const zero = toStyleObject(resolveThemePair(THEME_ZERO, { authored: ZERO_AUTHORED }));
    const brand = toStyleObject(resolveThemePair(STRESS_BRAND));
    const Panel = ({ style, title }: { style: React.CSSProperties; title: string }) => (
      <div style={style} className="flex flex-1 flex-col gap-lg bg-base p-lg">
        <p className="text-caption text-ink-muted">{title}</p>
        <Heatmap
          label="Searches by hour"
          description="Weekday mornings lead."
          data={SEARCHES.slice(0, 4)}
          y="day"
          yLabel="Day"
          columns={COLUMNS.slice(2, 9)}
          valueLabel="Searches per hour"
          domain={[0, 1200]}
          hasCellLabels
        />
        <Heatmap
          scale="diverging"
          label="Change on last year"
          description="Brand grew; rivals fell."
          data={CHANGE.slice(0, 5)}
          y="topic"
          yLabel="Topic"
          columns={QUARTERS}
          valueLabel="Change"
          format={{ style: "percent", signDisplay: "exceptZero" }}
          hasCellLabels
        />
      </div>
    );
    return (
      <div style={{ maxWidth: 1120 }} className="flex gap-xl">
        <Panel style={zero as React.CSSProperties} title="theme zero" />
        <Panel style={brand as React.CSSProperties} title="stress brand — pale yellow accent" />
      </div>
    );
  },
};
