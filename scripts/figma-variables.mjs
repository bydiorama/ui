#!/usr/bin/env node
// Figma variables and styles, generated from the DTCG files (ADR 0032): Figma
// is a view of the tokens, so every name, value, scope, description and code
// syntax comes from packages/tokens/dtcg/theme-zero/, never from typing in
// Figma. The output is the data a `use_figma` script applies; the script that
// applies it is plain Plugin API and holds no values of its own.
//
//   node scripts/figma-variables.mjs colour     the Colour collection (Light, Dark)
//   node scripts/figma-variables.mjs base       the Base collection (one mode)
//   node scripts/figma-variables.mjs styles     text, effect and paint styles
//   node scripts/figma-variables.mjs summary    counts, and what Figma cannot hold
//   node scripts/figma-variables.mjs script colour|base|styles
//                                               a complete use_figma script for that part
//
// A variable's name is its DTCG path with `/` (`color/bg/bg-accent`), so the
// three files and Figma name a token the same way; its WEB code syntax is the
// CSS variable, `var(--ui-bg-accent)`.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT } from "./lib/manifest.mjs";

const DIR = join(ROOT, "packages/tokens/dtcg/theme-zero");
const read = (file) => JSON.parse(readFileSync(join(DIR, file), "utf8"));

/** Every token in a DTCG file as [path, token]. */
function flatten(node, path = [], out = []) {
  for (const [key, value] of Object.entries(node)) {
    if (key.startsWith("$") || !value || typeof value !== "object") continue;
    if ("$value" in value) out.push([[...path, key], value]);
    else flatten(value, [...path, key], out);
  }
  return out;
}

const css = (token) => token.$extensions?.["bydiorama.ui"]?.css;
const rgba = (c) => ({ r: c.components[0], g: c.components[1], b: c.components[2], a: c.alpha ?? 1 });
const px = (d) => (d.unit === "rem" ? d.value * 16 : d.value);
const ref = (value) => (typeof value === "string" && value.startsWith("{") ? value.slice(1, -1).split(".") : null);

/** Which property pickers offer a colour: by what its name says it paints. */
function colourScopes(path) {
  const [, group, leaf] = path;
  if (group === "data") return ["ALL_FILLS", "STROKE_COLOR"];
  if (group === "focus" || leaf === "border-focus") return ["STROKE_COLOR", "EFFECT_COLOR"];
  if (group === "border" || /-border$/.test(leaf)) return ["STROKE_COLOR"];
  if (group === "text" || /-(fg|ink|ink-muted|ink-disabled)$/.test(leaf) || leaf === "nav-active-ink") return ["TEXT_FILL", "SHAPE_FILL"];
  return ["FRAME_FILL", "SHAPE_FILL"];
}

/** Which property pickers offer a base token, or [] to hide it from them. */
function baseScopes(path, type) {
  const [group, leaf] = path;
  if (type === "fontFamily") return ["FONT_FAMILY"];
  if (type === "fontWeight") return ["FONT_WEIGHT"];
  if (type !== "dimension") return []; // durations, z, scales, unitless leading
  if (group === "type") return /-tracking$/.test(leaf) ? ["LETTER_SPACING"] : ["FONT_SIZE"];
  if (group === "space") return ["GAP"];
  if (group === "radius") return ["CORNER_RADIUS"];
  if (group === "stroke" || leaf === "focus-ring-width") return ["STROKE_FLOAT"];
  if (/-inset$|-block-inset$|field-shape-end/.test(leaf) || leaf === "section-gap" || leaf === "focus-ring-offset") return ["GAP"];
  return ["WIDTH_HEIGHT"];
}

const base = flatten(read("base.tokens.json"));
const light = flatten(read("light.tokens.json"));
const dark = new Map(flatten(read("dark.tokens.json")).map(([path, token]) => [path.join("."), token]));
const omitted = [];

export function colourCollection() {
  const variables = [];
  for (const [path, token] of light) {
    if (token.$type !== "color") continue;
    const night = dark.get(path.join("."));
    variables.push({
      name: path.join("/"),
      type: "COLOR",
      values: { Light: rgba(token.$value), Dark: rgba(night.$value) },
      scopes: colourScopes(path),
      css: css(token),
      ...(token.$description ? { description: token.$description } : {}),
    });
  }
  return { name: "Colour", modes: ["Light", "Dark"], variables };
}

export function baseCollection() {
  const variables = [];
  for (const [path, token] of base) {
    const { $type: type, $value: value } = token;
    let figmaType, resolved;
    const alias = ref(value);
    if (type === "dimension") { figmaType = "FLOAT"; resolved = alias ? { alias: alias.join("/") } : px(value); }
    else if (type === "number") { figmaType = "FLOAT"; resolved = alias ? { alias: alias.join("/") } : value; }
    else if (type === "fontWeight") { figmaType = "FLOAT"; resolved = alias ? { alias: alias.join("/") } : value; }
    else if (type === "duration") { figmaType = "FLOAT"; resolved = value.unit === "s" ? value.value * 1000 : value.value; }
    else if (type === "fontFamily") { figmaType = "STRING"; resolved = [value].flat()[0]; }
    else { if (type !== "typography") omitted.push(`${path.join(".")} (${type})`); continue; }
    const note = type === "duration" ? "Milliseconds." : type === "number" && path[1].includes("leading") ? "Unitless line-height multiplier." : "";
    const description = [token.$description, note].filter(Boolean).join(" ");
    variables.push({
      name: path.join("/"),
      type: figmaType,
      values: { Value: resolved },
      scopes: baseScopes(path, type),
      css: css(token),
      ...(description ? { description } : {}),
    });
  }
  return { name: "Base", modes: ["Value"], variables };
}

/** One DTCG shadow layer as a Figma effect. */
const effect = (layer) => ({
  type: layer.inset ? "INNER_SHADOW" : "DROP_SHADOW",
  color: rgba(layer.color),
  offset: { x: px(layer.offsetX), y: px(layer.offsetY) },
  radius: px(layer.blur),
  spread: px(layer.spread),
  visible: true,
  blendMode: "NORMAL",
});

export function styles() {
  const byPath = new Map(base.map(([path, token]) => [path.join("."), token]));
  const resolve = (value) => { let v = value; while (ref(v)) v = byPath.get(ref(v).join(".")).$value; return v; };
  const text = [];
  for (const [path, token] of base) {
    if (token.$type !== "typography") continue;
    const v = token.$value;
    const size = px(resolve(v.fontSize));
    text.push({
      name: path[1],
      fontFamily: [resolve(v.fontFamily)].flat()[0],
      fontWeight: resolve(v.fontWeight),
      fontSize: size,
      lineHeight: Math.round(resolve(v.lineHeight) * size * 100) / 100,
      letterSpacing: px(resolve(v.letterSpacing)),
      bind: { fontFamily: ref(v.fontFamily).join("/"), fontSize: ref(v.fontSize).join("/"), fontWeight: ref(v.fontWeight).join("/"), letterSpacing: ref(v.letterSpacing).join("/") },
      css: token.$extensions?.["bydiorama.ui"]?.typeRole,
    });
  }
  const effects = [], paints = [];
  for (const [scheme, tokens] of [["Light", light], ["Dark", [...dark].map(([p, t]) => [p.split("."), t])]]) {
    for (const [path, token] of tokens) {
      if (token.$type === "shadow") effects.push({ name: `${scheme}/${path.at(-1)}`, effects: [token.$value].flat().map(effect), css: css(token) });
      if (token.$type === "gradient") paints.push({
        name: `${scheme}/${path.at(-1)}`,
        stops: token.$value.map((s) => ({ position: s.position, color: rgba(s.color) })),
        // DTCG gradients carry no angle; the CSS value kept in $extensions does.
        angle: Number(/(-?[\d.]+)deg/.exec(token.$extensions?.["bydiorama.ui"]?.value ?? "")?.[1] ?? 180),
        css: css(token),
      });
    }
  }
  return { text, effects, paints };
}

/** `#rrggbbaa` from a Figma RGBA, the compact form the apply script reads. */
const hex8 = ({ r, g, b, a }) => "#" + [r, g, b, a].map((c) => Math.round(c * 255).toString(16).padStart(2, "0")).join("");

/**
 * A complete `use_figma` script for one part: compact rows plus the Plugin API
 * that applies them. Idempotent: a collection, variable or style that already
 * exists by name is updated in place, never duplicated.
 */
export function figmaScript(part) {
  if (part === "colour" || part === "base") {
    const c = part === "colour" ? colourCollection() : baseCollection();
    const scopes = [...new Set(c.variables.map((v) => v.scopes.join(",")))];
    const rows = c.variables.map((v) => [
      v.name, v.type[0],
      ...c.modes.map((m) => { const x = v.values[m]; return v.type === "COLOR" ? hex8(x) : x; }),
      scopes.indexOf(v.scopes.join(",")), v.css, v.description ?? "",
    ]);
    return `const MODES=${JSON.stringify(c.modes)};const SCOPES=${JSON.stringify(scopes.map((s) => (s ? s.split(",") : [])))};
const ROWS=${JSON.stringify(rows)};
const T={C:"COLOR",F:"FLOAT",S:"STRING"};
const rgba=h=>({r:parseInt(h.slice(1,3),16)/255,g:parseInt(h.slice(3,5),16)/255,b:parseInt(h.slice(5,7),16)/255,a:parseInt(h.slice(7,9),16)/255});
const cols=await figma.variables.getLocalVariableCollectionsAsync();
let col=cols.find(c=>c.name===${JSON.stringify(c.name)});
if(!col){col=figma.variables.createVariableCollection(${JSON.stringify(c.name)});}
col.renameMode(col.modes[0].modeId,MODES[0]);
for(const m of MODES.slice(1)){if(!col.modes.find(x=>x.name===m))col.addMode(m);}
const modeId=Object.fromEntries(col.modes.map(m=>[m.name,m.modeId]));
const all=await figma.variables.getLocalVariablesAsync();
const byName=new Map(all.map(v=>[v.name,v]));
const mine=new Map(all.filter(v=>v.variableCollectionId===col.id).map(v=>[v.name,v]));
const aliases=[];let created=0,updated=0;
for(const [name,t,...rest] of ROWS){
  const vals=rest.slice(0,MODES.length);const [scope,css,desc]=rest.slice(MODES.length);
  let v=mine.get(name);
  if(!v){v=figma.variables.createVariable(name,col,T[t]);created++;}else updated++;
  byName.set(name,v);
  v.scopes=SCOPES[scope];v.description=desc;v.setVariableCodeSyntax("WEB","var("+css+")");
  MODES.forEach((m,i)=>{const x=vals[i];
    if(x&&typeof x==="object"&&x.alias)aliases.push([v,modeId[m],x.alias]);
    else v.setValueForMode(modeId[m],t==="C"?rgba(x):x);});
}
const missing=[];
for(const [v,m,target] of aliases){const to=byName.get(target);if(!to){missing.push(v.name+" -> "+target);continue;}
  v.setValueForMode(m,figma.variables.createVariableAlias(to));}
return {collectionId:col.id,modes:col.modes.map(m=>m.name),created,updated,aliases:aliases.length,missing,total:col.variableIds.length};`;
  }
  if (part === "styles") {
    const { effects, paints } = styles();
    const e = effects.map((x) => [x.name, x.css, x.effects.map((f) => [f.type[0], hex8(f.color), f.offset.x, f.offset.y, f.radius, f.spread])]);
    // A CSS angle as Figma's gradientTransform: 90deg runs left to right, and
    // the transform maps the node's unit square onto the gradient axis.
    const transform = (deg) => {
      const a = ((deg - 90) * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
      const r = (n) => Math.round(n * 1e4) / 1e4;
      return [[r(c), r(s), r(0.5 - 0.5 * c - 0.5 * s)], [r(-s), r(c), r(0.5 + 0.5 * s - 0.5 * c)]];
    };
    const g = paints.map((x) => [x.name, x.css, x.angle, transform(x.angle), x.stops.map((s) => [s.position, hex8(s.color)])]);
    return `const E=${JSON.stringify(e)};const G=${JSON.stringify(g)};
const rgba=h=>({r:parseInt(h.slice(1,3),16)/255,g:parseInt(h.slice(3,5),16)/255,b:parseInt(h.slice(5,7),16)/255,a:parseInt(h.slice(7,9),16)/255});
const es=await figma.getLocalEffectStylesAsync();const ps=await figma.getLocalPaintStylesAsync();
const ids=[];
for(const [name,css,layers] of E){let s=es.find(x=>x.name===name)||figma.createEffectStyle();s.name=name;s.description="var("+css+")";
  s.effects=layers.map(([t,c,x,y,r,sp])=>({type:t==="I"?"INNER_SHADOW":"DROP_SHADOW",color:rgba(c),offset:{x,y},radius:r,spread:sp,visible:true,blendMode:"NORMAL"}));ids.push(s.id);}
for(const [name,css,deg,tf,stops] of G){let s=ps.find(x=>x.name===name)||figma.createPaintStyle();s.name=name;s.description="var("+css+"): linear, "+deg+"deg. The CSS interpolates in oklab; Figma blends in sRGB.";
  s.paints=[{type:"GRADIENT_LINEAR",gradientTransform:tf,gradientStops:stops.map(([p,c])=>({position:p,color:rgba(c)}))}];ids.push(s.id);}
return {effectStyles:E.length,paintStyles:G.length,ids};`;
  }
  throw new Error(`no script for ${part}`);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href && process.argv[2] === "script") {
  console.log(figmaScript(process.argv[3]));
} else if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const part = process.argv[2];
  const out = { colour: colourCollection, base: baseCollection, styles }[part];
  if (out) console.log(JSON.stringify(out()));
  else if (part === "summary") {
    const c = colourCollection(), b = baseCollection(), s = styles();
    console.log(JSON.stringify({ colour: c.variables.length, base: b.variables.length, text: s.text.length, effects: s.effects.length, paints: s.paints.length, notVariables: omitted }, null, 2));
  } else { console.error("usage: figma-variables.mjs colour | base | styles | summary"); process.exit(2); }
}
