// Article comments (owner's choice 2026-11-29: Giscus). Comments live in this repository's GitHub Discussions; readers
// sign in with GitHub to write or react, and anyone can read them without signing in. Only article pages show them.
//
// One discussion per article, shared by every theme and language: the term is `blog/<article key>` (the key that ties
// an article's translations together, see src/core/content/select-posts.mjs), so a comment written on the Japanese
// Endfield page shows under the Simplified Chinese Ema page too. `strict` makes giscus match the term exactly (by its
// SHA-1 hash) instead of searching discussion titles, so two articles with similar keys never share a thread.
//
// Setting it up takes two steps on GitHub, both done by the owner: turn on Discussions in the repository settings and
// install the giscus app (https://github.com/apps/giscus) for this repository. Then fill `categoryId` with the id of the
// category below (https://giscus.app/api/discussions/categories?repo=laozhej/laozhej.github.io lists them). While it is
// empty the article pages render no comment section at all.
//
// "Announcements" is the category giscus recommends: only the owner and giscus can open discussions there, so readers
// can reply under an article but cannot start unrelated threads.
// giscus.json at the repository root limits which sites may load these discussions.
export const comments = {
  repo: "laozhej/laozhej.github.io",
  repoId: "R_kgDOVX2xbw",
  category: "Announcements",
  categoryId: "",
  origin: "https://giscus.app",
  reactions: true,
  inputPosition: "top",
} as const;

export const commentsEnabled = () => Boolean(comments.categoryId);

// The term giscus files an article's comments under.
export const commentTerm = (articleKey: string) => `blog/${articleKey}`;

// Where the discussion can be read on GitHub, for readers without JavaScript or when giscus cannot load.
export const discussionsUrl = (articleKey: string) =>
  `https://github.com/${comments.repo}/discussions?discussions_q=${encodeURIComponent(`"${commentTerm(articleKey)}"`)}`;
