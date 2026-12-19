/*
  The "industries 04" list of the desktop headers (NavMenu.astro). A mouse resting on the word opens it and leaving
  closes it, a moment later; a click, a tap, Enter or Space opens and closes it too. Escape, a click elsewhere, focus
  moving away or a scroll down close it. A scroll up does not: the smooth scroll still glides for a second or two after
  the wheel has stopped, and a list opened in that time was shut again at once, under a resting pointer (user,
  2026-12-17).

  A click on a row that leads to another page folds the list first and goes when it is shut (user, 2026-12-19). The
  page transition keeps a picture of the old page (page-transition.ts), and the next page is there so soon that the
  list used to stand open in that picture until the blocks had passed.

  Motion (user, 2026-12-17: like the dropdown of the contact form, dropdown.ts, whose numbers these are): the list
  unfolds down from under the word, its bottom edge drawn along with it, and the rows step down into place one after
  another. Closing folds it back up, faster. A change cut short carries on from the height it had. A row under the
  pointer or the keyboard scrambles its letters like a header link; its arrow and the fading of the other rows are
  CSS. None of it with prefers-reduced-motion. The state (aria-expanded) changes at once.
*/
import { isFinger } from './press';
import { scrambler } from './nav-hover';

/** how far down the page has to move before the list closes, in px (the sticky bar leaves at the same distance, site-nav.ts) */
const AWAY = 8;
/** how long the pointer may be away before the list closes, in ms */
const LEAVE = 150;
const OPEN_MS = 420;
const CLOSE_MS = 260;
/** each row: how long it takes to settle, and how long after the one above it starts */
const ROW_MS = 320;
const ROW_STEP = 35;
const EASE_OUT = 'cubic-bezier(0.2, 0.8, 0.2, 1)';
const EASE_FOLD = 'cubic-bezier(0.65, 0, 0.35, 1)';

export function initNavMenus() {
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');

  document.querySelectorAll<HTMLElement>('[data-navmenu]').forEach((root) => {
    const button = root.querySelector<HTMLButtonElement>('button[aria-expanded]');
    const list = root.querySelector<HTMLElement>('ul');
    if (!button || !list) return;
    const rows = [...list.children] as HTMLElement[];
    let timer = 0;
    /** the highest the page has been since the list opened (its smallest scroll position) */
    let highest = 0;
    /** opened by a resting mouse: the click that follows keeps it open instead of closing it */
    let byHover = false;
    /** the list unfolding or folding */
    let moving: Animation | null = null;
    /** a row was clicked: the list is folding and the page goes when it is shut */
    let going = false;
    const isOpen = () => root.classList.contains('is-open');

    /** the height the list has on screen now, then stop whatever it was doing */
    const halt = () => {
      const h = isOpen() || root.classList.contains('is-folding') ? list.offsetHeight : 0;
      moving?.cancel();
      moving = null;
      root.classList.remove('is-folding');
      return h;
    };

    const unfold = (from: number) => {
      moving = list.animate([{ height: `${from}px` }, { height: `${list.offsetHeight}px` }], { duration: OPEN_MS, easing: EASE_OUT });
      if (from > 0) return; // opened again while folding: the rows are in place
      rows.forEach((row, k) =>
        row.animate(
          [
            { transform: 'translateY(-1.2rem)', opacity: 0 },
            { transform: 'none', opacity: 1 },
          ],
          { duration: ROW_MS, delay: 40 + k * ROW_STEP, easing: EASE_OUT, fill: 'backwards' },
        ),
      );
    };

    const fold = (from: number) => {
      // on show while it folds, although it is closed already
      root.classList.add('is-folding');
      const a = list.animate([{ height: `${from}px` }, { height: '0px' }], { duration: CLOSE_MS, easing: EASE_FOLD, fill: 'forwards' });
      moving = a;
      a.onfinish = () => {
        root.classList.remove('is-folding');
        a.cancel(); // let go of the 0 height once the list is hidden
        moving = null;
      };
    };

    const set = (open: boolean) => {
      window.clearTimeout(timer);
      if (open && going) return;
      if (!open) byHover = false;
      if (open === isOpen()) return;
      const from = halt();
      if (open) highest = window.scrollY;
      root.classList.toggle('is-open', open);
      button.setAttribute('aria-expanded', String(open));
      if (still.matches) return;
      if (open) unfold(from);
      else fold(from);
    };

    root.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'mouse') return;
      window.clearTimeout(timer);
      if (isOpen()) return;
      set(true);
      byHover = true;
    });
    root.addEventListener('pointerleave', (e) => {
      if (e.pointerType !== 'mouse') return;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => set(false), LEAVE);
    });
    button.addEventListener('click', (e) => {
      // detail is 0 for Enter and Space: they always turn it over
      if (byHover && e.detail > 0) {
        byHover = false;
        return;
      }
      set(!isOpen());
    });
    root.addEventListener('click', (e) => {
      const link = (e.target as Element).closest('a');
      if (!link) return;
      const shown = isOpen();
      set(false);
      // a new tab, the page you are on, or no motion: nothing to wait for
      const plain = e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;
      if (going) {
        if (plain && e.isTrusted) e.preventDefault(); // a second click while it folds
        return;
      }
      if (!shown || !plain || still.matches || link.pathname.replace(/\/$/, '') === location.pathname.replace(/\/$/, '')) return;
      e.preventDefault();
      going = true;
      // the same click again, so the page transition gets it as it always does
      window.setTimeout(() => {
        link.click();
        going = false;
      }, CLOSE_MS + 20);
    });
    root.addEventListener('focusout', (e) => {
      if (isOpen() && e.relatedTarget && !root.contains(e.relatedTarget as Node)) set(false);
    });
    window.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || !isOpen()) return;
      const inside = root.contains(document.activeElement);
      set(false);
      if (inside) button.focus({ preventScroll: true });
    });
    document.addEventListener('pointerdown', (e) => {
      if (isOpen() && !root.contains(e.target as Node)) set(false);
    });
    window.addEventListener(
      'scroll',
      () => {
        if (!isOpen()) return;
        highest = Math.min(highest, window.scrollY);
        // down takes the header away, and the list with it; so does the sticky bar being put away (it turns inert)
        if (window.scrollY - highest > AWAY || root.closest('[inert]')) set(false);
      },
      { passive: true },
    );

    list.querySelectorAll<HTMLAnchorElement>('a').forEach((link) => {
      const word = link.querySelector<HTMLElement>('span');
      const label = link.getAttribute('aria-label');
      if (!word || !label) return;
      const play = scrambler(word, label);
      link.addEventListener('pointerenter', (e) => {
        if (!isFinger(e)) play();
      });
      link.addEventListener('focus', () => {
        if (link.matches(':focus-visible')) play();
      });
    });
  });
}
