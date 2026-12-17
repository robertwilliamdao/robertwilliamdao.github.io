// Depth for the hero reveal (index.astro): while the hero scrolls away, the airport under it is
// pinned. This script only measures how far the hero has gone and publishes it as two numbers on
// .reveal (so the hero and the box under it both see them), and the CSS in index.astro and Hero.astro
// turns them into depth:
//
//   --p  0 to 1, how far the hero has scrolled away (linear)
//   --e  the same, eased out (fast at first, then settles), used for things that move into place
//
// Every look value (shadow, dimming, zoom, how far each layer travels) is in index.astro, so a
// change of feel is a change of numbers there. The script adds .is-depth on .reveal; without it
// (no script, reduced motion) the airport shows exactly as in Figma.
//
// Phone and tablet: where the browser has scroll-driven animations, the script only adds .is-depth and
// the CSS animations in index.astro do the rest, so the photo stays with the finger. --p and --e are not
// set. Without them the tablet measures against the height of the photo: that is how far the hero has to
// go to uncover it.
import { isPhone, isTablet } from './viewport';

const clamp = (v: number) => Math.min(1, Math.max(0, v));

export function initRevealDepth(root: HTMLElement) {
  const hero = root.querySelector<HTMLElement>('.hero');
  const under = root.querySelector<HTMLElement>('.reveal__under');
  if (!hero || !under) return;

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  let last = -1;
  let queued = false;

  const update = () => {
    queued = false;
    // .reveal starts at the top of the page, so its top edge moves up by the scrolled distance
    const span = isTablet() ? under.querySelector<HTMLElement>('.airport')!.offsetHeight : hero.offsetHeight;
    // a hero taller than the screen (an industry page's, on a desktop) is read first: it starts to leave once
    // its foot is on screen. The home hero is one screen tall, so it leaves from the first pixel
    const lead = isTablet() ? 0 : Math.max(0, hero.offsetHeight - window.innerHeight);
    const p = clamp((-root.getBoundingClientRect().top - lead) / (span - lead));
    if (p === last) return;
    last = p;
    const rest = 1 - p;
    root.style.setProperty('--p', p.toFixed(4));
    root.style.setProperty('--e', (1 - rest * rest * rest).toFixed(4));
  };

  const queue = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(update);
  };

  // on the phone and the tablet the browser runs the motion from the scroll itself (index.astro): nothing to measure
  const byCss = (isPhone() || isTablet()) && CSS.supports('animation-timeline: scroll()');

  const start = () => {
    root.classList.add('is-depth');
    if (byCss) return;
    last = -1;
    update();
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
  };

  const stop = () => {
    root.classList.remove('is-depth');
    window.removeEventListener('scroll', queue);
    window.removeEventListener('resize', queue);
    root.style.removeProperty('--p');
    root.style.removeProperty('--e');
  };

  if (!reduce.matches) start();
  reduce.addEventListener('change', () => (reduce.matches ? stop() : start()));
}
