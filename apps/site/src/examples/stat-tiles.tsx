import { useState } from "react";
import { StatTiles } from "@/components/blocks/stat-tiles";
import { Button } from "@/ui/button";

const october = { label: "October", projects: "24", projectsChange: 0.2, review: "6", reviewChange: -0.25 };
const november = { label: "November", projects: "27", projectsChange: 0.125, review: "8", reviewChange: 0.33 };

export function Example() {
  const [isNovember, setIsNovember] = useState(false);
  const month = isNovember ? november : october;
  const next = isNovember ? october : november;
  return (
    <div className="specimen-stack w-full">
      <StatTiles className="w-full">
        <StatTiles.Tile
          label="Projects"
          value={month.projects}
          delta={{ change: month.projectsChange, comparison: "vs last month" }}
        />
        <StatTiles.Tile
          label="In review"
          value={month.review}
          delta={{
            change: month.reviewChange,
            comparison: "vs last month",
            polarity: "down-is-good",
          }}
        />
      </StatTiles>
      <Button variant="outline" onClick={() => setIsNovember(!isNovember)}>
        Show {next.label}
      </Button>
    </div>
  );
}
