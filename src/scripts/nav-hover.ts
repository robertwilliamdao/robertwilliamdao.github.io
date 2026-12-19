/*
  Header hover, the letter scramble (the drawn brackets are CSS, in NavLink.astro). Ported from
  reference/nav/reference/nav-hover.js, which is the source of truth for the numbers.

  On pointer enter or keyboard focus every letter flips through random glyphs and they land left
  to right. Leaving does nothing here; entering again starts over. Off with reduced motion and while
  the hero intro is writing the same labels in. A finger (a tablet shows these links) has no hover,
  so there a press plays the scramble and draws the brackets, with the class is-press (user,
  2026-12-10; press.ts). Not in the footer, where a tap just goes (user, 2026-12-19).

  One difference from the reference: the word is split into letter boxes only while it scrambles,
  and each box is measured at that moment. So the page scale, the fonts and a resize never leave a
  stale width behind, and at rest the link is plain text.
*/
import { isFinger, onPress } from './press';

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#/+-_:.';
/** a press: the brackets are drawn in this long, and a link to another page waits for it */
const DRAW = 320;
/** after a tap the brackets stay this long once drawn */
const STAY = 400;
/** a scrambling letter changes glyph every 40ms */
const FLIP = 40;
/** letter i lands on its real glyph at this many ms */
const SETTLE = (i: number) => 90 + 35 * i;

/**
 * The scramble of one word. `word` holds `label` as plain text; the returned function plays it, from the start each
 * time. The boxes it puts in carry .navlink__ch, which the component has to style (inline-block, centred, pre).
 * Also used by the rows of the industries list (nav-menu.ts).
 */
export function scrambler(word: HTMLElement, label: string) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let raf = 0;

  /** back to plain text */
  const rest = () => {
    word.textContent = label;
    word.removeAttribute('style');
  };

  return () => {
    if (reduced.matches || document.documentElement.classList.contains('is-intro')) return;
    cancelAnimationFrame(raf);
    rest();
    const width = word.getBoundingClientRect().width;

    // one box per letter, as wide as the letter is on screen, so random glyphs move nothing
    const text = word.firstChild!;
    const range = document.createRange();
    const boxes = [...label].map((char, i) => {
      range.setStart(text, i);
      range.setEnd(text, i + 1);
      const box = document.createElement('span');
      box.className = 'navlink__ch';
      box.textContent = char;
      box.style.width = `${range.getBoundingClientRect().width}px`;
      return box;
    });
    // the word keeps its own width too: the rounded boxes would add up to a fraction of a pixel more or less
    word.style.display = 'inline-block';
    word.style.width = `${width}px`;
    word.replaceChildren(...boxes);

    const t0 = performance.now();
    const tick = (now: number) => {
      const t = Math.max(0, now - t0); // a frame can be stamped just before t0
      let busy = false;
      boxes.forEach((box, i) => {
        const real = label[i];
        if (real === ' ') return;
        if (t >= SETTLE(i)) {
          box.textContent = real;
          return;
        }
        busy = true;
        const step = Math.floor(t / FLIP);
        box.textContent = GLYPHS[(step * 7 + i * 13 + ((i * step) % 5)) % GLYPHS.length];
      });
      if (busy) raf = requestAnimationFrame(tick);
      else rest();
    };
    tick(t0);
  };
}

export function initNavHover() {
  // links, and the header's "industries" button (NavMenu.astro)
  document.querySelectorAll<HTMLElement>('.navlink').forEach((link) => {
    const word = link.querySelector<HTMLElement>('.navlink__word');
    // the word as it is on screen: the spoken name can be longer ("Industries 04", NavLink.astro)
    const label = word?.textContent;
    if (!word || !label) return;
    const play = scrambler(word, label);

    link.addEventListener('pointerenter', (e) => {
      if (!isFinger(e)) play();
    });
    link.addEventListener('focus', () => {
      if (link.matches(':focus-visible')) play();
    });

    // the footer's links: a tap goes at once, with no brackets before it (user, 2026-12-19)
    if (link.closest('.foot')) return;

    let release = 0;
    onPress(link, {
      ms: DRAW,
      start: () => {
        window.clearTimeout(release);
        link.classList.add('is-press');
        play();
      },
      end: (left) => {
        window.clearTimeout(release);
        const off = () => link.classList.remove('is-press');
        if (left === null) off();
        else release = window.setTimeout(off, left + STAY);
      },
    });
  });
}
