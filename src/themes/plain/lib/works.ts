// The works in this theme's own order and words: newest first, the website last. Facts, links and pictures come from
// the shared project entries; the sentences are in core/i18n/plain-messages.ts.
import type { Locale } from "@/core/i18n";
import { getSiteContent } from "@/core/i18n/content";
import { projectJournals } from "@/core/data/projects";

// The game pictures that open each work: with Chinese on the screen for Chinese readers, without words for the others.
const openers: Record<string, { zh: number; other: number }> = { cloudherd: { zh: 1, other: 2 }, frostbloom: { zh: 1, other: 4 } };

const homes = ["ema", "arknights", "endfield"];

export function plainWorks(locale: Locale, t: (key: string) => string) {
  const { projectEntries } = getSiteContent(locale);
  const order = ["frostbloom", "cloudherd", "blank-personal-site"];
  return [...projectEntries]
    .sort((a, b) => (order.indexOf(a.id) + 1 || 99) - (order.indexOf(b.id) + 1 || 99))
    .map((project) => {
      // The website is shown by the homes of its other themes; its project entry pictures Blank, white on white here.
      const landscape = project.id === "blank-personal-site"
        ? homes.map((theme) => ({ src: `/themes/plain/works/${theme}-home.webp`, alt: t("plain.works.home").replace("{theme}", t(`theme.${theme}`)), width: 1600, height: 900 }))
        : project.gallery.filter((shot) => shot.width > shot.height);
      const opener = openers[project.id]?.[locale.startsWith("zh") ? "zh" : "other"] ?? 0;
      const shots = [landscape[opener], ...landscape.filter((_, index) => index !== opener)].map(({ src, alt, width, height }) => ({ src, alt, width, height }));
      return {
        id: project.id,
        name: t(`plain.work.${project.id}.name`),
        text: t(`plain.work.${project.id}.text`),
        facts: t(`plain.work.${project.id}.facts`).split("|"),
        type: project.type,
        url: project.url,
        source: project.linkKey === "projects.repository",
        shots,
        logs: projectJournals.find((group) => group.projectId === project.id)?.articles ?? [],
      };
    });
}
