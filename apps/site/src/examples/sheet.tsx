import { Sheet } from "@/ui/sheet";
import { Button } from "@/ui/button";
import { Checkbox } from "@/ui/checkbox";

export function Example() {
  return (
    <Sheet>
      <Sheet.Trigger
        render={<Button variant="outline">Filter projects</Button>}
      ></Sheet.Trigger>
      <Sheet.Content label="Project filters">
        <Sheet.Body>
          <Sheet.Title>Project filters</Sheet.Title>
          <Checkbox defaultIsChecked>In progress</Checkbox>
          <Checkbox>Archived</Checkbox>
        </Sheet.Body>
        <Sheet.Footer>
          <Sheet.Close render={<Button>Apply filters</Button>}></Sheet.Close>
        </Sheet.Footer>
      </Sheet.Content>
    </Sheet>
  );
}
