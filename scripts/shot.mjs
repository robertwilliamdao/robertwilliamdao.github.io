/*
  Section screenshots at the checklist viewports (Playwright, Chromium).
  The dev server must be running: npm run dev  (http://localhost:4321)

    node scripts/shot.mjs <css selector> [options]

    --name    file prefix, default: the selector without symbols
    --sizes   default 1512x920,1280x720,1920x950 (full pass: add 1440x790,2560x1300)
    --offset  px to scroll past the top of the element first (the pinned state of a sticky panel)
    --intro   keep the hero intro. Default is reduced motion, so the page loads in its final state
    --url     default http://localhost:4321
    --out     default shots (git-ignored)

  Examples
    node scripts/shot.mjs .hero
    node scripts/shot.mjs .problem --name what-we-do-pinned --offset 600
*/
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const argv = process.argv.slice(2);
const flag = (name) => argv.includes(`--${name}`);
const opt = (name, fallback) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : fallback;
};
const selector = argv.find((a, i) => !a.startsWith('--') && !(argv[i - 1] || '').startsWith('--'));
if (!selector) {
  console.error('Usage: node scripts/shot.mjs <css selector> [--name x] [--sizes 1512x920,...] [--offset px] [--intro]');
  process.exit(1);
}

const url = opt('url', 'http://localhost:4321');
const out = opt('out', 'shots');
const name = opt('name', selector.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, ''));
const offset = Number(opt('offset', 0));
const sizes = opt('sizes', '1512x920,1280x720,1920x950').split(',').map((s) => s.split('x').map(Number));
mkdirSync(out, { recursive: true });

const browser = await chromium.launch();
for (const [width, height] of sizes) {
  const ctx = await browser.newContext({
    viewport: { width, height },
    reducedMotion: flag('intro') ? 'no-preference' : 'reduce',
  });
  const page = await ctx.newPage();
  await page.goto(url, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  if (flag('intro')) await page.waitForFunction(() => !document.documentElement.classList.contains('is-intro'), null, { timeout: 30000 });
  await page.waitForTimeout(800);

  const el = page.locator(selector).first();
  const top = await el.evaluate((e) => e.getBoundingClientRect().top + window.scrollY);
  await page.evaluate((y) => window.scrollTo(0, y), top + offset);
  await page.waitForTimeout(600);

  const file = `${out}/${name}-${width}x${height}.png`;
  await el.screenshot({ path: file });
  console.log(file);
  await ctx.close();
}
await browser.close();
