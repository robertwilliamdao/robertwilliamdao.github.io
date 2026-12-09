// Case studies: the line under the open case in the menu fills from left to right, then the next
// case opens (the length of one case is CASE_DURATION in src/data/cases.ts, 20 seconds).
//
// - Only cases with content are in the cycle (a case without content has a disabled menu button).
//   With a single case the line fills and starts again on the same case.
// - The timer runs only while the menu is on screen. It stops while a menu button has keyboard
//   focus and while the tab is in the background. The pointer over the menu does not stop it.
// - A click on a case opens it and starts its line from the beginning.
// - When another case opens, everything that differs changes with a short animation: the two
//   charts (case-charts-anim.ts) and the words, numbers and photo (case-text-anim.ts). The menu
//   tab only fades its colour (CSS in CaseStudies.astro).
// - With prefers-reduced-motion nothing runs: the line keeps its static Figma length and the cases
//   change only on a click.
//
// The markup is in CaseStudies.astro: the menu buttons are .cases__link[data-case-id], each has a
// .cases__bar, and the content of a case is every [data-case-panel="<id>"].

import { animateCaseCharts } from './case-charts-anim';
import { animateCaseText } from './case-text-anim';
import { isPhone, isTablet } from './viewport';

const DEFAULT_DURATION = 20000;

export function initCaseAutoplay(root: HTMLElement) {
  const duration = Number(root.dataset.duration) || DEFAULT_DURATION;
  const buttons = Array.from(root.querySelectorAll<HTMLButtonElement>('.cases__link'));
  const panels = Array.from(root.querySelectorAll<HTMLElement>('[data-case-panel]'));
  const list = root.querySelector<HTMLElement>('.cases__list');
  if (!buttons.length || !list) return;

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  let index = Math.max(
    0,
    buttons.findIndex((b) => b.getAttribute('aria-current') === 'true'),
  );
  let anim: Animation | null = null;
  let inView = false;
  let focused = false;

  /** the next case with content after i, wrapping around; i itself when it is the only one */
  const nextReady = (i: number) => {
    for (let k = 1; k <= buttons.length; k++) {
      const j = (i + k) % buttons.length;
      if (!buttons[j].disabled) return j;
    }
    return i;
  };

  /*
    Phone: the headline and the summary over the card are longer in one case than in another. When they
    are above the screen (you are reading the card), the page moves with their height, so the card stays
    where it is. When you can see them, they glide and push the card, as on desktop.
  */
  const above = () => Array.from(root.querySelectorAll<HTMLElement>('.cases__main:not([hidden]) .cases__headline, .cases__context:not([hidden])'));
  const tall = (els: HTMLElement[]) => els.reduce((sum, el) => sum + el.getBoundingClientRect().height, 0);
  let holding: ResizeObserver | null = null;
  let release = 0;
  /* Chrome moves the page for such a change on its own (scroll anchoring) and Safari does not: it is
     switched off while the card is held, so the page moves once, the same in both. */
  const anchor = (on: boolean) => (document.documentElement.style.overflowAnchor = on ? '' : 'none');
  const letGo = () => {
    window.clearTimeout(release);
    holding?.disconnect();
    holding = null;
    anchor(true);
  };
  const holdCard = (was: number) => {
    const els = above();
    let total = was;
    let rest = 0;
    const follow = () => {
      const now = tall(els);
      rest += now - total;
      total = now;
      const px = Math.round(rest);
      if (!px) return;
      rest -= px;
      window.scrollBy({ top: px, behavior: 'instant' });
    };
    follow();
    holding = new ResizeObserver(follow); // runs after layout and before paint, so no frame shows the shift
    els.forEach((el) => holding!.observe(el));
    release = window.setTimeout(letGo, 2600); // the change of the words takes 2.2 s
  };

  /** show case i: the menu state and its panels */
  const show = (i: number) => {
    const openPanel = (cls: string) => panels.find((p) => p.classList.contains(cls) && !p.hidden) ?? null;
    const before = openPanel('cases__main');
    const beforeCtx = openPanel('cases__context');
    letGo();
    const card = before?.querySelector('.ccard');
    // the phone and the tablet keep their tabs at the bottom, so the card being read must not jump
    const reading = (isPhone() || isTablet()) && !!card && card.getBoundingClientRect().top < window.innerHeight * 0.15;
    const was = reading ? tall(above()) : 0;
    if (reading) anchor(false);
    buttons.forEach((b, k) => {
      const on = k === i;
      b.closest('.cases__item')?.classList.toggle('is-active', on);
      if (on) b.setAttribute('aria-current', 'true');
      else b.removeAttribute('aria-current');
    });
    // phone: the tabs are wider than the screen, so the open one is brought into view (sideways only)
    const tab = buttons[i].closest<HTMLElement>('.cases__item');
    if (tab && list.scrollWidth > list.clientWidth) {
      const a = tab.getBoundingClientRect();
      const b = list.getBoundingClientRect();
      const pad = parseFloat(getComputedStyle(list).paddingLeft) || 0; // the open tab stops at the page margin
      const by = a.left < b.left + pad ? a.left - b.left - pad : a.right > b.right - pad ? a.right - b.right + pad : 0;
      if (by) list.scrollBy({ left: by, behavior: reduce.matches ? 'auto' : 'smooth' });
    }
    const id = buttons[i].dataset.caseId;
    panels.forEach((p) => {
      p.hidden = p.dataset.casePanel !== id;
    });
    // another case opened: everything that differs changes from what was on screen
    const after = openPanel('cases__main');
    if (before && after && before !== after && !reduce.matches) {
      animateCaseCharts(after, before);
      animateCaseText({ main: after, ctx: openPanel('cases__context') }, { main: before, ctx: beforeCtx });
    }
    if (reading && before !== after) holdCard(was);
  };

  /** the line runs only while the menu is visible and nobody is holding it with the keyboard */
  const sync = () => {
    if (!anim) return;
    const run = inView && !focused && !document.hidden;
    if (run && anim.playState === 'paused') anim.play();
    else if (!run && anim.playState === 'running') anim.pause();
  };

  const stop = () => {
    anim?.cancel();
    anim = null;
    root.classList.remove('is-playing');
  };

  const start = (i: number) => {
    stop();
    index = i;
    show(i);
    if (reduce.matches) return;

    root.classList.add('is-playing');
    const bar = buttons[i].querySelector<HTMLElement>('.cases__bar');
    if (!bar) return;
    const mine = bar.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], {
      duration,
      easing: 'linear',
      fill: 'both',
    });
    anim = mine;
    mine.onfinish = () => {
      if (anim === mine) start(nextReady(i));
    };
    // created paused when the menu is off screen; the observer below starts it
    if (!inView) mine.pause();
    sync();
  };

  buttons.forEach((b, i) => {
    b.addEventListener('click', () => {
      if (i !== index) start(i);
    });
  });

  // keyboard focus pauses the timer; a mouse click and the pointer over the menu do not
  list.addEventListener('focusin', () => {
    focused = !!list.querySelector(':focus-visible');
    sync();
  });
  list.addEventListener('focusout', () => {
    focused = false;
    sync();
  });
  document.addEventListener('visibilitychange', sync);

  // The photos of the other cases are lazy and sit in hidden panels, so they would start to load only when
  // their case opens, in the middle of the photo fade. They are fetched once the menu is first on screen.
  let warmed = false;
  const warmPhotos = () => {
    if (warmed) return;
    warmed = true;
    root.querySelectorAll<HTMLImageElement>('.cases__photo').forEach((img) => {
      const src = img.getAttribute('src');
      if (src) new Image().src = src;
    });
  };

  new IntersectionObserver(
    ([entry]) => {
      inView = entry.isIntersecting;
      if (inView) warmPhotos();
      sync();
    },
    { threshold: 0 },
  ).observe(list);

  reduce.addEventListener('change', () => start(index));

  start(index);
}
