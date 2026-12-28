import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { EMA_SNOW_REPLACES_PETALS, SEASONAL_SNOW_ENABLED, keepSnowFalling, snowDensityForPath } from "../src/core/features/seasonal.mjs";
import {
  FLAKE_SIZE, FLAKE_TIERS, SNOW_DENSITY, SNOW_POOL, breeze, buildSnowSprites, createDrawOrder, createSnowField,
  createSnowFlakes, parseCssRgb, resizeSnowField, snowPixelRatio, snowTargetCount, stepSnowField, turbulence,
} from "../src/core/features/snow-field.mjs";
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
const mean = (list) => list.reduce((sum, value) => sum + value, 0) / list.length;
const median = (list) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];
const HOME = { width: 1440, height: 900, density: "home", count: snowTargetCount("home", 1440, 900) };

/** Run a field for some seconds at a frame rate, from `from` seconds on. */
function fall(field, seconds, { fps = 60, from = 0, ...view } = {}) {
  const options = { ...HOME, ...view };
  for (let frame = 1; frame <= Math.round(seconds * fps); frame++) {
    stepSnowField(field, { ...options, dt: 1 / fps, time: from + frame / fps });
  }
  return field;
}

test("the flake pool is repeatable and has the size mix of real depth: many far specks, few near flakes", () => {
  // Boolean checks only, so the one-line SEASONAL_SNOW_ENABLED switch leaves npm test green.
  assert.equal(typeof SEASONAL_SNOW_ENABLED, "boolean");
  assert.equal(typeof EMA_SNOW_REPLACES_PETALS, "boolean");

  const flakes = createSnowFlakes();
  assert.equal(flakes.length, SNOW_POOL);
  assert.deepEqual(createSnowFlakes(), flakes);
  const share = (list, low, high) => list.filter((f) => f.size >= low && f.size < high).length / list.length;
  // Every count a page can ask for shows the same mix, because the pool is a fair sample from the front.
  for (const count of [30, 95, 350, SNOW_POOL]) {
    const shown = flakes.slice(0, count);
    assert.ok(share(shown, 0, 6) > 0.55 && share(shown, 0, 6) < 0.8, `${count}: distant share ${share(shown, 0, 6)}`);
    assert.ok(share(shown, 11, 99) > 0.03 && share(shown, 11, 99) < 0.16, `${count}: near share ${share(shown, 11, 99)}`);
  }
  for (const flake of flakes) {
    assert.ok(flake.size >= FLAKE_SIZE[0] && flake.size <= FLAKE_SIZE[1]);
    assert.ok(flake.opacity > 0.4 && flake.opacity < 1);
    const [, kind, shapes] = FLAKE_TIERS.find(([limit]) => flake.size <= limit);
    const [name, shape] = flake.sprite.split("-");
    assert.ok(name === kind && Number(shape) < shapes, flake.sprite);
  }
  // Blurred near flakes are more transparent than the ones in focus.
  const opacity = (low, high) => mean(flakes.filter((f) => f.size >= low && f.size < high).map((f) => f.opacity));
  assert.ok(opacity(16, 99) < opacity(8, 11) && opacity(3, 4) < opacity(8, 11));
});

test("snow has the clumps and gaps of chance, not the even spacing of a pattern", () => {
  const field = createSnowField(createSnowFlakes(HOME.count), HOME.width, HOME.height);
  // Flakes per 8x5 cell: independent points have a variance close to their mean, an even spread far below it.
  const cells = new Array(40).fill(0);
  for (const { px, py } of field) {
    if (px >= 0 && px < 1440 && py >= 0 && py < 900) cells[Math.floor(px / 180) + 8 * Math.floor(py / 180)]++;
  }
  const average = mean(cells);
  const spread = mean(cells.map((n) => (n - average) ** 2)) / average;
  assert.ok(spread > 0.55 && spread < 1.8, `variance to mean ${spread.toFixed(2)}`);
});

test("near flakes fall faster than distant ones, and all of them share the wind", () => {
  const field = createSnowField(createSnowFlakes(HOME.count), HOME.width, HOME.height);
  const before = field.map(({ px, py }) => [px, py]);
  fall(field, 1);
  const moved = field.map((p, i) => ({ size: p.size, dx: p.px - before[i][0], dy: p.py - before[i][1] }))
    .filter(({ dx, dy }) => Math.abs(dx) < 300 && dy > -300); // not wrapped in this second
  const speed = (low, high) => mean(moved.filter((m) => m.size >= low && m.size < high).map((m) => m.dy));
  assert.ok(speed(12, 99) > 3 * speed(0, 4), `${speed(12, 99)} against ${speed(0, 4)}`);
  assert.ok(speed(0, 4) > 14, "distant snow still falls");
  assert.ok(moved.every((m) => m.dy > 0), "nothing rises on its own");
  // One breeze: distant and near snow slant at the same angle.
  const slant = (low, high) => {
    const group = moved.filter((m) => m.size >= low && m.size < high);
    return mean(group.map((m) => m.dx)) / mean(group.map((m) => m.dy));
  };
  assert.ok(Math.abs(slant(9, 99) - slant(0, 5)) < 0.16, `${slant(9, 99)} against ${slant(0, 5)}`);

  // The breeze comes and goes, and never blows harder than the snow falls.
  const winds = Array.from({ length: 600 }, (_, second) => breeze(second));
  assert.ok(Math.min(...winds) < 0.05 && Math.max(...winds) > 0.55 && Math.max(...winds) < 0.8 && Math.min(...winds) > -0.15);
});

test("the turbulence carries neighbours together and has no sources or sinks", () => {
  let near = 0;
  let far = 0;
  for (let i = 0; i < 200; i++) {
    const [x, y, layer, time] = [(i * 977) % 6000, (i * 613) % 4000, i % 40, i * 1.3];
    const here = turbulence(x, y, layer, time);
    const beside = turbulence(x + 25, y + 15, layer, time);
    const away = turbulence(x + 2100, y - 1700, layer, time);
    near += Math.hypot(here.x - beside.x, here.y - beside.y);
    far += Math.hypot(here.x - away.x, here.y - away.y);
    // Divergence, by central differences.
    const e = 0.5;
    const divergence = (turbulence(x + e, y, layer, time).x - turbulence(x - e, y, layer, time).x
      + turbulence(x, y + e, layer, time).y - turbulence(x, y - e, layer, time).y) / (2 * e);
    assert.ok(Math.abs(divergence) < 1e-7, `divergence ${divergence}`);
    assert.ok(Math.hypot(here.x, here.y) < 0.67, "an eddy never beats gravity");
  }
  assert.ok(near < far * 0.2, `neighbours differ by ${near.toFixed(2)}, strangers by ${far.toFixed(2)}`);
});

test("minutes of falling leave no bare side and no heap, on desktop and on a phone", () => {
  for (const view of [HOME, { width: 390, height: 844, density: "home", count: SNOW_POOL }]) {
    const field = createSnowField(createSnowFlakes(), view.width, view.height);
    // Whole pool, so the shares below measure the motion and not the luck of a small sample.
    fall(field, 90, { ...view, count: SNOW_POOL, fps: 30 });
    const inside = field.filter((p) => p.x >= 0 && p.x < view.width && p.y >= 0 && p.y < view.height);
    for (const [axis, size] of [["x", view.width], ["y", view.height]]) {
      for (let band = 0; band < 5; band++) {
        const share = inside.filter((p) => Math.floor(p[axis] / size * 5) === band).length / inside.length;
        assert.ok(share > 0.12 && share < 0.3, `${view.width}px, ${axis} band ${band}: ${(share * 100).toFixed(0)}%`);
      }
    }
  }
});

test("the fall looks the same at 60 and 120 Hz, and flakes only wrap where nobody sees them", () => {
  const slow = fall(createSnowField(createSnowFlakes(), 1440, 900), 5, { fps: 60 });
  const fast = fall(createSnowField(createSnowFlakes(), 1440, 900), 5, { fps: 120 });
  const apart = slow.map((p, i) => {
    const dx = Math.abs(p.x - fast[i].x);
    const dy = Math.abs(p.y - fast[i].y);
    return Math.max(Math.min(dx, 1440 + p.pad * 2 - dx), Math.min(dy, 900 + p.pad * 2 - dy));
  });
  // A flake that wraps one frame earlier meets slightly different air, hence the looser limit on the worst one.
  assert.ok(median(apart) < 0.1 && Math.max(...apart) < 3, `median ${median(apart)}, worst ${Math.max(...apart)}`);

  const field = createSnowField(createSnowFlakes(), 1440, 900);
  fall(field, 0.1);
  let wraps = 0;
  for (let frame = 7; frame < 900; frame++) {
    const last = field.map(({ x, y }) => [x, y]);
    stepSnowField(field, { ...HOME, dt: 1 / 60, time: frame / 60 });
    field.forEach((p, i) => {
      const [x, y] = last[i];
      if (Math.abs(p.x - x) < 200 && Math.abs(p.y - y) < 200) return;
      wraps++;
      const hidden = (cx, cy) => cx < -p.size / 2 || cx > 1440 + p.size / 2 || cy < -p.size / 2 || cy > 900 + p.size / 2;
      assert.ok(hidden(x, y) && hidden(p.x, p.y), `flake ${i} jumped in view`);
    });
  }
  assert.ok(wraps > 50, "the run was long enough to wrap");
});

test("scrolling moves near flakes a little with the page and distant ones hardly at all", () => {
  const flakes = createSnowFlakes();
  const [still, scrolled] = [createSnowField(flakes, 1440, 900), createSnowField(flakes, 1440, 900)];
  const step = { ...HOME, count: SNOW_POOL, dt: 1 / 60, time: 1 / 60 };
  stepSnowField(still, step);
  stepSnowField(scrolled, { ...step, scrolled: 100 });
  const shift = (low, high) => mean(still.map((p, i) => [p, p.py - scrolled[i].py])
    .filter(([p, d]) => p.size >= low && p.size < high && Math.abs(d) < 200).map(([, d]) => d));
  assert.ok(shift(14, 99) > 12 && shift(14, 99) < 21, `near ${shift(14, 99)}`);
  assert.ok(shift(0, 4) > 0 && shift(0, 4) < 5, `far ${shift(0, 4)}`);
});

test("density follows the page kind and the window area; large flakes stay off pages people read", () => {
  for (const [path, density] of [
    ["/", "home"], ["", "home"], ["/?ref=top", "home"], ["/blog/", "page"], ["/blog/my-first-post/", "article"],
    ["/blog/my-first-post/?foo=1#sec", "article"], ["/about/", "page"], ["/collection/games/", "page"],
  ]) assert.equal(snowDensityForPath(path), density, path);

  for (const [width, height] of [[360, 780], [390, 844], [1440, 900], [2560, 1440], [5120, 2880]]) {
    const [home, page, article] = ["home", "page", "article"].map((density) => snowTargetCount(density, width, height));
    assert.ok(home > page && page > article && article >= 30 && home <= SNOW_POOL, `${width}: ${home}/${page}/${article}`);
  }
  assert.ok(snowTargetCount("home", 2560, 1440) > snowTargetCount("home", 1440, 900) * 1.6, "a big window is not left bare");
  assert.equal(snowTargetCount("unknown", 1440, 900), snowTargetCount("home", 1440, 900));

  // Going from the home page to an article fades the extra and the largest flakes out instead of cutting them.
  const field = createSnowField(createSnowFlakes(), 1440, 900);
  stepSnowField(field, { ...HOME, dt: 1, time: 0 });
  const largest = Math.max(...field.filter((p) => p.presence === 1).map((p) => p.size));
  assert.ok(largest > SNOW_DENSITY.article.largest);
  const article = { ...HOME, density: "article", count: snowTargetCount("article", 1440, 900) };
  stepSnowField(field, { ...article, dt: 1 / 60, time: 0.1 });
  assert.ok(field.some((p) => p.presence > 0.9 && p.presence < 1));
  fall(field, 1, { ...article, from: 0.1 });
  const shown = field.filter((p) => p.presence > 0);
  assert.ok(shown.length <= article.count && shown.every((p) => p.size <= SNOW_DENSITY.article.largest));
  const resting = field.filter((p) => p.presence === 0).map((p) => [p, p.py]);
  stepSnowField(field, { ...article, dt: 1 / 60, time: 1.2 });
  assert.ok(resting.length > 500 && resting.every(([p, py]) => p.py === py), "flakes that are not shown are not simulated");

  // Sharp on Retina, without a 5K backing store.
  assert.equal(snowPixelRatio(1440, 900, 2), 2);
  assert.equal(snowPixelRatio(390, 844, 3), 2);
  assert.equal(snowPixelRatio(1440, 900, 1), 1);
  assert.ok(snowPixelRatio(2560, 1440, 2) < 1.5 && snowPixelRatio(5120, 2880, 2) === 1);
});

test("a resize keeps every flake at its relative place", () => {
  const field = createSnowField(createSnowFlakes(), 1440, 900);
  fall(field, 2);
  const place = (p, width, height) => [(p.px + p.pad) / (width + p.pad * 2), (p.py + p.pad) / (height + p.pad * 2)];
  const before = field.map((p) => place(p, 1440, 900));
  resizeSnowField(field, 1440, 900, 390, 844);
  field.forEach((p, i) => place(p, 390, 844).forEach((value, axis) => assert.ok(Math.abs(value - before[i][axis]) < 1e-9)));
});

test("sprites are soft irregular flakes: every one the pool asks for exists, lit only on light paper", () => {
  const made = [];
  const doc = {
    createElement: () => {
      const log = { arcs: 0, lines: 0, lit: 0 };
      made.push(log);
      return {
        getContext: () => ({
          createRadialGradient: () => ({ addColorStop() {} }),
          beginPath() {}, fill() {}, arc() { log.arcs++; }, lineTo() { log.lines++; }, stroke() { log.lines++; },
          set globalCompositeOperation(value) { if (value === "source-atop") log.lit++; },
        }),
      };
    },
  };
  const dark = buildSnowSprites(doc, [238, 243, 250], null, 2);
  assert.ok(createSnowFlakes().every((flake) => dark[flake.sprite]?.width > 0));
  assert.ok(made.every((log) => log.lines === 0 && log.lit === 0), "no drawn crystal lines, no shading on dark paper");
  assert.ok(made.some((log) => log.arcs >= 6), "larger flakes are bundles of grains");
  made.length = 0;
  buildSnowSprites(doc, [163, 185, 214], [255, 255, 255], 2);
  const specks = FLAKE_TIERS[0][2];
  assert.ok(made.slice(0, specks).every((log) => log.lit === 0) && made.slice(specks).every((log) => log.lit === 1));

  // Far to near, so blurred near flakes are painted over distant ones.
  const order = createDrawOrder(createSnowField(createSnowFlakes(), 1440, 900));
  assert.ok(order.every((p, i) => i === 0 || p.size >= order[i - 1].size));

  assert.deepEqual(parseCssRgb("rgb(134, 144, 155)"), [134, 144, 155]);
  assert.deepEqual(parseCssRgb("rgba(226, 241, 246, 0.9)"), [226, 241, 246]);
  assert.deepEqual(parseCssRgb(" #f0ecf9"), [240, 236, 249]);
  assert.deepEqual(parseCssRgb(""), [238, 243, 250]);
});

test("snow.css keeps the layer inert, tints it per theme and stops it hard", () => {
  const css = read("src/core/styles/snow.css");
  const bare = css.replace(/\/\*[\s\S]*?\*\//g, "");
  assert.match(read("src/core/components/SeasonalSnow.astro"), /<canvas class="site-snow" data-snow-density=\{density\} aria-hidden="true"><\/canvas>/);
  assert.doesNotMatch(bare, /@keyframes|border-radius:\s*50%|radial-gradient|box-shadow/);
  // Removing Blank must not need a change here.
  assert.doesNotMatch(css, /\[data-theme="blank"\]/);
  assert.doesNotMatch(read("src/core/styles/base.css"), /\[data-theme="blank"\]|site-snow/);

  const layer = bare.match(/\.site-snow \{[\s\S]*?\n\}/)?.[0] ?? "";
  for (const rule of [
    /color:\s*var\(--snow-ink\);/, /position:\s*fixed;/, /height:\s*100%;\s*height:\s*100lvh;/, /z-index:\s*35;/,
    /pointer-events:\s*none;/, /contain:\s*strict;/, /--snow-light:\s*#ffffff;/,
  ]) assert.match(layer, rule);

  // Light paper: a cool shade light enough to be snow. Dark paper: near white and unshaded.
  const luminance = (hex) => {
    const [r, g, b] = parseCssRgb(hex);
    return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  };
  const inks = [...bare.matchAll(/([^{}]+)\{[^{}]*?--snow-ink:\s*(#[\da-f]{6})/g)].map(([, selector, ink]) => [selector.trim(), ink]);
  assert.equal(inks.length, 7);
  for (const [selector, ink] of inks) {
    const dark = /(?<!:not\()\[data-color-mode="dark"\]/.test(selector);
    const [r, , b] = parseCssRgb(ink);
    assert.ok(b > r, `${selector} is cool`);
    if (dark) assert.ok(luminance(ink) > 0.92, `${selector} ${ink}`);
    else assert.ok(luminance(ink) > 0.62 && luminance(ink) < 0.78, `${selector} ${ink}`);
  }
  assert.match(bare, /html\[data-color-mode="dark"\] \.site-snow \{[^}]*--snow-light:\s*none;/);

  assert.match(bare, /html\[data-motion-paused="true"\] \.site-snow \{ display: none; \}/);
  assert.match(bare, /@media \(prefers-reduced-motion: reduce\) \{ \.site-snow \{ display: none; \} \}/);
  assert.match(bare, /@media \(forced-colors: active\) \{ \.site-snow \{ display: none; \} \}/);
  assert.match(bare, /@media print \{ \.site-snow \{ display: none; \} \}/);

  // The temporary pause button's tooltip: Blank on ::before (its ::after is the tap area), Plain on ::after.
  assert.match(bare, /\.blank-icon-button\.site-snow-motion::before \{/);
  assert.doesNotMatch(bare, /\.blank-icon-button\.site-snow-motion::after/);
  assert.match(bare, /\.pl-tool\.site-snow-motion::after \{/);
});

test("keepSnowFalling paints frame 0, drives rAF, cancels when paused/reduced/hidden/pagehide, and survives swaps", () => {
  const makeCtx = () => {
    const calls = { drawImage: 0, clearRect: 0, drawn: [] };
    let translate = null;
    return {
      calls,
      setTransform(a, b, c, d, e, f) { translate = f || null; },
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
      // Vertical centre of the flake in canvas pixels, whether it was drawn upright or through a transform.
      drawImage(sprite, x, y, w, h) { calls.drawImage++; calls.drawn.push(translate ?? (y + h / 2) * 2); },
    };
  };
  const makeCanvas = (density = "home") => {
    const ctx = makeCtx();
    return Object.assign(new EventTarget(), {
      width: 0,
      height: 0,
      clientWidth: 1440,
      clientHeight: 900,
      isConnected: true,
      dataset: { snowDensity: density },
      getContext: () => ctx,
      _ctx: ctx,
    });
  };

  let activeCanvas = makeCanvas("home");
  let rafSeq = 0;
  const rafQueue = new Map();
  let cancelled = 0;
  const media = Object.assign(new EventTarget(), { matches: false });
  const dprQueries = new Map();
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
    matchMedia: (query) => {
      if (String(query).includes("resolution")) {
        if (!dprQueries.has(query)) dprQueries.set(query, Object.assign(new EventTarget(), { matches: true }));
        return dprQueries.get(query);
      }
      return media;
    },
    scrollY: 0,
    getComputedStyle: () => ({ color: "rgb(240, 236, 249)", getPropertyValue: () => " none" }),
    requestAnimationFrame: (cb) => { const id = ++rafSeq; rafQueue.set(id, cb); return id; },
    cancelAnimationFrame: (id) => { if (rafQueue.delete(id)) cancelled++; },
  });

  const stop = keepSnowFalling(doc, win);
  assert.equal(activeCanvas.width, 2880);
  assert.equal(activeCanvas.height, 1800);
  const frame0Draws = activeCanvas._ctx.calls.drawImage;
  assert.ok(
    frame0Draws >= Math.floor(HOME.count * 0.8) && frame0Draws <= HOME.count,
    `draws the visible flakes (${frame0Draws} of ${HOME.count}) at once and skips those off screen`,
  );
  assert.equal(rafQueue.size, 1, "schedules rAF when motion is active");

  // Step one rAF frame.
  const [[id1, cb1]] = [...rafQueue.entries()];
  rafQueue.delete(id1);
  cb1(16.7);
  assert.ok(activeCanvas._ctx.calls.drawImage > frame0Draws);

  // Pause via site:motion-change cancels rAF immediately.
  doc.documentElement.dataset.motionPaused = "true";
  doc.dispatchEvent(new CustomEvent("site:motion-change", { detail: { paused: true } }));
  assert.equal(rafQueue.size, 0, "pausing cancels rAF");
  assert.ok(cancelled >= 1);

  // Unpause resumes and paints immediately.
  doc.documentElement.dataset.motionPaused = "false";
  doc.dispatchEvent(new CustomEvent("site:motion-change", { detail: { paused: false } }));
  assert.equal(rafQueue.size, 1, "unpausing restarts rAF");

  // Scrolling while paused must not be saved up and released as a jump afterwards.
  const positions = () => activeCanvas._ctx.calls.drawn.splice(0);
  const nextFrame = (now) => {
    const [[id, cb]] = [...rafQueue.entries()];
    rafQueue.delete(id);
    positions();
    cb(now);
    return positions();
  };
  const scrollBy = (distance) => { win.scrollY += distance; win.dispatchEvent(new Event("scroll")); };
  // The nearest flakes are painted last, so the ends of two frames' lists are the same few flakes.
  const rise = (before, after) => median([1, 2, 3, 4, 5, 6, 7].map((k) => before.at(-k) - after.at(-k)));
  nextFrame(100);
  doc.documentElement.dataset.motionPaused = "true";
  doc.dispatchEvent(new CustomEvent("site:motion-change"));
  for (let i = 0; i < 10; i++) scrollBy(400);
  doc.documentElement.dataset.motionPaused = "false";
  doc.dispatchEvent(new CustomEvent("site:motion-change"));
  let from = nextFrame(200);
  assert.ok(rise(from, nextFrame(216)) < 0, "after a pause the snow just goes on falling");
  // Scrolling the page moves it; a jump to another place does not.
  scrollBy(300);
  from = nextFrame(232);
  assert.ok(rise(from, nextFrame(248)) > 1, "near flakes follow the page");
  for (let now = 264; now < 2000; now += 16) nextFrame(now);
  scrollBy(5000);
  from = nextFrame(2016);
  assert.ok(rise(from, nextFrame(2032)) < 0, "a jump is not camera movement");

  // bfcache pagehide cancels active rAF + pending resize syncRafId and clears backing store; pageshow resumes cleanly.
  win.dispatchEvent(new Event("resize"));
  assert.equal(rafQueue.size, 2, "resize queues coalesced syncRafId alongside active rAF");
  const clearBeforePageHide = activeCanvas._ctx.calls.clearRect;
  win.dispatchEvent(new Event("pagehide"));
  assert.equal(rafQueue.size, 0, "pagehide cancels both active rAF and queued syncRafId");
  assert.equal(activeCanvas._ctx.calls.clearRect, clearBeforePageHide + 1, "pagehide clears canvas backing store");
  win.dispatchEvent(new Event("pageshow"));
  assert.equal(rafQueue.size, 1, "pageshow resumes rAF");

  // content-visibility skipped state cancels rAF immediately, clears bitmap, and resumes when unskipped.
  const clearBeforeSkip = activeCanvas._ctx.calls.clearRect;
  activeCanvas.dispatchEvent(Object.assign(new Event("contentvisibilityautostatechange"), { skipped: true }));
  assert.equal(rafQueue.size, 0, "skipped content-visibility pauses rAF");
  assert.equal(activeCanvas._ctx.calls.clearRect, clearBeforeSkip + 1, "skipped content-visibility clears canvas bitmap");
  activeCanvas.dispatchEvent(Object.assign(new Event("contentvisibilityautostatechange"), { skipped: false }));
  assert.equal(rafQueue.size, 1, "visible content-visibility resumes rAF");

  // Astro swap into an article page binds the new canvas and draws synchronously with article density.
  activeCanvas = makeCanvas("article");
  doc.dispatchEvent(new Event("astro:after-swap"));
  assert.ok(activeCanvas._ctx.calls.drawImage > 0, "new canvas painted synchronously during swap");

  // DPR change triggers rAF-coalesced backing-store rebuild.
  win.devicePixelRatio = 1;
  dprQueries.get("(resolution: 2dppx)")?.dispatchEvent(new Event("change"));
  for (const [id, cb] of [...rafQueue.entries()]) {
    rafQueue.delete(id);
    cb(33.4);
  }
  assert.equal(activeCanvas.width, 1440, "DPR change 2 -> 1 resizes backing store cleanly");
  assert.equal(activeCanvas.height, 900);

  // Forced colors and print still cancel rAF independently of motion.
  media.matches = true;
  media.dispatchEvent(new Event("change"));
  assert.equal(rafQueue.size, 0, "forced colors and print cancel rAF");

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

  // Blank and Plain keep their motion buttons outside the snow season.
  for (const [file, cls] of [
    ["src/themes/blank/layouts/BlankLayout.astro", "blank-icon-button blank-theme-trigger site-snow-motion"],
    ["src/themes/plain/layouts/PlainLayout.astro", "pl-tool site-snow-motion"],
  ]) {
    const src = read(file);
    assert.match(
      src,
      new RegExp(`<button class="${cls}"[^>]*data-motion-toggle[^>]*data-motion-pause=\\{t\\("ema\\.motion\\.pause"\\)\\}`),
      file,
    );
    assert.doesNotMatch(src, /SEASONAL_SNOW_ENABLED/, file);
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
      removeItem: (k) => values.delete(k),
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
  assert.equal(values.get(MOTION_STORAGE_KEY), "play", "manual play overrides the browser request");
  assert.equal(doc.documentElement.dataset.motionPaused, "false");

  stopCmdk();
  stopMotion();
  media.matches = false;
  doc.dispatchEvent(new Event("site:motion-toggle"));
  assert.equal(values.get(MOTION_STORAGE_KEY), "play", "cleanup removed site:motion-toggle listener");
});
