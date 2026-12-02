/**
 * The names #95–#98 settled, and the old names they keep for one minor
 * version (CONVENTIONS §1). A renamed part is the same component under both
 * names; a renamed prop paints and reports what the new one does.
 */
import { afterEach, describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { createRoot, type Root } from "react-dom/client";
import { act, type ReactElement } from "react";

import { Avatar } from "./avatar/avatar.tsx";
import { Badge } from "./badge/badge.tsx";
import { Banner } from "./banner/banner.tsx";
import { ContextMenu } from "./context-menu/context-menu.tsx";
import { Drawer } from "./drawer/drawer.tsx";
import { Input } from "./input/input.tsx";
import { Menu } from "./menu/menu.tsx";
import { Meter } from "./meter/meter.tsx";
import { Modal } from "./modal/modal.tsx";
import { Popover } from "./popover/popover.tsx";
import { Radio, RadioGroup } from "./radio/radio.tsx";
import { Select } from "./select/select.tsx";
import { Sheet } from "./sheet/sheet.tsx";
import { Textarea } from "./textarea/textarea.tsx";

let container: HTMLDivElement | null = null;
let root: Root | null = null;

function mount(ui: ReactElement): HTMLDivElement {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => root!.render(ui));
  return container;
}

const slot = (name: string) => container!.querySelector<HTMLElement>(`[data-slot="${name}"]`)!;

afterEach(() => {
  act(() => root?.unmount());
  container?.remove();
  root = null;
  container = null;
});

describe("an overlay's content part is .Content, and the old part names are the same component (#97)", () => {
  test.each([
    ["Popover.Panel", Popover.Panel, Popover.Content],
    ["Menu.Panel", Menu.Panel, Menu.Content],
    ["ContextMenu.Panel", ContextMenu.Panel, ContextMenu.Content],
    ["Drawer.Panel", Drawer.Panel, Drawer.Content],
    ["Sheet.Panel", Sheet.Panel, Sheet.Content],
    ["Modal.Surface", Modal.Surface, Modal.Content],
    ["RadioGroup", RadioGroup, Radio.Group],
  ] as const)("%s", (_name, old, current) => {
    expect(old).toBe(current);
  });
});

describe("a status colour is intent, and the old names paint the same (#96)", () => {
  test("Banner: intent, and variant as its alias", () => {
    mount(<Banner intent="danger">Export failed</Banner>);
    const current = slot("banner");
    expect(current.getAttribute("data-intent")).toBe("danger");
    const painted = getComputedStyle(current).backgroundColor;
    act(() => root!.render(<Banner variant="danger">Export failed</Banner>));
    expect(slot("banner").getAttribute("data-intent")).toBe("danger");
    expect(getComputedStyle(slot("banner")).backgroundColor).toBe(painted);
  });

  test("Badge: intent for a status, isSelected for a choice, variant for both as the alias", () => {
    mount(<Badge intent="success">Ready</Badge>);
    expect(slot("badge").getAttribute("data-intent")).toBe("success");
    expect(slot("badge").hasAttribute("data-selected")).toBe(false);
    act(() => root!.render(<Badge isSelected>Chosen</Badge>));
    expect(slot("badge").getAttribute("data-selected")).toBe("true");
    const selected = getComputedStyle(slot("badge")).backgroundColor;
    act(() => root!.render(<Badge variant="selected">Chosen</Badge>));
    expect(getComputedStyle(slot("badge")).backgroundColor).toBe(selected);
    act(() => root!.render(<Badge>Not chosen</Badge>));
    expect(slot("badge").getAttribute("data-selected")).toBe("false");
  });

  test("Avatar and Meter: intent, and status as its alias", () => {
    mount(<Avatar name="Mira Vance" intent="success" statusLabel="Online" />);
    expect(slot("avatar").getAttribute("data-intent")).toBe("success");
    act(() => root!.render(<Avatar name="Mira Vance" status="success" statusLabel="Online" />));
    expect(slot("avatar").getAttribute("data-intent")).toBe("success");
    act(() => root!.render(<Meter label="Stock" value={90} intent="warning" statusText="near limit" />));
    expect(slot("meter").getAttribute("data-intent")).toBe("warning");
    act(() => root!.render(<Meter label="Stock" value={90} status="warning" statusText="near limit" />));
    expect(slot("meter").getAttribute("data-intent")).toBe("warning");
  });
});

describe("fields share one value and one invalid rule (#98)", () => {
  test("Input and Textarea report the text through onValueChange, beside the native onChange", async () => {
    const onValueChange = vi.fn();
    const onChange = vi.fn();
    mount(<Input label="Task" onValueChange={onValueChange} onChange={onChange} />);
    await userEvent.type(slot("input"), "Hi");
    expect(onValueChange).toHaveBeenLastCalledWith("Hi");
    expect(onChange).toHaveBeenCalledTimes(2);
    act(() => root!.render(<Textarea label="Notes" onValueChange={onValueChange} />));
    await userEvent.type(slot("textarea"), "Ok");
    expect(onValueChange).toHaveBeenLastCalledWith("Ok");
  });

  test("Select takes isInvalid for an error reported elsewhere", () => {
    mount(<Select label="Typeface" items={[{ value: "a", label: "Aspekta" }]} isInvalid />);
    expect(container!.querySelector("[aria-invalid='true']")).not.toBeNull();
  });
});
