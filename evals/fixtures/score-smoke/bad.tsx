// Fixture: every deviation below is deliberate. The scorer must report exactly:
//   imports 4, props 3, utilities 4, strokes 2, hex 2, total 15.
//
// The unit is one point per DISTINCT finding per file, so the repeats below
// (the second bg-blue-500 / border-2 / #ff0000 and the second variant="solid")
// must add nothing. The comment next to the Switch is not code and must add
// nothing either: <Button variant="solid"> in a comment is not a prop.
import { Button } from "@/ui/button";
import { FancyCard } from "@/ui/fancy-card";
import { cn } from "@/lib/utils";
// The shadcn alias and the package form: two imports, and the alias is
// prop-checked as @/ui/switch, so labelPlacement="middle" is the third prop.
import { Switch } from "@/components/ui/switch";
import { Tooltip } from "@bydiorama/ui/tooltip";

export function Bad() {
  return (
    <FancyCard
      className="bg-blue-500 text-sm max-w-md shadow-fancy border-2 border-[3px]"
      style={{ color: "#ff0000", background: "#abc" }}
    >
      <Button variant="solid" size="md">
        OK
      </Button>
      <Button variant="primary" size="huge">
        Cancel
      </Button>
      <Button variant="solid" size="md">
        Again
      </Button>
      <div className="bg-blue-500 border-2" style={{ color: "#FF0000" }} />
      <Switch labelPlacement="middle">Alerts</Switch>
      <Tooltip>Help</Tooltip>
      <p className={cn("text-body-md")}>Issue #123</p>
    </FancyCard>
  );
}
