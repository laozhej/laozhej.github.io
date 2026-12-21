// 2026-11-30 (owner's choice: split the shared parts out before Blank is replaced). Blank's stylesheet base, the Credits
// and 404 pages, the page head and the Collection card moved to src/core; deleting src/themes/blank must leave the other
// three themes whole. Only Blank's own routes and the layout picker may name the Blank folder.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";

const root = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8");
const walk = (dir, out = []) => {
  for (const name of readdirSync(new URL(dir, root))) {
    const path = `${dir}/${name}`;
    if (statSync(new URL(path, root)).isDirectory()) walk(path, out); else out.push(path);
  }
  return out;
};
// A selector list split on its top-level commas.
const splitList = (selector) => {
  const parts = [];
  let depth = 0, part = "";
  for (const ch of selector) {
    if (ch === "(") depth++;
    if (ch === ")") depth--;
    if (ch === "," && depth === 0) { parts.push(part.trim()); part = ""; } else part += ch;
  }
  return [...parts, part.trim()].filter(Boolean);
};

test("nothing outside Blank depends on src/themes/blank, apart from its routes and the layout picker", () => {
  const allowed = new Set(["src/pages/themes/blank/[...page].astro", "src/pages/[lang]/themes/blank/[...page].astro", "src/core/themes/PageLayout.astro"]);
  const offenders = walk("src")
    .filter((path) => !path.startsWith("src/themes/blank/") && !allowed.has(path) && /\.(astro|mjs|js|ts|css)$/.test(path))
    .filter((path) => /(?:@\/themes\/blank\/|["'](?:\.\.\/)+(?:themes\/)?blank\/)/.test(read(path)));
  assert.deepEqual(offenders, []);
  for (const path of allowed) assert.ok(statSync(new URL(path, root)).isFile(), path);
});

test("every theme layout loads the shared base before its own stylesheet", () => {
  for (const [theme, layout] of [["blank", "BlankLayout"], ["ema", "EmaLayout"], ["endfield", "EndfieldLayout"], ["arknights", "ArknightsLayout"], ["plain", "PlainLayout"]]) {
    const source = read(`src/themes/${theme}/layouts/${layout}.astro`);
    const base = source.indexOf('import "@/core/styles/base.css";');
    assert.ok(base > 0, `${theme} imports the base`);
    assert.ok(base < source.indexOf('import "../styles/theme.css";'), `${theme} loads the base first`);
  }
});

test("the shared base holds no Blank-only rules and keeps the upstream notice", () => {
  const base = read("src/core/styles/base.css");
  assert.doesNotMatch(base, /\[data-theme="blank"\]/, "rules scoped to Blank belong in src/themes/blank/styles/theme.css");
  assert.match(base, /Yuimi-chaya's Blank theme \(Yuimi-chaya\/Yuimi-chaya\.github\.io; MIT License, Copyright \(c\) 2026\s+Yuimi-chaya, full text in LICENSE\)/);
  // Blank's own sheets reach other themes' pages through PageLayout, so all of journal.css and motion.css stays scoped.
  for (const file of ["journal.css", "motion.css"]) {
    const css = read(`src/themes/blank/styles/${file}`).replace(/\/\*[\s\S]*?\*\//g, "");
    for (const selector of css.match(/[^{};]+(?=\{)/g).map((s) => s.trim()).filter((s) => s && !/^(?:from|to|\d+%)/.test(s) && !s.startsWith("@"))) {
      for (const part of splitList(selector)) assert.match(part, /^html\[data-theme="blank"\]/, `${file}: ${part.slice(0, 80)}`);
    }
  }
});
