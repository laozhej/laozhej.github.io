import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// Sakura Archive's independent Journal and Article pages, plus Friends header unification and English
// proportional serif quotes (2026-11-29). Keeps all shared data-site-* hooks, preserves PagePlate and
// ArticleArt, stays within the sakura palette, and never leaks CSS or copy to other themes.
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("Ema Journal, Article and Friends pages use Ema's own layouts and ArchiveHeading; Credits and 404 stay shared", () => {
  const blog = read("src/themes/ema/pages/BlogIndexPage.astro");
  const article = read("src/themes/ema/pages/ArticlePage.astro");
  const friends = read("src/themes/ema/pages/FriendsPage.astro");

  assert.doesNotMatch(blog, /@\/themes\/blank\/pages\/BlogIndexPage/);
  assert.doesNotMatch(article, /@\/themes\/blank\/pages\/ArticlePage/);
  assert.doesNotMatch(friends, /@\/themes\/blank\/components\/PageHead/);

  assert.match(blog, /import ArchiveHeading from "\.\.\/components\/ArchiveHeading\.astro";/);
  assert.match(blog, /<PagePlate slot="art" motif="notebook" \/>/);
  assert.match(article, /import PageLayout from "\.\.\/layouts\/EmaLayout\.astro";/);
  assert.match(article, /<ArticleArt part="header" \/>/);
  assert.match(article, /<ArticleArt part="end" \/>/);
  assert.match(friends, /import ArchiveHeading from "\.\.\/components\/ArchiveHeading\.astro";/);
  assert.match(friends, /<ArchiveHeading title="Friends"/);

  assert.match(read("src/themes/ema/pages/CreditsPage.astro"), /@\/themes\/blank\/pages\/CreditsPage/);
  assert.match(read("src/themes/ema/pages/NotFoundPage.astro"), /@\/themes\/blank\/pages\/NotFoundPage/);
});

test("Ema Journal and Article pages keep every shared search, filter, sort, RSS and reading hook", () => {
  const blog = read("src/themes/ema/pages/BlogIndexPage.astro");
  for (const hook of [
    "data-site-collection",
    "data-site-filter-form",
    "data-site-query",
    "data-site-clear",
    "data-site-sort",
    'data-site-category="all"',
    "data-site-entries",
    "data-site-entry",
    "data-site-count",
    "data-site-empty",
    "data-site-reset",
    'id="blank-search"',
    'id="blank-sort"',
  ]) {
    assert.ok(blog.includes(hook), `Ema Journal missing ${hook}`);
  }
  assert.match(blog, /<search class="ema-journal-tools" data-site-filter-form hidden>/);
  assert.doesNotMatch(blog, /role="search"/);
  assert.match(blog, /getPublishedPosts\(locale\)/);
  assert.match(blog, /localizePath\("\/rss\.xml", locale\)/);

  const article = read("src/themes/ema/pages/ArticlePage.astro");
  for (const hook of [
    "isArticlePage",
    "data-site-prose",
    "data-site-toc",
    "data-site-reading-pct",
    "data-copy-code",
    "data-copy-code-lang",
    "data-copied",
    "data-copy-failed",
    "data-copy-heading",
    "data-lightbox-open",
    "data-lightbox-label",
    "data-lightbox-close",
    "data-code-expand",
    "data-code-collapse",
    "<ProjectJournalLinks />",
    "site-colophon",
    "frontmatter.locale !== locale",
  ]) {
    assert.ok(article.includes(hook), `Ema Article missing ${hook}`);
  }
});

test("Ema Journal and Article stylesheets stay scoped, prevent filter CLS, keep sakura tones and respect reduced motion", () => {
  const scopePrefix = /^(\.ema-(journal|article|content:has\(> \.ema-article\))|html\[data-|html:not\(|@|\}|to |from )/;
  for (const file of ["src/themes/ema/styles/journal.css", "src/themes/ema/styles/article-page.css"]) {
    const css = read(file).replace(/\/\*[\s\S]*?\*\//g, "");
    const lines = css.split("\n").map((l) => l.trim()).filter((l) => l && /\{/.test(l));
    assert.ok(lines.length >= 20, `${file} has expected rules`);
    for (const line of lines) assert.match(line, scopePrefix, `${file}: unscoped rule ${line.slice(0, 80)}`);
    assert.match(css, /html\[data-motion-paused="true"\]/, `${file}: paused motion rule`);
    assert.match(css, /@media \(prefers-reduced-motion: reduce\)/, `${file}: reduced motion rule`);
    assert.doesNotMatch(css, /\.tone-(blue|green|yellow|lavender)/, `${file}: stays within sakura tones`);
  }

  const journalCss = read("src/themes/ema/styles/journal.css");
  assert.match(journalCss, /html\[data-site-js="true"\] \.ema-journal \[data-site-filter-form\]\[hidden\] \{ display: block; \}/);

  const articleCss = read("src/themes/ema/styles/article-page.css");
  assert.match(articleCss, /\.ema-content:has\(> \.ema-article\) \{[^}]*padding-top:/);
  assert.match(articleCss, /anchor-name:\s*--site-toc-active/);
  assert.match(articleCss, /@supports not \(position-anchor:\s*--site-toc-active\)/);
  assert.match(articleCss, /\.ema-article \.ema-prose :where\(img, video, iframe, canvas\) \{ filter: none; \}/);

  // Loading journal.css and article-page.css in EmaLayout after works.css preserves the CSS chunk order
  // so shared Blank base styles always precede Ema overrides on every untouched Ema page.
  const layout = read("src/themes/ema/layouts/EmaLayout.astro");
  assert.match(
    layout,
    /import "@\/themes\/blank\/styles\/theme\.css";[\s\S]*?import "\.\.\/styles\/theme\.css";\nimport "\.\.\/styles\/plate\.css";\nimport "\.\.\/styles\/article\.css";\nimport "\.\.\/styles\/works\.css";\nimport "\.\.\/styles\/journal\.css";\nimport "\.\.\/styles\/article-page\.css";/
  );
});

test("Ema Journal and Article pages hardcode no Chinese or Japanese copy", () => {
  for (const file of ["src/themes/ema/pages/BlogIndexPage.astro", "src/themes/ema/pages/ArticlePage.astro"]) {
    const body = read(file).split("\n").filter((line) => !line.trim().startsWith("//")).join("\n");
    assert.doesNotMatch(body, /[\u4e00-\u9fff\u3040-\u30ff]/, `${file}: no hardcoded CJK text`);
  }
});
