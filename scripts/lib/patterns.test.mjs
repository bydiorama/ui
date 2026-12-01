// Probes for the pattern generator's TSX scanner (scripts/lib/patterns.mjs).
// Run: node --test scripts/lib/patterns.test.mjs

import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { PATTERN_MAX_BYTES, SITE_ORIGIN, buildPatterns, patternRecords, readPatternFiles, renderPath, skeleton, stripSiteClasses } from "./patterns.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const manifest = JSON.parse(readFileSync(join(root, "ui.manifest.json"), "utf8"));
const files = readPatternFiles(root, manifest);
const FILE = "registry/screens/probe/probe.stories.tsx";

/** A story file with the given imports, top-level code and Playground render body. */
const story = (body, { head = "", imports = 'import { Tabs } from "@/ui/tabs/tabs.tsx";\nimport { Table } from "@/ui/table/table.tsx";' } = {}) =>
  `${imports}\n\nconst meta = { title: "Screens/Probe" };\nexport default meta;\n\n${head}\n\nexport const Playground = { render: () => ${body} };\n`;
const run = (src, options = {}) => skeleton(src, FILE, options.manifest ?? manifest, files);

test("a story-local wrapper puts the call site's children where it renders {children}", () => {
  const head = "function Frame({ children }) {\n  return <section className=\"x\">{children}</section>;\n}";
  const { text, uses } = run(story("<Frame><Tabs /></Frame>", { head }));
  assert.equal(text, "<section><Tabs /></section>");
  assert.deepEqual(uses, ["tabs"]);
});

test("an unknown tag passed to a story-local wrapper still throws", () => {
  const head = "function Frame({ children }) {\n  return <section>{children}</section>;\n}";
  assert.throws(() => run(story("<Frame><Tabs /><Mystery /></Frame>", { head })), /<Mystery> is neither imported/);
});

test("children a wrapper never renders are still resolved", () => {
  const head = "function Frame() {\n  return <section />;\n}";
  assert.throws(() => run(story("<Frame><Mystery /></Frame>", { head })), /<Mystery>/);
  assert.deepEqual(run(story("<Frame><Tabs /></Frame>", { head })).uses, ["tabs"]);
});

test("a JSX prop lands where the wrapper renders it", () => {
  const head = "function Frame({ header }) {\n  return <section>{header}<p>Body</p></section>;\n}";
  const { text } = run(story("<Frame header={<Tabs />} />", { head }));
  assert.equal(text, "<section><Tabs /><p>…</p></section>");
});

test("a wrapper that renders itself throws instead of looping", () => {
  const head = "function Loop() {\n  return <div><Loop /></div>;\n}";
  assert.throws(() => run(story("<Loop />", { head })), /render itself/);
});

test("ternary branches are alternatives, not siblings", () => {
  const { text } = run(story("<div>{x ? <Tabs /> : <Table />}</div>"));
  assert.match(text, /<Tabs \/>\n\s*\{\/\* or \*\/\}\n\s*<Table \/>/);
});

test("a ternary with one JSX branch is a plain child", () => {
  const { text } = run(story("<div>{x ? <Tabs /> : null}</div>"));
  assert.equal(text, "<div><Tabs /></div>");
});

test("an array of elements stays siblings", () => {
  const { text } = run(story("<div>{[<Tabs key=\"a\" />, <Table key=\"b\" />]}</div>"));
  assert.equal(text, "<div><Tabs /><Table /></div>");
});

test("every return of a function is an alternative", () => {
  const { text, uses } = run(story("{\n  if (a) return <Tabs />;\n  return <Table />;\n}"));
  assert.equal(text, "<Tabs />\n{/* or */}\n<Table />");
  assert.deepEqual(uses, ["table", "tabs"]);
});

test("returns inside nested functions are not the function's own", () => {
  const { text } = run(story("{\n  const cell = () => { return <Table />; };\n  return <Tabs />;\n}"));
  assert.equal(text, "<Tabs />");
});

test("a namespace import resolves through its member", () => {
  const { text, uses } = run(story("<T.Tabs><T.Tabs.List /></T.Tabs>", { imports: 'import * as T from "@/ui/tabs/tabs.tsx";' }));
  assert.equal(text, "<T.Tabs><T.Tabs.List /></T.Tabs>");
  assert.deepEqual(uses, ["tabs"]);
});

test("an aliased import is checked under its exported name", () => {
  const { uses } = run(story("<Strip />", { imports: 'import { Tabs as Strip } from "@/ui/tabs/tabs.tsx";' }));
  assert.deepEqual(uses, ["tabs"]);
});

test("a part the compound does not have throws", () => {
  assert.throws(() => run(story("<Tabs.Bogus />")), /Tabs in registry\/ui\/tabs\/tabs\.tsx has no part Bogus/);
  assert.doesNotThrow(() => run(story("<Tabs><Tabs.List><Tabs.Tab /></Tabs.List><Tabs.Panel /></Tabs>")));
});

test("a name the module does not export throws", () => {
  assert.throws(() => run(story("<Bogus />", { imports: 'import { Bogus } from "@/ui/tabs/tabs.tsx";' })), /exports no Bogus/);
});

test("imports from outside the manifest throw", () => {
  assert.throws(() => run(story("<Widget />", { imports: 'import { Widget } from "some-lib";' })), /not a manifest item/);
  assert.throws(() => run(story("<Widget />", { imports: 'import { Widget } from "@/ui/not-an-item";' })), /not a manifest item/);
});

test("a part from an item that is not public throws", () => {
  const hidden = { ...manifest, items: manifest.items.map(item => (item.name === "tabs" ? { ...item, status: "deprecated" } : item)) };
  assert.throws(() => run(story("<Tabs />"), { manifest: hidden }), /not a public item/);
});

test("props keep literal values by name: layout only", () => {
  const { text } = run(story('<Table size="sm" minWidth={560} defaultSelected="aicher" x="year" locale="en-GB" value={24} rows={ROWS} isStriped onSort={f} className="c" />'));
  assert.equal(text, '<Table size="sm" minWidth={560} defaultSelected="…" x="…" locale="…" value={…} rows={…} isStriped />');
});

test("a block with no story throws", () => {
  const without = Object.fromEntries(Object.entries(files).filter(([path]) => !path.startsWith("registry/blocks/stat-tiles/stat-tiles.stories")));
  assert.throws(() => patternRecords({ manifest, files: without }), /block stat-tiles has no story/);
});

test("render links use the site's own origin", () => {
  const site = /\bsite:\s*"([^"]+)"/.exec(readFileSync(join(root, "apps/site/astro.config.mjs"), "utf8"))?.[1];
  assert.equal(SITE_ORIGIN, site, "SITE_ORIGIN in scripts/lib/patterns.mjs must match `site` in apps/site/astro.config.mjs");
});

test("site-only classes leave examples", () => {
  assert.equal(stripSiteClasses('<div className="specimen-stack w-full"><X className="example-explorer" /></div>'), '<div className="w-full"><X /></div>');
});

test("the repository's records build, stay under the cap and link only public parts", () => {
  const records = buildPatterns(root);
  const blocks = manifest.items.filter(item => item.type === "block").map(item => item.name);
  for (const name of blocks) assert.ok(records.some(record => record.name === name), `${name} has a record`);
  const publicNames = new Set(manifest.items.filter(item => ["ui", "block"].includes(item.type) && ["stable", "experimental"].includes(item.status)).map(item => item.name));
  for (const record of records) {
    assert.ok(new TextEncoder().encode(record.markdown).length <= PATTERN_MAX_BYTES, record.name);
    for (const part of record.uses) assert.ok(publicNames.has(part), `${record.name} uses ${part}`);
    assert.doesNotMatch(record.markdown, /className="[^"]*\b(?:specimen|example)-/);
  }
  // Each record links its reference render, and the site has one for each record and no other.
  const renders = readdirSync(join(root, "apps/site/public/patterns")).filter(file => file.endsWith(".png")).sort();
  assert.deepEqual(renders, records.map(record => `${record.name}.png`).sort(), "apps/site/public/patterns/ against the records: run `pnpm patterns:render`");
  for (const record of records) assert.ok(record.markdown.includes(`\nReference render: ${SITE_ORIGIN}${renderPath(record.name)} `), `${record.name} links its render`);
  const statTiles = records.find(record => record.name === "stat-tiles");
  assert.match(statTiles.markdown, /add stat-tiles button\n/);
  assert.doesNotMatch(records.find(record => record.name === "knowledge-graph-explorer").markdown, /aicher/);
});
