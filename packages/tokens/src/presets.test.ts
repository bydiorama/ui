import test from "node:test";
import assert from "node:assert/strict";

import { PRESETS, presetSeed, resolvePreset, type PresetName } from "./presets.ts";
import { resolveThemePair } from "./resolve.ts";
import { validateSeed } from "./seed.ts";
import { resolveZeroPairOptions, THEME_ZERO } from "./themes/zero.ts";

const names = Object.keys(PRESETS) as PresetName[];

test("every preset is a valid seed that resolves with no error issue", () => {
  for (const name of names) {
    assert.deepEqual(validateSeed(PRESETS[name].seed).filter((issue) => issue.severity === "error"), [], name);
    assert.deepEqual(resolvePreset(name).issues.filter((issue) => issue.severity !== "info"), [], name);
  }
});

test("Zero unchanged resolves through its authored map, as theme-zero.css does", () => {
  assert.deepEqual(resolvePreset("zero"), resolveThemePair(THEME_ZERO, resolveZeroPairOptions));
  assert.deepEqual(resolvePreset("zero", {}), resolveThemePair(THEME_ZERO, resolveZeroPairOptions));
});

test("changes lay over a preset field by field and keep what they do not name", () => {
  const seed = presetSeed("hockney", { colors: { accent: "#0F766E" }, shape: { radiusPx: { md: 10 } }, chrome: { navStyle: "tinted" } });
  assert.equal(seed.colors.accent, "#0F766E");
  assert.equal(seed.colors.surface, PRESETS.hockney.seed.colors.surface);
  assert.equal(seed.shape?.controlShape, "full");
  assert.deepEqual(seed.shape?.radiusPx, { ...PRESETS.hockney.seed.shape.radiusPx, md: 10 });
  assert.equal(seed.chrome?.navStyle, "tinted");
  assert.equal(seed.dark?.accent, PRESETS.hockney.seed.dark.accent, "a light accent change leaves the authored dark one");
});

test("a changed Zero is resolved as a seed, not through the authored map", () => {
  const changed = resolvePreset("zero", { colors: { accent: "#C2410C" } });
  assert.equal(changed.light["--ui-bg-accent"]?.toLowerCase(), "#c2410c");
});
