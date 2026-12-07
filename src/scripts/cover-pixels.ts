/*
  Case studies: the cover photo fills in from pixels.

  The cover photo comes into view with pixels missing, and the missing pixels fill in as the page
  scrolls, until the photo is whole. It only happens inside the frame of the photo: nothing spills
  over the sections around it, and the photo itself scrolls in as a normal block (it is not pinned).
  The pixels that are missing show the frame behind the photo, which is cream while the photo fills
  in (.is-filling, CaseStudies.astro), so the photo grows out of the cream page above it. Each pixel
  shows as an orange square for a moment before the photo is there.

  It is the pixel break-up of the page transitions (pixel-breakup.ts) run backwards: the break-up is
  scrubbed by the scroll from "all pixels gone" (the top of the photo is at the bottom of the screen)
  to "none gone" (the top of the photo has reached the top of the screen), so scrolling back up takes
  the pixels away again. Off with prefers-reduced-motion (the photo is plain).

  To take the effect off the page: delete the `data-cover` attribute from the cover in CaseStudies.astro.
  Numbers to tune: START and END below (where on the screen the photo is when the fill starts and ends:
  the longer the stretch, the slower the photo builds); COLS and BEAT live in pixel-breakup.ts and are
  shared with the page transitions.
*/
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { createBreakup } from './pixel-breakup';

gsap.registerPlugin(ScrollTrigger);

/** the fill starts when the top of the photo is here (ScrollTrigger position: its top edge at the bottom of the screen) */
const START = 'top bottom';
/** and ends when the top of the photo is here (its top edge at the top of the screen): one screen of scrolling */
const END = 'top top';

export function initCoverPixels(frame: HTMLElement) {
  const target = frame.querySelector<HTMLElement>('.cases__cover-pixels');
  if (!target) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // The photo is far down the page, so it waits until the page has loaded (the font the hero intro
  // needs comes first). Then it is fetched and decoded off the main thread, so it is ready before
  // the visitor scrolls to it and the first frames of the fill do not wait for it.
  const img = target.querySelector('img');
  const fetchPhoto = () => {
    if (!img) return;
    img.loading = 'eager';
    img.decode().catch(() => {});
  };
  if (document.readyState === 'complete') fetchPhoto();
  else window.addEventListener('load', fetchPhoto, { once: true });

  const breakup = createBreakup({ target, scrolls: true });
  breakup.build();

  // progress 0 = photo whole, 1 = every pixel gone; the scroll goes the other way
  const show = (scroll: number) => {
    const missing = 1 - scroll;
    breakup.set(missing);
    frame.classList.toggle('is-filling', missing > 0);
  };
  const st = ScrollTrigger.create({
    trigger: frame,
    start: START,
    end: END,
    invalidateOnRefresh: true,
    onRefresh: (self) => {
      breakup.build();
      show(self.progress);
    },
    onUpdate: (self) => show(self.progress),
  });

  // the photo changes size with the window
  let raf = 0;
  new ResizeObserver(() => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => ScrollTrigger.refresh());
  }).observe(frame);

  // dev only: window.__coverPixels(0.5) sets the pixels by hand, without scrolling (0 = whole, 1 = all gone)
  if (import.meta.env?.DEV) {
    (window as unknown as Record<string, unknown>).__coverPixels = (v: number) => show(1 - v);
    (window as unknown as Record<string, unknown>).__coverST = st;
  }
}
