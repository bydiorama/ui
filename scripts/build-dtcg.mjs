#!/usr/bin/env node
// Emit theme zero as DTCG 2025.10 token files (ADR 0032): the source every
// design tool's copy is generated from — Paper token descriptions, Figma
// variables, a Style Dictionary build. The site serves them at /tokens/.
//
//   pnpm tokens:dtcg      write packages/tokens/dtcg/theme-zero/
//   pnpm check:dtcg       fail if a file there is stale (part of `pnpm verify`)

import { readFileSync, writeFileSync, mkdirSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { ROOT } from "./lib/manifest.mjs";

const { resolveThemePair, toDtcg, THEME_ZERO, ZERO_AUTHORED } = await import(join(ROOT, "packages/tokens/src/index.ts"));

export const DTCG_DIR = join(ROOT, "packages/tokens/dtcg/theme-zero");
const REL = "packages/tokens/dtcg/theme-zero";

const { files, omitted } = toDtcg(resolveThemePair(THEME_ZERO, { authored: ZERO_AUTHORED }), {
  name: "theme-zero",
  title: "Diorama UI theme zero",
});

if (process.argv.includes("--check")) {
  let present = [];
  try {
    present = readdirSync(DTCG_DIR);
  } catch {
    // a missing directory counts as stale
  }
  const stale = Object.entries(files)
    .filter(([name, text]) => {
      try {
        return readFileSync(join(DTCG_DIR, name), "utf8") !== text;
      } catch {
        return true;
      }
    })
    .map(([name]) => name);
  const extra = present.filter((name) => !(name in files));
  if (stale.length || extra.length) {
    console.error(`✗ ${REL} is stale (${[...stale, ...extra.map((name) => `${name}, not emitted`)].join("; ")}) — run \`pnpm tokens:dtcg\`.`);
    process.exit(1);
  }
  console.log(`✓ DTCG token files match the emitter (${omitted.length} tokens have no DTCG type)`);
} else {
  mkdirSync(DTCG_DIR, { recursive: true });
  for (const [name, text] of Object.entries(files)) writeFileSync(join(DTCG_DIR, name), text);
  console.log(`wrote ${REL}/ (${Object.keys(files).join(", ")})`);
  console.log(`left out, no DTCG type: ${omitted.map((o) => o.token).join(", ")}`);
}
