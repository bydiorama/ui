/**
 * Compile-time contract tests. `tsc --noEmit` is the runner — a
 * `@ts-expect-error` that stops erroring fails the build.
 */

import { NumberField } from "./number-field.tsx";

const LABELS = { decrementLabel: "Fewer", incrementLabel: "More" } as const;

export function Valid() {
  return (
    <>
      <NumberField label="Guests" {...LABELS} />
      <NumberField label="Guests" {...LABELS} defaultValue={2} min={1} max={12} step={1} largeStep={5} />
      <NumberField label="Price" {...LABELS} value={null} onValueChange={(value: number | null) => value} />
      <NumberField label="Price" {...LABELS} formatOptions={{ style: "currency", currency: "EUR" }} locale="sk-SK" />
      <NumberField label="Rate" {...LABELS} size="sm" surface="chrome" isReadOnly isRequired helperText="Per hour" errorText="Too low" />
      <NumberField label="Seats" {...LABELS} name="seats" form="booking" placeholder="0" isDisabled isLabelHidden />
    </>
  );
}

export function Invalid() {
  return (
    <>
      {/* A field with no name. */}
      {/* @ts-expect-error label is required */}
      <NumberField {...LABELS} />

      {/* The buttons' names are the caller's words: Base UI's are English. */}
      {/* @ts-expect-error decrementLabel and incrementLabel are required */}
      <NumberField label="Guests" />

      {/* The value is a number, never the text in the box. */}
      {/* @ts-expect-error value is number | null */}
      <NumberField label="Guests" {...LABELS} value="4" />

      {/* One way to say each state (CONVENTIONS §1). */}
      {/* @ts-expect-error use isDisabled */}
      <NumberField label="Guests" {...LABELS} disabled />
      {/* @ts-expect-error use isReadOnly */}
      <NumberField label="Guests" {...LABELS} readOnly />

      {/* The native onChange would carry the text, not the number. */}
      {/* @ts-expect-error use onValueChange */}
      <NumberField label="Guests" {...LABELS} onChange={() => {}} />

      {/* Sizes are Input's three. */}
      {/* @ts-expect-error unknown size */}
      <NumberField label="Guests" {...LABELS} size="xl" />

      {/* @ts-expect-error data-slot is the component's (OwnedSlot) */}
      <NumberField label="Guests" {...LABELS} data-slot="guests" />
    </>
  );
}
