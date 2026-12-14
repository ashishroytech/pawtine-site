// Screenshots one page at 1440px and 390px wide (uses installed Microsoft Edge).
//   node scripts/shot.mjs <url> <outPrefix> [cssSelector]
// With a selector, only that element is captured; otherwise the full page.
import { chromium } from 'playwright';

const [url, out, selector] = process.argv.slice(2);
if (!url || !out) throw new Error('usage: node scripts/shot.mjs <url> <outPrefix> [cssSelector]');

const browser = await chromium.launch({ channel: 'msedge' });
for (const [w, h] of [[1440, 900], [390, 844]]) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(url, { waitUntil: 'networkidle' });
  // Scroll through so lazy images load.
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); }
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(700);
  const file = `${out}-${w}.png`;
  if (selector) await page.locator(selector).first().screenshot({ path: file });
  else await page.screenshot({ path: file, fullPage: true });
  console.log(file, errors.length ? `JS errors: ${errors.join(' | ')}` : 'no JS errors');
  await page.close();
}
await browser.close();
