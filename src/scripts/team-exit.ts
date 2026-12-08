/*
  People -> FAQ, built like The solution -> Products (solution-exit.ts). A trial from 2026-12-07.

  People scrolls until its bottom edge reaches the bottom of the screen, stays pinned there for
  --tf-exit of scrolling (index.astro) and breaks up into square pixels, bottom first, each with an
  orange beat before it goes. The FAQ sits right under it (index.astro pulls it up by one screen) and
  scrolls up into the holes as they open. When the last pixel is gone the FAQ is at the top of the
  screen and the page goes on. Scrolling back refills the holes.

  The earlier version, where People scrolls with the page while it breaks up (scroll-breakup.ts), is
  kept: see TEAM_EXIT in Team.astro.

  The layout (sticky People, pulled-up FAQ) is CSS in index.astro, switched on by `.is-pinned` on the
  .tf wrapper, which this script adds. Without the script, or with prefers-reduced-motion, the two
  sections follow each other as a plain list.

  Numbers to tune: the length is --tf-exit in index.astro; COLS and BEAT live in pixel-breakup.ts.
*/
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { createBreakup } from './pixel-breakup';
import { screenHeight } from './viewport';

gsap.registerPlugin(ScrollTrigger);

export function initTeamExit(team: HTMLElement) {
  const wrap = team.closest<HTMLElement>('.tf');
  const cover = wrap?.querySelector<HTMLElement>('.tf__cover');
  const hold = wrap?.querySelector<HTMLElement>('.tf__hold');
  if (!wrap || !cover || !hold) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // People is pinned with its bottom edge on the bottom of the screen: top = screen height - its height
  const measure = () => wrap.style.setProperty('--team-h', `${team.offsetHeight}px`);
  measure();
  wrap.classList.add('is-pinned');

  const breakup = createBreakup({ target: team });
  breakup.build();

  const st = ScrollTrigger.create({
    trigger: cover,
    // pinned for the last stretch of the cover: from one screen plus the exit before it ends, to one
    // screen before it ends
    start: () => `bottom-=${screenHeight() + hold.offsetHeight} top`,
    end: () => `bottom-=${screenHeight()} top`,
    invalidateOnRefresh: true,
    onRefresh: (self) => {
      measure();
      breakup.build();
      breakup.set(self.progress);
    },
    onUpdate: (self) => breakup.set(self.progress),
  });

  // People changes size with the window
  let raf = 0;
  new ResizeObserver(() => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      measure();
      ScrollTrigger.refresh();
    });
  }).observe(team);

  // dev only: window.__teamExit(0.5) sets the break-up by hand, without scrolling
  if (import.meta.env?.DEV) {
    (window as unknown as Record<string, unknown>).__teamExit = (v: number) => breakup.set(v);
    (window as unknown as Record<string, unknown>).__teamExitST = st;
  }
}
