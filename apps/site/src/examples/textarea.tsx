import { useState } from "react";
import { Textarea } from "@/ui/textarea";

const LIMIT = 60;

export function Example() {
  const [notes, setNotes] = useState("A clearer way to share our work.");
  const isTooLong = notes.length > LIMIT;
  return (
    <Textarea
      label="Project notes"
      placeholder="What are you working on?"
      value={notes}
      onChange={(event) => setNotes(event.target.value)}
      {...(isTooLong
        ? { errorText: `Keep it under ${LIMIT} characters.` }
        : { helperText: `Up to ${LIMIT} characters.` })}
      className="w-full"
    />
  );
}
