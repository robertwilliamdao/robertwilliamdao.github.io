/*
  What we do -> The solution: the break-up.

  Spec: reference/solution/solution-reveal-spec.md (section 1 and 2). Reference to compare against:
  reference/solution/solution-reveal-reference.html.

  The page: .sol holds .sol__cover (What we do, then two empty boxes, .sol__wait and .sol__hold) and
  The solution. What we do is pinned by CSS sticky when its bottom edge reaches the bottom of the
  screen, and The solution sits right under it (index.astro). It stands still for the length of
  .sol__wait, then this script drives its break-up (pixel-breakup.ts) with a scrubbed progress p
  (0 to 1, from ScrollTrigger over the length of .sol__hold).

  It tells the rest of the page how far the reveal is with a `sol:reveal` event on .sol
  (detail.p, and detail.first for the reading taken at load), which starts The solution's
  entrance (solution-entrance.ts). Off with prefers-reduced-motion.

  Numbers to tune: COLS and BEAT in pixel-breakup.ts. The length of the reveal and the hold after
  it are CSS: --sol-reveal and --sol-hold in index.astro.
*/
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { createBreakup } from './pixel-breakup';
import { screenHeight } from './viewport';

gsap.registerPlugin(ScrollTrigger);

export function initSolutionReveal(sol: HTMLElement) {
  const cover = sol.querySelector<HTMLElement>('.sol__cover');
  const problem = sol.querySelector<HTMLElement>('.problem');
  const wait = sol.querySelector<HTMLElement>('.sol__wait');
  const hold = sol.querySelector<HTMLElement>('.sol__hold');
  if (!cover || !problem || !wait || !hold) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  let p = 0;
  let first = true;
  const breakup = createBreakup({
    target: problem,
    // the sticky pin needs the height of What we do
    onBuild: ({ H }) => cover.style.setProperty('--cover-h', `${H}px`),
  });
  const build = () => breakup.build();

  const emit = () => {
    sol.dispatchEvent(new CustomEvent('sol:reveal', { detail: { p, first } }));
    first = false;
  };

  const set = (next: number) => {
    next = Math.min(1, Math.max(0, next));
    if (next === p && !first) return;
    p = next;
    breakup.set(p);
    emit();
  };

  build();

  const st = ScrollTrigger.create({
    trigger: cover,
    // the pin starts when the bottom edge of What we do reaches the bottom of the screen, and the
    // first pixel goes one .sol__wait of scrolling later
    start: () => `top+=${Math.max(0, problem.offsetHeight - screenHeight()) + wait.offsetHeight} top`,
    end: () => `+=${hold.offsetHeight}`,
    invalidateOnRefresh: true,
    onRefresh: (self) => {
      build();
      set(self.progress);
    },
    onUpdate: (self) => set(self.progress),
  });

  // the cover changes height with the page scale and when the fonts arrive
  let raf = 0;
  new ResizeObserver(() => {
    cover.style.setProperty('--cover-h', `${problem.offsetHeight}px`);
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => ScrollTrigger.refresh());
  }).observe(problem);
  document.fonts?.ready.then(() => ScrollTrigger.refresh());

  // Lenis: update ScrollTrigger in the same frame as the scroll
  const hook = () => {
    const lenis = (window as unknown as { lenis?: { on: (e: string, f: () => void) => void } }).lenis;
    if (lenis) lenis.on('scroll', ScrollTrigger.update);
    return !!lenis;
  };
  if (!hook()) {
    document.addEventListener('DOMContentLoaded', hook, { once: true });
    window.addEventListener('load', hook, { once: true });
  }

  // dev only: window.__solReveal(0.5) sets the reveal by hand, without scrolling
  if (import.meta.env?.DEV) {
    (window as unknown as Record<string, unknown>).__solReveal = (v: number) => set(v);
    (window as unknown as Record<string, unknown>).__solST = st;
  }
}
