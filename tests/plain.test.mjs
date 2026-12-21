import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { plainMessages } from "../src/core/i18n/plain-messages.ts";
import { themes, canonicalTheme, defaultTheme, isIndexedPath } from "../src/core/themes/routing.mjs";
import { escapeHtml, joinNumbers, setHeading, setHtml, setMark, setText, setTitle, splitSentence } from "../src/themes/plain/lib/type.mjs";
import { cardHtml, coverOf, dressArticle, picturesOf, relatedPosts, rowsOf, shapeOf } from "../src/themes/plain/lib/article.mjs";
import { shortDate, writtenDate } from "../src/themes/plain/lib/dates.mjs";
import { headerAway } from "../src/themes/plain/lib/header.mjs";
import { pictureAt } from "../src/themes/plain/lib/scrub.mjs";
import { leaning } from "../src/themes/plain/lib/tilt.mjs";
import { thumbTransform } from "../src/themes/plain/lib/fold.mjs";
import { fitPicture } from "../src/themes/plain/lib/zoom.mjs";
import { arrivalOf, carriedBy } from "../src/themes/plain/lib/carry.mjs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const bare = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");
const locales = ["zh-CN", "zh-TW", "ja", "en"];
const plainText = (html) => html.replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&");

test("the plain theme stands beside the others: last in the list, not the default, not indexed", () => {
  assert.equal(themes.at(-1).id, "plain");
  assert.equal(themes.at(-1).root, "/themes/plain");
  assert.notEqual(defaultTheme, "plain");
  assert.notEqual(canonicalTheme, "plain");
  assert.equal(isIndexedPath("/themes/plain/blog/"), false);
  for (const route of ["src/pages/themes/plain/[...page].astro", "src/pages/[lang]/themes/plain/[...page].astro"]) {
    assert.match(read(route), /moved: MovedPage/, route);
    assert.doesNotMatch(read(route), /themes\/blank/, route);
  }
  assert.match(read("src/themes/plain/layouts/PlainLayout.astro"), /registerThemeRuntime\("plain", mountPlain\);/);
});

test("every sentence exists in the four languages, with the same places in it", () => {
  const keys = Object.keys(plainMessages["zh-CN"]);
  const places = (text) => [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();
  for (const locale of locales) {
    assert.deepEqual(Object.keys(plainMessages[locale]), keys, locale);
    for (const key of keys) {
      assert.ok(plainMessages[locale][key].trim(), `${locale} ${key}`);
      assert.deepEqual(places(plainMessages[locale][key]), places(plainMessages["zh-CN"][key]), `${locale} ${key}`);
      if (key.endsWith(".facts")) assert.equal(plainMessages[locale][key].split("|").length, plainMessages["zh-CN"][key].split("|").length, `${locale} ${key}`);
    }
  }
});

test("titles break between words and never change what they say", () => {
  const title = "Blender 建模日志：从一家便利店开始";
  assert.equal(plainText(setTitle(title, "zh-CN")), title);
  assert.equal(plainText(setHeading(title, "zh-CN")), title);
  assert.match(setTitle("从一家便利店开始", "zh-CN"), /<wbr>/);
  assert.doesNotMatch(setTitle("《魔法使之夜》里的冬夜", "zh-CN"), /<wbr>的/, "a particle stays with the word before it");
  assert.doesNotMatch(setTitle("你好，世界。", "zh-CN"), /<wbr>(?:<span[^>]*>)?[，。]/, "no line starts with a mark");
  assert.equal(setTitle("Read <this> & that", "en"), "Read &lt;this&gt; &amp; that");
  assert.equal(setHeading("开发记录 02：从原型开始", "zh-CN").match(/pl-phrase/g).length, 2, "a long title breaks after its colon first");
});

test("marks give back their spare half where they carry one", () => {
  assert.match(setTitle("你好，我是旭。", "zh-CN"), /<span class="pl-j">，<\/span>/);
  assert.match(setTitle("你好，我是旭。", "zh-CN"), /。$/, "the mark that ends the line keeps its width");
  assert.doesNotMatch(setTitle("你好，我是旭。", "zh-TW"), /span/, "Traditional Chinese centres its marks");
  assert.equal(setMark("，", "zh-CN"), '<span class="pl-j">，</span>');
  assert.equal(setMark("，", "zh-TW"), "，");
  assert.equal(setText("他说：“好。”", "zh-CN"), '他说<span class="pl-h">：</span>“好<span class="pl-h">。</span>”');
  assert.equal(setText("“Fine.”", "en"), "“Fine.”");
  assert.equal(setHtml('<p>“好”。<code>“好”。</code></p>', "zh-CN"), '<p><span class="pl-o">“</span>好<span class="pl-h">”</span>。<code>“好”。</code></p>', "code is left as it is");
});

test("numbers stay on the line of their units in Chinese", () => {
  assert.equal(joinNumbers("12 月 13 日，3 比 1", "zh-CN"), "12\u00A0月\u00A013\u00A0日，3\u00A0比\u00A01");
  assert.equal(joinNumbers("13 比 5 拿下", "ja"), "13 比 5 拿下");
  assert.equal(escapeHtml('a "b" <c>'), "a &quot;b&quot; &lt;c&gt;");
});

test("a sentence splits at its places and the mark after a place goes with it", () => {
  assert.deepEqual(splitSentence("做了{a}，又写了{b}。"), [{ text: "做了" }, { place: "a", after: "，" }, { text: "又写了" }, { place: "b", after: "。" }]);
  assert.deepEqual(splitSentence("No places."), [{ text: "No places." }]);
});

test("dates are short beside titles, and carry the year when it is another one", () => {
  const date = new Date("2026-12-09T00:00:00Z");
  assert.equal(shortDate(date, 2026), "12.09");
  assert.equal(shortDate(date, 2027), "2026.12.09");
  assert.equal(writtenDate(date, "zh-CN"), "2026\u00A0年 12\u00A0月 9\u00A0日");
  assert.equal(writtenDate(date, "en"), "December 9, 2026");
});

const t = (key) => plainMessages["zh-CN"][key];
const sizes = { "/a.webp": [1600, 1200], "/b.webp": [900, 1200], "/c.webp": [3200, 900] };
const size = (src) => ({ width: sizes[src][0], height: sizes[src][1] });
const context = { locale: "zh-CN", t, size, post: (slug) => slug === "known" ? { href: "/blog/known/", title: "一篇", description: "说明", cover: "/a.webp" } : undefined };

test("pictures get their place before they load, and neighbours share a row", () => {
  const one = dressArticle('<p><img src="/a.webp" alt="一张图"></p>', context);
  assert.match(one, /<figure class="is-land" style="--r:1\.3333"><button class="pl-zoom" type="button" data-pl-zoom aria-label="放大图片：一张图"><img src="\/a\.webp" alt="一张图" width="1600" height="1200"/);
  const two = dressArticle('<p><img src="/a.webp" alt="1"></p>\n<p><img src="/b.webp" alt="2"></p>\n<p>字</p>', context);
  assert.equal(two.match(/class="pl-row"/g).length, 1);
  assert.match(two, /--s:2\.0833/);
  assert.match(two, /<p>字<\/p>/);
  assert.deepEqual(rowsOf([1, 2, 3, 4]).map((row) => row.length), [2, 2], "no picture is left alone");
  assert.deepEqual(rowsOf([1, 2, 3, 4, 5]).map((row) => row.length), [3, 2]);
  assert.deepEqual([4, 1.5, .7].map(shapeOf), ["pan", "land", "port"]);
});

test("cards, callouts and tables come from plain Markdown, and a wrong card name stops the build", () => {
  assert.match(dressArticle("<p>[[known]]</p>", context), /<a class="pl-card" href="\/blog\/known\/" data-pl-carry="title"><img src="\/a\.webp"/);
  assert.throws(() => dressArticle("<p>[[nobody]]</p>", context), /nobody/);
  assert.match(dressArticle("<blockquote>\n<p>[!WARNING]\n小心</p>\n</blockquote>", context), /<aside class="pl-note is-warning"><strong>注意<\/strong><p>小心/);
  assert.match(dressArticle("<blockquote>\n<p>引用</p>\n</blockquote>", context), /<blockquote>/, "an ordinary quotation stays one");
  assert.match(dressArticle("<table><tr><td>1</td></tr></table>", context), /<div class="pl-table" role="region" aria-label="表格" tabindex="0"><table>/);
  assert.doesNotMatch(cardHtml({ href: "/x/", title: "t", description: "<b>", locale: "en" }), /<b>/);
});

test("a post is represented by its own first landscape picture", () => {
  assert.deepEqual(picturesOf("![a](/b.webp)\n\n![c](/c.webp)\n![d](https://elsewhere/x.png) ![e](/a.webp)"), ["/b.webp", "/c.webp", "/a.webp"]);
  assert.equal(coverOf(["/b.webp", "/c.webp", "/a.webp"], size), "/a.webp");
  assert.equal(coverOf(["/b.webp"], size), "/b.webp");
  assert.equal(coverOf([], size), undefined);
});

test("what to read next: the same series, then shared tags, never the post itself", () => {
  const post = (slug, title, tags, category, date) => ({ slug, data: { title, tags, category, pubDate: new Date(date) } });
  const posts = [post("log-1", "开发记录 01", ["网站"], "tech", "2026-11-15"), post("log-2", "开发记录 02", ["网站"], "tech", "2026-11-28"), post("game", "单文件小游戏", ["Three.js"], "creative", "2026-11-14"), post("other-game", "另一款小游戏", ["Three.js"], "creative", "2026-01-01"), post("life", "生日", ["日常"], "life", "2026-11-29")];
  assert.equal(relatedPosts(posts[1], posts, { series: ["log-1", "log-2"] })[0].slug, "log-1");
  assert.equal(relatedPosts(posts[2], posts)[0].slug, "other-game");
  for (const one of posts) assert.ok(!relatedPosts(one, posts).includes(one), one.slug);
  assert.equal(relatedPosts(posts[0], posts, { count: 2 }).length, 2);
});

test("small decisions of the interactions", () => {
  assert.equal(headerAway(400, 403), undefined, "a tremble changes nothing");
  assert.equal(headerAway(400, 500), true);
  assert.equal(headerAway(500, 400), false);
  assert.equal(headerAway(0, 100), false, "near the top it stays");
  assert.deepEqual([0, 299, 300, 900, 2000].map((x) => pictureAt(x, 900, 3)), [0, 0, 1, 2, 2]);
  assert.deepEqual(leaning(.5, .5), { "--pl-ry": "0.00deg", "--pl-rx": "0.00deg", "--pl-gx": "50.0%", "--pl-gy": "50.0%" });
  const picture = { left: 100, top: 300, width: 600, height: 400 };
  assert.equal(thumbTransform(picture, { left: 200, top: 250, width: 60, height: 34 }, { corner: true }), "translate(100px, -50px) scale(0.1)");
  assert.deepEqual(fitPicture({ width: 1000, height: 500 }, 1440, 900), { left: 220, top: 200, width: 1000, height: 500 }, "never larger than the file");
  const phone = fitPicture({ width: 3000, height: 2000 }, 390, 844);
  assert.equal(phone.width, 366);
});

test("a link carries its title or its picture, and the next page knows where it lands", () => {
  const title = {};
  const link = { dataset: { plCarry: "title" }, querySelector: (selector) => selector === ".pl-t" ? title : null };
  assert.deepEqual(carriedBy(link), { kind: "title", element: title, work: undefined });
  assert.equal(carriedBy({ dataset: {} }), null);
  assert.equal(carriedBy(null), null);
  const heading = {};
  assert.equal(arrivalOf({ querySelector: () => heading }, { kind: "title" }), heading);
  const picture = {};
  const sections = [{ dataset: { plWork: "a" }, querySelector: () => null }, { dataset: { plWork: "b" }, querySelector: () => picture }];
  assert.equal(arrivalOf({ querySelectorAll: () => sections }, { kind: "picture", work: "b" }), picture);
});

test("the stylesheets stay inside the theme, and motion stops when asked", () => {
  for (const file of ["theme.css", "prose.css", "motion.css"]) {
    const css = bare(read(`src/themes/plain/styles/${file}`));
    let depth = 0;
    let head = "";
    for (const character of css) {
      if (character === "{") {
        if (depth === 0 && !head.trim().startsWith("@")) assert.match(head.trim(), /^html\[data-theme="plain"\]/, `${file}: ${head.trim().slice(0, 80)}`);
        if (depth === 0 && head.trim().startsWith("@keyframes")) assert.match(head.trim(), /^@keyframes pl-/, file);
        depth++; head = "";
      } else if (character === "}") { depth--; head = ""; } else if (character === ";") head = ""; else head += character;
    }
    assert.equal(depth, 0, file);
  }
  const motion = read("src/themes/plain/styles/motion.css");
  assert.match(motion, /@media \(prefers-reduced-motion: no-preference\) \{\s*&:not\(\[data-motion-paused="true"\]\)/);
  assert.doesNotMatch(bare(motion), /infinite/, "nothing loops");
  for (const file of readdirSync(new URL("../src/themes/plain/lib/", import.meta.url)).filter((name) => name.endsWith(".mjs"))) {
    const source = read(`src/themes/plain/lib/${file}`);
    if (/\.animate\(/.test(source)) assert.match(source, /still\(doc, win\)/, `${file} asks whether things may move`);
  }
  assert.match(read("src/themes/plain/styles/theme.css"), /--site-px: 1px;/, "no scaling on large screens");
});

test("the folds are links without scripts, and the pictures of the website are recorded", () => {
  const fold = read("src/themes/plain/components/Fold.astro");
  assert.match(fold, /<a class="pl-fold-word" href=\{href\} data-pl-fold-toggle/);
  assert.match(fold, /data-pl-fold-panel hidden/);
  const manifest = JSON.parse(read("public/themes/plain/ASSETS.json"));
  for (const asset of manifest.assets) assert.ok(existsSync(new URL(`../public/themes/plain/${asset.file}`, import.meta.url)), asset.file);
  const works = read("src/themes/plain/lib/works.ts");
  for (const theme of works.match(/const homes = \[([^\]]+)\]/)[1].match(/\w+/g)) assert.ok(manifest.assets.some((asset) => asset.file === `works/${theme}-home.webp`), theme);
});
