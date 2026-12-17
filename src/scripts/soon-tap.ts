/*
  "Coming soon" on the footer's links, for a tap or a click without the mouse label (user, 2026-12-09, tablet and
  phone): the desktop's "Coming soon" tag (the cream chip with the orange square, .foot__soon in Footer.astro) grows
  out of the end of the word that was pressed, stays SHOW_MS, and shrinks away. The desktop keeps its tag on the
  mouse (cursor-label.ts); this is for the tablet and phone layouts, and for a screen with no mouse.

  The chip is SCALE of the desktop size (20% smaller). It grows and shrinks on one ease in and out, with no
  overshoot (user, 2026-12-09: it used to swell past its size and settle back, which read as a flash). Pressing
  another word while it shows moves it there and starts the time again; pressing the same word starts the time
  again. Scrolling puts it away at once, because the word moves and the chip does not (it is fixed to the screen).

  The chip always stands on the row of the word that was pressed, to the right of it. When there is no room
  between the end of the word and the right edge of the screen (the phone's second column, for the longer words),
  it slides left until it fits and covers the last letters of the word a little, which the user allowed
  (2026-12-09). It used to drop under the word instead, which put it beside the next word and read as the wrong
  link.
  Reduced motion: it shows and goes at once.

  Numbers to tune: SCALE, SHOW_MS (how long it stays), GAP (from the word), EDGE (from the screen edge), GROW,
  SHRINK, MOVE (seconds).
*/
import { gsap } from 'gsap';

const SCALE = 0.8;
const SHOW_MS = 3000;
/** pixels between the end of the word and the chip */
const GAP = 8;
/** the chip stays this far from the right edge of the screen */
const EDGE = 6;
const GROW = 0.45;
const SHRINK = 0.35;
const MOVE = 0.35;
const EASE = 'power2.inOut';

/** when: which clicks show the chip (all of them without it); the footer's "Copied" uses it for the keyboard on a desktop */
export function soonTap(lists: HTMLElement[], label: HTMLElement, when: (e: MouseEvent) => boolean = () => true) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  gsap.set(label, { xPercent: 0, yPercent: -50, x: 0, y: 0, scale: 0, transformOrigin: '0% 50%' });
  let timer = 0;
  let shown = false;

  const hide = () => {
    window.clearTimeout(timer);
    timer = 0;
    if (!shown) return;
    shown = false;
    if (reduced.matches) gsap.set(label, { scale: 0 });
    else gsap.to(label, { scale: 0, duration: SHRINK, ease: EASE, overwrite: 'auto' });
  };

  /** the box of the word itself (the link may be wider than its text) */
  const textBox = (link: HTMLElement) => {
    const range = document.createRange();
    range.selectNodeContents(link);
    return range.getBoundingClientRect();
  };

  const show = (link: HTMLElement) => {
    const word = textBox(link);
    const width = label.offsetWidth * SCALE;
    // beside the word, or as far right as the screen allows (over its last letters), never off the screen
    const x = Math.max(EDGE, Math.min(word.right + GAP, window.innerWidth - EDGE - width));
    const y = word.top + word.height / 2;
    window.clearTimeout(timer);
    if (reduced.matches) gsap.set(label, { x, y, scale: SCALE });
    else if (shown) gsap.to(label, { x, y, scale: SCALE, duration: MOVE, ease: EASE, overwrite: 'auto' });
    else {
      gsap.set(label, { x, y });
      gsap.to(label, { scale: SCALE, duration: GROW, ease: EASE, overwrite: 'auto' });
    }
    shown = true;
    timer = window.setTimeout(hide, SHOW_MS);
  };

  lists.forEach((list) =>
    list.addEventListener('click', (e) => {
      const link = (e.target as Element).closest<HTMLElement>('a');
      if (link && list.contains(link) && when(e)) show(link);
    }),
  );
  window.addEventListener('scroll', hide, { passive: true });
  window.addEventListener('blur', hide);
}
