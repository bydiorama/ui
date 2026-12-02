import { Drawer } from "@/ui/drawer";
import { Button } from "@/ui/button";
import { Radio } from "@/ui/radio";

export function Example() {
  return (
    <Drawer>
      <Drawer.Trigger
        render={<Button variant="outline">Choose a view</Button>}
      ></Drawer.Trigger>
      <Drawer.Content
        label="Project view"
        handleLabel="Resize project view"
        snapPoints={[0.5, 0.9]}
      >
        <Drawer.Body>
          <Drawer.Title>Project view</Drawer.Title>
          <Radio.Group label="Layout" defaultValue="grid">
            <Radio value="grid">Grid</Radio>
            <Radio value="list">List</Radio>
          </Radio.Group>
        </Drawer.Body>
        <Drawer.Footer>
          <Drawer.Close render={<Button>Done</Button>}></Drawer.Close>
        </Drawer.Footer>
      </Drawer.Content>
    </Drawer>
  );
}
