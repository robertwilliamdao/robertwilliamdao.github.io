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

const ease = (t: number) => 1 - Math.pow(1 - t, 3);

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
 * the dots, so no letter peeks through the gaps between squares).
 */
export function dotReveal(line: HTMLElement, o: { dot: string; mask: string }): Fx {
  const txt = line.querySelector<HTMLElement>('.txt')!;
  const cv = document.createElement('canvas');
  cv.className = 'fx-dots';
  cv.setAttribute('aria-hidden', 'true');
  line.appendChild(cv);

  const r = line.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  const W = Math.round(r.width);
  const H = Math.round(r.height);
  cv.width = W * dpr;
  cv.height = H * dpr;
  const ctx = cv.getContext('2d')!;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  txt.style.clipPath = 'inset(0 100% 0 0)';

  // the dot grid follows the type size: two rows that nearly fill the line
  const GAP = 2;
  const ROWS = 2;
  const S = Math.max(4, Math.floor((H * 0.86 - (ROWS - 1) * GAP) / ROWS));
  const STEP = S + GAP;
  const top = Math.round((H - (ROWS * S + (ROWS - 1) * GAP)) / 2);
  const rows = [...Array(ROWS).keys()].map((i) => top + i * STEP);
  const cols = Math.floor(W / STEP);
  const dots: Dot[] = [];
  for (let c = 0; c <= cols; c++) {
    for (const y of rows) {
      if (Math.random() < 0.05) continue; // a few gaps, so it reads as data
      dots.push({ x: c * STEP, y, a: (c / cols) * 0.82 + Math.random() * 0.18, b: (c / cols) * 0.6 + Math.random() * 0.4 });
    }
  }

  return {
    duration: IN + HOLD + OUT + 200,
    render(ms) {
      ctx.clearRect(0, 0, W, H);
      const pin = ease(Math.min(1, ms / IN));
      const pout = ms > IN + HOLD ? ease(Math.min(1, (ms - IN - HOLD) / OUT)) : 0;
      // the text sits under the dots and shows through as they clear
      txt.style.clipPath = ms > IN ? 'none' : 'inset(0 100% 0 0)';
      for (const d of dots) {
        if (pin >= d.a && pout < d.b) {
          const first = d.y === top ? top : 0;
          const last = d.y === rows[ROWS - 1] ? top : 0;
          ctx.fillStyle = o.mask;
          ctx.fillRect(d.x, d.y - first, STEP, STEP + first + last);
          ctx.fillStyle = o.dot;
          ctx.fillRect(d.x, d.y, S, S);
        }
      }
    },
    done() {
      cv.remove();
      txt.style.clipPath = '';
    },
  };
}

/* ---------- body: pixel cursor ---------- */

const D = 480; // time for the cursor to cross a line

/**
 * line: a block that holds the text of one rendered line (a SplitText line). Its children are
 * wrapped, so call split.revert() to put the paragraph back.
 * u: one design pixel in screen pixels, so the cursor scales with the page.
 */
export function cursorReveal(line: HTMLElement, o: { color: string; u: number }): Fx {
  const t = document.createElement('span');
  t.className = 'fx-t';
  while (line.firstChild) t.appendChild(line.firstChild);
  line.appendChild(t);
  const c = document.createElement('i');
  c.className = 'fx-cur';
  c.setAttribute('aria-hidden', 'true');
  line.appendChild(c);

  line.style.position = 'relative';
  line.style.display = 'block';
  line.style.width = 'max-content';
  line.style.maxWidth = '100%';

  const SQ = Math.max(3, Math.round(6 * o.u)); // square
  const PITCH = Math.max(SQ + 1, Math.round(7 * o.u)); // steps like the headline grid
  const lead = Math.round(4 * o.u);
  const Wl = line.offsetWidth;
  const shadow2 = `-${PITCH}px 0 0 0 ${o.color}`;
  const shadow3 = `${shadow2}, -${PITCH * 2}px 0 0 0 ${o.color}`;

  c.style.width = c.style.height = `${SQ}px`;
  c.style.marginTop = `${-SQ / 2}px`;
  c.style.background = o.color;
  c.style.opacity = '0';
  t.style.clipPath = 'inset(0 100% 0 0)';

  return {
    duration: D + 200,
    render(ms) {
      if (ms <= 0) {
        // before the effect starts (the timeline renders every tween once at its start): nothing shows
        c.style.opacity = '0';
        t.style.clipPath = 'inset(0 100% 0 0)';
        return;
      }
      const e = ms / D;
      const x = Math.min(1, e);
      const p = x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; // ease in-out, so the cursor is seen travelling
      const xq = Math.round((p * Wl) / PITCH) * PITCH;
      t.style.clipPath = e >= 1 ? 'none' : `inset(0 ${Math.max(0, Wl - xq)}px 0 0)`;
      if (e <= 1) {
        c.style.left = `${xq + lead}px`;
        c.style.opacity = '1';
        c.style.boxShadow = shadow3;
      } else {
        // at the line end the squares switch off one at a time, no fade
        const k = (e - 1) * D;
        c.style.boxShadow = k < 60 ? shadow2 : 'none';
        c.style.opacity = k < 180 ? '1' : '0';
      }
    },
    done() {
      c.remove();
      t.style.clipPath = '';
    },
  };
}
