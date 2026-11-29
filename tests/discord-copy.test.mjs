import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { messages } from "../src/core/i18n/messages.ts";
import { socialLinks } from "../src/core/data/social.ts";
import { mountHandle, tipShift, nextMessage, HANDLE_FEEDBACK_MS } from "../src/core/features/handle.mjs";

// The Discord button (2026-11-29, the owner's request): Discord friend links expire after seven days, so the contact
// lists offer the username instead. Pointing at the button or reaching it with the keyboard shows the name above it; one
// click or tap copies it. Each theme draws the tip and its motion its own way.
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const locales = ["zh-CN", "zh-TW", "ja", "en"];

test("Discord is a contact with a username to copy, not a link", () => {
  const discord = socialLinks.find((link) => link.key === "discord");
  assert.ok(discord, "the Discord entry exists");
  assert.equal(discord.copy, "jiuzhea");
  assert.equal(discord.icon, "tabler:brand-discord");
  assert.ok(!("href" in discord), "no friend link: those expire after seven days");
  // Ema's falling tags keep the platforms that are links, so the homepage rain does not change.
  assert.match(read("src/themes/ema/pages/HomePage.astro"), /socialLinks\.filter\(\(link\) => "href" in link && link\.key !== "email"\)/);
});

test("the button's name, hint and feedback exist in all four languages", () => {
  for (const locale of locales) {
    const m = messages[locale];
    assert.ok(m["social.discord"].startsWith("Discord"), `${locale}: the name starts with the word the footer button shows`);
    assert.ok(m["social.discord"].includes("{id}"), `${locale}: the name carries the username`);
    for (const key of ["social.copyHint", "social.copied", "social.copyFailed"]) assert.ok(m[key]?.trim(), `${locale} ${key}`);
  }
  // Taiwanese wording, not converted Simplified Chinese.
  assert.equal(messages["zh-TW"]["social.discord"], "Discord：複製使用者名稱 {id}");
});

test("SocialLinks renders the copy entry as a button with a tip and a live region", () => {
  const source = read("src/core/components/SocialLinks.astro");
  assert.ok(source.includes('if ("copy" in link) {'), "entries with copy take the button branch");
  assert.ok(source.includes('<button\n            type="button"'), "a real button");
  assert.ok(source.includes("data-site-handle-text={link.copy}"));
  assert.ok(source.includes('<span class="site-handle-value" aria-hidden="true" data-site-handle-value>{link.copy}</span>'), "the tip's name is not read twice");
  assert.ok(source.includes('role="status" data-site-handle-status'), "the status line is the live region");
  // The class names must not meet the code-block and friend-card copy buttons (.site-copy-*), which every theme styles.
  assert.doesNotMatch(source, /class="site-copy|"site-copy/);
  assert.match(read("src/core/features/runtime.mjs"), /querySelectorAll\("\[data-site-handle\]"\)\]\.map\(\(root\) => mountHandle\(root, win\)\)/);
});

test("the tip moves sideways only as far as it must to stay in the window", () => {
  assert.equal(tipShift(100, 120, 390), 0);
  assert.equal(tipShift(-30, 120, 390), 38, "left edge: moved right to 8px");
  assert.equal(tipShift(300, 120, 390), -38, "right edge: moved left to end 8px in");
  assert.equal(tipShift(40, 400, 390), -32, "wider than the window: starts at 8px");
});

test("a repeated message differs, so VoiceOver reads it again", () => {
  const first = nextMessage("已复制");
  const second = nextMessage("已复制");
  assert.notEqual(first, second);
  assert.equal(second.trim(), "已复制");
  assert.equal(nextMessage("复制失败"), "复制失败");
});

function fakes({ clipboard = "ok" } = {}) {
  const attrs = (target) => Object.assign(target, {
    attributes: {}, dataset: {},
    setAttribute(k, v) { this.attributes[k] = String(v); },
    removeAttribute(k) { delete this.attributes[k]; if (k.startsWith("data-")) delete this.dataset[k.slice(5).replace(/-(\w)/g, (_, c) => c.toUpperCase())]; },
    hasAttribute(k) { return k in this.attributes; },
    toggleAttribute(k, force) { if (force) this.attributes[k] = ""; else delete this.attributes[k]; return Boolean(force); },
    getAttribute(k) { return this.attributes[k] ?? null; },
  });
  const timers = [];
  const written = [];
  const win = Object.assign(new EventTarget(), {
    innerWidth: 390,
    CustomEvent: globalThis.CustomEvent,
    navigator: { clipboard: { writeText: async (text) => { if (clipboard !== "ok") throw new Error("denied"); written.push(text); } } },
    setTimeout: (fn, ms) => timers.push({ fn, ms }),
    clearTimeout: () => {},
    requestAnimationFrame: (fn) => fn(),
    getComputedStyle: () => ({ getPropertyValue: () => "" }),
    getSelection: () => ({ selectAllChildren(node) { win.selected = node; } }),
  });
  const doc = Object.assign(new EventTarget(), {
    documentElement: { clientWidth: 390 },
    activeElement: null,
    body: { append() {} },
    createElement: () => ({ setAttribute() {}, select() {}, remove() {}, style: {} }),
    execCommand: () => false,
  });
  const button = attrs(Object.assign(new EventTarget(), { matches: () => true }));
  button.attributes["data-site-handle-text"] = "jiuzhea";
  const tip = Object.assign(new EventTarget(), { offsetWidth: 120, offsetHeight: 60 });
  const status = { dataset: { copied: "已复制", failed: "没能复制" }, textContent: "" };
  const value = { textContent: "jiuzhea" };
  const style = {};
  const root = attrs(Object.assign(new EventTarget(), {
    ownerDocument: doc,
    offsetWidth: 44,
    style: { setProperty: (k, v) => { style[k] = v; }, removeProperty: (k) => { delete style[k]; } },
    getBoundingClientRect: () => ({ left: 340, top: 500, width: 44, height: 44 }),
    querySelector: (sel) => ({ "[data-site-handle-text]": button, "[data-site-handle-tip]": tip, "[data-site-handle-status]": status, "[data-site-handle-value]": value })[sel],
  }));
  return { win, doc, root, button, status, style, timers, written };
}

test("hover opens the tip inside the window; a click copies, says so, and the tip closes again", async () => {
  const { win, doc, root, button, status, style, timers, written } = fakes();
  const events = [];
  root.addEventListener("site:handle", (event) => events.push(event.detail.type));
  const cleanup = mountHandle(root, win);
  assert.equal(root.dataset.ready, "", "the hint may promise a copy once the script runs");
  root.dispatchEvent(Object.assign(new Event("pointerenter"), { pointerType: "mouse" }));
  assert.ok(root.hasAttribute("data-open"));
  assert.equal(style["--site-handle-shift"], "-40px", "a 120px tip centred on a button at 340px is moved back inside 390px");
  button.dispatchEvent(new Event("click"));
  await new Promise((r) => setTimeout(r, 0));
  assert.deepEqual(written, ["jiuzhea"]);
  assert.equal(root.dataset.state, "copied");
  assert.equal(status.textContent.trim(), "已复制");
  root.dispatchEvent(Object.assign(new Event("pointerleave"), { pointerType: "mouse" }));
  assert.ok(root.hasAttribute("data-open"), "the feedback keeps the tip open after the pointer leaves");
  const reset = timers.at(-1);
  assert.equal(reset.ms, HANDLE_FEEDBACK_MS);
  reset.fn();
  assert.equal(root.dataset.state, undefined);
  assert.equal(status.textContent, "", "no stale message left for browse mode");
  assert.ok(!root.hasAttribute("data-open"));
  assert.deepEqual(events, ["open", "copied", "close"]);
  cleanup();
  assert.equal(root.dataset.ready, undefined);
  doc.dispatchEvent(new Event("keydown"));
});

test("a touch tap copies without a hover; Escape closes the tip; a refusal selects the name", async () => {
  const { win, doc, root, button, status } = fakes({ clipboard: "denied" });
  mountHandle(root, win);
  root.dispatchEvent(Object.assign(new Event("pointerenter"), { pointerType: "touch" }));
  assert.ok(!root.hasAttribute("data-open"), "a touch does not count as hovering");
  button.dispatchEvent(new Event("click"));
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(root.dataset.state, "failed");
  assert.equal(status.textContent, "没能复制");
  assert.equal(win.selected?.textContent, "jiuzhea", "the name is selected so it can be copied by hand");
  assert.ok(root.hasAttribute("data-open"));
  doc.dispatchEvent(Object.assign(new Event("keydown"), { key: "Escape" }));
  assert.ok(!root.hasAttribute("data-open"), "Escape dismisses it without moving focus or the pointer");
});

test("each theme draws the tip in its own way and keeps it still when motion is off", () => {
  const blank = read("src/themes/blank/styles/journal.css");
  const ema = read("src/themes/ema/styles/theme.css");
  const endfield = read("src/themes/endfield/styles/theme.css");
  const arknights = read("src/themes/arknights/styles/theme.css");
  // Scoped to the theme: every layout's CSS reaches every page.
  for (const [name, css] of [["blank", blank], ["ema", ema], ["endfield", endfield], ["arknights", arknights]]) {
    assert.ok(css.includes(`html[data-theme="${name}"] .site-handle-tip {`), `${name}: its own tip`);
  }
  assert.ok(blank.includes('html[data-theme="blank"][data-motion-paused="true"] .site-handle-tip { transform: none;'));
  assert.ok(ema.includes("@keyframes ema-handle-blossom"), "Ema: blossoms float up on a copy");
  assert.ok(ema.includes('html:not([data-motion-paused="true"])[data-theme="ema"] .site-handle[data-state="copied"] .site-handle-burst i { animation:'));
  assert.ok(endfield.includes("@keyframes ef-handle-in { from { clip-path:inset(0 100% 0 0); } to { clip-path:inset(0); } }"), "Endfield: the plate wipes in");
  assert.ok(endfield.includes('html[data-theme="endfield"] .site-handle[data-state="copied"] .site-handle-tip { background-size:100% 100%,auto;'), "Endfield: yellow pours across on a copy");
  assert.ok(arknights.includes("@keyframes ak-handle-in { from { clip-path:inset(0 0 100% 0); } to { clip-path:inset(0); } }"), "Arknights: the panel prints top-down");
  for (const css of [ema, endfield, arknights]) assert.match(css, /@media ?\(prefers-reduced-motion: ?no-preference\) \{\n  html:not\(\[data-motion-paused="true"\]\)/);
  // The footer buttons move like the links beside them, without the arrow that launches.
  assert.ok(endfield.includes("html .ef-footer .ef-footer-links .site-handle-button.blank-text-link:is(:hover,:focus-visible) svg { animation:none; }"));
  assert.ok(arknights.includes("html .ak-footer .ak-footer-links .site-handle-button.blank-text-link:is(:hover,:focus-visible) svg { animation:none; }"));
  const runtime = read("src/themes/arknights/lib/runtime.mjs");
  assert.ok(runtime.includes('doc.querySelectorAll(".ak-footer-links :is(a, .site-handle-button)")'), "Arknights: the footer button's label decodes too");
  assert.ok(runtime.includes('on(doc, "site:handle", (event) => {'), "Arknights: the name decodes as the panel opens");
});
