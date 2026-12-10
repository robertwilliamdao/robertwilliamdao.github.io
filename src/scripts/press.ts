/*
  A finger has no hover, so on a phone or a tablet the desktop hover plays on a press (user, 2026-12-10):
  the pixel fill of the buttons (button-fx.ts) and the brackets and letter scramble of the header links
  (nav-hover.ts). A mouse keeps the plain hover.

    press        the effect starts PRESS_DELAY ms after the finger lands, or at once on a quicker tap
    swipe        a swipe that begins on a button calls it off, so scrolling the page lights nothing up
    other page   a tap on a link to another page waits until the effect has played, then goes
*/

/** the finger rests this long before the effect starts */
const PRESS_DELAY = 70;

const canHover = window.matchMedia('(hover: hover)');
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

/** a finger, or a pen on a screen that cannot hover */
export const isFinger = (e: PointerEvent) => e.pointerType === 'touch' || (e.pointerType === 'pen' && !canHover.matches);

interface Press {
  /** how long the effect takes to play in, in ms */
  ms: number;
  start: () => void;
  /** the finger is gone. `left` is the time the effect still needs, or null when the press was called off */
  end: (left: number | null) => void;
}

export function onPress(el: HTMLElement, { ms, start, end }: Press) {
  let down = false;
  let timer = 0;
  let began = 0; // when the effect of this press started, 0 before that
  let replay = false;

  const begin = () => {
    window.clearTimeout(timer);
    if (began) return;
    began = performance.now();
    start();
  };
  const left = () => (reduced.matches ? 0 : Math.max(0, ms - (performance.now() - began)));

  el.addEventListener('pointerdown', (e) => {
    if (!isFinger(e)) return;
    down = true;
    began = 0;
    window.clearTimeout(timer);
    timer = window.setTimeout(begin, PRESS_DELAY);
  });
  el.addEventListener('pointerup', (e) => {
    if (!down) return;
    down = false;
    // lifted somewhere else: the finger slid off, so nothing happens
    if (el.contains(document.elementFromPoint(e.clientX, e.clientY))) {
      begin();
      end(left());
    } else {
      window.clearTimeout(timer);
      end(null);
    }
  });
  // the browser took the finger for a scroll
  el.addEventListener('pointercancel', () => {
    if (!down) return;
    down = false;
    window.clearTimeout(timer);
    end(null);
  });

  el.addEventListener('click', (e) => {
    if (replay || !began || !(el instanceof HTMLAnchorElement)) return;
    if (el.origin !== window.location.origin || el.pathname === window.location.pathname) return;
    const wait = left();
    began = 0;
    if (wait <= 0) return;
    // held back, then clicked again, so the page transition and the section links still do their part
    e.preventDefault();
    e.stopPropagation();
    window.setTimeout(() => {
      replay = true;
      el.click();
      replay = false;
    }, wait);
  });
}
