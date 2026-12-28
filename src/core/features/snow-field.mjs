// The snow itself: how many flakes there are, how big they look, how they move and what they are drawn with.
// Pure functions (plus the canvas sprites at the end); seasonal.mjs owns the <canvas>, the frame loop and the page
// lifecycle.
//
// The picture is a camera looking into a volume of falling snow, so one number per flake (its apparent size)
// decides everything that perspective decides in real snow:
// - many tiny distant flakes, few large near ones (a power law, not size classes in fixed proportions);
// - near flakes cross the screen faster, and slip a little out of focus;
// - all flakes share one breeze, so they slant together, and one slowly turning turbulence field, so neighbours
//   drift together instead of each swinging on a sine wave of its own.
// Positions are plain random on purpose: evenly spread points read as a pattern, real snow has clumps and gaps.

const TWO_PI = Math.PI * 2;
const between = (random, low, high) => low + random() * (high - low);

/** Small seeded PRNG (mulberry32), so the field is the same in every browser and in the tests. */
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

/* ---------- How much snow ---------- */

/**
 * Flakes per million CSS pixels of viewport, so a phone and a 2560px monitor get the same weather. `largest` keeps
 * the near flakes out of pages people read; `pace` calms the fall there.
 */
export const SNOW_DENSITY = {
  home: { perMegapixel: 270, min: 95, max: 680, largest: 20, pace: 1 },
  page: { perMegapixel: 170, min: 60, max: 430, largest: 15, pace: 0.9 },
  article: { perMegapixel: 85, min: 30, max: 210, largest: 13, pace: 0.78 },
};

export const SNOW_POOL = SNOW_DENSITY.home.max;

/** Density bucket for a pathname without its theme and locale prefix. */
export function snowDensityForPath(strippedPath = "/") {
  const clean = String(strippedPath || "/").replace(/[?#].*$/, "");
  if (clean === "/" || clean === "") return "home";
  if (/^\/blog\/.+/.test(clean)) return "article";
  return "page";
}

export function snowTargetCount(density, width, height) {
  const { perMegapixel, min, max } = SNOW_DENSITY[density] ?? SNOW_DENSITY.home;
  return Math.round(Math.min(max, Math.max(min, perMegapixel * width * height / 1e6)));
}

/** Backing-store ratio: up to 2x, less on very large windows. Soft flakes do not need every pixel of a 5K screen. */
export function snowPixelRatio(width, height, devicePixelRatio = 1) {
  const budget = Math.sqrt(7e6 / Math.max(1, width * height));
  return Math.max(1, Math.min(2, devicePixelRatio || 1, budget));
}

/* ---------- The flakes ---------- */

export const FLAKE_SIZE = [3, 20]; // CSS px across including the soft edge, farthest to nearest
const SIZE_EXPONENT = 2.5; // N(size) ~ size^-2.5; an evenly filled view cone would be -4, which leaves almost no near flakes
const FOCUS_LIMIT = 11; // larger (nearer) flakes are out of focus

// Sprite tiers by apparent size: [upper size limit, sprite kind, number of shapes].
export const FLAKE_TIERS = [
  [4.6, "speck", 2],
  [FOCUS_LIMIT, "clump", 7],
  [Infinity, "near", 4],
];

function sizeAt(u) {
  const [small, large] = FLAKE_SIZE;
  const e = 1 - SIZE_EXPONENT;
  return (small ** e + u * (large ** e - small ** e)) ** (1 / e);
}

function opacityAt(size) {
  // Distant flakes fade into the air, flakes in focus are the most solid, blurred near ones let the page through.
  if (size <= FOCUS_LIMIT) return 0.55 + 0.4 * Math.min(1, (size - FLAKE_SIZE[0]) / 5);
  return 0.95 - 0.4 * (size - FOCUS_LIMIT) / (FLAKE_SIZE[1] - FOCUS_LIMIT);
}

/** The flake pool. The first N flakes are a fair sample of all sizes, so any count shows the same kind of snow. */
export function createSnowFlakes(count = SNOW_POOL, seed = 20261225) {
  const random = seeded(seed);
  return Array.from({ length: count }, (_, index) => {
    // Sizes are stratified (golden ratio) so a small pool still has its few near flakes; positions are not.
    const size = sizeAt((0.37 + index * 0.6180339887498949) % 1);
    const [, kind, shapes] = FLAKE_TIERS.find(([limit]) => size <= limit);
    // Most flakes barely wobble, a few swing widely.
    const swing = between(random, 0.25, 1) ** 2;
    return {
      size,
      depth: size / FLAKE_SIZE[1], // apparent scale: 1 at the lens, ~0.14 far away
      sprite: `${kind}-${Math.floor(random() * shapes)}`,
      opacity: opacityAt(size) * between(random, 0.82, 1),
      u: random(),
      v: random(),
      layer: random() * 40, // third coordinate in the turbulence field
      heft: between(random, 0.8, 1.2), // denser flakes fall faster
      flutter: size * 1.5 * swing,
      flutterRate: TWO_PI * between(random, 0.2, 0.52),
      flutterPhase: random() * TWO_PI,
      angle: random() * TWO_PI,
      spin: between(random, -0.5, 0.5),
      tumbleRate: between(random, 0.5, 1.5),
      tumblePhase: random() * TWO_PI,
    };
  });
}

/* ---------- The air ---------- */

const FALL_SPEED = 132; // px/s of a flake right at the lens; distant ones are slower in proportion to their size

/** Sideways speed of the breeze as a share of the fall speed: long lulls, slow gusts, now and then nearly still. */
export function breeze(time) {
  return 0.3
    + 0.2 * Math.sin(time * 0.127 + 0.4)
    + 0.12 * Math.sin(time * 0.293 + 2.1)
    + 0.08 * Math.sin(time * 0.071 + 4.4);
}

// Turbulence: plane waves whose flow runs across the wave direction, so the field has no sources or sinks and never
// sweeps flakes into heaps. [wavelength px, direction, strength as a share of fall speed, turnover s, depth factor]
const EDDIES = [
  [2900, 0.35, 0.17, 23, 0.21],
  [1900, 1.95, 0.16, 17, 0.37],
  [1250, 3.7, 0.14, 13, 0.58],
  [760, 5.2, 0.11, 9, 0.83],
  [430, 2.75, 0.08, 6.5, 1.27],
].map(([wavelength, direction, strength, turnover, depthFactor], index) => ({
  kx: Math.cos(direction) * TWO_PI / wavelength,
  ky: Math.sin(direction) * TWO_PI / wavelength,
  kz: depthFactor,
  vx: Math.sin(direction) * strength,
  vy: -Math.cos(direction) * strength,
  rate: TWO_PI / turnover,
  phase: index * 1.7,
}));

/** Turbulent velocity at a point of the snow volume (shares of the fall speed), written into `out`. */
export function turbulence(x, y, layer, time, out = { x: 0, y: 0 }) {
  out.x = 0;
  out.y = 0;
  for (const eddy of EDDIES) {
    const wave = Math.cos(eddy.kx * x + eddy.ky * y + eddy.kz * layer + eddy.rate * time + eddy.phase);
    out.x += eddy.vx * wave;
    out.y += eddy.vy * wave;
  }
  return out;
}

/* ---------- Moving them ---------- */

const wrap = (value, low, span) => ((value - low) % span + span) % span + low;

/** Off-screen margin that hides a flake completely, whatever its flutter does. */
const margin = (flake) => flake.size + flake.flutter + 4;

/** Lay the pool out over a viewport; the screen is already full of snow on the first frame. */
export function createSnowField(flakes, width, height) {
  return flakes.map((flake) => {
    const pad = margin(flake);
    return {
      ...flake,
      pad,
      px: -pad + flake.u * (width + pad * 2),
      py: -pad + flake.v * (height + pad * 2),
      x: 0,
      y: 0,
      presence: 0,
    };
  });
}

/** Keep every flake at the same relative place when the viewport changes size. */
export function resizeSnowField(field, width, height, nextWidth, nextHeight) {
  for (const p of field) {
    p.px = -p.pad + (p.px + p.pad) / (width + p.pad * 2) * (nextWidth + p.pad * 2);
    p.py = -p.pad + (p.py + p.pad) / (height + p.pad * 2) * (nextHeight + p.pad * 2);
  }
}

const air = { x: 0, y: 0 };

/**
 * Advance the field by `dt` seconds to `time`. `scrolled` is how far the page moved up in this step: near flakes
 * follow it a little and distant ones hardly at all, so the snow hangs in front of the page, not on the glass.
 */
export function stepSnowField(field, { dt, time, width, height, count, density = "home", scrolled = 0 }) {
  const { largest, pace } = SNOW_DENSITY[density] ?? SNOW_DENSITY.home;
  // The air is read half-way through the step, which keeps 60 and 120 Hz screens in agreement.
  const middle = time - dt / 2;
  const drift = breeze(middle);
  const ease = Math.min(1, dt * 1.6);
  for (let i = 0; i < field.length; i++) {
    const p = field[i];
    const wanted = i < count && p.size <= largest ? 1 : 0;
    if (!wanted && !p.presence) continue; // flakes this page does not show cost nothing
    if (p.presence !== wanted) {
      p.presence = wanted > p.presence ? Math.min(1, p.presence + ease) : Math.max(0, p.presence - ease);
    }
    if (dt > 0) {
      const speed = FALL_SPEED * pace * p.depth;
      turbulence((p.px - width / 2) / p.depth, (p.py - height / 2) / p.depth, p.layer, middle, air);
      p.px = wrap(p.px + speed * (drift + air.x) * dt, -p.pad, width + p.pad * 2);
      p.py = wrap(p.py + speed * (p.heft + air.y) * dt - scrolled * 0.2 * p.depth, -p.pad, height + p.pad * 2);
    }
    // The flake's own flutter: a flattened figure of eight, slipping sideways and dipping at the end of each swing.
    const swing = time * p.flutterRate + p.flutterPhase;
    p.x = p.px + p.flutter * Math.sin(swing);
    p.y = p.py - p.flutter * 0.24 * Math.cos(swing * 2);
  }
}

/* ---------- Drawing them ---------- */

/** "rgb(…)" or "#rrggbb" to [r, g, b]; anything else is the default snow white. */
export function parseCssRgb(color) {
  const text = String(color ?? "").trim();
  const rgb = text.match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i);
  if (rgb) return rgb.slice(1, 4).map((part) => Math.round(Number(part)));
  const hex = text.match(/^#([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i);
  if (hex) return hex.slice(1).map((part) => parseInt(part, 16));
  return [238, 243, 250];
}

function puff(context, x, y, radius, [r, g, b], alpha, core) {
  const gradient = context.createRadialGradient(x, y, radius * core, x, y, radius);
  // A smooth shoulder rather than a straight ramp: no visible rim, no hard dot.
  for (const [stop, share] of [[0, 1], [0.25, 0.86], [0.5, 0.52], [0.75, 0.17], [1, 0]]) {
    gradient.addColorStop(stop, `rgba(${r},${g},${b},${(alpha * share).toFixed(3)})`);
  }
  context.fillStyle = gradient;
  context.beginPath();
  context.arc(x, y, radius, 0, TWO_PI);
  context.fill();
}

// How each kind is built: sprite size in CSS px, number of grains, how far they spread and how hard they are.
const SPRITE_RECIPES = {
  speck: { box: 5, grains: 1, spread: 0, grain: [0.96, 1], alpha: 1, core: 0.16 },
  clump: { box: 11, grains: 8, spread: 0.5, grain: [0.42, 0.66], alpha: 0.6, core: 0.12 },
  near: { box: 20, grains: 6, spread: 0.34, grain: [0.6, 0.78], alpha: 0.36, core: 0 },
};

function drawFlakeSprite(doc, kind, random, ink, light, ratio) {
  const recipe = SPRITE_RECIPES[kind];
  const px = Math.max(6, Math.ceil(recipe.box * ratio));
  const canvas = doc.createElement("canvas");
  canvas.width = px;
  canvas.height = px;
  const context = canvas.getContext("2d");
  if (!context) return canvas;
  const half = px / 2;
  // Distant specks are too small to be lit; on light paper they are fainter instead, or they would read as grit.
  const alpha = light && kind === "speck" ? recipe.alpha * 0.72 : recipe.alpha;
  // Snow falls as loose bundles of crystals: a few overlapping grains inside a slightly squashed outline.
  const squash = between(random, 0.68, 0.95);
  const lean = random() * Math.PI;
  for (let i = 0; i < recipe.grains; i++) {
    const radius = half * between(random, ...recipe.grain);
    const reach = Math.min(half - radius, half * recipe.spread * Math.sqrt(random()));
    const turn = random() * TWO_PI;
    const x = Math.cos(turn) * reach;
    const y = Math.sin(turn) * reach * squash;
    puff(
      context,
      half + x * Math.cos(lean) - y * Math.sin(lean),
      half + x * Math.sin(lean) + y * Math.cos(lean),
      radius, ink, alpha, recipe.core,
    );
  }
  // On light paper the ink is the flake's shade; a soft white glow off centre gives it body. It stays weak enough
  // that the flake keeps its outline on white paper instead of showing as a crescent.
  if (light && kind !== "speck") {
    context.globalCompositeOperation = "source-atop";
    puff(context, half * 0.84, half * 0.78, half * 0.75, light, 0.42, 0);
    context.globalCompositeOperation = "source-over";
  }
  return canvas;
}

/** All sprites for one ink. `light` is the lit side on light paper, or null when the ink itself is white. */
export function buildSnowSprites(doc, ink, light = null, ratio = 2) {
  const random = seeded(7);
  const sprites = {};
  for (const [, kind, shapes] of FLAKE_TIERS) {
    for (let shape = 0; shape < shapes; shape++) {
      sprites[`${kind}-${shape}`] = drawFlakeSprite(doc, kind, random, ink, light, ratio);
    }
  }
  return sprites;
}

/** Paint one frame, far to near. `order` is the field sorted by size (createDrawOrder). */
export function drawSnowField(context, order, sprites, { time, width, height, ratio }) {
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.clearRect(0, 0, width, height);
  for (const p of order) {
    const alpha = p.opacity * p.presence;
    if (alpha <= 0.01) continue;
    const half = p.size / 2;
    if (p.x + p.size < 0 || p.x - p.size > width || p.y + p.size < 0 || p.y - p.size > height) continue;
    const sprite = sprites[p.sprite];
    if (p.size <= FLAKE_TIERS[0][0]) {
      context.globalAlpha = alpha;
      context.drawImage(sprite, p.x - half, p.y - half, p.size, p.size);
      continue;
    }
    // Larger flakes tumble: they turn, rock with their flutter, and dim a little when seen edge-on.
    const tumble = Math.cos(time * p.tumbleRate + p.tumblePhase);
    const face = 0.86 + 0.14 * tumble;
    const angle = p.angle + p.spin * time + 0.3 * Math.sin(time * p.flutterRate + p.flutterPhase);
    const cos = Math.cos(angle) * ratio;
    const sin = Math.sin(angle) * ratio;
    context.setTransform(cos * face, sin * face, -sin, cos, p.x * ratio, p.y * ratio);
    context.globalAlpha = alpha * (0.93 + 0.07 * tumble);
    context.drawImage(sprite, -half, -half, p.size, p.size);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
  }
  context.globalAlpha = 1;
}

export const createDrawOrder = (field) => [...field].sort((a, b) => a.size - b.size);
