import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import { isPublished } from "../lib/content";
import siteConfig from "../../site.config";
import { buildCanonicalUrl } from "../lib/site-url";
import { escapeXml } from "../lib/xml";
export const prerender = true;

export const GET: APIRoute = async () => {
  const posts = (await getCollection("posts", isPublished))
    .sort((a,b) => b.data.publishedAt.getTime()-a.data.publishedAt.getTime());
  const items = posts.map(post => {
    const link = escapeXml(buildCanonicalUrl("/posts/" + post.id, siteConfig.siteUrl));
    return "<item><title>" + escapeXml(post.data.title) + "</title><link>" + link +
      "</link><guid isPermaLink=\"true\">" + link + "</guid><description>" +
      escapeXml(post.data.description) + "</description><pubDate>" +
      post.data.publishedAt.toUTCString() + "</pubDate>" +
      post.data.tags.map(tag => "<category>" + escapeXml(tag) + "</category>").join("") + "</item>";
  }).join("");
  const xml = '<?xml version="1.0" encoding="UTF-8"?>' +
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>' +
    escapeXml(siteConfig.title) + "</title><link>" + escapeXml(siteConfig.siteUrl) +
    "</link><description>" + escapeXml(siteConfig.description) + "</description>" +
    '<atom:link href="' + siteConfig.siteUrl + '/feed.xml" rel="self" type="application/rss+xml"/>' +
    items + "</channel></rss>";
  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
};
