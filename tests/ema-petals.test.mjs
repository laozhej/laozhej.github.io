import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { DEPTHS, PETAL_COUNT, emaPetals, keepPetalsFalling, petalStyle } from "../src/themes/ema/lib/petals.mjs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("the petals are the same on every build and stay inside their depth's ranges", () => {
  const petals = emaPetals();
  assert.equal(petals.length, PETAL_COUNT.home);
  assert.deepEqual(emaPetals(), petals);
  for (const petal of petals) {
    const range = DEPTHS[petal.depth];
    for (const key of ["size", "fall", "swayTime"]) {
      assert.ok(petal[key] >= range[key][0] - 0.05 && petal[key] <= range[key][1] + 0.05, `${key} ${petal[key]}`);
    }
    assert.ok(petal.x >= -6 && petal.x <= 94);
    assert.ok(petal.delay <= 0 && -petal.delay < petal.fall, "already falling on the first frame");
    assert.ok([1, 2, 3].includes(petal.shape));
    assert.ok(["rock-a", "rock-b", "spin-a", "spin-b"].includes(petal.flip));
    assert.ok(range.sways.includes(petal.sway));
  }
  // Near petals are larger and fall faster than far ones; the CSS makes them clearer and more wind-blown.
  assert.ok(DEPTHS.near.fall[1] < DEPTHS.mid.fall[0] && DEPTHS.mid.fall[1] < DEPTHS.far.fall[0]);
  assert.ok(DEPTHS.near.size[0] >= DEPTHS.mid.size[1] && DEPTHS.mid.size[0] >= DEPTHS.far.size[1]);
  const css = read("src/themes/ema/styles/petals.css");
  const peak = (depth) => Number(css.match(new RegExp(`@keyframes ema-petal-fall-${depth} \\{[\\s\\S]*?7% \\{opacity:([.\\d]+);`))[1]);
  assert.ok(peak("near") > peak("mid") && peak("mid") > peak("far"));
});

test("every count the pages show covers the width and the height without gaps", () => {
  const petals = emaPetals();
  for (const count of Object.values(PETAL_COUNT)) {
    const shown = petals.slice(0, count);
    const across = shown.map(({ x }) => (x + 4) / 96).sort((a, b) => a - b);
    const down = shown.map(({ delay, fall }) => -delay / fall).sort((a, b) => a - b);
    for (const values of [across, down]) {
      const gaps = values.slice(1).map((value, index) => value - values[index]);
      gaps.push(values[0] + 1 - values.at(-1));
      assert.ok(Math.max(...gaps) < 2.5 / count, `count ${count}: largest gap ${Math.max(...gaps).toFixed(3)}`);
    }
    for (const depth of ["far", "mid", "near"]) assert.ok(shown.some((petal) => petal.depth === depth), `${count} has ${depth}`);
  }
});

test("the inline style carries every property the stylesheet reads and the keyframes hold none", () => {
  const css = read("src/themes/ema/styles/petals.css");
  const style = petalStyle(emaPetals()[0]);
  const used = new Set([...css.matchAll(/var\((--[\w-]+)/g)].map((match) => match[1]));
  used.delete("--site-px");
  for (const name of used) assert.match(style, new RegExp(`(^|;)${name}:`), name);
  assert.match(style, /--s:[\d.]+;/);
  // var() in running keyframes is re-resolved on every restyle (see DEPTHS); px would be rewritten into var().
  for (const block of css.match(/@keyframes [\w-]+ \{[\s\S]*?\n\}/g)) assert.doesNotMatch(block, /var\(|\dpx/, block.split("\n")[0]);
  // Every variant the generator can pick has its keyframes, and every keyframe set is used.
  const names = [...css.matchAll(/@keyframes ([\w-]+)/g)].map((match) => match[1]);
  const wanted = ["far", "mid", "near"].map((depth) => `ema-petal-fall-${depth}`)
    .concat([1, 2, 3].map((sway) => `ema-petal-sway-${sway}`), ["rock-a", "rock-b", "spin-a", "spin-b"].map((flip) => `ema-petal-${flip}`));
  assert.deepEqual(names.sort(), wanted.sort());
  for (const name of wanted) assert.match(css.slice(0, css.indexOf("@keyframes")), new RegExp(`${name}[ ;]`), name);
  assert.doesNotMatch(css, /url\((?!"\.\.\/assets\/petals\/petal-[123]-(light|dark)\.svg")/);
});

test("the stylesheet's counts match PETAL_COUNT and motion settings remove the layer", () => {
  const css = read("src/themes/ema/styles/petals.css");
  assert.match(css, new RegExp(`body:not\\(\\[data-ema-home\\]\\) \\.ema-petal:nth-child\\(n\\+${PETAL_COUNT.page + 1}\\) \\{display:none;\\}`));
  const phone = css.slice(css.indexOf("@media (max-width:760px)"));
  assert.match(phone, new RegExp(`\\.ema-petal:nth-child\\(n\\+${PETAL_COUNT.phoneHome + 1}\\)`));
  assert.match(phone, new RegExp(`body:not\\(\\[data-ema-home\\]\\) \\.ema-petal:nth-child\\(n\\+${PETAL_COUNT.phonePage + 1}\\)`));
  assert.match(css, /html\[data-motion-paused="true"\] \.ema-sakura \{display:none;\}/);
  assert.match(css, /@media \(prefers-reduced-motion:reduce\) \{\.ema-sakura \{display:none;\}\}/);
  // Animations only start when the reader has not asked for less motion, and only move transform and opacity.
  const animated = css.slice(css.indexOf("@media (prefers-reduced-motion:no-preference)"), css.indexOf("@keyframes ema-petal-fall"));
  assert.ok((animated.match(/animation(-name)?:/g) || []).length >= 4);
  for (const block of css.match(/@keyframes [\w-]+ \{[\s\S]*?\n\}/g)) {
    for (const [, property] of block.matchAll(/[{;]\s*([a-z-]+):/g)) assert.ok(["opacity", "transform"].includes(property), property);
  }
  for (const shape of [1, 2, 3]) for (const mode of ["light", "dark"]) {
    assert.ok(existsSync(new URL(`../src/themes/ema/assets/petals/petal-${shape}-${mode}.svg`, import.meta.url)));
  }
});

test("the layout renders the petals, keeps them falling across pages and Sakura.js is gone", () => {
  const layout = read("src/themes/ema/layouts/EmaLayout.astro");
  assert.match(layout, /import "\.\.\/styles\/petals\.css";/);
  assert.match(layout, /<div class="ema-sakura" aria-hidden="true">\{emaPetals\(\)\.map\(/);
  assert.match(layout, /keepPetalsFalling\(document\);/);
  assert.doesNotMatch(layout, /sakura-js|sakuraScript/);
  const pkg = JSON.parse(read("package.json"));
  assert.equal(pkg.dependencies["sakura-js"], undefined);
  assert.doesNotMatch(read("package-lock.json"), /sakura-js/);
  assert.doesNotMatch(read("src/themes/ema/lib/runtime.mjs"), /sakura/i);
  assert.ok(!existsSync(new URL("../public/licenses/sakura-js-MIT.txt", import.meta.url)));
  assert.doesNotMatch(read("src/themes/blank/pages/CreditsPage.astro"), /sakura/i);
  assert.doesNotMatch(read("src/core/data/friends.ts"), /sakura/i);
  assert.doesNotMatch(read("src/core/i18n/media-messages.ts") + read("src/core/i18n/friends-messages.ts"), /media\.sakura|special\.sakura/);
});

test("after an in-site swap the new page's petals resume on the first page's clock", () => {
  const doc = new EventTarget();
  let animations = [{ startTime: 1200 }, { startTime: 1200 }];
  doc.timeline = { currentTime: 1500 };
  doc.querySelector = (selector) => (selector === ".ema-sakura" ? { getAnimations: () => animations } : null);
  const stop = keepPetalsFalling(doc);
  assert.deepEqual(animations.map((a) => a.startTime), [1200, 1200]);
  // The next page's animations have just started (or are still pending).
  animations = [{ startTime: 9800 }, { startTime: null }, { startTime: 9800 }];
  doc.dispatchEvent(new Event("astro:after-swap"));
  assert.deepEqual(animations.map((a) => a.startTime), [1200, 1200, 1200]);
  // Pages without petals are left alone, and a page with them still uses the same clock afterwards.
  doc.querySelector = () => null;
  doc.dispatchEvent(new Event("astro:after-swap"));
  stop();
  animations = [{ startTime: 20000 }];
  doc.querySelector = (selector) => (selector === ".ema-sakura" ? { getAnimations: () => animations } : null);
  doc.dispatchEvent(new Event("astro:after-swap"));
  assert.equal(animations[0].startTime, 20000);
});
