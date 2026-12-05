import test from "node:test";
import assert from "node:assert/strict";

import { ALIASES, TOOLS, createSession, get, handle, index, readContextData, type ContextData, type Session } from "./mcp.ts";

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
    assert.match(text.split("\n\n")[2]!, /^## Composition\n- Order a list by what the reader acts on next/);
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
  assert.match(partial.text, /"toggle" is called switch here: ui_get "switch"\./);
  assert.equal(get(data, ["toggle"]).isError, true);
  assert.match(get(data, ["sparkle"]).text, /"sparkle" is not a Diorama UI component/);
});

test("JSON-RPC: initialize, notifications, tools/list, tools/call, unknown method", () => {
  const init = handle({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-03-26" } }, data, "0.0.0") as { result: { protocolVersion: string } };
  assert.equal(init.result.protocolVersion, "2025-03-26");
  assert.equal(handle({ jsonrpc: "2.0", method: "notifications/initialized" }, data, "0.0.0"), null);
  const list = handle({ jsonrpc: "2.0", id: 2, method: "tools/list" }, data, "0.0.0") as { result: { tools: unknown[] } };
  assert.equal(list.result.tools.length, 3);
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

// The hero run kept Paper's capitals, accent-coloured word and glow: only the
// brief was said to give way (ui-evals, 2026-12-02-step-6.md, run 4).
test("the index says its rules win over a design tool's style advice, and names what that advice asks for", () => {
  const head = index(data).split("\n\n")[0]!;
  assert.match(head, /Where the tool's style advice differs, these rules win: labels and eyebrows in sentence case, emphasis by size and weight rather than an accent-coloured word, and a glow, gradient or shadow only where a component's or an effect's view draws one/);
});

// Haiku 5.5 typed every colour as the hex its token holds, and set the text
// in Inter: on the system by eye, bound to nothing (ui-evals,
// 2026-12-04-step-6-hero.md).
test("the index says to draw with token references, not the values they hold", () => {
  const head = index(data).split("\n\n")[0]!;
  assert.match(head, /Draw with references to the file's tokens, var\(--ui-text-primary\) and var\(--ui-font-body\), never the value one holds: a typed value looks the same and stops following the theme\./);
});

// A pattern measured its reference's heading near 78px and Inkling 2 Mini
// argued 48px against it 45 times; Haiku kept to 48px and added nothing in
// its place (ui-evals, 2026-12-04-step-6-hero.md).
test("the Composition section says a hero's headline is the largest type size and where its weight comes from instead", () => {
  const composition = index(data).split("\n\n").find((part) => part.startsWith("## Composition"))!;
  assert.match(composition, /- A hero's headline takes the largest type size, --ui-text-display-lg; a larger heading in a reference maps to it\. The hero stands out by what it shows instead: the product drawn large from its components, and one effect where the eye lands \(ink on the headline, sheen on the primary action\)\.$/);
});

// A homepage hero set its copy column to space-between at the product's
// height, which pushed a line of proof about 200px below the actions: the
// rule against spreading was read and the pin was not seen as one (ui-evals,
// 2026-12-05-homepage-heroes.md).
test("the Composition section says a column's last item is not pinned to the foot", () => {
  const composition = index(data).split("\n\n").find((part) => part.startsWith("## Composition"))!;
  assert.match(composition, /^- Let content end where it ends: do not stretch a column to the page's height, spread its items apart to fill it or pin its last item to the foot\.$/m);
});

test("the index finds a component by the word a model reaches for, and shows the words beside its name", () => {
  const aliased: ContextData = { ...data, items: [...data.items, { name: "badge", title: "Badge", category: "Display", lead: "Gives a status a name.", code: "", design: "" }], categories: [...data.categories, "Display"] };
  for (const word of ["chip", "Tag", "status label"]) assert.match(index(aliased, word), /## Display\n- badge \(chip, tag, status label\): Gives a status a name\./, word);
  assert.match(index(aliased, "zzz"), /ui_get any of them:\nbutton, checkbox, badge \(chip, tag, status label\)/);
  const shipped = readContextData();
  for (const name of Object.keys(ALIASES)) assert.ok(shipped.items.some((item) => item.name === name), `alias for "${name}", which is not an item`);
});

test("get returns an icon's SVG by name, in any case, and lists the icons", () => {
  const one = get(data, ["icons/check"]);
  assert.equal(one.isError, false);
  assert.match(one.text, /^# Icon: Check\n/);
  assert.match(one.text, /<svg layer-name="Check" viewBox="0 0 24 24">/);
  const list = get(data, ["icons"]);
  assert.match(list.text, /Check/);
  assert.match(list.text, /MIT License/);
  assert.match(list.text, /Fetch every glyph the drawing needs now, in one call/);
  assert.equal(get(data, ["icons/nope"]).isError, true);
});

// The Composition section said both, ten calls before a hero's product card
// listed done tasks first with a rule under every row (ui-evals, run 4).
test("the shipped Checkbox design view repeats the list rules where a list of checkboxes is drawn", () => {
  const checkbox = readContextData().items.find((item) => item.name === "checkbox")!;
  assert.match(checkbox.design, /## Avoid\n\n(?:- .*\n)*- Do not list checked rows above open ones, or draw a line between rows: in a list of checkboxes, open items come first and space separates the rows\./);
});

test("the shipped data has an SVG for every icon a design view names", () => {
  const shipped = readContextData();
  for (const item of shipped.items) {
    for (const [, name] of item.design.matchAll(/icons\/([A-Z]\w*)/g)) assert.ok(shipped.icons?.[name!], `${item.name} names icons/${name}`);
  }
});

const call = (session: Session, name: string, args: object) =>
  (handle({ jsonrpc: "2.0", id: 9, method: "tools/call", params: { name, arguments: args } }, session, "0.0.0") as { result: { content: { text: string }[]; isError: boolean } }).result;

test("themes lists every preset and says which theme answers use; themes/<name> gives the seed and its values", () => {
  const session = createSession(readContextData());
  const list = call(session, "ui_get", { names: ["themes"] }).content[0]!.text;
  for (const name of ["zero", "graphite", "hockney", "mono", "soft"]) assert.match(list, new RegExp(`^- ${name} \\(`, "m"));
  assert.match(list, /Answers now use theme zero\./);
  assert.match(list, /Aspekta sets all text\./);
  // A brief's words reach the seed fields that answer them.
  for (const field of [/typography\.fontDisplay/, /shape\.controlShape "full"/, /shape\.shadow/, /the sheen effect/]) assert.match(list, field);
  const hockney = call(session, "ui_get", { names: ["themes/Hockney"] }).content[0]!.text;
  assert.match(hockney, /"controlShape": "full"/);
  assert.match(hockney, /- --ui-control-radius-md: 999px/);
  assert.match(hockney, /theme --preset hockney --out/);
  assert.equal(call(session, "ui_get", { names: ["themes/nope"] }).isError, true);
});

// A shader can be drawn; whether it is, is the project's choice (the owner,
// 2026-12-05; ui-evals, 2026-12-05-homepage-heroes.md).
test("effects come from the shipped data: each says how to draw it, and a shader that drawing it is the project's choice", () => {
  const session = createSession(readContextData());
  assert.match(call(session, "ui_get", { names: ["effects"] }).content[0]!.text, /^- halo \(shader; on /m);
  assert.match(call(session, "ui_get", { names: ["effects/gradient"] }).content[0]!.text, /## Drawing\nDrawn or left out is the project's choice[^\n]*\n- One still frame[\s\S]*sweep: two big S-shaped forms[\s\S]*\n- Left out, draw the floor/);
  assert.match(call(session, "ui_get", { names: ["effects/glass"] }).content[0]!.text, /## Drawing\n- Only over a photo/);
});

test("ui_theme applies a preset for the session: foundations, tokens and design views take its values", () => {
  const session = createSession(readContextData());
  const before = call(session, "ui_get", { names: ["button"] }).content[0]!.text;
  assert.match(before, /radius 8px \(--ui-control-radius-md\)/);
  const applied = call(session, "ui_theme", { preset: "hockney" });
  assert.equal(applied.isError, false);
  assert.match(applied.content[0]!.text, /^Applied the hockney preset\./);
  assert.match(call(session, "ui_get", { names: ["button"] }).content[0]!.text, /radius 999px \(--ui-control-radius-md\)/);
  assert.match(call(session, "ui_index", {}).content[0]!.text, /- Radius: 6, 12, 20, 28, 36, 999px/);
  assert.match(call(session, "ui_get", { names: ["tokens/colour/bg"] }).content[0]!.text, /- --ui-bg-accent: #1672C4/);
  assert.match(call(session, "ui_get", { names: ["themes"] }).content[0]!.text, /Answers now use the hockney preset\./);
});

test("ui_theme lays seed changes over a preset, gives tokens or a seed, and rejects what it cannot resolve without changing the session", () => {
  const session = createSession(readContextData());
  const tokens = call(session, "ui_theme", { preset: "mono", seed: { colors: { accent: "#C2410C" } }, format: "tokens" }).content[0]!.text;
  const payload = JSON.parse(tokens.match(/```json\n(.*)\n```/s)![1]!) as { name: string; type: string; value: string }[];
  assert.deepEqual(payload.find((token) => token.name === "--ui-bg-accent"), { name: "--ui-bg-accent", type: "color", value: "#C2410C" });
  assert.deepEqual(payload.find((token) => token.name === "--ui-font-body"), { name: "--ui-font-body", type: "fontFamily", value: "\"Aspekta\"" });
  assert.deepEqual(payload.find((token) => token.name === "--ui-font-display"), { name: "--ui-font-display", type: "fontFamily", value: "\"Aspekta\"" });
  // The Accent role names it for accent-coloured text; a file without it got --ui-bg-accent-legible as text.
  assert.ok(payload.some((token) => token.name === "--ui-text-link" && token.type === "color"), "the link ink");
  assert.match(tokens, /Write every one, the fonts too/);
  assert.match(tokens, /Then draw with references, var\(--ui-bg-base\), never these values typed in\./);
  assert.ok(payload.every((token) => !token.value.includes("dark")), "light values only");
  // A display face set in the seed reaches the design tool as one family,
  // and the index's typeface line names it for headings.
  const faced = createSession(readContextData());
  const display = call(faced, "ui_theme", { preset: "zero", seed: { typography: { fontDisplay: "Example Display, serif" } }, format: "tokens" }).content[0]!.text;
  const faces = JSON.parse(display.match(/```json\n(.*)\n```/s)![1]!) as { name: string; value: string }[];
  assert.equal(faces.find((token) => token.name === "--ui-font-display")!.value, "\"Example Display\"");
  assert.match(call(faced, "ui_index", {}).content[0]!.text, /- Typeface: Aspekta \(--ui-font-body\) for text; Example Display \(--ui-font-display\) for headings in the display and title roles/);
  const seed = call(session, "ui_theme", { preset: "mono", seed: { colors: { accent: "#C2410C" } }, format: "seed" }).content[0]!.text;
  assert.match(seed, /"accent": "#C2410C"/);
  assert.match(seed, /theme --seed theme\/brand\.json --out/);

  for (const bad of [{ preset: "nope" }, { seed: { colour: {} } }, { seed: { colors: { accent: "blue-ish" } } }, { seed: [] }]) {
    const result = call(session, "ui_theme", bad);
    assert.equal(result.isError, true, JSON.stringify(bad));
  }
  assert.match(call(session, "ui_get", { names: ["tokens/colour/bg"] }).content[0]!.text, /- --ui-bg-accent: #C2410C/, "a rejected call leaves the last theme in place");
});

test("ui_theme takes a link colour apart from the accent: an ink primary with blue links", () => {
  const session = createSession(readContextData());
  assert.match(call(session, "ui_get", { names: ["themes"] }).content[0]!.text, /set colors\.accent to the ink and colors\.link/);
  const applied = call(session, "ui_theme", { preset: "mono", seed: { colors: { link: "#1672C4" }, dark: { link: "#5CB8F0" } } });
  assert.equal(applied.isError, false, applied.content[0]!.text);
  assert.match(call(session, "ui_get", { names: ["tokens/colour/bg"] }).content[0]!.text, /- --ui-bg-accent: #111111/);
  assert.match(call(session, "ui_get", { names: ["tokens/colour/text"] }).content[0]!.text, /- --ui-text-link: #0066b6 \(dark #5cb8f0\)/, "blue, floored at AA");
  assert.equal(call(session, "ui_theme", { preset: "mono", seed: { colors: { link: "bluish" } } }).isError, true);
  assert.equal(call(session, "ui_theme", { preset: "hockney", seed: { neutrals: "ink" } }).isError, false);
  assert.match(call(session, "ui_theme", { preset: "hockney", seed: { neutrals: "warm" } }).content[0]!.text, /neutrals: must be page or ink/);
});
