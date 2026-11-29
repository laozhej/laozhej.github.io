// The homepages' practice section lists the projects instead of the tools (2026-11-29, the owner chose item 1 of the
// proposals that answered a reader's comment). Blank, Endfield and Arknights show one entry per shared project, opening its
// entry on the Works page, with the logs and the date of the latest; Ema's homepage has no such section. The tools stay on
// the About pages, whose heading over them now reads 常用工具 (the owner's wording). The homepage section reuses the Works
// page's own label and intro.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { projectsWithLogs } from "../src/core/content/project-logs.mjs";
import { projectEntries, projectJournals } from "../src/core/data/projects.ts";
import { messages } from "../src/core/i18n/messages.ts";
import { emaMessages } from "../src/core/i18n/ema-messages.ts";

const root = fileURLToPath(new URL("../", import.meta.url));
const read = (rel) => readFileSync(join(root, rel), "utf8");
const homes = {
  blank: read("src/themes/blank/pages/HomePage.astro"),
  endfield: read("src/themes/endfield/pages/HomePage.astro"),
  arknights: read("src/themes/arknights/pages/HomePage.astro"),
};
const locales = ["zh-CN", "zh-TW", "ja", "en"];

const post = (slug, pubDate, updatedDate) => ({ slug, data: { pubDate: new Date(pubDate), ...(updatedDate ? { updatedDate: new Date(updatedDate) } : {}) } });

test("projectsWithLogs keeps the posts' order, matches each project's journal and finds the latest date", () => {
  const posts = [post("c", "2026-11-28"), post("b", "2026-11-19", "2026-11-30"), post("x", "2026-11-18"), post("a", "2026-11-14")];
  const journals = [{ projectId: "one", articles: ["a", "c"] }, { projectId: "two", articles: ["b", "missing"] }];
  const [one, two, three] = projectsWithLogs([{ id: "one" }, { id: "two" }, { id: "three" }], journals, posts);
  assert.deepEqual(one.logs.map((entry) => entry.slug), ["c", "a"]);
  assert.equal(one.last.toISOString().slice(0, 10), "2026-11-28");
  assert.deepEqual(two.logs.map((entry) => entry.slug), ["b"]);
  assert.equal(two.last.toISOString().slice(0, 10), "2026-11-30", "an update counts as the latest date");
  assert.deepEqual(three.logs, []);
  assert.equal(three.last, undefined);
});

test("every shared project has a journal and a lead capture for the homepages", () => {
  for (const project of projectEntries) {
    assert.ok(projectJournals.some((group) => group.projectId === project.id && group.articles.length > 0), project.id);
    assert.ok(project.image?.src && project.image.width && project.image.height, project.id);
  }
});

test("Blank, Endfield and Arknights homepages list the projects, not the tools", () => {
  for (const [theme, page] of Object.entries(homes)) {
    assert.ok(!page.includes("profileTech"), `${theme} home no longer lists the tools`);
    assert.match(page, /projectsWithLogs\(projectEntries, projectJournals, posts\)/, theme);
    assert.match(page, /href=\{href\(`\/projects\/#\$\{(?:project|work)\.id\}`\)\}/, `${theme} entries open their Works entry`);
    assert.ok(page.includes('t("projects.label")') && page.includes('t("projects.intro")'), `${theme} reuses the Works wording`);
    assert.match(page, /\{last && /, `${theme} shows the logs only when there are some`);
  }
  // The two themes with pictures show the dark-mode capture where a project has one; Blank stays typographic.
  for (const theme of ["endfield", "arknights"]) {
    assert.match(homes[theme], /"darkSrc" in work\.project\.image \? work\.project\.image\.darkSrc : undefined/, theme);
    assert.match(homes[theme], /<img class="is-dark" src=\{dark\} alt=""/, theme);
  }
  assert.ok(!homes.blank.includes("<img"), "Blank's practice list has no pictures");
  // Ema's homepage never had the section; its falling tags still carry the tool names.
  assert.match(read("src/themes/ema/pages/HomePage.astro"), /profileTech\.map\(\(item\) => item\.name\)/);
});

test("the dark capture is shown only in dark mode and the old tool styles are gone", () => {
  const ak = read("src/themes/arknights/styles/theme.css");
  const ef = read("src/themes/endfield/styles/theme.css");
  const bj = read("src/themes/blank/styles/journal.css");
  assert.ok(ak.includes('html[data-theme="arknights"]:not([data-color-mode="dark"]) .ak-project-shot .is-dark,html[data-theme="arknights"][data-color-mode="dark"] .ak-project-shot .is-light { display:none; }'));
  assert.ok(ef.includes('html[data-theme="endfield"]:not([data-color-mode="dark"]) .ef-project-shot .is-dark,html[data-theme="endfield"][data-color-mode="dark"] .ef-project-shot .is-light { display:none; }'));
  assert.ok(!/\.ak-terms[\s>{.:,]/.test(ak), "Arknights tool list styles removed");
  assert.ok(!/\.ef-boards?[\s>{.:,]/.test(ef), "Endfield tool board styles removed");
  assert.ok(!bj.includes("bj-tech-list"), "Blank tool list styles removed");
  // Blank's list reset (body[data-blank] :where(ul, ol)) outranks a single class, so the space above the cards needs the theme attribute.
  assert.ok(ak.includes("[data-arknights] .ak-projects { margin-top:28px; }"));
  assert.ok(ef.includes("[data-endfield] .ef-projects { margin-top:24px; }"));
  // Pointer and focus effects stop under reduced motion.
  assert.match(ak, /\.ak-project::after,\.ak-project-shot::before/);
  assert.match(ef, /\.ef-project::after/);
});

test("the old practice wording is gone in every language and the reused wording exists in every language", () => {
  for (const locale of locales) {
    for (const key of ["home.inProgress", "home.practice1", "home.practice2"]) assert.equal(messages[locale][key], undefined, `${locale} ${key}`);
    for (const key of ["projects.label", "projects.intro", "common.entries", "common.entriesOne", "common.projectNotes"]) assert.ok(messages[locale][key], `${locale} ${key}`);
  }
});

test("the About pages keep the tools, under a heading that says so", () => {
  for (const theme of ["blank", "ema", "endfield", "arknights"]) {
    assert.match(read(`src/themes/${theme}/pages/AboutPage.astro`), /profileTech/, theme);
  }
  // The owner renamed the heading from 在做的事 to 常用工具 on 2026-11-29 (Blank, Endfield and Arknights use this key).
  const heading = { "zh-CN": "常用工具", "zh-TW": "常用工具", ja: "よく使うツール", en: "Tools I use" };
  for (const locale of locales) assert.equal(messages[locale]["about.practice"], heading[locale], locale);
  // Ema has its own key; the owner asked for the same heading there on 2026-11-30 (was 正在学的技术).
  for (const locale of locales) assert.equal(emaMessages[locale]["ema.about.techTitle"], heading[locale], `ema ${locale}`);
});
