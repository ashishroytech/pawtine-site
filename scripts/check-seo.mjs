// Technical SEO checks on the built site (run after `npm run build`):
//   node scripts/check-seo.mjs
// Checks every page in dist/: title and description length and uniqueness, canonical, Open Graph
// and Twitter tags, Smart App Banner, App Store link, JSON-LD (parses + required fields), images
// with width/height, sitemap ↔ pages, robots.txt, and food-page links.
import { readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';

const consts = await readFile('src/consts.ts', 'utf8');
const SITE = consts.match(/SITE_URL = '([^']+)'/)[1];
const KEY = consts.match(/INDEXNOW_KEY = '([^']+)'/)[1];
const problems = [];
const warn = [];
const bad = (page, msg) => problems.push(`${page}: ${msg}`);

async function htmlFiles(dir = 'dist') {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...(await htmlFiles(p)));
    else if (e.name.endsWith('.html')) out.push(p);
  }
  return out;
}
const attr = (html, re) => html.match(re)?.[1]?.replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"');
const meta = (html, key) =>
  attr(html, new RegExp(`<meta[^>]+(?:name|property)="${key}"[^>]+content="([^"]*)"`)) ??
  attr(html, new RegExp(`<meta[^>]+content="([^"]*)"[^>]+(?:name|property)="${key}"`));

const pages = [];
const redirects = [];
for (const file of await htmlFiles()) {
  const rel = '/' + path.relative('dist', file).split(path.sep).join('/').replace(/index\.html$/, '');
  if (rel === '/404.html') continue;
  const html = await readFile(file, 'utf8');
  // Redirect stubs from astro.config.ts (redirects): checked separately, not as pages.
  const to = attr(html, /<meta http-equiv="refresh" content="\d+;url=([^"]+)"/);
  if (to) redirects.push({ rel, to });
  else pages.push({ rel, html });
}

const titles = new Map();
const descs = new Map();
const required = {
  Organization: ['name', 'url', 'logo'],
  WebSite: ['name', 'url'],
  MobileApplication: ['name', 'operatingSystem', 'applicationCategory', 'offers', 'downloadUrl'],
  FAQPage: ['mainEntity'],
  BreadcrumbList: ['itemListElement'],
  BlogPosting: ['headline', 'datePublished'],
  Article: ['headline', 'description', 'datePublished', 'dateModified', 'author', 'publisher', 'image'],
  AboutPage: ['name'],
  CollectionPage: ['name', 'mainEntity'],
  WebPage: ['name'],
  ItemList: ['itemListElement'],
};

for (const { rel, html } of pages) {
  const noindex = /<meta name="robots" content="noindex"/.test(html);
  const title = attr(html, /<title>([^<]*)<\/title>/) ?? '';
  const desc = meta(html, 'description') ?? '';
  if (!title) bad(rel, 'no <title>');
  if (title.length > 60) bad(rel, `title is ${title.length} chars (max 60): ${title}`);
  if (!desc) bad(rel, 'no meta description');
  if (desc.length > 155) bad(rel, `description is ${desc.length} chars (max 155)`);
  if (!noindex) {
    if (titles.has(title)) bad(rel, `title duplicates ${titles.get(title)}`);
    if (descs.has(desc)) bad(rel, `description duplicates ${descs.get(desc)}`);
    titles.set(title, rel);
    descs.set(desc, rel);
  }
  const canonical = attr(html, /<link rel="canonical" href="([^"]+)"/);
  if (canonical !== new URL(rel, SITE).href) bad(rel, `canonical is ${canonical}`);
  for (const k of ['og:title', 'og:description', 'og:url', 'og:image', 'og:image:width', 'og:image:alt', 'twitter:card', 'twitter:image']) {
    if (!meta(html, k)) bad(rel, `missing ${k}`);
  }
  if (meta(html, 'twitter:card') !== 'summary_large_image') bad(rel, 'twitter:card is not summary_large_image');
  const ogImg = meta(html, 'og:image');
  if (ogImg) {
    const local = path.join('dist', new URL(ogImg).pathname);
    if (!(await stat(local).catch(() => null))) bad(rel, `og:image file missing: ${local}`);
  }
  if (!/name="apple-itunes-app" content="app-id=\d+"/.test(html)) bad(rel, 'no Smart App Banner');
  if (!/href="https:\/\/apps\.apple\.com\/app\/pawtine/.test(html)) bad(rel, 'no App Store link');
  for (const img of html.match(/<img\b[^>]*>/g) ?? []) {
    if (!/\swidth="\d+"/.test(img) || !/\sheight="\d+"/.test(img)) bad(rel, `img without width/height: ${img.slice(0, 80)}`);
    if (!/\salt="/.test(img)) bad(rel, `img without alt: ${img.slice(0, 80)}`);
    const src = attr(img, /\ssrc="([^"]+)"/);
    if (src?.startsWith('/images/') && !/\.(webp|avif|svg)$/.test(src) && !/logo\.png$/.test(src)) warn.push(`${rel}: not WebP/AVIF: ${src}`);
  }
  if (/fonts\.googleapis\.com/.test(html)) bad(rel, 'still loads Google Fonts CSS');
  if (!/rel="preload" href="\/fonts\/nunito-latin\.woff2"/.test(html)) bad(rel, 'fonts not preloaded');

  // JSON-LD
  const types = [];
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    let data;
    try {
      data = JSON.parse(m[1]);
    } catch (e) {
      bad(rel, `JSON-LD does not parse: ${e.message}`);
      continue;
    }
    if (data['@context'] !== 'https://schema.org') bad(rel, `JSON-LD without schema.org @context (${data['@type']})`);
    types.push(data['@type']);
    for (const f of required[data['@type']] ?? []) if (data[f] == null) bad(rel, `${data['@type']} missing ${f}`);
    if (data['@type'] === 'FAQPage') {
      if (!data.mainEntity.length) bad(rel, 'FAQPage has no questions');
      for (const q of data.mainEntity) if (!q.name || !q.acceptedAnswer?.text) bad(rel, 'FAQPage question without name/answer');
    }
    if (data['@type'] === 'BreadcrumbList') {
      data.itemListElement.forEach((it, i) => {
        if (it.position !== i + 1 || !it.name || !/^https:\/\//.test(it.item)) bad(rel, `BreadcrumbList item ${i + 1} is malformed`);
      });
      const last = data.itemListElement.at(-1)?.item;
      if (last !== new URL(rel, SITE).href) bad(rel, `breadcrumb ends at ${last}`);
    }
    if (data['@type'] === 'Organization' && !(data.sameAs ?? []).some((u) => u.includes('apps.apple.com'))) bad(rel, 'Organization.sameAs lacks App Store');
  }
  if (!types.includes('Organization')) bad(rel, 'no Organization JSON-LD');
  if (rel === '/' && !types.includes('MobileApplication')) bad(rel, 'home page lacks MobileApplication');
  if (rel !== '/' && !types.includes('BreadcrumbList')) bad(rel, 'no BreadcrumbList');
  const isFood = /^\/can-(dogs|cats)-eat\/[^/]+\/$/.test(rel);
  if ((isFood || rel === '/christmas-pet-safety/') && !types.includes('FAQPage')) bad(rel, 'no FAQPage');
  const isPost = /^\/blog\/[^/]+\/$/.test(rel);
  if (isPost) {
    if (!types.includes('Article')) bad(rel, 'no Article JSON-LD');
    if (!/<div class="cta-band">[\s\S]*apps\.apple\.com\/app\/pawtine\/id\d+/.test(html)) bad(rel, 'no App Store button at the end');
    if (!/aria-labelledby="related-title"/.test(html)) bad(rel, 'no Related posts');
    if (!meta(html, 'og:image')?.includes('/images/og/blog/')) bad(rel, 'no post share image (npm run og:blog)');
    if (/<a href="\/christmas-pet-safety"/.test(html)) bad(rel, 'links /christmas-pet-safety without the trailing slash');
  }

  if (isFood) {
    const text = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    const answer = attr(html, /<p class="answer">([^<]*)/)?.trim() ?? '';
    if (!/^(Yes|No|Only with care)[,:] /.test(answer)) bad(rel, `first sentence is not a direct answer: "${answer}"`);
    if (!/<h2>Sources<\/h2>/.test(html)) bad(rel, 'no Sources section');
    if (!/Last reviewed:/.test(text)) warn.push(`${rel}: no "Last reviewed" (add last_reviewed in foods.json)`);
    if (!html.includes('href="/christmas-pet-safety/"')) bad(rel, 'no link to the Christmas checker');
    const hubPath = rel.startsWith('/can-dogs-eat/') ? '/can-dogs-eat/' : '/can-cats-eat/';
    if (!html.includes(`href="${hubPath}"`)) bad(rel, `no link to the species hub ${hubPath}`);
    if (!/<table>[\s\S]*Verdict/.test(html)) bad(rel, 'no quick-facts table');
    const related = (html.match(/<ul class="related">([\s\S]*?)<\/ul>/)?.[1].match(/<a /g) ?? []).length - 1;
    const foodCount = pages.filter((p) => /^\/can-dogs-eat\/[^/]+\/$/.test(p.rel)).length;
    if (related < Math.min(3, foodCount - 1)) bad(rel, `only ${related} related food links`);
  }
}

// Sitemap ↔ pages
const sitemap = await readFile('dist/sitemap.xml', 'utf8');
const listed = new Set([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]));
for (const u of listed) if (!pages.some((p) => new URL(p.rel, SITE).href === u)) problems.push(`sitemap lists a page that doesn't exist: ${u}`);
for (const p of pages) {
  const noindex = /<meta name="robots" content="noindex"/.test(p.html);
  if (!noindex && !listed.has(new URL(p.rel, SITE).href)) problems.push(`page missing from sitemap: ${p.rel}`);
}
// Redirect stubs never in the sitemap; legal paths go to the legal site
for (const r of redirects) if (listed.has(new URL(r.rel, SITE).href)) problems.push(`sitemap lists redirect ${r.rel}`);
for (const p of ['/support/', '/privacy/', '/terms/']) {
  const r = redirects.find((x) => x.rel === p);
  if (!r?.to.startsWith('https://ashishroytech.github.io/pawtine-legal/')) problems.push(`${p} doesn't redirect to the legal site`);
}
// Species hubs link every food page of their species
for (const sp of ['dogs', 'cats']) {
  const hub = pages.find((p) => p.rel === `/can-${sp}-eat/`);
  if (!hub) { problems.push(`missing species hub /can-${sp}-eat/`); continue; }
  const re = new RegExp(`^/can-${sp}-eat/[^/]+/$`);
  for (const p of pages) if (re.test(p.rel) && !hub.html.includes(`href="${p.rel}"`)) problems.push(`/can-${sp}-eat/ doesn't link ${p.rel}`);
}
// Food pages linked from the index
const index = pages.find((p) => p.rel === '/can-my-pet-eat/')?.html ?? '';
for (const p of pages) if (/^\/can-(dogs|cats)-eat\/[^/]+\/$/.test(p.rel) && !index.includes(`href="${p.rel}"`)) problems.push(`/can-my-pet-eat/ doesn't link ${p.rel}`);

// robots.txt, llms.txt, IndexNow key
const robots = await readFile('dist/robots.txt', 'utf8');
for (const bot of ['Googlebot', 'Bingbot', 'GPTBot', 'OAI-SearchBot', 'ClaudeBot', 'PerplexityBot']) {
  if (!new RegExp(`User-agent: ${bot}\\nAllow: /`).test(robots)) problems.push(`robots.txt doesn't allow ${bot}`);
}
if (/Disallow: \/\s/.test(robots)) problems.push('robots.txt disallows something');
if (!robots.includes(`Sitemap: ${SITE}/sitemap.xml`)) problems.push('robots.txt has no Sitemap line');
if (!(await stat('dist/llms.txt').catch(() => null))) problems.push('no /llms.txt');
if ((await readFile(`dist/${KEY}.txt`, 'utf8').catch(() => '')).trim() !== KEY) problems.push('IndexNow key file missing or wrong');
const cname = (await readFile('dist/CNAME', 'utf8')).trim();
if (`https://${cname}` !== SITE) problems.push(`CNAME (${cname}) doesn't match SITE_URL (${SITE})`);

console.log(`Checked ${pages.length} pages, ${redirects.length} redirects, ${listed.size} sitemap URLs.`);
for (const w of warn) console.log(`WARN  ${w}`);
for (const p of problems) console.log(`FAIL  ${p}`);
console.log(problems.length ? `\n${problems.length} problem(s)` : '\nAll SEO checks passed.');
process.exit(problems.length ? 1 : 0);
