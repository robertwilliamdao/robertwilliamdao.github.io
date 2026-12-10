// Case studies on the phone and the tablet: the case picker is not part of the page. It waits above the screen,
// slides down when the case reaches the top (under the cover photo), and slides back up when the reader leaves:
// upwards, or as the next section comes in (user, 2026-12-08 for the tabs it replaces, -11 for the picker). The
// look and the slide are CSS in CaseStudies.astro: this only says when, with .is-reading on the section.
//
// Number to tune: LEAVE, a share of the screen height (it goes when the bottom of the section is above it). Half:
// at the top of the screen it is not in the next section's way until then (the tabs at the bottom left at 0.85).
const LEAVE = 0.5;

export function initCaseTabs(root: HTMLElement) {
  const body = root.querySelector<HTMLElement>('.cases__body') ?? root;
  const pick = root.querySelector<HTMLElement>('.cases__pick');
  const sync = () => {
    const box = body.getBoundingClientRect();
    // the case has reached the line under the sticky nav, which is where a pick takes the page (case-menu.ts)
    const nav = document.querySelector<HTMLElement>('.sitenav')?.offsetHeight ?? 0;
    const reading = box.top <= nav + 2 && box.bottom >= window.innerHeight * LEAVE;
    root.classList.toggle('is-reading', reading);
    if (!reading) pick?.setAttribute('aria-expanded', 'false'); // the list goes with it
  };
  window.addEventListener('scroll', sync, { passive: true });
  window.addEventListener('resize', sync);
  sync();
}
