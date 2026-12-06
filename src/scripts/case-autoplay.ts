// Case studies: the line under the open case in the menu fills from left to right, then the next
// case opens (the length of one case is CASE_DURATION in src/data/cases.ts, 20 seconds).
//
// - Only cases with content are in the cycle (a case without content has a disabled menu button).
//   With a single case the line fills and starts again on the same case.
// - The timer runs only while the menu is on screen, and stops while the pointer is over the menu,
//   while a menu button has keyboard focus, and while the tab is in the background.
// - A click on a case opens it and starts its line from the beginning.
// - With prefers-reduced-motion nothing runs: the line keeps its static Figma length and the cases
//   change only on a click.
//
// The markup is in CaseStudies.astro: the menu buttons are .cases__link[data-case-id], each has a
// .cases__bar, and the content of a case is every [data-case-panel="<id>"].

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
  let hovering = false;
  let focused = false;

  /** the next case with content after i, wrapping around; i itself when it is the only one */
  const nextReady = (i: number) => {
    for (let k = 1; k <= buttons.length; k++) {
      const j = (i + k) % buttons.length;
      if (!buttons[j].disabled) return j;
    }
    return i;
  };

  /** show case i: the menu state and its panels */
  const show = (i: number) => {
    buttons.forEach((b, k) => {
      const on = k === i;
      b.closest('.cases__item')?.classList.toggle('is-active', on);
      if (on) b.setAttribute('aria-current', 'true');
      else b.removeAttribute('aria-current');
    });
    const id = buttons[i].dataset.caseId;
    panels.forEach((p) => {
      p.hidden = p.dataset.casePanel !== id;
    });
  };

  /** the line runs only while the menu is visible and nobody is holding it */
  const sync = () => {
    if (!anim) return;
    const run = inView && !hovering && !focused && !document.hidden;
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

  list.addEventListener('pointerenter', (e) => {
    if (e.pointerType !== 'mouse') return;
    hovering = true;
    sync();
  });
  list.addEventListener('pointerleave', () => {
    hovering = false;
    sync();
  });
  // keyboard focus pauses the timer; a mouse click does not
  list.addEventListener('focusin', () => {
    focused = !!list.querySelector(':focus-visible');
    sync();
  });
  list.addEventListener('focusout', () => {
    focused = false;
    sync();
  });
  document.addEventListener('visibilitychange', sync);

  new IntersectionObserver(
    ([entry]) => {
      inView = entry.isIntersecting;
      sync();
    },
    { threshold: 0 },
  ).observe(list);

  reduce.addEventListener('change', () => start(index));

  start(index);
}
