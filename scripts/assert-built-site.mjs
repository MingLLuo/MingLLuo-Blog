import assert from "node:assert/strict";
import { readdir, readFile, access } from "node:fs/promises";
import { resolve, join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";

const root = process.argv[2] ? resolve(process.argv[2]) : fileURLToPath(new URL("../dist", import.meta.url));
const project = dirname(root);
const files = await readdir(root, { recursive: true });
const htmlFiles = files.filter(file => file.endsWith(".html"));
const pages = new Map(await Promise.all(htmlFiles.map(async file => [file,await readFile(join(root,file),"utf8")])));
const read = file => readFile(join(root,file),"utf8");
const canonical = html => html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
const isNoindex = html => /<meta name="robots" content="[^"]*noindex/.test(html);
const sitemap = await read("sitemap-0.xml");
const home = pages.get("index.html");
const notes = pages.get("notes/index.html");
assert(home, "home page missing");
assert(notes, "Notes page missing");
assert(home.includes('"@type":"ProfilePage"') && home.includes('"@type":"WebSite"'),"home needs profile / site metadata");
assert(home.includes("data-site-title"),"home identity link missing");

for (const [file,html] of pages) {
  const redirect = html.match(/http-equiv="refresh" content="\d+;url=([^"]+)"/i)?.[1];
  if (redirect) {
    const url = new URL(redirect.replaceAll('&amp;', '&'), canonical(home));
    assert(isNoindex(html), file + ' redirect must not be indexed');
    assert.equal(url.origin, new URL(canonical(home)).origin, file + ' unexpected external redirect');
    const path = url.pathname.replace(/^\//, '').replace(/\/$/, '');
    const target = pages.get(path ? path + '/index.html' : 'index.html');
    assert(target, file + ' redirect target missing');
    if (url.hash) assert(target.includes('id="' + decodeURIComponent(url.hash.slice(1)) + '"'), file + ' redirect anchor missing');
    const ownPath = '/' + file.replace(/\/?index\.html$/, '').replace(/\/$/, '');
    assert(![...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].some(([,loc]) => new URL(loc).pathname.replace(/\/$/, '') === ownPath), file + ' redirect leaked into sitemap');
    continue;
  }
  assert.equal([...html.matchAll(/<title>/g)].length,1,file + " must have one title");
  assert.equal([...html.matchAll(/<h1[\s>]/g)].length,1,file + " must have one h1");
  const url = canonical(html);
  assert(url && /^https:\/\//.test(url),file + " needs an absolute canonical");
  assert(html.includes('property="og:url" content="' + url + '"'), file + " mismatched Open Graph URL");
  assert(html.includes('name="author"'),file + " missing author");
  if (isNoindex(html)) assert(!sitemap.includes("<loc>"+url+"</loc>"),file + " noindex page leaked into sitemap");
  else assert(sitemap.includes("<loc>"+url+"</loc>"),file + " missing from sitemap");
  assert(html.includes('href="#main-content"'),file + " missing skip link");
  assert(html.includes('id="search-dialog"') && html.includes('aria-labelledby="search-title"'),file + " search dialog needs an accessible name");
  // Check local assets and all internal anchors against the generated files.
  for (const [,attr,raw] of html.matchAll(/\b(href|src)="([^"]+)"/g)) {
    if (/^(https?:|mailto:|data:|tel:|javascript:)/.test(raw)) continue;
    const url = new URL(raw.replaceAll("&amp;","&"),"https://local.test/"+file.replace(/index\.html$/,""));
    if (url.origin !== "https://local.test") continue;
    const path = decodeURIComponent(url.pathname).replace(/^\//,"");
    const options = path.endsWith("/") || !path ? [path+"index.html"] : [path,path+"/index.html"];
    let target;
    for (const option of options) {
      try { await access(join(root,option)); target=option;break; } catch {}
    }
    assert(target,file+" broken "+attr+": "+raw);
    if (url.hash && target.endsWith(".html")) {
      const id = decodeURIComponent(url.hash.slice(1));
      const targetHtml = pages.get(target) ?? await read(target);
      assert(targetHtml.includes('id="'+id+'"'),file+" broken anchor: "+raw);
    }
  }
}

for (const collection of ["posts","projects"]) {
  const contentDir=join(project,"src/content",collection);
  const sources=await readdir(contentDir,{recursive:true}).catch(()=>[]);
  const published=new Set();
  for (const file of sources.filter(f=>/\.mdx?$/.test(f))) {
    const source=await readFile(join(contentDir,file),"utf8");
    const fm=source.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1];
    assert(fm, "missing frontmatter: "+file);
    const data=parse(fm);
    const sourcePath="src/content/"+collection+"/"+file.replaceAll("\\","/");
    if (collection === 'projects') {
      const marker = 'data-project-source="' + encodeURIComponent(sourcePath) + '"';
      assert.equal(notes.includes(marker), !data.draft, sourcePath + ' inline project visibility mismatch');
      if (data.draft) continue;
      const route = 'projects/' + file.replace(/\.md$/, '') + '/index.html';
      assert(pages.get(route)?.includes('http-equiv="refresh"'), sourcePath + ' compatibility redirect missing');
      published.add(route);
      continue;
    }
    const matches=[...pages].filter(([,html])=>html.includes('name="content-source" content="'+encodeURIComponent(sourcePath)+'"'));
    assert.equal(matches.length,data.draft ? 0 : 1,sourcePath + (data.draft ? " must not publish a draft" : " has no generated detail page"));
    if (data.draft) continue;
    published.add(matches[0][0]);
    const [detailPath,html]=matches[0];
    const link="/"+detailPath.replace(/\/index.html$/,"");
    assert(pages.get(collection+"/index.html").includes('href="'+link+'"'),"listing missing "+link);
    assert(html.includes('href="/'+collection+'"'),"detail missing backlink");
    if (collection==="posts") {
      assert(html.includes('property="og:type" content="article"') && html.includes('"@type":"BlogPosting"'),"missing article metadata");
      assert(html.includes("data-pagefind-body"),"published post must have searchable body");
      assert(!html.includes('class="katex-error"'),"invalid KaTeX expression");
    }
  }
  const detailCount=[...pages.keys()].filter(file=>file.startsWith(collection+"/")&&file!==collection+"/index.html").length;
  assert.equal(detailCount,published.size,collection+" has unexpected or missing pages");
}
const robots=await read("robots.txt");
assert(robots.includes("Sitemap: "+new URL("sitemap-index.xml",canonical(home))),"robots sitemap is incorrect");
const css=(await Promise.all(files.filter(f=>f.endsWith(".css") && f.startsWith("_astro/")).map(read))).join("\n");
assert(css.includes("prefers-reduced-motion"),"reduced-motion support missing");
console.log("Passed: metadata, internal links, anchors, local assets, drafts, source-to-route coverage, noindex sitemap exclusion.");
