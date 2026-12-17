/*
  How the menu of the phone and the tablet comes and goes (user, 2026-12-08): square pixels slide in from the
  right until they are the whole sheet, and leave the same way, back to the right. They are the pixels of the
  page transitions (pixel-breakup.ts): 15 across on the phone and 26 on the tablet, a ragged front, each one
  orange for a moment before it turns into the sheet. Orange is the only colour, wherever the menu is opened from (user, 2026-12-08),
  also on the orange hero.

  The sheet is cut with clip-path: path() made of the pixels that have arrived, so the logo and the
  titles show exactly where a pixel has landed. The coloured ones are drawn on a canvas inside the sheet.
  Pixel edges are whole CSS px and two neighbours share the number, so no seam opens.

  Numbers to tune: IN_MS, OUT_MS, BEAT (share of the sweep a pixel stays orange), and the mix in
  thresholds() (how straight the front is).
*/
import { gsap } from 'gsap';
import { noiseField, rng, token } from './solution-util';

// asked here and not from viewport.ts, which reloads the page on a layout change: the contact form must not be lost
const COLS = window.matchMedia('(min-width: 768px) and (max-width: 1100px)').matches ? 26 : 15;
const IN_MS = 600;
const OUT_MS = 450;
const BEAT = 0.1;

/** one number per pixel, the share of the sweep at which the sheet is there: the right column first */
function thresholds(rows: number): Float64Array {
  const clusters = noiseField(COLS, rows, 6, 31);
  const r = rng(7);
  const th = new Float64Array(COLS * rows);
  for (let row = 0; row < rows; row++) {
    for (let c = 0; c < COLS; c++) {
      const bc = Math.floor(c / 3) * 3 + 1;
      const br = Math.floor(row / 3) * 3 + 1;
      th[row * COLS + c] = (1 - (c + 0.5) / COLS) * 0.64 + clusters(bc, br) * 0.24 + r() * 0.12;
    }
  }
  let lo = Infinity;
  let hi = -Infinity;
  for (const t of th) {
    if (t < lo) lo = t;
    if (t > hi) hi = t;
  }
  // the first pixel turns orange right after the start, the last one is in at the end
  for (let i = 0; i < th.length; i++) th[i] = BEAT + 0.01 + ((th[i] - lo) / (hi - lo)) * (0.99 - BEAT);
  return th;
}

export function createSweep(sheet: HTMLElement) {
  const canvas = document.createElement('canvas');
  canvas.className = 'mmenu__beat';
  canvas.setAttribute('aria-hidden', 'true');
  sheet.appendChild(canvas);
  const ctx = canvas.getContext('2d')!;
  const front = token('--orange');

  const state = { p: 0 };
  let W = 0;
  let H = 0;
  let rows = 0;
  let xs: number[] = [];
  let ys: number[] = [];
  let th = new Float64Array(0);

  const lay = () => {
    W = sheet.offsetWidth;
    H = sheet.offsetHeight;
    const S = W / COLS;
    rows = Math.ceil(H / S);
    xs = Array.from({ length: COLS + 1 }, (_, i) => Math.round(i * S));
    ys = Array.from({ length: rows + 1 }, (_, i) => Math.round(i * S));
    th = thresholds(rows);
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const draw = () => {
    const p = state.p;
    ctx.clearRect(0, 0, W, H);
    if (p >= 1) {
      sheet.style.clipPath = '';
      return;
    }
    let d = '';
    ctx.fillStyle = front;
    for (let row = 0; row < rows; row++) {
      let run = -1;
      for (let c = 0; c <= COLS; c++) {
        const t = c < COLS ? th[row * COLS + c] : Infinity;
        const here = p >= t - BEAT; // orange or sheet
        if (here && p < t) ctx.fillRect(xs[c], ys[row], xs[c + 1] - xs[c], ys[row + 1] - ys[row]);
        if (here && run < 0) run = c;
        else if (!here && run >= 0) {
          d += `M${xs[run]} ${ys[row]}H${xs[c]}V${ys[row + 1]}H${xs[run]}Z`;
          run = -1;
        }
      }
    }
    // path('') is not valid CSS: with nothing there, cut to a point
    sheet.style.clipPath = d ? `path('${d}')` : 'polygon(0 0, 0 0, 0 0)';
  };

  return {
    /** bring the sheet in or take it out; turning round in the middle goes back from where it is */
    to(open: boolean, instant: boolean, done?: () => void) {
      gsap.killTweensOf(state);
      if (state.p === 0 || state.p === 1) lay(); // the screen may have changed since the last time
      const end = open ? 1 : 0;
      if (instant) {
        state.p = end;
        draw();
        done?.();
        return;
      }
      draw();
      gsap.to(state, {
        p: end,
        duration: (Math.abs(end - state.p) * (open ? IN_MS : OUT_MS)) / 1000,
        ease: 'none',
        onUpdate: draw,
        onComplete: done,
      });
    },
  };
}
