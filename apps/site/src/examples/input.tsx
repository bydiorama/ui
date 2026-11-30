import { useState } from "react";
import { Input } from "@/ui/input";

export function Example() {
  const [email, setEmail] = useState("");
  const isInvalid = email.length > 0 && !email.includes("@");
  return (
    <Input
      label="Email"
      type="email"
      placeholder="name@studio.com"
      size="md"
      value={email}
      onChange={(event) => setEmail(event.target.value)}
      {...(isInvalid ? { errorText: "Include an @ in the address." } : {})}
      className="specimen-field"
    />
  );
}
