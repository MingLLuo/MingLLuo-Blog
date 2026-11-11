import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { createHash } from "node:crypto";
import { parse } from "yaml";

const manifest=JSON.parse(await readFile("docs/migration.json","utf8"));
const redirects=JSON.parse(await readFile("vercel.json","utf8")).redirects;
const feed=await readFile("dist/feed.xml","utf8");
const sitemap=await readFile("dist/sitemap-0.xml","utf8");
const published=manifest.entries.filter(entry=>entry.status==="published");
assert.equal(published.length,4);
const postFiles=(await readdir("src/content/posts",{recursive:true})).filter(f=>/\.mdx?$/.test(f));
const currentPosts=await Promise.all(postFiles.map(async file=>{
  const source=await readFile("src/content/posts/"+file,"utf8");
  return parse(source.match(/^---\n([\s\S]*?)\n---/)[1]);
}));
assert.equal((feed.match(/<item>/g)??[]).length,currentPosts.filter(post=>!post.draft).length,"RSS must include every published article and no drafts");
for (const entry of manifest.entries) {
  const bytes=await readFile(entry.archive);
  assert.equal(createHash("sha256").update(bytes).digest("hex"),entry.sha256,"legacy source changed: "+entry.source);
  if (entry.status!=="published") continue;
  const file=await readFile(entry.destination,"utf8");
  const data=parse(file.match(/^---\n([\s\S]*?)\n---/)[1]);
  assert.equal(data.publishedAt,entry.publishedAt,"original date changed");
  const html=await readFile("dist"+entry.url+"/index.html","utf8");
  assert(html.includes('datetime="'+entry.publishedAt+'"'),"date shifted in rendered page");
  assert(html.includes('lang="'+entry.lang+'"'),"article language missing");
  assert(feed.includes("https://minglluo.cn"+entry.url),"article missing in feed");
  const item=feed.match(/<item>[\s\S]*?<\/item>/g)?.find(item=>item.includes("https://minglluo.cn"+entry.url));
  assert.equal(new Date(item.match(/<pubDate>(.*?)<\/pubDate>/)[1]).toISOString().slice(0,10),entry.publishedAt,"RSS original date changed");
  assert(html.includes('rel="canonical" href="https://minglluo.cn'+entry.url+'"'),"canonical path changed");
  assert(sitemap.includes("https://minglluo.cn"+entry.url),"article missing in sitemap");
  for (const old of new Set([entry.legacyUrl,encodeURI(entry.legacyUrl)])) {
    assert(redirects.some(r=>r.source===old&&r.destination===entry.url&&r.permanent===true),"missing redirect "+old);
  }
}
const pages=await readdir("dist",{recursive:true});
for (const filename of ["box.png","relevant xkcd Unicode.png"]) {
  assert.deepEqual(await readFile("public/assets/images/pic/"+filename),await readFile("archive/legacy-jekyll/assets/images/pic/"+filename),"legacy image changed: "+filename);
}
assert(!pages.some(f=>f.startsWith("archive/")||f.includes("legacy-jekyll")),"legacy sources leaked into build");
assert(!(await readFile("dist/index.html","utf8")).includes("Fictional"),"demo content leaked");
console.log("Passed: 13 original Markdown hashes, 4 original dates/languages, feed, redirects and archive exclusion.");
