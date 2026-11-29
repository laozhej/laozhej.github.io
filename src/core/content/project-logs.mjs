// Projects with their development logs (2026-11-29, the homepages' practice section lists the projects instead of the
// tools): for each project, its journal entries among the published posts in the posts' order (newest first) and the
// date of the latest one, updates included. The journals come from core/data/projects.ts `projectJournals`. Pure, so the
// tests can call it with plain objects.

/**
 * @template {{ id: string }} Project
 * @template {{ slug: string, data: { pubDate: Date, updatedDate?: Date } }} Post
 * @param {readonly Project[]} projects
 * @param {readonly { projectId: string, articles: readonly string[] }[]} journals
 * @param {readonly Post[]} posts
 * @returns {{ project: Project, logs: Post[], last: Date | undefined }[]}
 */
export function projectsWithLogs(projects, journals, posts) {
  return projects.map((project) => {
    const slugs = journals.find((group) => group.projectId === project.id)?.articles ?? [];
    const logs = posts.filter((post) => slugs.includes(post.slug));
    const last = logs.reduce((latest, post) => {
      const date = post.data.updatedDate ?? post.data.pubDate;
      return !latest || date > latest ? date : latest;
    }, /** @type {Date | undefined} */ (undefined));
    return { project, logs, last };
  });
}
