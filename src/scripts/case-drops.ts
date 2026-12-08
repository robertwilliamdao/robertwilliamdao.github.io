// Case studies on the phone: the two charts fold under their headers, and the wide one is swiped
// sideways with a line under it showing the part in view. Every case has its own copy of both charts,
// so a header opens or closes that chart in all of them: the choice stays when the case changes.
// On desktop the headers and the line are not shown (CaseStudies.astro), so nothing here is reached.

import { ScrollTrigger } from 'gsap/ScrollTrigger';

export function initCaseDrops(root: HTMLElement) {
  // A chart folding, or a case with longer text, changes the height of this section. The scroll effects
  // further down the page (People -> FAQ) have measured where they start, so they measure again.
  let height = root.offsetHeight;
  let timer = 0;
  new ResizeObserver(() => {
    if (root.offsetHeight === height) return;
    height = root.offsetHeight;
    window.clearTimeout(timer);
    timer = window.setTimeout(() => ScrollTrigger.refresh(), 150);
  }).observe(root);

  root.querySelectorAll<HTMLButtonElement>('.cdrop__head').forEach((head) => {
    head.addEventListener('click', () => {
      const name = head.closest<HTMLElement>('[data-drop]')?.dataset.drop;
      const open = head.getAttribute('aria-expanded') !== 'true';
      root.querySelectorAll<HTMLElement>(`[data-drop="${name}"]`).forEach((drop) => {
        drop.classList.toggle('is-open', open);
        drop.querySelector('.cdrop__head')?.setAttribute('aria-expanded', String(open));
      });
    });
  });

  root.querySelectorAll<HTMLElement>('[data-chart-scroll]').forEach((box) => {
    const thumb = box.parentElement?.querySelector<HTMLElement>('[data-chart-thumb]');
    if (!thumb) return;
    const draw = () => {
      if (!box.scrollWidth) return; // the case is not the one on screen
      thumb.style.setProperty('--size', String(box.clientWidth / box.scrollWidth));
      thumb.style.setProperty('--at', String(box.scrollLeft / box.scrollWidth));
    };
    box.addEventListener('scroll', draw, { passive: true });
    new ResizeObserver(draw).observe(box);
  });
}
