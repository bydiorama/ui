import test from "node:test";
import assert from "node:assert/strict";

import { TOOLS, get, handle, index, readContextData, type ContextData } from "./mcp.ts";

const data: ContextData = {
  categories: ["Actions", "Forms"],
  items: [
    { name: "button", title: "Button", category: "Actions", lead: "Starts an action.", code: "# Button\ncode\n", design: "# Button: design\n" },
    { name: "checkbox", title: "Checkbox", category: "Forms", lead: "Selects options.", code: "# Checkbox\ncode\n", design: "# Checkbox: design\n" },
  ],
  patterns: [
    { name: "stat-tiles", kind: "block", title: "Stat tiles", intent: "A row of headline numbers.", markdown: "# Stat tiles\nskeleton\n" },
  ],
  tokens: { space: "# Tokens: space\n" },
  icons: { Check: '<svg layer-name="Check" viewBox="0 0 24 24"><path d="M1 1" fill="var(--ui-text-primary)"/></svg>' },
  iconsNotice: "griddy-icons, MIT License.",
  foundations: "## Foundations\n- Typeface: Aspekta (--ui-font-body), for all text\n",
};

test("the index opens by saying a design system applies, then lists by category", () => {
  const text = index(data);
  assert.match(text.split("\n")[0]!, /^A design system applies/);
  assert.match(text, /## Actions\n- button: Starts an action\./);
  assert.match(text, /tokens\/space/);
  assert.match(text, /## Patterns\n.*\n- patterns\/stat-tiles: A row of headline numbers\./);
});

test("the index puts the foundations straight after its opening line, even when filtered", () => {
  for (const text of [index(data), index(data, "select"), index(data, "zzz")]) {
    const [head, second] = text.split("\n\n");
    assert.match(head!, /typeface/);
    assert.match(second!, /^## Foundations\n- Typeface: Aspekta/);
  }
  const bare: ContextData = { categories: data.categories, items: data.items, tokens: data.tokens };
  assert.doesNotMatch(index(bare), /Foundations/);
});

test("the index filters by a word and says when nothing matches", () => {
  assert.doesNotMatch(index(data, "select"), /button/);
  assert.match(index(data, "select"), /checkbox/);
  assert.match(index(data, "zzz"), /No component matches "zzz"\. Compose it from these components; ui_get any of them:\nbutton, checkbox/);
  assert.doesNotMatch(index(data, "select"), /## Patterns/);
  const numbers = index(data, "headline");
  assert.match(numbers, /patterns\/stat-tiles/);
  assert.doesNotMatch(numbers, /No component matches/);
});

test("get returns the design view by default, the code view on request, and token groups", () => {
  assert.equal(get(data, ["button"]).text, "# Button: design\n");
  assert.equal(get(data, ["Checkbox"], "code").text, "# Checkbox\ncode\n");
  assert.equal(get(data, ["tokens/space"]).text, "# Tokens: space\n");
  assert.equal(get(data, ["patterns/stat-tiles"], "code").text, "# Stat tiles\nskeleton\n");
  assert.equal(get(data, ["patterns/nope"]).isError, true);
});

test("get names an unknown entry without failing the whole call", () => {
  const partial = get(data, ["button", "toggle"]);
  assert.equal(partial.isError, false);
  assert.match(partial.text, /"toggle" is not a Diorama UI component/);
  assert.equal(get(data, ["toggle"]).isError, true);
});

test("JSON-RPC: initialize, notifications, tools/list, tools/call, unknown method", () => {
  const init = handle({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-03-26" } }, data, "0.0.0") as { result: { protocolVersion: string } };
  assert.equal(init.result.protocolVersion, "2025-03-26");
  assert.equal(handle({ jsonrpc: "2.0", method: "notifications/initialized" }, data, "0.0.0"), null);
  const list = handle({ jsonrpc: "2.0", id: 2, method: "tools/list" }, data, "0.0.0") as { result: { tools: unknown[] } };
  assert.equal(list.result.tools.length, 2);
  const call = handle({ jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "ui_get", arguments: { names: "button" } } }, data, "0.0.0") as { result: { content: { text: string }[]; isError: boolean } };
  assert.equal(call.result.content[0]!.text, "# Button: design\n");
  assert.equal(call.result.isError, false);
  const missing = handle({ jsonrpc: "2.0", id: 4, method: "resources/list" }, data, "0.0.0") as { error: { code: number } };
  assert.equal(missing.error.code, -32601);
});

// The budgets in docs/agent-context-plan.md, Step 6. The definitions are paid
// on every request of every session that connects the server.
test("tool definitions stay under 300 tokens (1,200 characters)", () => {
  assert.ok(JSON.stringify(TOOLS).length <= 1200, `tool definitions are ${JSON.stringify(TOOLS).length} characters`);
});

test("the shipped data covers every view and stays inside its budgets", () => {
  const shipped = readContextData();
  assert.ok(shipped.items.length > 0);
  const bytes = (text: string) => new TextEncoder().encode(text).length;
  for (const item of shipped.items) {
    assert.ok(item.code.startsWith(`# ${item.title}\n`), `${item.name}: code view`);
    assert.ok(item.design.startsWith(`# ${item.title}: design\n`), `${item.name}: design view`);
    assert.ok(bytes(item.code) <= 3 * 1024, `${item.name}: code view is ${bytes(item.code)} B`);
    assert.ok(bytes(item.design) <= 3 * 1024 + 256, `${item.name}: design view is ${bytes(item.design)} B`);
  }
  for (const group of ["space", "control", "radius", "type"]) assert.ok(shipped.tokens[group], `tokens/${group}`);
  assert.ok(shipped.patterns?.length, "pattern records");
  for (const pattern of shipped.patterns ?? []) {
    assert.ok(pattern.markdown.startsWith(`# ${pattern.title}`), `${pattern.name}: record`);
    assert.ok(bytes(pattern.markdown) <= 4 * 1024, `${pattern.name}: record is ${bytes(pattern.markdown)} B`);
  }
});

test("the index tells a design tool to skip its own mood and palette brief", () => {
  assert.match(index(data).split("\n\n")[0]!, /skip any mood, palette or type brief/);
});

test("get returns an icon's SVG by name, in any case, and lists the icons", () => {
  const one = get(data, ["icons/check"]);
  assert.equal(one.isError, false);
  assert.match(one.text, /^# Icon: Check\n/);
  assert.match(one.text, /<svg layer-name="Check" viewBox="0 0 24 24">/);
  const list = get(data, ["icons"]);
  assert.match(list.text, /Check/);
  assert.match(list.text, /MIT License/);
  assert.equal(get(data, ["icons/nope"]).isError, true);
});

test("the shipped data has an SVG for every icon a design view names", () => {
  const shipped = readContextData();
  for (const item of shipped.items) {
    for (const [, name] of item.design.matchAll(/icons\/([A-Z]\w*)/g)) assert.ok(shipped.icons?.[name!], `${item.name} names icons/${name}`);
  }
});
