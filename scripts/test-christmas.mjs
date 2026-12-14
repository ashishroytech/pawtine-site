// Checks the Christmas plate checker in a real browser (installed Edge).
//   node scripts/test-christmas.mjs [baseUrl]
// Fake verdicts are injected INTO THE TEST PAGE ONLY, to exercise the result states;
// they are not real data and never touch foods.json.
import { chromium } from 'playwright';

const base = process.argv[2] ?? 'http://localhost:4321';
const browser = await chromium.launch({ channel: 'msedge' });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, acceptDownloads: true });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.route('**/christmas-pet-safety/**', async (route) => {
  const res = await route.fetch();
  let html = await res.text();
  html = html.replace(/(<script type="application\/json" id="xmas-data">)(.*?)(<\/script>)/s, (_, a, json, c) => {
    const d = JSON.parse(json);
    const fake = (v) => ({ name: 'TEST', dog: [v, 'Test reason.'], cat: [v, 'Test reason.'], url: { dog: '#', cat: '#' }, sources: [{ name: 'Test source' }] });
    d.foods.find((f) => f.key === 'grapes').food = fake('DANGEROUS');
    d.foods.find((f) => f.key === 'ham').food = fake('CAREFUL');
    d.foods.find((f) => f.key === 'prawns').food = fake('SAFE');
    d.foods.find((f) => f.key === 'gravy').food = fake('SAFE');
    return a + JSON.stringify(d) + c;
  });
  await route.fulfill({ response: res, body: html, headers: { ...res.headers(), 'content-type': 'text/html' } });
});

let pass = 0, fail = 0;
const ok = (name, cond) => { console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}`); if (cond) pass++; else fail++; };

await page.goto(`${base}/christmas-pet-safety/`, { waitUntil: 'networkidle' });
ok('danger box hidden at start', await page.locator('#danger-box').isHidden());
ok('unreviewed foods hidden (pavlova, trifle)', (await page.locator('[data-food="pavlova"], [data-food="trifle"]').count()) === 0 && !(await page.textContent('main')).includes('Not checked'));
await page.click('[data-food="grapes"]');
await page.click('[data-food="ham"]');
await page.click('[data-food="prawns"]');
await page.click('[data-food="gravy"]');
ok('aria-pressed on tapped food', (await page.getAttribute('[data-food="grapes"]', 'aria-pressed')) === 'true');
ok('danger box visible with a DANGEROUS food', await page.locator('#danger-box').isVisible());
ok('helpline tel link', (await page.getAttribute('.xmas-call', 'href')) === 'tel:+611300869738');
await page.fill('#pet-name', 'Milo');
ok('summary uses name', (await page.textContent('#plate-summary')) === '1 thing to keep off Milo’s plate');
const pills = await page.locator('#plate-list .verdict').allTextContents();
ok('rows sorted by severity', JSON.stringify(pills) === JSON.stringify(['DANGEROUS', 'CAREFUL', 'SAFE', 'SAFE']));
ok('extra source listed', (await page.textContent('#source-list')).includes('Test source'));
ok('URL holds state', page.url().includes('foods=grapes%2Cham%2Cprawns%2Cgravy') && page.url().includes('name=Milo'));
await page.click('[data-species="cat"]');
ok('species toggle', (await page.getAttribute('[data-species="cat"]', 'aria-pressed')) === 'true');
await page.click('[data-food="grapes"]');
ok('danger box hides when danger removed', await page.locator('#danger-box').isHidden());
const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#card-download')]);
const path = await dl.path();
const { default: sharp } = await import('sharp');
const meta = await sharp(path).metadata();
ok(`card PNG is 1080×1350 (${meta.width}×${meta.height})`, meta.width === 1080 && meta.height === 1350 && meta.format === 'png');
await page.locator('#card-preview').scrollIntoViewIfNeeded(); await page.waitForFunction(() => document.getElementById('card-preview').src.startsWith('blob:'));
ok('preview image rendered', (await page.getAttribute('#card-preview', 'src')).startsWith('blob:'));
const small = await page.$$eval('button, a', (els) => els.filter((e) => e.offsetParent && !e.closest('.crumbs, footer, .prose, p, li, .skip, [data-app-id]')).map((e) => e.getBoundingClientRect()).filter((r) => r.height < 44 || r.width < 44).length);
ok('touch targets ≥ 44px', small === 0);
ok('no JS errors', errors.length === 0);
const cookies = await ctx.cookies();
ok('no cookies set', cookies.length === 0);
console.log(`\n${pass} passed, ${fail} failed`);
await browser.close();
process.exit(fail ? 1 : 0);
