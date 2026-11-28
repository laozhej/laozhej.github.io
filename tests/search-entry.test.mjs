import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { messages } from "../src/core/i18n/messages.ts";

// The header search button (2026-11-29, owner's choice): Blank, Endfield and Arknights each have one button in the header
// that opens the site search window, at every size; the header shows no shortcut (the footer keeps "⌘K"); Ema is unchanged.
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const header = (source) => source.slice(source.indexOf("<header"), source.indexOf("</header>")).replace(/\{\/\*[\s\S]*?\*\/\}/g, "");
const footer = (source) => source.slice(source.indexOf("<footer"), source.indexOf("</footer>"));

test("Blank, Endfield and Arknights: one search button in the header, named 站内搜索, no shortcut shown", () => {
  for (const theme of ["blank", "endfield", "arknights"]) {
    const head = header(read(`src/themes/${theme}/layouts/${theme[0].toUpperCase()}${theme.slice(1)}Layout.astro`));
    const buttons = head.match(/<(?:a|button)\b[^>]*data-site-cmdk-open[^>]*>/g) ?? [];
    assert.equal(buttons.length, 1, `${theme}: exactly one search button in the header`);
    assert.ok(buttons[0].includes('aria-label={t("cmdk.trigger")}') && buttons[0].includes('title={t("cmdk.trigger")}'), `${theme}: named and titled 站内搜索`);
    assert.ok(!head.includes("⌘K") && !head.includes("Ctrl"), `${theme}: no shortcut in the header`);
    assert.ok(!/data-site-cmdk-kbd/.test(head), `${theme}: no shortcut label in the header`);
  }
  for (const locale of ["zh-CN", "zh-TW", "ja", "en"]) assert.ok(messages[locale]["cmdk.trigger"], `${locale}: the name exists`);
});

test("Blank: the header button is the same square as its neighbours and waits for the script", () => {
  const head = header(read("src/themes/blank/layouts/BlankLayout.astro"));
  const button = head.match(/<button\b[^>]*data-site-cmdk-open[^>]*>/)[0];
  assert.ok(button.includes('class="blank-icon-button blank-theme-trigger"'), "same classes as the colour mode button");
  assert.ok(/\bhidden\b/.test(button), "hidden until the search window is ready");
  assert.ok(head.indexOf("data-site-cmdk-open") < head.indexOf("<LanguageSwitcher"), "first in the button group");
});

test("the footers keep their shortcut, and Ema's header has no search button", () => {
  for (const theme of ["blank", "ema"]) {
    const foot = footer(read(`src/themes/${theme}/layouts/${theme[0].toUpperCase()}${theme.slice(1)}Layout.astro`));
    assert.ok(foot.includes("data-site-cmdk-kbd"), `${theme}: footer shows ⌘K`);
  }
  assert.ok(!/data-site-cmdk-open/.test(header(read("src/themes/ema/layouts/EmaLayout.astro"))), "Ema unchanged");
});
