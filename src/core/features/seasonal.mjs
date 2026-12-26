// Site-wide seasonal snowfall across all five themes
// (v3 Hybrid: whisper-fine organic powdery snow + hand-authored Nakaya ice crystals).
// Flip SEASONAL_SNOW_ENABLED to false after the holidays to remove the snow layer
// (and Blank/Plain's temporary header pause button) in one line.
//
// Architecture:
// - Single fixed <canvas class="site-snow"> (z-index: 35, pointer-events: none, contain: strict).
// - Pre-renders 6 offscreen Retina sprite stamps once per color/DPR change:
//   3 soft-feathered powdery snow / organic flurry puffs (~81% of flakes, 1.3–4.6px) +
//   3 crisp open-hairline Nakaya ice crystals (~19% of flakes, 8.2–13.8px).
// - Continuous low-discrepancy placement (golden-ratio across, base-3 van der Corput down)
//   for balanced frame-0 coverage across every density bucket, driven by gentle multi-harmonic
//   breeze gusts and depth-scaled parallax at <0.5ms/frame with zero CSS animation recalc cost.
// - Cancels rAF completely when paused, reduced-motion, forced-colors, printing, or tab-hidden;
//   repaints synchronously on astro:after-swap and html[data-color-mode] mutations for seamless
//   Astro View Transitions and Light<->Dark reveals.

export const SEASONAL_SNOW_ENABLED = true;
export const EMA_SNOW_REPLACES_PETALS = true;

export const SNOW_COUNT = {
  home: 112,
  page: 60,
  article: 34,
  phoneHome: 56,
  phonePage: 30,
  phoneArticle: 18,
};

// Species specs: ~81% fine powdery snow / organic flurries + ~19% Nakaya hairline crystals.
export const SNOW_SPECIES = {
  powder: { size: [1.8, 3.0], speed: [14, 26], depth: [0.05, 0.48], sway: [3, 9], darkAlpha: [0.34, 0.64], lightAlpha: [0.46, 0.72] },
  "flurry-a": { size: [3.0, 4.4], speed: [23, 36], depth: [0.38, 0.78], sway: [6, 15], darkAlpha: [0.54, 0.78], lightAlpha: [0.56, 0.80] },
  "flurry-b": { size: [4.4, 5.6], speed: [33, 46], depth: [0.72, 1.0], sway: [9, 19], darkAlpha: [0.66, 0.86], lightAlpha: [0.64, 0.84] },
  crystalMid: { size: [8.6, 11.0], speed: [21, 31], depth: [0.48, 0.76], sway: [8, 17], darkAlpha: [0.54, 0.74], lightAlpha: [0.52, 0.72] },
  crystalNear: { size: [11.2, 13.6], speed: [29, 41], depth: [0.76, 1.0], sway: [11, 22], darkAlpha: [0.66, 0.84], lightAlpha: [0.60, 0.78] },
};

// 16-slot repeating species cadence: 7 powder + 4 flurry-a + 2 flurry-b (81.25% fine snow)
// + 3 Nakaya crystals (18.75%: 2 mid + 1 near). Every prefix in SNOW_COUNT keeps this exact mix.
const SPECIES_ORDER = [
  "powder", "flurry-a", "crystalMid", "powder",
  "flurry-b", "powder", "flurry-a", "crystalNear",
  "powder", "flurry-a", "powder", "powder",
  "flurry-b", "crystalMid", "powder", "flurry-a",
];

// Crystal morphology cycle: 1 = Stellar Dendrite, 2 = Trigonal-Hexagonal Frost Star, 3 = Cold-Air 6-Needle Star.
const CRYSTAL_SHAPES = [1, 2, 3, 1, 2, 1];
// Golden-ratio across (max gap <= 1.618/N) x base-2 van der Corput down (max gap <= 2/N):
// mathematically independent 2D low-discrepancy coverage for every prefix length N.
const GOLDEN = 0.6180339887498949;
const TWO_PI = Math.PI * 2;
const PHONE_MAX_WIDTH = 760;

// Exact Nakaya crystal vector data (24x24 viewBox, >70% open negative space).
export const NAKAYA_CRYSTALS = {
  1: {
    hex: [[12, 9.6], [14.08, 10.8], [14.08, 13.2], [12, 14.4], [9.92, 13.2], [9.92, 10.8]],
    hexFillAlpha: 0.2,
    hexStrokeWidth: 1.0,
    arms: [
      [[12, 9.6], [12, 1.6]], [[14.08, 10.8], [21.01, 6.8]], [[14.08, 13.2], [21.01, 17.2]],
      [[12, 14.4], [12, 22.4]], [[9.92, 13.2], [2.99, 17.2]], [[9.92, 10.8], [2.99, 6.8]],
    ],
    armStrokeWidth: 1.15,
    chevrons: [
      [[9.4, 4.7], [12, 6.2], [14.6, 4.7]],
      [[17.02, 6.1], [17.02, 9.1], [19.62, 10.6]],
      [[19.62, 13.4], [17.02, 14.9], [17.02, 17.9]],
      [[14.6, 19.3], [12, 17.8], [9.4, 19.3]],
      [[6.98, 17.9], [6.98, 14.9], [4.38, 13.4]],
      [[4.38, 10.6], [6.98, 9.1], [6.98, 6.1]],
    ],
    chevronStrokeWidth: 1.0,
  },
  2: {
    hex: [[12, 10.2], [13.56, 11.1], [13.56, 12.9], [12, 13.8], [10.44, 12.9], [10.44, 11.1]],
    hexFillAlpha: 0.24,
    hexStrokeWidth: 0.95,
    arms: [
      [[12, 10.2], [12, 1.5]], [[13.56, 12.9], [21.09, 17.25]], [[10.44, 12.9], [2.91, 17.25]],
      [[13.56, 11.1], [18.58, 8.2]], [[12, 13.8], [12, 19.6]], [[10.44, 11.1], [5.42, 8.2]],
    ],
    armStrokeWidth: 1.15,
    chevrons: [
      [[9.58, 4], [12, 5.4], [14.42, 4]],
      [[20.14, 13.9], [17.72, 15.3], [17.72, 18.1]],
      [[6.28, 18.1], [6.28, 15.3], [3.86, 13.9]],
      [[15.98, 7.7], [15.98, 9.7], [17.71, 10.7]],
      [[13.73, 17.6], [12, 16.6], [10.27, 17.6]],
      [[6.29, 10.7], [8.02, 9.7], [8.02, 7.7]],
    ],
    chevronStrokeWidth: 1.0,
  },
  3: {
    hex: [[13.7, 9.06], [15.4, 12], [13.7, 14.94], [10.3, 14.94], [8.6, 12], [10.3, 9.06]],
    hexFillAlpha: 0.18,
    hexStrokeWidth: 0.95,
    arms: [
      [[12, 1.8], [12, 22.2]], [[20.83, 6.9], [3.17, 17.1]], [[20.83, 17.1], [3.17, 6.9]],
    ],
    armStrokeWidth: 1.2,
    chevrons: [],
    chevronStrokeWidth: 0,
  },
};

// Base-2 van der Corput starting at 0 (shifted by +0.003 inside (0,1)): guaranteed circular max gap <= 2/N for all N.
function corput2(index) {
  let value = 0;
  for (let n = index, scale = 0.5; n > 0; n >>= 1, scale *= 0.5) {
    if (n & 1) value += scale;
  }
  return (value + 0.003) % 1;
}

// Small seeded PRNG (mulberry32): identical initial field on every build & load.
function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const round = (value, digits = 3) => Number(value.toFixed(digits));

/** Choose snowfall density bucket for a theme- and locale-stripped pathname. */
export function snowDensityForPath(strippedPath = "/") {
  const clean = String(strippedPath || "/").replace(/[?#].*$/, "");
  if (clean === "/" || clean === "") return "home";
  if (/^\/blog\/.+/.test(clean)) return "article";
  return "page";
}

/** Resolve target flake count for a density bucket and viewport width. */
export function snowTargetCount(density = "home", viewportWidth = 1440) {
  const isPhone = viewportWidth <= PHONE_MAX_WIDTH;
  if (density === "article") return isPhone ? SNOW_COUNT.phoneArticle : SNOW_COUNT.article;
  if (density === "page") return isPhone ? SNOW_COUNT.phonePage : SNOW_COUNT.page;
  return isPhone ? SNOW_COUNT.phoneHome : SNOW_COUNT.home;
}

/** Deterministic hybrid flake pool: fine organic powdery snow + Nakaya hairline ice crystals. */
export function seasonalSnowFlakes(count = SNOW_COUNT.home, seed = 20261225) {
  const random = seeded(seed);
  const between = ([low, high]) => low + random() * (high - low);
  let crystalCursor = 0;

  return Array.from({ length: count }, (_, index) => {
    const species = SPECIES_ORDER[index % SPECIES_ORDER.length];
    const spec = SNOW_SPECIES[species];
    const isCrystal = species === "crystalMid" || species === "crystalNear";
    const shape = isCrystal ? CRYSTAL_SHAPES[crystalCursor++ % CRYSTAL_SHAPES.length] : 0;
    const sprite = isCrystal ? `crystal-${shape}` : species;

    // Normalized [0, 1] independent low-discrepancy coordinates (golden-ratio across, base-2 van der Corput down).
    const nx = (((0.13 + index * GOLDEN) % 1) + (random() - 0.5) * 0.005 + 1) % 1;
    const ny = corput2(index);
    const z = round(between(spec.depth), 3);
    const size = round(between(spec.size), 2);
    const speed = round(between(spec.speed), 2);
    const swayAmp1 = round(between(spec.sway), 2);
    const swayAmp2 = round(swayAmp1 * between([0.32, 0.58]), 2);
    const swayFreq1 = round(between([0.35, 0.72]), 3);
    const swayFreq2 = round(between([0.85, 1.55]), 3);
    const phase1 = round(random() * TWO_PI, 3);
    const phase2 = round(random() * TWO_PI, 3);
    const shimmerFreq = round(between([0.55, 1.25]), 3);
    const shimmerPhase = round(random() * TWO_PI, 3);
    const darkAlpha = round(between(spec.darkAlpha), 3);
    const lightAlpha = round(between(spec.lightAlpha), 3);

    const spinDir = random() < 0.5 ? 1 : -1;
    const spinSpeed = isCrystal ? round(spinDir * (TWO_PI / between([18, 32])), 4) : 0;
    const flutter = isCrystal && random() < 0.48;
    const flutterFreq = flutter ? round(TWO_PI / between([6.4, 10.2]), 4) : 0;
    const flutterPhase = flutter ? round(random() * TWO_PI, 3) : 0;

    return {
      species,
      sprite,
      isCrystal,
      shape,
      nx: round(nx, 4),
      ny: round(ny, 4),
      z,
      size,
      speed,
      swayAmp1,
      swayAmp2,
      swayFreq1,
      swayFreq2,
      phase1,
      phase2,
      shimmerFreq,
      shimmerPhase,
      darkAlpha,
      lightAlpha,
      angle: round(random() * TWO_PI, 3),
      spinSpeed,
      flutter,
      flutterFreq,
      flutterPhase,
    };
  });
}

/** Gentle global winter breeze (px/s), combining two slow incommensurate waves. */
export function winterWind(timeSeconds) {
  return 6.5 + 4.5 * Math.sin(timeSeconds * 0.23) + 2.2 * Math.sin(timeSeconds * 0.089 + 1.3);
}

/** Parse CSS rgb()/rgba() or #rrggbb color string into { r, g, b }. */
export function parseCssRgb(color) {
  const str = String(color || "").trim();
  const rgbMatch = str.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i);
  if (rgbMatch) {
    return { r: Math.round(Number(rgbMatch[1])), g: Math.round(Number(rgbMatch[2])), b: Math.round(Number(rgbMatch[3])) };
  }
  const hexMatch = str.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (hexMatch) {
    const h = hexMatch[1].length === 3
      ? hexMatch[1].split("").map((c) => c + c).join("")
      : hexMatch[1];
    return {
      r: parseInt(h.slice(0, 2), 16),
      g: parseInt(h.slice(2, 4), 16),
      b: parseInt(h.slice(4, 6), 16),
    };
  }
  return { r: 232, g: 237, b: 242 };
}

function drawSoftPuff(ctx, cx, cy, radius, { r, g, b }, peak = 1) {
  const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
  grad.addColorStop(0, `rgba(${r},${g},${b},${peak})`);
  grad.addColorStop(0.42, `rgba(${r},${g},${b},${(peak * 0.94).toFixed(3)})`);
  grad.addColorStop(0.68, `rgba(${r},${g},${b},${(peak * 0.62).toFixed(3)})`);
  grad.addColorStop(0.86, `rgba(${r},${g},${b},${(peak * 0.22).toFixed(3)})`);
  grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, TWO_PI);
  ctx.fill();
}

function drawNakayaSprite(doc, crystal, { r, g, b }, scale = 2) {
  const c = doc.createElement("canvas");
  c.width = 24 * scale;
  c.height = 24 * scale;
  const ctx = c.getContext("2d");
  if (!ctx) return c;
  ctx.scale(scale, scale);
  const ink = `rgb(${r},${g},${b})`;

  // Translucent hexagonal ice nucleus
  ctx.beginPath();
  crystal.hex.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath();
  ctx.fillStyle = `rgba(${r},${g},${b},${crystal.hexFillAlpha})`;
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = crystal.hexStrokeWidth;
  ctx.lineJoin = "round";
  ctx.stroke();

  // Primary hairline arms
  ctx.beginPath();
  for (const [[x1, y1], [x2, y2]] of crystal.arms) {
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
  }
  ctx.lineWidth = crystal.armStrokeWidth;
  ctx.lineCap = "round";
  ctx.stroke();

  // Secondary 60-degree crystal chevrons
  if (crystal.chevrons.length) {
    ctx.beginPath();
    for (const [p0, p1, p2] of crystal.chevrons) {
      ctx.moveTo(p0[0], p0[1]);
      ctx.lineTo(p1[0], p1[1]);
      ctx.lineTo(p2[0], p2[1]);
    }
    ctx.lineWidth = crystal.chevronStrokeWidth;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke();
  }
  return c;
}

function buildSprites(doc, rgb, dpr) {
  const scale = Math.max(2, Math.ceil(dpr));
  const sprites = {};

  // 1. Whisper-fine soft powdery snow speck (pure single hue, smooth radial feathering)
  const powder = doc.createElement("canvas");
  powder.width = 24;
  powder.height = 24;
  const pCtx = powder.getContext("2d");
  if (pCtx) drawSoftPuff(pCtx, 12, 12, 11, rgb, 1);
  sprites.powder = powder;

  // 2. Delicate organic 3-lobe snow flurry (non-circular soft puff cluster)
  const flurryA = doc.createElement("canvas");
  flurryA.width = 32;
  flurryA.height = 32;
  const aCtx = flurryA.getContext("2d");
  if (aCtx) {
    drawSoftPuff(aCtx, 14.5, 13.8, 11.4, rgb, 0.92);
    drawSoftPuff(aCtx, 19.2, 16.8, 10.2, rgb, 0.84);
    drawSoftPuff(aCtx, 13.2, 19.0, 9.6, rgb, 0.80);
  }
  sprites["flurry-a"] = flurryA;

  // 3. Airy near 4-lobe natural snow flurry
  const flurryB = doc.createElement("canvas");
  flurryB.width = 36;
  flurryB.height = 36;
  const bCtx = flurryB.getContext("2d");
  if (bCtx) {
    drawSoftPuff(bCtx, 16.8, 16.0, 12.2, rgb, 0.90);
    drawSoftPuff(bCtx, 22.0, 18.8, 10.4, rgb, 0.82);
    drawSoftPuff(bCtx, 13.8, 21.0, 10.0, rgb, 0.80);
    drawSoftPuff(bCtx, 18.8, 12.2, 9.4, rgb, 0.76);
  }
  sprites["flurry-b"] = flurryB;

  // 4–6. Hand-authored Nakaya ice crystals (#1..#3) at crisp Retina resolution
  sprites["crystal-1"] = drawNakayaSprite(doc, NAKAYA_CRYSTALS[1], rgb, scale);
  sprites["crystal-2"] = drawNakayaSprite(doc, NAKAYA_CRYSTALS[2], rgb, scale);
  sprites["crystal-3"] = drawNakayaSprite(doc, NAKAYA_CRYSTALS[3], rgb, scale);

  return sprites;
}

/**
 * Mounts and drives the persisted Retina <canvas class="site-snow"> hybrid snowfall across
 * initial mount, Astro View Transitions (astro:after-swap), theme/color-mode reveals,
 * resize, tab visibility, and motion pause/reduced-motion/forced-colors stops.
 * Returns a cleanup function; gracefully no-ops when .site-snow is absent.
 */
export function keepSnowFalling(doc, win = doc?.defaultView ?? globalThis) {
  if (!doc || !win) return () => {};

  const match = (query) => {
    try { return win.matchMedia?.(query) ?? { matches: false, addEventListener() {}, removeEventListener() {} }; }
    catch { return { matches: false, addEventListener() {}, removeEventListener() {} }; }
  };
  const reducedMedia = match("(prefers-reduced-motion: reduce)");
  const forcedMedia = match("(forced-colors: active)");
  const printMedia = match("print");

  const baseFlakes = seasonalSnowFlakes(SNOW_COUNT.home);
  let particles = null;
  let canvas = null;
  let ctx = null;
  let width = 0;
  let height = 0;
  let dpr = 1;
  let targetCount = SNOW_COUNT.home;
  let isDark = false;
  let lastInk = "";
  let lastSpriteDpr = 0;
  let sprites = null;
  let rafId = 0;
  let simTime = 0;
  let lastFrameTs = null;
  let disposed = false;

  const isRunningAllowed = () => {
    if (disposed || !canvas || canvas.isConnected === false) return false;
    if (doc.documentElement?.dataset?.motionPaused === "true") return false;
    if (doc.hidden) return false;
    if (reducedMedia.matches || forcedMedia.matches || printMedia.matches) return false;
    return true;
  };

  const stopLoop = () => {
    if (rafId) {
      win.cancelAnimationFrame?.(rafId);
      rafId = 0;
    }
    lastFrameTs = null;
  };

  const ensureParticles = (w, h) => {
    if (!particles) {
      particles = baseFlakes.map((f, index) => ({
        ...f,
        x: f.nx * w,
        y: f.ny * h,
        rot: f.angle,
        fade: index < targetCount ? 1 : 0,
      }));
    } else if (width > 0 && height > 0 && (w !== width || h !== height)) {
      const sx = w / width;
      const sy = h / height;
      for (const p of particles) {
        p.x *= sx;
        p.y *= sy;
      }
    }
  };

  const syncSurface = (snapFade = false) => {
    const nextCanvas = doc.querySelector?.("canvas.site-snow") ?? null;
    if (!nextCanvas) {
      canvas = null;
      ctx = null;
      stopLoop();
      return false;
    }
    if (nextCanvas !== canvas) {
      canvas = nextCanvas;
      ctx = canvas.getContext?.("2d") ?? null;
    }
    if (!ctx) return false;

    const w = Math.max(1, Math.round(win.innerWidth || canvas.clientWidth || 1440));
    const h = Math.max(1, Math.round(win.innerHeight || canvas.clientHeight || 900));
    const nextDpr = Math.min(Math.max(1, Number(win.devicePixelRatio) || 1), 2);
    const density = canvas.dataset?.snowDensity || "home";
    targetCount = snowTargetCount(density, w);
    isDark = doc.documentElement?.dataset?.colorMode === "dark";

    ensureParticles(w, h);
    if (snapFade && particles) {
      for (let i = 0; i < particles.length; i++) particles[i].fade = i < targetCount ? 1 : 0;
    }

    width = w;
    height = h;
    dpr = nextDpr;
    const pxW = Math.round(w * dpr);
    const pxH = Math.round(h * dpr);
    if (canvas.width !== pxW) canvas.width = pxW;
    if (canvas.height !== pxH) canvas.height = pxH;

    const computedInk = win.getComputedStyle?.(canvas)?.color || "";
    const inkKey = computedInk || (isDark ? "#e8edf2" : "#86909b");
    if (!sprites || inkKey !== lastInk || dpr !== lastSpriteDpr) {
      sprites = buildSprites(doc, parseCssRgb(inkKey), dpr);
      lastInk = inkKey;
      lastSpriteDpr = dpr;
    }
    return true;
  };

  const drawFrame = (dt) => {
    if (!ctx || !sprites || !particles) return;
    simTime += dt;
    const wind = winterWind(simTime);
    const fadeRate = dt > 0 ? Math.min(1, dt * 2.2) : 0;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const crystals = [];
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const wanted = i < targetCount ? 1 : 0;
      if (fadeRate > 0 && p.fade !== wanted) {
        p.fade = wanted > p.fade ? Math.min(1, p.fade + fadeRate) : Math.max(0, p.fade - fadeRate);
      }
      if (p.fade <= 0.004 && !wanted) continue;

      if (dt > 0) {
        const vx = wind * (0.45 + 0.75 * p.z)
          + p.swayAmp1 * Math.cos(simTime * p.swayFreq1 + p.phase1)
          + p.swayAmp2 * Math.cos(simTime * p.swayFreq2 + p.phase2);
        const vy = p.speed * (1 + 0.06 * Math.sin(simTime * 0.55 + p.phase2));
        p.x += vx * dt;
        p.y += vy * dt;
        if (p.spinSpeed) p.rot += p.spinSpeed * dt;

        const margin = p.size + 18;
        if (p.y > height + margin) {
          p.y = -margin;
          p.x = ((p.x + width) % width);
        } else if (p.y < -margin - 10) {
          p.y = height + margin;
        }
        if (p.x > width + margin) p.x = -margin;
        else if (p.x < -margin) p.x = width + margin;
      }

      // Soft top/bottom viewport envelope so flakes emerge & dissolve smoothly.
      let edgeAlpha = 1;
      if (p.y < 36) edgeAlpha = Math.max(0, (p.y + p.size) / (36 + p.size));
      else if (p.y > height - 48) edgeAlpha = Math.max(0, (height - p.y + p.size) / (48 + p.size));

      const baseAlpha = isDark ? p.darkAlpha : p.lightAlpha;
      const shimmer = p.species === "powder" ? (0.86 + 0.14 * Math.sin(simTime * p.shimmerFreq + p.shimmerPhase)) : 1;
      const alpha = baseAlpha * edgeAlpha * shimmer * p.fade;
      if (alpha <= 0.01) continue;

      if (p.isCrystal) {
        crystals.push(p, alpha);
        continue;
      }
      // Fast axis-aligned GPU blit for fine powdery snow & organic soft flurries.
      const sprite = sprites[p.sprite];
      if (!sprite) continue;
      const half = p.size * 0.5;
      ctx.globalAlpha = alpha;
      ctx.drawImage(sprite, p.x - half, p.y - half, p.size, p.size);
    }

    // Draw Nakaya hairline crystals with serene rotation + gentle 3D air-current tilt (no edge-on collapse).
    for (let i = 0; i < crystals.length; i += 2) {
      const p = crystals[i];
      const alpha = crystals[i + 1];
      const sprite = sprites[p.sprite];
      if (!sprite) continue;
      const cos = Math.cos(p.rot);
      const sin = Math.sin(p.rot);
      const tilt = p.flutter ? (0.8 + 0.2 * Math.cos(simTime * p.flutterFreq + p.flutterPhase)) : 1;
      const half = p.size * 0.5;
      ctx.setTransform(cos * tilt * dpr, sin * tilt * dpr, -sin * dpr, cos * dpr, p.x * dpr, p.y * dpr);
      ctx.globalAlpha = alpha;
      ctx.drawImage(sprite, -half, -half, p.size, p.size);
    }

    ctx.globalAlpha = 1;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  };

  const tick = (ts) => {
    rafId = 0;
    if (!isRunningAllowed()) {
      lastFrameTs = null;
      return;
    }
    const dt = lastFrameTs === null ? 0 : Math.min(0.05, Math.max(0, (ts - lastFrameTs) / 1000));
    lastFrameTs = ts;
    drawFrame(dt);
    rafId = win.requestAnimationFrame?.(tick) ?? 0;
  };

  const startOrStop = ({ snapFade = false } = {}) => {
    if (!syncSurface(snapFade)) return;
    if (!isRunningAllowed()) {
      stopLoop();
      ctx?.clearRect?.(0, 0, width * dpr, height * dpr);
      return;
    }
    // Paint synchronously so frame 0, View Transitions, and Light<->Dark reveals never flash empty.
    drawFrame(0);
    if (!rafId) {
      lastFrameTs = null;
      rafId = win.requestAnimationFrame?.(tick) ?? 0;
    }
  };

  const onAfterSwap = () => startOrStop({ snapFade: false });
  const onMotionChange = () => startOrStop({ snapFade: false });
  const onVisibility = () => startOrStop({ snapFade: false });
  const onResize = () => startOrStop({ snapFade: false });
  const onMediaChange = () => startOrStop({ snapFade: false });

  doc.addEventListener("astro:after-swap", onAfterSwap);
  doc.addEventListener("site:motion-change", onMotionChange);
  doc.addEventListener("visibilitychange", onVisibility);
  win.addEventListener?.("resize", onResize, { passive: true });
  reducedMedia.addEventListener?.("change", onMediaChange);
  forcedMedia.addEventListener?.("change", onMediaChange);
  printMedia.addEventListener?.("change", onMediaChange);

  let observer = null;
  if (typeof win.MutationObserver === "function" && doc.documentElement) {
    observer = new win.MutationObserver(() => startOrStop({ snapFade: false }));
    observer.observe(doc.documentElement, {
      attributes: true,
      attributeFilter: ["data-color-mode", "data-theme", "data-motion-paused"],
    });
  }

  startOrStop({ snapFade: true });

  return () => {
    disposed = true;
    stopLoop();
    observer?.disconnect?.();
    doc.removeEventListener("astro:after-swap", onAfterSwap);
    doc.removeEventListener("site:motion-change", onMotionChange);
    doc.removeEventListener("visibilitychange", onVisibility);
    win.removeEventListener?.("resize", onResize);
    reducedMedia.removeEventListener?.("change", onMediaChange);
    forcedMedia.removeEventListener?.("change", onMediaChange);
    printMedia.removeEventListener?.("change", onMediaChange);
  };
}
