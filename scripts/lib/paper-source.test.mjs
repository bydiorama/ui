// Probes for the Paper source rules (scripts/lib/paper-source.mjs, ADR 0034).
// Run: node --test scripts/lib/paper-source.test.mjs

import assert from "node:assert/strict";
import { test } from "node:test";
import { stripComments } from "./classes.mjs";
import { hashSource, isUnedited, lintLock, lintPaperSource, paperSources, publishSource } from "./paper-source.mjs";
import { paperToken, readTokens } from "./paper-tokens.mjs";

const tokens = readTokens();
const typeOf = (name) => paperToken(name, tokens)?.type ?? null;

const CHIP = `import Dot from './dot.paper.tsx';

const COLOR = { light: 'var(--ui-border-subtle)', dark: 'var(--ui-dark-border-subtle)' };

export default function Chip({
  children = 'Draft',
  size = 'md',
  icon,
}: {
  /** @label Label */
  children?: string;
  size?: 'md' | 'sm';
  icon?: JSX.Element;
}) {
  return (
    <span layer-name="Chip" style={{ padding: 'var(--ui-space-sm)', border: '1px solid ' + COLOR.light }}>
      {icon}
      <Dot />
      <span layer-name="Label" style={{ fontSize: 'var(--ui-text-label-sm)' }}>{children}</span>
      <svg layer-name="Mark" stroke={COLOR.dark}><path d="M0 0h1" /></svg>
    </span>
  );
}
`;

/** CHIP with one edit, and the messages it earns. */
function lintWith(from, to) {
  assert.ok(CHIP.includes(from), `the fixture has no ${from}`);
  return lintPaperSource(CHIP.replace(from, to), typeOf);
}

test("a source that follows the rules passes", () => {
  assert.deepEqual(lintPaperSource(CHIP, typeOf), []);
});

test("a media colour needs no dark twin, because it has one value", () => {
  assert.deepEqual(lintWith("const COLOR =", "const OVER_MEDIA = { ink: 'var(--ui-text-on-media)', fill: 'var(--ui-bg-media)' };\nconst COLOR ="), []);
});

test("a typed colour passes where its line says it is data", () => {
  assert.deepEqual(lintWith("const COLOR =", "const RED = '#FF0000'; // data: where the hue starts\nconst COLOR ="), []);
  assert.match(lintWith("const COLOR =", "const RED = '#FF0000'; // data:\nconst COLOR =")[0], /use a token/);
});

test("markup inside a data URL is not a layer", () => {
  assert.deepEqual(lintWith("const COLOR =", "const PICTURE = 'data:image/svg+xml,' + encodeURIComponent('<svg width=\"9\"><g/></svg>');\nconst COLOR ="), []);
});

test("each rule fails on the mistake it names", () => {
  const probes = [
    ["a gradient stopped in pixels", "const COLOR =", "const STOP = 'color-mix(in srgb, var(--ui-bg-media) 72%, transparent) 48px';\nconst COLOR =", /stops in pixels/],
    ["a radius divided with a slash", "const COLOR =", "const AROUND = 'calc(var(--ui-radius-md) + var(--ui-space-sm) / 2)';\nconst COLOR =", /slash in a radius/],
    ["a class", 'layer-name="Chip" style', 'layer-name="Chip" className="p-sm" style', /no classes/],
    ["a handler", 'layer-name="Chip" style', 'layer-name="Chip" onClick={go} style', /no event handlers/],
    ["a hook", "  return (\n", "  const [open] = useState(false);\n  return (\n", /no hooks/],
    ["a package import", "import Dot from './dot.paper.tsx';", "import { Plus } from 'griddy-icons';", /other components only/],
    ["an import of the real component", "'./dot.paper.tsx'", "'./dot.tsx'", /other components only/],
    ["a typed colour", "'var(--ui-border-subtle)'", "'#DAD4CE'", /use a token/],
    ["light-dark()", "'var(--ui-border-subtle)'", "'light-dark(white, black)'", /light side/],
    ["a variable on the root", "style={{ padding", "style={{ '--ui-bg-base': 'red', padding", /does not reach its children/],
    ["a token name in parts", "'var(--ui-space-sm)'", "'var(--ui-space-' + size + ')'", /write each name whole/],
    ["a template", "'var(--ui-space-sm)'", "`var(--ui-space-sm)`", /no strings from templates/],
    ["a token that does not exist", "--ui-space-sm", "--ui-space-small", /not a token Paper can hold/],
    ["a token with no Paper type", "--ui-space-sm", "--ui-shadow-sm", /not a token Paper can hold/],
    ["a stroke token as a border width", "'1px solid '", "'var(--ui-stroke-default) solid '", /width is a token/],
    ["a stroke token through a constant", "const COLOR =", "const EDGE = 'var(--ui-stroke-hairline)';\nconst COLOR =", /width is a token/],
    ["a spacing token as a border width", "'1px solid '", "'var(--ui-space-xs) solid '", /border: --ui-space-xs is a spacing/],
    ["a spacing token as a ring width", "border: '1px solid '", "boxShadow: 'inset 0 0 0 var(--ui-space-xs) '", /boxShadow: --ui-space-xs is a spacing/],
    ["a colour with no dark twin", "'var(--ui-dark-border-subtle)'", "'transparent'", /--ui-dark-border-subtle is never used/],
    ["a dark colour with no light twin", "light: 'var(--ui-border-subtle)'", "light: 'transparent'", /--ui-border-subtle is never used/],
    ["a value prop with no default", "size = 'md',", "size,", /size: a value prop needs a default/],
    ["no default content", "children = 'Draft',", "children,", /children: the main content needs a default/],
    ["a required prop", "size?: 'md'", "size: 'md'", /size: every prop is optional/],
    ["a named prop type", "size?: 'md' | 'sm';", "size?: Size;", /size: Size is not a type/],
    ["a prop with no type", "  icon?: JSX.Element;\n", "", /the props and their types differ/],
    ["rest props", "  icon,\n}", "  icon,\n  ...rest\n}", /no rest props/],
    ["a second export", "const COLOR", "export const COLOR", /export exactly one thing/],
    ["an unnamed layer", '<span layer-name="Label"', "<span", /<span>: give it a layer-name/],
  ];
  for (const [what, from, to, expected] of probes) {
    const errors = lintWith(from, to);
    assert.ok(errors.some((error) => expected.test(error)), `${what}: ${JSON.stringify(errors)}`);
  }
});

test("a list slot is read as Paper hands it over, null once it is emptied", () => {
  const listed = (body) => lintPaperSource(CHIP.replace("icon?: JSX.Element;", "icon?: JSX.Element[];").replace("  return (\n", `  ${body}\n  return (\n`), typeOf);
  assert.match(listed("const count = icon.length;")[0], /emptied slot as null/);
  assert.deepEqual(listed("const count = (icon ?? []).length;"), []);
});

test("a comment may name what the code may not", () => {
  assert.deepEqual(lintWith("const COLOR", "// In code the className p-sm does this, and onClick runs.\nconst COLOR"), []);
});

test("publishing points imports at the file's component IDs, and refuses one it does not have", () => {
  assert.match(publishSource(CHIP, { dot: "Ca7" }), /^import Dot from 'paper:components\/Ca7';$/m);
  assert.throws(() => publishSource(CHIP, {}), /dot has no component ID/);
});

test("publishing keeps the IDs Paper gave each element, wherever the element moved to", () => {
  const first = publishSource(CHIP, { dot: "Ca7" });
  const current = first
    .replace('<span layer-name="Chip"', '<span $id="a" layer-name="Chip"')
    .replace("<Dot />", '<Dot $id="b" />')
    .replace('<span layer-name="Label"', '<span $id="c" layer-name="Label"')
    .replace("<path d", '<path $id="d" d');
  assert.ok(isUnedited(current, first));
  const moved = CHIP.replace("      <Dot />\n", "").replace("    </span>\n  );", "      <Dot />\n      <b layer-name=\"New\" />\n    </span>\n  );");
  const next = publishSource(moved, { dot: "Ca7" }, current);
  for (const element of ['<span $id="a" layer-name="Chip"', '<Dot $id="b" />', '<span $id="c" layer-name="Label"', '<path $id="d" d', '<b layer-name="New" />']) {
    assert.ok(next.includes(element), element);
  }
});

test("an edit made in Paper is noticed", () => {
  const pushed = publishSource(CHIP, { dot: "Ca7" });
  assert.ok(!isUnedited(pushed.replace("1px solid", "2px solid"), pushed));
});

test("the lock fails on a changed source, a missing source and an unpublished dependency", () => {
  const sources = [{ name: "chip", text: CHIP }, { name: "dot", text: "dot" }];
  const lock = (components) => ({ files: [{ name: "Library", components }] });
  const chip = { id: "Ca1", hash: hashSource(CHIP) };
  const dot = { id: "Ca2", hash: hashSource("dot") };
  assert.deepEqual(lintLock(lock({}), sources), []);
  assert.deepEqual(lintLock(lock({ chip, dot }), sources), []);
  assert.match(lintLock(lock({ chip: { ...chip, hash: "old" }, dot }), sources).join(), /chip changed since it was pushed/);
  assert.match(lintLock(lock({ gone: chip }), sources).join(), /gone is published but has no source/);
  assert.match(lintLock(lock({ chip }), sources).join(), /chip renders dot, which is not published there/);
});

test("tokens are typed the way Paper stores them", () => {
  const pick = (name) => {
    const token = paperToken(name, tokens);
    return token && `${token.type} ${token.value}`;
  };
  assert.equal(pick("--ui-text-label-md-tracking"), "letterSpacing -0.02em");
  assert.equal(pick("--ui-tracking-tight"), "letterSpacing -0.02em");
  assert.equal(pick("--ui-text-label-md-leading"), "lineHeight 130%");
  assert.equal(pick("--ui-control-radius-md"), "radius 8px");
  assert.equal(pick("--ui-bg-base"), "color #FFFFFF");
  assert.equal(pick("--ui-dark-bg-base"), "color #171411");
  assert.equal(pick("--ui-dark-space-sm"), null);
  assert.equal(pick("--ui-shadow-sm"), null);
});

test("Paper can hold every token the sources name", () => {
  const sources = paperSources();
  assert.ok(sources.length >= 4);
  for (const { name, text } of sources) {
    for (const token of stripComments(text).match(/--ui-[\w-]+/g)) assert.ok(paperToken(token, tokens), `${name}: ${token}`);
  }
});
