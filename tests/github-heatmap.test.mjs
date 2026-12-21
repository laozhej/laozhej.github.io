import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import {
  GITHUB_CONTRIBUTION_LEVELS,
  clearGitHubActivityCache,
  getGitHubActivity,
  normalizeGitHubCalendar,
  selectMonthLabels,
} from "../src/core/content/github-activity.mjs";
import { dayAfterKey, dayAt, mountHeatmap } from "../src/core/features/heatmap.mjs";
import { batch3Messages } from "../src/core/i18n/batch3-messages.ts";

const ROOT = process.cwd();

const SAMPLE_COLLECTION = {
  restrictedContributionsCount: 42,
  contributionCalendar: {
    totalContributions: 120,
    weeks: [
      {
        contributionDays: [
          { date: "2025-11-30", contributionCount: 0, contributionLevel: "NONE" },
          { date: "2025-12-01", contributionCount: 2, contributionLevel: "FIRST_QUARTILE" },
          { date: "2025-12-02", contributionCount: 6, contributionLevel: "SECOND_QUARTILE" },
          { date: "2025-12-03", contributionCount: 12, contributionLevel: "THIRD_QUARTILE" },
          { date: "2025-12-04", contributionCount: 24, contributionLevel: "FOURTH_QUARTILE" },
          { date: "2025-12-05", contributionCount: 0, contributionLevel: "NONE" },
          { date: "2025-12-06", contributionCount: 1, contributionLevel: "FIRST_QUARTILE" },
        ],
      },
      {
        contributionDays: [
          { date: "2025-12-07", contributionCount: 3, contributionLevel: "FIRST_QUARTILE" },
          { date: "2025-12-08", contributionCount: 0, contributionLevel: "NONE" },
        ],
      },
    ],
  },
};

test("normalizeGitHubCalendar maps GitHub quartiles, totals, active days, and private flag", () => {
  assert.deepEqual(GITHUB_CONTRIBUTION_LEVELS, {
    NONE: 0,
    FIRST_QUARTILE: 1,
    SECOND_QUARTILE: 2,
    THIRD_QUARTILE: 3,
    FOURTH_QUARTILE: 4,
  });

  const grid = normalizeGitHubCalendar(SAMPLE_COLLECTION, { username: "laozhej" });
  assert.equal(grid.available, true);
  assert.equal(grid.username, "laozhej");
  assert.equal(grid.profileUrl, "https://github.com/laozhej");
  assert.equal(grid.includesPrivate, true);
  assert.equal(grid.totalContributions, 120);
  assert.equal(grid.restrictedContributionsCount, 42);
  assert.equal(grid.activeDays, 6);
  assert.equal(grid.latestDate, "2025-12-07");
  assert.equal(grid.startDate, "2025-11-30");
  assert.equal(grid.endDate, "2025-12-08");
  assert.equal(grid.weeks.length, 2);
  assert.equal(grid.weeks[0].monthKey, "2025-11");
  assert.equal(grid.weeks[1].monthKey, "2025-12");
  assert.deepEqual(
    grid.weeks[0].days.map((d) => d.level),
    [0, 1, 2, 3, 4, 0, 1],
  );

  const publicOnly = normalizeGitHubCalendar(
    { ...SAMPLE_COLLECTION, restrictedContributionsCount: 0 },
    { username: "laozhej", includesPrivate: false },
  );
  assert.equal(publicOnly.includesPrivate, false);

  const empty = normalizeGitHubCalendar(null, { username: "laozhej" });
  assert.equal(empty.available, false);
  assert.equal(empty.weeks.length, 0);

  const labels = selectMonthLabels([
    { index: 0, monthKey: "2025-11" },
    { index: 1, monthKey: "2025-12" },
    { index: 5, monthKey: "2026-01" },
  ]);
  assert.deepEqual(labels, [
    { x: 14, monthKey: "2025-12" },
    { x: 70, monthKey: "2026-01" },
  ]);
});

test("getGitHubActivity handles offline fallback, GraphQL fetch caching, errors, and fixtures", async () => {
  clearGitHubActivityCache();

  const offline = await getGitHubActivity({ username: "laozhej", token: "", fallbackToken: "", fixturePath: "" });
  assert.equal(offline.available, false);

  let fetchCalls = 0;
  const mockFetch = async (url, init) => {
    fetchCalls++;
    assert.equal(url, "https://api.github.com/graphql");
    assert.equal(init.headers.authorization, "Bearer test-pat");
    const body = JSON.parse(init.body);
    assert.equal(body.variables.login, "laozhej");
    return {
      ok: true,
      json: async () => ({ data: { user: { contributionsCollection: SAMPLE_COLLECTION } } }),
    };
  };

  clearGitHubActivityCache();
  const first = await getGitHubActivity({ username: "laozhej", token: "test-pat", fallbackToken: "", fixturePath: "", fetchImpl: mockFetch });
  const second = await getGitHubActivity({ username: "laozhej", token: "test-pat", fallbackToken: "", fixturePath: "", fetchImpl: mockFetch });
  assert.equal(fetchCalls, 1, "GraphQL response must be cached per build");
  assert.equal(first.available, true);
  assert.equal(first.includesPrivate, true);
  assert.equal(second.totalContributions, 120);

  clearGitHubActivityCache();
  const fallbackPublic = await getGitHubActivity({
    username: "laozhej",
    token: "",
    fallbackToken: "gh-actions-token",
    fixturePath: "",
    fetchImpl: async () => ({
      ok: true,
      json: async () => ({
        data: {
          user: {
            contributionsCollection: { ...SAMPLE_COLLECTION, restrictedContributionsCount: 0 },
          },
        },
      }),
    }),
  });
  assert.equal(fallbackPublic.available, true);
  assert.equal(fallbackPublic.includesPrivate, false);

  clearGitHubActivityCache();
  const errored = await getGitHubActivity({
    username: "laozhej",
    token: "bad-token",
    fallbackToken: "",
    fixturePath: "",
    fetchImpl: async () => ({ ok: false, status: 401 }),
  });
  assert.equal(errored.available, false);

  const dir = mkdtempSync(path.join(tmpdir(), "gh-activity-"));
  try {
    const fixtureFile = path.join(dir, "sample.json");
    writeFileSync(
      fixtureFile,
      JSON.stringify({ data: { user: { contributionsCollection: SAMPLE_COLLECTION } } }),
    );
    clearGitHubActivityCache();
    const fromFixture = await getGitHubActivity({ username: "laozhej", token: "", fallbackToken: "", fixturePath: fixtureFile });
    assert.equal(fromFixture.available, true);
    assert.equal(fromFixture.totalContributions, 120);
    assert.equal(fromFixture.includesPrivate, true);
  } finally {
    rmSync(dir, { recursive: true, force: true });
    clearGitHubActivityCache();
  }
});

test("GitHub heatmap copy exists across all four locales with Taiwanese vocabulary in zh-TW", () => {
  const keys = [
    "githubHeatmap.heading",
    "githubHeatmap.summaryAll",
    "githubHeatmap.summaryPublic",
    "githubHeatmap.empty",
    "githubHeatmap.profileLink",
    "githubHeatmap.dayCell",
    "githubHeatmap.dayCellOne",
    "githubHeatmap.dayCellZero",
    "githubHeatmap.latest",
    "githubHeatmap.ariaLabel",
  ];
  for (const locale of ["zh-CN", "zh-TW", "ja", "en"]) {
    for (const key of keys) {
      const value = batch3Messages[locale][key];
      assert.equal(typeof value, "string", `Missing ${locale}.${key}`);
      assert.ok(value.trim().length > 0, `Empty ${locale}.${key}`);
    }
  }
  assert.match(batch3Messages["zh-TW"]["githubHeatmap.summaryAll"], /私人儲存庫/);
  assert.doesNotMatch(batch3Messages["zh-TW"]["githubHeatmap.summaryAll"], /私有仓库/);
});

test("Every theme mounts GitHubHeatmap on ProjectsPage and workflow schedules daily refresh", () => {
  for (const theme of ["blank", "ema", "endfield", "arknights", "plain"]) {
    const source = readFileSync(
      path.join(ROOT, `src/themes/${theme}/pages/ProjectsPage.astro`),
      "utf8",
    );
    assert.match(source, /import GitHubHeatmap from "@\/core\/components\/GitHubHeatmap\.astro";/);
    assert.match(source, /<GitHubHeatmap\b/);
  }

  const credits = readFileSync(path.join(ROOT, "src/core/components/CreditsPage.astro"), "utf8");
  assert.match(credits, /<CommitHeatmap\b/, "Credits page keeps the site repo commit heatmap");

  const deploy = readFileSync(path.join(ROOT, ".github/workflows/deploy.yml"), "utf8");
  assert.match(deploy, /^\s*schedule:\s*$/m, "deploy.yml schedules daily rebuild");
  assert.match(deploy, /cron:\s*["'][^"']+["']/);
  assert.match(deploy, /GITHUB_CONTRIBUTION_TOKEN:\s*\$\{\{\s*secrets\.GITHUB_CONTRIBUTION_TOKEN\s*\}\}/);
  assert.match(deploy, /GITHUB_FALLBACK_TOKEN:\s*\$\{\{\s*github\.token\s*\}\}/);
});

test("the day tip finds the pointed day, follows the keys and replaces the native titles", () => {
  // Two weeks of seven days on the component's 11 + 3 grid.
  const days = Array.from({ length: 14 }, (_, i) => ({ x: Math.floor(i / 7) * 14, y: 18 + (i % 7) * 14 }));
  const grid = { size: 11, gap: 3 };
  assert.equal(dayAt(days, 5, 20, grid), 0);
  assert.equal(dayAt(days, 12, 20, grid), 0, "the near half of a gap belongs to the day before it");
  assert.equal(dayAt(days, 13, 20, grid), 7, "the far half belongs to the next week");
  assert.equal(dayAt(days, 5, 6, grid), -1, "month names have no day");
  assert.equal(dayAt(days, 60, 20, grid), -1);

  assert.equal(dayAfterKey("ArrowLeft", 9, 14), 2);
  assert.equal(dayAfterKey("ArrowLeft", 2, 14), 2, "no week before the first");
  assert.equal(dayAfterKey("ArrowRight", 2, 14), 9);
  assert.equal(dayAfterKey("ArrowDown", 13, 14), 13);
  assert.equal(dayAfterKey("ArrowUp", 7, 14), 6);
  assert.equal(dayAfterKey("Home", 9, 14), 0);
  assert.equal(dayAfterKey("End", 2, 14), 13);
  assert.equal(dayAfterKey("Tab", 2, 14), null);

  const node = (attributes = {}, extra = {}) => Object.assign(new EventTarget(), {
    attributes, textContent: "",
    getAttribute(name) { return this.attributes[name] ?? null; },
    setAttribute(name, value) { this.attributes[name] = value; },
    removeAttribute(name) { delete this.attributes[name]; },
    toggleAttribute(name, on) { if (on) this.attributes[name] = ""; else delete this.attributes[name]; },
  }, extra);
  const cells = days.map((day, i) => {
    let title = { textContent: `day ${i}`, remove() { title = null; } };
    return node({ x: `${day.x}`, y: `${day.y}`, width: "11" }, {
      querySelector: () => title,
      getBoundingClientRect: () => ({ left: day.x, right: day.x + 11, top: 300 + day.y, bottom: 311 + day.y, width: 11 }),
    });
  });
  const chart = node({ width: "25", "data-gap": "3" }, {
    querySelectorAll: () => cells, contains: () => false,
    getBoundingClientRect: () => ({ left: 0, top: 300, width: 25 }),
  });
  const scroller = node({}, { matches: () => true, scrollLeft: 0, getBoundingClientRect: () => ({ left: 0, right: 25 }) });
  const tip = node({}, { offsetWidth: 80, offsetHeight: 30 });
  const status = node();
  const parts = { scroll: scroller, chart, tip, status };
  const doc = new EventTarget();
  const root = node({}, {
    ownerDocument: doc, clientLeft: 1, clientTop: 1, clientWidth: 200,
    style: { setProperty() {} },
    querySelector: (selector) => parts[selector.match(/data-site-heatmap-(\w+)/)[1]],
    getBoundingClientRect: () => ({ left: 0, top: 250 }),
  });
  const send = (target, type, init = {}) => target.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), init));
  const open = () => "data-open" in root.attributes;

  const cleanup = mountHeatmap(root, new EventTarget());
  assert.ok(cells.every((cell) => cell.querySelector() === null), "no native tooltip is left beside the tip");
  send(chart, "pointermove", { pointerType: "mouse", clientX: 5, clientY: 320 });
  assert.ok(open());
  assert.equal(tip.textContent, "day 0");
  assert.equal(status.textContent, "", "pointing is not announced");
  send(chart, "pointerleave", { pointerType: "mouse" });
  assert.ok(!open());
  send(chart, "pointermove", { pointerType: "touch", clientX: 5, clientY: 320 });
  assert.ok(!open(), "dragging the chart with a finger opens nothing");
  send(chart, "click", { clientX: 19, clientY: 320 });
  assert.equal(tip.textContent, "day 7");
  send(doc, "pointerdown");
  assert.ok(!open(), "a tap elsewhere closes it");
  send(scroller, "focus");
  assert.equal(tip.textContent, "day 13");
  send(scroller, "keydown", { key: "ArrowLeft" });
  assert.equal(tip.textContent, "day 6");
  assert.equal(status.textContent, "day 6", "key moves are announced");
  send(doc, "keydown", { key: "Escape" });
  assert.ok(!open());
  cleanup();
  send(chart, "pointermove", { pointerType: "mouse", clientX: 5, clientY: 320 });
  assert.ok(!open(), "cleanup removes the listeners");
  mountHeatmap(root, new EventTarget());
  send(chart, "pointermove", { pointerType: "mouse", clientX: 5, clientY: 320 });
  assert.equal(tip.textContent, "day 0", "a remount keeps the texts");
});

test("only the GitHub heatmap carries the tip, outside its scrolling box", () => {
  const github = readFileSync(path.join(ROOT, "src/core/components/GitHubHeatmap.astro"), "utf8");
  const commits = readFileSync(path.join(ROOT, "src/core/components/CommitHeatmap.astro"), "utf8");
  for (const hook of ["scroll", "chart", "tip", "status"]) assert.match(github, new RegExp(`data-site-heatmap-${hook}\\b`));
  assert.ok(github.indexOf("data-site-heatmap-tip") > github.indexOf("site-heatmap-foot"));
  assert.match(github, /<title>\{dayTip\(/, "the titles stay for visitors without JavaScript");
  assert.doesNotMatch(commits, /data-site-heatmap/);
});
