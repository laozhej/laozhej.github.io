// Build-time GitHub contribution heatmap loader (public + private via GraphQL).
// Fetches once per build when a token is provided, or loads a local JSON fixture when
// GITHUB_ACTIVITY_FILE is set; degrades honestly when offline or unauthenticated.
import { readFileSync } from "node:fs";

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;
const DEFAULT_USERNAME = "laozhej";
const GRAPHQL_ENDPOINT = "https://api.github.com/graphql";

export const GITHUB_CONTRIBUTION_LEVELS = {
  NONE: 0,
  FIRST_QUARTILE: 1,
  SECOND_QUARTILE: 2,
  THIRD_QUARTILE: 3,
  FOURTH_QUARTILE: 4,
};

const CONTRIBUTIONS_QUERY = `
query($login: String!) {
  user(login: $login) {
    contributionsCollection {
      restrictedContributionsCount
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays {
            date
            contributionCount
            contributionLevel
          }
        }
      }
    }
  }
}
`.trim();

function emptyActivity(username = DEFAULT_USERNAME) {
  return {
    username,
    profileUrl: `https://github.com/${username}`,
    available: false,
    includesPrivate: false,
    totalContributions: 0,
    restrictedContributionsCount: 0,
    activeDays: 0,
    latestDate: null,
    startDate: null,
    endDate: null,
    weeks: [],
  };
}

export function normalizeGitHubCalendar(collection, { username = DEFAULT_USERNAME, includesPrivate = false } = {}) {
  const calendar = collection?.contributionCalendar;
  const rawWeeks = Array.isArray(calendar?.weeks) ? calendar.weeks : [];
  if (rawWeeks.length === 0) return emptyActivity(username);

  const restrictedContributionsCount = Number(collection?.restrictedContributionsCount ?? 0) || 0;
  let totalFromDays = 0;
  let activeDays = 0;
  let latestDate = null;
  let startDate = null;
  let endDate = null;
  let prevMonth = "";

  const weeks = [];
  for (let w = 0; w < rawWeeks.length; w++) {
    const rawDays = Array.isArray(rawWeeks[w]?.contributionDays) ? rawWeeks[w].contributionDays : [];
    const days = [];
    let monthKey = null;

    for (let d = 0; d < rawDays.length; d++) {
      const item = rawDays[d];
      const date = typeof item?.date === "string" && ISO_DAY.test(item.date) ? item.date : null;
      if (!date) continue;

      const count = Math.max(0, Number(item.contributionCount) || 0);
      const mapped = GITHUB_CONTRIBUTION_LEVELS[item.contributionLevel];
      const level = Number.isInteger(mapped) ? mapped : (count > 0 ? 1 : 0);

      if (!startDate || date < startDate) startDate = date;
      if (!endDate || date > endDate) endDate = date;
      if (count > 0) {
        totalFromDays += count;
        activeDays++;
        if (!latestDate || date > latestDate) latestDate = date;
      }

      const ym = date.slice(0, 7);
      if (d === 0 && ym !== prevMonth) {
        monthKey = ym;
        prevMonth = ym;
      }

      days.push({
        date,
        count,
        level,
        future: false,
      });
    }

    if (days.length > 0) {
      weeks.push({ index: weeks.length, monthKey, days });
    }
  }

  if (weeks.length === 0) return emptyActivity(username);

  const reportedTotal = Number(calendar?.totalContributions);
  const totalContributions = Number.isFinite(reportedTotal) && reportedTotal >= 0
    ? reportedTotal
    : totalFromDays;

  return {
    username,
    profileUrl: `https://github.com/${username}`,
    available: true,
    includesPrivate: Boolean(includesPrivate || restrictedContributionsCount > 0),
    totalContributions,
    restrictedContributionsCount,
    activeDays,
    latestDate,
    startDate,
    endDate,
    weeks,
  };
}

export function selectMonthLabels(weeks, { left = 0, step = 14, minGap = 36 } = {}) {
  const labels = [];
  for (const week of weeks) {
    if (!week.monthKey) continue;
    const x = left + week.index * step;
    const prev = labels.at(-1);
    if (prev && x - prev.x < minGap) {
      // If the leftmost partial month (x === left) is immediately followed by a new month,
      // prefer the full incoming month instead of dropping it.
      if (labels.length === 1 && prev.x === left) {
        labels[0] = { x, monthKey: week.monthKey };
      }
      continue;
    }
    labels.push({ x, monthKey: week.monthKey });
  }
  return labels;
}

const cache = new Map();

export function clearGitHubActivityCache() {
  cache.clear();
}

export async function getGitHubActivity({
  username = DEFAULT_USERNAME,
  token = process.env.GITHUB_CONTRIBUTION_TOKEN?.trim() || "",
  fallbackToken = process.env.GITHUB_FALLBACK_TOKEN?.trim() || "",
  fixturePath = process.env.GITHUB_ACTIVITY_FILE?.trim() || "",
  fetchImpl = globalThis.fetch,
} = {}) {
  const effectiveToken = token || fallbackToken;
  const hasPersonalToken = Boolean(token);
  const cacheKey = `${username}:${fixturePath}:${hasPersonalToken ? "pat" : effectiveToken ? "gh" : "none"}`;
  if (cache.has(cacheKey)) return cache.get(cacheKey);

  const promise = (async () => {
    if (fixturePath) {
      try {
        const raw = JSON.parse(readFileSync(fixturePath, "utf8"));
        const collection = raw?.data?.user?.contributionsCollection ?? raw?.contributionsCollection ?? raw;
        return normalizeGitHubCalendar(collection, {
          username,
          includesPrivate: Boolean(raw?.includesPrivate ?? (Number(collection?.restrictedContributionsCount) > 0)),
        });
      } catch {
        return emptyActivity(username);
      }
    }

    if (!effectiveToken || typeof fetchImpl !== "function") {
      return emptyActivity(username);
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10_000);
    try {
      const response = await fetchImpl(GRAPHQL_ENDPOINT, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${effectiveToken}`,
          "user-agent": "laozhej.github.io-build",
        },
        body: JSON.stringify({
          query: CONTRIBUTIONS_QUERY,
          variables: { login: username },
        }),
        signal: controller.signal,
      });
      if (!response.ok) return emptyActivity(username);
      const payload = await response.json();
      const collection = payload?.data?.user?.contributionsCollection;
      if (!collection) return emptyActivity(username);
      return normalizeGitHubCalendar(collection, {
        username,
        includesPrivate: hasPersonalToken,
      });
    } catch {
      return emptyActivity(username);
    } finally {
      clearTimeout(timer);
    }
  })();

  cache.set(cacheKey, promise);
  return promise;
}
