import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { messages } from "../src/core/i18n/messages.ts";
import { mountNavDropdown, resetNavDropdownState, supportsAnchorArea, supportsNativePopover } from "../src/core/features/nav-dropdown.mjs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const locales = ["zh-CN", "zh-TW", "ja", "en"];

test("all four layouts wire the About dropdown as semantic site navigation with direct /about/ links", () => {
  const panel = read("src/core/components/AboutNavPanel.astro");
  const markup = panel.slice(panel.indexOf("---", 4));
  assert.match(markup, /popover="auto" data-site-nav-menu/);
  assert.doesNotMatch(markup, /role="menu"|role="menuitem"|aria-haspopup|<details|<summary/);
  assert.match(panel, /t\("footer\.about"\)/);
  assert.match(panel, /t\("footer\.friends"\)/);
  assert.doesNotMatch(panel, /\/credits\//, "two items only: About and Friend links");

  const layouts = [
    ["arknights", "src/themes/arknights/layouts/ArknightsLayout.astro", "ak-about-menu"],
    ["endfield", "src/themes/endfield/layouts/EndfieldLayout.astro", "ef-about-menu"],
    ["ema", "src/themes/ema/layouts/EmaLayout.astro", "ema-about-menu"],
    ["blank", "src/themes/blank/layouts/BlankLayout.astro", "blank-about-menu"],
  ];
  for (const [theme, file, menuId] of layouts) {
    const src = read(file);
    assert.ok(src.includes('import AboutNavPanel from "@/core/components/AboutNavPanel.astro";'), theme);
    assert.ok(src.includes(`popovertarget="${menuId}"`), theme);
    assert.ok(src.includes(`aria-controls="${menuId}"`), theme);
    assert.ok(src.includes(`aria-label={t("a11y.aboutMenu")}`), theme);
    assert.ok(src.includes(`<AboutNavPanel id="${menuId}"`), theme);
    assert.ok(src.indexOf(`popovertarget="${menuId}"`) < src.indexOf(`<AboutNavPanel id="${menuId}"`), `${theme}: panel immediately follows toggle`);
  }

  for (const locale of locales) {
    assert.ok(messages[locale]["a11y.aboutMenu"], `${locale} missing a11y.aboutMenu`);
  }
  assert.match(messages["zh-TW"]["a11y.aboutMenu"], /友站連結/);
});

test("shared base styles hide toggles on touch and gate anchor positioning behind @supports", () => {
  const base = read("src/core/styles/base.css");
  assert.match(base, /@media \(hover: none\) \{ \.site-nav-toggle \{ display: none; \} \}/);
  assert.match(base, /@supports \(position-area: block-end\) \{[\s\S]*position-anchor: --site-nav-about;[\s\S]*position-area: block-end span-inline-end;[\s\S]*position-try-fallbacks: flip-block, flip-inline, flip-block flip-inline;/);
  assert.match(base, /transition-behavior: allow-discrete;/);
  assert.doesNotMatch(base, /transition:[^;]*allow-discrete/, "transition-behavior stays separate from the transition shorthand");
});

function createFakeDropdown({ native = true, fine = true, visible = true, anchorSupport = true } = {}) {
  const listeners = new Map();
  const add = (el, type, fn) => {
    const map = listeners.get(el) ?? new Map();
    const list = map.get(type) ?? [];
    list.push(fn);
    map.set(type, list);
    listeners.set(el, map);
  };
  const remove = (el, type, fn) => {
    const map = listeners.get(el);
    if (!map) return;
    map.set(type, (map.get(type) ?? []).filter((item) => item !== fn));
  };
  const fire = (el, type, event = {}) => {
    for (const fn of [...(listeners.get(el)?.get(type) ?? [])]) fn(event);
  };

  let open = false;
  let lastShowSource = null;
  const attrs = new Map([["aria-expanded", "false"]]);
  const classes = new Set();
  const style = {};

  const doc = {
    addEventListener: (t, fn) => add(doc, t, fn),
    removeEventListener: (t, fn) => remove(doc, t, fn),
  };
  const link = { closest: (sel) => (sel === "a[href]" ? link : null) };
  const toggle = {
    focused: false,
    focus() { this.focused = true; },
    setAttribute: (k, v) => attrs.set(k, v),
    getAttribute: (k) => attrs.get(k),
    getBoundingClientRect: () => ({ left: 820, right: 860, top: 20, bottom: 64, width: 40, height: 44 }),
    addEventListener: (t, fn) => add(toggle, t, fn),
    removeEventListener: (t, fn) => remove(toggle, t, fn),
  };
  const menu = {
    style,
    classList: { add: (c) => classes.add(c), remove: (c) => classes.delete(c), has: (c) => classes.has(c) },
    matches: (sel) => sel === ":popover-open" && open,
    getBoundingClientRect: () => ({ width: 260, height: 140 }),
    showPopover(opts) {
      open = true;
      lastShowSource = opts?.source ?? null;
      fire(menu, "toggle", { newState: "open" });
    },
    hidePopover() {
      open = false;
      fire(menu, "toggle", { newState: "closed" });
    },
    addEventListener: (t, fn) => add(menu, t, fn),
    removeEventListener: (t, fn) => remove(menu, t, fn),
  };
  const group = {
    ownerDocument: doc,
    dataset: {},
    getBoundingClientRect: () => ({ left: 760, right: 860, top: 20, bottom: 64, width: 100, height: 44 }),
    contains: (node) => node === group || node === toggle || node === menu || node === link,
    querySelector: (sel) => (sel === "[data-site-nav-toggle]" ? toggle : sel === "[data-site-nav-menu]" ? menu : null),
    addEventListener: (t, fn) => add(group, t, fn),
    removeEventListener: (t, fn) => remove(group, t, fn),
  };

  function FakeHTMLElement() {}
  if (native) Object.defineProperty(FakeHTMLElement.prototype, "popover", { value: null, configurable: true });
  const win = {
    HTMLElement: FakeHTMLElement,
    innerWidth: 1280,
    innerHeight: 800,
    CSS: { supports: (prop) => anchorSupport && prop === "position-area" },
    matchMedia: () => ({ matches: fine }),
    getComputedStyle: () => ({ display: visible ? "inline-flex" : "none" }),
  };

  const cleanup = mountNavDropdown(group, win);
  return { group, toggle, menu, doc, link, win, attrs, classes, style, fire, cleanup, isOpen: () => open, lastShowSource: () => lastShowSource };
}

test("desktop hover opens native popover with trigger source, click pins it open, and link click closes it", () => {
  const ctx = createFakeDropdown({ native: true, fine: true, visible: true });
  assert.equal(supportsNativePopover(ctx.win), true);
  assert.equal(supportsAnchorArea(ctx.win), true);

  // Touch pointers never trigger hover preview.
  ctx.fire(ctx.group, "pointerenter", { pointerType: "touch" });
  assert.equal(ctx.isOpen(), false);

  // Fine pointer hover opens and leaves closes.
  ctx.fire(ctx.group, "pointerenter", { pointerType: "mouse" });
  assert.equal(ctx.isOpen(), true);
  assert.equal(ctx.lastShowSource(), ctx.toggle);
  assert.equal(ctx.attrs.get("aria-expanded"), "true");
  assert.equal(ctx.group.dataset.navOpen, "true");

  ctx.fire(ctx.group, "pointerleave");
  assert.equal(ctx.isOpen(), false);
  assert.equal(ctx.attrs.get("aria-expanded"), "false");

  // Hover then click toggle pins open (preventing native toggle-off).
  ctx.fire(ctx.group, "pointerenter", { pointerType: "mouse" });
  let prevented = false;
  ctx.fire(ctx.toggle, "click", { preventDefault: () => { prevented = true; } });
  assert.equal(prevented, true);
  ctx.fire(ctx.group, "pointerleave");
  assert.equal(ctx.isOpen(), true, "stays open once pinned");

  // Clicking a link inside closes the popover and suppresses synthetic post-transition pointerenter
  // even after startViewTransition dispatches a synthetic pointerleave on the outgoing group.
  ctx.fire(ctx.group, "click", { target: ctx.link });
  assert.equal(ctx.isOpen(), false);
  ctx.fire(ctx.group, "pointerleave");
  ctx.cleanup();

  const next = createFakeDropdown({ native: true, fine: true, visible: true });
  next.fire(next.group, "pointerenter", { pointerType: "mouse" });
  assert.equal(next.isOpen(), false, "synthetic pointerenter on incoming page right after View Transition does not reopen");
  next.fire(next.group, "pointerleave");

  // Focus leaving the group closes an open popover.
  next.fire(next.group, "pointerenter", { pointerType: "mouse" });
  assert.equal(next.isOpen(), true, "re-entering after real pointerleave on incoming page opens immediately");
  next.fire(next.group, "focusout", { relatedTarget: {} });
  assert.equal(next.isOpen(), false);

  next.cleanup();
  resetNavDropdownState();
});

test("hidden phone toggle never hover-opens and non-native fallback supports click, Escape and positioning", () => {
  const phone = createFakeDropdown({ native: true, fine: true, visible: false });
  phone.fire(phone.group, "pointerenter", { pointerType: "mouse" });
  assert.equal(phone.isOpen(), false);
  phone.cleanup();

  const legacy = createFakeDropdown({ native: false, fine: true, visible: true, anchorSupport: false });
  assert.equal(supportsNativePopover(legacy.win), false);
  assert.equal(supportsAnchorArea(legacy.win), false);

  legacy.fire(legacy.toggle, "click", { preventDefault() {} });
  assert.equal(legacy.classes.has(":popover-open"), true);
  assert.equal(legacy.attrs.get("aria-expanded"), "true");
  assert.equal(legacy.style.top, "72px");
  assert.equal(legacy.style.left, "760px");

  legacy.fire(legacy.doc, "keydown", { key: "Escape" });
  assert.equal(legacy.classes.has(":popover-open"), false);
  assert.equal(legacy.toggle.focused, true);
  legacy.cleanup();
});
