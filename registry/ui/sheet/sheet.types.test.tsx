/** Compile-time contract tests. `tsc --noEmit` is the runner. */
import { createRef } from "react";

import { Sheet, type SheetFocusTarget } from "./sheet.tsx";

const closeRef = createRef<HTMLButtonElement>();
const target: SheetFocusTarget = closeRef;

export function Valid() {
  void target;
  return (
    <>
      <Sheet>
        <Sheet.Trigger>Open</Sheet.Trigger>
        <Sheet.Content label="Primary navigation">Content</Sheet.Content>
      </Sheet>
      <Sheet defaultIsOpen isDismissable={false} onOpenChange={() => {}}>
        <Sheet.Trigger render={<button type="button">Open</button>} />
        <Sheet.Content label="Account" side="right" className="max-w-nav-rail" container={null}>
          <Sheet.Close render={<button type="button">Done</button>} />
        </Sheet.Content>
      </Sheet>
      <Sheet>
        <Sheet.Trigger>Open</Sheet.Trigger>
        <Sheet.Content label="Filters" size="md">
          <Sheet.Header>
            <Sheet.Close render={<button type="button">Close</button>} />
          </Sheet.Header>
          <Sheet.Body>
            <Sheet.Title>Discipline</Sheet.Title>
          </Sheet.Body>
          <Sheet.Footer>
            <button type="button">Show results</button>
          </Sheet.Footer>
        </Sheet.Content>
      </Sheet>
      <Sheet>
        <Sheet.Content label="Record" size="lg">Content</Sheet.Content>
      </Sheet>
      <Sheet>
        <Sheet.Content label="Record" initialFocus={closeRef} finalFocus={() => document.getElementById("row-3")}>
          <button ref={closeRef} type="button">Close</button>
        </Sheet.Content>
      </Sheet>
    </>
  );
}

export function Invalid() {
  {/* A dialog with no accessible name is announced as "dialog" and nothing else. */}
  /* @ts-expect-error label is required on the panel */
  const a = <Sheet><Sheet.Content>Content</Sheet.Content></Sheet>;

  {/* The design draws two edges; a bottom sheet is a different pattern. */}
  /* @ts-expect-error side is a closed union */
  const b = <Sheet><Sheet.Content label="N" side="bottom">Content</Sheet.Content></Sheet>;

  {/* §1: one callback for both directions, never onOpen/onClose. */}
  /* @ts-expect-error there is no onClose */
  const c = <Sheet onClose={() => {}}><Sheet.Content label="N">Content</Sheet.Content></Sheet>;

  {/* Base UI's own prop name, which does nothing — see modal.tsx. */}
  /* @ts-expect-error dismissible is not the prop; isDismissable is */
  const d = <Sheet dismissible={false}><Sheet.Content label="N">Content</Sheet.Content></Sheet>;

  {/* `label` sets aria-label, so a second one would be silently discarded. */}
  /* @ts-expect-error aria-label is not accepted; label is the name */
  const e = <Sheet><Sheet.Content label="N" aria-label="Other">Content</Sheet.Content></Sheet>;

  {/* Three caps, all of them existing width tokens — not an open scale. */}
  /* @ts-expect-error size is a closed union */
  const f = <Sheet><Sheet.Content label="N" size="xl">Content</Sheet.Content></Sheet>;

  {/* The width cap is a token, not a number the caller invents. */}
  /* @ts-expect-error size does not take a length */
  const g = <Sheet><Sheet.Content label="N" size={416}>Content</Sheet.Content></Sheet>;

  {/* Not Base UI's boolean form: `false` would leave focus behind the scrim. */}
  /* @ts-expect-error initialFocus takes a ref or a function, never a boolean */
  const h = <Sheet><Sheet.Content label="N" initialFocus={false}>Content</Sheet.Content></Sheet>;

  {/* A selector string is not a target; the element has to be found by the caller. */}
  /* @ts-expect-error finalFocus does not take a selector */
  const i = <Sheet><Sheet.Content label="N" finalFocus="#row-3">Content</Sheet.Content></Sheet>;

  return [a, b, c, d, e, f, g, h, i];
}
