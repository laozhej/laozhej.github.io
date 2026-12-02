import assert from "node:assert/strict";
import test from "node:test";
import { satteri } from "@astrojs/markdown-satteri";
import { blogLinkPreviews } from "../src/core/content/blog-link-previews.mjs";

const renderer = await satteri({ hastPlugins: [blogLinkPreviews] }).createRenderer({});
const steam = "https://store.steampowered.com/app/620/Portal_2/";
const youtube = "https://youtu.be/M7lc1UVf-VE?t=1m2s";
const post = "https://twitter.com/Interior/status/507185938620219395/photo/1";
const render = async (markdown, path = "/src/content/blog/ja/preview.md") => {
  const { code } = await renderer.render(markdown, {
    fileURL: new URL(path, "file:///"),
    frontmatter: { locale: "ja" },
  });
  return code;
};

test("standalone blog URLs build localized embeds with direct links", async () => {
  const html = await render(["本文。", steam, `<${youtube}>`, post].join("\n\n"));
  assert.match(html, /steampowered\.com\/widget\/620\/\?l=japanese/);
  assert.match(html, /youtube-nocookie\.com\/embed\/M7lc1UVf-VE\?hl=ja&amp;start=62/);
  assert.match(html, /data-site-x-post="507185938620219395"/);
  assert.match(html, /title="YouTube 動画プレーヤー" loading="lazy"/);
  for (const href of [steam, youtube, post]) assert.ok(html.includes(`href="${href}"`));
});

test("embedded syntax only replaces a top-level bare link to a supported item", async () => {
  const untouched = [
    `[名前](${youtube})`,
    `[${youtube}](${youtube})`,
    `本文 <${youtube}>`,
    `> ${youtube}`,
    `\`\`\`\n${youtube}\n\`\`\``,
    "https://store.steampowered.com/bundle/10/",
    "https://youtube.com.example/watch?v=M7lc1UVf-VE",
    "https://youtube.com:555/watch?v=M7lc1UVf-VE",
    "https://user@youtu.be/M7lc1UVf-VE",
    "https://x.com/Interior",
  ];
  assert.doesNotMatch(await render(untouched.join("\n\n")), /blog-preview|<iframe/);
  assert.doesNotMatch(await render(youtube, "/src/pages/elsewhere.md"), /blog-preview|<iframe/);
});
