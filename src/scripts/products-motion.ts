/*
  Products ("Four products. One layer."): the accordion, the layered graphic and what plays when a
  tab opens. The picture is in products-layers.ts (ported from the reference in
  reference/products/); this file is the part that listens to the tabs and asks it for layer 1 to 4.

  When another tab opens:
    - the open panel and the new one trade height in one eased move (the two always add up to one
      panel, so the section never changes height and nothing below it jumps). The orange bar of the
      tab wipes across from the left, and the mark at its right end goes from an arrow down to an arrow up
      (FoldMark.astro, from aria-expanded, which this script sets on the tab buttons).
    - the layered picture on the left builds up to (or comes down to) the layer of that tab, one
      layer at a time (products-layers.ts).
    - inside the new panel the chart in the bottom left plays: the big number counts up, then
      the six bars run out from the left one after the other while their numbers count with them.
    - on desktop the orange square of "Layer 0N / 04" grows in with an ease in and out, no overshoot
      (user, 2026-12-06 and 2026-12-10). Nothing else inside the panel moves (title and paragraph are
      simply there as the panel opens).
  A second click while this plays ends the chart at once and starts from where the accordion and
  the picture are (no half states).

  The first time the chart of tab 01 is in view it plays once. The picture does not build: layer 1
  is simply there.

  Reduced motion: every change is instant, nothing plays, the numbers are final from the start, the
  picture swaps to the finished layer.

  Desktop: the layers of the picture can be pointed at and clicked, and a click opens that tab
  (layerPicker in products-layers.ts; user, 2026-12-11).

  Numbers to tune: ACC_TIME (seconds the panels trade height) and the T table (seconds from the
  click when the chart starts). The picture's own speed is BASE, DOWN, CLIMB and SWEEP in products-layers.ts.
*/
import { gsap } from 'gsap';
import { fmtNum } from './solution-util';
import { initProductsLayers, layerPicker } from './products-layers';
import { isPhone, isTablet } from './viewport';

/** seconds the open panel and the new one take to trade height */
const ACC_TIME = 0.8;

/**
  seconds from the click to the start of each part of the chart. The chart sits at the bottom of
  the panel, so it is uncovered about half a second into the move: it starts then.
*/
const T = {
  chartHead: 0.5,
  bars: 0.6,
  barGap: 0.07,
  barTime: 0.8,
  /** desktop only: the square of "Layer 0N / 04" */
  dot: 0.5,
  dotTime: 0.5,
  /** phone only: the picture is at the foot of the panel, so it waits to be uncovered before it moves */
  picture: 0.55,
};

/** a panel that is already this open when its tab is clicked again does not replay its reveal */
const KEEP_OPEN = 0.6;

/** how much of the chart must show before the first reveal plays */
const IN_VIEW = 0.6;

interface Reveal {
  tl: gsap.core.Timeline;
  /** end the reveal now: every part goes to its final state and the page is put back as it was */
  settle(): void;
}

export function initProducts(root: HTMLElement) {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const items = [...root.querySelectorAll<HTMLElement>('[data-item]')];
  const triggers = items.map((it) => it.querySelector<HTMLButtonElement>('.acc__trigger')!);
  const panels = items.map((it) => it.querySelector<HTMLElement>('.acc__panel')!);
  const fig = root.querySelector<HTMLElement>('.fig')!;
  const urls = [...root.querySelectorAll<HTMLImageElement>('[data-graphic]')].map((img) => img.getAttribute('src')!);

  let cur = Math.max(0, items.findIndex((it) => it.classList.contains('is-open')));
  /** how open each panel is, 0 to 1; the numbers always add up to 1 */
  const v = items.map((_, i) => (i === cur ? 1 : 0));
  let accTween: gsap.core.Tween | null = null;
  let live: Reveal | null = null;
  /** the first reveal (tab 01) waits until the section is in view */
  let entered = reduce;

  const gfx = initProductsLayers(fig, { urls, animate: !reduce, tab: cur });

  /* ---------- phone and tablet: the picture lives inside the open tab ---------- */

  const phone = isPhone();
  const inside = phone || isTablet();
  const names = items.map((it) => it.querySelector<HTMLElement>('.acc__name')!);
  /*
    The picture does not vanish from the tab that is closing (user, 2026-12-08): a still copy of it, as it
    was at the click, stays there and folds away with the tab, while the live one builds in the new tab.
  */
  const copies = new Map<number, HTMLElement>();
  let figAt = cur;
  const dropCopy = (i: number) => {
    copies.get(i)?.remove();
    copies.delete(i);
  };
  const dropCopies = () => [...copies.keys()].forEach(dropCopy);
  const leaveCopy = (i: number) => {
    dropCopy(i);
    const copy = fig.cloneNode(true) as HTMLElement;
    copy.setAttribute('aria-hidden', 'true');
    // the copy needs a clip path of its own: two with one id would cut each other's picture
    const clip = copy.querySelector('clipPath');
    if (clip) {
      clip.id = `products-window-${i}`;
      copy.querySelector('[clip-path]')?.setAttribute('clip-path', `url(#${clip.id})`);
    }
    panels[i].querySelector('.acc__content')!.appendChild(copy);
    copies.set(i, copy);
  };
  const placeFig = (i: number, keep = false) => {
    if (!inside) return;
    if (keep && figAt !== i) leaveCopy(figAt);
    dropCopy(i);
    figAt = i;
    panels[i].querySelector('.acc__content')!.appendChild(fig);
    names.forEach((el, k) => {
      el.classList.toggle('m-mono-12', k === i);
      el.classList.toggle('m-mono-14', k !== i);
    });
  };
  placeFig(cur);

  /*
    A phone panel is about one screen tall, so the tapped tab glides to just under the sticky nav while
    the panels trade height, and the open panel shows below it. (Holding the tab under the finger scrolled
    the page back a whole panel, into the break-up above Products; user, 2026-12-08.) A finger or a wheel
    on the page ends the glide.
  */
  let letGo: (() => void) | null = null;
  const glideUp = (btn: HTMLElement) => {
    letGo?.();
    const from = btn.getBoundingClientRect().top;
    const to = document.querySelector<HTMLElement>('.sitenav')?.offsetHeight ?? 0;
    let held = true;
    const release = () => {
      held = false;
      window.removeEventListener('touchstart', release);
      window.removeEventListener('wheel', release);
    };
    window.addEventListener('touchstart', release, { passive: true });
    window.addEventListener('wheel', release, { passive: true });
    letGo = release;
    return (t: number) => {
      if (!held) return;
      const move = btn.getBoundingClientRect().top - (from + (to - from) * t);
      if (Math.abs(move) >= 0.5) {
        const lenis = (window as unknown as { lenis?: { scrollTo(y: number, o: object): void } }).lenis;
        if (lenis) lenis.scrollTo(window.scrollY + move, { immediate: true, force: true });
        else window.scrollBy(0, move);
      }
      if (t >= 1) release();
    };
  };

  /* ---------- accordion ---------- */

  const setV = (i: number, value: number) => {
    v[i] = value;
    items[i].style.setProperty('--v', value.toFixed(4));
    panels[i].hidden = value <= 0.0005;
  };
  v.forEach((value, i) => setV(i, value));

  function slide(next: number, animate: boolean) {
    accTween?.kill();
    accTween = null;
    const from = v.slice();
    const to = items.map((_, i) => (i === next ? 1 : 0));
    const glide = phone ? glideUp(triggers[next]) : null;
    // the panel that is opening must be laid out (not display: none) before anything is built in it
    panels[next].hidden = false;
    placeFig(next, animate);
    if (!animate) {
      dropCopies();
      to.forEach((value, i) => setV(i, value));
      glide?.(1);
      return from;
    }
    const p = { t: 0 };
    accTween = gsap.to(p, {
      t: 1,
      duration: ACC_TIME,
      ease: 'power3.inOut',
      onUpdate: () => {
        to.forEach((end, i) => setV(i, from[i] + (end - from[i]) * p.t));
        glide?.(p.t);
      },
      onComplete: () => {
        to.forEach((end, i) => setV(i, end));
        dropCopies();
        glide?.(1);
        accTween = null;
        // the tabs have moved under a mouse that may be still: the cursor reads again what it is on
        window.dispatchEvent(new Event('cursor-refresh'));
      },
    });
    return from;
  }

  /* ---------- what plays inside the panel that opens ---------- */

  function buildReveal(i: number): Reveal {
    const item = items[i];
    const undo: Array<() => void> = [];
    const tl = gsap.timeline({ onComplete: () => settle() });
    const settle = () => {
      tl.kill();
      undo.splice(0).reverse().forEach((fn) => fn());
      if (live === reveal) live = null;
    };
    const reveal: Reveal = { tl, settle };

    // chart (bottom left): the big number counts, then the bars run out and their numbers count with them
    const count = (el: HTMLElement, at: number, duration: number) => {
      const full = el.textContent!.trim();
      const s = { k: 0 };
      el.textContent = fmtNum(full, 0);
      tl.to(s, { k: 1, duration, ease: 'power3.out', onUpdate: () => (el.textContent = fmtNum(full, s.k)) }, at);
      undo.push(() => {
        el.textContent = full;
      });
    };
    count(item.querySelector<HTMLElement>('.acc__chart-v')!, T.chartHead, 1);
    item.querySelectorAll<HTMLElement>('.acc__row').forEach((row, r) => {
      const at = T.bars + r * T.barGap;
      const bar = row.querySelector<HTMLElement>('.acc__meter i')!;
      tl.fromTo(bar, { scaleX: 0, transformOrigin: '0% 50%' }, { scaleX: 1, duration: T.barTime, ease: 'power3.out' }, at);
      undo.push(() => {
        bar.style.transform = '';
        bar.style.scale = '';
        bar.style.transformOrigin = '';
      });
      count(row.querySelector<HTMLElement>('.acc__row-v')!, at, T.barTime);
    });

    // "Layer 0N / 04" (desktop): the CSS scales the orange square by --dot
    const layer = item.querySelector<HTMLElement>('.acc__layer');
    if (layer && !inside) {
      tl.fromTo(layer, { '--dot': 0 }, { '--dot': 1, duration: T.dotTime, ease: 'power3.inOut' }, T.dot);
      undo.push(() => layer.style.removeProperty('--dot'));
    }

    return reveal;
  }

  function play(i: number) {
    live?.settle();
    live = buildReveal(i);
  }

  /* ---------- tabs ---------- */

  /* the picture goes to the layer of the open tab; on the phone, once the panel has uncovered it */
  let pending: gsap.core.Tween | null = null;
  const showLayer = (i: number) => {
    pending?.kill();
    pending = null;
    if (!phone || reduce) gfx.go(i, !reduce);
    else pending = gsap.delayedCall(T.picture, () => gfx.go(i, true));
  };

  // desktop: the layers of the picture open their tabs too
  const picker = inside ? null : layerPicker(fig, (k) => open(k));
  picker?.set(cur);

  function open(next: number) {
    if (next === cur) return;
    // a click before the first reveal has played: show tab 01 as it is and go on from there
    if (!entered) skipEntrance();
    cur = next;
    picker?.set(next);
    // the cursor's counter (cursor-follower.ts) shows the open layer
    root.setAttribute('data-cursor-current', String(next + 1));
    items.forEach((it, i) => {
      it.classList.toggle('is-open', i === next);
      triggers[i].setAttribute('aria-expanded', String(i === next));
      // the open tab is orange: the cursor's diamond turns ink on it
      if (i === next) triggers[i].setAttribute('data-cursor-theme', 'color');
      else triggers[i].removeAttribute('data-cursor-theme');
    });
    live?.settle();
    live = null;
    // slide() first: it leaves the copy of the picture as it is now, before the next layer starts
    const from = slide(next, !reduce);
    showLayer(next);
    if (!reduce && from[next] < KEEP_OPEN) play(next);
  }
  triggers.forEach((btn, i) => btn.addEventListener('click', () => open(i)));

  /* ---------- the first time it is seen ---------- */

  function skipEntrance() {
    entered = true;
    io?.disconnect();
    root.classList.remove('is-prep');
  }

  let io: IntersectionObserver | null = null;
  if (!reduce) {
    // until then the chart of the open panel is hidden, so its final numbers do not show before it plays (the picture is simply there: layer 1 does not build)
    root.classList.add('is-prep');
    io = new IntersectionObserver(
      (entries) => {
        if (entered || !entries.some((e) => e.isIntersecting && e.intersectionRatio >= IN_VIEW - 0.001)) return;
        entered = true;
        io!.disconnect();
        (document.fonts?.ready ?? Promise.resolve()).then(() => {
          // a tab was clicked while the fonts were loading: that click already took over
          if (cur !== 0) return;
          play(cur);
          root.classList.remove('is-prep');
        });
      },
      { threshold: IN_VIEW },
    );
    io.observe(items[cur].querySelector<HTMLElement>('.acc__chart')!);
  }

  if (import.meta.env?.DEV) {
    // dev: pause everything that plays and put it at `t` seconds after the click, so a test can photograph any moment
    (window as unknown as Record<string, unknown>).__products = {
      open,
      state: () => ({ cur, v: v.slice(), entered, gfx: gfx.state() }),
      live: () => live,
      // the picture has its own dev clock: window.__productsLayers
      seek(t: number) {
        accTween?.pause().time(t);
        live?.tl.pause().time(t);
      },
    };
  }
}
