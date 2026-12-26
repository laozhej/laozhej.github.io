import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import {
  EMA_SNOW_REPLACES_PETALS,
  OCTAGONAL_ARM_COUNT,
  OCTAGONAL_ARM_STEP,
  OCTAGONAL_CRYSTALS,
  SEASONAL_SNOW_ENABLED,
  SNOW_COUNT,
  SNOW_SPECIES,
  createSnowParticles,
  keepSnowFalling,
  parseCssRgb,
  particleWrapMargins,
  remapSnowParticles,
  seasonalSnowFlakes,
  snowDensityForPath,
  snowMotionScale,
  snowSwayOffset,
  snowTargetCount,
  snowVerticalSpeed,
  snowWrapBounds,
  stepSnowParticles,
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

test("seasonal flags and deterministic hybrid flakes blend fuller natural snow (~78%) with 8-pointed octagonal crystals (~22%)", () => {
  // Keep flag checks boolean-typed so flipping the 1-line SEASONAL_SNOW_ENABLED switch leaves npm test green.
  assert.equal(typeof SEASONAL_SNOW_ENABLED, "boolean");
  assert.equal(typeof EMA_SNOW_REPLACES_PETALS, "boolean");

  assert.deepEqual(SNOW_COUNT, {
    home: 176,
    page: 96,
    article: 52,
    phoneHome: 88,
    phonePage: 48,
    phoneArticle: 26,
  });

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
    assert.ok(flake.lift >= spec.lift[0] - 0.01 && flake.lift <= spec.lift[1] + 0.01, `${flake.species} lift ${flake.lift}`);
    assert.ok(flake.swayAmp1 >= spec.sway[0] - 0.05 && flake.swayAmp1 <= spec.sway[1] + 0.05, `${flake.species} sway ${flake.swayAmp1}`);
    assert.ok(flake.z >= spec.depth[0] - 0.01 && flake.z <= spec.depth[1] + 0.01, `${flake.species} z ${flake.z}`);
    assert.ok(flake.nx >= 0 && flake.nx < 1 && flake.ny >= 0 && flake.ny < 1, "normalized low-discrepancy coordinates");
    assert.ok(flake.darkAlpha >= spec.darkAlpha[0] - 0.01 && flake.darkAlpha <= spec.darkAlpha[1] + 0.01);
    assert.ok(flake.lightAlpha >= spec.lightAlpha[0] - 0.01 && flake.lightAlpha <= spec.lightAlpha[1] + 0.01);
    if (flake.isCrystal) {
      crystalCount++;
      shapesSeen.add(flake.shape);
      assert.ok([1, 2, 3].includes(flake.shape), `crystal shape ${flake.shape}`);
      assert.ok(flake.size >= 11.5 && flake.size <= 20.0, `octagonal crystal size ${flake.size}px`);
      assert.ok(flake.spinSpeed !== 0, "crystals rotate gently");
    } else {
      powderCount++;
      assert.equal(flake.shape, 0);
      assert.ok(flake.size >= 2.5 && flake.size <= 7.3, `natural soft snow stays crisp (${flake.size}px), never giant bokeh orbs`);
    }
  }

  assert.equal(powderCount, 137);
  assert.equal(crystalCount, 39);
  assert.deepEqual([...shapesSeen].sort((a, b) => a - b), [1, 2, 3]);
  assert.deepEqual([...speciesSeen].sort(), ["crystalMid", "crystalNear", "flurry-a", "flurry-b", "powder"]);
  assert.ok(flakes.some((f) => f.isCrystal && f.flutter) && flakes.some((f) => f.isCrystal && !f.flutter));

  // Verify all 3 crystal definitions are strictly 8-pointed / octagonal at exact 45° (Math.PI / 4) intervals.
  assert.equal(OCTAGONAL_ARM_COUNT, 8);
  assert.ok(Math.abs(OCTAGONAL_ARM_STEP - Math.PI / 4) < 1e-12);
  for (const id of [1, 2, 3]) {
    const crystal = OCTAGONAL_CRYSTALS[id];
    assert.ok(crystal, `crystal ${id} exists`);
    assert.equal(crystal.armCount, 8, `crystal ${id} has 8 arms`);
    assert.ok(Math.abs(crystal.armStep - Math.PI / 4) < 1e-12, `crystal ${id} uses exact Math.PI / 4 step`);
    assert.equal(crystal.hub.length, 8, `crystal ${id} has 8-vertex octagonal hub/lattice`);
    assert.equal(crystal.arms.length, 8, `crystal ${id} has exactly 8 radial arms`);
    assert.equal(crystal.chevrons.length, 8, `crystal ${id} has chevrons on all 8 arms`);
    for (let i = 0; i < 8; i++) {
      const expectedAngle = i * (Math.PI / 4) - Math.PI / 2;
      assert.ok(
        Math.abs(crystal.arms[i].angle - expectedAngle) < 1e-9,
        `crystal ${id} arm ${i} aligned at exact 45° step`,
      );
    }
  }

  // Ensure seasonal.mjs uses 8-arm Math.PI / 4 symmetry and contains no legacy 6-arm hex crystal loop.
  const src = read("src/core/features/seasonal.mjs");
  assert.match(src, /Math\.PI\s*\/\s*4/);
  assert.doesNotMatch(src, /Math\.PI\s*\/\s*3/);
  assert.doesNotMatch(src, /NAKAYA_CRYSTALS/);

  // Gentle organic winter breeze breathes smoothly between calm lulls and soft winter gusts.
  for (let t = 0; t < 120; t += 7) {
    const w = winterWind(t);
    assert.ok(w > -2 && w < 20, `gentle breeze ${w} px/s at t=${t}`);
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
      assert.ok(maxGap < 2.5 / count, `${name} (${count}) ${axis}: max gap ${maxGap.toFixed(4)} >= ${(2.5 / count).toFixed(4)}`);
    }
    const crystalList = shown.filter((f) => f.isCrystal);
    const crystals = crystalList.length;
    const fine = shown.length - crystals;
    assert.ok(crystals >= 6 && fine >= crystals * 3, `${name} (${count}): ${fine} fine + ${crystals} crystals`);

    // Frame-0 crystal minimum pairwise spacing: R2 stream guarantees no tight crystal clumps on any viewport.
    const viewW = name.startsWith("phone") ? 390 : 1440;
    const viewH = name.startsWith("phone") ? 844 : 900;
    let minNormDist = Infinity;
    let minPxDist = Infinity;
    for (let a = 0; a < crystalList.length; a++) {
      for (let b = a + 1; b < crystalList.length; b++) {
        const dx = crystalList[a].nx - crystalList[b].nx;
        const dy = crystalList[a].ny - crystalList[b].ny;
        minNormDist = Math.min(minNormDist, Math.hypot(dx, dy));
        minPxDist = Math.min(minPxDist, Math.hypot(dx * viewW, dy * viewH));
      }
    }
    assert.ok(
      minNormDist >= 0.09 && minPxDist >= 90,
      `${name} (${count}) crystal min spacing: norm=${minNormDist.toFixed(3)}, px=${minPxDist.toFixed(1)}px`,
    );
  }
});

test("viewport-responsive amplitude scaling, wrap buffers, depth buoyancy hierarchy, 30s coverage, and 60Hz/120Hz invariance", () => {
  // (a) Viewport-responsive amplitude & wind scaling across 360px, 390px, 1366px, 1440px, 1920px
  const widths = [360, 390, 1366, 1440, 1920];
  const scales = widths.map((w) => snowMotionScale(w, "home"));
  for (let i = 1; i < scales.length; i++) {
    assert.ok(scales[i].sway > scales[i - 1].sway, `sway scales monotonically from ${widths[i - 1]}px to ${widths[i]}px`);
    assert.ok(scales[i].wind > scales[i - 1].wind, `wind scales monotonically from ${widths[i - 1]}px to ${widths[i]}px`);
  }
  assert.equal(scales[0].sway, 0.42);
  assert.equal(scales[3].sway, 1);
  assert.equal(scales[4].sway, 1.18);
  // Clamps cleanly on ultrawide and dampens calmly on article views.
  assert.equal(snowMotionScale(2560, "home").sway, 1.18);
  assert.ok(snowMotionScale(1440, "article").sway < snowMotionScale(1440, "page").sway);
  assert.ok(snowMotionScale(1440, "page").sway < snowMotionScale(1440, "home").sway);

  // (b) Wrap buffers strictly clear maxRadius + maxSwayAmp on every viewport (zero edge clipping/popping)
  const baseFlakes = seasonalSnowFlakes(SNOW_COUNT.home);
  for (const [w, h, density] of [
    [360, 780, "home"],
    [390, 844, "home"],
    [1366, 620, "home"],
    [1440, 900, "home"],
    [1440, 900, "article"],
    [1920, 1080, "home"],
  ]) {
    const b = snowWrapBounds(w, h, density);
    assert.ok(b.wrapPadX > b.maxRadius + b.maxSwayAmp, `${w}x${h} ${density}: wrapPadX ${b.wrapPadX} > ${b.maxRadius + b.maxSwayAmp}`);
    assert.ok(b.wrapPadY > b.maxRadius, `${w}x${h} ${density}: wrapPadY ${b.wrapPadY} > ${b.maxRadius}`);
    assert.ok(b.topFade >= 40 && b.bottomFade >= 48, `${w}x${h} smooth vertical fade zones`);
    for (const f of baseFlakes) {
      const m = particleWrapMargins(f, w, h, b.scale.sway);
      const maxAbsSway = (f.swayAmp1 + f.swayAmp2) * b.scale.sway;
      assert.ok(m.padX > f.size * 0.5 + maxAbsSway, `particle ${f.species} padX ${m.padX} clears radius + maxSway`);
      assert.ok(m.padX <= b.wrapPadX, `particle padX stays within global wrapPadX`);
      // Verify analytical sway never exceeds (swayAmp1 + swayAmp2) * swayScale
      const offset = Math.abs(snowSwayOffset(f, 12.34, b.scale.sway));
      assert.ok(offset <= maxAbsSway + 1e-6);
    }
  }

  // (c) Depth-ordered vertical buoyancy & sway hierarchy (powder < flurry-a < flurry-b / crystalNear)
  const avg = (arr, fn) => arr.reduce((s, x) => s + fn(x), 0) / arr.length;
  const bySpecies = (sp) => baseFlakes.filter((f) => f.species === sp);
  assert.ok(avg(bySpecies("powder"), (f) => f.swayAmp1) < avg(bySpecies("flurry-a"), (f) => f.swayAmp1));
  assert.ok(avg(bySpecies("flurry-a"), (f) => f.swayAmp1) < avg(bySpecies("flurry-b"), (f) => f.swayAmp1));
  assert.ok(avg(bySpecies("crystalMid"), (f) => f.swayAmp1) < avg(bySpecies("crystalNear"), (f) => f.swayAmp1));
  assert.ok(avg(bySpecies("powder"), (f) => f.lift) < avg(bySpecies("flurry-a"), (f) => f.lift));
  assert.ok(avg(bySpecies("flurry-a"), (f) => f.lift) < avg(bySpecies("crystalNear"), (f) => f.lift));
  // Buoyancy keeps descent positive and slows flakes gently during peak gusts.
  const nearCrystal = bySpecies("crystalNear")[0];
  for (let t = 0; t < 60; t += 3) {
    const vy = snowVerticalSpeed(nearCrystal, t, 1);
    assert.ok(vy >= nearCrystal.speed * 0.61 && vy <= nearCrystal.speed * 1.06, `calm buoyant speed ${vy}`);
  }

  // (d) After 15s and 30s of continuous breeze + sway, coverage stays balanced across [0, W] x [0, H]
  // with zero upwind (left 15%) or downwind (right 15%) dead-zones on desktop and phone!
  for (const [label, w, h, count, density, minSide, minBandY] of [
    ["desktop-home", 1440, 900, SNOW_COUNT.home, "home", 14, 20],
    ["phone-home", 390, 844, SNOW_COUNT.phoneHome, "home", 6, 9],
    ["desktop-article", 1440, 900, SNOW_COUNT.article, "article", 4, 6],
  ]) {
    const scale = snowMotionScale(w, density);
    const particles = createSnowParticles(baseFlakes.slice(0, count), w, h, count, density);
    let simTime = 0;
    const dt = 1 / 60;
    for (const targetSec of [15, 30]) {
      const steps = Math.round((targetSec - simTime) * 60);
      for (let s = 0; s < steps; s++) {
        simTime += dt;
        stepSnowParticles(particles, dt, simTime, count, scale);
      }
      const visible = particles.filter((p) => p.x >= 0 && p.x <= w && p.y >= 0 && p.y <= h);
      const left15 = visible.filter((p) => p.x < w * 0.15).length;
      const right15 = visible.filter((p) => p.x > w * 0.85).length;
      const top20 = visible.filter((p) => p.y < h * 0.2).length;
      const bottom20 = visible.filter((p) => p.y > h * 0.8).length;
      assert.ok(left15 >= minSide, `${label} @ ${targetSec}s upwind left 15% has ${left15} (< ${minSide})`);
      assert.ok(right15 >= minSide, `${label} @ ${targetSec}s downwind right 15% has ${right15} (< ${minSide})`);
      assert.ok(top20 >= minBandY, `${label} @ ${targetSec}s top 20% has ${top20} (< ${minBandY})`);
      assert.ok(bottom20 >= minBandY, `${label} @ ${targetSec}s bottom 20% has ${bottom20} (< ${minBandY})`);
    }
  }

  // (e) 60Hz vs 120Hz frame-rate invariance over t = 5s (midpoint RK2 + analytical sway < 0.05px error)
  const scale1440 = snowMotionScale(1440, "home");
  const p60 = createSnowParticles(baseFlakes, 1440, 900, SNOW_COUNT.home, "home");
  const p120 = createSnowParticles(baseFlakes, 1440, 900, SNOW_COUNT.home, "home");
  for (let s = 1; s <= 300; s++) stepSnowParticles(p60, 1 / 60, s / 60, SNOW_COUNT.home, scale1440);
  for (let s = 1; s <= 600; s++) stepSnowParticles(p120, 1 / 120, s / 120, SNOW_COUNT.home, scale1440);
  for (let i = 0; i < p60.length; i++) {
    let dx = Math.abs(p60[i].x - p120[i].x);
    if (dx > p60[i].spanX * 0.5) dx = Math.abs(dx - p60[i].spanX);
    let dy = Math.abs(p60[i].y - p120[i].y);
    if (dy > p60[i].spanY * 0.5) dy = Math.abs(dy - p60[i].spanY);
    assert.ok(dx < 0.05 && dy < 0.05, `flake ${i} 60Hz vs 120Hz drift dx=${dx.toFixed(4)} dy=${dy.toFixed(4)}`);
  }

  // (f) Resize remap preserves smooth torus coverage without clumping or NaN coordinates
  remapSnowParticles(p60, 390, 844, "home", 5);
  const visPhone = p60.slice(0, SNOW_COUNT.phoneHome).filter((p) => p.x >= 0 && p.x <= 390 && p.y >= 0 && p.y <= 844);
  assert.ok(visPhone.length >= 55 && visPhone.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y)));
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

test("snow.css and SeasonalSnow.astro obey anti-slop, token, layering, dynamic viewport, and hard-stop contracts", () => {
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

  // Layering, containment, dynamic viewport height with fallback, and color token inheritance.
  const containerBlock = bare.match(/\.site-snow \{[\s\S]*?\n\}/)?.[0] ?? "";
  assert.match(containerBlock, /--snow-ink:\s*#86909b;/);
  assert.match(containerBlock, /color:\s*var\(--snow-ink\);/);
  assert.match(containerBlock, /position:\s*fixed;/);
  assert.match(containerBlock, /height:\s*100%;/);
  assert.match(containerBlock, /height:\s*100dvh;/);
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

test("keepSnowFalling paints frame 0, drives rAF, cancels when paused/reduced/hidden/pagehide, and survives swaps", () => {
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
    getComputedStyle: () => ({ color: "rgb(240, 236, 249)" }),
    requestAnimationFrame: (cb) => { const id = ++rafSeq; rafQueue.set(id, cb); return id; },
    cancelAnimationFrame: (id) => { if (rafQueue.delete(id)) cancelled++; },
  });

  const stop = keepSnowFalling(doc, win);
  assert.equal(activeCanvas.width, 2880);
  assert.equal(activeCanvas.height, 1800);
  const frame0Draws = activeCanvas._ctx.calls.drawImage;
  assert.ok(
    frame0Draws >= Math.floor(SNOW_COUNT.home * 0.8) && frame0Draws <= SNOW_COUNT.home,
    `draws visible subset (${frame0Draws}/${SNOW_COUNT.home}) synchronously on frame 0 while culling offscreen wings`,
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
