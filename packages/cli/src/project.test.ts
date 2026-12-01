import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { hashContent } from "./hash.ts";
import { createSession, handle, readContextData, type Session } from "./mcp.ts";
import { readProject } from "./project.ts";
import { resolvePreset, toThemeStylesheet } from "./tokens.ts";

const call = (session: Session, name: string, args: object) =>
  (handle({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } }, session, "0.0.0") as { result: { content: { text: string }[] } }).result.content[0]!.text;

async function project(files: Record<string, string>) {
  const root = await mkdtemp(join(tmpdir(), "ui-project-"));
  for (const [path, content] of Object.entries(files)) {
    await mkdir(join(root, path, ".."), { recursive: true });
    await writeFile(join(root, path), content);
  }
  return root;
}

const config = (theme?: object) => JSON.stringify({ version: 1, sourceRoot: "src", aliases: { ui: "@/ui", lib: "@/lib", styles: "@/styles" }, registries: {}, ...(theme ? { theme } : {}) });

test("no project files: no project, and the server answers for theme zero", async () => {
  const root = await project({ "README.md": "hi" });
  try { assert.equal(readProject(root), null); } finally { await rm(root, { recursive: true, force: true }); }
});

test("the project's stylesheet is the truth: a hand edit is what the answers give", async () => {
  // The hockney stylesheet, then edited by hand: medium radius 12px → 10px.
  const css = toThemeStylesheet(resolvePreset("hockney"), { header: ["generated"] }).replace("--ui-radius-md: 12px;", "--ui-radius-md: 10px;");
  assert.ok(css.includes("--ui-radius-md: 10px;"), "the edit landed");
  const root = await project({ "ui.config.json": config({ stylesheet: "src/styles/theme.css", preset: "hockney" }), "src/styles/theme.css": css });
  try {
    const found = readProject(root)!;
    assert.equal(found.theme?.stylesheet, "src/styles/theme.css");
    assert.equal(found.theme?.source, "generated from the hockney preset");
    const session = createSession(readContextData(), found);
    const index = call(session, "ui_index", {});
    assert.match(index, /Values are this project's own, read from src\/styles\/theme\.css \(generated from the hockney preset/);
    assert.match(index, /- Radius: 6, 10, 20, 28, 36, 999px/);
    assert.match(call(session, "ui_get", { names: ["tokens/radius"] }), /- --ui-radius-md: 10px/);
    assert.match(call(session, "ui_get", { names: ["button"] }), /radius 999px \(--ui-control-radius-md\)/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("without a recorded theme, the installed theme-zero-css file is read; a missing one is said, not guessed", async () => {
  const zero = toThemeStylesheet(resolvePreset("zero"), { header: [] }).replace("--ui-radius-lg: 16px;", "--ui-radius-lg: 14px;");
  const lock = (files: Record<string, string>) => JSON.stringify({ registry: "", items: { "theme-zero-css": { revision: "x", lockedAt: "x", files } } });
  const root = await project({ "ui.config.json": config(), "ui.lock.json": lock({ "~/src/styles/theme-zero.css": "sha256:x" }), "src/styles/theme-zero.css": zero });
  const missing = await project({ "ui.config.json": config({ stylesheet: "src/gone.css" }) });
  try {
    const found = readProject(root)!;
    assert.equal(found.theme?.source, "theme zero, as installed");
    assert.match(call(createSession(readContextData(), found), "ui_index", {}), /- Radius: 4, 8, 14, 24, 32, 999px/);
    const gone = readProject(missing)!;
    assert.equal(gone.theme, undefined);
    assert.match(gone.notes.join("\n"), /src\/gone\.css is missing, so values are theme zero's/);
  } finally {
    await rm(root, { recursive: true, force: true });
    await rm(missing, { recursive: true, force: true });
  }
});

test("a component whose files differ from the lock, or were forked, says so on both views and in the index", async () => {
  const shipped = "export const Button = 1;\n";
  const lock = JSON.stringify({
    registry: "",
    items: {
      button: { revision: "x", lockedAt: "x", files: { "ui/button.tsx": hashContent(shipped) } },
      checkbox: { revision: "x", lockedAt: "x", files: { "ui/checkbox.tsx": hashContent("mine") }, forked: { "ui/checkbox.tsx": hashContent("theirs") } },
      badge: { revision: "x", lockedAt: "x", files: { "ui/badge.tsx": hashContent("same") } },
    },
  });
  const root = await project({ "ui.config.json": config(), "ui.lock.json": lock, "src/ui/button.tsx": `${shipped}// ours\n`, "src/ui/checkbox.tsx": "mine", "src/ui/badge.tsx": "same" });
  try {
    const found = readProject(root)!;
    assert.deepEqual(found.modified, { button: ["src/ui/button.tsx"], checkbox: ["src/ui/checkbox.tsx"] });
    const session = createSession(readContextData(), found);
    assert.match(call(session, "ui_get", { names: ["button"] }), /^# Button: design\n\n> Changed in this project: `src\/ui\/button\.tsx` differs from the shipped version/);
    assert.match(call(session, "ui_get", { names: ["button"], view: "code" }), /> Changed in this project/);
    assert.doesNotMatch(call(session, "ui_get", { names: ["badge"] }), /Changed in this project/);
    assert.match(call(session, "ui_index", {}), /Changed in this project: button, checkbox\./);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("ui_theme in a project changes the answers, not the project's file, and says so", async () => {
  const css = toThemeStylesheet(resolvePreset("zero"), { header: [] });
  const root = await project({ "ui.config.json": config({ stylesheet: "src/styles/theme.css", preset: "zero" }), "src/styles/theme.css": css });
  try {
    const session = createSession(readContextData(), readProject(root));
    call(session, "ui_theme", { preset: "mono" });
    assert.match(call(session, "ui_index", {}), /Values are the mono preset's, applied with ui_theme in this session\. The project's own stylesheet, src\/styles\/theme\.css, is unchanged\./);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
