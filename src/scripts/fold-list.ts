/*
  The bar at the top of a phone's screen that names what is open and unfolds a list to pick from: the case studies
  (phone and tablet, case-menu.ts) and the privacy page (phone, privacy-toc.ts; user, 2026-12-19: both must behave
  the same). `menu` is the bar with its list, `pick` the button that names what is open; the state is the button's
  aria-expanded and the look is CSS. A touch anywhere else folds the list, a swipe over the page included, and so do
  Escape and the keyboard leaving it.
*/

/** seconds the page glides after a pick, and its curve */
export const GLIDE = 0.9;
export const glideEase = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function initFoldList(menu: HTMLElement | null, pick: HTMLButtonElement | null) {
  const isUnfolded = () => pick?.getAttribute('aria-expanded') === 'true';
  const unfold = (on: boolean) => pick?.setAttribute('aria-expanded', String(on));
  pick?.addEventListener('click', () => unfold(!isUnfolded()));
  document.addEventListener('pointerdown', (e) => {
    if (isUnfolded() && !menu?.contains(e.target as Node)) unfold(false);
  });
  menu?.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !isUnfolded()) return;
    unfold(false);
    pick?.focus();
  });
  menu?.addEventListener('focusout', (e) => {
    const to = e.relatedTarget as Node | null;
    if (to && !menu.contains(to)) unfold(false);
  });
  /** something was picked in the list: it folds; from the keyboard the focus goes back to the button, not into a hidden list */
  const picked = (e: MouseEvent) => {
    if (!isUnfolded()) return;
    unfold(false);
    if (e.detail === 0) pick?.focus();
  };
  return { unfold, picked };
}
