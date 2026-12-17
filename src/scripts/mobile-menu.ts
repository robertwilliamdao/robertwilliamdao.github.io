/*
  The open menu of the phone and the tablet (MobileMenu.astro). Any [data-menu-open] button opens it; "Close",
  the Escape key or a link closes it. While it is open the page behind does not scroll and cannot be
  reached with the keyboard, and focus goes back to the button that opened it. A title with a list folds it
  out and back; it is folded back once the menu is gone.
  It slides in from the right in pixels and leaves the same way (menu-pixels.ts).
  The word in the top right corner turns letter by letter from "Menu" into "Close" with it, and back
  (user, 2026-12-10). The page's "Menu" and the sheet's "Close" sit on the same spot, so both show the
  same letters at every moment and read as one word, whichever of the two the pixels leave on show.
*/
import { gsap } from 'gsap';
import { createSweep } from './menu-pixels';
import { FLIP, swapChars } from './text-swap';

/** seconds the first letter waits for the last one, opening and closing */
const OPEN_SPREAD = 0.2;
const CLOSE_SPREAD = 0.15;
/** opening: the letters start once the pixels have reached the corner, so the change is seen on the sheet */
const OPEN_DELAY = 0.18;
/** the jitter swapChars adds to each letter's start (text-swap.ts) */
const JITTER = 0.06;

export function initMobileMenu(menu: HTMLElement) {
  const openers = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-menu-open]'));
  const close = menu.querySelector<HTMLButtonElement>('[data-menu-close]');
  const folds = Array.from(menu.querySelectorAll<HTMLButtonElement>('.mmenu__row[aria-expanded]'));
  if (!close) return;
  let from: HTMLButtonElement | null = null;
  const sweep = createSweep(menu);
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  const lenis = () => (window as unknown as { lenis?: { stop(): void; start(): void } }).lenis;
  const isOpen = () => menu.classList.contains('is-open');

  // the names a screen reader hears stay put while the letters on screen flip
  openers.forEach((b) => b.setAttribute('aria-label', 'Menu'));
  close.setAttribute('aria-label', 'Close');
  const words = [...openers, close];
  const clock = { t: 0 };
  const rest = () => {
    openers.forEach((b) => (b.textContent = 'Menu'));
    close.textContent = 'Close';
  };
  const flip = (open: boolean) => {
    gsap.killTweensOf(clock);
    if (still.matches) return rest();
    const [a, b] = open ? ['Menu', 'Close'] : ['Close', 'Menu'];
    const spread = open ? OPEN_SPREAD : CLOSE_SPREAD;
    const delay = open ? OPEN_DELAY : 0;
    const end = delay + spread + JITTER + FLIP;
    const draw = () => {
      const word = swapChars(a, b, clock.t - delay, spread, 3);
      words.forEach((el) => (el.textContent = word));
    };
    clock.t = 0;
    draw();
    gsap.to(clock, { t: end, duration: end, ease: 'none', onUpdate: draw, onComplete: rest });
  };

  const set = (open: boolean) => {
    flip(open);
    menu.classList.toggle('is-open', open);
    menu.inert = !open;
    document.documentElement.classList.toggle('has-menu', open);
    openers.forEach((b) => b.setAttribute('aria-expanded', String(open)));
    // everything beside the menu is out of reach while it is open
    document.querySelectorAll<HTMLElement>('main, footer').forEach((el) => (el.inert = open));
    if (open) {
      lenis()?.stop();
      menu.classList.add('is-shown');
    } else lenis()?.start();
    sweep.to(open, still.matches, () => {
      if (open) return;
      // the sheet is gone: hide it, and fold the lists back for the next time
      menu.classList.remove('is-shown');
      folds.forEach((f) => f.setAttribute('aria-expanded', 'false'));
    });
  };

  openers.forEach((button) =>
    button.addEventListener('click', () => {
      from = button;
      set(true);
      // the sheet is still hidden in this frame; focus once it can take it
      requestAnimationFrame(() => close.focus({ preventScroll: true }));
    }),
  );
  const shut = () => {
    set(false);
    from?.focus({ preventScroll: true });
  };
  close.addEventListener('click', shut);
  // a tablet turned on its side can pass into the desktop layout, which has no menu: let the page go
  window.matchMedia('(min-width: 1101px)').addEventListener('change', (e) => {
    if (e.matches && isOpen()) set(false);
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isOpen()) shut();
  });
  const pathOf = (p: string) => p.replace(/\/$/, '') || '/';
  menu.addEventListener('click', (e) => {
    const link = (e.target as Element).closest('a');
    if (!link) return;
    // A link to another page: the page transition (page-transition.ts) takes over, and the menu stays open so
    // the old page keeps the look it has now under the blocks. A link to this page, or one with a "#": the menu closes
    // (the page does not reload, page-transition.ts).
    const url = new URL(link.href, window.location.href);
    const leaves = url.origin === window.location.origin && pathOf(url.pathname) !== pathOf(window.location.pathname);
    const plain = e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;
    if (leaves && plain && !still.matches) return;
    set(false);
  });
  folds.forEach((row) =>
    row.addEventListener('click', () => row.setAttribute('aria-expanded', String(row.getAttribute('aria-expanded') !== 'true'))),
  );
}
