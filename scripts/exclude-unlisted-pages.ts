import type { AstroIntegration } from "astro";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

/** Keep sitemap inclusion in sync with the actual page's noindex metadata. */
export function excludeUnlistedPages(): AstroIntegration {
  return {
    name: "exclude-unlisted-pages",
    hooks: {
      "astro:build:done": async ({ dir }) => {
        const root = fileURLToPath(dir);
        const files = await readdir(root, { recursive: true });
        const excluded = new Set<string>();
        for (const file of files.filter(f => f.endsWith(".html"))) {
          const html = await readFile(join(root, file), "utf8");
          if (/<meta\s+name="robots"\s+content="[^"]*\bnoindex\b/.test(html)) {
            // Redirects point their canonical at the destination. Exclude their
            // own route, never the destination homepage.
            excluded.add('/' + file.replace(/\/?index\.html$/, '').replace(/\/$/, ''));
          }
        }
        for (const file of files.filter(f => /^sitemap-\d+\.xml$/.test(f))) {
          const path = join(root,file);
          const xml = await readFile(path,"utf8");
          await writeFile(path, xml.replace(/<url>[\s\S]*?<\/url>/g, entry => {
            const url = entry.match(/<loc>(.*?)<\/loc>/)?.[1];
            const path = url ? new URL(url).pathname.replace(/\/$/, '') || '/' : '';
            return excluded.has(path) ? "" : entry;
          }));
        }
      },
    },
  };
}
