// Screenshots the running site at 1440px and 390px and builds side-by-side images
// (reference left, ours right) for visual comparison.
// Usage: node scripts/compare.mjs <baseUrl> <outDir>
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';

const [base = 'http://localhost:4330', out = '.'] = process.argv.slice(2);
const REF = 'design-reference/pawtine-website-design/design-reference';
const browser = await chromium.launch({ channel: 'msedge' });

async function shoot(width, file) {
  const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 30)); } scrollTo(0, 0); });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(700); // let .pop finish, before the 2.2s word timer
  await page.screenshot({ path: file, fullPage: true });
  const h = await page.evaluate(() => document.documentElement.scrollHeight);
  await page.close();
  return h;
}

async function sideBySide(refFile, oursFile, width, slice, prefix, scale) {
  const ref = readFileSync(refFile), ours = readFileSync(oursFile);
  const hRef = ref.readUInt32BE(20), hOurs = ours.readUInt32BE(20);
  const H = Math.max(hRef, hOurs);
  const page = await browser.newPage({ viewport: { width: Math.round(width * 2 * scale + 10), height: Math.round(slice * scale) } });
  await page.setContent(`<body style="margin:0;background:#888;display:flex;gap:10px;align-items:flex-start">
    <img src="data:image/png;base64,${ref.toString('base64')}" style="width:${width * scale}px">
    <img src="data:image/png;base64,${ours.toString('base64')}" style="width:${width * scale}px"></body>`);
  await page.waitForTimeout(500);
  let n = 0;
  for (let y = 0; y < H * scale; y += slice * scale) {
    await page.screenshot({ path: `${prefix}-${String(n++).padStart(2, '0')}.png`, fullPage: true,
      clip: { x: 0, y, width: Math.round(width * 2 * scale + 10), height: Math.round(Math.min(slice * scale, H * scale - y)) } });
  }
  await page.close();
  return { hRef, hOurs, slices: n };
}

const hd = await shoot(1440, `${out}/ours-desktop.png`);
const hm = await shoot(390, `${out}/ours-mobile.png`);
console.log('page heights: desktop', hd, 'mobile', hm);
console.log('desktop', await sideBySide(`${REF}/pawtine-site-desktop.png`, `${out}/ours-desktop.png`, 1440, 1000, `${out}/cmp-d`, 0.5));
console.log('mobile', await sideBySide(`${REF}/pawtine-site-mobile.png`, `${out}/ours-mobile.png`, 390, 1300, `${out}/cmp-m`, 1));
await browser.close();
