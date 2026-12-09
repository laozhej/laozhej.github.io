import { blogPreviewMessages } from "../i18n/blog-preview-messages.mjs";

const steamLanguages = { "zh-CN": "schinese", "zh-TW": "tchinese", ja: "japanese", en: "english" };
const youtubeOrigins = new Set(["https://youtube.com", "https://www.youtube.com", "https://m.youtube.com"]);
const bilibiliOrigins = new Set(["https://bilibili.com", "https://www.bilibili.com", "https://m.bilibili.com"]);
const xOrigins = new Set(["https://x.com", "https://www.x.com", "https://twitter.com", "https://www.twitter.com", "https://mobile.twitter.com"]);

function startSeconds(value) {
  if (/^\d+$/.test(value)) return Number(value);
  const match = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/.exec(value);
  if (!match) return 0;
  const [, hours = 0, minutes = 0, seconds = 0] = match;
  return hours * 3600 + minutes * 60 + Number(seconds);
}

function getPreview(href, locale) {
  const url = URL.parse(href);
  if (!url || url.username || url.password) return;
  const { origin, pathname, searchParams } = url;

  if (origin === "https://store.steampowered.com") {
    const app = /^\/app\/(\d+)(?:\/|$)/.exec(pathname);
    if (app) return { provider: "steam", src: `https://store.steampowered.com/widget/${app[1]}/?l=${steamLanguages[locale]}` };
  }

  let video;
  if (origin === "https://youtu.be") {
    video = /^\/([^/]+)\/?$/.exec(pathname)?.[1];
  } else if (youtubeOrigins.has(origin)) {
    video = pathname === "/watch" ? searchParams.get("v") : /^\/(?:shorts|live|embed)\/([^/]+)\/?$/.exec(pathname)?.[1];
  }
  if (video && /^[\w-]{11}$/.test(video)) {
    const src = new URL(`https://www.youtube-nocookie.com/embed/${video}`);
    src.searchParams.set("hl", locale);
    const start = startSeconds(searchParams.get("start") ?? searchParams.get("t") ?? "");
    if (Number.isSafeInteger(start) && start > 0) src.searchParams.set("start", String(start));
    return { provider: "youtube", src: src.href };
  }

  if (bilibiliOrigins.has(origin)) {
    const bvid = /^\/video\/(BV[1-9A-HJ-NP-Za-km-z]{10})\/?$/.exec(pathname)?.[1];
    if (bvid) {
      const src = new URL("https://player.bilibili.com/player.html");
      src.searchParams.set("bvid", bvid);
      const page = Number(searchParams.get("p"));
      src.searchParams.set("p", String(Number.isSafeInteger(page) && page > 0 ? page : 1));
      src.searchParams.set("autoplay", "0");
      const start = startSeconds(searchParams.get("t") ?? "");
      if (Number.isSafeInteger(start) && start > 0) src.searchParams.set("t", String(start));
      return { provider: "bilibili", src: src.href };
    }
  }

  if (xOrigins.has(origin)) {
    const post = /^\/(?:[\w]+\/status|i\/web\/status)\/(\d+)(?:\/(?:photo|video)\/\d+)?\/?$/.exec(pathname);
    if (post) return { provider: "x", id: post[1] };
  }
}

const element = (tagName, properties, children = []) => ({ type: "element", tagName, properties, children });

function renderPreview(preview, href, locale) {
  const { provider, src, id } = preview;
  const [title, linkText] = blogPreviewMessages[locale][provider];
  const link = element("a", { href, className: ["blog-preview-source"] }, [{ type: "text", value: linkText }]);
  const media = provider === "x"
    ? element("div", { "data-site-x-post": id, "data-site-x-title": title })
    : element("iframe", {
        src, title, loading: "lazy", referrerPolicy: "strict-origin-when-cross-origin",
        ...(provider === "youtube" || provider === "bilibili"
          ? { width: 640, height: 360, allow: "fullscreen; picture-in-picture", allowFullScreen: true }
          : { width: 646, height: 190 }),
      });
  return element("div", { className: ["blog-preview", `blog-preview--${provider}`] }, [media, link]);
}

export function blogLinkPreviews({ fileURL, data }) {
  if (!fileURL?.pathname.includes("/src/content/blog/")) return;
  const requestedLocale = data.astro?.frontmatter?.locale;
  const locale = Object.hasOwn(blogPreviewMessages, requestedLocale) ? requestedLocale : "zh-CN";
  return {
    name: "blog-link-previews",
    options: { position: true },
    element: {
      filter: ["p"],
      visit(paragraph, ctx) {
        const [link] = paragraph.children;
        if (ctx.parent(paragraph).type !== "root" || paragraph.children.length !== 1 || link.tagName !== "a") return;
        const { start, end } = paragraph.position ?? {};
        if (!start || !end) return;
        const source = ctx.source.slice(start.offset, end.offset).trim();
        if (!/^<?https:\/\/[^\s<>]+>?$/i.test(source)) return;
        const href = link.properties.href;
        const preview = getPreview(href, locale);
        if (preview) return renderPreview(preview, href, locale);
      },
    },
  };
}
