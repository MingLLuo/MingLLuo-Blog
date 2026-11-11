import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import { unified } from "@astrojs/markdown-remark";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import { excludeUnlistedPages } from "./scripts/exclude-unlisted-pages";
import siteConfig from "./site.config";
import { withTrailingSlash } from "./src/lib/site-url";

export default defineConfig({
  site: withTrailingSlash(siteConfig.siteUrl),
  trailingSlash: "never",
  integrations: [sitemap(), excludeUnlistedPages()],
  markdown: {
    processor: unified({
      remarkPlugins: [remarkMath],
      rehypePlugins: [[rehypeKatex, { strict: "error", throwOnError: true }]],
    }),
    shikiConfig: { themes: { light: "github-light", dark: "github-dark" }, wrap: false },
  },
  vite: { build: { assetsInlineLimit: 0 } },
  image: { responsiveStyles: true },
  prefetch: { prefetchAll: true, defaultStrategy: "hover" },
});
