/*
  FAQ accordion. Each question is a button with aria-expanded; its answer is the panel it controls.
  One item is open at a time: opening one closes the one that was open, and a click on the open
  one closes it. The look of the open item (answer, solid divider) is CSS in Faq.astro, driven by
  the `is-open` class on the item, so with no script every item stays closed.
*/
import { isPhone, isTablet } from './viewport';

export function initFaq(root: HTMLElement) {
  const items = Array.from(root.querySelectorAll<HTMLElement>('.faq__item'));

  const set = (item: HTMLElement, open: boolean) => {
    item.classList.toggle('is-open', open);
    item.querySelector<HTMLButtonElement>('.faq__row')?.setAttribute('aria-expanded', String(open));
  };

  // the phone frame shows the first answer open
  if ((isPhone() || isTablet()) && items[0]) set(items[0], true);

  items.forEach((item) => {
    item.querySelector<HTMLButtonElement>('.faq__row')?.addEventListener('click', () => {
      const open = !item.classList.contains('is-open');
      items.forEach((other) => set(other, other === item ? open : false));
    });
  });
}
