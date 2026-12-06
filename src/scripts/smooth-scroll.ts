/*
  Smooth scroll (Lenis). The page keeps its native scrollbar and its native scroll position, so
  the sticky sections and the how it works scene (which read the scroll position on `scroll`)
  keep working. Lenis only eases the wheel and keyboard input towards the target position.

  Tune the feel here:
    LERP  how much of the remaining distance is covered each frame. Lower = longer glide
          (0.1 is Lenis default, 0.05 is very floaty).
    WHEEL how far one wheel notch travels (1 = native distance).
*/
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

const LERP = 0.085;
const WHEEL = 1;

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (!reduced) {
  const lenis = new Lenis({
    lerp: LERP,
    wheelMultiplier: WHEEL,
    smoothWheel: true,
    syncTouch: false, // touch keeps the native momentum scroll
    autoRaf: true,
  });

  // for the animation phase: ScrollTrigger.update runs from lenis.on('scroll', ...)
  (window as unknown as { lenis: Lenis }).lenis = lenis;
}
