import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { foundations, readTheme } from "./agent-context.mjs";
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
  assert.ok(text.length < 800, `${text.length} characters`);
});
