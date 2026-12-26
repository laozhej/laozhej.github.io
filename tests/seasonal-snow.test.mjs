import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import {
  EMA_SNOW_REPLACES_PETALS,
  NAKAYA_CRYSTALS,
  SEASONAL_SNOW_ENABLED,
  SNOW_COUNT,
  SNOW_SPECIES,
  keepSnowFalling,
  parseCssRgb,
  seasonalSnowFlakes,
  snowDensityForPath,
  snowTargetCount,
  winterWind,
} from "../src/core/features/seasonal.mjs";
import { mountMotionPreference, MOTION_STORAGE_KEY } from "../src/core/preferences/motion.mjs";
import { mountCommandPalette } from "../src/core/features/command-palette.mjs";

const root = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8");
const walk = (dir, out = []) => {
  for (const name of readdirSync(new URL(dir, root))) {
    const path = `${dir}/${name}`;
    if (statSync(new URL(path, root)).isDirectory()) walk(path, out);
    else out.push(path);
  }
  return out;
};

test("seasonal flags and deterministic hybrid flakes blend fine powdery snow (~81%) with Nakaya crystals (~19%)", () => {
  // Keep flag checks boolean-typed so flipping the 1-line SEASONAL_SNOW_ENABLED switch leaves npm test green.
  assert.equal(typeof SEASONAL_SNOW_ENABLED, "boolean");
  assert.equal(typeof EMA_SNOW_REPLACES_PETALS, "boolean");

  const flakes = seasonalSnowFlakes();
  assert.equal(flakes.length, SNOW_COUNT.home);
  assert.deepEqual(seasonalSnowFlakes(), flakes);

  let powderCount = 0;
  let crystalCount = 0;
  const shapesSeen = new Set();
  const speciesSeen = new Set();

  for (const flake of flakes) {
    speciesSeen.add(flake.species);
    const spec = SNOW_SPECIES[flake.species];
    assert.ok(spec, `known species ${flake.species}`);
    assert.ok(flake.size >= spec.size[0] - 0.05 && flake.size <= spec.size[1] + 0.05, `${flake.species} size ${flake.size}`);
    assert.ok(flake.speed >= spec.speed[0] - 0.05 && flake.speed <= spec.speed[1] + 0.05, `${flake.species} speed ${flake.speed}`);
    assert.ok(flake.z >= spec.depth[0] - 0.01 && flake.z <= spec.depth[1] + 0.01, `${flake.species} z ${flake.z}`);
    assert.ok(flake.nx >= 0 && flake.nx < 1 && flake.ny >= 0 && flake.ny < 1, "normalized low-discrepancy coordinates");
    assert.ok(flake.darkAlpha >= spec.darkAlpha[0] - 0.01 && flake.darkAlpha <= spec.darkAlpha[1] + 0.01);
    assert.ok(flake.lightAlpha >= spec.lightAlpha[0] - 0.01 && flake.lightAlpha <= spec.lightAlpha[1] + 0.01);
    if (flake.isCrystal) {
      crystalCount++;
      shapesSeen.add(flake.shape);
      assert.ok([1, 2, 3].includes(flake.shape), `crystal shape ${flake.shape}`);
      assert.ok(flake.spinSpeed !== 0, "crystals rotate gently");
    } else {
      powderCount++;
      assert.equal(flake.shape, 0);
      assert.ok(flake.size <= 5.7, `fine snow stays tiny (${flake.size}px), never giant bokeh orbs`);
    }
  }

  assert.equal(powderCount, 91);
  assert.equal(crystalCount, 21);
  assert.deepEqual([...shapesSeen].sort((a, b) => a - b), [1, 2, 3]);
  assert.deepEqual([...speciesSeen].sort(), ["crystalMid", "crystalNear", "flurry-a", "flurry-b", "powder"]);
  assert.ok(flakes.some((f) => f.isCrystal && f.flutter) && flakes.some((f) => f.isCrystal && !f.flutter));

  // Verify Nakaya crystal definitions exist and stay open-hairline.
  for (const id of [1, 2, 3]) {
    assert.equal(NAKAYA_CRYSTALS[id].hex.length, 6);
    assert.ok(NAKAYA_CRYSTALS[id].arms.length >= 3);
  }

  // Gentle organic winter breeze stays calm and positive.
  for (let t = 0; t < 120; t += 7) {
    const w = winterWind(t);
    assert.ok(w > -2 && w < 16, `gentle breeze ${w} px/s at t=${t}`);
  }
});

test("every density count in SNOW_COUNT covers width and height evenly and preserves the powder+crystal blend", () => {
  const flakes = seasonalSnowFlakes();
  for (const [name, count] of Object.entries(SNOW_COUNT)) {
    const shown = flakes.slice(0, count);
    const across = shown.map(({ nx }) => nx).sort((a, b) => a - b);
    const down = shown.map(({ ny }) => ny).sort((a, b) => a - b);
    for (const [axis, values] of [["across", across], ["down", down]]) {
      const gaps = values.slice(1).map((value, index) => value - values[index]);
      gaps.push(values[0] + 1 - values.at(-1));
      const maxGap = Math.max(...gaps);
      assert.ok(maxGap < 2.5 / count, `${name} (${count}) ${axis}: max gap ${maxGap.toFixed(3)} >= ${(2.5 / count).toFixed(3)}`);
    }
    const crystals = shown.filter((f) => f.isCrystal).length;
    const fine = shown.length - crystals;
    assert.ok(crystals >= 3 && fine >= crystals * 3, `${name} (${count}): ${fine} fine + ${crystals} crystals`);
  }
});

test("snowDensityForPath, snowTargetCount, and parseCssRgb handle all routes, viewports, and colors", () => {
  assert.equal(snowDensityForPath("/"), "home");
  assert.equal(snowDensityForPath(""), "home");
  assert.equal(snowDensityForPath("/?ref=top"), "home");
  assert.equal(snowDensityForPath("/blog/"), "page");
  assert.equal(snowDensityForPath("/blog/my-first-post/"), "article");
  assert.equal(snowDensityForPath("/blog/my-first-post/?foo=1#sec"), "article");
  assert.equal(snowDensityForPath("/about/"), "page");
  assert.equal(snowDensityForPath("/collection/games/"), "page");

  assert.equal(snowTargetCount("home", 1440), SNOW_COUNT.home);
  assert.equal(snowTargetCount("page", 1440), SNOW_COUNT.page);
  assert.equal(snowTargetCount("article", 1440), SNOW_COUNT.article);
  assert.equal(snowTargetCount("home", 390), SNOW_COUNT.phoneHome);
  assert.equal(snowTargetCount("page", 390), SNOW_COUNT.phonePage);
  assert.equal(snowTargetCount("article", 360), SNOW_COUNT.phoneArticle);

  assert.deepEqual(parseCssRgb("rgb(134, 144, 155)"), { r: 134, g: 144, b: 155 });
  assert.deepEqual(parseCssRgb("rgba(226, 241, 246, 0.9)"), { r: 226, g: 241, b: 246 });
  assert.deepEqual(parseCssRgb("#f0ecf9"), { r: 240, g: 236, b: 249 });
});

test("snow.css and SeasonalSnow.astro obey anti-slop, token, layering, and hard-stop contracts", () => {
  const css = read("src/core/styles/snow.css");
  const tpl = read("src/core/components/SeasonalSnow.astro");
  const bare = css.replace(/\/\*[\s\S]*?\*\//g, "");

  // Anti-slop invariants: zero soap-bubble circles, zero CSS radial bokeh orbs, zero glow box-shadows.
  assert.doesNotMatch(bare, /border-radius:\s*50%/);
  assert.doesNotMatch(bare, /radial-gradient/);
  assert.doesNotMatch(bare, /box-shadow/);
  // Single canvas element (no CSS keyframe recalc overhead on typing homepage).
  assert.doesNotMatch(bare, /@keyframes/);
  assert.match(tpl, /<canvas class="site-snow" data-snow-density=\{density\} aria-hidden="true"><\/canvas>/);

  // Zero [data-theme="blank"] in snow.css or base.css (blank-removable contract).
  assert.doesNotMatch(css, /\[data-theme="blank"\]/);
  assert.doesNotMatch(read("src/core/styles/base.css"), /\[data-theme="blank"\]|site-snow/);

  // Layering, containment, and color token inheritance.
  const containerBlock = bare.match(/\.site-snow \{[\s\S]*?\n\}/)?.[0] ?? "";
  assert.match(containerBlock, /--snow-ink:\s*#86909b;/);
  assert.match(containerBlock, /color:\s*var\(--snow-ink\);/);
  assert.match(containerBlock, /position:\s*fixed;/);
  assert.match(containerBlock, /z-index:\s*35;/);
  assert.match(containerBlock, /pointer-events:\s*none;/);
  assert.match(containerBlock, /contain:\s*strict;/);

  // Theme --snow-ink scopes for default light, plain light, default dark, and ema/endfield/arknights light+dark.
  for (const selector of [
    /\.site-snow \{/,
    /html\[data-theme="plain"\] \.site-snow \{/,
    /html\[data-color-mode="dark"\] \.site-snow \{/,
    /html\[data-theme="ema"\] \.site-snow \{/,
    /html\[data-theme="ema"\]\[data-color-mode="dark"\] \.site-snow \{/,
    /html\[data-theme="endfield"\] \.site-snow \{/,
    /html\[data-theme="endfield"\]\[data-color-mode="dark"\] \.site-snow \{/,
    /html\[data-theme="arknights"\] \.site-snow \{/,
    /html\[data-theme="arknights"\]\[data-color-mode="dark"\] \.site-snow \{/,
  ]) {
    assert.match(bare, selector, `missing token scope ${selector}`);
  }
  // Plain Light precedes Default Dark so Plain Dark inherits Default Dark --snow-ink.
  assert.ok(
    bare.indexOf('html[data-theme="plain"] .site-snow') < bare.indexOf('html[data-color-mode="dark"] .site-snow'),
    "Plain Light precedes Default Dark so Plain Dark inherits Default Dark",
  );
  assert.match(bare, /\.site-snow\[data-snow-density="article"\] \{ opacity: \.76; \}/);
  assert.match(bare, /html\[data-theme="plain"\] \.site-snow\[data-snow-density="article"\] \{ opacity: \.72; \}/);

  // Hard stops.
  assert.match(bare, /html\[data-motion-paused="true"\] \.site-snow \{ display: none; \}/);
  assert.match(bare, /@media \(prefers-reduced-motion: reduce\) \{ \.site-snow \{ display: none; \} \}/);
  assert.match(bare, /@media \(forced-colors: active\) \{ \.site-snow \{ display: none; \} \}/);
  assert.match(bare, /@media print \{ \.site-snow \{ display: none; \} \}/);

  // Temporary pause button tooltip contract: Blank uses ::before (keeps ::after tap target), Plain uses ::after.
  assert.match(bare, /\.blank-icon-button\.site-snow-motion::before \{/);
  assert.doesNotMatch(bare, /\.blank-icon-button\.site-snow-motion::after/);
  assert.match(bare, /\.pl-tool\.site-snow-motion::after \{/);
});

test("keepSnowFalling paints frame 0, drives rAF, cancels when paused/reduced/hidden, and survives swaps", () => {
  const makeCtx = () => {
    const calls = { drawImage: 0, clearRect: 0 };
    return {
      calls,
      setTransform() {},
      scale() {},
      clearRect() { calls.clearRect++; },
      beginPath() {},
      moveTo() {},
      lineTo() {},
      closePath() {},
      arc() {},
      fill() {},
      stroke() {},
      createRadialGradient() { return { addColorStop() {} }; },
      drawImage() { calls.drawImage++; },
    };
  };
  const makeCanvas = (density = "home") => {
    const ctx = makeCtx();
    return {
      width: 0,
      height: 0,
      clientWidth: 1440,
      clientHeight: 900,
      isConnected: true,
      dataset: { snowDensity: density },
      getContext: () => ctx,
      _ctx: ctx,
    };
  };

  let activeCanvas = makeCanvas("home");
  let rafSeq = 0;
  const rafQueue = new Map();
  let cancelled = 0;
  const media = Object.assign(new EventTarget(), { matches: false });
  const doc = Object.assign(new EventTarget(), {
    hidden: false,
    documentElement: { dataset: { colorMode: "dark", motionPaused: "false" } },
    querySelector: (sel) => (sel === "canvas.site-snow" ? activeCanvas : null),
    createElement: () => makeCanvas(),
  });
  const win = Object.assign(new EventTarget(), {
    innerWidth: 1440,
    innerHeight: 900,
    devicePixelRatio: 2,
    matchMedia: () => media,
    getComputedStyle: () => ({ color: "rgb(240, 236, 249)" }),
    requestAnimationFrame: (cb) => { const id = ++rafSeq; rafQueue.set(id, cb); return id; },
    cancelAnimationFrame: (id) => { if (rafQueue.delete(id)) cancelled++; },
  });

  const stop = keepSnowFalling(doc, win);
  assert.equal(activeCanvas.width, 2880);
  assert.equal(activeCanvas.height, 1800);
  assert.equal(activeCanvas._ctx.calls.drawImage, SNOW_COUNT.home, "draws all 112 flakes synchronously on frame 0");
  assert.equal(rafQueue.size, 1, "schedules rAF when motion is active");

  // Step one rAF frame.
  const [[id1, cb1]] = [...rafQueue.entries()];
  rafQueue.delete(id1);
  cb1(16.7);
  assert.equal(activeCanvas._ctx.calls.drawImage, SNOW_COUNT.home * 2);

  // Pause via site:motion-change cancels rAF immediately.
  doc.documentElement.dataset.motionPaused = "true";
  doc.dispatchEvent(new CustomEvent("site:motion-change", { detail: { paused: true } }));
  assert.equal(rafQueue.size, 0, "pausing cancels rAF");
  assert.ok(cancelled >= 1);

  // Unpause resumes and paints immediately.
  doc.documentElement.dataset.motionPaused = "false";
  doc.dispatchEvent(new CustomEvent("site:motion-change", { detail: { paused: false } }));
  assert.equal(rafQueue.size, 1, "unpausing restarts rAF");

  // Astro swap into an article page binds the new canvas and draws synchronously with article density.
  activeCanvas = makeCanvas("article");
  doc.dispatchEvent(new Event("astro:after-swap"));
  assert.ok(activeCanvas._ctx.calls.drawImage > 0, "new canvas painted synchronously during swap");

  // Reduced motion cancels rAF immediately.
  media.matches = true;
  media.dispatchEvent(new Event("change"));
  assert.equal(rafQueue.size, 0, "reduced motion cancels rAF");

  // Absent canvas gracefully no-ops.
  media.matches = false;
  activeCanvas = null;
  doc.dispatchEvent(new Event("astro:after-swap"));
  assert.equal(rafQueue.size, 0);

  stop();
});

test("all five layouts mount SeasonalSnow, SiteNavigation installs snow engine, and snow.css is imported only by SeasonalSnow", () => {
  const layouts = [
    "src/themes/ema/layouts/EmaLayout.astro",
    "src/themes/blank/layouts/BlankLayout.astro",
    "src/themes/endfield/layouts/EndfieldLayout.astro",
    "src/themes/arknights/layouts/ArknightsLayout.astro",
    "src/themes/plain/layouts/PlainLayout.astro",
  ];
  for (const file of layouts) {
    const src = read(file);
    assert.match(src, /import SeasonalSnow from "@\/core\/components\/SeasonalSnow\.astro";/, file);
    const snowPos = src.indexOf("<SeasonalSnow />");
    const cmdkPos = src.indexOf("<CommandPalette />");
    assert.ok(snowPos > 0 && snowPos < cmdkPos, `${file}: <SeasonalSnow /> sits before <CommandPalette />`);
  }

  // SiteNavigation installs keepSnowFalling once.
  const nav = read("src/core/navigation/SiteNavigation.astro");
  assert.match(nav, /import \{ keepSnowFalling \} from "\.\.\/features\/seasonal\.mjs";/);
  assert.match(nav, /keepSnowFalling\(document\);/);

  // Only SeasonalSnow.astro imports snow.css.
  const importers = walk("src")
    .filter((path) => /\.(astro|mjs|js|ts|css)$/.test(path) && /import\s+["'][^"']*snow\.css["']/.test(read(path)));
  assert.deepEqual(importers, ["src/core/components/SeasonalSnow.astro"]);

  // Ema gates .ema-sakura cleanly while keeping petals.css and keepPetalsFalling intact.
  const ema = read("src/themes/ema/layouts/EmaLayout.astro");
  assert.match(ema, /\{!\(SEASONAL_SNOW_ENABLED && EMA_SNOW_REPLACES_PETALS\) && \(/);
  assert.match(ema, /<div class="ema-sakura" aria-hidden="true">\{emaPetals\(\)\.map\(/);

  // Blank & Plain gate their temporary header pause buttons on SEASONAL_SNOW_ENABLED.
  for (const [file, cls] of [
    ["src/themes/blank/layouts/BlankLayout.astro", "blank-icon-button blank-theme-trigger site-snow-motion"],
    ["src/themes/plain/layouts/PlainLayout.astro", "pl-tool site-snow-motion"],
  ]) {
    const src = read(file);
    assert.match(
      src,
      new RegExp(`\\{SEASONAL_SNOW_ENABLED && <button class="${cls}"[^>]*data-motion-toggle[^>]*data-motion-pause=\\{t\\("ema\\.motion\\.pause"\\)\\}`),
      file,
    );
    assert.match(src, /tabler:player-pause/, file);
    assert.match(src, /tabler:player-play/, file);
  }
});

test("site:motion-toggle works through motion.mjs and Command Palette even with zero header buttons", async () => {
  const values = new Map([[MOTION_STORAGE_KEY, "false"]]);
  const media = Object.assign(new EventTarget(), { matches: false });
  const win = Object.assign(new EventTarget(), {
    Event,
    CustomEvent,
    CSS: { supports: () => true },
    getComputedStyle: () => ({ display: "block" }),
    navigator: { platform: "MacIntel" },
    location: { href: "https://neroarataki.com/themes/plain/", origin: "https://neroarataki.com", pathname: "/themes/plain/", assign() {} },
    matchMedia: () => media,
    localStorage: {
      getItem: (k) => values.get(k) ?? null,
      setItem: (k, v) => values.set(k, String(v)),
    },
    setTimeout: (fn) => { fn(); return 1; },
    clearTimeout() {},
    fetch: async () => ({ ok: true, json: async () => ({ items: [] }) }),
  });

  const makeEl = (tag = "div", extra = {}) => {
    const attrs = new Map();
    const classes = new Set();
    const children = [];
    const el = Object.assign(new EventTarget(), {
      tagName: tag.toUpperCase(),
      id: "",
      className: "",
      dataset: {},
      style: {},
      hidden: false,
      open: false,
      value: "",
      tabIndex: 0,
      children,
      classList: {
        add: (...l) => l.forEach((c) => classes.add(c)),
        remove: (...l) => l.forEach((c) => classes.delete(c)),
        toggle: (c, f) => { const on = f === undefined ? !classes.has(c) : Boolean(f); if (on) classes.add(c); else classes.delete(c); return on; },
      },
      setAttribute(k, v) { attrs.set(k, String(v)); if (k === "id") this.id = String(v); },
      getAttribute: (k) => (attrs.has(k) ? attrs.get(k) : null),
      hasAttribute: (k) => attrs.has(k),
      removeAttribute: (k) => attrs.delete(k),
      append(...nodes) { for (const n of nodes) if (typeof n !== "string") children.push(n); },
      remove() {},
      querySelectorAll(sel) {
        const out = [];
        const walkNodes = (n) => {
          for (const ch of n.children) {
            if (sel === '[role="option"]' && ch.getAttribute("role") === "option") out.push(ch);
            walkNodes(ch);
          }
        };
        walkNodes(this);
        return out;
      },
      focus() {},
      scrollIntoView() {},
    }, extra);
    Object.defineProperty(el, "textContent", {
      get() { return this._text ?? children.map((c) => c.textContent).join(""); },
      set(v) { this._text = String(v); children.length = 0; },
    });
    return el;
  };

  const dialog = makeEl("dialog");
  dialog.showModal = () => { dialog.open = true; };
  dialog.close = () => { dialog.open = false; dialog.dispatchEvent(new Event("close")); };
  const input = makeEl("input");
  const list = makeEl("div");
  const metaNode = makeEl("script", {
    _text: JSON.stringify({
      locale: "zh-CN", theme: "plain", themeRoot: "/themes/plain", localePrefix: "", indexUrl: "/search-index.json",
      labels: { groups: { actions: "操作" } },
      actions: [{ id: "motion", action: "motion", title: "切换动效", sub: "", q: "motion 动效" }],
    }),
  });
  const byAttr = { "[data-site-cmdk-meta]": metaNode, "[data-site-cmdk-input]": input, "[data-site-cmdk-list]": list };
  dialog.querySelector = (s) => byAttr[s] ?? null;

  const snowLayer = makeEl("canvas", { className: "site-snow" });
  const doc = Object.assign(new EventTarget(), {
    body: makeEl("body"),
    documentElement: { dataset: {} },
    activeElement: null,
    createElement: (tag) => makeEl(tag),
    querySelector: (s) => (s === "[data-site-cmdk]" ? dialog : s === ".site-snow" ? snowLayer : null),
    querySelectorAll: () => [],
    getElementById: () => null,
  });

  const changes = [];
  doc.addEventListener("site:motion-change", (e) => changes.push(e.detail));

  const stopMotion = mountMotionPreference(doc, win);
  const stopCmdk = mountCommandPalette(doc, win);
  assert.equal(doc.documentElement.dataset.motionPaused, "false");

  const openEv = new Event("keydown", { cancelable: true });
  Object.assign(openEv, { key: "k", metaKey: true, ctrlKey: false, altKey: false, shiftKey: false });
  doc.dispatchEvent(openEv);
  assert.equal(dialog.open, true);
  assert.equal(list.querySelectorAll('[role="option"]').length, 1, "motion action is shown when .site-snow exists");

  const enterEv = new Event("keydown", { cancelable: true });
  Object.assign(enterEv, { key: "Enter", isComposing: false, keyCode: 13 });
  input.dispatchEvent(enterEv);
  await Promise.resolve();

  assert.equal(doc.documentElement.dataset.motionPaused, "true");
  assert.equal(values.get(MOTION_STORAGE_KEY), "true");
  assert.deepEqual(changes.at(-1), { paused: true, userPaused: true, reduced: false });

  doc.dispatchEvent(new Event("site:motion-toggle"));
  assert.equal(doc.documentElement.dataset.motionPaused, "false");

  media.matches = true;
  media.dispatchEvent(new Event("change"));
  assert.equal(doc.documentElement.dataset.motionPaused, "true");
  doc.dispatchEvent(new Event("site:motion-toggle"));
  assert.equal(values.get(MOTION_STORAGE_KEY), "false", "reduced motion blocks manual toggle");

  stopCmdk();
  stopMotion();
  media.matches = false;
  doc.dispatchEvent(new Event("site:motion-toggle"));
  assert.equal(values.get(MOTION_STORAGE_KEY), "false", "cleanup removed site:motion-toggle listener");
});
