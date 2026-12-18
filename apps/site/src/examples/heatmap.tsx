import { Heatmap } from "@/ui/heatmap";

const columns = [
  { key: "h09", label: "09:00" },
  { key: "h11", label: "11:00" },
  { key: "h13", label: "13:00" },
  { key: "h15", label: "15:00" },
  { key: "h17", label: "17:00" },
] as const;
const data = [
  { day: "Mon", h09: 2, h11: 5, h13: 3, h15: 6, h17: 4 },
  { day: "Tue", h09: 4, h11: 7, h13: 5, h15: 8, h17: 3 },
  { day: "Wed", h09: 3, h11: 8, h13: 6, h15: 7, h17: 2 },
  { day: "Thu", h09: 5, h11: 6, h13: 4, h15: 9, h17: 5 },
  { day: "Fri", h09: 1, h11: 3, h13: 2, h15: 4, h17: 1 },
];

export function Example({ isThumbnail = false }: { isThumbnail?: boolean }) {
  const heatmap = (
    <Heatmap
      label="Studio bookings"
      description="Afternoons midweek fill first; Friday stays quiet."
      data={data}
      y="day"
      yLabel="Day"
      columns={columns}
      valueLabel="Bookings"
      domain={[0, 10]}
      hasCellLabels={!isThumbnail}
      className={isThumbnail
        ? "w-full border-0 bg-transparent p-0 gap-0 [&_[data-slot=heatmap-head]]:hidden [&_[data-slot=heatmap-legend]]:hidden [&_[data-slot=heatmap-x-axis]]:hidden [&_[data-slot=heatmap-row-label]]:hidden [&_[data-slot=heatmap-cell]]:h-4"
        : "w-full"}
    />
  );
  if (!isThumbnail) return heatmap;

  return (
    <div
      className="h-25 w-52 max-w-full"
      role="img"
      aria-label="Heatmap preview: studio bookings by day and hour, busiest on midweek afternoons."
    >
      <div inert aria-hidden="true" className="flex h-full items-center overflow-hidden">
        {heatmap}
      </div>
    </div>
  );
}
