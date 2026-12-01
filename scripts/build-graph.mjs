#!/usr/bin/env node
// Writes the relation graph between manifest items (docs/agent-context-plan.md,
// Step 5). Derived edges come from the manifest; the one authored relation,
// alternative-to, comes from each typed doc's `alternatives`.
//
//   depends-on      registryDependencies
//   renamed-to      manifest `renamed` (old name → current name)
//   alternative-to  docs.alternatives [{ name, when }], public items only
//
// It fails on an edge to a missing item. Agents do not traverse this file:
// cards render alternatives as a "Related" line. It exists so every edge is
// checked in one place.
//
//   node scripts/build-graph.mjs           write
//   node scripts/build-graph.mjs --check   fail if stale or broken

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, readManifest } from "./lib/manifest.mjs";
import { isPublicItem } from "./lib/site.mjs";

const output = join(ROOT, "apps/site/src/data/graph.generated.json");
const manifest = readManifest();
const items = new Map(manifest.items.map(item => [item.name, item]));
const errors = [];
const edges = [];

for (const item of manifest.items) {
  for (const target of item.registryDependencies ?? []) {
    if (!items.has(target)) errors.push(`${item.name}: registryDependencies names "${target}", which is not in the manifest.`);
    edges.push({ from: item.name, to: target, kind: "depends-on" });
  }
}

for (const [from, to] of Object.entries(manifest.renamed ?? {})) {
  if (items.has(from)) errors.push(`renamed: "${from}" is still a manifest item; a rename leaves only the new name.`);
  if (!items.has(to)) errors.push(`renamed: "${from}" points to "${to}", which is not in the manifest.`);
  edges.push({ from, to, kind: "renamed-to" });
}

for (const item of manifest.items) {
  if (!item.docs) continue;
  const mod = await import(pathToFileURL(join(ROOT, item.docs)).href);
  const docs = Object.values(mod).find(value => value && typeof value === "object" && "name" in value);
  const alternatives = docs?.alternatives;
  if (alternatives === undefined) continue;
  const where = `${item.docs}: alternatives`;
  if (!isPublicItem(item)) { errors.push(`${where}: only public items carry alternatives; cards are where they are read.`); continue; }
  if (!Array.isArray(alternatives)) { errors.push(`${where} must be an array of { name, when }.`); continue; }
  const seen = new Set();
  for (const alternative of alternatives) {
    const { name, when } = alternative ?? {};
    const target = items.get(name);
    if (typeof name !== "string" || !target) errors.push(`${where} names "${name}", which is not in the manifest.`);
    else if (!isPublicItem(target)) errors.push(`${where} names "${name}", which is not a public item.`);
    else if (name === item.name) errors.push(`${where} names the item itself.`);
    else if (seen.has(name)) errors.push(`${where} names "${name}" twice.`);
    if (typeof when !== "string" || !when.trim()) errors.push(`${where} "${name}" needs a "when" note saying when to pick it.`);
    else if (when.includes("\n")) errors.push(`${where} "${name}": keep "when" to one line; it renders inline.`);
    else if (when.includes(";")) errors.push(`${where} "${name}": drop the ";" from "when"; the Related line uses it to separate alternatives.`);
    seen.add(name);
    edges.push({ from: item.name, to: name, kind: "alternative-to", when });
  }
}

if (errors.length) {
  console.error(`graph: ${errors.length} broken edge(s)\n`);
  for (const error of errors) console.error(`  - ${error}`);
  process.exit(1);
}

const order = { "depends-on": 0, "renamed-to": 1, "alternative-to": 2 };
edges.sort((a, b) => order[a.kind] - order[b.kind] || a.from.localeCompare(b.from) || a.to.localeCompare(b.to));
const nodes = [...manifest.items].sort((a, b) => a.name.localeCompare(b.name))
  .map(item => ({ name: item.name, type: item.type, public: isPublicItem(item) }));
const data = `${JSON.stringify({ nodes, edges }, null, 2)}\n`;

if (process.argv.includes("--check")) {
  if (!existsSync(output) || readFileSync(output, "utf8") !== data) {
    console.error("The relation graph is stale. Run pnpm graph after changing the manifest or a doc's alternatives.");
    process.exit(1);
  }
  console.log("relation graph is current");
} else {
  mkdirSync(dirname(output), { recursive: true });
  writeFileSync(output, data);
  const count = kind => edges.filter(edge => edge.kind === kind).length;
  console.log(`wrote relation graph: ${count("depends-on")} depends-on, ${count("renamed-to")} renamed-to, ${count("alternative-to")} alternative-to`);
}
