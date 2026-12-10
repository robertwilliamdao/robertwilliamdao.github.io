/*
  The sticky nav (SiteNav.astro). It stays away while the page's own header is on screen: the hero on the
  home page, the page header on the other pages (SiteNav's `after`). Past it, it slides down when the
  visitor scrolls up and goes back when they scroll down. The slide itself is CSS, on .is-open.
*/

/** how far the page has to move one way before the bar reacts, in px */
const TURN = 8;

export function initSiteNav(nav: HTMLElement) {
  const root = document.documentElement;
  const hero = document.querySelector<HTMLElement>('.hero');
  const own = nav.dataset.after ? document.querySelector<HTMLElement>(nav.dataset.after) : null;
  // where the page's own header ends, from the top of the page. The bottom margin of the hero is 0, or negative on an
  // iPhone, where the hero runs past the screen and gives the distance back (Hero.astro)
  const topEnd = () =>
    own
      ? own.getBoundingClientRect().bottom + window.scrollY
      : hero
        ? hero.offsetHeight + (parseFloat(getComputedStyle(hero).marginBottom) || 0)
        : window.innerHeight;
  // measured at the first scroll, not here: reading a height while the page is starting up makes the browser lay
  // the whole page out on the spot, in the middle of the other scripts
  let heroEnd: number | null = null;
  const end = () => (heroEnd ??= topEnd());
  let last = window.scrollY;
  /** distance moved since the last turn: + down, - up */
  let run = 0;
  let open = false;

  const set = (next: boolean) => {
    if (next === open) return;
    open = next;
    nav.classList.toggle('is-open', next);
    nav.inert = !next; // out of the tab order and unclickable while it is away
    root.classList.toggle('has-site-nav', next);
  };

  window.addEventListener(
    'scroll',
    () => {
      const y = window.scrollY;
      const d = y - last;
      last = y;
      if (y < end()) {
        run = 0;
        set(false);
        return;
      }
      if (!d) return;
      run = d > 0 === run > 0 ? run + d : d;
      if (run <= -TURN) set(true);
      // a keyboard user who is on one of its links keeps it
      else if (run >= TURN && !nav.querySelector(':focus-visible')) set(false);
    },
    { passive: true },
  );
  window.addEventListener('resize', () => {
    heroEnd = null;
  });
}
