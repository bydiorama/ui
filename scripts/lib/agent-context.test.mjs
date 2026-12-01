import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { colourRoleLines, designView, firstSentences, foundations, readTheme, tokenReference, unknownStateTokens } from "./agent-context.mjs";
import { ROOT } from "./manifest.mjs";

const theme = css => readTheme(`@theme inline {}\n:root {\n${css}\n}`);

test("foundations name the typeface and each scale, with values and token names", () => {
  const text = foundations(theme(`
    --ui-font-body: "Aspekta", ui-sans-serif, sans-serif;
    --ui-control-sm-height: 24px; --ui-control-md-height: 32px; --ui-control-lg-height: 44px;
    --ui-radius-sm: 4px; --ui-radius-full: 999px;
    --ui-space-xs: 4px; --ui-space-sm: calc(var(--ui-space-xs) * 2);
  `));
  assert.match(text, /^## Foundations\n/);
  assert.match(text, /- Typeface: Aspekta \(--ui-font-body\)/);
  assert.match(text, /- Controls \(buttons, toggles\): 24, 32, 44px \(--ui-control-\{sm,md,lg\}-height\)/);
  assert.match(text, /- Radius: 4, 999px \(--ui-radius-\{sm,full\}\)/);
  assert.doesNotMatch(text, /Fields|Stroke|Type sizes/);
});

test("type sizes take the largest end of a fluid role and skip weights and leading", () => {
  const text = foundations(theme(`
    --ui-text-title-lg: clamp(17.28px, 2vw, 24px);
    --ui-text-title-lg-weight: 500;
    --ui-text-body-md: 14px;
    --ui-text-body-md-leading: 1.35;
    --ui-text-caption: 12px;
    --ui-text-primary: #1d1b19;
  `));
  const line = text.split("\n").find(entry => entry.startsWith("- Type sizes"));
  assert.ok(line, text);
  assert.match(line, /: 24, 14, 12px /);
});

test("theme zero's foundations stay short enough to open every index", () => {
  const text = foundations(readTheme(readFileSync(join(ROOT, "registry/themes/theme-zero/theme-zero.css"), "utf8")));
  assert.match(text, /Typeface: Aspekta/);
  assert.match(text, /Type sizes: 48, 32, 24, 20, 16, 14, 13, 12px/);
  // 877 after round 1 of the evals added the field pairing, nested radii and
  // icons; the cap keeps it from growing without a reason.
  assert.ok(text.length < 950, `${text.length} characters`);
});

test("colour role lines name the family, its tokens, its job, what it is not for and the ink", () => {
  const [line] = colourRoleLines([{ name: "Status", tokens: ["--ui-intent-*"], use: "Status only", notFor: "a checked control", pairs: [["--ui-intent-success-bg", "--ui-intent-success-fg"]] }]);
  assert.equal(line, "- Status (--ui-intent-*): Status only. Not for a checked control. Ink: --ui-intent-success-fg on --ui-intent-success-bg.");
  const [summed] = colourRoleLines([{ name: "Status", tokens: ["--ui-intent-*"], use: "Status only", ink: "each -fg on its -bg", pairs: [["--ui-intent-success-bg", "--ui-intent-success-fg"]] }]);
  assert.match(summed, /Ink: each -fg on its -bg\.$/);
});

test("the token reference opens with the foundations and then every group", () => {
  const css = readFileSync(join(ROOT, "registry/themes/theme-zero/theme-zero.css"), "utf8");
  const text = tokenReference(readTheme(css), [{ name: "Accent", tokens: ["--ui-bg-accent*"], use: "The one accent" }]);
  assert.match(text, /^# Diorama UI tokens\n/);
  assert.ok(text.indexOf("## Foundations") < text.indexOf("# Every token, by group"));
  assert.match(text, /- Accent \(--ui-bg-accent\*\): The one accent\./);
  assert.match(text, /\n## space\n\n- --ui-space-xs: 4px/);
  assert.doesNotMatch(text, /# Tokens: /);
});

test("a button pairs with a field one size under, and beside it only at a shared height", () => {
  const text = foundations(theme(`
    --ui-control-sm-height: 24px; --ui-control-md-height: 32px; --ui-control-lg-height: 44px;
    --ui-field-sm-height: 32px; --ui-field-md-height: 40px; --ui-field-lg-height: 48px;
    --ui-radius-sm: 4px;
  `));
  assert.match(text, /one size under: 32 in 48, 24 in 40, 24 in 32px\. Beside a field only where the heights match \(32px\)/);
  assert.match(text, /- Radius: 4px \(--ui-radius-\{sm\}\); a corner inside another/);
  assert.match(text, /- Icons: griddy-icons glyphs, never drawn by hand; 16px/);
});

test("first sentences keep whole sentences and never cut a word", () => {
  const note = "min-h-6 for the target floor. Enclosed is flex-1, with its radius derived from the track radius minus padding and stroke, so brand corners remain concentric. Ghost sizes to its label.";
  assert.equal(firstSentences(note, 1000), note);
  assert.equal(firstSentences(note, 40), "min-h-6 for the target floor.");
  assert.equal(firstSentences(note, 160), "min-h-6 for the target floor. Enclosed is flex-1, with its radius derived from the track radius minus padding and stroke, so brand corners remain concentric.");
  assert.equal(firstSentences("One long first sentence that runs past the limit with no stop", 10), "One long first sentence that runs past the limit with no stop");
  assert.equal(firstSentences("Stroke 1.5px. Then more.", 14), "Stroke 1.5px.");
});

test("the design view draws authored states before the value lists, and keeps them when notes go", () => {
  const used = { size: new Map(), radius: new Map([["--ui-radius-sm", "4px"]]), type: new Map(), stroke: new Map(), colour: new Map([["--ui-bg-accent", ""]]), elevation: new Map() };
  const item = { title: "Checkbox", lead: "Selects.", docs: {
    anatomy: [{ part: "control", notes: "x".repeat(4000) }],
    states: [{ state: "unchecked", draw: "--ui-border-control edge" }, { state: "checked", draw: "--ui-bg-accent fill" }],
  } };
  const view = designView(item, used);
  assert.match(view, /## States\n\n- unchecked: --ui-border-control edge\n- checked: --ui-bg-accent fill/);
  assert.ok(view.indexOf("## States") < view.indexOf("## Radius"));
  assert.match(view, /- control\n/, "the oversized note gave way");
});

test("unknown state tokens are the --ui names a theme does not define", () => {
  const known = theme("--ui-bg-accent: #9edbf3; --ui-border-control: #98918a;");
  assert.deepEqual(unknownStateTokens([{ state: "checked", draw: "--ui-bg-accent fill, --ui-text-on-acent glyph" }], known), ["--ui-text-on-acent"]);
  assert.deepEqual(unknownStateTokens(undefined, known), []);
});
