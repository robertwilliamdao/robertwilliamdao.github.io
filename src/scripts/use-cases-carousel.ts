/*
  Use cases: the card carousel: the prev / next arrows and the drag.

  Spec: reference/usecases/usecases-hover-spec.md, section 2. Figma has no motion for it, so this is a
  placeholder the user has to confirm: one click moves the track by one card, in 700 ms, ease in-out cubic.
  The previous arrow is dimmed at the start and the next arrow at the end; the arrow dims as soon as it is
  clicked toward that end, not when the track arrives.

  Drag (user request, 2026-12-06): a mouse or pen drag moves the row with the pointer. The row stops hard at
  the first and the last card (no empty space shows). On release it settles on the nearest card; a short,
  fast flick settles on the next card in its direction. A row that is let go while moving keeps its speed
  and slows to a stop on the card (no start from zero); a row that is let go standing still uses the ease
  of the arrows. A drag of more than DRAG_START px does not click the card under the pointer. While it
  lasts, and while the row settles, the cards keep the fill they have (the track is data-busy); when the
  row is at rest the track sends `uc-rest` and the cards follow the pointer again.
  A finger needs no code: the track is a native scroll box, so a swipe already moves it and snaps.

  The track stays a native scroll box (scroll-snap, swipe and the keyboard keep working); the arrows and
  the drag only set its scrollLeft. Snapping is switched off while they move it (and not switched on again
  until the row has arrived, see snapOff), and a wheel or a touch on the track stops an animation.

  Numbers to tune: DURATION (seconds) and EASE (arrows and settling), SETTLE_MIN (the shortest settling,
  as a share of DURATION), DRAG_START (px), FLICK (px per ms), FLING_MIN and FLING_TIME (a row let go
  while moving).
  Reduced motion: the arrows and the settling jump at once; dragging still works.
*/
import { gsap } from 'gsap';

const DURATION = 0.7;
const EASE = 'power3.inOut'; // cubic in-out
/** a settle over a short distance is shorter: this share of DURATION at least, a full card is DURATION */
const SETTLE_MIN = 0.4;
/** px the pointer has to move before it counts as a drag (and not as a click) */
const DRAG_START = 5;
/** release speed (px per ms) from which a drag counts as a flick */
const FLICK = 0.5;
/** how far back (ms) the release speed is measured */
const FLICK_WINDOW = 100;
/** seconds the row takes to cover about two thirds of the way to the pointer while it is dragged (0: exactly under the pointer) */
const DRAG_SMOOTH = 0.06;
/** a release slower than this (px per ms, toward the card) settles with the ease of the arrows */
const FLING_MIN = 0.05;
/** the shortest settle (seconds) of a row that is let go while moving */
const FLING_TIME = 0.3;

export function initUseCasesCarousel(root: HTMLElement) {
  const track = root.querySelector<HTMLElement>('[data-track]')!;
  const prev = root.querySelector<HTMLButtonElement>('[data-prev]')!;
  const next = root.querySelector<HTMLButtonElement>('[data-next]')!;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  const step = () => track.firstElementChild!.getBoundingClientRect().width;
  const maxLeft = () => track.scrollWidth - track.clientWidth;
  // a row that overflows by less than half a card still has its end to go to (three cards on a tablet held sideways)
  const last = () => Math.max(maxLeft() > 1 ? 1 : 0, Math.round(maxLeft() / step()));
  const clamp = (n: number) => Math.min(last(), Math.max(0, n));

  let index = 0; // the card at the left edge, where the track is going
  let tween: gsap.core.Tween | null = null;

  const progress = root.querySelector<HTMLElement>('[data-progress]'); // the phone's line
  const arrows = () => {
    progress?.style.setProperty('--at', String((index + 1) / (last() + 1)));
    prev.disabled = index <= 0;
    next.disabled = index >= last();
  };
  /*
    Snapping must stay OFF from the moment the row is let go until it has arrived. If it is switched on
    even for an instant (and the scroll position is read, which forces a layout), the browser pulls the
    row to the nearest card at once and the animation has nothing left to move: that was the jerk on release.
  */
  const snapOff = () => (track.style.scrollSnapType = 'none');
  const snapOn = () => (track.style.scrollSnapType = '');
  const kill = () => {
    tween?.kill();
    tween = null;
  };
  /*
    While a mouse drag and its settling last, the track is "busy": the cards keep the fill they have (no
    pixels clear or fill while the row moves, which cost frames on a slow machine). When the row is at
    rest, it says so with `uc-rest` and the cards (use-cases-hover.ts) take the pointer's place again.
  */
  const free = () => {
    if (!track.hasAttribute('data-busy')) return;
    track.removeAttribute('data-busy');
    track.dispatchEvent(new CustomEvent('uc-rest'));
  };
  /** the row is at rest, or something else (the wheel, a finger) takes it over */
  const stop = () => {
    kill();
    snapOn();
    free();
  };

  /*
    Settle on card `to`: animated, or at once with reduced motion. `v` is the speed the row has now
    (px per ms, in scrollLeft direction). A row that is let go while moving keeps that speed and slows to a
    stop on the card (a cubic that starts at v and ends at 0). Without speed (the arrows, or a drag held
    still) it is the ease-in-out of the arrows.
  */
  const moveTo = (to: number, v = 0) => {
    index = clamp(to);
    arrows();
    const left = index >= last() ? maxLeft() : index * step();
    kill();
    if (reduced.matches) {
      snapOn();
      track.scrollLeft = left;
      free();
      return;
    }
    snapOff(); // before the position is read: see above
    const pos = { x: track.scrollLeft };
    const dist = left - pos.x;
    const d = Math.abs(dist);
    if (d < 0.5) {
      stop();
      return;
    }
    let duration = DURATION * Math.max(SETTLE_MIN, Math.min(1, d / step()));
    let ease: gsap.EaseString | gsap.EaseFunction = EASE;
    const toward = v * Math.sign(dist); // px per ms, toward the card
    if (toward > FLING_MIN) {
      duration = Math.min(duration, Math.max(FLING_TIME, (2 * d) / toward / 1000));
      const k = Math.min(3, (toward * 1000 * duration) / d); // start speed as a multiple of the average speed (3 is the most that does not overshoot)
      ease = (s: number) => k * (s * s * s - 2 * s * s + s) + 3 * s * s - 2 * s * s * s;
    }
    tween = gsap.to(pos, {
      x: left,
      duration,
      ease,
      onUpdate: () => (track.scrollLeft = pos.x),
      onComplete: stop,
    });
  };

  const go = (d: number) => {
    const to = clamp(index + d);
    if (to !== index) moveTo(to);
  };

  prev.addEventListener('click', () => go(-1));
  next.addEventListener('click', () => go(1));

  /* ---------- drag ---------- */

  interface Drag {
    id: number;
    x: number; // pointer x and track scrollLeft where the drag began
    left: number;
    moved: boolean;
    caught: boolean; // the row was still moving when the pointer went down (it is held where it is)
    samples: [number, number][]; // [time, pointer x] of the last moments, for the release speed
    want: number; // where the pointer says the row should be, and where the row is (it follows with a delay)
    cur: number;
    rowSamples: [number, number][]; // [time, row position] of the last moments, the speed the row has when it is let go
  }
  let drag: Drag | null = null;
  let swallowClick = false;

  /*
    The row does not sit exactly under the pointer: every frame it covers a share of the way to where the
    pointer says it should be (DRAG_SMOOTH is the time that takes for about two thirds of the way). That
    rounds off the small steps of the mouse and the start and stop of a drag. Off with reduced motion.
  */
  const follow = (_time: number, dt: number) => {
    if (!drag?.moved) return;
    const k = 1 - Math.exp(-Math.min(dt, 100) / (DRAG_SMOOTH * 1000));
    drag.cur += (drag.want - drag.cur) * k;
    if (Math.abs(drag.want - drag.cur) < 0.2) drag.cur = drag.want;
    track.scrollLeft = drag.cur;
    const now = performance.now();
    drag.rowSamples.push([now, drag.cur]);
    while (drag.rowSamples.length > 2 && now - drag.rowSamples[0][0] > FLICK_WINDOW) drag.rowSamples.shift();
  };
  const smooth = () => DRAG_SMOOTH > 0 && !reduced.matches;

  track.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch' || e.button !== 0) {
      stop(); // a finger or the wheel takes the track over; the browser scrolls and snaps it
      return;
    }
    // a row that is still moving is caught where it is: snapping stays off, or it would jump to a card
    const caught = !!tween;
    kill();
    const left = track.scrollLeft;
    drag = { id: e.pointerId, x: e.clientX, left, moved: false, caught, samples: [[e.timeStamp, e.clientX]], want: left, cur: left, rowSamples: [] };
  });

  track.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.moved) {
      if (Math.abs(e.clientX - drag.x) < DRAG_START) return;
      // the drag starts here: take over the track, and start from this point so the row does not jump
      drag.moved = true;
      drag.x = e.clientX;
      drag.left = drag.want = drag.cur = track.scrollLeft;
      track.setPointerCapture(e.pointerId);
      track.setAttribute('data-busy', '');
      snapOff();
      track.classList.add('is-dragging');
      window.getSelection()?.removeAllRanges();
      if (smooth()) gsap.ticker.add(follow);
    }
    drag.want = Math.min(maxLeft(), Math.max(0, drag.left - (e.clientX - drag.x)));
    if (!smooth()) track.scrollLeft = drag.cur = drag.want; // (otherwise `follow` moves the row, every frame)
    drag.samples.push([e.timeStamp, e.clientX]);
    while (drag.samples.length > 2 && e.timeStamp - drag.samples[0][0] > FLICK_WINDOW) drag.samples.shift();
  });

  const release = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag;
    drag = null;
    if (!d.moved) {
      if (d.caught) moveTo(index); // a click that only stopped the row: it goes on to the card it was heading for
      return;
    }
    gsap.ticker.remove(follow);
    track.classList.remove('is-dragging');
    if (track.hasPointerCapture(e.pointerId)) track.releasePointerCapture(e.pointerId);
    // the click that follows the release must not reach the card under the pointer
    swallowClick = true;
    setTimeout(() => (swallowClick = false), 0);

    // the speed of the last FLICK_WINDOW ms up to the release: a pointer that stopped before it let go is not a flick
    d.samples.push([e.timeStamp, e.clientX]);
    while (d.samples.length > 1 && e.timeStamp - d.samples[0][0] > FLICK_WINDOW) d.samples.shift();
    const [t0, x0] = d.samples[0];
    const [t1, x1] = d.samples[d.samples.length - 1];
    const speed = t1 > t0 ? (x0 - x1) / (t1 - t0) : 0; // px per ms, positive: the row is moving toward the later cards
    const pos = d.want / step(); // the card is chosen where the pointer is, the move starts from where the row is
    let to = Math.round(pos);
    if (speed > FLICK) to = Math.ceil(pos - 0.02);
    else if (speed < -FLICK) to = Math.floor(pos + 0.02);
    // the row keeps the speed it has when it is let go (it is a little behind the pointer, so not the pointer's speed)
    let rowSpeed = speed;
    if (d.rowSamples.length > 1) {
      const [rt0, rx0] = d.rowSamples[0];
      const [rt1, rx1] = d.rowSamples[d.rowSamples.length - 1];
      rowSpeed = rt1 > rt0 ? (rx1 - rx0) / (rt1 - rt0) : 0;
    }
    moveTo(to, rowSpeed);
  };
  track.addEventListener('pointerup', release);
  track.addEventListener('pointercancel', release);
  track.addEventListener(
    'click',
    (e) => {
      if (!swallowClick) return;
      e.stopPropagation();
      e.preventDefault();
    },
    true,
  );
  // the browser's own image and text dragging would take the gesture away from the pointer events
  track.addEventListener('dragstart', (e) => e.preventDefault());

  // a swipe, a drag or the wheel takes over: the arrows follow wherever the track ends up
  track.addEventListener('wheel', stop, { passive: true });
  track.addEventListener(
    'scroll',
    () => {
      if (tween || drag?.moved) return;
      index = track.scrollLeft >= maxLeft() - 1 ? last() : clamp(Math.round(track.scrollLeft / step()));
      arrows();
    },
    { passive: true },
  );
  arrows();
}
