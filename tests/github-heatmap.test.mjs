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

test("All four themes mount GitHubHeatmap on ProjectsPage and workflow schedules daily refresh", () => {
  for (const theme of ["blank", "ema", "endfield", "arknights"]) {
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
