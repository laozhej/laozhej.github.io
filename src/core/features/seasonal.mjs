// Site-wide seasonal snowfall across all five themes
// (v4b Hybrid: fuller natural soft powdery snow & organic flurries + strictly 8-pointed octagonal snowflakes,
//  with viewport-responsive falling amplitudes, aerodynamic buoyancy, and seamless toroidal edge coverage).
// Flip SEASONAL_SNOW_ENABLED to false after the holidays to remove the snow layer
// (and Blank/Plain's temporary header pause button) in one line.
//
// Architecture (aligned with Modern Web Guidance):
// - Single fixed <canvas class="site-snow"> (z-index: 35, pointer-events: none, contain: strict, height: 100dvh).
// - Pre-renders 6 offscreen Retina sprite stamps once per color/DPR change (auto-refreshed on resolution changes):
//   3 soft-feathered powdery snow / organic flurry puffs (~78% of flakes, 2.6–7.2px) +
//   3 crisp open-hairline 8-pointed octagonal snowflakes (~22% of flakes, 11.8–19.8px, exact 45° = Math.PI/4 arms).
// - Continuous low-discrepancy placement: parity-balanced fine snow uses golden-ratio across x base-2 van der Corput
//   down, while octagonal crystals use an independent 2D R2 (plastic-constant) quasi-random sequence for generous
//   frame-0 crystal-to-crystal spacing across every density bucket.
// - Frame-rate invariant motion (60Hz / 120Hz / 144Hz): closed-form viewport-scaled multi-harmonic S-curve sway +
//   midpoint (RK2) integration of winter breeze drift and depth-layered aerodynamic vertical buoyancy on a seamless
//   padded 2D torus (wrapPadX > maxRadius + maxSwayAmp) so flakes never pop at edges or leave upwind dead zones.
// - Zero-CPU stops on pause, reduced-motion, forced-colors, print, tab-hidden, pagehide, or skipped content-visibility;
//   rAF-coalesced ResizeObserver + visualViewport + DPR resolution sync without layout thrashing.

export const SEASONAL_SNOW_ENABLED = true;
export const EMA_SNOW_REPLACES_PETALS = true;

export const SNOW_COUNT = {
  home: 176,
  page: 96,
  article: 52,
  phoneHome: 88,
  phonePage: 48,
  phoneArticle: 26,
};

// Species specs: ~78% natural soft powder & organic flurries + ~22% crisp 8-pointed octagonal snowflakes.
// `sway` is baseline desktop (1440px) primary horizontal half-amplitude in CSS px (peak-to-peak arc is ~2x);
// `lift` is aerodynamic buoyancy modulation (stronger on larger flurries & flat octagonal crystals).
export const SNOW_SPECIES = {
  powder: {
    size: [2.6, 4.0], speed: [15, 26], depth: [0.05, 0.48], sway: [14, 24], lift: [0.06, 0.14],
    darkAlpha: [0.40, 0.68], lightAlpha: [0.52, 0.78],
  },
  "flurry-a": {
    size: [4.0, 5.6], speed: [22, 34], depth: [0.38, 0.78], sway: [24, 38], lift: [0.12, 0.22],
    darkAlpha: [0.58, 0.80], lightAlpha: [0.60, 0.84],
  },
  "flurry-b": {
    size: [5.4, 7.2], speed: [30, 44], depth: [0.72, 1.0], sway: [34, 52], lift: [0.16, 0.26],
    darkAlpha: [0.68, 0.86], lightAlpha: [0.66, 0.86],
  },
  crystalMid: {
    size: [11.8, 15.2], speed: [19, 30], depth: [0.48, 0.76], sway: [32, 48], lift: [0.16, 0.26],
    darkAlpha: [0.60, 0.80], lightAlpha: [0.60, 0.80],
  },
  crystalNear: {
    size: [15.4, 19.8], speed: [26, 38], depth: [0.76, 1.0], sway: [44, 66], lift: [0.20, 0.32],
    darkAlpha: [0.72, 0.88], lightAlpha: [0.68, 0.86],
  },
};

// 18-slot repeating species cadence: 7 powder + 4 flurry-a + 3 flurry-b (77.78% natural soft snow)
// + 4 octagonal 8-pointed crystals (22.22%: 2 mid + 2 near).
// Even/odd fine-stream parity is intentionally balanced (even: 3p/2a/2b, odd: 4p/2a/1b) so slow
// powder and faster flurries start evenly across both top and bottom halves of corput2().
const SPECIES_ORDER = [
  "powder", "flurry-a", "crystalMid", "flurry-b", "powder",
  "flurry-a", "powder", "crystalNear", "flurry-b",
  "powder", "flurry-a", "crystalMid", "powder", "powder",
  "flurry-b", "powder", "crystalNear", "flurry-a",
];

// Octagonal crystal morphology cycle:
// 1 = Classic 8-Arm Branched Snowflake (echoing ❄️),
// 2 = 8-Arm Star-Crystal (4 primary branched + 4 secondary 45° arms),
// 3 = Slender 8-Ray Frost Filigree with rotated octagonal inner lattice.
const CRYSTAL_SHAPES = [1, 2, 3, 1, 2, 3];
// Golden-ratio across x base-2 van der Corput down for fine snow, paired with the 2D R2
// (plastic-constant) low-discrepancy sequence for crystals so crystals never clump on frame 0.
const GOLDEN = 0.6180339887498949;
const R2_X = 0.7548776662466927;
const R2_Y = 0.5698402909980532;
const TWO_PI = Math.PI * 2;
const PHONE_MAX_WIDTH = 760;
const SECONDARY_SWAY_MAX_RATIO = 0.44;
const WRAP_CLEARANCE_X = 14;
const WRAP_CLEARANCE_Y = 20;

export const OCTAGONAL_ARM_COUNT = 8;
export const OCTAGONAL_ARM_STEP = Math.PI / 4; // Exact 45° intervals
const CRYSTAL_VIEWBOX = 32;
const CRYSTAL_CENTER = CRYSTAL_VIEWBOX / 2;

const round = (value, digits = 3) => Number(value.toFixed(digits));

function polar(radius, angle) {
  return [
    round(CRYSTAL_CENTER + radius * Math.cos(angle), 3),
    round(CRYSTAL_CENTER + radius * Math.sin(angle), 3),
  ];
}

function chevronAt(angle, rootRadius, barbLength, spreadRad) {
  const root = polar(rootRadius, angle);
  const left = [
    round(root[0] + barbLength * Math.cos(angle - spreadRad), 3),
    round(root[1] + barbLength * Math.sin(angle - spreadRad), 3),
  ];
  const right = [
    round(root[0] + barbLength * Math.cos(angle + spreadRad), 3),
    round(root[1] + barbLength * Math.sin(angle + spreadRad), 3),
  ];
  return [left, root, right];
}

function diamondTipAt(angle, baseRadius, tipRadius, halfWidth) {
  const midRadius = (baseRadius + tipRadius) * 0.5;
  const nx = -Math.sin(angle);
  const ny = Math.cos(angle);
  const mid = polar(midRadius, angle);
  return [
    polar(baseRadius, angle),
    [round(mid[0] + nx * halfWidth, 3), round(mid[1] + ny * halfWidth, 3)],
    polar(tipRadius, angle),
    [round(mid[0] - nx * halfWidth, 3), round(mid[1] - ny * halfWidth, 3)],
  ];
}

function createClassicOctagonalCrystal() {
  const hub = [];
  const arms = [];
  const chevrons = [];
  const innerChevrons = [];
  const tips = [];
  const hubR = 3.0;
  const armEndR = 13.7;

  for (let i = 0; i < OCTAGONAL_ARM_COUNT; i++) {
    const angle = i * OCTAGONAL_ARM_STEP - Math.PI / 2;
    hub.push(polar(hubR, angle));
    arms.push({ angle, start: polar(hubR, angle), end: polar(armEndR, angle), width: 1.5 });
    chevrons.push(chevronAt(angle, 8.7, 3.25, 0.8)); // ~45.8° outward V-chevron
    innerChevrons.push(chevronAt(angle, 5.5, 1.55, 0.82)); // subtle inner mini-barb
    tips.push(diamondTipAt(angle, 12.6, 14.55, 0.88));
  }

  return {
    id: 1,
    name: "classic-8-arm-branched",
    viewBox: CRYSTAL_VIEWBOX,
    armCount: OCTAGONAL_ARM_COUNT,
    armStep: OCTAGONAL_ARM_STEP,
    hub,
    hubFillAlpha: 0.14,
    hubStrokeWidth: 1.2,
    arms,
    chevrons,
    chevronStrokeWidth: 1.25,
    innerChevrons,
    innerChevronStrokeWidth: 1.05,
    tips,
  };
}

function createStarOctagonalCrystal() {
  const hub = [];
  const arms = [];
  const chevrons = [];
  const innerChevrons = [];
  const tips = [];

  for (let i = 0; i < OCTAGONAL_ARM_COUNT; i++) {
    const angle = i * OCTAGONAL_ARM_STEP - Math.PI / 2;
    const primary = i % 2 === 0;
    const hubR = primary ? 3.5 : 2.85;
    hub.push(polar(hubR, angle));

    if (primary) {
      arms.push({ angle, start: polar(hubR, angle), end: polar(14.0, angle), width: 1.55 });
      chevrons.push(chevronAt(angle, 9.6, 3.1, Math.PI / 4));
      innerChevrons.push(chevronAt(angle, 6.2, 2.25, Math.PI / 4));
      tips.push(diamondTipAt(angle, 12.7, 14.65, 0.95));
    } else {
      arms.push({ angle, start: polar(hubR, angle), end: polar(11.4, angle), width: 1.35 });
      chevrons.push(chevronAt(angle, 7.3, 2.35, Math.PI / 4));
    }
  }

  return {
    id: 2,
    name: "star-8-arm-crystal",
    viewBox: CRYSTAL_VIEWBOX,
    armCount: OCTAGONAL_ARM_COUNT,
    armStep: OCTAGONAL_ARM_STEP,
    hub,
    hubFillAlpha: 0.18,
    hubStrokeWidth: 1.2,
    arms,
    chevrons,
    chevronStrokeWidth: 1.25,
    innerChevrons,
    innerChevronStrokeWidth: 1.15,
    tips,
  };
}

function createFiligreeOctagonalCrystal() {
  const hub = [];
  const arms = [];
  const chevrons = [];
  const innerLatticeR = 5.65;

  for (let i = 0; i < OCTAGONAL_ARM_COUNT; i++) {
    const angle = i * OCTAGONAL_ARM_STEP - Math.PI / 2;
    // Rotated by 22.5° (Math.PI / 8) so each of the 8 rays bisects a flat lattice facet.
    hub.push(polar(innerLatticeR, angle + OCTAGONAL_ARM_STEP * 0.5));
    arms.push({ angle, start: [CRYSTAL_CENTER, CRYSTAL_CENTER], end: polar(14.1, angle), width: 1.4 });
    chevrons.push(chevronAt(angle, 9.8, 2.55, 0.77));
  }

  return {
    id: 3,
    name: "filigree-8-ray-frost",
    viewBox: CRYSTAL_VIEWBOX,
    armCount: OCTAGONAL_ARM_COUNT,
    armStep: OCTAGONAL_ARM_STEP,
    hub,
    hubFillAlpha: 0.1,
    hubStrokeWidth: 1.15,
    arms,
    chevrons,
    chevronStrokeWidth: 1.15,
    innerChevrons: [],
    innerChevronStrokeWidth: 0,
    tips: [],
  };
}

// Strictly 8-pointed octagonal crystal vector definitions (32x32 viewBox, >65% open negative space).
export const OCTAGONAL_CRYSTALS = {
  1: createClassicOctagonalCrystal(),
  2: createStarOctagonalCrystal(),
  3: createFiligreeOctagonalCrystal(),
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

function wrapCoord(value, min, span) {
  return ((((value - min) % span) + span) % span) + min;
}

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

/**
 * Viewport- and density-responsive scale factors for horizontal sway amplitude and lateral wind.
 * Smoothly clamped across 360px phones (0.42x sway) -> 1440px desktop (1.0x) -> 1920px+ wide (1.18x),
 * and calmly dampened on long-form article views for comfortable reading.
 */
export function snowMotionScale(viewportWidth = 1440, density = "home") {
  const w = Math.max(320, Number(viewportWidth) || 1440);
  const rawSway = w <= 1440
    ? 0.42 + ((w - 360) / (1440 - 360)) * 0.58
    : 1 + ((w - 1440) / (1920 - 1440)) * 0.18;
  const clampedSway = Math.min(1.18, Math.max(0.38, rawSway));

  const rawWind = w <= 1440
    ? 0.54 + ((w - 360) / (1440 - 360)) * 0.46
    : 1 + ((w - 1440) / (1920 - 1440)) * 0.12;
  const clampedWind = Math.min(1.12, Math.max(0.5, rawWind));

  const densitySway = density === "article" ? 0.68 : density === "page" ? 0.88 : 1;
  const densityWind = density === "article" ? 0.72 : density === "page" ? 0.9 : 1;

  return {
    sway: round(clampedSway * densitySway, 3),
    wind: round(clampedWind * densityWind, 3),
  };
}

/**
 * Global padded wrap bounds & smooth vertical edge fade envelopes for a viewport and density bucket.
 * `wrapPadX` strictly exceeds `maxRadius + maxSwayAmp` so drifting particles never clip or pop at edges.
 */
export function snowWrapBounds(viewportWidth = 1440, viewportHeight = 900, density = "home") {
  const width = Math.max(1, Math.round(Number(viewportWidth) || 1440));
  const height = Math.max(1, Math.round(Number(viewportHeight) || 900));
  const scale = snowMotionScale(width, density);
  const maxRadius = SNOW_SPECIES.crystalNear.size[1] * 0.5;
  const maxSwayAmp = SNOW_SPECIES.crystalNear.sway[1] * (1 + SECONDARY_SWAY_MAX_RATIO) * scale.sway;
  const wrapPadX = Math.ceil(maxRadius + maxSwayAmp + WRAP_CLEARANCE_X);
  const wrapPadY = Math.ceil(maxRadius + WRAP_CLEARANCE_Y);
  const topFade = Math.round(Math.min(72, Math.max(40, height * 0.075)));
  const bottomFade = Math.round(Math.min(88, Math.max(48, height * 0.095)));

  return {
    width,
    height,
    maxRadius: round(maxRadius, 2),
    maxSwayAmp: round(maxSwayAmp, 2),
    wrapPadX,
    wrapPadY,
    spanX: width + wrapPadX * 2,
    spanY: height + wrapPadY * 2,
    topFade,
    bottomFade,
    scale,
  };
}

/** Per-particle offscreen wrap margins (each strictly clears particle radius + max harmonic sway). */
export function particleWrapMargins(flake, width, height, swayScale = 1) {
  const half = flake.size * 0.5;
  const maxSway = (flake.swayAmp1 + flake.swayAmp2) * swayScale;
  const padX = Math.ceil(half + maxSway + WRAP_CLEARANCE_X);
  const padY = Math.ceil(half + WRAP_CLEARANCE_Y);
  return {
    padX,
    padY,
    spanX: width + padX * 2,
    spanY: height + padY * 2,
  };
}

/** Deterministic hybrid flake pool: fuller natural soft snow + strictly 8-pointed octagonal crystals. */
export function seasonalSnowFlakes(count = SNOW_COUNT.home, seed = 20261225) {
  const random = seeded(seed);
  const between = ([low, high]) => low + random() * (high - low);
  let fineCursor = 0;
  let crystalCursor = 0;

  return Array.from({ length: count }, (_, index) => {
    const species = SPECIES_ORDER[index % SPECIES_ORDER.length];
    const spec = SNOW_SPECIES[species];
    const isCrystal = species === "crystalMid" || species === "crystalNear";
    const cIndex = isCrystal ? crystalCursor++ : 0;
    const fIndex = isCrystal ? 0 : fineCursor++;
    const shape = isCrystal ? CRYSTAL_SHAPES[cIndex % CRYSTAL_SHAPES.length] : 0;
    const sprite = isCrystal ? `crystal-${shape}` : species;

    // Independent low-discrepancy streams: R2 2D packing for octagonal crystals (anti-clumping on frame 0)
    // and parity-balanced golden-ratio x base-2 van der Corput for soft powdery snow & flurries.
    const nx = isCrystal
      ? (0.21 + cIndex * R2_X) % 1
      : (((0.13 + fIndex * GOLDEN) % 1) + (random() - 0.5) * 0.0008 + 1) % 1;
    const ny = isCrystal ? (0.17 + cIndex * R2_Y) % 1 : corput2(fIndex);
    const z = round(between(spec.depth), 3);
    const size = round(between(spec.size), 2);
    const speed = round(between(spec.speed), 2);
    const lift = round(between(spec.lift), 3);
    const swayAmp1 = round(between(spec.sway), 2);
    const swayAmp2 = round(swayAmp1 * between([0.28, SECONDARY_SWAY_MAX_RATIO]), 2);
    const swayFreq1 = round(between([0.26, 0.46]), 3);
    const swayFreq2 = round(between([0.62, 1.05]), 3);
    const phase1 = round(random() * TWO_PI, 3);
    const phase2 = round(random() * TWO_PI, 3);
    const shimmerFreq = round(between([0.55, 1.25]), 3);
    const shimmerPhase = round(random() * TWO_PI, 3);
    const darkAlpha = round(between(spec.darkAlpha), 3);
    const lightAlpha = round(between(spec.lightAlpha), 3);

    const spinDir = random() < 0.5 ? 1 : -1;
    const spinSpeed = isCrystal ? round(spinDir * (TWO_PI / between([22, 38])), 4) : 0;
    const flutter = isCrystal && random() < 0.52;
    const flutterFreq = flutter ? round(TWO_PI / between([6.8, 10.8]), 4) : 0;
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
      lift,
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

/** Gentle global winter breeze (px/s at desktop baseline), breathing softly between calm lulls and airy gusts. */
export function winterWind(timeSeconds) {
  return 8.5 + 5.8 * Math.sin(timeSeconds * 0.21) + 2.8 * Math.sin(timeSeconds * 0.083 + 1.3);
}

/** Closed-form horizontal harmonic S-curve displacement (exact at any refresh rate). */
export function snowSwayOffset(flake, timeSeconds, swayScale = 1) {
  return (
    flake.swayAmp1 * Math.sin(timeSeconds * flake.swayFreq1 + flake.phase1)
    + flake.swayAmp2 * Math.sin(timeSeconds * flake.swayFreq2 + flake.phase2)
  ) * swayScale;
}

/** Analytical horizontal sway velocity d(sway)/dt (used to gently bank 8-pointed crystals into their arc). */
export function snowSwayVelocity(flake, timeSeconds, swayScale = 1) {
  return (
    flake.swayAmp1 * flake.swayFreq1 * Math.cos(timeSeconds * flake.swayFreq1 + flake.phase1)
    + flake.swayAmp2 * flake.swayFreq2 * Math.cos(timeSeconds * flake.swayFreq2 + flake.phase2)
  ) * swayScale;
}

/** Aerodynamic vertical speed (px/s): snowflakes float slightly slower on gust peaks & S-curve crests. */
export function snowVerticalSpeed(flake, timeSeconds, windScale = 1) {
  const wind = winterWind(timeSeconds) * windScale;
  const gust = Math.max(0, Math.min(1, (wind - 1.5) / 16));
  const crest = 0.5 + 0.5 * Math.cos(timeSeconds * flake.swayFreq1 + flake.phase1);
  const lift = flake.lift * (0.55 * gust + 0.45 * crest);
  const eddy = 0.05 * Math.sin(timeSeconds * 0.52 + flake.phase2);
  return flake.speed * Math.max(0.62, 1 - lift + eddy);
}

/** Create live toroidal particle states from deterministic base flakes. */
export function createSnowParticles(baseFlakes, width, height, targetCount, density = "home") {
  const scale = snowMotionScale(width, density);
  return baseFlakes.map((f, index) => {
    const margins = particleWrapMargins(f, width, height, scale.sway);
    const initialSway = snowSwayOffset(f, 0, scale.sway);
    // Offset baseX by -initialSway so rendered x(0) preserves exact R2 / low-discrepancy torus placement.
    const baseX = wrapCoord(-margins.padX + f.nx * margins.spanX - initialSway, -margins.padX, margins.spanX);
    const baseY = -margins.padY + f.ny * margins.spanY;
    return {
      ...f,
      ...margins,
      baseX,
      baseY,
      x: baseX + initialSway,
      y: baseY,
      rot: f.angle,
      fade: index < targetCount ? 1 : 0,
    };
  });
}

/** Smoothly remap live toroidal particles onto updated viewport dimensions or density motion scale. */
export function remapSnowParticles(particles, nextWidth, nextHeight, nextDensity, simTime) {
  const scale = snowMotionScale(nextWidth, nextDensity);
  for (const p of particles) {
    const ux = (p.baseX + p.padX) / p.spanX;
    const uy = (p.baseY + p.padY) / p.spanY;
    const margins = particleWrapMargins(p, nextWidth, nextHeight, scale.sway);
    p.padX = margins.padX;
    p.padY = margins.padY;
    p.spanX = margins.spanX;
    p.spanY = margins.spanY;
    p.baseX = wrapCoord(-margins.padX + ux * margins.spanX, -margins.padX, margins.spanX);
    p.baseY = wrapCoord(-margins.padY + uy * margins.spanY, -margins.padY, margins.spanY);
    p.x = p.baseX + snowSwayOffset(p, simTime, scale.sway);
    p.y = p.baseY;
  }
}

/**
 * Advance toroidal snow particles by `dt` seconds to `nextTime` using midpoint (RK2) integration
 * for breeze advection and aerodynamic buoyancy, plus exact closed-form harmonic sway.
 */
export function stepSnowParticles(particles, dt, nextTime, targetCount, scale) {
  const fadeRate = dt > 0 ? Math.min(1, dt * 2.2) : 0;
  const tMid = nextTime - dt * 0.5;
  const wind = dt > 0 ? winterWind(tMid) * scale.wind : 0;

  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    const wanted = i < targetCount ? 1 : 0;
    if (fadeRate > 0 && p.fade !== wanted) {
      p.fade = wanted > p.fade ? Math.min(1, p.fade + fadeRate) : Math.max(0, p.fade - fadeRate);
    }
    if (p.fade <= 0.004 && !wanted) continue;

    if (dt > 0) {
      const vx = wind * (0.42 + 0.78 * p.z);
      const vy = snowVerticalSpeed(p, tMid, scale.wind);
      p.baseX = wrapCoord(p.baseX + vx * dt, -p.padX, p.spanX);
      p.baseY = wrapCoord(p.baseY + vy * dt, -p.padY, p.spanY);
      if (p.spinSpeed) p.rot += p.spinSpeed * dt;
    }
    p.x = p.baseX + snowSwayOffset(p, nextTime, scale.sway);
    p.y = p.baseY;
  }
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
  grad.addColorStop(0.5, `rgba(${r},${g},${b},${(peak * 0.96).toFixed(3)})`);
  grad.addColorStop(0.74, `rgba(${r},${g},${b},${(peak * 0.68).toFixed(3)})`);
  grad.addColorStop(0.9, `rgba(${r},${g},${b},${(peak * 0.24).toFixed(3)})`);
  grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, TWO_PI);
  ctx.fill();
}

function drawPolylineChevrons(ctx, chevrons, strokeWidth, ink) {
  if (!chevrons?.length || !strokeWidth) return;
  ctx.beginPath();
  for (const [p0, p1, p2] of chevrons) {
    ctx.moveTo(p0[0], p0[1]);
    ctx.lineTo(p1[0], p1[1]);
    ctx.lineTo(p2[0], p2[1]);
  }
  ctx.strokeStyle = ink;
  ctx.lineWidth = strokeWidth;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.stroke();
}

export function drawOctagonalSprite(doc, crystal, { r, g, b }, scale = 2) {
  const size = crystal.viewBox || CRYSTAL_VIEWBOX;
  const c = doc.createElement("canvas");
  c.width = size * scale;
  c.height = size * scale;
  const ctx = c.getContext("2d");
  if (!ctx) return c;
  ctx.scale(scale, scale);
  const ink = `rgb(${r},${g},${b})`;

  // Delicate hollow octagonal center ring / rotated inner frost lattice
  ctx.beginPath();
  crystal.hub.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath();
  if (crystal.hubFillAlpha > 0) {
    ctx.fillStyle = `rgba(${r},${g},${b},${crystal.hubFillAlpha})`;
    ctx.fill();
  }
  ctx.strokeStyle = ink;
  ctx.lineWidth = crystal.hubStrokeWidth;
  ctx.lineJoin = "round";
  ctx.stroke();

  // Strictly 8 radial arms at 45° (Math.PI / 4) intervals
  ctx.strokeStyle = ink;
  ctx.lineCap = "round";
  for (const arm of crystal.arms) {
    ctx.beginPath();
    ctx.moveTo(arm.start[0], arm.start[1]);
    ctx.lineTo(arm.end[0], arm.end[1]);
    ctx.lineWidth = arm.width;
    ctx.stroke();
  }

  // Primary outward V-chevrons and optional subtle inner mini-barbs
  drawPolylineChevrons(ctx, crystal.chevrons, crystal.chevronStrokeWidth, ink);
  drawPolylineChevrons(ctx, crystal.innerChevrons, crystal.innerChevronStrokeWidth, ink);

  // Clean faceted diamond needle tips (where defined)
  if (crystal.tips?.length) {
    ctx.fillStyle = ink;
    for (const poly of crystal.tips) {
      ctx.beginPath();
      poly.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
      ctx.closePath();
      ctx.fill();
    }
  }
  return c;
}

export function buildSnowSprites(doc, rgb, dpr = 2) {
  const scale = Math.max(2, Math.ceil(dpr));
  const sprites = {};

  // 1. Soft single-hue powdery snow puff (pure radial feathering, zero outline rings)
  const powder = doc.createElement("canvas");
  powder.width = 32;
  powder.height = 32;
  const pCtx = powder.getContext("2d");
  if (pCtx) drawSoftPuff(pCtx, 16, 16, 15.2, rgb, 1);
  sprites.powder = powder;

  // 2. Organic 3-lobe natural snow cluster
  const flurryA = doc.createElement("canvas");
  flurryA.width = 36;
  flurryA.height = 36;
  const aCtx = flurryA.getContext("2d");
  if (aCtx) {
    drawSoftPuff(aCtx, 15.8, 15.0, 13.6, rgb, 0.94);
    drawSoftPuff(aCtx, 22.0, 18.8, 12.0, rgb, 0.86);
    drawSoftPuff(aCtx, 14.4, 21.8, 11.4, rgb, 0.82);
  }
  sprites["flurry-a"] = flurryA;

  // 3. Airy near 4-lobe natural snow flurry
  const flurryB = doc.createElement("canvas");
  flurryB.width = 40;
  flurryB.height = 40;
  const bCtx = flurryB.getContext("2d");
  if (bCtx) {
    drawSoftPuff(bCtx, 18.2, 17.4, 14.4, rgb, 0.92);
    drawSoftPuff(bCtx, 25.0, 21.2, 12.6, rgb, 0.84);
    drawSoftPuff(bCtx, 14.8, 23.8, 12.0, rgb, 0.82);
    drawSoftPuff(bCtx, 21.0, 13.0, 11.2, rgb, 0.78);
  }
  sprites["flurry-b"] = flurryB;

  // 4–6. Strictly 8-pointed octagonal snowflakes (#1..#3) at crisp Retina resolution
  sprites["crystal-1"] = drawOctagonalSprite(doc, OCTAGONAL_CRYSTALS[1], rgb, scale);
  sprites["crystal-2"] = drawOctagonalSprite(doc, OCTAGONAL_CRYSTALS[2], rgb, scale);
  sprites["crystal-3"] = drawOctagonalSprite(doc, OCTAGONAL_CRYSTALS[3], rgb, scale);

  return sprites;
}

/**
 * Mounts and drives the persisted Retina <canvas class="site-snow"> hybrid snowfall across
 * initial mount, Astro View Transitions (astro:after-swap), theme/color-mode reveals,
 * ResizeObserver / visualViewport / DPR changes, tab visibility, bfcache pagehide/pageshow,
 * content-visibility auto-skipping, and motion pause/reduced-motion/forced-colors stops.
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
  let density = "home";
  let bounds = snowWrapBounds(1440, 900, "home");
  let targetCount = SNOW_COUNT.home;
  let isDark = false;
  let lastInk = "";
  let lastSpriteDpr = 0;
  let sprites = null;
  let rafId = 0;
  let syncRafId = 0;
  let simTime = 0;
  let lastFrameTs = null;
  let contentSkipped = false;
  let pageHidden = false;
  let disposed = false;

  let resizeObserver = null;
  let dprMedia = null;
  let dprMediaListener = null;

  const clearDprWatcher = () => {
    if (dprMedia && dprMediaListener) {
      dprMedia.removeEventListener?.("change", dprMediaListener);
    }
    dprMedia = null;
    dprMediaListener = null;
  };

  const watchDprChange = () => {
    clearDprWatcher();
    if (disposed || typeof win.matchMedia !== "function") return;
    const rawDpr = Number(win.devicePixelRatio) || 1;
    try {
      dprMedia = win.matchMedia(`(resolution: ${rawDpr}dppx)`);
      dprMediaListener = () => {
        if ((Number(win.devicePixelRatio) || 1) === rawDpr) return;
        watchDprChange();
        scheduleSync();
      };
      dprMedia.addEventListener?.("change", dprMediaListener);
    } catch {
      dprMedia = null;
      dprMediaListener = null;
    }
  };

  const isRunningAllowed = () => {
    if (disposed || !canvas || canvas.isConnected === false) return false;
    if (doc.documentElement?.dataset?.motionPaused === "true") return false;
    if (doc.hidden || pageHidden || contentSkipped) return false;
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

  const onContentVisibility = (event) => {
    contentSkipped = Boolean(event?.skipped);
    startOrStop({ snapFade: false });
  };

  const bindCanvasObservers = (nextCanvas) => {
    if (canvas && canvas !== nextCanvas) {
      canvas.removeEventListener?.("contentvisibilityautostatechange", onContentVisibility);
      resizeObserver?.unobserve?.(canvas);
    }
    canvas = nextCanvas;
    contentSkipped = false;
    if (!canvas) return;
    canvas.addEventListener?.("contentvisibilityautostatechange", onContentVisibility);
    if (typeof win.ResizeObserver === "function") {
      if (!resizeObserver) {
        resizeObserver = new win.ResizeObserver(() => scheduleSync());
      }
      resizeObserver.observe(canvas);
    }
  };

  const readViewportSize = () => {
    const vv = win.visualViewport;
    const rawW = canvas?.clientWidth || win.innerWidth || vv?.width || 1440;
    const rawH = canvas?.clientHeight || vv?.height || win.innerHeight || 900;
    return {
      w: Math.max(1, Math.round(rawW)),
      h: Math.max(1, Math.round(rawH)),
    };
  };

  const ensureParticles = (w, h, nextDensity) => {
    if (!particles) {
      particles = createSnowParticles(baseFlakes, w, h, targetCount, nextDensity);
    } else if (w !== width || h !== height || nextDensity !== density) {
      remapSnowParticles(particles, w, h, nextDensity, simTime);
    }
  };

  const syncSurface = (snapFade = false) => {
    const nextCanvas = doc.querySelector?.("canvas.site-snow") ?? null;
    if (!nextCanvas) {
      bindCanvasObservers(null);
      ctx = null;
      stopLoop();
      return false;
    }
    if (nextCanvas !== canvas) {
      bindCanvasObservers(nextCanvas);
      ctx = canvas.getContext?.("2d") ?? null;
    }
    if (!ctx) return false;

    const { w, h } = readViewportSize();
    const nextDpr = Math.min(Math.max(1, Number(win.devicePixelRatio) || 1), 2);
    const nextDensity = canvas.dataset?.snowDensity || "home";
    targetCount = snowTargetCount(nextDensity, w);
    isDark = doc.documentElement?.dataset?.colorMode === "dark";

    ensureParticles(w, h, nextDensity);
    if (snapFade && particles) {
      for (let i = 0; i < particles.length; i++) particles[i].fade = i < targetCount ? 1 : 0;
    }

    width = w;
    height = h;
    dpr = nextDpr;
    density = nextDensity;
    bounds = snowWrapBounds(w, h, nextDensity);

    const pxW = Math.round(w * dpr);
    const pxH = Math.round(h * dpr);
    if (canvas.width !== pxW) canvas.width = pxW;
    if (canvas.height !== pxH) canvas.height = pxH;

    const computedInk = win.getComputedStyle?.(canvas)?.color || "";
    const inkKey = computedInk || (isDark ? "#e8edf2" : "#86909b");
    if (!sprites || inkKey !== lastInk || dpr !== lastSpriteDpr) {
      sprites = buildSnowSprites(doc, parseCssRgb(inkKey), dpr);
      lastInk = inkKey;
      lastSpriteDpr = dpr;
    }
    return true;
  };

  const drawFrame = (dt) => {
    if (!ctx || !sprites || !particles) return;
    simTime += dt;
    const scale = bounds.scale;
    stepSnowParticles(particles, dt, simTime, targetCount, scale);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const crystals = [];
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      if (p.fade <= 0.004 && i >= targetCount) continue;

      const half = p.size * 0.5;
      // Cull particles currently gliding inside off-screen toroidal wrap buffers.
      if (p.x + half < 0 || p.x - half > width || p.y + half < 0 || p.y - half > height) continue;

      // Smooth C1 top-entry / bottom-exit vertical fade envelope tailored to viewport height.
      let edgeAlpha = 1;
      if (p.y < bounds.topFade) {
        const u = Math.max(0, Math.min(1, (p.y + half) / (bounds.topFade + half)));
        edgeAlpha = u * u * (3 - 2 * u);
      } else if (p.y > height - bounds.bottomFade) {
        const u = Math.max(0, Math.min(1, (height - p.y + half) / (bounds.bottomFade + half)));
        edgeAlpha = u * u * (3 - 2 * u);
      }

      const baseAlpha = isDark ? p.darkAlpha : p.lightAlpha;
      const shimmer = p.species === "powder" ? (0.86 + 0.14 * Math.sin(simTime * p.shimmerFreq + p.shimmerPhase)) : 1;
      const alpha = baseAlpha * edgeAlpha * shimmer * p.fade;
      if (alpha <= 0.01) continue;

      if (p.isCrystal) {
        crystals.push(p, alpha);
        continue;
      }
      // Fast axis-aligned GPU blit for soft powdery snow & organic soft flurries.
      const sprite = sprites[p.sprite];
      if (!sprite) continue;
      ctx.globalAlpha = alpha;
      ctx.drawImage(sprite, p.x - half, p.y - half, p.size, p.size);
    }

    // Draw 8-pointed octagonal snowflakes with serene rotation, gentle aerodynamic arc bank,
    // and subtle 3D air-current tilt (never collapsing edge-on).
    for (let i = 0; i < crystals.length; i += 2) {
      const p = crystals[i];
      const alpha = crystals[i + 1];
      const sprite = sprites[p.sprite];
      if (!sprite) continue;
      const swayVel = snowSwayVelocity(p, simTime, scale.sway);
      const lean = Math.max(-0.22, Math.min(0.22, swayVel * 0.008));
      const angle = p.rot + lean;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const tilt = p.flutter ? (0.78 + 0.22 * Math.cos(simTime * p.flutterFreq + p.flutterPhase)) : 1;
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

  const clearBackingStore = () => {
    if (!ctx) return;
    const cw = canvas?.width || Math.round(width * dpr);
    const ch = canvas?.height || Math.round(height * dpr);
    ctx.setTransform?.(1, 0, 0, 1, 0, 0);
    ctx.clearRect?.(0, 0, cw, ch);
  };

  const startOrStop = ({ snapFade = false } = {}) => {
    if (syncRafId) {
      win.cancelAnimationFrame?.(syncRafId);
      syncRafId = 0;
    }
    if (!syncSurface(snapFade)) return;
    if (!isRunningAllowed()) {
      stopLoop();
      clearBackingStore();
      return;
    }
    // Paint synchronously so frame 0, View Transitions, and Light<->Dark reveals never flash empty.
    drawFrame(0);
    if (!rafId) {
      lastFrameTs = null;
      rafId = win.requestAnimationFrame?.(tick) ?? 0;
    }
  };

  // Coalesce bursty resize / visualViewport / DPR callbacks into a single rAF sync to avoid layout thrashing.
  const scheduleSync = () => {
    if (disposed || syncRafId) return;
    if (typeof win.requestAnimationFrame === "function") {
      syncRafId = win.requestAnimationFrame(() => {
        syncRafId = 0;
        if (!disposed) startOrStop({ snapFade: false });
      });
    } else {
      startOrStop({ snapFade: false });
    }
  };

  const onAfterSwap = () => startOrStop({ snapFade: false });
  const onMotionChange = () => startOrStop({ snapFade: false });
  const onVisibility = () => startOrStop({ snapFade: false });
  const onPageHide = () => {
    pageHidden = true;
    if (syncRafId) {
      win.cancelAnimationFrame?.(syncRafId);
      syncRafId = 0;
    }
    stopLoop();
    clearBackingStore();
  };
  const onPageShow = () => {
    pageHidden = false;
    startOrStop({ snapFade: false });
  };
  const onResize = () => scheduleSync();
  const onMediaChange = () => startOrStop({ snapFade: false });

  doc.addEventListener("astro:after-swap", onAfterSwap);
  doc.addEventListener("site:motion-change", onMotionChange);
  doc.addEventListener("visibilitychange", onVisibility);
  win.addEventListener?.("pagehide", onPageHide);
  win.addEventListener?.("pageshow", onPageShow);
  win.addEventListener?.("resize", onResize, { passive: true });
  win.visualViewport?.addEventListener?.("resize", onResize, { passive: true });
  reducedMedia.addEventListener?.("change", onMediaChange);
  forcedMedia.addEventListener?.("change", onMediaChange);
  printMedia.addEventListener?.("change", onMediaChange);
  watchDprChange();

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
    if (syncRafId) {
      win.cancelAnimationFrame?.(syncRafId);
      syncRafId = 0;
    }
    clearDprWatcher();
    bindCanvasObservers(null);
    resizeObserver?.disconnect?.();
    resizeObserver = null;
    observer?.disconnect?.();
    doc.removeEventListener("astro:after-swap", onAfterSwap);
    doc.removeEventListener("site:motion-change", onMotionChange);
    doc.removeEventListener("visibilitychange", onVisibility);
    win.removeEventListener?.("pagehide", onPageHide);
    win.removeEventListener?.("pageshow", onPageShow);
    win.removeEventListener?.("resize", onResize);
    win.visualViewport?.removeEventListener?.("resize", onResize);
    reducedMedia.removeEventListener?.("change", onMediaChange);
    forcedMedia.removeEventListener?.("change", onMediaChange);
    printMedia.removeEventListener?.("change", onMediaChange);
  };
}
