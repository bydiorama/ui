import { useState } from "react";
import { NumberField } from "@/ui/number-field";

export function Example() {
  const [guests, setGuests] = useState<number | null>(2);
  return (
    <NumberField
      label="Guests"
      decrementLabel="Fewer guests"
      incrementLabel="More guests"
      size="md"
      min={1}
      max={12}
      value={guests}
      onValueChange={setGuests}
      helperText="Up to 12 per table."
      className="specimen-field"
    />
  );
}
