import manifest from "../../../../ui.manifest.json";
import { patternRecords } from "../../../../scripts/lib/patterns.mjs";
import { exampleSource } from "./catalog";
import { installCommand } from "./install";

// Pattern records (docs/agent-context-plan.md, Step 4), generated at build
// time from the block and screen stories and the blocks' typed docs. The
// component sources let the generator check that every tag a story renders
// is a real export, and every `Root.Part` a real part, of a public item.
const sources = import.meta.glob<string>(
  [
    "../../../../registry/blocks/*/*.stories.tsx",
    "../../../../registry/blocks/*/*.doc.ts",
    "../../../../registry/screens/*/*.stories.tsx",
    "../../../../registry/{ui,blocks}/*/*.tsx",
    "!../../../../registry/ui/*/*.stories.tsx",
    "!../../../../registry/{ui,blocks}/*/*.test.tsx",
  ],
  { eager: true, query: "?raw", import: "default" },
);
const files = Object.fromEntries(Object.entries(sources).map(([path, text]) => [path.replace(/^(?:\.\.\/)+/, ""), text]));

export const patterns = patternRecords({ manifest, files, example: exampleSource, install: installCommand });
