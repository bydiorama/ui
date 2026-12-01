#!/usr/bin/env node
// Writes the data the CLI's MCP server reads (docs/agent-context-plan.md,
// Step 6): per public item a `code` view (the site's card) and a `design`
// view (parts, the token values its utilities resolve to, what to avoid),
// plus token groups and the pattern records of Step 4. Everything comes from
// data the site already uses: the generated catalog, the examples, theme
// zero's stylesheet, and the block and screen stories.
//
//   node scripts/build-agent-context.mjs           write
//   node scripts/build-agent-context.mjs --check   fail if stale

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { ROOT } from "./lib/manifest.mjs";
import { classesIn, stripComments } from "./lib/classes.mjs";
import { card, designView, foundations, readTheme, tokenGroups, tokensUsed, unknownStateTokens } from "./lib/agent-context.mjs";
import { buildPatterns } from "./lib/patterns.mjs";
import { COLOUR_ROLES } from "../packages/tokens/src/roles.ts";

const output = join(ROOT, "packages/cli/data/agent-context.generated.json");
const catalog = JSON.parse(readFileSync(join(ROOT, "apps/site/src/data/catalog.generated.json"), "utf8"));
const theme = readTheme(readFileSync(join(ROOT, "registry/themes/theme-zero/theme-zero.css"), "utf8"));
const read = path => existsSync(join(ROOT, path)) ? readFileSync(join(ROOT, path), "utf8") : "";

// The same command the site prints (apps/site/src/lib/install.ts).
const install = name => `npx @bydiorama/ui add ${name}`;

const items = catalog.items.map(item => {
  // Authored states name tokens by hand; a typo would teach a drawing model
  // a colour that does not exist.
  const unknown = unknownStateTokens(item.docs.states, theme);
  if (unknown.length) throw Error(`${item.name}: docs.states names ${unknown.join(", ")}, not in theme zero.`);
  const sources = item.files.map(file => file.path).filter(path => /\.tsx?$/.test(path) && !/\.(doc|test|stories)\./.test(path));
  const classes = new Set(sources.flatMap(path => [...classesIn(stripComments(read(path)))]));
  return {
    name: item.name, title: item.title, category: item.category, lead: item.lead,
    code: card(item, { install: install(item.name), example: read(`apps/site/src/examples/${item.name}.tsx`) }),
    design: designView(item, tokensUsed(classes, theme)),
  };
});

// The same records the site serves at /patterns/<name>.md, with the same install command.
const patterns = buildPatterns(ROOT, { install }).map(({ name, kind, title, intent, markdown }) => ({ name, kind, title, intent, markdown }));

const data = `${JSON.stringify({ sourceHash: catalog.sourceHash, categories: catalog.categories, foundations: foundations(theme, COLOUR_ROLES), items, patterns, tokens: tokenGroups(theme) }, null, 2)}\n`;
if (process.argv.includes("--check")) {
  if (!existsSync(output) || readFileSync(output, "utf8") !== data) {
    console.error("Agent context data is stale. Run pnpm agent-context after changing typed docs, examples, block or screen stories, or theme zero.");
    process.exit(1);
  }
  console.log("agent context data is current");
} else {
  mkdirSync(dirname(output), { recursive: true });
  writeFileSync(output, data);
  console.log(`wrote agent context data for ${items.length} items and ${patterns.length} patterns`);
}
