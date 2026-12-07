/*
  Hero nav: a link's label writes itself in, one letter at a time from the left. Each letter flips
  through random characters for a moment and lands on its own (the same flip as the case studies
  and the steps of The solution, see text-swap.ts).

  Like the other text effects (text-fx.ts) it holds no timer: it returns an Fx, a length in
  milliseconds and a render(ms) that draws the frame at that time, so the hero timeline drives it
  and it scrubs with the rest of the intro. done() puts the link back to plain text.

  The real label stays in the link the whole time, hidden but laid out, so the link keeps its final
  width and the other links never move. The flipping text is laid over it in the same grid cell and
  has no width of its own. The two spans are styled in Hero.astro (.fx-nav, .fx-nav__real,
  .fx-nav__fx).
*/
import { FLIP, swapChars } from './text-swap';
import type { Fx } from './text-fx';

/** seconds the first letter waits for the last one, per character of the label */
const SPREAD_PER_CHAR = 0.016;
/** the jitter swapChars adds to each letter's start, in seconds (see text-swap.ts) */
const JITTER = 0.06;

/**
 * link: an element whose content is one plain label (the nav links).
 * key: tells links apart, so that two links do not flip the same letters in step.
 */
export function labelFlip(link: HTMLElement, key: number): Fx {
  const label = (link.textContent ?? '').trim();
  const spread = label.length * SPREAD_PER_CHAR;

  const real = document.createElement('span');
  real.className = 'fx-nav__real';
  real.textContent = label;
  const fx = document.createElement('span');
  fx.className = 'fx-nav__fx';
  fx.setAttribute('aria-hidden', 'true');
  const wrap = document.createElement('span');
  wrap.className = 'fx-nav';
  wrap.append(real, fx);
  link.replaceChildren(wrap);

  // every slot starts as a space, so a letter keeps its place while the ones before it are still flipping
  const blank = ' '.repeat(label.length);
  const frame = (s: number) => swapChars(blank, label, s, spread, key);
  fx.textContent = blank;

  return {
    duration: (spread + JITTER + FLIP) * 1000 + 40,
    render(ms) {
      fx.textContent = frame(Math.max(0, ms) / 1000);
    },
    done() {
      link.textContent = label;
    },
  };
}
