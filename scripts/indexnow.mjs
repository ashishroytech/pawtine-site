// IndexNow: tells Bing (and Yandex, Seznam, Naver…) which pages changed in this deploy.
//
//   node scripts/indexnow.mjs manifest   after `astro build`: writes dist/indexnow-manifest.json
//                                        (a hash of every page) so the next deploy can compare.
//   node scripts/indexnow.mjs diff       compares that with the manifest on the live site and
//                                        prints the changed URLs as an IndexNow request body.
//   node scripts/indexnow.mjs submit     same, then POSTs it to api.indexnow.org.
//
// In GitHub Actions the build job runs `manifest` + `diff` (before the new site is live), and the
// deploy job POSTs the body after deploy-pages finishes. See README › IndexNow.
import { createHash } from 'node:crypto';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { appendFileSync } from 'node:fs';
import path from 'node:path';

const consts = await readFile('src/consts.ts', 'utf8');
const SITE_URL = consts.match(/SITE_URL = '([^']+)'/)[1];
const KEY = consts.match(/INDEXNOW_KEY = '([^']+)'/)[1];
const host = new URL(SITE_URL).host;
const MANIFEST = 'indexnow-manifest.json';

async function pages(dir = 'dist') {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...(await pages(p)));
    else if (e.name === 'index.html' || e.name === 'llms.txt') out.push(p);
  }
  return out;
}

async function buildManifest() {
  const sitemap = await readFile('dist/sitemap.xml', 'utf8');
  const listed = new Set([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]));
  const manifest = {};
  for (const file of await pages()) {
    const rel = path.relative('dist', file).split(path.sep).join('/');
    const url = new URL(rel.replace(/index\.html$/, ''), `${SITE_URL}/`).href;
    if (!listed.has(url) && !url.endsWith('/llms.txt')) continue; // only indexable pages
    manifest[url] = createHash('sha256').update(await readFile(file)).digest('hex').slice(0, 16);
  }
  await writeFile(`dist/${MANIFEST}`, JSON.stringify(manifest, null, 1));
  return manifest;
}

async function diff() {
  const now = JSON.parse(await readFile(`dist/${MANIFEST}`, 'utf8'));
  let before = {};
  try {
    const res = await fetch(`${SITE_URL}/${MANIFEST}`, { headers: { 'cache-control': 'no-cache' } });
    if (res.ok) before = await res.json();
  } catch {
    // First deploy, or the site is down: treat every page as new.
  }
  const changed = Object.keys(now).filter((u) => before[u] !== now[u]);
  return changed.length
    ? { host, key: KEY, keyLocation: `${SITE_URL}/${KEY}.txt`, urlList: changed.slice(0, 10000) }
    : null;
}

const cmd = process.argv[2];
if (cmd === 'manifest') {
  const m = await buildManifest();
  console.log(`IndexNow manifest: ${Object.keys(m).length} pages`);
} else if (cmd === 'diff' || cmd === 'submit') {
  const body = await diff();
  console.log(body ? `IndexNow: ${body.urlList.length} changed page(s)\n${body.urlList.join('\n')}` : 'IndexNow: nothing changed');
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `body=${body ? JSON.stringify(body) : ''}\n`);
  if (cmd === 'submit' && body) {
    const res = await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify(body),
    });
    console.log(`IndexNow response: ${res.status}`);
  }
} else {
  console.log('usage: node scripts/indexnow.mjs manifest|diff|submit');
  process.exit(1);
}
