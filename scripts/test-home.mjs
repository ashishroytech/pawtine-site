// Clicks through the homepage's interactive parts and checks the results.
import { chromium } from 'playwright';
const base = process.argv[2] ?? 'http://localhost:4330';
const browser = await chromium.launch({ channel: 'msedge' });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
await page.goto(base + '/', { waitUntil: 'networkidle' });
const ok = (name, cond) => console.log(cond ? 'PASS' : 'FAIL', name);
const text = (sel) => page.locator(sel).first().innerText();

// 1 + 2: rotator and hero phone
const w0 = await text('#hero-word'); const h0 = await text('#hf-name');
await page.waitForTimeout(2400);
ok(`word rotates (${w0} -> ${await text('#hero-word')})`, (await text('#hero-word')) === 'dog');
ok(`hero phone cycles (${h0} -> ${await text('#hf-name')})`, (await text('#hf-name')).startsWith('Banana') && (await text('#hf-verdict')) === (await page.evaluate(() => JSON.parse(document.getElementById('home-data').textContent).hero[1].verdict)));
ok('hero banana svg visible', await page.locator('[data-hero-food="banana"]').isVisible());

// 3: scanner steps
await page.click('[data-step="2"]');
ok('step 3 panel shown', await page.locator('[data-step-panel="2"]').isVisible() && !(await page.locator('[data-step-panel="0"]').isVisible()));
ok('step 3 aria-pressed', (await page.getAttribute('[data-step="2"]', 'aria-pressed')) === 'true' && (await page.getAttribute('[data-step="0"]', 'aria-pressed')) === 'false');

// 4: checker
await page.click('[data-species="cat"]'); await page.click('[data-food="banana"]');
ok(`checker cat+banana (${await text('#sel-name')}, ${await text('#sel-species')}, ${await text('#sel-verdict')})`,
  (await text('#sel-name')) === 'Banana' && (await text('#sel-species')) === 'cat' && (await text('#sel-verdict')) === 'CAREFUL');
const meter = await page.$$eval('#sel-meter span', (s) => s.map((x) => getComputedStyle(x).backgroundColor));
ok(`meter 2 of 3 (${meter.join(' | ')})`, meter[0] === meter[1] && meter[1] !== meter[2]);
ok('chip aria-pressed', (await page.getAttribute('[data-food="banana"]', 'aria-pressed')) === 'true' && (await page.getAttribute('[data-species="cat"]', 'aria-pressed')) === 'true');

// 5: Milo's day
for (const k of ['b', 'w', 'f']) await page.click(`[data-task="${k}"]`);
ok(`3 of 4 (${await text('#done-count')}), done msg hidden`, (await text('#done-count')) === '3' && !(await page.locator('#all-done').isVisible()));
await page.click('[data-task="d"]');
ok('all done message', await page.locator('#all-done').isVisible());
ok('bar 100%', (await page.$eval('#day-bar', (e) => e.style.width)) === '100%');
await page.click('[data-task="d"]');
ok('untick -> 3, message hidden', (await text('#done-count')) === '3' && !(await page.locator('#all-done').isVisible()));
await page.click('#reset-day');
ok('reset -> 0', (await text('#done-count')) === '0' && (await page.getAttribute('[data-task="b"]', 'aria-pressed')) === 'false');

// 6: tabs
await page.click('[data-tab="health"]');
ok('health tab shows 6 cards', (await page.locator('[data-tab-panel="health"] > div').count()) === 6 && await page.locator('[data-tab-panel="health"]').isVisible() && !(await page.locator('[data-tab-panel="care"]').isVisible()));
ok('tab aria-pressed', (await page.getAttribute('[data-tab="health"]', 'aria-pressed')) === 'true');

// links
const hrefs = await page.$$eval('a', (as) => as.map((a) => a.getAttribute('href')));
ok('no "#" links', !hrefs.includes('#'));
ok('App Store links', hrefs.filter((h) => h?.startsWith('https://apps.apple.com/app/pawtine/id6821198257')).length >= 4);

// touch targets
const small = await page.$$eval('a, button', (els) => els.filter((e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e);
  const h = r.height + Math.max(0, -parseFloat(cs.marginTop)) + Math.max(0, -parseFloat(cs.marginBottom));
  return r.width > 0 && (h < 44 || r.width < 44) && !e.classList.contains('skip'); }).map((e) => `${e.tagName} "${e.textContent.trim().slice(0, 30)}" ${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)}`));
ok(`touch targets >= 44px ${small.length ? JSON.stringify(small) : ''}`, small.length === 0);

// reduced motion
const rm = await browser.newPage({ reducedMotion: 'reduce' });
await rm.goto(base + '/');
const anims = await rm.$$eval('.float1, .float2, .float3, .ribbon, .scan, .scan3', (els) => els.map((e) => getComputedStyle(e).animationName));
ok(`reduced motion stops animations (${[...new Set(anims)].join(',')})`, anims.every((a) => a === 'none'));
ok(`no JS errors ${errors.join('; ')}`, errors.length === 0);
await browser.close();
