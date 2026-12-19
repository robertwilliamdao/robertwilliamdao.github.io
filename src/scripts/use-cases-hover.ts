/*
  Use cases: the pixel fill on a card (hover, keyboard focus, touch tap).

  Spec: reference/usecases/usecases-hover-spec.md, reference: reference/usecases/usecases-hover-reference.html
  (chosen version: "C, no gap, solid", text "Follows the pixels"). It is the same pixel language as the
  What we do -> The solution break-up (pixel-breakup.ts), run from the top of one card to the bottom.

  Every card holds two real faces of the same size, stacked: the default one (dark, cream text and art)
  and the hover one (card colour, ink text and art). The hover face is cut with clip-path: path() made
  of the pixels filled so far, so the text and the art change colour exactly where a pixel has landed.
  Nothing else moves. The pixels are solid and touch: no gap, no inset, no fade.

  The grid is 15 columns across the card as in the reference, 10 on a phone (half again as big, asked
  for the phone on 2026-12-08), square pixels, as many rows as the card height needs (the last
  row is cut by the card's bottom edge). Every pixel edge is moved to a whole CSS px, and two neighbours
  use the same number for the edge they share, so no seam can open. A pixel is filled while p >= its
  threshold; the thresholds are the recipe of the reference (top first, clusters, crumbly edges, a little
  random), so each card breaks up its own way. The clip path is rebuilt only when the set of filled
  pixels changes. When every pixel is in, the clip is removed: a flat card colour.

  Progress p (0 to 1) moves toward its target in a straight line: 600 ms in, 450 ms out. Leaving in the
  middle of a fill reverses from where it is, and the pixels clear in the opposite order (bottom first).

  Numbers to tune: FILL_MS, CLEAR_MS, COLS. The look of the order (how much of it is top-to-bottom and how
  much is clusters) is in thresholds().
  Phone and tablet (user, 2026-12-19): a card is dark until it is tapped, and nothing else colours it, not the card
  in view, not a scroll, not a mouse in a narrow window. A second tap, a tap on another card, or the card leaving
  the screen clears it. Keyboard focus still colours a card.
  Reduced motion: the two faces switch at once, no pixels.
  Dev only (astro dev): window.__ucFill(card, p) freezes a card at progress p, to compare a frame with the
  reference; it is not in the production build.
*/
import { gsap } from 'gsap';
import { noiseField, rng } from './solution-util';
import { isPhone, isTablet } from './viewport';

/** pixels across a card (the phone's are half again as big) */
const COLS = isPhone() ? 10 : 15;
/** ms for the colour to fill a card */
const FILL_MS = 600;
/** ms for the colour to clear again */
const CLEAR_MS = 450;
/** seeds of card i: big 31 + 7i, mid 41 + 7i, random 51 + 7i */
const SEED = 31;
const SEED_STEP = 7;

/**
  One threshold per pixel (the progress at which it fills), row by row. Same recipe and same numbers as
  the reference: the random generator draws two numbers per pixel there (one for a start level that the
  chosen version does not use, one for the crumbs), so one draw is thrown away here to keep the sequence.
*/
export function thresholds(rows: number, index: number, cols = COLS): Float64Array {
  const seed = SEED + index * SEED_STEP;
  const big = noiseField(cols, rows, 6, seed);
  const mid = noiseField(cols, rows, 2, seed + 10);
  const r = rng(seed + 20);
  const th = new Float64Array(cols * rows);
  for (let rr = 0; rr < rows; rr++) {
    for (let c = 0; c < cols; c++) {
      const bc = Math.floor(c / 3) * 3 + 1;
      const br = Math.floor(rr / 3) * 3 + 1;
      r(); // the reference's unused start level
      th[rr * cols + c] = ((rr + 0.5) / rows) * 0.4 + big(bc, br) * 0.32 + mid(c, rr) * 0.16 + r() * 0.12;
    }
  }
  let lo = Infinity;
  let hi = -Infinity;
  for (const t of th) {
    if (t < lo) lo = t;
    if (t > hi) hi = t;
  }
  for (let i = 0; i < th.length; i++) th[i] = 0.03 + ((th[i] - lo) / (hi - lo)) * 0.94; // first pixel at 3%, last at 97%
  return th;
}

interface Card {
  el: HTMLElement;
  face: HTMLElement;
  index: number;
  /** pointer is over the card / the card has keyboard focus / a tap has switched it on */
  hover: boolean;
  focus: boolean;
  tap: boolean;
  /** progress now, and where it is going (0 or 1) */
  p: number;
  target: number;
  rows: number;
  th: Float64Array;
  sorted: Float64Array;
  /** pixel edges in whole px */
  xs: number[];
  ys: number[];
  /** how many pixels are filled now (-1: unknown, rebuild) */
  k: number;
}

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

/** how many thresholds are <= p (the list is sorted) */
function countFilled(sorted: Float64Array, p: number): number {
  let lo = 0;
  let hi = sorted.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (sorted[mid] <= p) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/** clip path of the filled pixels: runs along each row, runs with the same span in the next row joined */
function clipPath(c: Card, p: number): string {
  const { th, xs, ys, rows } = c;
  let d = '';
  let open: { x0: number; x1: number; y0: number }[] = [];
  const flush = (list: typeof open, y1: number) => {
    for (const o of list) d += `M${o.x0} ${o.y0}H${o.x1}V${y1}H${o.x0}Z`;
  };
  for (let rr = 0; rr < rows; rr++) {
    const next: typeof open = [];
    let run = -1;
    for (let col = 0; col <= COLS; col++) {
      const filled = col < COLS && th[rr * COLS + col] <= p;
      if (filled && run < 0) run = col;
      else if (!filled && run >= 0) {
        const x0 = xs[run];
        const x1 = xs[col];
        const same = open.find((o) => o.x0 === x0 && o.x1 === x1);
        next.push(same ?? { x0, x1, y0: ys[rr] });
        run = -1;
      }
    }
    // rectangles that did not continue into this row end at the top of it
    flush(open.filter((o) => !next.includes(o)), ys[rr]);
    open = next;
  }
  flush(open, ys[rows]);
  return `path('${d}')`;
}

function show(c: Card) {
  const k = countFilled(c.sorted, c.p);
  if (k === c.k) return; // the set of filled pixels did not change
  c.k = k;
  // the cursor fades to ink while the colour comes in, and is cream while the card is dark (cursor-follower.ts)
  const coloured = k >= c.th.length * 0.35;
  if (coloured !== c.el.hasAttribute('data-cursor-theme')) {
    if (coloured) c.el.setAttribute('data-cursor-theme', 'color');
    else c.el.removeAttribute('data-cursor-theme');
    window.dispatchEvent(new Event('cursor-refresh'));
  }
  if (k === 0) {
    c.face.style.visibility = 'hidden';
    c.face.style.clipPath = '';
  } else {
    c.face.style.visibility = 'visible';
    c.face.style.clipPath = k >= c.th.length ? 'none' : clipPath(c, c.p);
  }
}

/** lay the pixel grid on the card; call again when the card changes size */
function layout(c: Card) {
  const r = c.el.getBoundingClientRect();
  const S = r.width / COLS;
  const rows = Math.max(1, Math.ceil(r.height / S - 0.001));
  if (rows !== c.rows) {
    c.rows = rows;
    c.th = thresholds(rows, c.index);
    c.sorted = Float64Array.from(c.th).sort();
  }
  c.xs = Array.from({ length: COLS + 1 }, (_, i) => Math.round(i * S));
  c.ys = Array.from({ length: rows + 1 }, (_, i) => Math.round(i * S));
  c.k = -1;
  show(c);
}

export function initUseCasesHover(root: HTMLElement) {
  const tapOnly = isPhone() || isTablet();
  const cards: Card[] = [...root.querySelectorAll<HTMLElement>('[data-uc-card]')].map((el, index) => ({
    el,
    face: el.querySelector<HTMLElement>('[data-uc-hover]')!,
    index,
    hover: false,
    focus: false,
    tap: false,
    p: 0,
    target: 0,
    rows: 0,
    th: new Float64Array(0),
    sorted: new Float64Array(0),
    xs: [],
    ys: [],
    k: -1,
  }));

  const moving = new Set<Card>();
  let last = 0;
  const tick = (time: number) => {
    const dt = (time - last) * 1000;
    last = time;
    for (const c of moving) {
      c.p = c.target > c.p ? Math.min(c.target, c.p + dt / FILL_MS) : Math.max(c.target, c.p - dt / CLEAR_MS);
      show(c);
      if (c.p === c.target) moving.delete(c);
    }
    if (!moving.size) gsap.ticker.remove(tick);
  };

  const update = (c: Card) => {
    c.target = c.hover || c.focus || c.tap ? 1 : 0;
    if (c.p === c.target) return;
    if (reduced.matches) {
      c.p = c.target;
      moving.delete(c);
      show(c);
      return;
    }
    // The card joins the set before the loop starts: when GSAP's frame loop is asleep (nothing else on the page
    // is moving), add() runs `tick` once at once, and a tick that finds the set empty takes itself off again.
    const idle = !moving.size;
    moving.add(c);
    if (idle) {
      last = gsap.ticker.time;
      gsap.ticker.add(tick);
    }
  };

  const ro = new ResizeObserver((entries) => {
    for (const e of entries) {
      const c = cards.find((x) => x.el === e.target);
      if (c) layout(c);
    }
  });

  /*
    While the row is dragged and settling (use-cases-carousel.ts marks the track data-busy) the cards keep
    the fill they have: the pointer passing over them does not start or clear a fill, which would cost
    frames while the row moves. When the row is at rest the track sends `uc-rest`, and each card takes
    the pointer's real place.
  */
  const track = root.querySelector<HTMLElement>('[data-track]');
  const busy = () => !!track?.hasAttribute('data-busy');
  // where the mouse is, anywhere in the window: read over the row only, a card scrolled under a resting mouse was
  // checked against an old spot and the wrong card, or none, was filled (user, 2026-12-11; the same on People)
  let px = -1;
  let py = -1;
  if (!tapOnly) window.addEventListener(
    'pointermove',
    (e) => {
      // a finger has no hover: forget the place, so a card is never lit from a touch
      px = e.pointerType === 'touch' ? -1 : e.clientX;
      py = e.clientY;
    },
    { passive: true },
  );
  // a wheel turn also says where the mouse is: a mouse left still since the page opened is only known from it
  if (!tapOnly) window.addEventListener(
    'wheel',
    (e) => {
      px = e.clientX;
      py = e.clientY;
    },
    { passive: true },
  );
  /** this section is on screen: only then is the place under the mouse looked at while the page scrolls */
  const onScreen = () => {
    const r = root.getBoundingClientRect();
    return r.bottom > 0 && r.top < window.innerHeight;
  };
  /** every card takes the mouse's real place (the card under it is lit, the others are not) */
  const sync = () => {
    const under = px < 0 ? null : document.elementFromPoint(px, py)?.closest('[data-uc-card]');
    for (const c of cards) {
      c.hover = c.el === under;
      update(c);
    }
  };
  track?.addEventListener('uc-rest', sync);
  /*
    When the page scrolls under a mouse that does not move, the browser does not always say that the mouse
    has come onto a card or left it (with smooth scrolling it may never say). So while the row is on screen, each
    scroll looks at what is under the mouse: a card that arrives under it lights up, one that leaves it goes out
    (user, 2026-12-17: a card scrolled under a still mouse stayed dark).
  */
  let queued = false;
  window.addEventListener(
    'scroll',
    () => {
      if (queued || px < 0 || (!onScreen() && !cards.some((c) => c.hover))) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        if (!busy()) sync();
      });
    },
    { passive: true },
  );

  for (const c of cards) {
    c.el.addEventListener('pointerenter', (e) => {
      if (tapOnly || e.pointerType === 'touch' || busy()) return; // a finger has no hover: a tap switches the card instead
      c.hover = true;
      update(c);
    });
    // a move over a card counts too, in case the way in was missed
    c.el.addEventListener(
      'pointermove',
      (e) => {
        if (tapOnly || e.pointerType === 'touch' || busy() || c.hover) return;
        c.hover = true;
        update(c);
      },
      { passive: true },
    );
    c.el.addEventListener('pointerleave', () => {
      if (busy()) return;
      c.hover = false;
      update(c);
    });
    // a tap toggles the fill (a swipe on the carousel is not a click)
    c.el.addEventListener('click', (e) => {
      if (!tapOnly && (e as PointerEvent).pointerType !== 'touch') return;
      const on = !c.tap;
      for (const o of cards) {
        o.tap = on && o === c;
        update(o);
      }
    });
    // keyboard focus acts as hover; a mouse click that focuses the card does not
    c.el.addEventListener('focus', () => {
      c.focus = c.el.matches(':focus-visible');
      update(c);
    });
    c.el.addEventListener('blur', () => {
      c.focus = false;
      update(c);
    });
    layout(c);
    ro.observe(c.el);
  }

  // a tapped card goes dark once it is off the screen, so no card is found coloured on the way back
  if (tapOnly) {
    const away = new IntersectionObserver((entries) => {
      for (const e of entries) {
        const c = cards.find((x) => x.el === e.target);
        if (e.isIntersecting || !c?.tap) continue;
        c.tap = false;
        update(c);
      }
    });
    cards.forEach((c) => away.observe(c.el));
  }

  // dev only: freeze a card at a progress, to compare a frame with the reference (window.__ucFill(card, p))
  if (import.meta.env.DEV) {
    (window as unknown as { __ucFill: (i: number, p: number) => void }).__ucFill = (i, p) => {
      const c = cards[i];
      c.p = c.target = p;
      moving.delete(c);
      show(c);
    };
  }

  // the first layout runs before the page has settled; lay the pixels out again once the fonts are in
  (document.fonts?.ready ?? Promise.resolve()).then(() => cards.forEach(layout));
  reduced.addEventListener('change', () => cards.forEach(update));
}
