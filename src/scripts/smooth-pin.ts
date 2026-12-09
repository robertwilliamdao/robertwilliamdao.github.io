// Eased pinning. A CSS sticky panel moves with the page, then stops dead the moment it reaches its
// pin, and later starts again at full speed. That hard stop and hard start is the rough feeling.
// This script adds a small offset on top of the sticky panel, so the panel slows down into its
// pin and speeds up out of it. It only moves the panel with a transform; the sticky layout, the
// page length and the scroll position stay as they are.
//
//   entry   the panel arrives a little late and glides into the pin (it is below the page flow for
//           a moment, never above it, so it cannot overlap the section before it)
//   exit    the panel starts to leave a little early and picks up speed until it moves with the
//           page again (it is above the page flow, which leaves a gap that shows the page color)
//
// Both are the same curve: a parabola, so speed changes at a constant rate and there is no corner.
// The size of the effect is one number, EASE, as a share of the screen height. Higher = a longer,
// softer glide; 0 = plain sticky.
//
// The panel is moved in the same frame as the scroll: the script listens to Lenis (the smooth
// scroll) when it exists, so the offset and the sticky position never disagree by a frame. Without
// Lenis it uses the scroll event. With prefers-reduced-motion it does nothing.
import { isPhone, isTablet } from './viewport';

const EASE = 0.3;

type Options = {
  /** the sticky panel; it gets the transform */
  panel: HTMLElement;
  /** the box whose top edge is the panel's natural top. Leave out for a panel that is already pinned at load */
  start?: HTMLElement | null;
  /** instead of `start`: the panel's natural top in viewport px, for a panel that is not at the top of any box of its own (a card in a stack) */
  naturalTop?: () => number;
  /** the box that ends the pin: the panel is released when its bottom edge reaches this box's bottom edge */
  end: HTMLElement;
  /** sticky `top` of the panel, in px. A function when it follows the page scale (it is read on every update) */
  top?: number | (() => number);
  /** ease the release too (default). Off for a panel that stays pinned when its section ends */
  exit?: boolean;
  /** the entry never pushes the panel's bottom edge below this box's bottom edge (the last card of a stack must not hang over the next section) */
  limit?: HTMLElement | null;
};

/** parabola over [-p, p]: 0 and flat at -p, the identity (y = d) with the same slope at p */
const arrive = (d: number, p: number) => (d + p) * (d + p) / (4 * p);

/*
  Every panel is one `Pin`. All pins share one scroll hook and are updated together in two passes:
  first every pin measures (reads), then every pin moves (writes). When each pin measured and moved
  on its own, the second pin's measuring came after the first pin's move, which made the browser
  work out the layout again once per pin, on every scroll frame (six pins, two scroll events).
  The hook also skips a call when the scroll position has not changed since the last update: Lenis
  and the browser both report the same scroll, one after the other, in one frame.
*/
type Pin = {
  /** the offset the panel should have right now, in px (reads only) */
  measure: () => number;
  /** move the panel (writes only) */
  apply: (offset: number) => void;
  next: number;
};

const pins = new Set<Pin>();
let lastY = NaN;
let hooked = false;

const flush = (force = false) => {
  if (!pins.size) return;
  const y = window.scrollY;
  if (!force && y === lastY) return;
  lastY = y;
  for (const pin of pins) pin.next = pin.measure();
  for (const pin of pins) pin.apply(pin.next);
};

/** the page layout changed without a scroll (a resize, the fonts arriving): measure again */
const refresh = () => flush(true);

const hook = () => {
  if (hooked) return;
  hooked = true;
  window.addEventListener('scroll', () => flush(), { passive: true });
  window.addEventListener('resize', refresh);
  document.fonts?.ready.then(refresh);
  if ('ResizeObserver' in window) new ResizeObserver(refresh).observe(document.body);
  // the page scripts run before the smooth scroll script (Base.astro), so Lenis is created a
  // moment later: hook it when the document is ready
  let lenisHooked = false;
  const hookLenis = () => {
    const lenis = (window as unknown as { lenis?: { on: (e: string, f: () => void) => void } }).lenis;
    if (!lenis || lenisHooked) return;
    lenisHooked = true;
    lenis.on('scroll', () => flush());
  };
  hookLenis();
  if (!lenisHooked) {
    document.addEventListener('DOMContentLoaded', hookLenis, { once: true });
    window.addEventListener('load', hookLenis, { once: true });
  }
};

export function initSmoothPin({ panel, start = null, naturalTop, end, top: topOpt = 0, exit = true, limit = null }: Options) {
  // off on the phone and the tablet: a finger scroll runs ahead of the script, and a late offset shows as
  // a jitter, or as gaps between the stacked industry cards (user, 2026-12-08)
  if (isPhone() || isTablet()) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  let last = NaN;

  const pin: Pin = {
    next: 0,
    measure() {
      const p = EASE * window.innerHeight;
      const height = panel.offsetHeight;
      const top = typeof topOpt === 'function' ? topOpt() : topOpt;
      let offset = 0;

      if (start || naturalTop) {
        // distance from the panel's natural top to its pin; the sticky position is max(d, 0)
        const d = (naturalTop ? naturalTop() : start!.getBoundingClientRect().top) - top;
        if (d > -p && d < p) offset += arrive(d, p) - Math.max(d, 0);
      }

      // r > 0: pinned, r is the scroll left before the release; r < 0: released, the panel moves with the page
      if (exit) {
        const r = end.getBoundingClientRect().bottom - top - height;
        if (r > -p && r < p) offset -= arrive(-r, p) - Math.max(-r, 0);
      }

      // the entry lowers the panel; keep its bottom edge inside `limit` (the panel's own rect includes the offset set last time)
      if (limit && offset > 0) {
        const base = panel.getBoundingClientRect().bottom - (Number.isFinite(last) ? last : 0);
        offset = Math.min(offset, Math.max(0, limit.getBoundingClientRect().bottom - base));
      }

      return Math.round(offset * 100) / 100;
    },
    apply(offset) {
      if (offset === last) return;
      last = offset;
      panel.style.transform = offset === 0 ? '' : `translate3d(0, ${offset}px, 0)`;
    },
  };

  const run = () => {
    pins.add(pin);
    hook();
    flush(true);
  };

  const stop = () => {
    pins.delete(pin);
    last = NaN;
    panel.style.transform = '';
  };

  if (!reduce.matches) run();
  reduce.addEventListener('change', () => (reduce.matches ? stop() : run()));
}
