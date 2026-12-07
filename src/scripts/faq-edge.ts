/*
  People -> FAQ: the FAQ opens with a band of the people's dark that breaks up into pixels.

  The band sits in the top padding of the FAQ section (Faq.astro, 12rem: the padding is the one from
  Figma, the band adds no height) and carries the dark of the people section on into it. As the page
  scrolls it breaks up into square pixels, bottom first, each with an orange beat before it goes, and
  the cream of the FAQ behind it shows through, so the cream of the questions rises into the dark of
  the people. When the last pixel is gone the dark ends where the people section ends. It happens
  inside the top padding of the FAQ only: nothing spills over the people above or the questions
  below, and the band scrolls with the page (it is not pinned).

  It is the pixel break-up of the page transitions (pixel-breakup.ts) on a block that scrolls, the
  same way as the cover photo of the case studies (cover-pixels.ts, which runs it the other way).
  The progress is scrubbed by the scroll: scrolling back up fills the band again. Off with
  prefers-reduced-motion (the band stays whole).

  To take the effect off the page: delete the `data-faq-edge` attribute from the band in Faq.astro.
  Numbers to tune: START and END below (where on the screen the band is when the break-up starts and
  ends; the longer the stretch, the slower it goes); COLS and BEAT live in pixel-breakup.ts and are
  shared with the other pixel effects.
*/
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { createBreakup } from './pixel-breakup';

gsap.registerPlugin(ScrollTrigger);

/** the break-up starts when the whole band is in view (its bottom edge at the bottom of the screen) */
const START = 'bottom bottom';
/** and ends when the bottom edge of the band has climbed to this height from the top of the screen */
const END = 'bottom 40%';

export function initFaqEdge(edge: HTMLElement) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const breakup = createBreakup({ target: edge, scrolls: true });
  breakup.build();

  const st = ScrollTrigger.create({
    trigger: edge,
    start: START,
    end: END,
    invalidateOnRefresh: true,
    onRefresh: (self) => {
      breakup.build();
      breakup.set(self.progress);
    },
    onUpdate: (self) => breakup.set(self.progress),
  });

  // the band changes size with the window
  let raf = 0;
  new ResizeObserver(() => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => ScrollTrigger.refresh());
  }).observe(edge);

  // dev only: window.__faqEdge(0.5) sets the break-up by hand, without scrolling (0 = whole, 1 = all gone)
  if (import.meta.env?.DEV) {
    (window as unknown as Record<string, unknown>).__faqEdge = (v: number) => breakup.set(v);
    (window as unknown as Record<string, unknown>).__faqEdgeST = st;
  }
}
