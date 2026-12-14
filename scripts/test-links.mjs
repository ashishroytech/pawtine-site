// Clicks every footer link on the built site and checks none lead to a 404, then checks that
// every internal link on every built page points at a file that exists.
//   npm run build && npx astro preview --port 4330 & node scripts/test-links.mjs http://localhost:4330
import { chromium } from 'playwright';
import { readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';

const BASE = process.argv[2] ?? 'http://localhost:4330';
const fails = [];
const browser = await chromium.launch({ channel: 'msedge' });
const page = await browser.newPage();

// Start from an inner page so "/#faq" is a real navigation, not an in-page jump.
const START = BASE + '/about/';
await page.goto(START);
const links = await page.$$eval('footer a', (as) => as.map((a) => ({ text: a.textContent.trim() || a.getAttribute('aria-label') || 'App Store button', href: a.getAttribute('href') })));
for (const [i, l] of links.entries()) {
  await page.goto(START);
  let status = null;
  page.on('response', function onRes(r) { if (r.request().isNavigationRequest() && r.request().frame() === page.mainFrame()) status = r.status(); });
  const opensNewTab = await page.locator('footer a').nth(i).getAttribute('target');
  await Promise.all([page.waitForLoadState('load'), page.locator('footer a').nth(i).click()]);
  await page.waitForLoadState('load');
  page.removeAllListeners('response');
  const title = await page.title();
  const ok = status !== null && status < 400 && !/404|not found/i.test(title);
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${l.text.padEnd(26)} ${status ?? '-'}  ${opensNewTab ? '(new tab!) ' : ''}${page.url()}`);
  if (!ok || opensNewTab) fails.push(l.text);
}

// The old paths still work
for (const p of ['/support', '/support/', '/privacy', '/terms/', '/blog/building-a-daily-routine-for-your-pet/']) {
  const res = await page.goto(BASE + p);
  await page.waitForURL((u) => !u.href.startsWith(BASE + p.replace(/\/$/, '')), { timeout: 15000 }).catch(() => {});
  await page.waitForLoadState('load');
  const ok = res && res.status() < 400 && !page.url().startsWith(BASE + p.replace(/\/$/, '')) && !/404|not found/i.test(await page.title());
  console.log(`${ok ? 'PASS' : 'FAIL'}  redirect ${p.padEnd(17)} → ${page.url()}`);
  if (!ok) fails.push(p);
}
await browser.close();

// Every internal link in dist resolves to a file
async function htmlFiles(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...(await htmlFiles(p)));
    else if (e.name.endsWith('.html')) out.push(p);
  }
  return out;
}
const exists = async (p) => !!(await stat(p).catch(() => null));
const broken = new Set();
let checked = 0;
for (const f of await htmlFiles('dist')) {
  const html = await readFile(f, 'utf8');
  for (const m of html.matchAll(/href="(\/[^"#?]*)/g)) {
    const u = decodeURI(m[1]);
    checked++;
    const target = path.join('dist', u);
    if (!(await exists(target)) && !(await exists(path.join(target, 'index.html'))) && !(await exists(target + '.html'))) broken.add(`${u} (in ${f})`);
  }
}
console.log(`Internal links checked: ${checked}, broken: ${broken.size}`);
for (const b of [...broken].slice(0, 20)) console.log(`FAIL  ${b}`);
if (broken.size) fails.push('internal links');
console.log(fails.length ? `\n${fails.length} failure(s)` : '\nAll links OK.');
process.exit(fails.length ? 1 : 0);
