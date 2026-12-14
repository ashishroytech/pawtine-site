// Usage: node scripts/slice.mjs <png> <outPrefix> <width> <sliceHeight>
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
const [png, out, w, h] = process.argv.slice(2);
const buf = readFileSync(png);
const W = buf.readUInt32BE(16), H = buf.readUInt32BE(20);
void w;
const browser = await chromium.launch({ channel: 'msedge' });
const page = await browser.newPage({ viewport: { width: W, height: Number(h) } });
await page.setContent(`<body style="margin:0"><img id=i src="data:image/png;base64,${buf.toString('base64')}" style="display:block;width:${W}px"></body>`);
await page.waitForFunction(() => document.getElementById('i').complete);
let n = 0;
for (let y = 0; y < H; y += Number(h)) {
  await page.screenshot({ path: `${out}-${String(n++).padStart(2, '0')}.png`, clip: { x: 0, y, width: W, height: Math.min(Number(h), H - y) }, fullPage: true });
}
console.log(n, 'slices');
await browser.close();
