import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { mountEmaCursorRing, readRingChoice, RING_STORAGE_KEY } from "../src/themes/ema/lib/cursor-ring.mjs";
import { mountEmaConsole } from "../src/themes/ema/lib/console.mjs";

// A small element: event target, attributes, child nodes (elements and text), class list, inline style and the
// geometry the ring reads (client rects, layout size, computed style).
const counts = { rects: 0, bounds: 0, hits: 0, ranges: 0, styles: 0 };
function el(tag = "div", extra = {}) {
  const classes = new Set();
  const node = Object.assign(new EventTarget(), {
    nodeType: 1, tagName: tag.toUpperCase(), dataset: {}, attributes: {}, childNodes: [], parentNode: null, hidden: false, className: "", textContent: "",
    style: { setProperty(key, value) { this[key] = value; } },
    classList: { add: (name) => classes.add(name), remove: (name) => classes.delete(name), contains: (name) => classes.has(name), toggle: (name, on) => (on ? classes.add(name) : classes.delete(name)) },
    computed: {},
    rects: [],
    offsetWidth: 0, offsetHeight: 0,
    setAttribute(key, value) { this.attributes[key] = String(value); },
    getAttribute(key) { return this.attributes[key] ?? null; },
    append(...kids) {
      for (const kid of kids) { kid.remove?.(); kid.parentNode = this; this.childNodes.push(kid); }
    },
    remove() {
      if (!this.parentNode) return;
      this.parentNode.childNodes.splice(this.parentNode.childNodes.indexOf(this), 1);
      this.parentNode = null;
    },
    getClientRects() { counts.rects++; return this.rects; },
    getBoundingClientRect() { counts.bounds++; return this.rects[0] ?? { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 }; },
    hasPointerCapture() { return false; },
    closest() { return null; },
    querySelector() { return null; },
    focus() { focused.current = this; },
  }, extra);
  // Getters are defined, not assigned: Object.assign would copy their first value.
  Object.defineProperties(node, {
    children: { get() { return this.childNodes.filter((child) => child.nodeType === 1); } },
    parentElement: { get() { return this.parentNode?.nodeType === 1 ? this.parentNode : null; } },
    firstChild: { get() { return this.childNodes[0] ?? null; } },
    nextSibling: { get() { const list = this.parentNode?.childNodes ?? []; return list[list.indexOf(this) + 1] ?? null; } },
  });
  return node;
}
const textNode = (data, rects) => Object.defineProperty({ nodeType: 3, data, rects, parentNode: null, remove() {} }, "nextSibling", { get() { const list = this.parentNode?.childNodes ?? []; return list[list.indexOf(this) + 1] ?? null; } });
const box = (left, top, width, height) => ({ left, top, width, height, right: left + width, bottom: top + height });
const focused = { current: null };
const media = (matches) => Object.assign(new EventTarget(), { matches });

// The page: a small pill control at x 100-180, y 100-140, and whatever a test adds with `place`. Anything else is
// plain page. Time is simulated: frames are 16 ms apart and timers run when the clock passes them.
function page({ fine = true, reduced = false, paused = false, store = new Map(), storageBlocked = false, withToggle = true, win: reuse, popover = false } = {}) {
  const stateLabel = el("span", { dataset: { on: "On", off: "Off" } });
  const card = el("div", { hidden: true });
  const toggle = el("button", { closest: (s) => (s === "[data-ring-card]" ? card : null), querySelector: (s) => (s === "[data-ring-state]" ? stateLabel : null) });
  const status = el("p", { hidden: true, dataset: { paused: "Paused", reduced: "Reduced" } });
  const body = el("body");
  const html = el("html", { dataset: { motionPaused: String(paused || reduced) } });
  html.append(body);
  const plain = el("p");
  body.append(plain);
  const zones = [];
  const frameList = []; // the page's iframes, as the live collection getElementsByTagName("iframe") would be
  // A control or text block occupying a box; closest() finds the control for itself and its descendants.
  const place = (node, rect, { control = true, computed = {}, offset } = {}) => {
    node.rects = Array.isArray(rect) ? rect : [rect];
    node.computed = { borderTopLeftRadius: "0px", borderTopRightRadius: "0px", borderBottomRightRadius: "0px", borderBottomLeftRadius: "0px", backgroundColor: "rgba(0, 0, 0, 0)", backgroundImage: "none", boxShadow: "none", opacity: "1", transform: "none", rotate: "none", scale: "none", ...computed };
    const first = node.rects[0];
    node.offsetWidth = offset?.[0] ?? first.width; node.offsetHeight = offset?.[1] ?? first.height;
    if (control) node.closest = (s) => (s.includes("a[href]") ? node : null);
    body.append(node);
    zones.push(node);
    if (node.tagName === "IFRAME") frameList.push(node);
    return node;
  };
  const pill = place(el("a"), box(100, 100, 80, 40), { computed: { borderTopLeftRadius: "999px", borderTopRightRadius: "999px", borderBottomRightRadius: "999px", borderBottomLeftRadius: "999px" } });
  const created = [];
  const doc = el("document", {
    documentElement: html, body,
    visibilityState: "visible",
    querySelector: (s) => ({ "[data-ring-toggle]": withToggle ? toggle : null, "[data-ring-status]": status }[s] ?? null),
    createElement: (tag) => {
      const node = el(tag);
      if (popover && tag === "div") Object.assign(node, { shownTimes: 0, hiddenTimes: 0, showPopover() { this.shownTimes++; }, hidePopover() { this.hiddenTimes++; } });
      created.push(node);
      return node;
    },
    createRange: () => { counts.ranges++; return { selectNodeContents(n) { this.node = n; }, getClientRects() { counts.rects++; return this.node.rects; } }; },
    getElementsByTagName: (tag) => (tag === "iframe" ? frameList : []),
    elementFromPoint: (x, y) => { counts.hits++; return zones.findLast((zone) => zone.rects.some((r) => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom)) ?? plain; },
  });
  const clock = { now: 0 };
  const frames = new Map();
  const timers = new Map();
  let timerId = 0;
  const observers = [];
  const queries = { fine: media(fine), reduced: media(reduced) };
  const win = reuse ?? Object.assign(new EventTarget(), {
    localStorage: storageBlocked
      ? { getItem() { throw new Error("blocked"); }, setItem() { throw new Error("blocked"); } }
      : { getItem: (key) => store.get(key) ?? null, setItem: (key, value) => store.set(key, String(value)) },
  });
  Object.assign(win, {
    setTimeout: (fn, ms = 0) => { timerId++; timers.set(timerId, { fn, at: clock.now + ms }); return timerId; },
    clearTimeout: (id) => timers.delete(id),
    getComputedStyle: (node) => { counts.styles++; return node.computed ?? {}; },
    performance: { now: () => clock.now },
    matchMedia: (query) => (query.includes("prefers-reduced-motion") ? queries.reduced : queries.fine),
    requestAnimationFrame: (fn) => { const id = frames.size + 1 + Math.random(); frames.set(id, fn); return id; },
    cancelAnimationFrame: (id) => frames.delete(id),
    MutationObserver: class { constructor(callback) { this.callback = callback; observers.push(this); } observe() {} disconnect() { this.callback = null; } },
  });
  const cleanup = mountEmaCursorRing(doc, win);
  const runTimers = () => {
    for (const [id, timer] of [...timers].sort((a, b) => a[1].at - b[1].at)) if (timer.at <= clock.now) { timers.delete(id); timer.fn(); }
  };
  // Runs frames (16 ms apart) until none is asked for, or for `ms` of simulated time.
  const flush = (ms = 2000) => {
    const end = clock.now + ms;
    while (clock.now < end) {
      if (!frames.size) {
        const next = Math.min(...[...timers.values()].map((timer) => timer.at));
        if (!Number.isFinite(next) || next > end) { clock.now = end; break; }
        clock.now = Math.max(clock.now, next);
        runTimers();
        continue;
      }
      clock.now += 16;
      runTimers();
      const batch = [...frames.entries()];
      frames.clear();
      for (const [, fn] of batch) fn(clock.now);
    }
  };
  const pointer = (type, x, y, { pointerType = "mouse", over = null, run = true } = {}) => {
    const event = Object.assign(new Event(type), { clientX: x, clientY: y, pointerType, pointerId: 1, buttons: type === "pointerdown" ? 1 : 0 });
    if (over) Object.defineProperty(event, "target", { value: over });
    Object.defineProperty(event, "timeStamp", { value: clock.now });
    win.dispatchEvent(event);
    if (run) flush(600);
  };
  const move = (x, y, options) => pointer("pointermove", x, y, options);
  const scroll = () => { const event = new Event("scroll"); Object.defineProperty(event, "timeStamp", { value: clock.now }); win.dispatchEvent(event); };
  const ring = () => body.children.find((child) => child.className === "ema-ring") ?? null;
  const circle = () => ring()?.children[0] ?? null;
  const setMotion = (motionPaused) => {
    html.dataset.motionPaused = String(motionPaused || queries.reduced.matches);
    doc.dispatchEvent(new Event("site:motion-change"));
  };
  return { doc, win, body, html, plain, pill, toggle, card, status, stateLabel, store, queries, cleanup, flush, pointer, move, scroll, ring, circle, setMotion, place, clock, observers, created, frames, timers };
}
const reset = () => { for (const key in counts) counts[key] = 0; };

test("the cursor ring is on by default and follows a mouse, keeping the native pointer", () => {
  const p = page();
  assert.equal(p.toggle.getAttribute("aria-checked"), "true");
  assert.equal(p.stateLabel.textContent, "On");
  assert.equal(p.card.hidden, false, "the switch shows where a mouse or trackpad is the pointer");
  assert.equal(p.ring(), null, "nothing is drawn before the pointer moves");
  p.move(50, 60, { over: p.plain });
  const host = p.ring();
  assert.ok(host, "a mouse move draws the ring");
  assert.equal(host.getAttribute("aria-hidden"), "true");
  assert.equal(p.circle().style.transform, "translate3d(37.00px,47.00px,0)", "a 26px ring centred on the pointer");
  assert.ok(Number(p.circle().style.opacity) > .8);
  p.cleanup();
});

test("the free ring keeps up with the pointer: within a pixel after one frame", () => {
  const p = page();
  p.move(50, 60, { over: p.plain });
  p.pointer("pointermove", 250, 60, { over: p.plain, run: false });
  p.flush(16);
  const [x] = /translate3d\(([-\d.]+)px/.exec(p.circle().style.transform).slice(1).map(Number);
  assert.ok(Math.abs(x + 13 - 250) < 30, `one frame after a 200px jump the ring is ${Math.abs(x + 13 - 250).toFixed(1)}px behind`);
  p.flush(48);
  const [x2] = /translate3d\(([-\d.]+)px/.exec(p.circle().style.transform).slice(1).map(Number);
  assert.ok(Math.abs(x2 + 13 - 250) < 0.5, "and on the pointer within three frames");
  p.cleanup();
});

test("the ring hugs a small control from the outside", () => {
  const p = page();
  p.move(140, 120, { over: p.pill });
  const host = p.ring();
  assert.equal(host.dataset.on, "hug");
  assert.equal(p.circle().style.width, "90.00px");
  assert.equal(p.circle().style.height, "50.00px");
  assert.equal(p.circle().style.borderRadius, "25.00px");
  p.pointer("pointerup", 140, 120, { over: p.pill });
  assert.ok(host.children[1].classList.contains("is-pop"), "a click gives one ripple");
  p.cleanup();
});

test("pointer handlers never measure: the element comes from the event and the frame reads once", () => {
  const p = page();
  p.move(10, 10, { over: p.plain });
  reset();
  for (let i = 0; i < 12; i++) p.pointer("pointermove", 120 + i, 118, { over: p.pill, run: false });
  assert.deepEqual([counts.hits, counts.rects, counts.bounds, counts.styles], [0, 0, 0, 0], "twelve moves read nothing from the page");
  p.flush(16);
  assert.equal(counts.hits, 0, "the event already named the element under the pointer: no hit test");
  assert.equal(counts.rects, 1, "one frame measures the control once");
  reset();
  // Events from the window itself (no element) are looked up, once per frame however many arrive.
  for (let i = 0; i < 12; i++) p.pointer("pointermove", 130 + i, 120, { run: false });
  p.flush(16);
  assert.equal(counts.hits, 1);
  p.cleanup();
});

test("each corner follows the control's own radius, percentages resolved; soft corners only for text links", () => {
  const p = page();
  const tab = p.place(el("a"), box(300, 100, 100, 40), { computed: { borderTopLeftRadius: "14px", borderTopRightRadius: "14px", backgroundColor: "rgb(250, 230, 240)" } });
  p.move(350, 120, { over: tab });
  assert.equal(p.circle().style.borderRadius, "19.00px 19.00px 5.00px 5.00px / 19.00px 19.00px 5.00px 5.00px", "a tab: round top, square bottom");
  const dot = p.place(el("button"), box(500, 100, 44, 44), { computed: { borderTopLeftRadius: "50%", borderTopRightRadius: "50%", borderBottomRightRadius: "50%", borderBottomLeftRadius: "50%", backgroundColor: "rgb(255, 255, 255)" } });
  p.move(522, 122, { over: dot });
  assert.deepEqual([p.circle().style.width, p.circle().style.height, p.circle().style.borderRadius], ["54.00px", "54.00px", "27.00px"], "50% on a 44px button is a circle, not a 50px radius");
  const square = p.place(el("button"), box(600, 100, 60, 30), { computed: { borderTopWidth: "1px", borderTopStyle: "solid", borderTopColor: "rgb(0, 0, 0)" } });
  p.move(630, 115, { over: square });
  assert.equal(p.circle().style.borderRadius, "5.00px", "a square box keeps square corners, offset by the gap");
  const link = p.place(el("a"), box(700, 100, 60, 20));
  p.move(730, 110, { over: link });
  assert.equal(p.circle().style.borderRadius, "13.00px", "a text link that draws no box gets soft corners");
  p.cleanup();
});

test("a link that wraps onto two lines: the ring wraps the line piece under the pointer", () => {
  const p = page();
  const wrapped = p.place(el("a"), [box(600, 200, 100, 20), box(500, 228, 40, 20)]);
  p.move(520, 238, { over: wrapped });
  assert.equal(p.ring().dataset.on, "hug");
  assert.deepEqual([p.circle().style.width, p.circle().style.height], ["50.00px", "30.00px"], "the second piece only, not a box over both lines");
  assert.equal(p.circle().style.transform, "translate3d(495.00px,223.00px,0)");
  p.move(650, 210, { over: wrapped });
  assert.equal(p.circle().style.width, "110.00px", "moving to the first line wraps that piece");
  p.cleanup();
});

test("a tilted control gets a tilted ring of its own size", () => {
  const p = page();
  // 100 × 40 turned 10°: its window box is 105.43 × 56.76 around (850, 120).
  const tilted = p.place(el("button"), box(850 - 52.715, 120 - 28.38, 105.43, 56.76), { offset: [100, 40], computed: { rotate: "10deg", borderTopLeftRadius: "8px", borderTopRightRadius: "8px", borderBottomRightRadius: "8px", borderBottomLeftRadius: "8px", backgroundColor: "rgb(255, 255, 255)" } });
  p.move(850, 120, { over: tilted });
  assert.deepEqual([p.circle().style.width, p.circle().style.height], ["110.00px", "50.00px"]);
  assert.match(p.circle().style.transform, /^translate3d\(795\.00px,95\.00px,0\) rotate\(10\.000deg\)$/);
  assert.equal(p.circle().style.borderRadius, "13.00px");
  p.cleanup();
});

test("cards and other large links keep the free ring", () => {
  const p = page();
  const cardLink = p.place(el("a"), box(100, 300, 400, 200));
  p.move(300, 400, { over: cardLink });
  assert.equal(p.ring().dataset.on, "ring");
  assert.equal(p.circle().style.width, "26.00px");
  p.cleanup();
});

test("over text the ring turns small and faint instead of covering it, and line gaps do not flicker", () => {
  const p = page();
  const para = el("p");
  para.append(textNode("Two lines of text", [box(100, 600, 300, 18), box(100, 630, 200, 18)]));
  p.place(para, box(100, 600, 300, 48), { control: false });
  p.move(150, 609, { over: para });
  assert.equal(p.ring().dataset.on, "text");
  assert.equal(p.circle().style.width, "10.00px");
  assert.equal(Number(p.circle().style.opacity).toFixed(1), "0.5");
  p.pointer("pointermove", 150, 624, { over: para, run: false });
  p.flush(32);
  assert.equal(p.ring().dataset.on, "text", "the gap between two lines still counts as text");
  p.pointer("pointermove", 380, 640, { over: para, run: false });
  p.flush(64);
  assert.equal(p.ring().dataset.on, "text", "just off the text it holds for a moment");
  p.flush(800);
  assert.equal(p.ring().dataset.on, "ring", "then grows back");
  assert.equal(p.circle().style.width, "26.00px");
  reset();
  for (let i = 0; i < 20; i++) { p.pointer("pointermove", 150 + i, 609, { over: para, run: false }); p.flush(16); }
  assert.equal(counts.ranges, 0, "one Range is reused for every text check");
  assert.ok(counts.rects <= 2, `text boxes come from a cache while the pointer stays on one element (${counts.rects} reads)`);
  p.cleanup();
});

test("text fields count as text; the comments frame and other embeds hide the ring", () => {
  const p = page();
  const field = el("input");
  p.place(field, box(100, 700, 300, 44), { control: false });
  field.closest = (s) => (s.includes("input:not([type])") ? field : null);
  p.move(200, 720, { over: field });
  assert.equal(p.ring().dataset.on, "text");
  const frame = el("iframe");
  p.place(frame, box(500, 600, 400, 300), { control: false });
  p.move(700, 700, { over: frame });
  assert.equal(Number(p.circle().style.opacity), 0, "the pointer's events go to the frame, so the ring waits outside");
  p.move(50, 60, { over: p.plain });
  assert.ok(Number(p.circle().style.opacity) > .8);
  p.cleanup();
});

test("the comments frame from another site: a pointer that goes silent right next to it lets the ring go", () => {
  const p = page();
  // A cross-site frame runs in its own process: the page gets no event at all once the pointer is inside.
  p.place(el("iframe"), box(100, 600, 600, 200), { control: false });
  const opacity = () => Number(p.circle().style.opacity);
  p.move(300, 400, { over: p.plain });
  p.pointer("pointermove", 300, 585, { over: p.plain, run: false }); // the last event the page hears, 15 px above
  p.flush(48);
  assert.ok(opacity() > .5, "visible while events still come");
  p.flush(1000);
  assert.equal(opacity(), 0, "silent next to the frame: the pointer went in, the ring goes");
  p.move(300, 480, { over: p.plain });
  assert.ok(opacity() > .8, "back on the page it returns at once");
  p.flush(400);
  assert.ok(opacity() > .8, "and stays when the pointer rests away from the frame");
  p.cleanup();
});

test("scrolling: a control that stays under the pointer keeps its ring, one that scrolls away is let go", () => {
  const p = page();
  p.move(140, 120, { over: p.pill });
  assert.equal(p.ring().dataset.on, "hug");
  reset();
  p.scroll();
  p.flush(64);
  assert.equal(p.ring().dataset.on, "hug", "a control that does not move with the page (a fixed header link) keeps its ring");
  assert.equal(counts.hits, 0, "and nothing is hit-tested while scrolling");
  // The page carries the control up and away from the resting pointer; another one arrives under it.
  p.pill.rects = [box(100, 20, 80, 40)];
  const next = p.place(el("a"), box(110, 105, 60, 30), { computed: { borderTopLeftRadius: "6px", borderTopRightRadius: "6px", borderBottomRightRadius: "6px", borderBottomLeftRadius: "6px", backgroundColor: "rgb(255, 255, 255)" } });
  p.scroll();
  p.flush(64);
  assert.equal(p.ring().dataset.on, "ring", "the ring lets go and stays with the pointer");
  const [x, y] = /translate3d\(([-\d.]+)px,([-\d.]+)px/.exec(p.circle().style.transform).slice(1).map(Number);
  assert.ok(Math.hypot(x + parseFloat(p.circle().style.width) / 2 - 140, y + parseFloat(p.circle().style.height) / 2 - 120) < 1, "centred on the pointer");
  assert.equal(counts.hits, 0, "a new control is not looked for while the page still scrolls");
  p.flush(800);
  assert.equal(counts.hits, 1, "one look once scrolling stops");
  assert.equal(p.ring().dataset.on, "hug");
  assert.equal(p.circle().style.width, "70.00px", "around the control now under the pointer");
  void next;
  p.cleanup();
});

test("a resting pointer: the free ring fades after a pause, a wrapped control keeps its ring", () => {
  const p = page();
  p.move(50, 60, { over: p.plain });
  p.flush(2000);
  assert.ok(Number(p.circle().style.opacity) > .8);
  p.flush(1500);
  assert.equal(Number(p.circle().style.opacity), 0, "faded after 2.6 s");
  assert.equal(p.frames.size, 0, "and no frame keeps running");
  p.move(140, 120, { over: p.pill });
  p.flush(4000);
  assert.ok(Number(p.circle().style.opacity) > .85, "the ring around a control stays");
  assert.equal(p.frames.size, 0);
  p.cleanup();
});

test("touch and pen never draw the ring", () => {
  const coarse = page({ fine: false });
  coarse.move(50, 60);
  assert.equal(coarse.ring(), null, "no ring where touch is the primary pointer");
  assert.equal(coarse.card.hidden, true, "and no switch for it in the console");
  coarse.cleanup();
  const hybrid = page();
  hybrid.move(50, 60, { pointerType: "touch" });
  hybrid.move(50, 60, { pointerType: "pen" });
  assert.equal(hybrid.ring(), null, "touch or pen input on a mouse device draws nothing");
  hybrid.cleanup();
});

test("reduced motion keeps the ring off and says why; the visitor's choice stays as it was", () => {
  const p = page({ reduced: true });
  p.move(50, 60);
  assert.equal(p.ring(), null);
  assert.equal(p.toggle.getAttribute("aria-checked"), "true");
  assert.equal(p.status.hidden, false);
  assert.equal(p.status.textContent, "Reduced");
  p.queries.reduced.matches = false;
  p.html.dataset.motionPaused = "false";
  p.queries.reduced.dispatchEvent(new Event("change"));
  assert.equal(p.status.hidden, true);
  p.move(50, 60);
  assert.ok(p.ring(), "the ring returns once the system no longer asks for reduced motion");
  p.cleanup();
});

test("pausing motion removes the ring until motion resumes", () => {
  const p = page();
  p.move(50, 60);
  assert.ok(p.ring());
  p.setMotion(true);
  assert.equal(p.ring(), null, "the header's pause button takes the ring away at once");
  assert.equal(p.status.textContent, "Paused");
  p.move(70, 80);
  assert.equal(p.ring(), null);
  p.setMotion(false);
  assert.equal(p.status.hidden, true);
  p.move(70, 80);
  assert.ok(p.ring());
  p.cleanup();
});

test("the switch turns the ring off and the choice is remembered", () => {
  const store = new Map();
  const p = page({ store });
  p.move(50, 60);
  p.toggle.dispatchEvent(new Event("click"));
  assert.equal(p.toggle.getAttribute("aria-checked"), "false");
  assert.equal(p.stateLabel.textContent, "Off");
  assert.equal(store.get(RING_STORAGE_KEY), "off");
  assert.equal(p.ring(), null, "switching off removes the ring at once");
  p.move(60, 70);
  assert.equal(p.ring(), null);
  p.cleanup();

  const next = page({ store });
  assert.equal(next.toggle.getAttribute("aria-checked"), "false", "the next page starts with the remembered choice");
  next.move(50, 60);
  assert.equal(next.ring(), null);
  next.toggle.dispatchEvent(new Event("click"));
  assert.equal(store.get(RING_STORAGE_KEY), "on");
  next.move(50, 60);
  assert.ok(next.ring());
  next.cleanup();
});

test("another tab's choice applies here too, and blocked storage still remembers it for the visit", () => {
  const store = new Map();
  const p = page({ store });
  store.set(RING_STORAGE_KEY, "off");
  p.win.dispatchEvent(Object.assign(new Event("storage"), { key: RING_STORAGE_KEY }));
  assert.equal(p.toggle.getAttribute("aria-checked"), "false");
  p.cleanup();

  const blocked = page({ storageBlocked: true });
  assert.equal(readRingChoice(blocked.win), true, "on by default when nothing can be stored");
  blocked.toggle.dispatchEvent(new Event("click"));
  blocked.cleanup();
  const again = page({ win: blocked.win });
  assert.equal(again.toggle.getAttribute("aria-checked"), "false", "the choice holds across page swaps in the same visit");
  again.cleanup();
});

test("pages without the switch get no ring, and cleanup removes it", () => {
  const other = page({ withToggle: false });
  other.move(50, 60);
  assert.equal(other.ring(), null, "the ring runs only where the console's switch is rendered");
  other.cleanup();

  const p = page();
  p.move(50, 60);
  assert.ok(p.ring());
  p.cleanup();
  assert.equal(p.ring(), null);
  assert.equal(p.win.__emaCursorRing, undefined);
  p.move(50, 60);
  assert.equal(p.ring(), null, "no listener survives cleanup");
});

test("in-site navigation carries the ring to the next page; leaving for another theme ends it", () => {
  const p = page();
  p.move(140, 120, { over: p.pill });
  const host = p.ring();
  p.doc.dispatchEvent(new Event("astro:before-preparation"));
  p.cleanup(); // the lifecycle unmounts the page before the swap
  assert.ok(p.win.__emaCursorRing, "the ring waits for the next page");
  // The swap: a new body arrives with its own switch and the same control under the pointer.
  const nextBody = el("body");
  p.html.append(nextBody);
  p.doc.body = nextBody;
  const again = mountEmaCursorRing(p.doc, p.win);
  assert.equal(host.parentNode, nextBody, "the same ring moves into the new page");
  reset();
  p.doc.dispatchEvent(new Event("astro:after-swap"));
  p.flush();
  assert.equal(counts.hits, 1, "and looks at what is under the pointer there");
  assert.ok(Number(host.children[0].style.opacity) > .8, "without waiting for the pointer to move");
  again();
  assert.equal(p.win.__emaCursorRing, undefined, "an unmount that is not a navigation ends it");

  const q = page();
  q.move(50, 60);
  q.doc.dispatchEvent(new Event("astro:before-preparation"));
  q.cleanup();
  q.doc.dispatchEvent(new Event("astro:after-swap")); // the next page is another theme: nothing mounted
  assert.equal(q.win.__emaCursorRing, undefined);
  assert.equal(q.ring(), null);
});

test("the ring sits in the top layer and comes back above a dialog that opens later", () => {
  const p = page({ popover: true });
  p.move(50, 60);
  const host = p.ring();
  assert.equal(host.getAttribute("popover"), "manual");
  assert.equal(host.shownTimes, 1);
  p.move(60, 70);
  assert.equal(host.shownTimes, 1, "shown once, not on every move");
  const dialog = el("dialog", { open: true });
  p.observers[0].callback([{ target: dialog }]);
  assert.deepEqual([host.hiddenTimes, host.shownTimes], [1, 2], "re-shown above the dialog");
  p.cleanup();
});

test("the console opens from the edge tab or the footer and returns focus to the opener in view", () => {
  const panel = el("section", { hidden: true });
  const closeButton = el("button");
  const tab = el("button", { hidden: true, getClientRects: () => [] });
  const dock = el("button", { hidden: true, getClientRects: () => [{}] });
  const root = el("div", { querySelector: (s) => ({ "[data-console-panel]": panel, "[data-console-close]": closeButton }[s] ?? null) });
  const doc = el("document", {
    querySelector: (s) => (s === "[data-ema-console]" ? root : null),
    querySelectorAll: (s) => (s === "[data-console-toggle]" ? [tab, dock] : []),
  });
  const win = Object.assign(new EventTarget(), { requestAnimationFrame: () => 1, cancelAnimationFrame() {}, setTimeout: () => 1, clearTimeout() {} });
  const cleanup = mountEmaConsole(doc, win);
  assert.equal(tab.hidden, false);
  assert.equal(dock.hidden, false, "both openers appear once the script runs; the layout shows one of them");
  dock.dispatchEvent(new Event("click"));
  assert.equal(panel.hidden, false);
  assert.deepEqual([tab.getAttribute("aria-expanded"), dock.getAttribute("aria-expanded")], ["true", "true"]);
  doc.dispatchEvent(Object.assign(new Event("keydown"), { key: "Escape" }));
  assert.equal(panel.hidden, true);
  assert.equal(focused.current, dock, "Escape returns focus to the footer opener that was used");
  tab.dispatchEvent(new Event("click"));
  closeButton.dispatchEvent(new Event("click"));
  assert.equal(focused.current, dock, "an opener that is not shown in this layout never takes focus");
  cleanup();
});

test("every Sakura Archive page renders the ring's switch", () => {
  const layout = readFileSync(new URL("../src/themes/ema/layouts/EmaLayout.astro", import.meta.url), "utf8");
  assert.match(layout, /data-ring-toggle/);
  assert.doesNotMatch(layout, /cursorRing/, "no page-by-page opt-in remains");
  for (const name of ["HomePage", "CollectionPage"]) {
    assert.doesNotMatch(readFileSync(new URL(`../src/themes/ema/pages/${name}.astro`, import.meta.url), "utf8"), /cursorRing/);
  }
});

test("manual play restores the ring and clears the reduced-motion notice", () => {
  const p = page({ reduced: true });
  p.html.dataset.motionPaused = "false";
  p.doc.dispatchEvent(new Event("site:motion-change"));
  p.move(50, 60);
  assert.ok(p.ring());
  assert.equal(p.status.hidden, true);
  assert.equal(p.status.textContent, "");
  p.cleanup();
});
