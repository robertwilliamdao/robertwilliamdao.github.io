// Case studies: the menu opens a case, and on desktop the cases take turns.
//
// - A click on a case opens it, or Tab to a case and Enter or Space (the menu items are buttons).
// - Desktop with a mouse (user, 2026-12-10): the line under the open case fills from left to right in
//   SECONDS, then the next case opens. A click anywhere else in the case stops it where it is, the next
//   click lets it go on; the cursor says Pause or Resume (cursor-follower.ts reads data-cursor-media).
//   Content that changes by itself must be stoppable (WCAG 2.2.2): it also waits while keyboard focus is
//   inside, and a case chosen from the keyboard stays. It runs only while the menu is on screen.
// - Touch screens, tablet, phone and reduced motion have no timer. On the other desktop screens the line
//   under the open case fills its row, and draws in and out on a change (CSS in CaseStudies.astro).
// - Only cases with content can be opened (a case without content has a disabled menu button).
// - On the phone and the tablet a tap also takes the page back up to the start of that case (user, 2026-12-10).
// - The footer's "Success stories" open a case from outside (the "case-open" event and data-open on the section,
//   anchor-scroll.ts).
// - When another case opens, everything that differs changes with a short animation: the two
//   charts (case-charts-anim.ts) and the words, numbers and photo (case-text-anim.ts). The menu
//   tab only fades its colour (CSS in CaseStudies.astro). With prefers-reduced-motion the case
//   changes at once.
//
// The markup is in CaseStudies.astro: the menu buttons are .cases__link[data-case-id], and the
// content of a case is every [data-case-panel="<id>"]. The two charts of a case that has not been
// opened yet are not in the page: they wait in <template data-case-chart> and are put in here.

import { animateCaseCharts } from './case-charts-anim';
import { animateCaseText } from './case-text-anim';
import { isPhone, isTablet } from './viewport';

/** phone and tablet: seconds of the glide up to the start of a case after a pick */
const GLIDE = 0.9;

/** seconds a case stays before the next one opens */
const SECONDS = 8;
/** how a line leaves its row, or draws in when its case is chosen while the timer is stopped */
const LINE = { duration: 800, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' };

export function initCaseMenu(root: HTMLElement) {
  const buttons = Array.from(root.querySelectorAll<HTMLButtonElement>('.cases__link'));
  const panels = Array.from(root.querySelectorAll<HTMLElement>('[data-case-panel]'));
  const list = root.querySelector<HTMLElement>('.cases__list');
  if (!buttons.length || !list) return;

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  let index = Math.max(
    0,
    buttons.findIndex((b) => b.getAttribute('aria-current') === 'true'),
  );

  /* Chrome moves the page for a change of height on its own (scroll anchoring) and Safari does not: it is
     switched off while the page glides to the start of a case, so the page moves once, the same in both. */
  let release = 0;
  const anchor = (on: boolean) => (document.documentElement.style.overflowAnchor = on ? '' : 'none');
  const letGo = () => {
    window.clearTimeout(release);
    anchor(true);
  };

  /* ---------- phone and tablet: the list of cases unfolds under the name of the open one (CaseStudies.astro) ---------- */
  const menu = root.querySelector<HTMLElement>('.cases__menu');
  const pick = root.querySelector<HTMLButtonElement>('.cases__pick');
  const isUnfolded = () => pick?.getAttribute('aria-expanded') === 'true';
  const unfold = (on: boolean) => pick?.setAttribute('aria-expanded', String(on));
  pick?.addEventListener('click', () => unfold(!isUnfolded()));
  // a touch anywhere else folds it, a swipe over the page included
  document.addEventListener('pointerdown', (e) => {
    if (isUnfolded() && !menu?.contains(e.target as Node)) unfold(false);
  });
  menu?.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !isUnfolded()) return;
    unfold(false);
    pick?.focus();
  });
  menu?.addEventListener('focusout', (e) => {
    const to = e.relatedTarget as Node | null;
    if (to && !menu.contains(to)) unfold(false);
  });

  /*
    Phone and tablet: the page glides up to the start of the case just picked, so it is read from there. Only ever
    up. The nav comes out by itself on the way (site-nav.ts).
  */
  const toStart = () => {
    const body = root.querySelector<HTMLElement>('.cases__body');
    if (!body) return false;
    const nav = document.querySelector<HTMLElement>('.sitenav')?.offsetHeight ?? 0;
    // the top of the case body goes under the nav: the picker sits in the body's top padding there, and the case
    // reads as it first did (case-tabs.ts shows the picker from the same line)
    const by = body.getBoundingClientRect().top - nav;
    if (by > -2) return false; // already at the start, or above it
    const y = window.scrollY + by;
    const lenis = (window as { lenis?: { scrollTo(to: number, o?: object): void } }).lenis;
    const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    if (lenis && !reduce.matches) lenis.scrollTo(y, { duration: GLIDE, easing: ease });
    else window.scrollTo({ top: y, behavior: 'instant' });
    return true;
  };

  /** show case i: the menu state and its panels; tapped = the reader picked it here; animate = false at load */
  const show = (i: number, tapped: boolean, animate = true) => {
    const openPanel = (cls: string) => panels.find((p) => p.classList.contains(cls) && !p.hidden) ?? null;
    const before = openPanel('cases__main');
    const beforeCtx = openPanel('cases__context');
    letGo();
    // the cursor's counter (cursor-follower.ts) shows the open case
    root.querySelector('[data-cursor-count]')?.setAttribute('data-cursor-current', String(i + 1));
    buttons.forEach((b, k) => {
      const on = k === i;
      b.closest('.cases__item')?.classList.toggle('is-active', on);
      if (on) b.setAttribute('aria-current', 'true');
      else b.removeAttribute('aria-current');
    });
    // phone and tablet: the picker says which case is open
    const name = pick?.querySelector('.cases__pick-name');
    if (name) name.textContent = buttons[i].querySelector('.cases__name')?.textContent ?? '';
    const id = buttons[i].dataset.caseId;
    panels.forEach((p) => {
      const open = p.dataset.casePanel === id;
      // the charts of a case wait in a template until it is first opened (CaseStudies.astro)
      if (open) p.querySelectorAll<HTMLTemplateElement>('template[data-case-chart]').forEach((t) => t.replaceWith(t.content));
      p.hidden = !open;
    });
    // another case opened: everything that differs changes from what was on screen
    const after = openPanel('cases__main');
    if (animate && before && after && before !== after && !reduce.matches) {
      animateCaseCharts(after, before);
      animateCaseText({ main: after, ctx: openPanel('cases__context') }, { main: before, ctx: beforeCtx });
    }
    // while the words change height the browser must not correct the scroll under the glide
    if (tapped && (isPhone() || isTablet()) && before !== after && toStart()) {
      anchor(false);
      release = window.setTimeout(letGo, 2600); // the change of the words takes 2.2 s
    }
  };

  /* ---------- the timer ---------- */
  const body = root.querySelector<HTMLElement>('.cases__body');
  // it needs a mouse to stop it with, so there is none on a touch screen, and none with reduced motion
  const auto = window.matchMedia('(min-width: 1101px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  let clock: Animation | null = null; // the open case's line while it counts
  let stopped = false; // the reader stopped it
  let held = false; // keyboard focus is inside
  let inView = false;

  const bar = (i: number) => buttons[i].querySelector<HTMLElement>('.cases__bar')!;
  const clear = (i: number) => bar(i).getAnimations().forEach((a) => a.cancel());
  /** how full the open case's line is, 0 to 1; without a clock it is whole */
  const level = () => (clock ? (clock.effect?.getComputedTiming().progress ?? 0) : 1);
  /** the next case with content after i, wrapping around */
  const next = (i: number) => {
    for (let k = 1; k <= buttons.length; k++) {
      const j = (i + k) % buttons.length;
      if (!buttons[j].disabled) return j;
    }
    return i;
  };

  /** the timer and the cursor, from the state of things */
  const sync = () => {
    const on = auto.matches;
    root.classList.toggle('is-timed', on);
    if (on) body?.setAttribute('data-cursor-media', stopped ? 'paused' : 'playing');
    else body?.removeAttribute('data-cursor-media');
    window.dispatchEvent(new Event('cursor-refresh'));
    if (!clock || clock.playState === 'finished') return;
    if (on && !stopped && !held && inView && !document.hidden) clock.play();
    else clock.pause();
  };

  /** the line of case i counts its seconds; at the end the next case opens */
  const count = (i: number, delay = 0) => {
    const mine = bar(i).animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], {
      duration: SECONDS * 1000,
      delay,
      easing: 'linear',
      fill: 'forwards',
    });
    mine.onfinish = () => {
      if (clock === mine) open(next(index), false);
    };
    clock = mine;
  };
  /** a line leaves its row: its start runs to where its end is */
  const leave = (i: number, from: number) => {
    bar(i).animate([{ transform: `translateX(0%) scaleX(${from})` }, { transform: `translateX(${from * 100}%) scaleX(0)` }], LINE);
  };
  /** chosen while the timer is stopped: the line draws in and stays */
  const draw = (i: number) => {
    bar(i).animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { ...LINE, fill: 'forwards' });
  };

  /** open another case */
  const open = (i: number, tapped: boolean) => {
    const from = index;
    const full = level();
    clock = null;
    if (auto.matches) clear(from);
    index = i;
    show(i, tapped);
    if (!auto.matches) return;
    leave(from, full);
    if (stopped) draw(i);
    else count(i);
    sync();
  };

  buttons.forEach((b, i) => {
    b.addEventListener('click', (e) => {
      if (e.detail === 0) stopped = true; // from the keyboard: there is no click to stop it with, so it stays
      // phone and tablet: the list folds on a pick; from the keyboard the focus goes back to the picker, not into a hidden list
      if (isUnfolded()) {
        unfold(false);
        if (e.detail === 0) pick?.focus();
      }
      if (i !== index) open(i, true);
      else sync();
    });
  });

  // a click anywhere else in the case stops the timer, the next one lets it go on
  const onControl = (e: Event) => !!(e.target as Element).closest('a, button, input, [data-cursor-item]');
  let pressX = 0;
  let pressY = 0;
  body?.addEventListener('mousedown', (e) => {
    pressX = e.clientX;
    pressY = e.clientY;
    // Quick clicks are clicks too. Left to the browser the second one selects a word and the third a paragraph,
    // and with words selected the clicks after it were taken for a copy: the timer stopped answering (user, 2026-12-11).
    if (auto.matches && e.detail > 1 && !onControl(e)) e.preventDefault();
  });
  body?.addEventListener('click', (e) => {
    if (!auto.matches || onControl(e)) return;
    if (Math.hypot(e.clientX - pressX, e.clientY - pressY) > 4) return; // a drag over words to copy them
    stopped = !stopped;
    // chosen while stopped, so its line is whole: it leaves the row and counts from the start
    if (!stopped && !clock) {
      clear(index);
      count(index, LINE.duration);
      leave(index, 1);
    }
    sync();
  });

  body?.addEventListener('focusin', () => {
    held = !!body.querySelector(':focus-visible');
    sync();
  });
  body?.addEventListener('focusout', () => {
    held = false;
    sync();
  });
  document.addEventListener('visibilitychange', sync);
  auto.addEventListener('change', () => {
    clock = null;
    buttons.forEach((_, i) => clear(i));
    if (auto.matches) (stopped ? draw : count)(index);
    sync();
  });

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
  ).observe((isPhone() || isTablet()) && body ? body : list); // phone and tablet: the list is folded away until it is asked for

  /* ---------- a case asked for from outside the menu (the footer, anchor-scroll.ts) ---------- */
  const indexOf = (id: string | undefined) => buttons.findIndex((b) => b.dataset.caseId === id && !b.disabled);
  root.addEventListener('case-open', (e) => {
    const { id, byKey } = (e as CustomEvent<{ id: string; byKey: boolean }>).detail;
    const i = indexOf(id);
    if (i < 0) return;
    if (byKey) stopped = true; // chosen from the keyboard: it stays
    if (i !== index) open(i, false);
    else {
      if (clock) clock.currentTime = 0; // the one asked for gets its full time
      sync();
    }
  });

  // the page may have been opened on a case before this ran: it shows at once, with no change to watch
  const asked = indexOf(root.dataset.open);
  if (asked >= 0) index = asked;
  show(index, false, false);
  if (auto.matches) count(index);
  sync();
}
