#!/usr/bin/env node
// Build or refresh the starter file, "[Starter] Diorama UI": the file a new
// project clones. It is generated; nobody draws in it.
//
//   node scripts/paper-starter.mjs
//
// 1. Tokens: every token the Paper components read, light and dark, and no
//    others (scripts/paper-tokens.mjs --components). Existing ones are updated.
// 2. Components: scripts/paper-push.mjs pushes every source that changed.
// 3. Pages: "Components" holds one instance of each component, grouped by
//    library item, rebuilt each run; "Screens" is left empty for the project.
//
// Needs Paper's local MCP server, so Paper must be open. Commit the lock after.

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT } from "./lib/manifest.mjs";
import { connect } from "./lib/paper-mcp.mjs";
import { paperSources } from "./lib/paper-source.mjs";

const STARTER = { id: "01MA35WY2HQEWQHATVJ1XJZMA3", name: "[Starter] Diorama UI" };
const ARTBOARD = "Components";
const node = (...args) => execFileSync("node", args, { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] });
const git = (...args) => execFileSync("git", args, { cwd: ROOT, encoding: "utf8" }).trim();
const lines = (text) => text.trim().split("\n").map((line) => JSON.parse(line));

const paper = await connect();

// 1. Tokens.
const tokens = JSON.parse(node("scripts/paper-tokens.mjs", "--components"));
const have = new Set(lines(await paper.call("get_tokens", { fileId: STARTER.id })).flatMap((part) => part.tokens ?? []).map((token) => token.name));
const fresh = tokens.filter((token) => !have.has(token.name));
const known = tokens.filter((token) => have.has(token.name)).map(({ name, value, description }) => ({ name, value, ...(description ? { description } : {}) }));
if (fresh.length) await paper.call("create_tokens", { fileId: STARTER.id, tokens: fresh });
if (known.length) await paper.call("set_tokens", { fileId: STARTER.id, tokens: known });
console.log(`tokens: ${fresh.length} created, ${known.length} kept in step`);

// 2. Components.
process.stdout.write(node("scripts/paper-push.mjs", "--file", STARTER.id, ...(JSON.parse(readFileSync(join(ROOT, "design/paper/components.lock.json"), "utf8")).files.some(({ id }) => id === STARTER.id) ? [] : ["--name", STARTER.name])));

// 3. Pages.
const info = lines(await paper.call("get_basic_info", { fileId: STARTER.id }));
const summary = info.find((part) => part.pages);
const ids = new Map(info.find((part) => part.components).components.map(({ id, name }) => [id, name]));
let components = summary.pages.find((page) => page.name === "Components");
if (!components) {
  const unnamed = summary.pages.length === 1 && /^Page \d+$/.test(summary.pages[0].name) ? summary.pages[0] : undefined;
  if (unnamed) {
    await paper.call("update_pages", { fileId: STARTER.id, updates: [{ pageId: unnamed.id, name: "Components", icon: "blueprint" }] });
    components = unnamed;
  } else {
    components = lines(await paper.call("create_page", { fileId: STARTER.id, name: "Components", icon: "blueprint" })).at(-1);
    components.id ??= components.pageId;
  }
}
if (!summary.pages.some((page) => page.name === "Screens")) await paper.call("create_page", { fileId: STARTER.id, name: "Screens", icon: "design" });

const onPage = lines(await paper.call("get_basic_info", { fileId: STARTER.id, pageId: components.id })).find((part) => part.artboards);
const old = (onPage?.artboards ?? []).filter((artboard) => artboard.name === ARTBOARD).map((artboard) => artboard.id);
if (old.length) await paper.call("delete_nodes", { fileId: STARTER.id, nodeIds: old });

const created = lines(
  await paper.call("create_artboard", {
    fileId: STARTER.id,
    pageId: components.id,
    name: ARTBOARD,
    styles: { width: "1440px", height: "900px", display: "flex", flexDirection: "column", gap: "48px", padding: "64px", backgroundColor: "var(--ui-bg-surface)" },
  }),
).at(-1);
const artboard = created.id ?? created.nodeId ?? created.artboardId;
if (!artboard) throw new Error(`create_artboard said: ${JSON.stringify(created)}`);

const text = (size, colour = "var(--ui-text-primary)") =>
  `{ fontFamily: 'var(--ui-font-body)', fontSize: 'var(--ui-text-${size})', fontWeight: 'var(--ui-text-${size}-weight)', lineHeight: 'var(--ui-text-${size}-leading)', color: '${colour}' }`;
const write = (jsx) => paper.call("write_jsx", { fileId: STARTER.id, targetNodeId: artboard, mode: "insert-children", jsx });

const commit = git("rev-parse", "--short", "HEAD");
await write(`<div layer-name="About" style={{ display: 'flex', flexDirection: 'column', gap: 8, maxWidth: 720 }}>
  <p style={${text("title-lg")}}>Diorama UI components</p>
  <p style={${text("body-md", "var(--ui-text-muted)")}}>Pushed from bydiorama/ui at ${commit}. Place instances and set their props; use the scheme prop for dark. Never edit a component here: change it in the library and push again.</p>
</div>`);

const lock = JSON.parse(readFileSync(join(ROOT, "design/paper/components.lock.json"), "utf8")).files.find(({ id }) => id === STARTER.id);
const byItem = new Map();
for (const source of paperSources()) {
  const item = source.path.split("/").at(-2);
  if (!lock.components[source.name]) continue;
  byItem.set(item, [...(byItem.get(item) ?? []), source.name]);
}
// A component that fills its parent collapses in a cell of its own, so these
// get the room a screen would give them.
const ROOM = {
  "chat-questionnaire-tile": { width: 480 }, // a quarter of the row, as in a four-up grid
  "image-overlay": { width: 280 },
  meter: { width: 240 },
  "number-field": { width: 240 },
  progress: { width: 240 },
  "range-slider": { width: 240 },
  slider: { width: 240 },
  skeleton: { width: 240 },
  sheet: { height: 480 },
  table: { width: 640 },
  "table-header-row": { width: 640 },
  "table-row": { width: 640 },
};
const title = (item) => item.charAt(0).toUpperCase() + item.slice(1).replaceAll("-", " ");
for (const item of [...byItem.keys()].sort()) {
  const names = byItem.get(item).sort((a, b) => (a === item ? -1 : b === item ? 1 : a.localeCompare(b)));
  const parts = names.map((name) => ({ name, id: lock.components[name].id, local: ids.get(lock.components[name].id) }));
  const imports = parts.map(({ id, local }) => `import ${local} from 'paper:components/${id}';`).join("\n");
  const cells = parts
    .map(({ name, local }) => {
      const room = ROOM[name] ? `<div layer-name="Room" style={{ display: 'flex', ${Object.entries(ROOM[name]).map(([key, value]) => `${key}: ${value}`).join(", ")} }}><${local} /></div>` : `<${local} />`;
      return `<div layer-name="${local}" style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'flex-start' }}>
      <p style={${text("caption", "var(--ui-text-muted)")}}>${local}</p>
      ${room}
    </div>`;
    })
    .join("\n    ");
  await write(`${imports}
<div layer-name="${title(item)}" style={{ display: 'flex', flexDirection: 'column', gap: 16, alignSelf: 'stretch' }}>
  <p style={${text("title-sm")}}>${title(item)}</p>
  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 32, alignItems: 'flex-start' }}>
    ${cells}
  </div>
</div>`);
}
await paper.call("update_styles", { fileId: STARTER.id, updates: [{ nodeIds: [artboard], styles: { height: "fit-content" } }] });
await paper.call("finish_working_on_nodes", { fileId: STARTER.id });
console.log(`${ARTBOARD}: ${[...byItem.values()].flat().length} instances in ${byItem.size} groups, from ${commit}`);
