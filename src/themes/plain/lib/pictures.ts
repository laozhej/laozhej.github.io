// Sizes of pictures in public/, read from the files while the pages are built, so every picture has its place before it
// loads. Each file is read once per build.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { imageMetadata } from "astro/assets/utils";
import type { BlogPost } from "@/core/content/blog";
import { coverOf, picturesOf } from "./article.mjs";

type Size = { width: number; height: number };
const sizes = new Map<string, Size>();

export async function measure(sources: string[]) {
  for (const src of sources) {
    if (sizes.has(src)) continue;
    const path = join(process.cwd(), "public", decodeURIComponent(src.replace(/[?#].*$/, "")));
    const { width, height } = await imageMetadata(new Uint8Array(readFileSync(path)), path);
    sizes.set(src, { width, height });
  }
}
export function sizeOf(src: string): Size {
  const size = sizes.get(src);
  if (!size) throw new Error(`The picture ${src} has not been measured`);
  return size;
}

/** The covers of the posts in lists: a picture from the post itself, or nothing. */
export async function coversOf(posts: BlogPost[]) {
  const covers = new Map<string, string>();
  for (const post of posts) {
    const pictures = picturesOf(post.body);
    await measure(pictures);
    const cover = post.data.cover ?? coverOf(pictures, sizeOf);
    if (cover) covers.set(post.slug, cover);
  }
  return covers;
}
