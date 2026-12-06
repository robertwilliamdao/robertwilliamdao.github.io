/*
  Hero intro. One GSAP timeline, in the order the design asks for:

    0  preload        a line draws across the screen while fonts and pictures load
    1  picture        opens full screen, all three tiers in place
    2  move           the picture slides to its place in the right column
    3  rules          the hairlines draw, top to bottom and left to right
    4  sequence       logo, nav, headline, body, chart and table, CTA
    5  ambient        data dots drift slowly behind the tiers, for as long as the page is open

  Headline and body use the text animations from the reference file (text-fx.ts).
  Nothing here fades: parts are wiped, drawn, scaled or raised out of a mask.

  While the intro runs <html> has .is-intro (set before first paint in Base.astro): scrolling is
  locked and every part waits in its start state, see the end of Hero.astro. With reduced motion
  the class is never set and this file does nothing.
*/
import { gsap } from 'gsap';
import { SplitText } from 'gsap/SplitText';
import { cursorReveal, dotReveal, type Fx } from './text-fx';
import { startAmbientDots } from './ambient-dots';

gsap.registerPlugin(SplitText);

const root = document.documentElement;
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

type Lenis = { stop(): void; start(): void };
const lenis = () => (window as unknown as { lenis?: Lenis }).lenis;

/** fonts and every picture in the hero, with a cap so a slow network cannot hold the page */
async function assetsReady(hero: HTMLElement) {
  const imgs = [...hero.querySelectorAll<HTMLImageElement>('img')].map((i) => i.decode().catch(() => {}));
  await Promise.race([Promise.all([document.fonts.ready, ...imgs]), wait(4000)]);
}

export async function initHeroIntro(hero: HTMLElement) {
  try {
    await runIntro(hero);
  } catch (err) {
    // never leave the page locked behind an intro that failed
    console.error('hero intro failed', err);
    hero.querySelectorAll<HTMLElement>('.hero__layer, .hero__art').forEach((el) => el.removeAttribute('style'));
    hero.querySelector('.hero__preload')?.remove();
    root.classList.remove('is-intro');
    lenis()?.start();
  }
}

async function runIntro(hero: HTMLElement) {
  const q =<T extends HTMLElement = HTMLElement>(s: string) => hero.querySelector<T>(s)!;
  const qa = (s: string) => [...hero.querySelectorAll<HTMLElement>(s)];

  const layer = q('.hero__layer');
  const art = q('.hero__art');
  const graphic = q('.hero__graphic');
  const dotsCanvas = q<HTMLCanvasElement>('.hero__dots');

  const startAmbient = () => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const color = getComputedStyle(hero).getPropertyValue('--hero-dot').trim() || '#1e1e1e';
    startAmbientDots(layer, dotsCanvas, color);
  };

  // no intro: reduced motion, or the failsafe in Base.astro already let the page through
  if (!root.classList.contains('is-intro')) {
    startAmbient();
    return;
  }

  (window as unknown as { __introStarted?: boolean }).__introStarted = true;
  // dev only: a test page can drive the ticker by hand when the browser does not run animation frames
  if (import.meta.env.DEV) (window as unknown as { __gsap?: typeof gsap }).__gsap = gsap;
  window.scrollTo(0, 0);
  lenis()?.stop();

  const preload = q('.hero__preload');
  const left = q('.hero__left');
  const brand = q('.hero__brand');
  const nav = q('.hero__nav');

  /* ---------- 0. preload ---------- */
  const t0 = performance.now();
  preload.style.setProperty('--p', '0');
  const crawl = gsap.to(preload, { '--p': 0.85, duration: 1.6, ease: 'power2.out' });
  await assetsReady(hero);
  await wait(Math.max(0, 900 - (performance.now() - t0))); // the line is always seen
  crawl.kill();
  await gsap.to(preload, { '--p': 1, duration: 0.35, ease: 'power2.inOut' });

  /* ---------- geometry, measured with everything in place ---------- */
  const A = layer.getBoundingClientRect(); // full screen
  const B = graphic.getBoundingClientRect(); // its slot in the right column
  layer.style.inset = 'auto';
  gsap.set(layer, { top: A.top, left: A.left, width: A.width, height: A.height });
  gsap.set(art, { scale: 1.12 });

  const dot = getComputedStyle(hero).getPropertyValue('--hero-dot').trim() || '#1e1e1e';
  const mask = getComputedStyle(hero).getPropertyValue('--hero-mask').trim() || '#e2572b';
  const u = parseFloat(getComputedStyle(root).fontSize) / 10 || 1;

  /* ---------- text effects, built while the lines are measurable ---------- */
  const headFx: Fx[] = qa('.hero__line').map((line) => dotReveal(line, { dot, mask }));
  const lede = q('.hero__lede');
  const split = SplitText.create(lede, { type: 'lines', linesClass: 'fx-line' });
  const bodyFx: Fx[] = split.lines.map((line) => cursorReveal(line as HTMLElement, { color: dot, u }));

  /* ---------- the parts ---------- */
  const logo = q('.hero__logo');
  const navLabels = qa('.hero__nav-label');
  const navActive = q('.hero__nav-item.is-active');
  const chart = q('.hero__chart');
  const rows = qa('.hero__spec-row');
  const cta = q('.hero__cta');
  const ctaLabel = q('.hero__cta-label');
  const ctaIcons = qa('.hero__cta-icon i');

  const tl = gsap.timeline({ defaults: { ease: 'power3.out' }, onComplete: finish });
  // dev only: lets a test page pause the intro and step through it frame by frame
  if (import.meta.env.DEV) (window as unknown as { __heroIntro?: gsap.core.Timeline }).__heroIntro = tl;

  /** drives an Fx (a function of time in ms) from the timeline */
  const addFx = (fx: Fx, at: string | number) => {
    const s = { ms: 0 };
    tl.fromTo(s, { ms: 0 }, { ms: fx.duration, duration: fx.duration / 1000, ease: 'none', onUpdate: () => fx.render(s.ms) }, at);
  };

  /* 1. the picture opens full screen: a slit grows from the preload line */
  tl.to(preload, { scaleY: 0, duration: 0.25, ease: 'power2.in' }, 0)
    .fromTo(layer, { clipPath: 'inset(50% 0% 50% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.0, ease: 'power4.inOut' }, 0)
    .to(art, { scale: 1, duration: 1.4, ease: 'power3.out' }, 0);

  /* 2. it moves to the right column; the left side opens up on the orange field */
  tl.addLabel('move', 1.9);
  tl.to(layer, { top: B.top, left: B.left, width: B.width, height: B.height, duration: 1.3, ease: 'expo.inOut' }, 'move');

  /* 3. rules: the vertical one top to bottom, the horizontal one left to right across the frame */
  tl.addLabel('rules', 'move+=0.9');
  tl.to(left, { '--rule-v': 1, duration: 0.9, ease: 'power2.inOut' }, 'rules')
    .to(brand, { '--rule': 1, duration: 0.7, ease: 'power2.inOut' }, 'rules+=0.1')
    .to(nav, { '--rule': 1, duration: 0.55, ease: 'power2.inOut' }, 'rules+=0.65');

  /* 4. the sequence */
  gsap.set([logo, ...navLabels, chart, ...rows, ctaLabel, ...ctaIcons, lede, q('.hero__title')], { visibility: 'visible' });

  tl.fromTo(logo, { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 0.7, ease: 'power3.inOut', clearProps: 'clipPath' }, 'rules+=0.3');

  tl.fromTo(navLabels, { yPercent: 120 }, { yPercent: 0, duration: 0.7, stagger: 0.07, clearProps: 'transform' }, 'rules+=0.6');
  tl.to(navActive, { '--bg': 1, duration: 0.6, ease: 'power3.inOut' }, 'rules+=0.6');

  headFx.forEach((fx, i) => addFx(fx, `rules+=${0.5 + i * 0.14}`));
  bodyFx.forEach((fx, i) => addFx(fx, `rules+=${1.2 + i * 0.08}`));

  tl.fromTo(chart, { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: 0.9, ease: 'power3.inOut', clearProps: 'clipPath' }, 'rules+=1.5');
  tl.fromTo(
    rows,
    { clipPath: 'inset(0 100% 0 0)' },
    { clipPath: 'inset(0 0% 0 0)', duration: 0.8, ease: 'power2.out', stagger: 0.07, clearProps: 'clipPath' },
    'rules+=1.6',
  );

  tl.to(cta, { '--bar': 1, duration: 0.8, ease: 'power3.inOut' }, 'rules+=1.7');
  tl.fromTo(ctaLabel, { yPercent: 120 }, { yPercent: 0, duration: 0.7, clearProps: 'transform' }, 'rules+=2.1');
  tl.fromTo(ctaIcons, { scale: 0 }, { scale: 1, duration: 0.3, stagger: 0.08, ease: 'power2.out', clearProps: 'transform' }, 'rules+=2.2');

  /* ---------- 5. done: back to normal flow, unlock, start the ambient dots ---------- */
  function finish() {
    layer.removeAttribute('style');
    art.removeAttribute('style');
    for (const [el, name] of [[left, '--rule-v'], [brand, '--rule'], [nav, '--rule'], [navActive, '--bg'], [cta, '--bar']] as const) {
      el.style.removeProperty(name);
    }
    headFx.forEach((fx) => fx.done());
    bodyFx.forEach((fx) => fx.done());
    split.revert();
    gsap.set([logo, ...navLabels, chart, ...rows, ctaLabel, ...ctaIcons, lede, q('.hero__title')], { clearProps: 'visibility' });
    preload.remove();
    root.classList.remove('is-intro');
    lenis()?.start();
    startAmbient();
  }
}
