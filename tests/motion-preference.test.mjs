import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import postcss from "postcss";
import { motionPreference } from "../src/core/styles/motion-preference.mjs";
import { motionIsPaused, MOTION_STORAGE_KEY } from "../src/core/preferences/motion.mjs";

const compile = (css, from = "/repo/src/themes/style.css") => postcss([motionPreference()]).process(css, { from }).css;

test("before first paint, navigation and runtime agree on legacy, missing and explicit preferences", () => {
  const head = readFileSync("src/core/preferences/ColorModePreference.astro", "utf8");
  const body = head.match(/<script [^>]+>([\s\S]*?)<\/script>/)[1];
  const start = new Function("document", "window", "localStorage", "storageKey", "motionKey", body);
  for (const reduced of [false, true]) {
    for (const value of [null, "true", "false", "play", "unknown", "blocked"]) {
      const doc = { documentElement: { dataset: {} }, querySelector: () => null };
      const win = {
        matchMedia: () => ({ matches: reduced }),
        localStorage: { getItem() { if (value === "blocked") throw Error("blocked"); return value; } },
      };
      start(doc, win, win.localStorage, "color", MOTION_STORAGE_KEY);
      const expected = value === "true" || (value !== "play" && reduced);
      assert.equal(doc.documentElement.dataset.motionPaused, String(expected));
      assert.equal(motionIsPaused(win), expected);
    }
  }
});

test("motion CSS preserves hover, screen, nested rules and keyframes when a visitor opts in", () => {
  const css = compile(`
    @media (hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference) {
      @supports (display:grid) { html:not([data-motion-paused="true"]) .a { animation: show 1s; } }
    }
    @media (prefers-reduced-motion: no-preference) and (max-width: 760px) { .b { transition: all 1s; } }
    @media screen and (prefers-reduced-motion:no-preference) { .c { opacity: 0; } }
    html[data-theme="plain"] {
      @media (prefers-reduced-motion: no-preference) { &:not([data-motion-paused="true"]) { .pl { animation: show 1s; } } }
      @media (prefers-reduced-motion: reduce) { .pl { animation: none; } }
    }
    @media (prefers-reduced-motion: no-preference) {
      @starting-style { html .button { opacity: 0; } }
      @keyframes show { from { opacity: 0; } }
    }`);
  assert.ok(!css.includes("no-preference"));
  assert.ok(css.includes('@media (hover:hover) and (pointer:fine)'));
  assert.ok(css.includes('@supports (display:grid) { html[data-motion-paused="false"] .a'));
  assert.ok(css.includes('@media (max-width: 760px) { :where(html[data-motion-paused="false"]) .b'));
  assert.ok(css.includes('@media screen { :where(html[data-motion-paused="false"]) .c'));
  assert.ok(css.includes('&[data-motion-paused="false"] { .pl'));
  assert.ok(css.includes('&:where(:not([data-motion-paused="false"])) .pl'));
  assert.ok(css.includes('@starting-style { html:where([data-motion-paused="false"]) .button'));
  assert.ok(css.includes('@keyframes show { from'));
});

test("reduced motion still works without JS and the router respects explicit play", () => {
  const input = '@media (prefers-reduced-motion) { ::view-transition-new(*), [data-astro-transition-scope] { animation: none !important; } }';
  const css = compile(input, "/repo/node_modules/astro/components/viewtransitions.css");
  assert.equal(compile(css), css, "processing the same rules twice must not create a second html ancestor");
  assert.ok(css.includes('@media (prefers-reduced-motion)'));
  assert.ok(css.includes(':where(html:not([data-motion-paused="false"]))::view-transition-new(*)'));
  assert.ok(css.includes(':where(html:not([data-motion-paused="false"])) [data-astro-transition-scope]'));
  assert.equal(compile(input, "/repo/node_modules/fonts/index.css"), input);
});
