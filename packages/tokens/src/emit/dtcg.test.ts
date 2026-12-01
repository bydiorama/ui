import test from "node:test";
import assert from "node:assert/strict";

import { BRANDABLE_TOKENS, SCHEME_ONLY_TOKENS } from "../contract.ts";
import { FIXED_TOKEN_VALUES } from "../base.ts";
import { resolveThemePair } from "../resolve.ts";
import { isColourToken } from "../roles.ts";
import { THEME_ZERO, ZERO_AUTHORED } from "../themes/zero.ts";
import { toDtcg } from "./dtcg.ts";

const out = toDtcg(resolveThemePair(THEME_ZERO, { authored: ZERO_AUTHORED }), { name: "theme-zero", title: "Diorama UI theme zero" });
const file = (name: string) => JSON.parse(out.files[name]!) as Record<string, unknown>;
const base = file("base.tokens.json"), light = file("light.tokens.json"), dark = file("dark.tokens.json");

type Token = { $type: string; $value: unknown; $description?: string; $extensions?: Record<string, { css: string; value?: string }> };

/** Every token in a file, by its dotted path. */
function tokens(root: Record<string, unknown>, prefix: string[] = [], into = new Map<string, Token>()) {
  for (const [key, value] of Object.entries(root)) {
    if (key.startsWith("$") || !value || typeof value !== "object") continue;
    const path = [...prefix, key];
    if ("$value" in value) into.set(path.join("."), value as Token);
    else tokens(value as Record<string, unknown>, path, into);
  }
  return into;
}

const baseTokens = tokens(base), lightTokens = tokens(light), darkTokens = tokens(dark);
const cssOf = (map: Map<string, Token>) => new Set([...map.values()].map((t) => t.$extensions?.["bydiorama.ui"]?.css));

test("every contract token is in a file or on the omitted list, and nothing else is omitted", () => {
  const all = new Set([...Object.keys(FIXED_TOKEN_VALUES), ...SCHEME_ONLY_TOKENS, ...BRANDABLE_TOKENS]);
  const emitted = new Set([...cssOf(baseTokens), ...cssOf(lightTokens)]);
  const omitted = out.omitted.map((o) => o.token);
  const missing = [...all].filter((name) => !emitted.has(name) && !omitted.includes(name));
  assert.deepEqual(missing, []);
  // Deliberate: each of these has no DTCG type. Adding one here is a decision.
  assert.deepEqual(omitted.sort(), [
    "--ui-ease-spring",
    "--ui-measure-dense",
    "--ui-measure-narrative",
    "--ui-measure-prose",
    "--ui-motion-choreographed",
    "--ui-motion-level",
    "--ui-tracking-normal",
    "--ui-tracking-tight",
  ]);
});

test("light and dark carry the same tokens, and no token is in both base and a scheme", () => {
  assert.deepEqual([...lightTokens.keys()].sort(), [...darkTokens.keys()].sort());
  const overlap = [...baseTokens.keys()].filter((path) => lightTokens.has(path));
  assert.deepEqual(overlap, []);
});

test("every colour, shadow and gradient is in the scheme files", () => {
  for (const [path, token] of baseTokens) {
    assert.ok(!["color", "shadow", "gradient"].includes(token.$type), `${path} is a ${token.$type} in base`);
  }
});

test("every reference resolves once base and a scheme are joined", () => {
  for (const scheme of [lightTokens, darkTokens]) {
    const joined = new Map([...baseTokens, ...scheme]);
    const refs = JSON.stringify([...joined.values()].map((t) => t.$value)).match(/\{[^{}"]+\}/g) ?? [];
    const dangling = refs.map((ref) => ref.slice(1, -1)).filter((path) => !joined.has(path));
    assert.deepEqual([...new Set(dangling)], []);
  }
});

test("names and values follow the 2025.10 format", () => {
  for (const [path, token] of [...baseTokens, ...lightTokens, ...darkTokens]) {
    for (const part of path.split(".")) assert.ok(!/^\$|[{}.]/.test(part), `${path}: invalid name`);
    const value = token.$value;
    if (typeof value === "string") {
      assert.match(value, /^\{[^{}]+\}$/, `${path}: a string value must be a reference`);
      continue;
    }
    if (token.$type === "color") {
      const c = value as { colorSpace: string; components: number[]; hex: string; alpha?: number };
      assert.equal(c.colorSpace, "srgb", path);
      assert.equal(c.components.length, 3, path);
      assert.ok(c.components.every((n) => n >= 0 && n <= 1), path);
      assert.match(c.hex, /^#[0-9a-f]{6}$/, path);
      if (c.alpha !== undefined) assert.ok(c.alpha >= 0 && c.alpha < 1, path);
    }
    if (token.$type === "dimension") assert.equal((value as { unit: string }).unit, "px", path);
    if (token.$type === "duration") assert.match((value as { unit: string }).unit, /^m?s$/, path);
    if (token.$type === "cubicBezier") assert.equal((value as number[]).length, 4, path);
    if (token.$type === "fontWeight") assert.ok((value as number) >= 1 && (value as number) <= 1000, path);
  }
});

test("every colour says what it is for", () => {
  for (const [path, token] of lightTokens) {
    const css = token.$extensions?.["bydiorama.ui"]?.css ?? "";
    if (token.$type === "color" && isColourToken(css)) assert.ok(token.$description, `${path} has no description`);
  }
});

test("values: rem at 16px, a fluid size at its maximum, role tracking at the role's size", () => {
  const value = (path: string) => (baseTokens.get(path) ?? lightTokens.get(path))!.$value;
  assert.deepEqual(value("space.space-md"), { value: 12, unit: "px" });
  assert.deepEqual(value("type.text-title-lg"), { value: 24, unit: "px" });
  assert.deepEqual(value("type.text-body-md-tracking"), { value: -0.28, unit: "px" });
  assert.equal(value("space.space-stack-md"), "{space.space-lg}");
  assert.equal((value("color.border.border-subtle") as { hex: string }).hex, "#dad4ce");
  assert.equal((darkTokens.get("color.border.border-subtle")!.$value as { hex: string }).hex, "#302d2a");
  assert.equal(baseTokens.get("typography.body-md")!.$description, "Default body and list row text.");
});

test("the resolver joins the three files with scheme as a modifier", () => {
  const resolver = file("theme-zero.resolver.json") as {
    version: string;
    sets: { base: { sources: { $ref: string }[] } };
    modifiers: { scheme: { contexts: Record<string, { $ref: string }[]>; default: string } };
    resolutionOrder: { $ref: string }[];
  };
  assert.equal(resolver.version, "2025.10");
  const refs = [...resolver.sets.base.sources, ...Object.values(resolver.modifiers.scheme.contexts).flat()].map((s) => s.$ref);
  for (const ref of refs) assert.ok(ref in out.files, `${ref} is not an emitted file`);
  assert.deepEqual(Object.keys(resolver.modifiers.scheme.contexts), ["light", "dark"]);
  assert.equal(resolver.modifiers.scheme.default, "light");
  assert.deepEqual(resolver.resolutionOrder.map((r) => r.$ref), ["#/sets/base", "#/modifiers/scheme"]);
});
