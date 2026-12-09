/*
  The open menu of the phone (MobileMenu.astro). Any [data-menu-open] button opens it; "Close", the
  Escape key or a link closes it. While it is open the page behind does not scroll and cannot be
  reached with the keyboard, and focus goes back to the button that opened it. Each title folds its
  own list out and back, so any number can be open; they are all folded back once the menu is gone.
  It slides in from the right in pixels and leaves the same way (menu-pixels.ts).
*/
import { createSweep } from './menu-pixels';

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

  const set = (open: boolean) => {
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
