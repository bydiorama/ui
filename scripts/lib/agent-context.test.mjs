import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { colourRoleLines, designView, firstSentences, foundations, iconSvg, isCodeOnly, readTheme, sizeRecords, sizeRows, tokenGroups, tokenReference, typeValue, unknownStateTokens } from "./agent-context.mjs";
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
  // icons; about 940 once the icons line said how to fetch a glyph (the
  // Inkling 2 Mini run). The cap keeps it from growing without a reason.
  assert.ok(text.length < 1000, `${text.length} characters`);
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
  assert.match(text, /- Icons: griddy-icons, never drawn by hand: `ui_get icons\/<Name>` gives the SVG to paste/);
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

test("a type role gives its line height with its size and weight", () => {
  const roles = theme("--ui-text-body-sm: 13px; --ui-text-body-sm-leading: 1.35; --ui-text-body-sm-weight: 500;");
  assert.equal(typeValue("--ui-text-body-sm", roles), "13px, line height 1.35, weight 500");
  assert.match(tokenGroups(roles).type, /- --ui-text-body-sm: 13px, line height 1\.35, weight 500/);
});

test("size records merge per step, skip icon-only records and records with other keys", () => {
  const records = sizeRecords(`
    const SIZE = { lg: "h-control-lg text-button-lg", sm: "h-control-sm" } as const;
    const SOFT_RADIUS = { lg: "rounded-md", sm: "rounded-sm" };
    const ICON_SIZE = { lg: "size-control-lg", sm: "size-control-sm" };
    const TONE = { sm: "bg-accent", danger: "bg-danger" };
  `);
  assert.deepEqual([...records.keys()], ["sm", "lg"]);
  assert.deepEqual(records.get("lg"), ["h-control-lg", "text-button-lg", "rounded-md"]);
});

test("size rows say what each value is for, mark the default, and report the tokens they cover", () => {
  const css = readTheme("@theme inline {\n  --spacing-control-sm: var(--ui-control-sm-height);\n  --radius-sm: var(--ui-radius-sm);\n}\n:root {\n  --ui-control-sm-height: 24px;\n  --ui-radius-sm: 4px;\n}");
  const { rows, covered } = sizeRows(new Map([["sm", ["h-control-sm", "rounded-sm"]]]), css, "sm");
  assert.deepEqual(rows, ["- sm (default): height 24px (--ui-control-sm-height); radius 4px (--ui-radius-sm)"]);
  assert.deepEqual([...covered], ["--ui-control-sm-height", "--ui-radius-sm"]);
  const view = designView({ title: "Button", lead: "Starts.", docs: {} }, { size: new Map([["--ui-control-sm-height", "24px"], ["--ui-space-xs", "4px"]]), radius: new Map(), type: new Map(), stroke: new Map(), colour: new Map(), elevation: new Map() }, undefined, { sizes: rows, covered });
  assert.match(view, /## Per size \(default density\)\n\n- sm \(default\)/);
  assert.match(view, /## Other sizes\n\n- --ui-space-xs: 4px/);
  assert.doesNotMatch(view, /- --ui-control-sm-height/);
});

test("the design view leaves code-only avoid entries to the code view and names its icons", () => {
  const item = { title: "Checkbox", lead: "Selects.", docs: { dont: [
    "Do not pass both isChecked and defaultIsChecked; the hook warns.",
    "Do not set indeterminate through a ref yourself.",
    "Do not render a checkbox without children.",
    "Do not rely on the box alone as the target.",
  ] } };
  const empty = { size: new Map(), radius: new Map(), type: new Map(), stroke: new Map(), colour: new Map(), elevation: new Map() };
  const view = designView(item, empty, undefined, { icons: ["Check", "Minus"] });
  assert.match(view, /## Avoid\n\n- Do not rely on the box alone as the target\.\n$/);
  assert.match(view, /icons\/Check, icons\/Minus: call ui_get/);
  assert.equal(isCodeOnly("Do not convey the current page by ink alone — aria-current is what is announced."), false);
  assert.equal(isCodeOnly("Do not use the `disabled` attribute for unavailable dates."), true);
});

test("an icon is SVG a design tool takes as it is: named layer, 24px viewBox, fill on each path", () => {
  const svg = iconSvg("Check", [{ d: "M1 1", fillRule: "evenodd", clipRule: "evenodd" }, { d: "M2 2" }]);
  assert.equal(svg, '<svg layer-name="Check" width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M1 1" fill-rule="evenodd" clip-rule="evenodd" fill="var(--ui-text-primary)"/><path d="M2 2" fill="var(--ui-text-primary)"/></svg>');
});
