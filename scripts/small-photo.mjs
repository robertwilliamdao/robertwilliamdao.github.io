/*
  Makes the smaller copy of the airport photo (and of the industry heroes, see JOBS) (public/images/inspect/airport-photo-1080.jpg) that a phone
  with a low-density screen loads: such a screen shows about 1040 of the photo's 1512 pixels, so the full
  file is about 60 KB more than it can use. Airport.astro lists both files and the browser takes the one
  that fits its screen; every other screen keeps the full photo. The export stays as it is: run this
  again after the photo is replaced.

    npm run photos

  JPG quality 0.86. The copy is made by Chromium through Playwright (as scripts/webp.mjs does), so there
  is nothing else to install.
*/
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const QUALITY = 0.86;
const JOBS = [
  { from: 'inspect/airport-photo.jpg', to: 'inspect/airport-photo-1080.jpg', width: 1080 },
  // the heroes of the industry pages (user, 2026-12-17): a phone shows the photo about 1.5 screens wide, so a
  // 2x phone uses about 1100 pixels of it. Rail transit's photo is only 1024 wide and has no copy.
  { from: 'industry/aviation/hero.jpg', to: 'industry/aviation/hero-1100.jpg', width: 1100 },
  { from: 'industry/logistics/hero.jpg', to: 'industry/logistics/hero-1100.jpg', width: 1100 },
  { from: 'industry/energy/hero.jpg', to: 'industry/energy/hero-1100.jpg', width: 1100 },
];
const file = (name) => fileURLToPath(new URL(`../public/images/${name}`, import.meta.url));

const browser = await chromium.launch();
const page = await browser.newPage();
for (const job of JOBS) {
  const source = readFileSync(file(job.from));
  const made = await page.evaluate(
    async ([b64, width, quality]) => {
      const blob = await (await fetch(`data:image/jpeg;base64,${b64}`)).blob();
      const full = await createImageBitmap(blob);
      const height = Math.round((full.height * width) / full.width);
      const small = await createImageBitmap(blob, { resizeWidth: width, resizeHeight: height, resizeQuality: 'high' });
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      canvas.getContext('2d').drawImage(small, 0, 0);
      const out = new Uint8Array(await (await new Promise((done) => canvas.toBlob(done, 'image/jpeg', quality))).arrayBuffer());
      let text = '';
      for (let i = 0; i < out.length; i += 0x8000) text += String.fromCharCode.apply(null, out.subarray(i, i + 0x8000));
      return { b64: btoa(text), size: `${full.width}x${full.height} -> ${width}x${height}` };
    },
    [source.toString('base64'), job.width, QUALITY],
  );
  const out = Buffer.from(made.b64, 'base64');
  writeFileSync(file(job.to), out);
  console.log(`${job.to}: ${made.size}, ${source.length} -> ${out.length} bytes`);
}
await browser.close();
