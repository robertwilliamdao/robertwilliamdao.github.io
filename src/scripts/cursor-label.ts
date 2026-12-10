/*
  A small label that follows the mouse over an area, or sits beside an item reached with the keyboard. Today
  only the footer's "Coming soon" uses it, for the keyboard: with the mouse the cursor follower shows the
  word (cursor-follower.ts, user 2026-12-10). "Drag" on the use cases is the follower's too.

  The label is in the eyebrow style (`section-label mono-14`: the orange square and the text) on a cream
  chip. It grows in from nothing and shrinks away, follows the mouse with a short delay, and gets a little
  smaller while the button is down. Only for a mouse or pen: with a finger (no hover) nothing happens.
  The page shows the label with its own class, added when this returns true.

  SEVERAL AREAS, ONE LABEL (the footer's three link columns, user 2026-12-09: moving fast across them made the
  label jump). Pass an array: the areas share one state. Leaving one area does not hide the label at once, it
  waits CROSS_MS in case the mouse is on its way to the next one; entering the next area then keeps the label
  on screen and it glides to the mouse instead of shrinking away and growing back at the new place. The same
  goes for the keyboard: moving the focus from one item to the next keeps the label and moves it. With one
  area nothing waits.
  A label that is still on screen (shrinking, or waiting) is never moved with a jump: it glides.

  Numbers to tune: FOLLOW (seconds the label takes to catch up with the mouse), GROW and SHRINK (seconds),
  PRESSED (the scale while the button is down), CROSS_MS (the wait between areas).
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
/** with several areas: milliseconds the label waits after the mouse leaves one, before it hides */
const CROSS_MS = 180;

type Options = {
  /** where the label sits against the pointer, in percent of its own size; the default centres it on it */
  xPercent?: number;
  yPercent?: number;
  /** also show it beside an item reached with the keyboard */
  focus?: boolean;
  /** false: leave the mouse alone (the cursor follower names the area there), keyboard only */
  pointer?: boolean;
};

export function cursorLabel(target: HTMLElement | HTMLElement[], label: HTMLElement, { xPercent = -50, yPercent = -50, focus = false, pointer = true }: Options = {}) {
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return false; // no mouse: no label
  const areas = Array.isArray(target) ? target : [target];
  const inAreas = (el: Element | null) => !!el && areas.some((a) => a.contains(el));
  const wait = areas.length > 1 ? CROSS_MS : 0;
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
  /** the label is on screen (also while it shrinks or waits): it must glide, not jump */
  const onScreen = () => (gsap.getProperty(label, 'scale') as number) > 0.05;
  let hideTimer = 0;
  const stopWaiting = () => {
    window.clearTimeout(hideTimer);
    hideTimer = 0;
  };

  const enter = (e: PointerEvent) => {
    stopWaiting();
    const near = onScreen();
    over = true;
    keyed = null;
    place(e, !near); // it starts on the mouse, it does not fly in from the corner
    apply();
  };
  (pointer ? areas : []).forEach((area) => {
    area.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'touch') return;
      enter(e);
    });
    area.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      if (!over || keyed) enter(e);
      else {
        stopWaiting();
        place(e, false);
      }
    });
    area.addEventListener('pointerleave', () => {
      down = false;
      stopWaiting();
      if (!wait) {
        over = false;
        apply();
        return;
      }
      apply(); // the button is up
      hideTimer = window.setTimeout(() => {
        hideTimer = 0;
        over = false;
        apply();
      }, wait);
    });
    area.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch' || e.button !== 0) return;
      down = true;
      apply();
    });
    area.addEventListener('pointerup', () => up());
    area.addEventListener('pointercancel', () => up());
  });
  const up = () => {
    if (!down) return;
    down = false;
    apply();
  };

  /** just after the focused item, so the word that has the focus is not covered; it glides when it is on screen already */
  const beside = (el: HTMLElement, glide = false) => {
    const r = el.getBoundingClientRect();
    const x = r.right + 12 - (label.offsetWidth * xPercent) / 100;
    const y = r.top + r.height / 2;
    if (glide && !reduced.matches) {
      toX(x);
      toY(y);
    } else gsap.set(label, { x, y });
  };
  if (focus) {
    areas.forEach((area) => {
      area.addEventListener('focusin', (e) => {
        const el = e.target as HTMLElement;
        if (!el.matches(':focus-visible')) return;
        stopWaiting();
        const near = onScreen();
        keyed = el;
        over = true;
        beside(el, near);
        apply();
      });
      area.addEventListener('focusout', (e) => {
        if (!keyed) return;
        // the focus goes to another item of the areas: the next focusin moves the label, it does not hide
        if (inAreas((e as FocusEvent).relatedTarget as Element | null)) return;
        keyed = null;
        over = false;
        apply();
      });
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
    if (inAreas(hit)) return;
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
    stopWaiting();
    over = down = false;
    keyed = null;
    apply();
  });
  return true;
}
