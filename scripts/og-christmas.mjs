// Renders the Christmas page's social preview to public/images/og-christmas.jpg (1200×630).
//   node scripts/og-christmas.mjs
import { chromium } from 'playwright';
import { readFile } from 'node:fs/promises';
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


const logo = `data:image/png;base64,${(await readFile('public/images/logo.png')).toString('base64')}`;
const pill = (name, v, bg, fg) =>
  `<span class="p"><b>${name}</b><i style="background:${bg};color:${fg}">${v}</i></span>`;

const html = `<!doctype html><html><head>
<link href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,600;1,9..144,500&family=Nunito:wght@800;900&display=block" rel="stylesheet">
<style>
*{box-sizing:border-box;margin:0}
body{width:1200px;height:630px;overflow:hidden;font-family:Nunito;background:radial-gradient(700px 500px at 10% 0%,rgba(242,128,95,.5),rgba(242,128,95,0) 70%),#2A1E1B;color:#FFF1E8;position:relative}
.wrap{position:absolute;left:80px;top:70px;width:620px}
.e{display:inline-block;padding:9px 18px;border-radius:999px;background:#1F5A3C;color:#fff;font-weight:900;font-size:20px;letter-spacing:1px}
h1{font-family:Fraunces;font-weight:600;font-size:62px;line-height:1.04;margin:24px 0 18px;color:#fff;letter-spacing:-1px}
h1 em{font-weight:500;color:#F2805F}
.s{font-size:26px;font-weight:800;color:#E9CFC3}
.plate{position:absolute;right:-60px;top:130px;width:380px;height:380px;border-radius:50%;background:#fff;box-shadow:inset 0 0 0 16px #F6E3D8,inset 0 0 0 19px #E8C9BC,0 40px 60px rgba(0,0,0,.45)}
.list{position:absolute;right:150px;top:165px;display:flex;flex-direction:column;gap:16px;align-items:flex-end}
.p{display:inline-flex;align-items:center;gap:12px;padding:10px 12px 10px 22px;border-radius:999px;background:#FFF6EF;box-shadow:0 14px 28px rgba(0,0,0,.3);font-size:26px;color:#3B2A26}
.p i{font-style:normal;padding:6px 14px;border-radius:999px;font-weight:900;font-size:20px}
.f{position:absolute;left:80px;bottom:56px;display:flex;align-items:center;gap:12px;font-weight:900;font-size:26px;color:#fff}
.f img{width:44px;height:44px;border-radius:12px}
.f span{color:#FFD3C2;font-weight:800;font-size:22px;margin-left:12px}
.sp{position:absolute;color:#F2805F}
</style></head><body>
<svg class="sp" style="left:1100px;top:40px" width="50" height="50" viewBox="0 0 24 24"><path fill="#F2805F" d="M12 0q0 12 12 12q-12 0-12 12q0-12-12-12q12 0 12-12z"/></svg>
<div class="wrap"><span class="e">✦ CHRISTMAS PLATE CHECKER</span>
<h1>Is your Christmas food <em>safe for your pet?</em></h1>
<p class="s">Tap what’s on the table. See what to keep off your dog or cat’s plate.</p></div>
<div class="plate"></div>
<div class="list">${['Ham', 'Grapes', 'Prawns', 'Chocolate'].map((n) => pill(n, '?', '#F6E3D8', '#B93F2A')).join('')}</div>
<div class="f"><img src="${logo}" alt="">Pawtine<span>getpawtine.com</span></div>
</body></html>`;

const browser = await chromium.launch({ channel: 'msedge' });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(html, { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);
{
  const OUT_FILE = 'public/images/og-christmas.jpg';
  const png = await page.screenshot({ type: 'png' });
  // Encode with sharp, which writes no metadata (no EXIF, XMP or colour profile), then make sure.
  await sharp(png).jpeg({ quality: 86, mozjpeg: true }).toFile(OUT_FILE);
  assertNoMetadata(await readFile(OUT_FILE), OUT_FILE);
}
await browser.close();
console.log('✓ public/images/og-christmas.jpg (no metadata)');
