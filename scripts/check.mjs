/*
  Measured checks from the Build checklist, at the checklist viewports (Playwright, Chromium).
  The dev server must be running: npm run dev  (http://localhost:4321)

    node scripts/check.mjs [--sizes 1512x920,1280x720,1920x950] [--url http://localhost:4321]

  Phone sizes (767 wide and under, e.g. --sizes 393x852,360x640) read the m- text classes, and only
  the hero and how it works are held to one screen there. Tablet sizes (768 to 1100 wide, e.g.
  834x1194) read the t- text classes.

  Per viewport, with reduced motion on (the page loads in its final state):
    console     console errors, page errors, requests that return 400 or more
    scale       computed font size / N for every text-style class (display-80 gives N = 80),
                one number for the whole page; the known 1.1x exceptions are listed apart
    fit         one-screen panels are at most the viewport tall and do not scroll inside
    overflow    the page has no sideways scroll
    images      every <img> has width, height and alt, and loaded
  Exit code 1 when a check fails. It does not replace the side-by-side look against Figma.
*/
import { chromium } from 'playwright';

const argv = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : fallback;
};
const url = opt('url', 'http://localhost:4321');
const sizes = opt('sizes', '1512x920,1280x720,1920x950').split(',').map((s) => s.split('x').map(Number));

// one screen tall in Figma: hero, how it works (pinned), what we do (pinned left), industries cards
const PANELS = ['.hero', '.how__sticky', '.problem__left', '.ind .card'];
// parts that are allowed their own text scale (CLAUDE.md, Known exceptions). None since the hero layout v2:
// the spec table follows the page scale. Put selectors here if an exception comes back.
const EXCEPTION_ROOTS = [];

const browser = await chromium.launch();
let failed = false;
const fail = (msg) => {
  failed = true;
  console.log(`  FAIL ${msg}`);
};

for (const [width, height] of sizes) {
  console.log(`\n${width}x${height}`);
  const phone = width <= 767;
  const ctx = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', isMobile: phone, hasTouch: phone });
  const page = await ctx.newPage();
  const problems = [];
  page.on('console', (m) => m.type() === 'error' && problems.push(`console: ${m.text()}`));
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
  page.on('response', (r) => r.status() >= 400 && problems.push(`${r.status()} ${r.url()}`));
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(800);

  // console
  problems.length ? problems.forEach((p) => fail(p)) : console.log('  ok   console and requests clean');

  // scale
  const scale = await page.evaluate((exceptionRoots) => {
    const byClass = {};
    for (const el of document.querySelectorAll('[class]')) {
      const cls = String(el.getAttribute('class'));
      // on the phone an m- class replaces the desktop one, on the tablet a t- class does
      const m = (innerWidth <= 767 && cls.match(/\bm-(?:display|button|mono|body)-(\d+)(?:-medium)?\b/))
        || (innerWidth > 767 && innerWidth <= 1100 && cls.match(/\bt-(?:display|button|mono|body)-(\d+)(?:-medium)?\b/))
        || cls.match(/(?:^|\s)(?:display|button|mono|body|chart)-(\d+)(?:-medium)?(?=\s|$)/);
      if (!m || !el.textContent.trim()) continue;
      const exception = exceptionRoots.some((s) => el.closest(s));
      const key = m[0] + (exception ? ' (1.1x exception)' : '');
      const ratio = parseFloat(getComputedStyle(el).fontSize) / Number(m[1]);
      (byClass[key] ||= []).push(ratio);
    }
    return Object.fromEntries(Object.entries(byClass).map(([k, v]) => [k, [Math.min(...v), Math.max(...v), v.length]]));
  }, EXCEPTION_ROOTS);
  const normal = Object.entries(scale).filter(([k]) => !k.includes('exception'));
  const all = normal.flatMap(([, [lo, hi]]) => [lo, hi]);
  const lo = Math.min(...all);
  const hi = Math.max(...all);
  if (hi / lo > 1.005) {
    fail(`type scale drifts: ratio ${lo.toFixed(4)} to ${hi.toFixed(4)}`);
    for (const [k, [a, b, n]] of normal) console.log(`       ${k}: ${a.toFixed(4)} to ${b.toFixed(4)} (${n} elements)`);
  } else {
    console.log(`  ok   type scale ${((lo + hi) / 2).toFixed(4)} x N across ${normal.length} classes`);
  }
  for (const [k, [a, , n]] of Object.entries(scale).filter(([k]) => k.includes('exception'))) {
    console.log(`       ${k}: ${a.toFixed(4)} (${n} elements)`);
  }

  // fit
  const tablet = width >= 768 && width <= 1100;
  // (only the home page has what we do: the other pages, run with --url, skip this)
  if (tablet && (await page.evaluate(() => !!document.querySelector('.problem__intro')))) {
    // what we do: the intro sticks on top and the headline at the bottom, so the two must fit one screen together
    const r = await page.evaluate(() => {
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
      const h = (s) => document.querySelector(s).offsetHeight;
      return { need: h('.problem__intro') + h('.problem__headline') + 10 * rem, vh: innerHeight };
    });
    if (r.need > r.vh) fail(`what we do: intro and headline need ${r.need.toFixed(0)} of ${r.vh}`);
    else console.log(`  ok   what we do intro and headline fit together (${r.need.toFixed(0)} of ${r.vh})`);
  }
  for (const sel of phone ? ['.hero', '.how__sticky'] : tablet ? PANELS.filter((s) => s !== '.problem__left') : PANELS) {
    const r = await page.evaluate((s) => {
      const el = document.querySelector(s);
      if (!el) return null;
      return { h: el.getBoundingClientRect().height, sh: el.scrollHeight, ch: el.clientHeight, vh: innerHeight };
    }, sel);
    if (!r) console.log(`  --   ${sel} not found`);
    else if (r.h > r.vh + 1 || r.sh > r.ch + 1) fail(`${sel} height ${r.h.toFixed(1)} of ${r.vh}, scrollHeight ${r.sh} > clientHeight ${r.ch}`);
    else console.log(`  ok   ${sel} fits (${r.h.toFixed(1)} of ${r.vh}, scrollHeight ${r.sh})`);
  }

  // overflow
  const ov = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
  ov[0] > ov[1] ? fail(`sideways scroll ${ov[0]} > ${ov[1]}`) : console.log('  ok   no sideways scroll');

  // images
  const bad = await page.evaluate(() =>
    [...document.images]
      .map((i) => {
        const miss = [];
        if (!i.getAttribute('width') || !i.getAttribute('height')) miss.push('width/height');
        if (i.getAttribute('alt') === null) miss.push('alt');
        // lazy images below the fold are not loaded yet: that is not a failure
        if (i.loading !== 'lazy' && !(i.complete && i.naturalWidth)) miss.push('not loaded');
        return miss.length ? `${i.getAttribute('src')}: ${miss.join(', ')}` : null;
      })
      .filter(Boolean),
  );
  bad.length ? bad.forEach((b) => fail(`img ${b}`)) : console.log('  ok   images have width, height, alt');
  await ctx.close();
}
await browser.close();
console.log(failed ? '\nFAILED' : '\nall checks passed');
process.exit(failed ? 1 : 0);
