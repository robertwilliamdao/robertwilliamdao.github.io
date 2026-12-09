/*
  Makes the WebP copy that the page loads for every photo in public/images. The PNG exports stay as
  they are; run this again after a PNG is added or replaced, or the page keeps the old picture.

    npm run images

  Quality 0.9 (about 85% smaller than the PNG, no visible difference). The conversion is done by
  Chromium through Playwright, so there is nothing else to install.

  public/images/inspect is left alone: its dot maps are read pixel by pixel (one pixel = one dot), so
  they must stay lossless PNG, and its photos are already JPG (reference/inspect/).
*/
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const QUALITY = 0.9;
const root = fileURLToPath(new URL('../public/images', import.meta.url));
const SKIP = new Set(['inspect']);
const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true })
    .filter((e) => !SKIP.has(e.name))
    .flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));

const browser = await chromium.launch();
const page = await browser.newPage();
let before = 0;
let after = 0;
for (const file of walk(root).filter((f) => f.endsWith('.png'))) {
  const png = readFileSync(file);
  const url = await page.evaluate(
    async ([data, quality]) => {
      const image = new Image();
      image.src = `data:image/png;base64,${data}`;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      canvas.getContext('2d').drawImage(image, 0, 0);
      return canvas.toDataURL('image/webp', quality);
    },
    [png.toString('base64'), QUALITY],
  );
  const webp = Buffer.from(url.split(',')[1], 'base64');
  writeFileSync(file.replace(/\.png$/, '.webp'), webp);
  before += png.length;
  after += webp.length;
  console.log(`${file.slice(root.length + 1)}  ${Math.round(png.length / 1024)} KB -> ${Math.round(webp.length / 1024)} KB`);
}
console.log(`total ${(before / 1048576).toFixed(1)} MB -> ${(after / 1048576).toFixed(1)} MB`);
await browser.close();
