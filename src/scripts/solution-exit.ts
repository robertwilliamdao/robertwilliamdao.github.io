/*
  The solution -> Products: the break-up at the end of the story.

  Same effect as What we do over The solution (pixel-breakup.ts), the other way round: when step 05
  is done, the stage of The solution stays pinned for one more stretch of scrolling (--sol-exit,
  index.astro) and breaks up into square pixels, bottom first, each with an orange beat before it
  goes. Products sits right under the stage (index.astro pulls it up by one screen) and scrolls up
  into the holes as they open, so it glides in through the broken stage. When the last pixel is
  gone the stage lets go and the page goes on.

  The progress is scrubbed by the scroll over the length of .how__exit, a hidden box at the end of
  the track (HowItWorks.astro). Scrolling back refills the holes. Off with prefers-reduced-motion
  (no exit stretch, the sections follow each other).

  Numbers to tune: the length is --sol-exit in index.astro; COLS and BEAT live in pixel-breakup.ts.
*/
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { createBreakup } from './pixel-breakup';
import { screenHeight } from './viewport';

gsap.registerPlugin(ScrollTrigger);

/**
  The break-up itself: `stage` is pinned over the last `exit` of `track` and goes to pixels, and the
  section pulled up under it scrolls into the holes. Also the Problem section of an industry page
  (src/pages/industries/[slug].astro). Nothing with reduced motion.
*/
export function initExit(track: HTMLElement, stage: HTMLElement, exit: HTMLElement) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return null;

  const breakup = createBreakup({ target: stage });
  breakup.build();

  const st = ScrollTrigger.create({
    trigger: track,
    // the stage is pinned for the last stretch of the track: from one screen plus the exit before
    // the track ends, to one screen before it ends
    start: () => `bottom-=${screenHeight() + exit.offsetHeight} top`,
    end: () => `bottom-=${screenHeight()} top`,
    invalidateOnRefresh: true,
    onRefresh: (self) => {
      breakup.build();
      breakup.set(self.progress);
    },
    onUpdate: (self) => breakup.set(self.progress),
  });

  // the stage changes size with the window
  let raf = 0;
  new ResizeObserver(() => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => ScrollTrigger.refresh());
  }).observe(stage);

  return { breakup, st };
}

export function initSolutionExit(how: HTMLElement) {
  const stage = how.querySelector<HTMLElement>('.how__sticky');
  const exit = how.querySelector<HTMLElement>('.how__exit');
  if (!stage || !exit) return;
  const made = initExit(how, stage, exit);

  // dev only: window.__solExit(0.5) sets the break-up by hand, without scrolling
  if (made && import.meta.env?.DEV) {
    (window as unknown as Record<string, unknown>).__solExit = (v: number) => made.breakup.set(v);
    (window as unknown as Record<string, unknown>).__solExitST = made.st;
  }
}
