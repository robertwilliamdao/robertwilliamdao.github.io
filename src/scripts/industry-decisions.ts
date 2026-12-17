/*
  The accordion of an industry page ("Start with one of four decisions", IndustryDecisions.astro). One item is
  open at a time. Opening works like the Products tabs: the orange bar wipes across the new tab (--v, 0 to 1)
  while its panel unfolds and the old one folds away over the same time, so the section keeps its height, and the
  picture is uncovered from the bottom up. With reduced motion the panels swap at once.
  Phone: the tapped tab glides up under the nav meanwhile (glide-up.ts), as on the home page's Products. On
  tablet and phone the open row's name is a size smaller than the closed ones.
*/
import { gsap } from 'gsap';
import { glideUp } from './glide-up';
import { isPhone } from './viewport';

/** seconds a panel takes to open or close */
const TIME = 0.6;

export function initDecisions(root: HTMLElement) {
  const items = [...root.querySelectorAll<HTMLElement>('[data-item]')].map((el) => ({
    el,
    button: el.querySelector<HTMLButtonElement>('button')!,
    panel: el.querySelector<HTMLElement>('[role="region"]')!,
  }));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  let open = 0;
  const phone = isPhone();

  /** what a screen reader and the cursor are told */
  const mark = (i: number, on: boolean) => {
    const b = items[i].button;
    b.setAttribute('aria-expanded', String(on));
    const name = b.firstElementChild!;
    for (const size of ['m', 't']) {
      name.classList.toggle(`${size}-mono-12`, on);
      name.classList.toggle(`${size}-mono-14`, !on);
    }
    if (on) {
      b.removeAttribute('data-cursor-label');
      b.dataset.cursorTheme = 'color';
    } else {
      b.dataset.cursorLabel = 'Click to open';
      delete b.dataset.cursorTheme;
    }
  };

  const show = (i: number) => {
    if (i === open) return;
    const prev = items[open];
    const next = items[i];
    mark(open, false);
    mark(i, true);
    open = i;
    window.dispatchEvent(new Event('cursor-refresh'));
    // taken before anything changes height
    const glide = phone ? glideUp(next.button) : null;

    if (reduce.matches) {
      items.forEach((it, n) => {
        it.panel.hidden = n !== i;
        it.el.style.setProperty('--v', n === i ? '1' : '0');
      });
      glide?.(1);
      return;
    }

    // a click while another change is still running: the others are folded at once, then this pair moves
    items.forEach((it) => {
      gsap.killTweensOf([it.el, it.panel]);
      if (it === prev || it === next) return;
      it.panel.hidden = true;
      it.panel.style.height = '';
      it.el.style.setProperty('--v', '0');
    });

    const from = next.panel.hidden ? 0 : next.panel.offsetHeight;
    next.panel.hidden = false;
    next.panel.style.height = '';
    const full = next.panel.scrollHeight;
    gsap.fromTo(next.panel, { height: from }, { height: full, duration: TIME, ease: 'power3.inOut', onComplete: () => void (next.panel.style.height = '') });
    // (the glide is read here, after both panels have their height for this frame)
    gsap.to(prev.panel, {
      height: 0,
      duration: TIME,
      ease: 'power3.inOut',
      onUpdate() {
        glide?.(this.ratio);
      },
      onComplete: () => {
        prev.panel.hidden = true;
        prev.panel.style.height = '';
        glide?.(1);
      },
    });
    gsap.to(next.el, { '--v': 1, duration: TIME, ease: 'power3.inOut' });
    gsap.to(prev.el, { '--v': 0, duration: TIME, ease: 'power3.inOut' });
    const img = next.panel.querySelector('img');
    if (img) gsap.fromTo(img, { clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0% 0 0 0)', duration: 0.7, delay: 0.15, ease: 'power3.out', clearProps: 'clipPath' });
  };

  items.forEach((it, i) => it.button.addEventListener('click', () => show(i)));

  // the pictures of the closed items are fetched as the list comes near, so a tab never opens on an empty frame
  const near = new IntersectionObserver(
    (entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      near.disconnect();
      root.querySelectorAll('img').forEach((img) => (img.loading = 'eager'));
    },
    { rootMargin: '100% 0px' },
  );
  near.observe(root);
}
