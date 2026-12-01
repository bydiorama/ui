#!/usr/bin/env node
// Prints the Paper description of each colour token named, from COLOUR_ROLES
// (packages/tokens/src/roles.ts): its family, the family's job, what it is
// not for, and the ink that goes on it or the fill it goes on. Repo to Paper,
// as design/paper/README.md requires: paste the output into set_tokens.
//
//   node scripts/paper-colour-descriptions.mjs --ui-bg-accent --ui-intent-success-fg …
//
// Output: [{ "name", "description" }], one per name, in the order given.

import { pathToFileURL } from "node:url";
import { COLOUR_ROLES, colourRoleOf } from "../packages/tokens/src/roles.ts";

/** One token's description, or null when it is not a colour token in a family. */
export function describe(name) {
  const role = colourRoleOf(name);
  if (!role) return null;
  const pairs = COLOUR_ROLES.flatMap(entry => entry.pairs ?? []);
  const inkOn = pairs.filter(([fill]) => fill === name).map(([, ink]) => ink);
  const goesOn = pairs.filter(([, ink]) => ink === name).map(([fill]) => fill);
  return [
    `${role.name}. ${role.use}.`,
    role.notFor ? `Not for ${role.notFor}.` : "",
    inkOn.length ? `Text and icons on it: ${inkOn.join(", ")}.` : "",
    goesOn.length ? `Goes on ${goesOn.join(", ")}.` : "",
  ].filter(Boolean).join(" ");
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const names = process.argv.slice(2);
  const unknown = names.filter(name => !describe(name));
  if (!names.length || unknown.length) {
    console.error(names.length ? `Not a colour token in a family: ${unknown.join(", ")}` : "usage: paper-colour-descriptions.mjs <--ui-token>…");
    process.exit(2);
  }
  console.log(JSON.stringify(names.map(name => ({ name, description: describe(name) })), null, 2));
}
