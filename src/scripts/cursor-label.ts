/*
  A small label that follows the mouse over an area. Used for "Drag" on the use-case cards (user request,
  2026-12-07) and "Coming soon" on the footer's Products links (2026-12-08).

  The label is in the eyebrow style (`section-label mono-14`: the orange square and the text) on a cream
  chip. It grows in from nothing and shrinks away, follows the mouse with a short delay, and gets a little
  smaller while the button is down. Only for a mouse or pen: with a finger (no hover) nothing happens.
  The page shows the label with its own class, added when this returns true.

  Numbers to tune: FOLLOW (seconds the label takes to catch up with the mouse), GROW and SHRINK (seconds),
  PRESSED (the scale while the button is down).
  Reduced motion: it sits exactly on the mouse and shows and hides at once.
*/
import { gsap } from 'gsap';

/** seconds the label takes to catch up with the mouse */
const FOLLOW = 0.3;
/** seconds to grow in / shrink away */
const GROW = 0.4;
const SHRINK = 0.25;
/** scale while the mouse button is down */
const PRESSED = 0.85;

type Options = {
  /** where the label sits against the pointer, in percent of its own size; the default centres it on it */
  xPercent?: number;
  yPercent?: number;
  /** also show it beside an item reached with the keyboard */
  focus?: boolean;
};

export function cursorLabel(area: HTMLElement, label: HTMLElement, { xPercent = -50, yPercent = -50, focus = false }: Options = {}) {
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return false; // no mouse: no label
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  gsap.set(label, { xPercent, yPercent, scale: 0 });
  const toX = gsap.quickTo(label, 'x', { duration: FOLLOW, ease: 'power3.out' });
  const toY = gsap.quickTo(label, 'y', { duration: FOLLOW, ease: 'power3.out' });

  let over = false;
  let down = false;
  let keyed: HTMLElement | null = null; // the item that has the keyboard focus
  const size = () => (!over ? 0 : down ? PRESSED : 1);
  const apply = () => {
    const scale = size();
    if (reduced.matches) gsap.set(label, { scale });
    else gsap.to(label, { scale, duration: scale ? GROW : SHRINK, ease: scale ? 'power3.out' : 'power2.in', overwrite: 'auto' });
  };
  let px = 0; // where the mouse last was (window coordinates)
  let py = 0;
  const place = (e: PointerEvent, now: boolean) => {
    px = e.clientX;
    py = e.clientY;
    if (now || reduced.matches) gsap.set(label, { x: px, y: py });
    else {
      toX(px);
      toY(py);
    }
  };

  area.addEventListener('pointerenter', (e) => {
    if (e.pointerType === 'touch') return;
    over = true;
    keyed = null;
    place(e, true); // it starts on the mouse, it does not fly in from the corner
    apply();
  });
  area.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    if (!over || keyed) {
      over = true;
      keyed = null;
      place(e, true);
      apply();
    } else place(e, false);
  });
  area.addEventListener('pointerleave', () => {
    over = false;
    down = false;
    apply();
  });
  area.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch' || e.button !== 0) return;
    down = true;
    apply();
  });
  const up = () => {
    if (!down) return;
    down = false;
    apply();
  };
  area.addEventListener('pointerup', up);
  area.addEventListener('pointercancel', up);

  /** just after the focused item, so the word that has the focus is not covered */
  const beside = (el: HTMLElement) => {
    const r = el.getBoundingClientRect();
    gsap.set(label, { x: r.right + 12 - (label.offsetWidth * xPercent) / 100, y: r.top + r.height / 2 });
  };
  if (focus) {
    area.addEventListener('focusin', (e) => {
      const el = e.target as HTMLElement;
      if (!el.matches(':focus-visible')) return;
      keyed = el;
      over = true;
      beside(el);
      apply();
    });
    area.addEventListener('focusout', () => {
      if (!keyed) return;
      keyed = null;
      over = false;
      apply();
    });
  }

  /*
    When the page scrolls under a mouse that does not move, the browser does not always say that the mouse
    has left the area (and with smooth scrolling it may never say). So the label looks for itself: after a
    scroll, if what is under the mouse is no longer the area, it goes away. (The mouse is not moving, so
    there is no other event to wait for.) A label held by the keyboard moves with its item instead.
  */
  let queued = false;
  const lost = () => {
    queued = false;
    if (!over || down) return;
    if (keyed) return beside(keyed);
    const hit = document.elementFromPoint(px, py);
    if (hit && area.contains(hit)) return;
    over = false;
    apply();
  };
  window.addEventListener(
    'scroll',
    () => {
      if (!over || queued) return;
      queued = true;
      requestAnimationFrame(lost);
    },
    { passive: true },
  );
  window.addEventListener('blur', () => {
    over = down = false;
    keyed = null;
    apply();
  });
  return true;
}
