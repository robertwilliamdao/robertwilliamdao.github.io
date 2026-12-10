/*
  The dark picture on the contact page (Contact.astro, Figma 725:24484). It is the hero's graphic, drawn by
  the same code (hero-graphic.ts) in its end state and smaller (user, 2026-12-09: "the same graphic as the
  hero, smaller"), in the page's dark colours: cream lines on ink, the planes filled with the ink so they
  hide the lattice behind them, as the hero's planes hide it with the orange.
  It runs like the hero's after its intro (user, 2026-12-09: "make the graphic run like the hero"): the
  nodes drift, the cores of the matrix flip, the reticle follows the pointer (orange, as in Figma) and a
  click drops a node. It is drawn from the end state at once, with no intro. It stops while it is off the
  screen (hero-graphic.ts) and with prefers-reduced-motion it holds still.
*/
import { gsap } from 'gsap';
import { createHeroGraphic } from './hero-graphic';

/** the clock of the hero's end state: the last node has reached home (END_T in hero-intro.ts) */
const END_T = 7;
/** the plane's diamond is 292 wide in the 393 frame of Figma; the hero's is 501 wide */
const SCALE = 0.583;

export function initContactGraphic(media: HTMLElement) {
  const canvas = media.querySelector<HTMLCanvasElement>('canvas');
  if (!canvas) return;
  const css = getComputedStyle(document.documentElement);
  const color = (name: string) => css.getPropertyValue(name).trim();

  const gfx = createHeroGraphic({
    hero: media,
    canvas,
    slot: media,
    ink: color('--cream-a60'),
    orange: color('--ink'),
    reticle: color('--orange'),
    reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
    scale: SCALE,
  });
  gfx.clock.t = END_T;
  gfx.clock.move = 1;
  gfx.free = true;
  gfx.draw();
  // one ticker for the picture, on only while the picture is on screen, as in hero-intro.ts
  const tick = (_time: number, deltaMs: number) => gfx.tick(Math.min(0.1, deltaMs / 1000));
  gfx.watch((onScreen) => (onScreen ? gsap.ticker.add(tick) : gsap.ticker.remove(tick)));
  if (import.meta.env.DEV) (window as unknown as { __contactGfx?: typeof gfx }).__contactGfx = gfx;
}
