// Small type repairs, made while the pages are built so nothing shifts in the browser.
// Pure functions: text in, HTML out (always escaped).
//
// - Chinese titles break between words (<wbr> from Intl.Segmenter, with `word-break: keep-all` in the stylesheet)
//   instead of in the middle of one.
// - A full-width mark carries half a character of air. In large type that reads as a hole, so Simplified Chinese and
//   Japanese titles give it back, and two marks in a row share one space in running text. Fontsource's pieces of Noto
//   Serif have no halt/chws features, which is why this is done with spans and negative margins, not with CSS alone.
//   Traditional Chinese centres its marks in the square, so there they are left alone.
// - Numbers stay on the line of the unit that follows them.

const escapes = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
export const escapeHtml = (text) => String(text).replace(/[&<>"]/g, (mark) => escapes[mark]);

const NBSP = "\u00A0";
const trims = (locale) => locale === "zh-CN" || locale === "ja";
const han = (locale) => locale === "zh-CN" || locale === "zh-TW";
const CLOSING = "，。、：；！？）」』》";
const OPENING = "《「『（";
const QUOTES = "“”‘’";

export function joinNumbers(text, locale) {
  if (!han(locale)) return text;
  return text
    .replace(/(\d) (?=[年月日比分秒个個位篇部件张張局级級天岁歲点點次套款种種波])/g, `$1${NBSP}`)
    .replace(/([年月比第约約]) (?=\d)/g, `$1${NBSP}`);
}

let segmenters;
function words(text, locale) {
  segmenters ??= new Map();
  if (!segmenters.has(locale)) segmenters.set(locale, new Intl.Segmenter(locale, { granularity: "word" }));
  return [...segmenters.get(locale).segment(text)].map(({ segment }) => segment);
}

// A break is allowed before a word unless the word is a mark, a space or a particle that leans on the word before it, or
// follows an opening mark or a space.
const stuckLeft = new RegExp(`^(?:[\\s${NBSP}${CLOSING}${QUOTES}…—·]|[的了着著过過吗嗎呢吧们們地得]$)`);
const stuckRight = new RegExp(`[\\s${NBSP}${OPENING}“‘—·]$`);

function mark(character, locale, last) {
  if (!trims(locale)) return character;
  if (CLOSING.includes(character)) return last ? character : `<span class="pl-j">${character}</span>`;
  return OPENING.includes(character) ? `<span class="pl-q">${character}</span>` : character;
}

/** A title or a large sentence. `last` says whether its final mark ends the line (and keeps its width). */
export function setTitle(text, locale, { last = true } = {}) {
  const source = joinNumbers(String(text), locale);
  const pieces = han(locale) ? words(source, locale) : [source];
  let html = "";
  let before = "";
  let at = 0;
  for (const piece of pieces) {
    if (han(locale) && before && !stuckLeft.test(piece) && !stuckRight.test(before)) html += "<wbr>";
    for (const character of piece) {
      at += character.length;
      html += CLOSING.includes(character) || OPENING.includes(character) ? mark(character, locale, last && at >= source.length) : escapeHtml(character);
    }
    before = piece;
  }
  return html;
}

/** A title of its own: a part that ends with a colon is kept together, so a long title breaks after it first. */
export function setHeading(text, locale) {
  return String(text).split(/(?<=：)/).map((part) => `<span class="pl-phrase">${setTitle(part, locale)}</span>`).join("");
}

/** The mark after a fold or a picture in a large sentence, with its spare half given back. */
export const setMark = (text, locale) => [...String(text)].map((character) => mark(character, locale, false)).join("");

const pair = new RegExp(`[”’${"》）」』"}](?=[${CLOSING}${OPENING}${QUOTES}])|[。，、；：！？](?=[”’${"》）」』"}“‘${OPENING}])`, "g");

/** Running text: numbers joined, and the first of two neighbouring marks gives up its spare half. */
export function setText(text, locale) {
  const joined = joinNumbers(text, locale);
  return trims(locale) ? joined.replace(pair, (first) => `<span class="pl-h">${first}</span>`) : joined;
}

/** Applies setText to the text of an HTML fragment, leaving tags, code and embeds as they are. */
export function setHtml(html, locale) {
  if (locale === "en") return html;
  let skip = 0;
  const out = html.split(/(<[^>]+>)/).map((part, index) => {
    if (index % 2) {
      if (/^<(?:pre|code|script|style|svg)\b/i.test(part)) skip++;
      else if (/^<\/(?:pre|code|script|style|svg)>/i.test(part)) skip = Math.max(0, skip - 1);
      return part;
    }
    return skip ? part : setText(part, locale);
  }).join("");
  // A paragraph that opens with a quotation mark starts on the same edge as the others.
  return trims(locale) ? out.replace(/(<(?:p|li)>)([“‘《「『（])/g, '$1<span class="pl-o">$2</span>') : out;
}

/** Splits a sentence at its {places}; the mark that follows a place goes with it. */
export function splitSentence(sentence) {
  const parts = [];
  let from = 0;
  for (const match of sentence.matchAll(/\{(\w+)\}([，。、,.;；]?)/g)) {
    if (match.index > from) parts.push({ text: sentence.slice(from, match.index) });
    parts.push({ place: match[1], after: match[2] });
    from = match.index + match[0].length;
  }
  if (from < sentence.length) parts.push({ text: sentence.slice(from) });
  return parts;
}
