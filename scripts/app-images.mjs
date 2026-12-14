// Makes web-sized copies of the app images in assets/app-screens/ → public/images/app/.
// Run after adding or replacing a screenshot:  npm run images
import sharp from 'sharp';
import { mkdir, readdir } from 'node:fs/promises';
import path from 'node:path';

const SRC = 'assets/app-screens';
const OUT = 'public/images/app';
await mkdir(OUT, { recursive: true });

for (const file of await readdir(SRC)) {
  if (!file.endsWith('.png')) continue;
  const name = path.basename(file, '.png');
  const input = path.join(SRC, file);

  if (name === 'banner-wide') {
    // Social preview (Open Graph / X / iMessage): 1200×630, cropped from the centre.
    await sharp(input).resize(1200, 630, { fit: 'cover', position: 'centre' }).jpeg({ quality: 84, mozjpeg: true }).toFile(path.join(OUT, '../og-image.jpg'));
    await sharp(input).resize({ width: 1600 }).webp({ quality: 80 }).toFile(path.join(OUT, `${name}.webp`));
  } else if (name === 'banner-square') {
    await sharp(input).resize({ width: 1400 }).webp({ quality: 80 }).toFile(path.join(OUT, `${name}.webp`));
  } else {
    // Phone screenshots (1320×2868): two widths for srcset.
    for (const w of [400, 800]) {
      await sharp(input).resize({ width: w }).webp({ quality: w === 400 ? 82 : 78 }).toFile(path.join(OUT, `${name}-${w}.webp`));
    }
  }
  console.log('✓', name);
}

// Homepage photo: WebP copy at its original size, kept in assets/ (the homepage imports it, so Astro bundles it).
for (const name of ['milo-story']) {
  await sharp(`assets/${name}.jpg`).webp({ quality: 80 }).toFile(`assets/${name}.webp`);
  console.log('✓', name);
}
// Small round avatar of Milo used in the floating cards (shown at 52px, 2x for retina).
await sharp('assets/milo-story.jpg').resize(104, 104, { fit: 'cover', position: 'attention' }).webp({ quality: 80 }).toFile('public/images/milo-avatar.webp');
console.log('✓ milo-avatar');
// The barcode card on the homepage: just the phone screen, cut from the Barcode Scanner screenshot.
await sharp('assets/app-screens/barcode.png').extract({ left: 212, top: 792, width: 896, height: 2002 }).resize({ width: 440 }).webp({ quality: 82 }).toFile('public/images/barcode-screen.webp');
console.log('✓ barcode-screen');
