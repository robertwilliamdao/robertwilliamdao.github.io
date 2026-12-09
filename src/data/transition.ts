/*
  Which page transition runs between the pages (user, 2026-12-09). Change the one word below and reload.

  'single'  One sweep. The browser keeps the old page on screen, and the pixel front runs over it from the top
            row to the bottom row (on a phone from the right edge to the left, like the menu). The new page is
            uncovered behind the front as it passes, so there is no ink screen in between. It uses the
            browser's cross-page view transitions (Chrome, Edge, Safari 18.2 and newer). Any other browser
            gets 'double'.
  'double'  The first version, kept on purpose. Two sweeps: ink fills the old page from the top, the browser
            goes, and ink opens on the new page from the top (on a phone: ink comes in from the right and
            leaves to the right, like the menu).

  Used by Base.astro (the view transition rule and html[data-pt-mode]) and src/scripts/page-transition.ts.
*/
export const PAGE_TRANSITION: 'single' | 'double' = 'single';
