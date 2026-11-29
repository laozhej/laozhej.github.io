import type { APIRoute, GetStaticPaths } from "astro";
import { giscusThemeCss, giscusThemeNames } from "@/core/content/giscus-themes.mjs";

// The comment frame's themes, one per site theme and colour mode (see src/core/content/giscus-themes.mjs).
// giscus fetches them cross-origin; GitHub Pages serves every file with Access-Control-Allow-Origin: *.
export const getStaticPaths: GetStaticPaths = () => giscusThemeNames.map((name) => ({ params: { name } }));

export const GET: APIRoute = ({ params }) =>
  new Response(giscusThemeCss(String(params.name)), { headers: { "Content-Type": "text/css; charset=utf-8" } });
