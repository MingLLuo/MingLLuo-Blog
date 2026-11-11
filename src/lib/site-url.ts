const absoluteUrlPattern = /^https?:\/\//i;

export function normalizeSiteUrl(siteUrl: string): string {
	const trimmed = siteUrl.trim();
	if (!trimmed) {
		throw new Error("siteConfig.siteUrl must not be empty");
	}

	return trimmed.replace(/\/+$/, "");
}

export function withTrailingSlash(siteUrl: string): string {
	return `${normalizeSiteUrl(siteUrl)}/`;
}

export function buildAbsoluteUrl(pathOrUrl: string, siteUrl: string): string {
	const value = pathOrUrl.trim();
	if (absoluteUrlPattern.test(value)) {
		return value;
	}

	const normalizedSiteUrl = normalizeSiteUrl(siteUrl);
	const normalizedPath = value.startsWith("/") ? value : `/${value}`;
	return `${normalizedSiteUrl}${normalizedPath}`;
}

export function buildCanonicalUrl(pathname: string, siteUrl: string): string {
	const canonical = new URL(pathname, withTrailingSlash(siteUrl));
	canonical.search = "";
	canonical.hash = "";

	// Match Astro's trailingSlash: "never" and the published redirect targets.
	if (canonical.pathname !== "/") {
		canonical.pathname = canonical.pathname.replace(/\/+$/, "");
	}

	return canonical.href;
}
