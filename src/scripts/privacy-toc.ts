/*
  The list of parts on the privacy page (desktop and tablet: the list at the left, phone: the tabs at the
  bottom). It does three things:
    1. the part that is being read is marked (aria-current) in the list and in the tabs. A part counts as
       read once its top has passed a line near the top of the screen: READ_LINE of the screen height, but
       never lower than READ_MAX rem. That cap keeps a part that was just opened by a click (it stops 4rem
       under the top of the screen) the open one, even when the next part is short and the screen is tall;
    2. a click on an item goes to its part (through the page's smooth scroll when it runs) and marks it
       at once; the marks wait for the scroll to end, so the items it passes do not flicker;
    3. the line over the phone's tabs (--pv-p, 0 to 1 on the page) is the share of the text that has come
       up past the bottom edge of the screen.
  The phone's tabs also slide sideways to keep the open one in view. The link "Privacy & notices" of the
  footer is marked as the current page here (page-transition.ts takes a click on it to the top).
  The phone's tabs are not part of the page: they wait under the screen and slide up when the reader is
  about 20% into the text, and slide down when the reader has gone past its end (the same slide as the
  case study tabs, case-tabs.ts). This only says when, with .is-reading on the page; the slide is CSS in Privacy.astro.
  Numbers to tune: READ_LINE, READ_MAX, TABS_INTO, TABS_LEAVE.
*/

/** how far down the screen the line is, as a share of the screen height */
const READ_LINE = 0.35;
/** and the lowest it goes, in rem (the shortest part is 21rem from the top of the next one, 4rem of it above the click stop) */
const READ_MAX = 18;
/** how long the marks wait after a click (ms): the scroll has ended by then */
const CLICK_HOLD = 1400;
/** the tabs come when this share of the text has passed the middle of the screen (user: about 20%) */
const TABS_INTO = 0.2;
/**
  and go when the end of the text has gone up past this share of the screen height, so the reader has left
  the text. It is low on purpose: the text is only about 1.5 screens tall on a phone, and a tap on one of
  the last tabs puts that part near the top of the screen, which must not send the tabs away.
*/
const TABS_LEAVE = 0.12;

type Lenis = { scrollTo(target: number): void };

export function initPrivacyToc(root: HTMLElement) {
  const sections = Array.from(root.querySelectorAll<HTMLElement>('[data-section]'));
  const links = Array.from(root.querySelectorAll<HTMLAnchorElement>('[data-link]'));
  const content = root.querySelector<HTMLElement>('[data-content]');
  const tabs = root.querySelector<HTMLElement>('[data-tabs-scroll]');
  if (!sections.length || !content) return;

  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  const phone = window.matchMedia('(max-width: 767px)');
  const lenis = () => (window as unknown as { lenis?: Lenis }).lenis;
  const rem = () => parseFloat(getComputedStyle(document.documentElement).fontSize) || 10;

  let current = sections[0].id;
  let hold = 0;

  const mark = (id: string) => {
    if (id === current) return;
    current = id;
    links.forEach((a) => {
      if (a.dataset.link === id) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
    // the phone's tabs: bring the open one to the middle of the row
    const tab = tabs?.querySelector<HTMLElement>('[aria-current="true"]');
    if (tabs && tab && tabs.offsetParent) {
      tabs.scrollTo({ left: tab.offsetLeft - (tabs.clientWidth - tab.offsetWidth) / 2, behavior: still.matches ? 'auto' : 'smooth' });
    }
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
    const p = Math.min(1, Math.max(0, (vh - box.top) / box.height));
    root.style.setProperty('--pv-p', p.toFixed(4));
    root.classList.toggle('is-reading', box.top + box.height * TABS_INTO <= vh * 0.5 && box.bottom >= vh * TABS_LEAVE);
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
    // the part stops where its scroll-margin-top says (4rem under the top of the screen). On the way up the sticky
    // bar slides down (site-nav.ts), so above the phone it stops that much lower, clear of the bar
    const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
    const top = target.getBoundingClientRect().top;
    const nav = top < margin && !phone.matches ? document.querySelector<HTMLElement>('.sitenav') : null;
    const y = window.scrollY + top - margin - (nav?.offsetHeight ?? 0);
    const l = lenis();
    if (l) l.scrollTo(y);
    else window.scrollTo({ top: y, behavior: still.matches ? 'auto' : 'smooth' });
  };

  links.forEach((a) =>
    a.addEventListener('click', (e) => {
      const id = a.dataset.link;
      const target = id ? document.getElementById(id) : null;
      if (!target) return;
      e.preventDefault();
      hold = performance.now() + CLICK_HOLD;
      mark(id!);
      history.replaceState(null, '', `#${id}`);
      goTo(target);
    }),
  );

  document.querySelector('.foot__legal a[href="/privacy"]')?.setAttribute('aria-current', 'page');

  update();
}
