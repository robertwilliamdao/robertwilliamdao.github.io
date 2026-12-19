/*
  The list of parts on the privacy page (desktop and tablet: the list at the left, phone: the picker at the top of
  the screen). It does three things:
    1. the part that is being read is marked (aria-current) in the lists and named in the picker. A part counts as
       read once its top has passed a line near the top of the screen: READ_LINE of the screen height, but
       never lower than READ_MAX rem. That cap keeps a part that was just opened by a click the open one, even
       when the next part is short and the screen is tall;
    2. a click on an item goes to its part (through the page's smooth scroll when it runs) and marks it
       at once; the marks wait for the scroll to end, so the items it passes do not flicker;
    3. the phone's picker is the one of the case studies, on cream (user, 2026-12-19): it waits above the screen,
       slides down when the text reaches the top and back up when the reader leaves it, and unfolds the list of
       parts (fold-list.ts, shared with the case studies). This says when, with .is-reading on the page; the slide
       is CSS in Privacy.astro.
  The link "Privacy & notices" of the footer is marked as the current page here (page-transition.ts takes a click
  on it to the top).
  Numbers to tune: READ_LINE, READ_MAX, LEAVE.
*/
import { GLIDE, glideEase, initFoldList } from './fold-list';

/** how far down the screen the line is, as a share of the screen height */
const READ_LINE = 0.35;
/** and the lowest it goes, in rem (the shortest part is 21rem from the top of the next one, 4rem of it above the click stop) */
const READ_MAX = 18;
/** how long the marks wait after a click (ms): the scroll has ended by then */
const CLICK_HOLD = 1400;
/**
  the picker goes when the end of the text has gone up past this share of the screen height. The case studies' goes
  at half a screen; here the last part is short, and picking it must not send the picker away
*/
const LEAVE = 0.2;

type Lenis = { scrollTo(target: number, options?: object): void };

export function initPrivacyToc(root: HTMLElement) {
  const sections = Array.from(root.querySelectorAll<HTMLElement>('[data-section]'));
  const links = Array.from(root.querySelectorAll<HTMLAnchorElement>('[data-link]'));
  const content = root.querySelector<HTMLElement>('[data-content]');
  const pick = root.querySelector<HTMLButtonElement>('[data-pick]');
  const pickName = root.querySelector<HTMLElement>('[data-pick-name]');
  const list = initFoldList(root.querySelector<HTMLElement>('[data-menu]'), pick);
  if (!sections.length || !content) return;

  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  const phone = window.matchMedia('(max-width: 767px)');
  const lenis = () => (window as unknown as { lenis?: Lenis }).lenis;
  const rem = () => parseFloat(getComputedStyle(document.documentElement).fontSize) || 10;

  const navHeight = () => document.querySelector<HTMLElement>('.sitenav')?.offsetHeight ?? 0;

  let current = sections[0].id;
  let hold = 0;

  const mark = (id: string) => {
    if (id === current) return;
    current = id;
    links.forEach((a) => {
      if (a.dataset.link === id) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
    const name = links.find((a) => a.dataset.link === id)?.firstElementChild?.textContent;
    if (pickName && name) pickName.textContent = name;
  };

  const update = () => {
    const vh = window.innerHeight;
    if (performance.now() > hold) {
      let id = sections[0].id;
      for (const s of sections) {
        if (s.getBoundingClientRect().top <= Math.min(vh * READ_LINE, READ_MAX * rem())) id = s.id;
        else break;
      }
      mark(id);
    }
    const box = content.getBoundingClientRect();
    // the first part has come as high as a pick puts it: under the sticky nav and the picker
    const margin = parseFloat(getComputedStyle(sections[0]).scrollMarginTop) || 0;
    const reading = box.top <= navHeight() + margin + 2 && box.bottom >= vh * LEAVE;
    root.classList.toggle('is-reading', reading);
    if (!reading) list.unfold(false); // the list goes with it
  };

  let frame = 0;
  const schedule = () => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      update();
    });
  };
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);

  const goTo = (target: HTMLElement) => {
    // the part stops where its scroll-margin-top says. On the way up the sticky bar slides down (site-nav.ts), so
    // it stops that much lower, clear of the bar
    const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
    const top = target.getBoundingClientRect().top;
    const out = document.documentElement.classList.contains('has-site-nav') ? navHeight() : 0;
    const y = window.scrollY + top - margin - (top < margin + out ? navHeight() : 0);
    const l = lenis();
    if (l && phone.matches && !still.matches) l.scrollTo(y, { duration: GLIDE, easing: glideEase });
    else if (l) l.scrollTo(y);
    else window.scrollTo({ top: y, behavior: still.matches ? 'auto' : 'smooth' });
  };

  links.forEach((a) =>
    a.addEventListener('click', (e) => {
      const id = a.dataset.link;
      const target = id ? document.getElementById(id) : null;
      if (!target) return;
      e.preventDefault();
      list.picked(e);
      hold = performance.now() + CLICK_HOLD;
      mark(id!);
      history.replaceState(null, '', `#${id}`);
      goTo(target);
    }),
  );

  document.querySelector('.foot__legal a[href="/privacy"]')?.setAttribute('aria-current', 'page');

  update();
}
