#!/usr/bin/env node
// Do the links into the Paper library file open the sheet they claim to?
//
// A doc's `design` link is republished: the public site, the MCP server and
// every installed `*.doc.ts` carry it. Thirteen of them had come to open a
// deleted sheet, Modal's opened Number Field, and three opened a whole page.
// Paper shows no error for a dead one, so nobody noticed.
//
// CI cannot read Paper, so this compares the links with
// `design/paper/sheets.json`, the list of sheets last read from the file. It
// proves the links agree with that list. It cannot prove the list agrees with
// Paper: whoever moves, renames or deletes a sheet updates the list in the
// same change (design/paper/README.md § The sheet list).

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { ROOT } from "./lib/manifest.mjs";

const LIST = "design/paper/sheets.json";
const list = JSON.parse(readFileSync(join(ROOT, LIST), "utf8"));
const errors = [];

const pages = new Map(list.pages.map((page) => [page.id, page]));
/** Node id -> { name, page, items }: every sheet, and every frame inside one that is linked directly. */
const targets = new Map();
const add = (id, target) => {
  if (targets.has(id)) errors.push(`${LIST}: ${id} is listed twice`);
  targets.set(id, target);
};
for (const page of list.pages) for (const sheet of page.sheets) add(sheet.id, { ...sheet, page: page.id });
for (const frame of list.frames) {
  const sheet = targets.get(frame.sheet);
  if (!sheet) errors.push(`${LIST}: frame ${frame.id} is in ${frame.sheet}, which is not a listed sheet`);
  else add(frame.id, { ...sheet, id: frame.id });
}
const retired = new Map(list.retired.map((sheet) => [sheet.id, sheet]));
for (const sheet of list.retired) {
  if (targets.has(sheet.id)) errors.push(`${LIST}: ${sheet.id} is both live and retired`);
  if (!targets.has(sheet.replacedBy)) errors.push(`${LIST}: ${sheet.id} is replaced by ${sheet.replacedBy}, which is not a listed sheet`);
}

const LINK = new RegExp(`https://app\\.paper\\.design/file/${list.file}(?:/([\\w-]+))?(?:/([\\w-]+))?`, "g");
const squash = (text) => text.toLowerCase().replace(/[^a-z0-9]/g, "");

let checked = 0;

/** Every library link in a file, with its line number and the text before it on that line. */
function* linksIn(path) {
  const lines = readFileSync(join(ROOT, path), "utf8").split("\n");
  for (const [index, line] of lines.entries()) {
    for (const match of line.matchAll(LINK)) {
      checked++;
      yield { where: `${path}:${index + 1}`, page: match[1], node: match[2], before: line.slice(0, match.index) };
    }
  }
}

/** The listed target a link opens, or undefined after recording why it opens none. */
function resolve({ where, page, node }) {
  const target = targets.get(node);
  if (!target) {
    const next = retired.get(node)?.replacedBy;
    const sheet = next && targets.get(next);
    errors.push(`${where}: ${node} is ${next ? `retired; link ${sheet.page}/${next}` : `not in ${LIST}`}`);
    return undefined;
  }
  if (target.page !== page) {
    errors.push(`${where}: "${target.name}" is on page ${target.page}, not ${page}`);
    return undefined;
  }
  return target;
}

const items = readdirSync(join(ROOT, "registry"), { withFileTypes: true })
  .filter((kind) => kind.isDirectory())
  .flatMap((kind) => readdirSync(join(ROOT, "registry", kind.name), { withFileTypes: true })
    .filter((item) => item.isDirectory())
    .map((item) => ({ name: item.name, base: `registry/${kind.name}/${item.name}/${item.name}` })));

for (const { name, base } of items) {
  if (existsSync(join(ROOT, `${base}.doc.ts`))) {
    for (const link of linksIn(`${base}.doc.ts`)) {
      if (!link.node) {
        errors.push(`${link.where}: opens a page or the whole file; link the sheet`);
        continue;
      }
      const target = resolve(link);
      // `design` is the item's own sheet. The other fields (`designInverse`,
      // `designAdditions`) may point at a sheet several items share.
      if (!target || !/^\s*design:/.test(link.before)) continue;
      if (!squash(target.name).includes(squash(name)) && !target.items?.includes(name)) {
        errors.push(`${link.where}: "${target.name}" does not look like ${name}'s sheet; correct the link, or add "${name}" to that sheet's "items" in ${LIST}`);
      }
    }
  }
  // Provenance records where the numbers were measured, so a retired sheet is
  // a true answer there.
  if (existsSync(join(ROOT, `${base}.geometry.json`))) {
    for (const link of linksIn(`${base}.geometry.json`)) {
      if (!link.node) errors.push(`${link.where}: provenance opens a page; link the sheet`);
      else if (!retired.has(link.node)) resolve(link);
    }
  }
}

const prose = ["design/paper", "ledger/decisions"].flatMap((dir) =>
  readdirSync(join(ROOT, dir)).filter((file) => file.endsWith(".md")).map((file) => relative(ROOT, join(ROOT, dir, file))));
for (const path of prose) {
  for (const link of linksIn(path)) {
    if (link.node) resolve(link);
    else if (link.page && !pages.has(link.page)) errors.push(`${link.where}: page ${link.page} is not in ${LIST}`);
  }
}

if (errors.length) {
  console.error(`design-links — ${errors.length} problem(s):\n`);
  for (const error of errors) console.error(`  ${error}`);
  process.exit(1);
}
console.log(`design-links ok — ${checked} link(s) match the ${targets.size} sheets and frames read from Paper on ${list.read}`);
