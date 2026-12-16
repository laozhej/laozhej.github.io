import { defineCollection, z } from "astro:content";
import { glob } from "astro/loaders";

const blog = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/blog" }),
  schema: z.object({
    title: z.string(),
    locale: z.enum(["zh-CN", "zh-TW", "ja", "en"]).default("zh-CN"),
    translationKey: z.string().optional(),
    description: z.string(),
    seoTitle: z.string().optional(),
    seoDescription: z.string().optional(),
    seoKeywords: z.array(z.string()).default([]),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    cover: z.string().optional(),
    tags: z.array(z.string()).default([]),
    category: z.enum(["tech", "creative", "anime", "game-review", "life"]).default("tech"),
    draft: z.boolean().default(false)
  })
});

export const collections = { blog };

