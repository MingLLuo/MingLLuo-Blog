/** Frontmatter dates describe calendar days, independent of the build machine. */
export function dateOnly(date: Date): string {
  return date.toISOString().slice(0, 10);
}
export function formatDate(date: Date): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit", month: "short", year: "numeric", timeZone: "UTC",
  }).format(date);
}
