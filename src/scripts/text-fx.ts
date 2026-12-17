/*
  Text animations, ported from strata-text-animation-reference.html.

    dotReveal     headline: two rows of square dots sweep across the line, hold for a beat, then clear
                  left to right, and the text shows where they leave.
    cursorReveal  body: a 3-square pixel cursor steps along the line and reveals the text behind it,
                  then switches off one square at a time.

  Both return an Fx: a length in milliseconds and a render(ms) that draws the frame at that time.
  They hold no timers of their own, so a GSAP timeline can drive them (see hero-intro.ts), and the
  whole thing scrubs and pauses with the rest of the intro. done() puts the line back to normal.
*/

import { dotGrid, paintDots, sizeCanvas } from './dot-grid';

const ease = (t: number) => 1 - Math.pow(1 - t, 3);

/** the phone plays a hero's text this much faster, the home intro included (user, 2026-12-10). 1 = as on desktop */
export const PHONE_SPEED = 1.2;

/** `speed` divides every time of an effect: a hero on the phone (PHONE_SPEED) */
export interface Tempo {
  speed?: number;
}

export interface Fx {
  /** length in ms */
  duration: number;
  render(ms: number): void;
  done(): void;
}

/* ---------- headline: data-dot reveal ---------- */

const IN = 520; // dots sweep in
const HOLD = 60;
const OUT = 560; // dots clear out

interface Dot {
  x: number;
  y: number;
  a: number; // sweep-in threshold: a ragged front
  b: number; // clear-out threshold: looser, more scattered
}

/**
 * line: a block that holds one `.txt` child with the text. A canvas is laid over it.
 * dot: color of the squares. mask: the background color behind the line (it hides the text under
 * the dots, so no letter peeks through). The dots touch, with no gap: see dot-grid.ts.
 */
export function dotReveal(line: HTMLElement, o: { dot: string; mask: string } & Tempo): Fx {
  const sp = o.speed ?? 1;
  const tIn = IN / sp;
  const tHold = HOLD / sp;
  const tOut = OUT / sp;
  const txt = line.querySelector<HTMLElement>('.txt')!;
  const cv = document.createElement('canvas');
  cv.className = 'fx-dots';
  cv.setAttribute('aria-hidden', 'true');
  line.appendChild(cv);

  const r = line.getBoundingClientRect();
  const W = Math.round(r.width);
  const H = Math.round(r.height);
  const ctx = sizeCanvas(cv, W, H);
  txt.style.clipPath = 'inset(0 100% 0 0)';

  // the dot grid follows the type size: two rows that nearly fill the line
  const g = dotGrid(H);
  const cols = Math.ceil(W / g.S);
  const dots: Dot[] = [];
  for (let c = 0; c <= cols; c++) {
    for (const y of g.rows) {
      if (Math.random() < 0.05) continue; // a few gaps, so it reads as data
      dots.push({ x: c * g.S, y, a: (c / cols) * 0.82 + Math.random() * 0.18, b: (c / cols) * 0.6 + Math.random() * 0.4 });
    }
  }

  return {
    duration: tIn + tHold + tOut + 200 / sp,
    render(ms) {
      ctx.clearRect(0, 0, W, H);
      const pin = ease(Math.min(1, ms / tIn));
      const pout = ms > tIn + tHold ? ease(Math.min(1, (ms - tIn - tHold) / tOut)) : 0;
      // the text sits under the dots and shows through as they clear
      txt.style.clipPath = ms > tIn ? 'none' : 'inset(0 100% 0 0)';
      paintDots(ctx, g, H, dots.filter((d) => pin >= d.a && pout < d.b), o.dot, o.mask);
    },
    done() {
      cv.remove();
      txt.style.clipPath = '';
    },
  };
}

/* ---------- body: pixel cursor ---------- */

const D = 480; // time for the cursor to cross a line

/*
  The cursor is a block of 2 rows x COLS columns of touching squares, as tall as the line (spec:
  reference/text/body-cursor-update.md, reference/text/body-cursor-reference.html, "Block cursor,
  4 cols"). A square is floor(line height x .86 / 2), the same rule as the headline dots
  (dot-grid.ts), so the block scales with the type size. The line is revealed one square at a time.
  At the line end the columns switch off from the back, one per COLS_OFF ms; the lead column holds
  one extra beat. Squares switch off, they never fade. Each square is drawn 1px larger than its
  cell and the canvas has its exact size (dot-grid.ts), so no seam opens at a fractional zoom.
*/
const COLS = 4; // columns of the block
const COL_OFF = 60; // ms between two columns switching off

/**
 * line: a block that holds the text of one rendered line (a SplitText line). Its children are
 * wrapped, so call split.revert() to put the paragraph back.
 * color: the block. Cream background: orange. Orange background: ink. Ink background: cream.
 * u: not used any more (the size comes from the line height); kept so the callers need no change.
 */
export function cursorReveal(line: HTMLElement, o: { color: string; u?: number } & Tempo): Fx {
  const sp = o.speed ?? 1;
  const dur = D / sp;
  const colOff = COL_OFF / sp;
  const t = document.createElement('span');
  t.className = 'fx-t';
  while (line.firstChild) t.appendChild(line.firstChild);
  line.appendChild(t);

  line.style.position = 'relative';
  line.style.display = 'block';
  line.style.width = 'max-content';
  line.style.maxWidth = '100%';

  const W = Math.round(line.offsetWidth);
  const H = Math.round(line.offsetHeight);
  const S = Math.max(3, Math.floor((H * 0.86) / 2));
  const top = Math.round((H - 2 * S) / 2);

  // the canvas reaches a little past the line end, so the block can run off it
  const cv = document.createElement('canvas');
  cv.className = 'fx-cvs';
  cv.setAttribute('aria-hidden', 'true');
  cv.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none';
  line.appendChild(cv);
  const ctx = sizeCanvas(cv, W + 2 * S + 6, H);
  t.style.clipPath = 'inset(0 100% 0 0)';

  return {
    duration: dur + COLS * colOff + 20 / sp,
    render(ms) {
      ctx.clearRect(0, 0, W + 2 * S + 6, H);
      if (ms <= 0) {
        // before the effect starts (the timeline renders every tween once at its start): nothing shows
        t.style.clipPath = 'inset(0 100% 0 0)';
        return;
      }
      const e = ms / dur;
      const x = Math.min(1, e);
      const p = x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; // ease in-out, so the cursor is seen travelling
      const xq = Math.round((p * W) / S) * S;
      t.style.clipPath = e >= 1 ? 'none' : `inset(0 ${Math.max(0, W - xq)}px 0 0)`;
      // after the line end the columns switch off from the back, one per COL_OFF; the lead holds one extra beat
      const k = (e - 1) * dur;
      const step = Math.floor(k / colOff);
      const keep = e <= 1 ? COLS : step < COLS - 1 ? COLS - 1 - step : k < COLS * colOff ? 1 : 0;
      if (keep <= 0) return;
      const lead = xq + 4; // the lead column sits just past the revealed edge
      ctx.fillStyle = o.color;
      for (let c = 0; c < keep; c++) {
        for (const y of [top, top + S]) ctx.fillRect(Math.round(lead - c * S), y, S + 1, S + 1);
      }
    },
    done() {
      cv.remove();
      t.style.clipPath = '';
    },
  };
}
