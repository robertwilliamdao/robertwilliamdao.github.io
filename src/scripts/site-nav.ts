/*
  The sticky nav (SiteNav.astro). It stays away while the hero is on screen, because the hero has
  its own header. Past the hero it slides down when the visitor scrolls up and goes back when they
  scroll down. The slide itself is CSS, on .is-open.
*/

/** how far the page has to move one way before the bar reacts, in px */
const TURN = 8;

export function initSiteNav(nav: HTMLElement) {
  const root = document.documentElement;
  const hero = document.querySelector<HTMLElement>('.hero');
  let heroEnd = hero?.offsetHeight ?? window.innerHeight;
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
      if (y < heroEnd) {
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
    heroEnd = hero?.offsetHeight ?? window.innerHeight;
  });
}
