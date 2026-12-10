// Case studies: the menu opens a case.
//
// - A case changes only when the reader asks for it: a click, or Tab to a case and Enter or Space (the
//   menu items are buttons). The cases used to change by themselves every 20 seconds, with a line that
//   filled under the open case; that was taken out for the Developer Award audit (user, 2026-12-10),
//   because content that changes by itself must be stoppable (WCAG 2.2.2). On desktop the line under the
//   open case fills its row, and draws in and out on a change (CSS in CaseStudies.astro).
// - Only cases with content can be opened (a case without content has a disabled menu button).
// - On the phone and the tablet a tap also takes the page back up to the start of that case (user, 2026-12-10).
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

/** phone and tablet: seconds of the glide up to the start of a case after a tap, and the room left over its headline (rem, under the sticky nav) */
const GLIDE = 0.9;
const GLIDE_GAP = 2.4;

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

  /*
    Phone and tablet: the page glides up until the headline of the case sits just under the sticky nav, so the new
    case is read from its start. Only ever up. The nav comes out by itself on the way (site-nav.ts).
  */
  const toStart = () => {
    const body = root.querySelector<HTMLElement>('.cases__body');
    if (!body) return false;
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    const nav = document.querySelector<HTMLElement>('.sitenav')?.offsetHeight ?? 0;
    // the headline is the first thing in the body, under its top padding
    const headline = body.getBoundingClientRect().top + parseFloat(getComputedStyle(body).paddingTop);
    const by = headline - nav - GLIDE_GAP * rem;
    if (by > -2) return false; // already at the start, or above it
    const y = window.scrollY + by;
    const lenis = (window as { lenis?: { scrollTo(to: number, o?: object): void } }).lenis;
    const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    if (lenis && !reduce.matches) lenis.scrollTo(y, { duration: GLIDE, easing: ease });
    else window.scrollTo({ top: y, behavior: 'instant' });
    return true;
  };

  /** show case i: the menu state and its panels; tapped = the reader asked for it (false for the first one, at load) */
  const show = (i: number, tapped: boolean) => {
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
      const open = p.dataset.casePanel === id;
      // the charts of a case wait in a template until it is first opened (CaseStudies.astro)
      if (open) p.querySelectorAll<HTMLTemplateElement>('template[data-case-chart]').forEach((t) => t.replaceWith(t.content));
      p.hidden = !open;
    });
    // another case opened: everything that differs changes from what was on screen
    const after = openPanel('cases__main');
    if (before && after && before !== after && !reduce.matches) {
      animateCaseCharts(after, before);
      animateCaseText({ main: after, ctx: openPanel('cases__context') }, { main: before, ctx: beforeCtx });
    }
    // while the words change height the browser must not correct the scroll under the glide
    if (tapped && (isPhone() || isTablet()) && before !== after && toStart()) {
      anchor(false);
      release = window.setTimeout(letGo, 2600); // the change of the words takes 2.2 s
    }
  };

  buttons.forEach((b, i) => {
    b.addEventListener('click', () => {
      if (i === index) return;
      index = i;
      show(i, true);
    });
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
    ([entry], io) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      warmPhotos();
    },
    { threshold: 0 },
  ).observe(list);

  show(index, false);
}
