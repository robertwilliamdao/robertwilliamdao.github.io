/*
  Hero intro. One GSAP master timeline that follows the table in reference/hero/hero-intro-spec.md
  (t = 0 when the fonts are ready). The reference is reference/hero/hero-intro-reference.html.

    0.10 to 2.6    grid ripples out, lattice crosses, axes
    0.8  to 2.7    the stack: base plane, middle plane lifts, top plane lifts
    2.45 to 4.1    the 11x11 matrix fills
    3.0  to 6.9    nodes grow on lattice points, travel, then drift
    3.1  to 4.0    the picture moves into the right column (the left side is masked off as it goes)
    3.8  to 4.55   hairlines: divider top to bottom, header line left to right
    4.2  to 5.0    logo wipes in; nav links and the request a demo link write their labels in
    4.3  to 5.7    headline (data dots), lede (pixel cursor), specs, CTA
    5.8            hover and click on the picture go live

  The picture itself is hero-graphic.ts: a canvas that is a function of two numbers on the clock
  object (t, and move). This timeline drives both, so the intro scrubs and seeks like any other
  GSAP timeline. In `astro dev` window.__heroIntro is the timeline, window.__hero is the picture
  and window.__gsap lets a test tick GSAP by hand when the browser does not run animation frames.

  While the intro runs <html> has .is-intro (set before first paint in Base.astro): scrolling is
  locked and every part waits in its start state, see the end of Hero.astro. It is released at
  UNLOCK_AT, when everything is in place. With reduced motion the class is never set: the hero is
  simply there and the picture is drawn in its end state.
*/
import { gsap } from 'gsap';
import { SplitText } from 'gsap/SplitText';
import { cursorReveal, dotReveal, type Fx } from './text-fx';
import { labelFlip } from './nav-fx';
import { createHeroGraphic, type HeroGraphic } from './hero-graphic';

gsap.registerPlugin(SplitText);

/** end of the picture's timeline: the last node reaches home at about 6.9 */
const END_T = 7;
/** scroll is released here, after the last text and the CTA are in place */
const UNLOCK_AT = 6;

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
  let gfx: HeroGraphic | undefined;
  try {
    gfx = makeGraphic(hero);
    await runIntro(hero, gfx);
  } catch (err) {
    // never leave the page locked behind an intro that failed: show the end state
    console.error('hero intro failed', err);
    if (gfx) endState(gfx);
    root.classList.remove('is-intro');
    lenis()?.start();
  }
}

function makeGraphic(hero: HTMLElement) {
  const style = getComputedStyle(hero);
  const color = (name: string, fallback: string) => style.getPropertyValue(name).trim() || fallback;
  const gfx = createHeroGraphic({
    hero,
    canvas: hero.querySelector<HTMLCanvasElement>('.hero__canvas')!,
    slot: hero.querySelector<HTMLElement>('.hero__graphic')!,
    ink: color('--hero-dot', '#1e1e1e'),
    orange: color('--hero-mask', '#e2572b'),
    reticle: color('--hero-reticle', '#1e1e1e'),
    reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
  });
  // one ticker for the picture: it draws after the timeline has moved the clock in the same frame
  gsap.ticker.add((_time, deltaMs) => gfx.tick(Math.min(0.1, deltaMs / 1000)));
  if (import.meta.env.DEV) {
    const w = window as unknown as { __gsap?: typeof gsap; __hero?: HeroGraphic };
    w.__gsap = gsap;
    w.__hero = gfx;
  }
  return gfx;
}

/** the picture in its final state, running in real time from there */
function endState(gfx: HeroGraphic) {
  gfx.clock.t = END_T;
  gfx.clock.move = 1;
  gfx.free = true;
  gfx.draw();
}

async function runIntro(hero: HTMLElement, gfx: HeroGraphic) {
  const q = <T extends HTMLElement = HTMLElement>(s: string) => hero.querySelector<T>(s)!;
  const qa = (s: string) => [...hero.querySelectorAll<HTMLElement>(s)];

  // no intro: reduced motion, or the failsafe in Base.astro already let the page through
  if (!root.classList.contains('is-intro')) {
    endState(gfx);
    return;
  }

  (window as unknown as { __introStarted?: boolean }).__introStarted = true;
  window.scrollTo(0, 0);
  lenis()?.stop();

  await assetsReady(hero);
  lenis()?.stop();

  const left = q('.hero__left');
  const header = q('.hero__header');

  /* ---------- text effects, built while the lines are measurable ---------- */
  const dot = getComputedStyle(hero).getPropertyValue('--hero-dot').trim() || '#1e1e1e';
  const mask = getComputedStyle(hero).getPropertyValue('--hero-mask').trim() || '#e2572b';
  const u = parseFloat(getComputedStyle(root).fontSize) / 10 || 1;
  const headFx: Fx[] = qa('.hero__line').map((line) => dotReveal(line, { dot, mask }));
  const lede = q('.hero__lede');
  const split = SplitText.create(lede, { type: 'lines', linesClass: 'fx-line' });
  const bodyFx: Fx[] = split.lines.map((line) => cursorReveal(line as HTMLElement, { color: dot, u }));

  /* ---------- the parts ---------- */
  const logo = q('.hero__logo');
  const menu = q('.hero__menu'); // phone only, where it stands in for the links
  const navItems = qa('.hero__nav-item'); // the links, then the request a demo link, left to right
  // each item is the link itself (request a demo) or a list item that holds it
  // it writes into the link's word only; the brackets around it (NavLink.astro) stay as they are
  const navFx: Fx[] = navItems.map((item, i) => labelFlip((item.matches('a') ? item : item.querySelector('a')!).querySelector<HTMLElement>('.navlink__word')!, 31 + i));
  const title = q('.hero__title');
  const specHead = q('.hero__spec-heading');
  const rows = qa('.hero__spec-row');
  const cta = q('.hero__cta');

  gsap.set([title, lede, specHead, ...rows], { visibility: 'visible' }); // their own start state hides them (clip, draw)

  /* ---------- the master timeline ---------- */
  const tl = gsap.timeline({ defaults: { ease: 'power3.out' }, onComplete: () => (gfx.free = true) });
  if (import.meta.env.DEV) (window as unknown as { __heroIntro?: gsap.core.Timeline }).__heroIntro = tl;

  /** drives an Fx (a function of time in ms) from the timeline */
  const addFx = (fx: Fx, at: number) => {
    const s = { ms: 0 };
    tl.fromTo(s, { ms: 0 }, { ms: fx.duration, duration: fx.duration / 1000, ease: 'none', onUpdate: () => fx.render(s.ms) }, at);
  };

  /* the picture: the clock runs 1:1 with the timeline, and the move is its own tween */
  tl.to(gfx.clock, { t: END_T, duration: END_T, ease: 'none' }, 0);
  tl.to(gfx.clock, { move: 1, duration: 0.9, ease: 'power3.inOut' }, 3.1);

  /* hairlines: the divider runs down from the top, the header line runs across the whole frame */
  tl.to(left, { '--rule-v': 1, duration: 0.6 }, 3.8);
  tl.to(header, { '--rule': 1, duration: 0.6 }, 3.95);

  /* the logo wipes in from its left edge; each nav link switches on (its slash and brackets with it)
     and its label writes itself in, letter by letter, left to right */
  tl.set(logo, { visibility: 'visible' }, 4.2);
  tl.set(menu, { visibility: 'visible' }, 4.28);
  tl.fromTo(logo, { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 0.4 }, 4.2);
  navItems.forEach((item, i) => {
    const at = 4.28 + i * 0.06;
    tl.set(item, { visibility: 'visible' }, at);
    addFx(navFx[i], at);
  });

  /* headline and lede use the signed-off text effects */
  headFx.forEach((fx, i) => addFx(fx, 4.3 + i * 0.14));
  bodyFx.forEach((fx, i) => addFx(fx, 5.0 + i * 0.08));

  /* "Specs:" and the spec rows wipe in left to right */
  tl.fromTo([specHead, ...rows], { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 0.4, stagger: 0.05 }, 5.1);

  /* CTA wipes in from its left edge, like the spec rows above it */
  tl.fromTo(cta, { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.5 }, 5.2);

  /* 5.8: hover and click go live (hero-graphic.ts reads the clock). Scroll is released a little later. */
  tl.call(finish, [], UNLOCK_AT);

  function finish() {
    for (const [el, name] of [[left, '--rule-v'], [header, '--rule']] as const) {
      el.style.removeProperty(name);
    }
    headFx.forEach((fx) => fx.done());
    bodyFx.forEach((fx) => fx.done());
    navFx.forEach((fx) => fx.done());
    split.revert();
    // the CTA's start clip is also in the .is-intro CSS, so its inline clip goes in the same step as the class
    gsap.set([logo, menu, ...navItems, title, lede, specHead, ...rows], { clearProps: 'visibility' });
    gsap.set([logo, cta, specHead, ...rows], { clearProps: 'clipPath' });
    root.classList.remove('is-intro');
    lenis()?.start();
  }
}
