/*
  The header links go to a section of the home page (user, 2026-12-09): Solutions to "The solution", Products to
  "Four products, one layer" and Success stories to the case studies. The links are written as "/#how-it-works"
  and so on (src/data/nav.ts), so the same link works on every page. Two cases:

    On the home page    a click glides to the section with the page's own smooth scroll (Lenis) and leaves the
                        address as it is, so the link does not add a "#..." to it. A page-top link ("#top",
                        the logo) and a link to a spot that does not exist are left to the browser.
    From another page   the home page opens with the "#..." in its address. Base.astro keeps the hero intro
                        away for such a visit (the visitor asked for a section, not the top), this file puts
                        the page at the section at once, before the page transition uncovers it, checks again
                        when the page and the fonts have loaded (the text sections change height a little
                        when the real font arrives), and then takes the "#..." out of the address. So a
                        reload (F5) starts from the top and plays the loading, as it always does.

  Where a section shows is not always its top edge: see `landings` below.

  "/#case-<id>" is one case study of the home page (the footer's "Success stories", user, 2026-12-17): that
  case is opened (case-menu.ts) and the page lands where its text starts, not at the cover photo over it.

  Home page only: the other pages keep their own links (the privacy contents list scrolls itself) and go to the
  top on F5 (page-transition.ts). With prefers-reduced-motion there is no glide (no Lenis), the page jumps.
  Loaded from Base.astro after smooth-scroll.ts (it needs window.lenis) and before page-transition.ts.
*/

type LenisLike = {
  scrollTo(target: HTMLElement | number, options?: { immediate?: boolean; force?: boolean }): void;
};
const lenis = () => (window as unknown as { lenis?: LenisLike }).lenis;
const pathOf = (p: string) => p.replace(/\/$/, '') || '/';

const CASE = '#case-';
/** the id of the case study a "#case-<id>" asks for (src/data/cases.ts) */
const caseOf = (hash: string) => (hash.startsWith(CASE) && hash !== '#case-studies' ? hash.slice(CASE.length) : null);

/** open that case. It is noted on the section too, for a case menu that has not started yet */
function openCase(id: string, byKey: boolean) {
  const section = document.getElementById('case-studies');
  if (!section) return;
  section.dataset.open = id;
  section.dispatchEvent(new CustomEvent('case-open', { detail: { id, byKey } }));
}

/** the element a "#..." in the address or a link points to; the top of the page is not one */
function targetOf(hash: string): HTMLElement | null {
  if (hash.length < 2 || hash === '#top') return null;
  if (caseOf(hash)) return document.querySelector<HTMLElement>('#case-studies .cases__body');
  try {
    return document.getElementById(decodeURIComponent(hash.slice(1)));
  } catch {
    return null;
  }
}

/*
  Where a section really shows, when its top edge is not that place (user, 2026-12-09: "Solutions" stopped at the
  end of What we do, the first time because the page went to the section's top edge, then at an empty stage).
  The solution is pulled up under What we do and uncovered by its pixel break-up (index.astro, solution-reveal.ts),
  and its first step builds with the scroll (solution-entrance.ts, how-it-works.ts): the stage is empty when the
  last pixel of What we do clears and step 01 is finished at the end of the lead and --how-first, which is where
  the story starts moving to step 02. That is the place: the finished first step, the same screen a visitor
  gets by scrolling down to the end of step 01. The two lengths are the empty boxes .how__lead and .how__first
  that the scene measures itself. With reduced motion both are 0 and the section shows from its top edge.
  Products and Success stories show from their top edge.
*/
const landings: Record<string, () => number | null> = {
  'how-it-works': () => {
    const how = document.getElementById('how-it-works');
    if (!how) return null;
    const px = (selector: string) => how.querySelector<HTMLElement>(selector)?.offsetHeight ?? 0;
    // a few pixels before the boundary: from the boundary on, step 02 is the active one
    return Math.floor(how.getBoundingClientRect().top + window.scrollY + px('.how__lead') + px('.how__first')) - 3;
  },
};
/** the scroll position that shows a section: its landing place, else its top edge */
function positionOf(target: HTMLElement): number {
  const y = landings[target.id]?.();
  return y ?? Math.round(target.getBoundingClientRect().top + window.scrollY);
}

/** put the page at the section, without a glide */
function jumpTo(target: HTMLElement) {
  const y = positionOf(target);
  const l = lenis();
  if (l) l.scrollTo(y, { immediate: true, force: true });
  else window.scrollTo({ top: y, behavior: 'auto' });
}

if (pathOf(window.location.pathname) === '/') {
  /* ---------- a click on a link to a section of this page ---------- */

  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const link = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
    if (!link || (link.target && link.target !== '_self') || link.hasAttribute('download')) return;
    const url = new URL(link.href, window.location.href);
    if (url.origin !== window.location.origin || pathOf(url.pathname) !== pathOf(window.location.pathname)) return;
    const target = targetOf(url.hash);
    if (!target) return;
    e.preventDefault();
    let y = positionOf(target);
    const id = caseOf(url.hash);
    if (id) {
      openCase(id, e.detail === 0);
      // on the way up the sticky nav comes out: the case starts under it
      if (window.scrollY > y) y -= document.querySelector<HTMLElement>('.sitenav')?.offsetHeight ?? 0;
    }
    const l = lenis();
    if (l) l.scrollTo(y);
    else window.scrollTo({ top: y, behavior: 'auto' });
  });

  /* ---------- the page opened with a "#..." in its address ---------- */

  const arrival = targetOf(window.location.hash);
  if (arrival) {
    const id = caseOf(window.location.hash);
    if (id) openCase(id, false);
    jumpTo(arrival);
    // the page and the fonts change the heights above the section a little: put it right again, once each
    window.addEventListener('load', () => jumpTo(arrival), { once: true });
    // after the fonts, and once more after the pinned sections have measured themselves again
    (document.fonts?.ready ?? Promise.resolve()).then(() => {
      jumpTo(arrival);
      window.setTimeout(() => jumpTo(arrival), 400);
    });
    // the address goes back to the plain page, so a reload starts from the top (and plays the loading)
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
  }
}
