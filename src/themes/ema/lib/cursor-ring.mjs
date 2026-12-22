// Cursor ring for every Sakura Archive page (reviewed prototype r3; on every page since 2026-11-30, when the
// owner asked for it everywhere without lag, a ring that falls behind, or rings in the wrong shape).
//
// What the visitor sees: the system pointer always stays. A thin ring keeps to it, wraps small controls from the
// outside in their own outline (each corner's radius, only the line piece of a link that wraps, the tilt of a
// tilted control), shrinks to a small faint ring over text and fields so it never covers what is being read,
// fades after a pause and gives one short ripple on click. It runs only where a mouse or trackpad is the primary
// pointer, never for touch or pen, and stays off while motion is paused (the header button) or the system asks
// for reduced motion. The console's switch turns it off; the visitor's choice is remembered, the default is on.
//
// Keeping it light: input handlers only note the pointer and ask for one animation frame. Each frame reads first
// (at most one hit test, one measurement of the wrapped control and a few cached text boxes) and then writes
// only the ring's own styles that changed. Nothing runs while the pointer rests. Pointer events already name the
// element under the pointer, so hit tests run only after scrolling, clicks and page swaps. While the page
// scrolls the ring keeps a control that stays under the pointer (a link in the fixed header), lets go of one that
// scrolls away, starts nothing new, and looks again once scrolling stops. One Range is reused for text boxes, so
// moving over text creates no objects for the browser to keep track of.
//
// Keeping up: the free ring is drawn where the latest pointer event was, eased over 8 ms only. The ring sits in
// the top layer (above open dialogs, whatever their transforms), has its own view-transition name so it stays
// live while pages and colour modes change, and carries over to the next page of an in-site navigation, held
// where it was until the page change has finished.
export const RING_STORAGE_KEY = 'ema-cursor-ring';
const sessionChoices = new WeakMap();

// Controls the ring wraps. Larger ones (cards, Ema herself) keep the free ring.
const CONTROL = "a[href], button, summary, select, [role='button'], [role='switch'], [role='tab'], input[type='checkbox'], input[type='radio'], input[type='button'], input[type='submit'], input[type='reset']";
// Fields that show an I-beam: the ring stays small there, as over text.
const FIELD = "input:not([type]), input[type='text'], input[type='search'], input[type='email'], input[type='url'], input[type='tel'], input[type='password'], input[type='number'], textarea, [contenteditable=''], [contenteditable='true']";
// Embedded documents (the comments frame) get the pointer's events; the ring waits outside.
const EMBEDS = new Set(['IFRAME', 'EMBED', 'OBJECT']);
// A frame from another site (giscus) runs in its own process: the page hears nothing when the pointer goes in, not
// even a leave. So a pointer that falls silent right next to a frame is taken to have gone into it.
const FRAME_NEAR = 32; // px around a frame
const FRAME_QUIET = 120; // ms without a pointer event there
const MAX = { w: 340, h: 76 };
const PAD = 5; // gap between a control and the ring around it
const NEAR = 12; // px around a control's box that still count as on it (the 44px hit areas reach up to 10 px out)
const SOFT = 8; // corner radius for controls that draw no box of their own (text links)
const SIZE = { ring: 26, down: 20, text: 10 };
const ALPHA = { ring: 0.85, hug: 0.9, text: 0.5 };
const TAU = { move: 8, hug: 55, size: 65, fadeOut: 150, fadeIn: 90 }; // easing time constants in ms
const IDLE = 2600; // the free ring fades when the pointer rests this long
const TEXT_HOLD = 170; // after text the ring stays small this long, so line and paragraph gaps do not flicker
const SETTLE = 400; // a wrapped control is measured this long after the last input (hover lifts, menus opening)
const SCROLL_END = 120; // no scroll or wheel event for this long ends a scroll
const TEXT_TTL = 300; // text boxes are measured again after this long
const BIG_TTL = 300; // a control found too large to wrap is not measured again for this long

export function readRingChoice(win) {
  try {
    const saved = win.localStorage.getItem(RING_STORAGE_KEY);
    if (saved === 'on' || saved === 'off') return saved === 'on';
  } catch {}
  return sessionChoices.get(win) ?? true;
}

// Pages opt in by rendering the console switch ([data-ring-toggle]); EmaLayout renders it on every page. One ring
// per window outlives in-site page swaps; each page only connects its switch to it.
export function mountEmaCursorRing(doc, win) {
  const toggle = doc.querySelector('[data-ring-toggle]');
  if (!toggle) return () => {};
  let ring = win.__emaCursorRing;
  if (ring && ring.doc !== doc) { ring.destroy(); ring = null; }
  if (!ring) ring = win.__emaCursorRing = createRing(doc, win);
  return ring.attach(toggle);
}

// Computed corner radius ("8px", "50%", "10px 20px") in px, horizontal and vertical.
function corner(value, width, height) {
  const [h = '0', v = h] = String(value || '0').split(' ');
  const px = (part, size) => (part.endsWith('%') ? (parseFloat(part) / 100) * size : parseFloat(part) || 0);
  return [px(h, width), px(v, height)];
}

// Corner radii as CSS draws them: when two radii on one side add up to more than the side, all shrink together.
// radii: [tl, tr, br, bl] horizontal, then the same four vertical.
function fitRadii(radii, width, height) {
  const [a, b, c, d, e, f, g, h] = radii;
  let scale = 1;
  const limit = (side, sum) => { if (sum > side && sum > 0) scale = Math.min(scale, side / sum); };
  limit(width, a + b); limit(width, d + c); limit(height, e + h); limit(height, f + g);
  return scale < 1 ? radii.map((r) => r * scale) : radii;
}

function alpha(color) {
  const value = String(color || '').trim();
  if (!value || value === 'transparent') return 0;
  const slash = value.lastIndexOf('/');
  if (slash >= 0) {
    const part = value.slice(slash + 1).replace(')', '').trim();
    return part.endsWith('%') ? parseFloat(part) / 100 : parseFloat(part);
  }
  const rgba = /^rgba\(([^)]*)\)/.exec(value);
  if (rgba) return parseFloat(rgba[1].split(',')[3] ?? '1');
  return 1;
}

// Whether a control paints a box (fill, border or shadow) whose outline the ring should follow exactly.
function drawsBox(style) {
  if (alpha(style.backgroundColor) > 0.02 || (style.backgroundImage && style.backgroundImage !== 'none')) return true;
  if (style.boxShadow && style.boxShadow !== 'none') return true;
  for (const side of ['Top', 'Right', 'Bottom', 'Left']) {
    const kind = style[`border${side}Style`];
    if (parseFloat(style[`border${side}Width`]) > 0 && kind !== 'none' && kind !== 'hidden' && alpha(style[`border${side}Color`]) > 0.02) return true;
  }
  return false;
}

const DEG = { deg: 1, rad: 180 / Math.PI, turn: 360, grad: 0.9 };
function angle(text) {
  const match = /^(-?[\d.e+-]+)(deg|rad|turn|grad)$/.exec(text);
  return match ? Number(match[1]) * DEG[match[2]] : null;
}

// The 2D linear part (a, b, c, d; translation left out) of one element's own transform, or null for none.
// CSS applies translate, then rotate, then scale, then transform. Returns false for a 3D transform.
function ownLinear(style) {
  let m = null;
  const then = (n) => { m = m ? [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3]] : n; };
  const rotate = style.rotate && style.rotate !== 'none' ? style.rotate.trim().split(/\s+/) : null;
  if (rotate) {
    if (rotate.length === 4 && (Number(rotate[0]) || Number(rotate[1]))) return false;
    const turn = angle(rotate.at(-1));
    if (turn === null) return false;
    const r = (turn * (rotate.length === 4 && Number(rotate[2]) < 0 ? -1 : 1) * Math.PI) / 180;
    then([Math.cos(r), Math.sin(r), -Math.sin(r), Math.cos(r)]);
  }
  if (style.scale && style.scale !== 'none') {
    const [x, y = x] = style.scale.trim().split(/\s+/).map(Number);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
    then([x, 0, 0, y]);
  }
  if (style.transform && style.transform !== 'none') {
    const flat = /^matrix\(([^)]*)\)$/.exec(style.transform);
    if (flat) then(flat[1].split(',').slice(0, 4).map(Number));
    else {
      const deep = /^matrix3d\(([^)]*)\)$/.exec(style.transform);
      const v = deep?.[1].split(',').map(Number);
      // A matrix3d that is really 2D (no depth, no perspective) still counts.
      if (!v || v.length !== 16 || [2, 3, 6, 7, 8, 9, 11, 14].some((i) => Math.abs(v[i]) > 1e-6) || Math.abs(v[10] - 1) > 1e-6 || Math.abs(v[15] - 1) > 1e-6) return false;
      then([v[0], v[1], v[4], v[5]]);
    }
  }
  return m;
}

function createRing(doc, win) {
  const root = doc.documentElement;
  const fine = win.matchMedia('(hover: hover) and (pointer: fine)');
  const reducedQuery = win.matchMedia('(prefers-reduced-motion: reduce)');
  const removers = [];
  const listen = (target, type, handler, options) => {
    if (!target?.addEventListener) return;
    target.addEventListener(type, handler, options);
    removers.push(() => target.removeEventListener(type, handler, options));
  };
  const now = () => win.performance?.now?.() ?? Date.now();
  // Events carry their time on the same clock; reading it is free.
  const stamp = (event) => (event?.timeStamp > 0 ? event.timeStamp : now());
  const reduced = () => reducedQuery.matches;
  const paused = () => reduced() || root.dataset.motionPaused === 'true';
  const style = (element) => win.getComputedStyle(element);

  let alive = true, wanted = readRingChoice(win), running = false, page = null, navigating = false;
  // The pointer, as the last pointer event left it.
  let px = 0, py = 0, inside = false, down = false, target = null;
  let targetChanged = false, moved = false, needHit = false;
  let lastMove = 0, lastInput = 0, scrolling = false, scrollTimer = 0, scrollStamp = 0, idleTimer = 0, transitioning = false;
  // The ring: what is shown (cur) eases towards what it should be (tgt). x, y are its centre; a is its tilt in
  // degrees; r holds the four horizontal corner radii, then the four vertical ones.
  let host = null, ring = null, pop = null, frame = 0, last = 0;
  const free = (size) => ({ w: size, h: size, a: 0, r: Array(8).fill(size / 2) });
  const cur = { x: 0, y: 0, o: 0, ...free(SIZE.ring) };
  const tgt = { x: 0, y: 0, o: 0, ...free(SIZE.ring) };
  let mode = 'ring', fading = false, textUntil = 0, lastTextAt = -Infinity;
  // What the pointer's element is inside of, found once per element.
  const under = { el: null, control: null, field: false };
  const painted = { on: '' };
  let range = null;
  const text = { el: null, at: 0, stamp: -1, boxes: [] };
  const big = { el: null, at: 0 };
  const shapes = new WeakMap();
  let popover = false, shown = false, observer = null;
  const frames = doc.getElementsByTagName?.('iframe') ?? [];
  let frameTimer = 0;

  // ---------- the ring's element ----------
  function ensureHost() {
    if (!host) {
      host = doc.createElement('div');
      host.className = 'ema-ring';
      host.setAttribute('aria-hidden', 'true');
      popover = typeof host.showPopover === 'function';
      if (popover) host.setAttribute('popover', 'manual');
      ring = doc.createElement('i');
      pop = doc.createElement('b');
      host.append(ring, pop);
      painted.on = '';
      for (const key of ['x', 'y', 'a', 'w', 'h', 'o']) drawn[key] = NaN;
      drawn.r.fill(NaN);
      cur.o = tgt.o = 0;
    }
    // A page swap takes the old body, and the ring with it, out of the document (which also closes a popover).
    if (host.parentNode !== doc.body) { doc.body.append(host); shown = false; }
    if (popover && !shown) raise(false);
  }
  // The top layer keeps the ring above everything, a modal dialog included, and a dialog's own transform cannot
  // shift it. A dialog opened later lies above it, so the ring is shown again to come back on top.
  function raise(again) {
    try {
      if (shown && again) host.hidePopover();
      host.showPopover();
      shown = true;
    } catch {}
  }
  function removeHost() {
    win.cancelAnimationFrame(frame);
    frame = last = 0;
    win.clearTimeout(idleTimer); idleTimer = 0;
    win.clearTimeout(frameTimer); frameTimer = 0;
    host?.remove();
    host = ring = pop = null;
    shown = false;
    cur.o = tgt.o = 0;
    mode = 'ring'; fading = false; down = false; textUntil = 0;
  }

  // ---------- reading the page ----------
  const gap = (x, y, box) => Math.hypot(Math.max(box.left - x, 0, x - box.right), Math.max(box.top - y, 0, y - box.bottom));
  const usable = (control) => !control.disabled && control.getAttribute?.('aria-disabled') !== 'true' && !control.closest?.('[inert]');

  // Corner radii, whether it paints a box, and its opacity: read once per control, again after 200 ms (a hover
  // can fade in a background or change a radius).
  function shapeOf(control, t) {
    let shape = shapes.get(control);
    if (!shape || t - shape.at > 200) {
      const s = style(control);
      shape = { at: t, corners: [s.borderTopLeftRadius, s.borderTopRightRadius, s.borderBottomRightRadius, s.borderBottomLeftRadius], box: drawsBox(s), hidden: parseFloat(s.opacity) < 0.05 };
      shapes.set(control, shape);
    }
    return shape;
  }

  // Accumulated 2D linear transform from the control to the window, or false when one in the chain is 3D.
  function linear(control) {
    let a = 1, b = 0, c = 0, d = 1;
    for (let node = control; node && node.nodeType === 1; node = node.parentElement) {
      const m = ownLinear(style(node));
      if (m === false) return false;
      if (m) [a, b, c, d] = [m[0] * a + m[2] * b, m[1] * a + m[3] * b, m[0] * c + m[2] * d, m[1] * c + m[3] * d];
    }
    return [a, b, c, d];
  }

  // Where the ring goes around a control, or null when the control is too large, hidden or not near the pointer.
  function measure(control, t) {
    if (big.el === control && t - big.at < BIG_TTL) return null;
    const pieces = control.getClientRects?.() ?? [];
    let rect = pieces[0] ?? null;
    const fragment = pieces.length > 1;
    if (fragment) {
      // A link that wraps onto several lines: only the line piece under the pointer.
      let best = Infinity;
      for (const piece of pieces) { const d = gap(px, py, piece); if (d < best) { best = d; rect = piece; } }
    }
    if (!rect || rect.width <= 0 || rect.height <= 0) return null;
    if (rect.width > MAX.w || rect.height > MAX.h) { big.el = control; big.at = t; return null; }
    if (gap(px, py, rect) > NEAR) {
      // It moved away from a resting pointer (or the pointer is far out in its hit area): look once.
      if (mode === 'hug') needHit = true;
      return null;
    }
    const shape = shapeOf(control, t);
    if (shape.hidden) return null;
    // Rotated or scaled (itself or by an ancestor): its window box is larger than its layout box.
    let w = rect.width, h = rect.height, a = 0, sx = 1, sy = 1;
    const layoutW = control.offsetWidth, layoutH = control.offsetHeight;
    if (!fragment && layoutW > 0 && layoutH > 0 && (Math.abs(layoutW - w) > 0.6 || Math.abs(layoutH - h) > 0.6)) {
      const m = linear(control);
      if (m) {
        sx = Math.hypot(m[0], m[1]);
        sy = (m[0] * m[3] - m[1] * m[2]) / (sx || 1);
        const shear = (m[0] * m[2] + m[1] * m[3]) / ((sx * sy) || 1);
        if (sx > 0 && sy > 0 && Math.abs(shear) < 0.02) {
          a = (Math.atan2(m[1], m[0]) * 180) / Math.PI;
          w = layoutW * sx; h = layoutH * sy;
        } else { sx = sy = 1; }
      }
    }
    const baseW = fragment ? rect.width : w / sx, baseH = fragment ? rect.height : h / sy;
    let radii = shape.corners.map((value) => corner(value, baseW, baseH));
    radii = fitRadii([...radii.map(([x]) => x), ...radii.map(([, y]) => y)], baseW, baseH);
    // A control that draws nothing (a text link) gets soft corners rather than a sharp box around its text.
    if (!shape.box && radii.every((r) => r === 0)) radii = radii.map(() => SOFT);
    const outer = fitRadii(radii.map((r, i) => r * (i < 4 ? sx : sy) + PAD), w + PAD * 2, h + PAD * 2);
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, w: w + PAD * 2, h: h + PAD * 2, a, r: outer };
  }

  // True on text the element itself holds. Its own text nodes are the only text that can be under the pointer
  // when the pointer event names this element. Gaps between lines count too, so the ring does not flicker.
  function overText(el, t) {
    if (text.el !== el || text.stamp !== scrollStamp || t - text.at > TEXT_TTL) {
      text.el = el; text.at = t; text.stamp = scrollStamp; text.boxes.length = 0;
      range ??= doc.createRange?.() ?? null;
      let count = 0;
      for (let node = el.firstChild; node && range && count < 400; node = node.nextSibling, count++) {
        if (node.nodeType !== 3 || !/\S/.test(node.data)) continue;
        range.selectNodeContents(node);
        for (const box of range.getClientRects()) text.boxes.push(box.left - 8, box.top - 9, box.right + 8, box.bottom + 9);
      }
    }
    const boxes = text.boxes;
    for (let i = 0; i < boxes.length; i += 4) if (px >= boxes[i] && px <= boxes[i + 2] && py >= boxes[i + 1] && py <= boxes[i + 3]) return true;
    return false;
  }

  function modalWithoutTopLayer() {
    if (popover) return false;
    try { return Boolean(doc.querySelector('dialog:modal')); } catch { return Boolean(doc.querySelector('dialog[open]')); }
  }

  // What the ring should be now. Runs inside a frame, before anything is written.
  function decide(t) {
    targetChanged = moved = false;
    const el = target;
    let next = 'ring', box = null;
    if (!inside) next = 'hidden';
    else if (el?.nodeType === 1) {
      if (EMBEDS.has(el.tagName) || doc.fullscreenElement || modalWithoutTopLayer()) next = 'hidden';
      else {
        if (under.el !== el) { under.el = el; under.control = el.closest?.(CONTROL) ?? null; under.field = Boolean(el.closest?.(FIELD)); }
        const control = under.control;
        if (control && usable(control)) box = measure(control, t);
        if (box) next = 'hug';
        else if (under.field || overText(el, t)) next = 'text';
      }
    }
    // Just off text the ring stays small for a moment, so gaps between lines and paragraphs do not flicker.
    if (next === 'text') { lastTextAt = t; textUntil = 0; }
    else if (next === 'ring' && t - lastTextAt < TEXT_HOLD) { next = 'text'; textUntil = lastTextAt + TEXT_HOLD; }
    else { textUntil = 0; if (next !== 'ring') lastTextAt = -Infinity; }
    mode = next;
    if (box) Object.assign(tgt, box);
    watchFrames();
  }

  // Next to a frame, a pointer that stops sending events has most likely gone into it: let the ring go.
  function watchFrames() {
    win.clearTimeout(frameTimer); frameTimer = 0;
    if (!inside || mode === 'hidden' || !frames.length) return;
    let near = false;
    for (const frame of frames) {
      const box = frame.getBoundingClientRect();
      if (box.width > 0 && gap(px, py, box) <= FRAME_NEAR) { near = true; break; }
    }
    if (!near) return;
    const at = lastMove;
    frameTimer = win.setTimeout(() => {
      frameTimer = 0;
      if (lastMove === at && inside) leave();
    }, FRAME_QUIET);
  }

  // ---------- one frame: read, then write ----------
  function want() { if (!frame && host && alive) frame = win.requestAnimationFrame(tick); }

  function tick(time) {
    frame = 0;
    if (!running || !host) return;
    const t = time;
    const dt = Math.min(48, last ? Math.max(0, time - last) : 16);
    last = time;
    if (transitioning && !targetChanged && !moved) {
      // A page swap is fading in over a resting pointer; the pointer is over the transition's snapshot, so
      // nothing can be looked up. Hold the ring as it is (the header's links stay where they were) until it ends.
    } else if (scrolling) {
      // The page moves under a resting pointer. Keep a control that stays under it (a link in the fixed header),
      // let go of one that scrolls away, and start nothing new until scrolling stops.
      if (targetChanged || moved || mode === 'hug') decide(t);
    } else {
      if (needHit) {
        needHit = false;
        const el = inside ? doc.elementFromPoint(px, py) : null;
        if (el !== target) { target = el; targetChanged = true; }
        moved = true;
      }
      if (targetChanged || moved || mode === 'hug' || (textUntil && t >= textUntil)) decide(t);
    }
    if (mode !== 'hug') {
      const size = mode === 'text' ? SIZE.text : down ? SIZE.down : SIZE.ring;
      tgt.x = px; tgt.y = py; tgt.w = tgt.h = size; tgt.a = 0; tgt.r.fill(size / 2);
    }
    tgt.o = mode === 'hidden' || (fading && mode !== 'hug') ? 0 : ALPHA[mode === 'hug' ? 'hug' : mode === 'text' ? 'text' : 'ring'];
    // A ring that cannot be seen reappears where it belongs instead of flying in from where it faded.
    if (cur.o < 0.04 && tgt.o > 0) Object.assign(cur, { x: tgt.x, y: tgt.y, w: tgt.w, h: tgt.h, a: tgt.a, r: [...tgt.r] });
    const ease = (tau) => 1 - Math.exp(-dt / tau);
    const kMove = ease(mode === 'hug' ? TAU.hug : TAU.move), kSize = ease(TAU.size), kFade = ease(tgt.o < cur.o ? TAU.fadeOut : TAU.fadeIn);
    let delta = 0;
    const step = (key, k) => { const d = tgt[key] - cur[key]; cur[key] = Math.abs(d) < 0.01 ? tgt[key] : cur[key] + d * k; delta += Math.abs(d); };
    step('x', kMove); step('y', kMove); step('w', kSize); step('h', kSize); step('a', kSize); step('o', kFade);
    for (let i = 0; i < 8; i++) { const d = tgt.r[i] - cur.r[i]; cur.r[i] = Math.abs(d) < 0.01 ? tgt.r[i] : cur.r[i] + d * kSize; delta += Math.abs(d); }
    const tracking = mode === 'hug' && t - lastInput < SETTLE;
    const going = delta > 0.05 || tracking || textUntil > t || (!scrolling && !transitioning && (needHit || targetChanged));
    // Settled: land exactly on the target, so a faded ring is fully gone and a resting one is exact.
    if (!going) { cur.x = tgt.x; cur.y = tgt.y; cur.w = tgt.w; cur.h = tgt.h; cur.a = tgt.a; cur.o = tgt.o; for (let i = 0; i < 8; i++) cur.r[i] = tgt.r[i]; }
    paint();
    if (going) want();
    else { last = 0; rest(); }
  }

  // What was last written, as numbers: a style is formatted and written only when its value changed.
  const drawn = { x: NaN, y: NaN, a: NaN, w: NaN, h: NaN, o: NaN, r: Array(8).fill(NaN) };
  const differs = (a, b, eps) => !(Math.abs(a - b) < eps);
  function paint() {
    const x = cur.x - cur.w / 2, y = cur.y - cur.h / 2;
    if (differs(x, drawn.x, 0.005) || differs(y, drawn.y, 0.005) || differs(cur.a, drawn.a, 0.0005)) {
      drawn.x = x; drawn.y = y; drawn.a = cur.a;
      const turn = Math.abs(cur.a) > 0.005 ? ` rotate(${cur.a.toFixed(3)}deg)` : '';
      ring.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0)${turn}`;
    }
    if (differs(cur.w, drawn.w, 0.005)) { drawn.w = cur.w; ring.style.width = `${cur.w.toFixed(2)}px`; }
    if (differs(cur.h, drawn.h, 0.005)) { drawn.h = cur.h; ring.style.height = `${cur.h.toFixed(2)}px`; }
    let radii = false;
    for (let i = 0; i < 8; i++) if (differs(cur.r[i], drawn.r[i], 0.005)) { radii = true; break; }
    if (radii) {
      for (let i = 0; i < 8; i++) drawn.r[i] = cur.r[i];
      const r = cur.r.map((value) => value.toFixed(2));
      ring.style.borderRadius = r.every((value) => value === r[0]) ? `${r[0]}px` : `${r.slice(0, 4).join('px ')}px / ${r.slice(4).join('px ')}px`;
    }
    if (differs(cur.o, drawn.o, 0.0005)) { drawn.o = cur.o; ring.style.opacity = cur.o.toFixed(3); }
    const on = mode === 'hug' ? 'hug' : mode === 'text' ? 'text' : 'ring';
    if (on !== painted.on) host.dataset.on = painted.on = on;
  }

  // The pointer rests: after a while the free ring fades (a wrapped control keeps its ring).
  function rest() {
    if (idleTimer || fading || mode === 'hug' || mode === 'hidden' || cur.o < 0.04) return;
    idleTimer = win.setTimeout(() => {
      idleTimer = 0;
      if (!host) return;
      if (now() - lastMove >= IDLE - 20 && mode !== 'hug') { fading = true; want(); } else rest();
    }, Math.max(20, IDLE - (now() - lastMove)));
  }

  // One short ripple where the button was released.
  function ripple() {
    if (!pop) return;
    const x = `${(px - 13).toFixed(2)}px`, y = `${(py - 13).toFixed(2)}px`;
    pop.style.width = pop.style.height = '26px';
    if (typeof pop.animate === 'function') {
      pop.getAnimations?.().forEach((animation) => animation.cancel());
      pop.animate([
        { opacity: 0.7, transform: `translate3d(${x},${y},0) scale(.8)` },
        { opacity: 0, transform: `translate3d(${x},${y},0) scale(2.2)` },
      ], { duration: 380, easing: 'ease-out' });
    } else {
      pop.style.setProperty('--x', x);
      pop.style.setProperty('--y', y);
      pop.classList.remove('is-pop'); void pop.offsetWidth; pop.classList.add('is-pop');
    }
  }

  // ---------- input: note it and ask for a frame; never measure here ----------
  function onPointer(event) {
    if (!running) return;
    if (event.pointerType !== 'mouse') {
      if (host) { mode = 'hidden'; cur.o = tgt.o = 0; paint(); }
      return;
    }
    const el = event.target;
    // When a page transition starts and while it runs, the browser re-sends hover events for a pointer that has
    // not moved, aimed at the transition's snapshot (the root). They say nothing about what is under the pointer.
    const still = inside && event.clientX === px && event.clientY === py;
    if (still && (el === root || transitioning)) return;
    px = event.clientX; py = event.clientY; inside = true; moved = true;
    // Pointer capture sends events to the capturing element wherever the pointer is: look instead.
    if (el?.nodeType === 1 && !(event.buttons && el.hasPointerCapture?.(event.pointerId))) {
      if (el !== target) { target = el; targetChanged = true; }
    } else needHit = true;
    lastMove = lastInput = stamp(event);
    fading = false;
    ensureHost();
    want();
  }
  function onDown(event) {
    if (!running || !host) return;
    if (event.pointerType !== 'mouse') { mode = 'hidden'; cur.o = tgt.o = 0; paint(); return; }
    down = true; lastInput = stamp(event); want();
  }
  function onUp(event) {
    if (!running || !host || event.pointerType !== 'mouse') return;
    down = false;
    px = event.clientX ?? px; py = event.clientY ?? py;
    ripple();
    // A click often changes what is under the pointer (a menu opens, a scene turns).
    needHit = true; lastInput = stamp(event); ensureHost(); want();
  }
  function onScroll(event) {
    if (!running || !host) return;
    scrollStamp += 1; lastInput = stamp(event);
    if (!scrolling) { scrolling = true; want(); }
    win.clearTimeout(scrollTimer);
    scrollTimer = win.setTimeout(endScroll, SCROLL_END);
  }
  function endScroll() {
    win.clearTimeout(scrollTimer); scrollTimer = 0;
    if (!scrolling) return;
    scrolling = false; needHit = true; want();
  }
  function leave() {
    inside = false;
    if (host) { mode = 'hidden'; want(); }
  }
  function lookAgain() {
    text.el = null; scrollStamp += 1;
    if (host) { needHit = true; want(); }
  }

  // ---------- switch, preferences and lifetime ----------
  function render() {
    if (!page) return;
    const { toggle, card, stateLabel, status } = page;
    toggle.setAttribute('aria-checked', String(wanted));
    if (stateLabel) stateLabel.textContent = wanted ? stateLabel.dataset.on : stateLabel.dataset.off;
    if (card) card.hidden = !fine.matches;
    if (status) {
      const reason = reduced() ? status.dataset.reduced : paused() ? status.dataset.paused : '';
      status.textContent = reason ?? '';
      status.hidden = !reason;
    }
  }
  function refresh() {
    const next = wanted && fine.matches && !paused();
    if (next !== running) {
      running = next;
      if (!running) removeHost();
      else if (inside) { ensureHost(); needHit = true; want(); }
    }
    render();
  }
  const restore = () => { wanted = readRingChoice(win); refresh(); };

  listen(win, 'pointermove', onPointer, { passive: true });
  listen(win, 'pointerover', onPointer, { passive: true });
  listen(win, 'pointerdown', onDown, { passive: true });
  listen(win, 'pointerup', onUp, { passive: true });
  listen(win, 'pointercancel', () => { down = false; }, { passive: true });
  // Capturing on the window also hears scrolls inside the console panel and other scrolling boxes.
  listen(win, 'scroll', onScroll, { passive: true, capture: true });
  listen(win, 'wheel', onScroll, { passive: true });
  listen(win, 'scrollend', endScroll, { passive: true, capture: true });
  listen(win, 'resize', lookAgain, { passive: true });
  listen(root, 'mouseleave', leave);
  listen(win, 'blur', leave);
  listen(doc, 'visibilitychange', () => { if (doc.visibilityState === 'hidden') leave(); });
  listen(doc, 'fullscreenchange', lookAgain);
  listen(win, 'storage', (event) => { if (event.key === RING_STORAGE_KEY || event.key === null) restore(); });
  listen(win, 'pageshow', restore);
  listen(doc, 'site:motion-change', refresh);
  listen(fine, 'change', refresh);
  listen(reducedQuery, 'change', refresh);
  // In-site navigation: the ring waits for the next page and carries on there. While the new page fades in the
  // pointer is over the transition's snapshot, so the ring looks again once the transition has finished.
  listen(doc, 'astro:before-preparation', () => { navigating = true; });
  listen(doc, 'astro:before-swap', (event) => {
    const finished = event.viewTransition?.finished;
    if (typeof finished?.then !== 'function') return;
    transitioning = true;
    const done = () => { transitioning = false; lookAgain(); };
    finished.then(done, done);
  });
  listen(doc, 'astro:after-swap', () => { if (!page) destroy(); });
  listen(doc, 'astro:page-load', () => { navigating = false; });
  // A modal dialog or popover that opens later lies above the ring in the top layer; bring the ring back on top.
  if (typeof win.MutationObserver === 'function') {
    observer = new win.MutationObserver((records) => {
      if (!host) return;
      if (popover && records.some((record) => record.target.tagName === 'DIALOG' && record.target.open)) raise(true);
      lookAgain();
    });
    observer.observe(root, { subtree: true, attributes: true, attributeFilter: ['open'] });
  }
  listen(doc, 'toggle', (event) => {
    if (!host || !popover || event.target === host || event.newState !== 'open') return;
    raise(true);
    lookAgain();
  }, { capture: true });

  function attach(toggle) {
    const card = toggle.closest?.('[data-ring-card]') ?? null;
    const stateLabel = toggle.querySelector?.('[data-ring-state]') ?? null;
    const status = doc.querySelector('[data-ring-status]');
    const onClick = () => {
      wanted = !wanted;
      sessionChoices.set(win, wanted);
      try { win.localStorage.setItem(RING_STORAGE_KEY, wanted ? 'on' : 'off'); } catch {}
      refresh();
    };
    toggle.addEventListener('click', onClick);
    const mine = { toggle, card, stateLabel, status };
    page = mine;
    navigating = false;
    // A swapped-in page: the ring is already where the pointer is; find what is under it on this page.
    if (host) { ensureHost(); lookAgain(); }
    refresh();
    return () => {
      toggle.removeEventListener('click', onClick);
      if (page === mine) page = null;
      // Leaving for another Sakura Archive page keeps the ring; anything else ends it.
      if (!navigating) destroy();
    };
  }

  function destroy() {
    if (!alive) return;
    alive = false;
    running = false;
    win.clearTimeout(scrollTimer);
    removeHost();
    observer?.disconnect();
    removers.splice(0).forEach((remove) => remove());
    page = null;
    if (win.__emaCursorRing === api) delete win.__emaCursorRing;
  }

  const api = { doc, attach, destroy };
  return api;
}
