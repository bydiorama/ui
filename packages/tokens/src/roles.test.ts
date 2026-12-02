import test from "node:test";
import assert from "node:assert/strict";

import { BRANDABLE_TOKENS, CONTRAST_PAIRS } from "./contract.ts";
import { COLOUR_ROLES, TYPE_ROLE_USE, colourDescription, colourRoleOf, expandGlob, isColourToken } from "./roles.ts";
import { TYPE_ROLES } from "./resolve.ts";

test("every colour token in the contract belongs to a family", () => {
  const colours = BRANDABLE_TOKENS.filter(isColourToken);
  assert.ok(colours.length > 80, `${colours.length} colour tokens`);
  const orphans = colours.filter((name) => !colourRoleOf(name));
  assert.deepEqual(orphans, []);
});

test("size and type tokens are not read as colours", () => {
  for (const name of ["--ui-text-caption", "--ui-text-body-md-weight", "--ui-radius-sm", "--ui-nav-width", "--ui-focus-ring-width"]) {
    assert.equal(isColourToken(name), false, name);
  }
});

test("the families catch the misuses the first eval runs showed", () => {
  assert.equal(colourRoleOf("--ui-intent-success-fg")?.name, "Status");
  assert.equal(colourRoleOf("--ui-data-cat-1-solid")?.name, "Data");
  assert.equal(colourRoleOf("--ui-bg-accent")?.name, "Accent");
  assert.equal(colourRoleOf("--ui-text-on-accent")?.name, "Accent");
  assert.equal(colourRoleOf("--ui-bg-accent-legible")?.name, "Accent");
  assert.equal(colourRoleOf("--ui-text-muted")?.name, "Text");
  assert.equal(colourRoleOf("--ui-bg-sunken")?.name, "Surface");
});

test("every pair is one the contrast audit measures, ink on fill", () => {
  const audited = new Set(CONTRAST_PAIRS.map(([ink, fill]) => `${ink} on ${fill}`));
  for (const role of COLOUR_ROLES) {
    for (const [fill, ink] of role.pairs ?? []) {
      assert.ok(audited.has(`${ink} on ${fill}`), `${role.name}: ${ink} on ${fill} is not in CONTRAST_PAIRS`);
      assert.equal(colourRoleOf(fill)?.name, role.name, `${fill} belongs to ${role.name}`);
    }
  }
});

test("each family's globs name only colour tokens of that family", () => {
  for (const role of COLOUR_ROLES) {
    for (const glob of role.tokens) {
      const names = expandGlob(glob, BRANDABLE_TOKENS).filter(isColourToken);
      assert.ok(names.length > 0, `${role.name}: ${glob} names no colour token`);
      for (const name of names) assert.equal(colourRoleOf(name)?.name, role.name, `${glob} → ${name}`);
    }
  }
});

test("every type role says what it is for, and every entry names a role", () => {
  assert.deepEqual(Object.keys(TYPE_ROLE_USE).sort(), Object.keys(TYPE_ROLES).sort());
});

test("a colour description names its family, its job and its pairs", () => {
  assert.equal(
    colourDescription("--ui-bg-accent"),
    "Accent. The one accent: primary button, checked checkbox and radio. -legible where it stands alone on a surface (switch track, progress fill, icon), as a mark and never as text: accent-coloured text is --ui-text-link; -subtle for a selected date or table row. Not for status or decoration. Text and icons on it: --ui-text-on-accent.",
  );
  assert.equal(colourDescription("--ui-radius-sm"), null);
});
