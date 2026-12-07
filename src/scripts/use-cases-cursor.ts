/*
  Use cases: the "Drag" label that follows the mouse over the cards (user request, 2026-12-07).

  A small label in the eyebrow style (`section-label mono-14`: the orange square and the text, like
  "In practice") sits on the mouse while it is over the row of cards, and hides when it leaves. The label
  is the cursor there: the browser's own cursor is hidden (`.uc--cursor` in UseCases.astro). It is a
  cream chip with ink text so it reads on the dark card and on every card colour.

  It grows in from nothing and shrinks away, follows the mouse with a short delay, and gets a little
  smaller while the button is down (the row is being dragged). Only for a mouse or pen: with a finger
  (no hover) nothing is added and the page keeps its normal cursor.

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

export function initUseCasesCursor(root: HTMLElement) {
  const track = root.querySelector<HTMLElement>('[data-track]');
  const label = root.querySelector<HTMLElement>('[data-cursor]');
  if (!track || !label) return;
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return; // no mouse: no label
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  root.classList.add('uc--cursor'); // shows the label and hides the browser's cursor over the row
  gsap.set(label, { xPercent: -50, yPercent: -50, scale: 0 });
  const toX = gsap.quickTo(label, 'x', { duration: FOLLOW, ease: 'power3.out' });
  const toY = gsap.quickTo(label, 'y', { duration: FOLLOW, ease: 'power3.out' });

  let over = false;
  let down = false;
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
    if (now || reduced.matches) gsap.set(label, { x: e.clientX, y: e.clientY });
    else {
      toX(e.clientX);
      toY(e.clientY);
    }
  };

  track.addEventListener('pointerenter', (e) => {
    if (e.pointerType === 'touch') return;
    over = true;
    place(e, true); // it starts on the mouse, it does not fly in from the corner
    apply();
  });
  track.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    if (!over) {
      over = true;
      place(e, true);
      apply();
    } else place(e, false);
  });
  track.addEventListener('pointerleave', () => {
    over = false;
    down = false;
    apply();
  });
  track.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch' || e.button !== 0) return;
    down = true;
    apply();
  });
  const up = () => {
    if (!down) return;
    down = false;
    apply();
  };
  track.addEventListener('pointerup', up);
  track.addEventListener('pointercancel', up);

  /*
    When the page scrolls under a mouse that does not move, the browser does not always say that the mouse
    has left the row (and with smooth scrolling it may never say). So the label looks for itself: after a
    scroll, if what is under the mouse is no longer the row, it goes away. (The mouse is not moving, so
    there is no other event to wait for.)
  */
  let queued = false;
  const lost = () => {
    queued = false;
    if (!over || down) return;
    const hit = document.elementFromPoint(px, py);
    if (hit && track.contains(hit)) return;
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
    apply();
  });
}
