import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { comments, commentsEnabled, commentTerm, discussionsUrl } from "../src/core/data/comments.ts";
import { messages } from "../src/core/i18n/messages.ts";
import { giscusThemeCss, giscusThemeNames, giscusThemeVersion } from "../src/core/content/giscus-themes.mjs";
import { GISCUS_SESSION_KEY, SLOW_AFTER_MS, discussionPage, hasComments, mountComments, takeSession, widgetUrl } from "../src/core/features/comments.mjs";

// Article comments (owner's choice 2026-11-29: Giscus). One discussion per article shared by every theme and
// language, giscus's frame built only when the reader nears the end, its theme following each site theme and the
// colour mode, and a plain link to GitHub when giscus is slow or fails.
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const locales = ["zh-CN", "zh-TW", "ja", "en"];
const themes = ["blank", "ema", "endfield", "arknights", "plain"];

test("comments point at this site's repository and never at a sample", () => {
  assert.equal(comments.repo, "laozhej/laozhej.github.io");
  // The ids giscus reports for this repository and its Announcements category (owner's GitHub setup, 2026-11-29).
  assert.equal(comments.repoId, "R_kgDOVX2xbw");
  assert.equal(comments.category, "Announcements");
  assert.equal(comments.categoryId, "DIC_kwDOVX2xb84DMPn8");
  assert.equal(commentsEnabled(), true, "article pages show the comments");
  assert.equal(comments.origin, "https://giscus.app");
  const config = JSON.parse(read("giscus.json"));
  assert.ok(config.origins.includes("https://neroarataki.com"), "giscus.json lets the site load the discussions");
});

test("every translation of an article shares one discussion", () => {
  assert.equal(commentTerm("dev-log-01"), "blog/dev-log-01");
  assert.equal(discussionsUrl("dev-log-01"), "https://github.com/laozhej/laozhej.github.io/discussions?discussions_q=%22blog%2Fdev-log-01%22");
  const component = read("src/core/components/ArticleComments.astro");
  assert.match(component, /data-term=\{commentTerm\(slug\)\}/, "the term comes from the article key, not the theme or language route");
  assert.match(component, /\{enabled && \(/, "nothing renders before the owner's GitHub setup");
});

test("each theme's article page closes with the comments", () => {
  for (const theme of themes) {
    const page = read(`src/themes/${theme}/pages/ArticlePage.astro`);
    assert.match(page, /import ArticleComments from "@\/core\/components\/ArticleComments\.astro";/, theme);
    // The plain theme offers the next posts first; its comments are the last thing on the page.
    if (theme === "plain") assert.match(page, /<\/section>\s*\)\}\s*<ArticleComments class="[\w -]+" \/>\s*<\/PlainLayout>/, theme);
    else assert.match(page, /<\/footer>\s*<ArticleComments class="[\w-]+" \/>\s*<\/article>/, `${theme}: after the article's closing lines`);
  }
  assert.match(read("src/core/features/runtime.mjs"), /mountComments\(doc, win\)/);
});

test("the comment wording exists in all four languages", () => {
  const keys = Object.keys(messages["zh-CN"]).filter((key) => key.startsWith("comments."));
  assert.ok(keys.length >= 9);
  for (const locale of locales) {
    for (const key of keys) assert.ok(String(messages[locale][key] ?? "").trim(), `${locale} ${key}`);
  }
  assert.match(messages["zh-TW"]["comments.heading"], /留言/, "Taiwanese sites say 留言");
  for (const locale of locales) assert.match(messages[locale]["comments.note"], /GitHub/, `${locale}: readers learn they need a GitHub sign-in`);
});

test("the giscus address carries the shared term, the page language and the theme", () => {
  const data = { origin: "https://giscus.app", lang: "ja", repo: "laozhej/laozhej.github.io", repoId: "R_1", category: "Announcements", categoryId: "DIC_1", term: "blog/dev-log-01", reactions: "1", inputPosition: "top" };
  const src = new URL(widgetUrl(data, { location: "https://neroarataki.com/ja/themes/ema/blog/dev-log-01/?giscus=old#top", session: "", theme: "https://neroarataki.com/giscus/ema-dark.css?v=1", description: "D" }));
  assert.equal(src.origin + src.pathname, "https://giscus.app/ja/widget");
  const params = Object.fromEntries(src.searchParams);
  assert.equal(params.term, "blog/dev-log-01");
  assert.equal(params.strict, "1");
  assert.equal(params.origin, "https://neroarataki.com/ja/themes/ema/blog/dev-log-01/#site-comments", "sign-in returns to the comments, without the old session");
  assert.equal(params.backLink, "https://neroarataki.com/ja/themes/ema/blog/dev-log-01/");
  assert.equal(params.theme, "https://neroarataki.com/giscus/ema-dark.css?v=1");
  assert.equal(params.inputPosition, "top");
  assert.equal(params.emitMetadata, "1", "giscus reports the discussion's address for the edit/delete line");
  assert.ok(!("session" in params), "no empty session");
  const signed = new URL(widgetUrl(data, { location: "https://neroarataki.com/blog/x/", session: "abc", theme: "t" }));
  assert.equal(signed.searchParams.get("session"), "abc");
});

function fakeStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return { getItem: (key) => (map.has(key) ? map.get(key) : null), setItem: (key, value) => map.set(key, String(value)), removeItem: (key) => map.delete(key), map };
}

test("the session GitHub's sign-in returns with is kept and taken out of the address", () => {
  const localStorage = fakeStorage();
  const calls = [];
  const win = { location: { href: "https://neroarataki.com/blog/x/?giscus=s3cr3t#site-comments" }, localStorage, history: { state: { index: 4 }, replaceState: (...args) => calls.push(args) } };
  assert.deepEqual(takeSession(win), { session: "s3cr3t", returned: true });
  assert.equal(localStorage.map.get(GISCUS_SESSION_KEY), JSON.stringify("s3cr3t"));
  assert.deepEqual(calls, [[{ index: 4 }, "", "https://neroarataki.com/blog/x/#site-comments"]], "the router's history state is kept");
  const later = { location: { href: "https://neroarataki.com/blog/x/" }, localStorage, history: { replaceState: () => assert.fail("no change") } };
  assert.deepEqual(takeSession(later), { session: "s3cr3t", returned: false });
  const broken = fakeStorage({ [GISCUS_SESSION_KEY]: "{not json" });
  assert.deepEqual(takeSession({ location: { href: "https://neroarataki.com/" }, localStorage: broken, history: {} }), { session: "", returned: false });
  assert.equal(broken.map.has(GISCUS_SESSION_KEY), false);
});

function fakePage({ hash = "", colorMode = "light", io = true } = {}) {
  const frames = [];
  const listeners = new Map();
  const status = { textContent: "正在载入评论…", hidden: true };
  const fallback = { hidden: true };
  const manageLink = { href: "https://github.com/laozhej/laozhej.github.io/discussions?discussions_q=x" };
  const manage = { hidden: true, querySelector: (selector) => (selector === "a" ? manageLink : null) };
  const box = { append: (node) => frames.push(node) };
  const root = {
    dataset: { repo: "laozhej/laozhej.github.io", repoId: "R_1", category: "Announcements", categoryId: "DIC_1", term: "blog/a", lang: "zh-CN", reactions: "1", inputPosition: "top", themeLight: "L.css", themeDark: "D.css", origin: "https://giscus.app", frameTitle: "评论区", slow: "SLOW", failed: "FAILED" },
    querySelector: (selector) => ({ "[data-site-comments-frame]": box, "[data-site-comments-status]": status, "[data-site-comments-fallback]": fallback, "[data-site-comments-manage]": manage })[selector] ?? null,
  };
  const html = { dataset: { colorMode } };
  const doc = {
    documentElement: html,
    querySelector: (selector) => (selector === "[data-site-comments]" ? root : null),
    createElement: () => {
      const posted = [];
      const frame = { attrs: {}, style: {}, setAttribute(name, value) { this.attrs[name] = value; }, contentWindow: { postMessage: (message, origin) => posted.push([message, origin]) }, posted };
      return frame;
    },
  };
  const observers = { io: [], mo: [] };
  const timers = [];
  const win = {
    location: { href: `https://neroarataki.com/blog/a/${hash}`, hash },
    localStorage: fakeStorage(),
    history: { state: null, replaceState() {} },
    addEventListener: (type, fn) => listeners.set(type, fn),
    removeEventListener: (type, fn) => { if (listeners.get(type) === fn) listeners.delete(type); },
    setTimeout: (fn, ms) => { timers.push({ fn, ms }); return timers.length; },
    clearTimeout: (id) => { if (timers[id - 1]) timers[id - 1].cleared = true; },
    IntersectionObserver: io ? class { constructor(fn, options) { this.fn = fn; this.options = options; observers.io.push(this); } observe(el) { this.el = el; } disconnect() { this.off = true; } } : undefined,
    MutationObserver: class { constructor(fn) { this.fn = fn; observers.mo.push(this); } observe(el, options) { this.el = el; this.options = options; } disconnect() { this.off = true; } },
  };
  return { doc, win, root, status, fallback, manage, manageLink, frames, listeners, observers, timers, html };
}

test("giscus loads only when the reader nears the comments", () => {
  const page = fakePage();
  const cleanup = mountComments(page.doc, page.win);
  assert.equal(page.frames.length, 0, "nothing is fetched on arrival");
  const [io] = page.observers.io;
  assert.equal(io.el, page.root);
  assert.match(io.options.rootMargin, /900px/);
  io.fn([{ isIntersecting: true }]);
  assert.equal(page.frames.length, 1);
  assert.ok(io.off, "the observer stops after loading");
  const [frame] = page.frames;
  assert.match(frame.src, /^https:\/\/giscus\.app\/zh-CN\/widget\?/);
  assert.equal(new URL(frame.src).searchParams.get("theme"), "L.css");
  assert.equal(frame.title, "评论区");
  assert.equal(frame.style.colorScheme, "light");
  assert.equal(page.status.hidden, false, "a loading line shows until giscus has drawn");
  assert.equal(page.timers.length, 0, "the slow clock waits until the reader can see the section");
  const seen = page.observers.io[1];
  assert.equal(seen.el, page.root);
  seen.fn([{ isIntersecting: false }]);
  assert.equal(page.timers.length, 0);
  seen.fn([{ isIntersecting: true }]);
  assert.equal(page.timers[0].ms, SLOW_AFTER_MS);
  io.fn([{ isIntersecting: true }]);
  assert.equal(page.frames.length, 1, "never two frames");
  cleanup();
  assert.equal(page.listeners.has("message"), false);
});

test("a link to the comments or a return from sign-in loads them at once", () => {
  const linked = fakePage({ hash: "#site-comments" });
  mountComments(linked.doc, linked.win);
  assert.equal(linked.frames.length, 1);
  const old = fakePage({ io: false });
  mountComments(old.doc, old.win);
  assert.equal(old.frames.length, 1, "browsers without IntersectionObserver load right away");
});

test("giscus's messages size the frame; other windows are ignored", () => {
  const page = fakePage({ hash: "#site-comments" });
  mountComments(page.doc, page.win);
  page.observers.io.at(-1).fn([{ isIntersecting: true }]);
  const [frame] = page.frames;
  const send = (data, origin = "https://giscus.app", source = frame.contentWindow) => page.listeners.get("message")({ origin, source, data });
  send({ giscus: { resizeHeight: 300 } }, "https://evil.example");
  send({ giscus: { resizeHeight: 300 } }, "https://giscus.app", {});
  assert.equal(frame.style.height, undefined);
  send({ giscus: { resizeHeight: 412.4 } });
  assert.equal(frame.style.height, "413px");
  assert.ok("commentsReady" in page.root.dataset);
  assert.equal(page.status.hidden, true);
  assert.equal(page.fallback.hidden, true);
  assert.ok(page.timers[0].cleared, "the slow note is cancelled");
  send({ giscus: { error: "Discussion not found" } });
  assert.equal(page.fallback.hidden, true, "an article without comments yet is not an error");
  send({ giscus: { error: "Something broke" } });
  assert.equal(page.status.textContent, "FAILED");
  assert.equal(page.fallback.hidden, false, "the GitHub link appears");
  send({ giscus: { resizeHeight: 200 } });
  assert.equal(page.fallback.hidden, false, "giscus redrawing its error box keeps the note");
});

test("only GitHub pages of this repository's discussions are linked", () => {
  const repo = "laozhej/laozhej.github.io";
  assert.equal(discussionPage(repo, { url: "https://github.com/laozhej/laozhej.github.io/discussions/7" }), "https://github.com/laozhej/laozhej.github.io/discussions/7");
  for (const url of ["https://github.com/someone/else/discussions/7", "http://github.com/laozhej/laozhej.github.io/discussions/7", "https://evil.example/laozhej/laozhej.github.io/discussions/7", "https://github.com/laozhej/laozhej.github.io/issues/7", "https://github.com/laozhej/laozhej.github.io/discussions/7/x", "javascript:alert(1)", "not a url"]) {
    assert.equal(discussionPage(repo, { url }), "", url);
  }
  assert.equal(discussionPage(repo, null), "");
  assert.equal(hasComments({ totalCommentCount: 0, totalReplyCount: 0 }), false, "a discussion opened by a reaction alone");
  assert.equal(hasComments({ totalCommentCount: 1, totalReplyCount: 0 }), true);
});

test("the edit/delete line appears once the discussion has a comment", () => {
  const page = fakePage({ hash: "#site-comments" });
  mountComments(page.doc, page.win);
  const [frame] = page.frames;
  const send = (data, origin = "https://giscus.app") => page.listeners.get("message")({ origin, source: frame.contentWindow, data });
  const discussion = { id: "D_1", url: "https://github.com/laozhej/laozhej.github.io/discussions/3", totalCommentCount: 0, totalReplyCount: 0 };
  send({ giscus: { discussion: { ...discussion, totalCommentCount: 2 } } }, "https://evil.example");
  assert.equal(page.manage.hidden, true, "other windows are ignored");
  send({ giscus: { discussion, viewer: null } });
  assert.equal(page.manage.hidden, true, "reactions only: nothing to edit yet");
  send({ giscus: { discussion: { ...discussion, totalCommentCount: 1 } } });
  assert.equal(page.manage.hidden, false);
  assert.equal(page.manageLink.href, "https://github.com/laozhej/laozhej.github.io/discussions/3");
  send({ giscus: { discussion: { ...discussion, url: "https://github.com/someone/else/discussions/3", totalCommentCount: 1 } } });
  assert.equal(page.manage.hidden, true, "a foreign address is never shown");
  assert.equal(page.manageLink.href, "https://github.com/laozhej/laozhej.github.io/discussions/3");
  send({ giscus: { discussion: { ...discussion, totalCommentCount: 1 } } });
  send({ giscus: { discussion } });
  assert.equal(page.manage.hidden, true, "the last comment deleted: the line goes again");
  const component = read("src/core/components/ArticleComments.astro");
  assert.match(component, /data-site-comments-manage hidden>/, "hidden until giscus reports a comment");
  assert.match(component, /class="site-comments-note site-comments-manage"/, "styled like the note above the frame");
});

test("a failure reported before giscus's first size keeps the note", () => {
  const page = fakePage({ hash: "#site-comments" });
  mountComments(page.doc, page.win);
  const [frame] = page.frames;
  const send = (data) => page.listeners.get("message")({ origin: "https://giscus.app", source: frame.contentWindow, data });
  send({ giscus: { error: "giscus is not installed on this repository" } });
  send({ giscus: { resizeHeight: 120 } });
  assert.ok("commentsFailed" in page.root.dataset, "giscus's own error box is hidden");
  assert.equal(page.status.textContent, "FAILED");
  assert.equal(page.status.hidden, false);
  assert.equal(page.fallback.hidden, false);
});

test("a slow giscus gets a plain note and the GitHub link", () => {
  const page = fakePage({ hash: "#site-comments" });
  mountComments(page.doc, page.win);
  page.observers.io.at(-1).fn([{ isIntersecting: true }]);
  assert.equal(page.timers[0].ms, SLOW_AFTER_MS);
  page.timers[0].fn();
  assert.equal(page.status.textContent, "SLOW");
  assert.equal(page.status.hidden, false);
  assert.equal(page.fallback.hidden, false);
});

test("the frame follows the colour-mode button without reloading", () => {
  const page = fakePage({ hash: "#site-comments" });
  mountComments(page.doc, page.win);
  const [frame] = page.frames;
  const [mo] = page.observers.mo;
  assert.deepEqual(mo.options.attributeFilter, ["data-color-mode"]);
  page.html.dataset.colorMode = "dark";
  mo.fn();
  assert.equal(frame.style.colorScheme, "dark");
  assert.deepEqual(frame.posted.at(-1), [{ giscus: { setConfig: { theme: "D.css" } } }, "https://giscus.app"]);
});

test("signing out or an expired session reloads giscus without it", () => {
  const page = fakePage({ hash: "#site-comments" });
  page.win.localStorage.setItem(GISCUS_SESSION_KEY, JSON.stringify("old"));
  mountComments(page.doc, page.win);
  const [frame] = page.frames;
  assert.equal(new URL(frame.src).searchParams.get("session"), "old");
  page.listeners.get("message")({ origin: "https://giscus.app", source: frame.contentWindow, data: { giscus: { error: "Bad credentials" } } });
  assert.equal(new URL(frame.src).searchParams.get("session"), null);
  assert.equal(page.win.localStorage.getItem(GISCUS_SESSION_KEY), null);
});

// Relative luminance contrast, enough for the hex and rgb() values the themes use.
const rgb = (value) => {
  const hex = value.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (hex) {
    const digits = hex[1].length === 3 ? [...hex[1]].map((d) => d + d) : hex[1].match(/../g);
    return digits.map((d) => parseInt(d, 16));
  }
  return value.match(/\d+/g).slice(0, 3).map(Number);
};
const lum = (value) => {
  const [r, g, b] = rgb(value).map((c) => { const s = c / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
const vars = (css) => Object.fromEntries([...css.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));

test("there is a giscus theme for every site theme in both modes", () => {
  assert.deepEqual(giscusThemeNames.sort(), themes.flatMap((theme) => [`${theme}-dark`, `${theme}-light`]).sort());
  const required = ["--color-fg-default", "--color-fg-muted", "--color-canvas-default", "--color-canvas-subtle", "--color-border-default", "--color-accent-fg", "--color-accent-subtle", "--color-btn-text", "--color-btn-bg", "--color-btn-primary-text", "--color-btn-primary-bg", "--color-prettylights-syntax-keyword"];
  for (const name of giscusThemeNames) {
    const css = giscusThemeCss(name);
    const scheme = name.endsWith("dark") ? "dark" : "light";
    assert.match(css, new RegExp(`:root \\{ color-scheme: ${scheme}; \\}`), `${name}: same scheme as the frame keeps it transparent`);
    assert.match(css, /Copyright \(c\) 2018 GitHub Inc\./, "Primer's notice stays");
    const v = vars(css);
    for (const key of required) assert.ok(v[key], `${name} ${key}`);
    assert.match(giscusThemeVersion(name), /^[0-9a-z]+$/);
  }
});

test("text in the comment frame meets WCAG AA in every theme", () => {
  for (const name of giscusThemeNames) {
    const v = vars(giscusThemeCss(name));
    const pairs = [
      ["text", v["--color-fg-default"], v["--color-canvas-default"]],
      ["secondary text", v["--color-fg-muted"], v["--color-canvas-default"]],
      ["secondary text on the tab bar", v["--color-fg-muted"], v["--color-canvas-inset"]],
      ["links", v["--color-accent-fg"], v["--color-canvas-default"]],
      ["text on notices", v["--color-fg-default"], v["--color-accent-subtle"]],
      ["buttons", v["--color-btn-text"], v["--color-btn-bg"]],
      ["primary button", v["--color-btn-primary-text"], v["--color-btn-primary-bg"]],
    ];
    for (const [what, fg, bg] of pairs) assert.ok(contrast(fg, bg) >= 4.5, `${name} ${what}: ${fg} on ${bg} is ${contrast(fg, bg).toFixed(2)}`);
    const css = giscusThemeCss(name);
    const reacted = css.match(/has-reacted \{ background-color: ([^;]+); border-color: [^;]+; color: ([^;]+); \}/);
    assert.ok(reacted && contrast(reacted[2], reacted[1]) >= 4.5, `${name}: a reaction you gave`);
    const hover = css.match(/\.btn-primary:hover:enabled \{ color: ([^;]+); \}/);
    const hoverBg = v["--color-btn-primary-hover-bg"];
    assert.ok(contrast(hover ? hover[1] : v["--color-btn-primary-text"], hoverBg) >= 4.5, `${name}: primary button under the pointer`);
    const plainHover = css.match(/\.btn:not\(\.btn-primary\):hover:enabled \{ color: ([^;]+); \}/);
    assert.ok(contrast(plainHover ? plainHover[1] : v["--color-btn-text"], v["--color-btn-hover-bg"]) >= 4.5, `${name}: button under the pointer`);
  }
});

test("the themes are served from this site and change address when they change", () => {
  const route = read("src/pages/giscus/[name].css.ts");
  assert.match(route, /giscusThemeNames\.map/);
  const component = read("src/core/components/ArticleComments.astro");
  assert.match(component, /\/giscus\/\$\{name\}\.css\?v=\$\{giscusThemeVersion\(name\)\}/);
  assert.match(component, /Astro\.site/, "an absolute https address: giscus loads it from its own origin");
});
