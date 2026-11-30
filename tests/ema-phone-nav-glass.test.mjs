import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// Ema's phone menu (760px and below) has no stacked shading since 2026-11-30, at the owner's request: no inner highlight,
// pink lower edge or drop shadow on the pill, no darker crescent under the current section; the pill is clearer glass.
const css = readFileSync(new URL("../src/themes/ema/styles/theme.css", import.meta.url), "utf8");
const start = css.indexOf("/* Phones (owner's request, 2026-11-30): no stacked shading.");
const block = css.slice(start, css.indexOf("\n}\n", start));

test("Ema phone menu: flat glass, no stacked shading", () => {
  assert.ok(start > 0, "the phone glass block exists");
  assert.ok(block.includes("@media(max-width:760px) {"), "phones only; wider windows keep their header");
  assert.ok(block.includes('html[data-theme="ema"] .ema-nav {background:color-mix(in srgb,var(--ema-card) 40%,transparent);box-shadow:none;'));
  assert.ok(block.includes("backdrop-filter:blur(20px) saturate(1.8)"));
  assert.ok(block.includes('html[data-theme="ema"][data-color-mode="dark"] .ema-nav {') && /dark"\] \.ema-nav \{[^}]*box-shadow:none/.test(block), "dark mode drops its shadow too");
  for (const sel of ['.ema-nav a[aria-current="page"] {', '.ema-nav a:nth-child(even)[aria-current="page"] {']) {
    const rule = block.slice(block.indexOf(`html[data-theme="ema"] ${sel}`));
    assert.match(rule.slice(0, rule.indexOf("}")), /box-shadow:none/, `${sel} loses the darker crescent`);
  }
  for (const rule of block.matchAll(/\{([^{}]*)\}/g)) assert.doesNotMatch(rule[1], /box-shadow:(?!none)/, "no new shading");
});
