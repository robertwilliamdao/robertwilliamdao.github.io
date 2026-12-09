/*
  Industries: the name in the coloured bar of a card ("Airports & aviation", ...) shows only while
  the card is pinned. A card that is still sliding up has an empty bar. The moment the card snaps
  to its sticky offset (0 / 30 / 60 / 90 design px) the name builds itself, letter by letter from
  left to right: each letter flips through random letters for a moment and lands (the same flip as
  the case studies and the question table, text-swap.ts). Scrolled back out of the pin, the name
  goes at once; pinning again plays it again.

  A card counts as pinned when its top edge is at (or above, once the stack ends) its own sticky
  `top`. The last card does not stick: it reaches its place and moves straight on, so a name that
  waited for that moment would only show as the bar leaves the screen. Its name builds while it
  climbs the last LAST_EARLY of a screen instead. The tablet and the phone do not stick and have no bar (user,
  2026-12-09), so the script does nothing there. The script adds `.is-stuck` to the card and
  `.is-armed` to the section; what is hidden is in Industries.astro. Cards that are already pinned when the page loads (a reload half way down)
  show their name without the flip. Without the script nothing is hidden. With reduced motion the
  name shows at once.

  Numbers to tune: SPREAD (seconds from the first letter's turn to the last; one letter flips for
  FLIP seconds, text-swap.ts).
*/
import { gsap } from 'gsap';
import { FLIP, swapChars } from './text-swap';
import { isPhone, isTablet } from './viewport';

/** how close (px) the top edge must be to the sticky offset to count as pinned */
const TOLERANCE = 0.75;

/** seconds from the first letter's turn to the last */
const SPREAD = 0.35;

/** swapChars adds up to this much jitter to each letter's turn */
const JITTER = 0.06;

/** share of the screen height: how far below its place the last card's name starts to build */
const LAST_EARLY = 0.25;

export function initIndustriesPin(root: HTMLElement) {
  const cards = [...root.querySelectorAll<HTMLElement>('.card')];
  if (!cards.length || isPhone() || isTablet()) return; // the cards do not stick on the phone or the tablet (user, 2026-12-09)
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lastEarly = LAST_EARLY;

  const labels = cards.map((card) => card.querySelector<HTMLElement>('.card__bar-text')!);
  const full = labels.map((el) => el.textContent ?? '');
  // before its turn a letter is a blank of the same width, so nothing moves while the name builds
  const blank = full.map((text) => text.replace(/[^ ]/g, ' '));
  const tweens: Array<gsap.core.Tween | null> = cards.map(() => null);

  // the sticky offsets in px; they follow the page scale, so they are read again on resize
  let tops: number[] = [];
  const readTops = () => {
    tops = cards.map((card) => parseFloat(getComputedStyle(card).top) || 0);
  };

  /** end the flip: the name is whole again and the box is free to size itself */
  const settle = (i: number) => {
    tweens[i]?.kill();
    tweens[i] = null;
    labels[i].textContent = full[i];
    labels[i].style.width = '';
  };

  const play = (i: number) => {
    settle(i);
    const el = labels[i];
    // the box keeps the width of the whole name, so letters of other widths do not move the rest
    el.style.width = `${el.getBoundingClientRect().width}px`;
    const clock = { t: 0 };
    const draw = () => {
      el.textContent = swapChars(blank[i], full[i], clock.t, SPREAD, 40 + i);
    };
    draw();
    const total = SPREAD + JITTER + FLIP;
    tweens[i] = gsap.to(clock, { t: total, duration: total, ease: 'none', onUpdate: draw, onComplete: () => settle(i) });
  };

  let ready = false;
  const update = () => {
    cards.forEach((card, i) => {
      const early = i === cards.length - 1 ? lastEarly * window.innerHeight : 0;
      const stuck = card.getBoundingClientRect().top <= tops[i] + early + TOLERANCE;
      if (stuck === card.classList.contains('is-stuck')) return;
      card.classList.toggle('is-stuck', stuck);
      if (!stuck) settle(i);
      else if (ready && !reduce) play(i);
    });
  };

  readTops();
  update();
  ready = true;
  root.classList.add('is-armed');

  window.addEventListener('scroll', update, { passive: true });
  new ResizeObserver(() => {
    readTops();
    update();
  }).observe(root);

  if (import.meta.env?.DEV) {
    (window as unknown as Record<string, unknown>).__indPin = () => cards.map((c) => c.classList.contains('is-stuck'));
  }
}
