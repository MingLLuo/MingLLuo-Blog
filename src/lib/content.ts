/**
 * Drafts are visible while writing (`pnpm dev`) so they can be previewed,
 * and never part of a production build, search index, RSS feed or sitemap.
 */
export const isVisible = ({ data }: { data: { draft: boolean } }): boolean =>
  import.meta.env.DEV || !data.draft;

/** Strict filter for outputs that must never include drafts, even in dev (RSS, redirects). */
export const isPublished = ({ data }: { data: { draft: boolean } }): boolean => !data.draft;
