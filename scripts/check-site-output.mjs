#!/usr/bin/env node
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { CARD_AVOID_COUNT, CARD_MAX_BYTES } from "./lib/agent-context.mjs";
import { SITE_ORIGIN, buildPatterns, renderPath } from "./lib/patterns.mjs";
import { join, relative, resolve } from "node:path";
import { ROOT, readManifest } from "./lib/manifest.mjs";
import { isPublicItem, GROWTH_METRIC } from "./lib/site.mjs";

const out = join(ROOT, "apps/site/dist");
const errors = [];
const walk = dir => readdirSync(dir, { withFileTypes: true }).flatMap(entry => entry.isDirectory() ? walk(join(dir, entry.name)) : [join(dir, entry.name)]);
if (!existsSync(out)) throw Error("Build the site before checking its output.");
for (const item of readManifest().items.filter(isPublicItem)) {
  for (const path of [`components/${item.name}/index.html`, `components/${item.name}.md`, `components/${item.name}.card.md`, `r/${item.name}.json`]) {
    if (!existsSync(join(out, path))) errors.push(`Missing public output: ${path}`);
  }
  const cardPath = join(out, `components/${item.name}.card.md`);
  if (existsSync(cardPath)) {
    const bytes = statSync(cardPath).size;
    // Cards are what an agent reads first, so they stay small (docs/agent-context-plan.md, Step 1).
    if (bytes > CARD_MAX_BYTES) errors.push(`${item.name}: card is ${bytes} B, over the ${CARD_MAX_BYTES} B cap. Shorten the example in apps/site/src/examples/${item.name}.tsx, the composition tree or the first ${CARD_AVOID_COUNT} \`dont\` entries in its .doc.ts.`);
  }
  const reference = join(out, `components/${item.name}/index.html`);
  if (existsSync(reference)) {
    const html = readFileSync(reference, "utf8");
    // The stage holds the live example, and the example's source is highlighted into the page at build time.
    if (!html.includes('class="preview-frame"') || !html.includes('class="astro-code')) errors.push(`${item.name}: public references must include a preview and its example source.`);
  }
}
// Pattern records (Step 4): one per block and screen. Their size cap is
// enforced when the generator runs, so only the route is checked here, with
// the reference render each one links. The link is absolute (the MCP data is
// read away from the site), so the local link walk below cannot see it.
const records = buildPatterns(ROOT);
for (const { name, markdown } of records) {
  if (!existsSync(join(out, `patterns/${name}.md`))) errors.push(`Missing public output: patterns/${name}.md`);
  if (!markdown.includes(`${SITE_ORIGIN}${renderPath(name)}`)) errors.push(`patterns/${name}.md: does not link its reference render ${SITE_ORIGIN}${renderPath(name)}`);
  if (!existsSync(join(out, renderPath(name)))) errors.push(`patterns/${name}.md: no reference render at ${renderPath(name)}. Run \`pnpm patterns:render\`, look at apps/site/public${renderPath(name)}, and commit it.`);
}
const patternDir = join(out, "patterns");
for (const file of existsSync(patternDir) ? readdirSync(patternDir).filter(entry => entry.endsWith(".png")) : []) {
  if (!records.some(({ name }) => renderPath(name) === `/patterns/${file}`)) errors.push(`patterns/${file}: a reference render with no pattern record. Delete apps/site/public/patterns/${file}.`);
}
if (!existsSync(join(out, "tokens.md"))) errors.push("Missing public output: tokens.md");
// Agent-facing Markdown links by site path, so a broken link would not show
// up in the HTML walk below. Code blocks are skipped.
const agentMarkdown = walk(out).filter(path => /[\\/]patterns[\\/][^\\/]+\.md$|\.card\.md$/.test(path) || path === join(out, "llms.txt") || path === join(out, "tokens.md"));
for (const file of agentMarkdown) {
  const text = readFileSync(file, "utf8").replace(/```[\s\S]*?```/g, "");
  for (const match of text.matchAll(/(?:\]\(|^|\s)(\/[a-z0-9][\w./-]*)/gm)) {
    const path = match[1].replace(/[.,;:]+$/, "");
    const target = join(out, path);
    if (!existsSync(path.endsWith("/") ? join(target, "index.html") : target)) errors.push(`${relative(out, file)}: broken local link ${path}`);
  }
}
const index = JSON.parse(readFileSync(join(out, "r/registry.json"), "utf8"));
if (index.items.some(item => item.files.some(file => "content" in file))) errors.push("Registry index must not embed file content.");
for (const file of walk(out).filter(path => path.endsWith(".html"))) {
  const html = readFileSync(file, "utf8");
  // Only authored page copy: historic ledger records and code reference can
  // contain measurements, fixture values and historic test totals.
  if (file === join(out, "index.html") && GROWTH_METRIC.test(html.replace(/<[^>]*>/g, " "))) errors.push("Home page includes a changing library metric.");
  const from = `/${relative(out, file).replace(/index\.html$/, "")}`;
  for (const match of html.matchAll(/(?:href|src)="([^"<>]+)"/g)) {
    const href = match[1].replaceAll("&amp;", "&");
    if (!href || /^(?:https?:|mailto:|tel:|data:|javascript:)/.test(href)) continue;
    const url = new URL(href, `https://local.test${from}`);
    const target = resolve(out, `.${decodeURIComponent(url.pathname)}`);
    const disk = existsSync(target) && !url.pathname.endsWith("/") ? target : join(target, "index.html");
    if (!existsSync(disk)) { errors.push(`${relative(out, file)}: broken local link ${href}`); continue; }
    if (url.hash && disk.endsWith(".html")) {
      const content = readFileSync(disk, "utf8");
      const id = decodeURIComponent(url.hash.slice(1));
      if (!content.includes(`id="${id}"`)) errors.push(`${relative(out, file)}: missing anchor ${href}`);
    }
  }
}
if (errors.length) { console.error([...new Set(errors)].join("\n")); process.exit(1); }
console.log("public routes, card sizes, pattern routes and renders, registry index, local links and home copy checked");
