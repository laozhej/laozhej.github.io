import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// Interaction polish (2026-11-29, the owner's "把其他交互给优化一下吧"): press feedback in every theme, the table of
// contents and filters answer the pointer, the Arknights Journal no longer replays its rows on every keystroke (tests/features.test.mjs), and
// the last two narrow footer links reach 44px. See docs/THEMES.md「交互反馈」.
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("every link, button and disclosure dims while pressed, outside the frozen homepages", () => {
  const css = read("src/themes/blank/styles/theme.css");
  assert.ok(css.includes('body[data-blank] :where(a[href], button:not(:disabled), summary, [role="button"]):not(main:has(.ak-hero, .ef-hero) *):active { filter: opacity(var(--site-press)); }'));
  for (const rule of ['html { --site-press: .62; }', 'html[data-theme="ema"] { --site-press: .74; }', 'html:is([data-theme="endfield"], [data-theme="arknights"]) { --site-press: .7; }']) assert.ok(css.includes(rule), rule);
  for (const theme of ["blank", "ema", "endfield", "arknights"]) {
    assert.match(read(`src/themes/${theme}/layouts/${theme[0].toUpperCase()}${theme.slice(1)}Layout.astro`), /<body[^>]*data-blank/, `${theme} pages carry body[data-blank]`);
  }
  assert.match(read("src/core/navigation/prefetch.mjs"), /\["touchstart", press\]/, "a document touchstart listener lets iOS apply :active");
});

test("the table of contents previews its current-section mark under the pointer", () => {
  assert.match(read("src/themes/blank/styles/theme.css"), /html\[data-theme="blank"\] \.blank-toc a:not\(\[aria-current\]\):hover \{ border-left-color: var\(--blank-control-line\);/);
  assert.match(read("src/themes/endfield/styles/theme.css"), /:is\(\.ef-content,\.ef-article\) \.blank-toc a:not\(\[aria-current\]\):hover \{ box-shadow:inset 3px 0 0 color-mix\(in srgb,var\(--ef-trace\) 38%,transparent\); \}/);
  assert.match(read("src/themes/arknights/styles/theme.css"), /:is\(\.ak-content,\.ak-article\) \.blank-toc a:not\(\[aria-current\]\):hover \{ box-shadow:inset 3px 0 0 color-mix\(in srgb,var\(--ak-trace\) 38%,transparent\); \}/);
});

test("unselected filters and zoomable pictures answer the pointer", () => {
  assert.match(read("src/themes/blank/styles/theme.css"), /html\[data-theme="blank"\] \.blank-filters button:not\(\[aria-pressed="true"\]\):hover::after \{ content: ""; position: absolute; bottom: -1px; left: 0; right: 0; height: 1px;/);
  const ema = read("src/themes/ema/styles/theme.css");
  assert.match(ema, /html\[data-theme="ema"\] \.ema-content \.blank-filters button:not\(\[aria-pressed="true"\]\):hover \{ color: var\(--ema-pink\); \}/);
  assert.match(ema, /html\[data-theme="ema"\] \.site-zoom-trigger:hover \{ outline: 2px solid var\(--ema-pink-soft\);/);
  const ef = read("src/themes/endfield/styles/theme.css");
  assert.match(ef, /:is\(\.ef-content,\.ef-coll\) \.blank-filters button:not\(\[aria-pressed="true"\]\):hover \{ background-size:8px 100%,auto; \}/);
  assert.match(ef, /\.ef-page \.site-zoom-trigger:hover \{ outline:1px solid var\(--ef-ink\); outline-offset:3px; \}/);
});

test("the footer RSS links reach 44px across", () => {
  assert.ok(read("src/themes/blank/styles/theme.css").includes('html[data-theme="blank"] .blank-footer-bottom > a[href$="/rss.xml"]::after { content: ""; position: absolute; inset: 0 -11px; }'));
  assert.ok(read("src/themes/ema/styles/theme.css").includes('html[data-theme="ema"] .ema-footer-bottom a[href$="/rss.xml"]::after { inset: -12.5px -11px; }'));
});
