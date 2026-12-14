// Renders a 1200×630 share image for every blog post to public/images/og/blog/<slug>.jpg:
// a simple branded card with the post title. Run after adding or renaming a post:
//   npm run og:blog
// (The build warns about any post without one and falls back to the site image.)
import { chromium } from 'playwright';
import { readFile, readdir, mkdir } from 'node:fs/promises';
import sharp from 'sharp';

/** Fails if a JPEG carries any metadata segment (APP1–APP15 or a comment). */
function assertNoMetadata(buf, file) {
  for (let i = 2; i < buf.length - 4 && buf[i] === 0xff; ) {
    const m = buf[i + 1];
    if (m === 0xda) return;
    if ((m >= 0xe1 && m <= 0xef) || m === 0xfe) throw new Error(`${file} still has metadata (marker 0x${m.toString(16)})`);
    i += 2 + buf.readUInt16BE(i + 2);
  }
}


const DIR = 'src/content/blog';
const OUT = 'public/images/og/blog';
const b64 = async (p) => (await readFile(p)).toString('base64');
const logo = `data:image/png;base64,${await b64('public/images/logo.png')}`;
const fraunces = `data:font/woff2;base64,${await b64('public/fonts/fraunces-latin.woff2')}`;
const nunito = `data:font/woff2;base64,${await b64('public/fonts/nunito-latin.woff2')}`;
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

const posts = [];
for (const f of (await readdir(DIR)).filter((f) => f.endsWith('.md'))) {
  const src = await readFile(`${DIR}/${f}`, 'utf8');
  const fm = src.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? '';
  const field = (k) => fm.match(new RegExp(`^${k}:\\s*(.*)$`, 'm'))?.[1]?.trim().replace(/^["']|["']$/g, '');
  const tags = (field('tags') ?? '').replace(/[[\]]/g, '').split(',').map((t) => t.trim()).filter(Boolean);
  posts.push({ slug: f.replace(/\.md$/, ''), title: field('title') ?? f, tag: tags[0] });
}

const html = ({ title, tag }) => {
  const size = title.length > 70 ? 54 : title.length > 50 ? 62 : 72;
  const eyebrow = tag === 'christmas' || tag === 'new-year' ? '✦ CHRISTMAS &amp; NEW YEAR' : 'PAWTINE BLOG';
  return `<!doctype html><html><head><style>
@font-face{font-family:Fraunces;src:url(${fraunces}) format('woff2');font-weight:100 900}
@font-face{font-family:Nunito;src:url(${nunito}) format('woff2');font-weight:200 1000}
*{box-sizing:border-box;margin:0}
body{width:1200px;height:630px;overflow:hidden;font-family:Nunito;color:#FFF1E8;position:relative;
background:radial-gradient(760px 520px at 8% 0%,rgba(242,128,95,.48),rgba(242,128,95,0) 70%),radial-gradient(520px 420px at 100% 100%,rgba(201,69,46,.35),rgba(201,69,46,0) 70%),#2A1E1B}
.wrap{position:absolute;left:84px;right:150px;top:78px}
.e{display:inline-block;padding:9px 18px;border-radius:999px;background:${eyebrow === 'PAWTINE BLOG' ? '#C94E36' : '#1F5A3C'};color:#fff;font-weight:900;font-size:20px;letter-spacing:1.4px}
h1{font-family:Fraunces;font-weight:600;font-size:${size}px;line-height:1.06;margin-top:30px;color:#fff;letter-spacing:-1px;text-wrap:balance}
.f{position:absolute;left:84px;bottom:60px;display:flex;align-items:center;gap:14px;font-weight:900;font-size:28px;color:#fff}
.f img{width:48px;height:48px;border-radius:13px}
.f span{color:#FFD3C2;font-weight:800;font-size:23px;margin-left:10px}
.paw{position:absolute;right:70px;bottom:46px;opacity:.9}
</style></head><body>
<div class="wrap"><span class="e">${eyebrow}</span><h1>${esc(title)}</h1></div>
<div class="f"><img src="${logo}" alt="">Pawtine<span>getpawtine.com</span></div>
<svg class="paw" width="120" height="120" viewBox="0 0 24 24" fill="#F2805F"><circle cx="5" cy="9" r="2.2"/><circle cx="9.2" cy="5" r="2.3"/><circle cx="14.8" cy="5" r="2.3"/><circle cx="19" cy="9" r="2.2"/><path d="M12 10.5c-3.4 0-6.5 4.6-6.5 7.2 0 1.9 1.5 2.8 3.2 2.8 1.4 0 2.2-.7 3.3-.7s1.9.7 3.3.7c1.7 0 3.2-.9 3.2-2.8 0-2.6-3.1-7.2-6.5-7.2z"/></svg>
</body></html>`;
};

await mkdir(OUT, { recursive: true });
const browser = await chromium.launch({ channel: 'msedge' });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
for (const p of posts) {
  await page.setContent(html(p), { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  const file = `${OUT}/${p.slug}.jpg`;
  const png = await page.screenshot({ type: 'png' });
  // Encode with sharp, which writes no metadata (no EXIF, XMP or colour profile), then make sure.
  await sharp(png).jpeg({ quality: 84, mozjpeg: true }).toFile(file);
  assertNoMetadata(await readFile(file), file);
  console.log(`✓ ${file} (no metadata)`);
}
await browser.close();
