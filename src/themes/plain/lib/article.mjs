// Turns the HTML of a rendered post into the plain theme's article: pictures at their own size with neighbours in one
// row, cards for posts linked on their own line, callouts, tables that scroll and the type repairs of type.mjs.
// The ideas were studied in CuteLeaf/Firefly and saicaca/fuwari (MIT); the code and the look are this site's own.
// Pure: the page passes in how to measure a picture and how to describe a post.
import { escapeHtml, setHeading, setHtml } from "./type.mjs";

const attribute = (tag, name) => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1] ?? "";
const CALLOUTS = { NOTE: "note", TIP: "tip", WARNING: "warning", IMPORTANT: "warning", CAUTION: "warning" };

/** "pan" for panoramas, "land" for landscape, "port" for portrait and square pictures. */
export const shapeOf = (ratio) => ratio > 3 ? "pan" : ratio > 1 ? "land" : "port";

/** How many pictures go side by side: two or three; four make two rows of two, so none is left alone. */
export function rowsOf(list) {
  const rows = [];
  for (let at = 0; at < list.length;) {
    const left = list.length - at;
    const take = left === 4 ? 2 : Math.min(3, left);
    rows.push(list.slice(at, at + take));
    at += take;
  }
  return rows;
}

function figure(tag, { size, t }) {
  const src = attribute(tag, "src");
  const alt = attribute(tag, "alt");
  const { width, height } = size(src);
  const ratio = width / height;
  return { ratio, html: `<figure class="is-${shapeOf(ratio)}" style="--r:${ratio.toFixed(4)}"><button class="pl-zoom" type="button" data-pl-zoom aria-label="${t("plain.article.pictureCaption").replace("{alt}", alt)}"><img src="${src}" alt="${alt}" width="${width}" height="${height}" loading="lazy" decoding="async"></button></figure>` };
}

export function cardHtml({ href, title, description, cover, locale }) {
  return `<a class="pl-card" href="${escapeHtml(href)}" data-pl-carry="title">${cover ? `<img src="${escapeHtml(cover)}" alt="" loading="lazy" decoding="async">` : ""}<span><span class="pl-t">${setHeading(title, locale)}</span><small>${escapeHtml(description)}</small></span></a>`;
}

/**
 * @param {string} html
 * @param {{ locale: string, t: (key: string) => string, size: (src: string) => { width: number, height: number }, post: (slug: string) => object | undefined }} context
 */
export function dressArticle(html, context) {
  const { locale, t, post } = context;
  let out = html;
  // Paragraphs that hold only pictures, and neighbouring ones together.
  out = out.replace(/(?:<p>(?:\s*<img [^>]+>\s*)+<\/p>\s*)+/g, (group) => {
    const figures = [...group.matchAll(/<img [^>]+>/g)].map(([tag]) => figure(tag, context));
    return rowsOf(figures).map((row) => {
      if (row.length === 1) return row[0].html;
      const sum = row.reduce((total, { ratio }) => total + ratio, 0).toFixed(4);
      return `<div class="pl-row${row.length > 2 ? " is-many" : ""}" role="group" aria-label="${t("plain.article.gallery")}" style="--s:${sum}">${row.map(({ html: one }) => one).join("")}</div>`;
    }).join("\n") + "\n";
  });
  out = out.replace(/<blockquote>\s*<p>\[!(NOTE|TIP|WARNING|IMPORTANT|CAUTION)\]\s*([\s\S]*?)<\/blockquote>/g, (_, kind, body) =>
    `<aside class="pl-note is-${CALLOUTS[kind]}"><strong>${t(`plain.callout.${CALLOUTS[kind]}`)}</strong><p>${body}</aside>`);
  out = out.replace(/<table[\s>][\s\S]*?<\/table>/g, (table) => `<div class="pl-table" role="region" aria-label="${t("plain.article.table")}" tabindex="0">${table}</div>`);
  out = setHtml(out, locale);
  // [[slug]] alone in a paragraph becomes a card for that post. A slug nobody has is a mistake in the post.
  return out.replace(/<p>\[\[([\w-]+)\]\]<\/p>/g, (_, slug) => {
    const found = post(slug);
    if (!found) throw new Error(`[[${slug}]]: there is no published post with this slug`);
    return cardHtml({ ...found, locale });
  });
}

// ---- pictures and neighbours of posts ----

/** The pictures of a post, in order, from its Markdown. */
export const picturesOf = (body) => [...String(body ?? "").matchAll(/!\[[^\]]*\]\(\s*<?([^)\s>]+)/g)].map((match) => match[1]).filter((src) => src.startsWith("/"));

/** The picture that stands for a post in lists: the first landscape one that is not a strip, else the first. */
export function coverOf(pictures, size) {
  return pictures.find((src) => { const { width, height } = size(src); const ratio = width / height; return ratio >= 1.2 && ratio <= 2.2; }) ?? pictures[0];
}

const overlap = (a, b) => {
  const left = new Set(a);
  const right = new Set(b);
  const both = [...left].filter((value) => right.has(value)).length;
  return both / (left.size + right.size - both || 1);
};
const titleWords = (title, locale) => [...new Intl.Segmenter(locale, { granularity: "word" }).segment(title)]
  .filter(({ isWordLike, segment }) => isWordLike && segment.length > 1).map(({ segment }) => segment.toLowerCase());

/**
 * Posts to read after this one. Posts of the same series come first; then shared tags count most, words shared by the
 * titles next, then the same category, then how close in time they were written.
 */
export function relatedPosts(current, posts, { locale = "zh-CN", series = [], count = 3 } = {}) {
  const day = (post) => post.data.pubDate.valueOf() / 864e5;
  const score = (post) => (series.includes(post.slug) && series.includes(current.slug) ? 200 : 0)
    + 100 * overlap(current.data.tags.map((tag) => tag.toLowerCase()), post.data.tags.map((tag) => tag.toLowerCase()))
    + 60 * overlap(titleWords(current.data.title, locale), titleWords(post.data.title, locale))
    + (current.data.category === post.data.category ? 10 : 0)
    + 8 * 0.5 ** (Math.abs(day(current) - day(post)) / 30);
  return posts.filter((post) => post.slug !== current.slug).map((post) => ({ post, value: score(post) }))
    .sort((a, b) => b.value - a.value || b.post.data.pubDate - a.post.data.pubDate).slice(0, count).map(({ post }) => post);
}
