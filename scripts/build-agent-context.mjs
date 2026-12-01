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
import { card, designView, effectViews, foundations, iconSvg, readTheme, sizeRecords, sizeRows, tokenGroups, tokensUsed, unknownStateTokens } from "./lib/agent-context.mjs";
import { buildPatterns } from "./lib/patterns.mjs";
import { COLOUR_ROLES } from "../packages/tokens/src/roles.ts";
import { EFFECTS } from "../registry/lib/fx/fx.ts";
import { EFFECT_DRAWINGS } from "./lib/effect-drawings.mjs";

const output = join(ROOT, "packages/cli/data/agent-context.generated.json");
const catalog = JSON.parse(readFileSync(join(ROOT, "apps/site/src/data/catalog.generated.json"), "utf8"));
const theme = readTheme(readFileSync(join(ROOT, "registry/themes/theme-zero/theme-zero.css"), "utf8"));
const read = path => existsSync(join(ROOT, path)) ? readFileSync(join(ROOT, path), "utf8") : "";

// The same command the site prints (apps/site/src/lib/install.ts).
const install = name => `npx @bydiorama/ui add ${name}`;

/** Names a source imports from griddy-icons, with any `as` alias dropped. */
const griddyImports = text => [...text.matchAll(/import\s*\{([^}]+)\}\s*from\s*"griddy-icons"/g)]
  .flatMap(([, names]) => names.split(",").map(name => name.trim().split(/\s+as\s+/)[0]).filter(name => /^[A-Z]/.test(name)));
const usedIcons = new Set();

const items = catalog.items.map(item => {
  // Authored states name tokens by hand; a typo would teach a drawing model
  // a colour that does not exist.
  const unknown = unknownStateTokens(item.docs.states, theme);
  if (unknown.length) throw Error(`${item.name}: docs.states names ${unknown.join(", ")}, not in theme zero.`);
  const sources = item.files.map(file => file.path).filter(path => /\.tsx?$/.test(path) && !/\.(doc|test|stories)\./.test(path));
  const texts = sources.map(path => stripComments(read(path)));
  const classes = new Set(texts.flatMap(text => [...classesIn(text)]));
  const records = sizeRecords(texts.join("\n"));
  const fallback = item.docs.props?.size?.default?.replace(/^["']|["']$/g, "");
  const { rows, covered } = sizeRows(records, theme, fallback);
  const icons = [...new Set(texts.flatMap(griddyImports))].sort();
  for (const name of icons) usedIcons.add(name);
  return {
    name: item.name, title: item.title, category: item.category, lead: item.lead,
    code: card(item, { install: install(item.name), example: read(`apps/site/src/examples/${item.name}.tsx`) }),
    design: designView(item, tokensUsed(classes, theme), undefined, { sizes: rows, covered, icons }),
  };
});

// Every glyph a component draws, plus the ones an app screen reaches for
// first. Not all 1,159: each costs the CLI package its path data.
const COMMON_ICONS = ["Archive", "Attachment", "Calendar", "Chat", "Eye", "EyeOff", "Flag", "Folder", "Heart", "Link", "Lock", "Moon", "Phone", "Pin", "PlusCircle", "Redo", "Send", "Star", "Sun", "Tag", "Timer", "Undo"];
const iconNames = [...new Set([...usedIcons, ...COMMON_ICONS])].sort();
const iconsPackage = JSON.parse(read("node_modules/griddy-icons/package.json"));
const icons = Object.fromEntries(iconNames.map(name => {
  const source = read(`node_modules/griddy-icons/dist/icons/${name}/regular.js`);
  if (!source) throw Error(`griddy-icons has no ${name}; fix the import or COMMON_ICONS.`);
  if (/jsx\("(?!path")/.test(source)) throw Error(`griddy-icons ${name} draws more than paths; iconSvg handles paths only.`);
  const paths = [...source.matchAll(/jsx\("path", (\{[^}]*\})/g)].map(([, object]) => Function(`return (${object})`)());
  return [name, iconSvg(name, paths)];
}));
const iconsNotice = `griddy-icons ${iconsPackage.version}, ${iconsPackage.license} License, Copyright (c) 2025 Griddy Icons.`;

// The same records the site serves at /patterns/<name>.md, with the same install command.
const patterns = buildPatterns(ROOT, { install }).map(({ name, kind, title, intent, markdown }) => ({ name, kind, title, intent, markdown }));

const data = `${JSON.stringify({ sourceHash: catalog.sourceHash, categories: catalog.categories, foundations: foundations(theme, COLOUR_ROLES), items, patterns, tokens: tokenGroups(theme), effects: effectViews(EFFECTS, EFFECT_DRAWINGS), icons, iconsNotice }, null, 2)}\n`;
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
