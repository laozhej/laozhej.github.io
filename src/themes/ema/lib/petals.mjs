// Ema's falling petals (owner's pick, 2026-11-30: option A of the petal board, "柔和" density).
// The petals are this site's own drawings (../assets/petals); this file places them at build time and
// styles/petals.css animates them. The fall itself needs no JavaScript and stops with the motion switch and
// with reduced motion through CSS alone; keepPetalsFalling only carries it across in-site navigation.
//
// Each petal sits at one of three depths: far ones are small, faint and slow, near ones larger, clearer and
// quicker, which gives the shower some depth without blur. Petals are spread
// with low-discrepancy sequences (golden-ratio steps across, base-3 van der Corput down), so any leading run
// of them covers the width and the height evenly; that lets phones and inner pages show only the first N
// (PETAL_COUNT) without gaps. A light wind carries every petal to the right, so they start a little further
// left. Negative delays mean the window is already full on the first frame.

export const PETAL_COUNT = { home: 22, page: 14, phoneHome: 12, phonePage: 8 };

// Per depth: size in px at a laptop width, fall time, sway time and turn time in s, and which sways (petals.css,
// ema-petal-sway-1 to -3, wider and more tilted as the number rises) suit it. Opacity and wind drift are set per
// depth in petals.css (ema-petal-fall-far/-mid/-near). Keyframes hold no custom properties: the homepage restyles
// many times a second (its typing terminal), and Chrome re-resolves var() in every running keyframe each time,
// which measured about 2.4 times the style work of literal keyframes.
export const DEPTHS = {
  far: { size: [11, 13], fall: [24, 29], swayTime: [4.6, 6.2], flipTime: [3.6, 4.8], sways: [1, 1, 2] },
  mid: { size: [14, 17], fall: [17, 22], swayTime: [3.8, 5.2], flipTime: [2.8, 3.8], sways: [1, 2, 2, 3] },
  near: { size: [18, 21], fall: [12.5, 15.5], swayTime: [3.2, 4.4], flipTime: [2.2, 3], sways: [2, 3, 3] },
};
// 4 mid, 4 far and 2 near in every ten, in an order that keeps short runs mixed.
const DEPTH_ORDER = ["mid", "far", "near", "mid", "far", "mid", "far", "near", "mid", "far"];
const GOLDEN = 0.6180339887;

// Base-3 van der Corput: 1/3, 2/3, 1/9, 4/9, 7/9, 2/9 ... (independent of the golden-ratio steps).
function corput(index) {
  let value = 0;
  for (let n = index + 1, scale = 1 / 3; n > 0; n = Math.floor(n / 3), scale /= 3) value += (n % 3) * scale;
  return value;
}

// Small seeded generator (mulberry32): the same petals on every build.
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

const round = (value, digits = 2) => Number(value.toFixed(digits));

export function emaPetals(count = PETAL_COUNT.home, seed = 20261130) {
  const random = seeded(seed);
  const between = ([low, high]) => low + random() * (high - low);
  const pick = (list) => list[Math.floor(random() * list.length)];
  return Array.from({ length: count }, (_, index) => {
    const depth = DEPTH_ORDER[index % DEPTH_ORDER.length];
    const range = DEPTHS[depth];
    const fall = round(between(range.fall), 1);
    // Across: -4% to 92% of the width (the wind carries them right), golden-ratio steps plus a little jitter.
    const across = ((0.15 + index * GOLDEN) % 1) * 96 - 4 + (random() - 0.5) * 3;
    // Down: where in its fall the petal is on the first frame, from the second sequence.
    const phase = corput(index);
    // About 70% rock about a tilted axis, 30% tumble all the way round; two axes each.
    const spin = random() < 0.3;
    return {
      depth,
      shape: (index % 3) + 1,
      sway: pick(range.sways),
      flip: `${spin ? "spin" : "rock"}-${random() < 0.5 ? "a" : "b"}`,
      x: round(across, 1),
      size: round(between(range.size), 1),
      fall,
      delay: round(-phase * fall, 2),
      swayTime: round(between(range.swayTime), 1),
      flipTime: round(between(range.flipTime) * (spin ? 1.4 : 1), 1),
    };
  });
}

/** The custom properties petals.css reads, as an inline style. The size is unitless; the CSS adds units. */
export function petalStyle(petal) {
  return [`--x:${petal.x}%`, `--s:${petal.size}`, `--fall:${petal.fall}s`, `--delay:${petal.delay}s`, `--sw-t:${petal.swayTime}s`, `--flip-t:${petal.flipTime}s`].join(";");
}

/**
 * Keeps the shower continuous across in-site navigation. Every Ema page renders the same petals, but a page swap
 * inserts new elements and CSS restarts their animations from the first frame. Putting every petal animation on
 * one start time, taken from the first page and kept in the document timeline (which in-site navigation does not
 * reset), lets each petal carry on from where it was. Runs once per session from EmaLayout's script.
 */
export function keepPetalsFalling(doc) {
  let start;
  const sync = () => {
    const layer = doc.querySelector(".ema-sakura");
    const animations = layer?.getAnimations?.({ subtree: true }) ?? [];
    if (!animations.length) return;
    start ??= animations.find((animation) => animation.startTime !== null)?.startTime ?? doc.timeline.currentTime;
    for (const animation of animations) animation.startTime = start;
  };
  doc.addEventListener("astro:after-swap", sync);
  sync();
  return () => doc.removeEventListener("astro:after-swap", sync);
}
