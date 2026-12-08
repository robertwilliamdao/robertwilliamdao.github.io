/*
  A block that breaks up into pixels as the page scrolls past it.

  The block scrolls with the page (it is not pinned). While the scroll runs from `start` to `end` its
  pixels go one by one, bottom first, each with a short square of colour before it goes (the pixel
  break-up of the page transitions, pixel-breakup.ts), and whatever lies behind the block shows
  through the holes. Scrolling back up builds the block again. Nothing spills over the neighbours:
  the break-up stays inside the block. Off with prefers-reduced-motion (the block stays whole).

  Used by:
    - the hero, over the airport photo that waits under it (index.astro)
    - the people section, over the cream of the page and the FAQ below it (Team.astro)

  start and end are ScrollTrigger positions ("the block's bottom edge at 30% of the screen"): the
  longer the stretch between them, the slower the block breaks up. COLS and BEAT live in
  pixel-breakup.ts and are shared with the other pixel effects.

  Returns false (and does nothing) with reduced motion, so the caller can leave its own extras off.
*/
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { createBreakup } from './pixel-breakup';
import { isPhone } from './viewport';

gsap.registerPlugin(ScrollTrigger);

export function initScrollBreakup(
  target: HTMLElement,
  o: {
    /** ScrollTrigger position where the first pixel goes, e.g. 'top top'; a function is measured again whenever the page is laid out again */
    start: string | (() => string);
    /** ScrollTrigger position where the last pixel is gone, e.g. 'bottom top' */
    end: string;
    /** colour token of the square shown before a pixel goes (default `--orange`) */
    beat?: string;
    /** dev only: the name for window.__scrollBreakup[name](0.5), which sets the break-up by hand */
    name?: string;
    /** run it on the phone too */
    phone?: boolean;
  },
): boolean {
  if ((isPhone() && !o.phone) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;

  const breakup = createBreakup({ target, scrolls: true, beat: o.beat });
  breakup.build();

  const st = ScrollTrigger.create({
    trigger: target,
    start: o.start,
    end: o.end,
    invalidateOnRefresh: true,
    onRefresh: (self) => {
      breakup.build();
      breakup.set(self.progress);
    },
    onUpdate: (self) => breakup.set(self.progress),
  });

  // the block changes size with the window
  let raf = 0;
  new ResizeObserver(() => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => ScrollTrigger.refresh());
  }).observe(target);

  if (import.meta.env?.DEV && o.name) {
    const w = window as unknown as { __scrollBreakup?: Record<string, unknown> };
    (w.__scrollBreakup ??= {})[o.name] = (v: number) => breakup.set(v);
    (w.__scrollBreakup ??= {})[`${o.name}ST`] = st;
  }
  return true;
}
