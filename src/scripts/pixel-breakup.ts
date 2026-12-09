/*
  The pixel break-up, shared by the two page transitions that use it:
    - What we do over The solution (solution-reveal.ts)
    - The solution over Products (solution-exit.ts)
  and by blocks that are not pinned and only break up inside their own frame (the `scrolls` option):
  the cover photo of the case studies (cover-pixels.ts), the hero over the airport photo and the
  people section over the FAQ (both through scroll-breakup.ts).

  Spec: reference/solution/solution-reveal-spec.md (section 2). The bottom screen of the target is a
  grid of 44 columns of square pixels. Each pixel has a threshold; a scrubbed progress p (0 to 1)
  cuts out every pixel whose threshold is below it. The target is cut with clip-path: path() made
  of the pixels that still stand (rebuilt only when the set of cleared pixels changes), and the
  pixel that is about to go shows as an orange square for a moment, drawn on a canvas that lies
  over the target and is clipped with it. The orange squares touch (no outline, no gap).

  Numbers to tune: COLS (pixels across), BEAT (how long the orange shows, as a share of p).
*/
import { noiseField, rng, token } from './solution-util';
import { isPhone, isTablet, screenHeight } from './viewport';

// 1512 / 44 = 34px squares at the design width, 393 / 15 = 26px on a phone (the phone's are half again
// as big as its first version, 22 columns; asked 2026-12-08, for the phone only), and 834 / 26 = 32px
// on a tablet (it had 44 columns; asked 20% bigger on 2026-12-08, then 40% bigger again on -09, tablet only)
const COLS = isPhone() ? 15 : isTablet() ? 26 : 44;
const BEAT = 0.022;

/** one threshold per pixel (progress at which it is cut out), bottom first, then clusters and crumbs */
function thresholds(rows: number): Float64Array {
  const big = noiseField(COLS, rows, 8, 31);
  const mid = noiseField(COLS, rows, 2, 41);
  const r = rng(3);
  const th = new Float64Array(COLS * rows);
  for (let rr = 0; rr < rows; rr++) {
    for (let c = 0; c < COLS; c++) {
      const bc = Math.floor(c / 4) * 4 + 2;
      const br = Math.floor(rr / 4) * 4 + 2;
      th[rr * COLS + c] = (1 - (rr + 0.5) / rows) * 0.4 + big(bc, br) * 0.32 + mid(c, rr) * 0.16 + r() * 0.12;
    }
  }
  let lo = Infinity;
  let hi = -Infinity;
  for (const t of th) {
    if (t < lo) lo = t;
    if (t > hi) hi = t;
  }
  for (let i = 0; i < th.length; i++) th[i] = 0.03 + ((th[i] - lo) / (hi - lo)) * 0.94; // first hole at 3%, last at 97%
  return th;
}

export interface Breakup {
  /** measure the target and lay the pixel grid on its bottom screen; call again after a resize */
  build(): void;
  /** cut out the pixels up to progress p (0 to 1) */
  set(p: number): void;
}

export function createBreakup(o: {
  /** the element that breaks up (its clip-path is set) */
  target: HTMLElement;
  /** told the size of the target after every build */
  onBuild?: (size: { W: number; H: number }) => void;
  /**
    A target that is not pinned but scrolls with the page and is shorter than a screen (the cover photo
    of the case studies): the pixel grid then covers the target only, from its bottom edge up, and is
    snapped to the screen pixels of the target's place in the page instead of a pin. The target needs
    `overflow: clip` (the top row of the grid can stick out above it). Default: a pinned target that
    is one screen tall or more, with the grid on its bottom screen.
  */
  scrolls?: boolean;
  /** the colour token of the square that shows before a pixel goes (default `--orange`; the hero is orange itself, so it uses `--ink`) */
  beat?: string;
}): Breakup {
  const { target } = o;
  const ORANGE = token(o.beat ?? '--orange');

  const beat = document.createElement('canvas');
  beat.className = 'sol__beat';
  beat.setAttribute('aria-hidden', 'true');
  target.appendChild(beat);
  const bx = beat.getContext('2d')!;

  let W = 0;
  let H = 0;
  let TS = 0;
  let ROWS = 0;
  let topY = 0;
  let DPR = 1; // device pixels per CSS pixel (the real one, so the grid lands on whole screen pixels)
  let XS: number[] = []; // the edge of every column, snapped to whole screen pixels (COLS + 1 numbers)
  let YS: number[] = []; // the edge of every row, from the top of the break-up area (ROWS + 1 numbers)
  let TH = new Float64Array(0);
  let S = new Uint8Array(0); // 0 standing, 1 orange beat, 2 cleared
  let p = 0;

  /*
    Why the grid is snapped: a pixel is 34.36 CSS px wide at 1512 (W / 44), which is not a whole
    number of screen pixels at any zoom. With the edges left fractional, the clip path and the
    orange squares each blend their edge with what is behind it, and a faint 1px line (grey where a
    hole meets cream, pink where orange meets cream) shows between pixels at 125% and 150%
    display scaling. Every edge below is moved to a whole screen pixel, and the clip path and the
    canvas use the very same numbers, so a pixel is exactly as wide as the screen can draw it
    (+-1 screen pixel between two columns, which nobody sees).
  */
  const drawBeat = () => {
    const dpr = Math.min(3, DPR);
    bx.setTransform(dpr, 0, 0, dpr, 0, 0);
    bx.clearRect(0, 0, W, H - YS[0]);
    bx.fillStyle = ORANGE;
    // The orange pixels touch: no outline and no gap (user, 2026-12-06). Two neighbours use the
    // same number for the edge they share. Each square is also 1 screen pixel larger than its cell
    // on every side: on the hole side the clip path cuts it back to the exact edge, on the other
    // sides it lies under a pixel that is still standing, so no cream line can open between the
    // square and the hole whatever the zoom.
    const b = 1 / DPR;
    for (let i = 0; i < S.length; i++) {
      if (S[i] !== 1) continue;
      const c = i % COLS;
      const r = Math.floor(i / COLS);
      const x0 = XS[c] - b;
      const y0 = YS[r] - YS[0] - b;
      bx.fillRect(x0, y0, XS[c + 1] - XS[c] + 2 * b, YS[r + 1] - YS[r] + 2 * b);
    }
  };

  const num = (v: number) => String(Math.round(v * 1000) / 1000);

  const setClip = (cleared: number) => {
    if (cleared === 0) {
      target.style.clipPath = '';
      return;
    }
    // everything above the bottom screen (when the target is taller than one screen), then the
    // pixels that still stand, as runs along each row
    let d = YS[0] > 0 ? `M0 0H${W}V${num(YS[0])}H0Z` : '';
    for (let rr = 0; rr < ROWS; rr++) {
      const y0 = num(YS[rr]);
      const y1 = num(YS[rr + 1]);
      let run = -1;
      for (let c = 0; c <= COLS; c++) {
        const standing = c < COLS && S[rr * COLS + c] !== 2;
        if (standing && run < 0) run = c;
        else if (!standing && run >= 0) {
          const x0 = num(XS[run]);
          const x1 = num(XS[c]);
          d += `M${x0} ${y0}H${x1}V${y1}H${x0}Z`;
          run = -1;
        }
      }
    }
    // path('') is not valid CSS, and the browser would keep the last clip: when nothing stands, clip to a point
    target.style.clipPath = d ? `path('${d}')` : 'polygon(0 0, 0 0, 0 0)';
  };

  let cleared = 0;
  let pin = 0; // the CSS `top` the target is pinned at

  /*
    The scroll position is a whole number of CSS pixels, which at 125% or 150% scaling is not a
    whole number of screen pixels (3987 x 1.5 = 5980.5). The browser then paints the pinned target
    a fraction of a screen pixel off its layout position and resamples it, so every pixel edge turns
    into a soft 1px line. Measured: it shows at every odd scroll position at 150%, at 3 of 4 scroll
    positions at 125%, and never at 100% and 200%. That fraction is the rounding error of the scroll
    position, and a translateY of minus that fraction puts the target back on whole screen pixels
    (tested at 125% and 150%). It is set while the target breaks up and follows every scroll step,
    inside the scroll event, which runs before the frame is painted.
  */
  const paintShift = () => {
    const d = window.scrollY * DPR;
    return d - Math.round(d);
  };
  const compensate = () => {
    // (a target that scrolls with the page has no pin to correct, o.scrolls)
    const e = !o.scrolls && p > 0 && p < 1 ? paintShift() : 0;
    const v = Math.abs(e) > 1e-6 ? `translateY(${-e / DPR}px)` : '';
    if (target.style.transform !== v) target.style.transform = v;
  };

  /** the edge of every column and row, on whole screen pixels, and the canvas that lies on the rows */
  const grid = () => {
    const snapX = (v: number) => Math.round(v * DPR) / DPR;
    const snapY = (v: number) => Math.round((pin + v) * DPR) / DPR - pin;
    XS = Array.from({ length: COLS + 1 }, (_, c) => (c === COLS ? W : snapX(c * TS)));
    YS = Array.from({ length: ROWS + 1 }, (_, r) => (r === ROWS ? H : snapY(topY + r * TS)));
    // the canvas lies on the bottom screen: its top edge is the first row edge, its bottom edge the bottom of the target
    const dpr = Math.min(3, DPR);
    const h = H - YS[0];
    beat.style.width = `${W}px`;
    beat.style.height = `${h}px`;
    beat.width = Math.round(W * dpr);
    beat.height = Math.round(h * dpr);
  };

  const apply = (force: boolean) => {
    let clipDirty = force;
    let beatDirty = force;
    cleared = 0;
    for (let i = 0; i < S.length; i++) {
      const t = TH[i];
      const st = p >= t ? 2 : p >= t - BEAT ? 1 : 0;
      if (st === 2) cleared++;
      if (st !== S[i]) {
        if (st === 2 || S[i] === 2) clipDirty = true;
        beatDirty = true;
        S[i] = st;
      }
    }
    if (clipDirty) setClip(cleared);
    if (beatDirty) drawBeat();
    compensate();
  };

  window.addEventListener('scroll', compensate, { passive: true });
  // dev only: the grid as it is laid now, for a test page
  if (import.meta.env?.DEV) {
    ((window as unknown as { __bk?: unknown[] }).__bk ??= []).push({ get: () => ({ XS, YS, pin, DPR, target }) });
  }

  return {
    build() {
      W = target.offsetWidth;
      H = target.offsetHeight;
      const vh = screenHeight();
      TS = W / COLS;
      ROWS = Math.ceil((o.scrolls ? H : vh) / TS);
      topY = H - ROWS * TS;
      DPR = window.devicePixelRatio || 1;
      // The target is pinned while it breaks up, at a CSS `top` that is a whole number of CSS pixels
      // but not of screen pixels (at 150% display scaling an odd top sits on half a screen pixel).
      const cs = getComputedStyle(target);
      pin = cs.position === 'sticky' ? parseFloat(cs.top) || 0 : 0;
      if (o.scrolls) {
        // it moves with the page, so its place on the screen is its place in the page minus a whole
        // scroll: the fraction of its place in the page is the one thing that stays the same
        const y = target.getBoundingClientRect().top + window.scrollY;
        pin = y - Math.floor(y);
      }
      TH = thresholds(ROWS);
      S = new Uint8Array(COLS * ROWS);
      grid();
      o.onBuild?.({ W, H });
      apply(true);
    },
    set(next) {
      p = Math.min(1, Math.max(0, next));
      apply(false);
    },
  };
}
