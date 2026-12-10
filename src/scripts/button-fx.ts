/*
  Button hover: the pixel fill. Spec: reference/buttons/buttons-hover-spec.md. Reference (the source
  of truth for every number): reference/buttons/reference/buttons-hover.js. This is a port of it,
  with the sizes, colours and positions read from the real button instead of written in.

    The button is cut into 4 rows of square pixels (pixel = height / 4). Each pixel has a fixed
    threshold (soft clusters, leaning left to right) and shows, solid, when the progress p is past
    it. p runs 0 to 1 in IN ms on hover and 1 to 0 in OUT ms on leave, at a constant rate; a leave
    in the middle turns around from where it is. The 2 x 2 dots of the icon slide into the
    5 x 5 pixel arrow (p 0 to .55) and 5 more dots fill it in (p .45 on).

  A button is switched on with data-btn="primary" or data-btn="secondary". Inside it:
    [data-btn-label]  the label (a direct child of the button), kept as real text the whole time
    [data-btn-icon]   the icon: an SVG with the four dots as <rect> children
  The colours are CSS (global.css): --btn-fill is the colour of the pixels, --btn-on the colour a
  label and an icon take where a pixel covers them. Secondary is ink fill (S1); S2, kraft fill, is
  switched on with data-btn-fill="kraft" on <html> or on one button.

  How the label changes colour: the label stays real text. A copy of it (aria-hidden, in the colour
  --btn-on) lies over the button and is clipped to the covered pixels with clip-path, so the label
  changes colour pixel by pixel as the fill passes. No text is drawn on the canvas, so the label
  keeps its real font, size, position and rendering at every screen size and it never jumps when
  the hover starts. The canvas draws only the pixels, the icon dots and the arrow (and the 1px
  outline of the secondary, which stays on top). Nothing runs while p is not changing.

  data-btn="toggle" (the pills of the contact form, 2026-12-09) is a label that holds a checkbox and a
  [data-btn-label]. It plays the same sweep when the box is switched on (and backwards when it is
  switched off) instead of on hover, and rests filled while it is on. It has no icon, and its outline
  is drawn in the fill colour.

  A phone or a tablet has no hover, so the same fill plays on a press (user, 2026-12-10; press.ts): it
  fills under the finger, rests HOLD ms once the finger is gone, and empties. A swipe that begins on a
  button calls it off. Keyboard focus (:focus-visible) plays the hover in and blur plays it out. With
  prefers-reduced-motion the end state shows at once on hover or press, with no pixels and no arrow
  motion.
*/
import { isFinger, onPress } from './press';

/** hover in and hover out, in milliseconds (the spec's open item: durations) */
const IN = 420;
const OUT = 320;
/** after a tap the button stays full this long before it empties again */
const HOLD = 200;
/** a toggle (data-btn="toggle") takes this share of those times: 40% shorter */
const TOGGLE_SPEED = 0.6;

const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const eio = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

// the same hash and value noise as the reference, so a button breaks up the same way on every hover
function hash(i: number, j: number, s: number) {
  let n = i * 374761393 + j * 668265263 + s * 1442695041;
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}
function vnoise(x: number, y: number, s: number) {
  const i = Math.floor(x);
  const j = Math.floor(y);
  const fx = x - i;
  const fy = y - j;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  return lerp(lerp(hash(i, j, s), hash(i + 1, j, s), sx), lerp(hash(i, j + 1, s), hash(i + 1, j + 1, s), sx), sy);
}

const ROWS = 4;
const thresholdCache = new Map<number, number[]>();
/** one threshold (0 to 1) per pixel, row by row: column bias, big blobs, mid detail and grain, spread to .03 to .97 */
function thresholds(cols: number) {
  const cached = thresholdCache.get(cols);
  if (cached) return cached;
  let th: number[] = [];
  for (let j = 0; j < ROWS; j++) {
    for (let i = 0; i < cols; i++) {
      th.push(0.25 * (i / cols) + 0.35 * vnoise(i / 4.5, j / 1.5, 1) + 0.22 * vnoise(i / 1.5, j / 0.75, 2) + 0.18 * hash(i, j, 3));
    }
  }
  const lo = Math.min(...th);
  const hi = Math.max(...th);
  th = th.map((v) => 0.03 + (0.94 * (v - lo)) / (hi - lo));
  thresholdCache.set(cols, th);
  return th;
}

/** the arrow on a 5 x 5 grid: the first 4 cells are where the four icon dots go (left, top, bottom, right) */
const ARROW = [[0, 2], [2, 0], [2, 4], [4, 2], [1, 2], [2, 2], [3, 2], [3, 1], [3, 3]];

interface Geo {
  w: number;
  h: number;
  dpr: number;
  px: number;
  cols: number;
  th: number[];
  fill: string;
  on: string;
  /** the 1px outline (secondary): width and colour, or 0 */
  bw: number;
  stroke: string;
  /** the four icon dots, top left of each, in the order top-left, top-right, bottom-left, bottom-right */
  dots: [number, number][];
  /** icon dot size = arrow pixel size */
  s: number;
  /** top left of the icon box and its size */
  ix: number;
  iy: number;
  span: number;
  iconIdle: string;
}

function measure(el: HTMLElement, icon: HTMLElement | null): Geo {
  const r = el.getBoundingClientRect();
  const cs = getComputedStyle(el);
  // up to 3: a phone plays the fill on a press, and a canvas coarser than the screen would blur the squares
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  const w = r.width;
  const h = r.height;
  const px = h / ROWS;
  const cols = Math.ceil(w / px);
  const g: Geo = {
    w,
    h,
    dpr,
    px,
    cols,
    th: thresholds(cols),
    fill: cs.getPropertyValue('--btn-fill').trim(),
    on: cs.getPropertyValue('--btn-on').trim(),
    bw: parseFloat(cs.borderTopWidth) || 0,
    // a toggle's outline is drawn in the colour of its fill: a pill that is on has no other border
    stroke: el.dataset.btn === 'toggle' ? cs.getPropertyValue('--btn-fill').trim() : cs.borderTopColor,
    dots: [],
    s: 0,
    ix: 0,
    iy: 0,
    span: 0,
    iconIdle: '',
  };
  if (icon && icon.children.length >= 4) {
    const ir = icon.getBoundingClientRect();
    g.ix = ir.left - r.left;
    g.iy = ir.top - r.top;
    g.span = ir.width;
    const kids = [...icon.children].slice(0, 4) as HTMLElement[];
    const rects = kids.map((k) => k.getBoundingClientRect());
    const midX = ir.left + ir.width / 2;
    const midY = ir.top + ir.height / 2;
    const slot: [number, number][] = [[0, 0], [0, 0], [0, 0], [0, 0]];
    rects.forEach((q) => {
      // the order of the four dots in the markup does not matter: file them by where they are
      const k = (q.top + q.height / 2 > midY ? 2 : 0) + (q.left + q.width / 2 > midX ? 1 : 0);
      slot[k] = [q.left - r.left, q.top - r.top];
    });
    g.dots = slot;
    // whole screen pixels, so the four squares and the nine of the arrow all come out the same
    g.s = Math.round(rects[0].width * dpr) / dpr;
    g.iconIdle = getComputedStyle(kids[0]).fill;
  }
  return g;
}

interface Btn {
  el: HTMLElement;
  cv: HTMLCanvasElement;
  buf: HTMLCanvasElement;
  ov: HTMLElement;
  icon: HTMLElement | null;
  geo: Geo | null;
  dirty: boolean;
  p: number;
  to: number;
  last: number;
  raf: number;
}

/** draw the icon dots and the arrow at p, in the colour `idle`; returns nothing, g's fillStyle is changed */
function drawIcon(g: CanvasRenderingContext2D, G: Geo, p: number) {
  const S = G.s;
  const snap = (v: number) => Math.round(v * G.dpr) / G.dpr;
  const ox = snap(G.ix + G.span / 2 - 2.5 * S + S * 0.3);
  const oy = snap(G.iy + G.span / 2 - 2.5 * S);
  const m = eio(clamp(p / 0.55));
  ARROW.forEach(([i, j], k) => {
    const tx = ox + i * S;
    const ty = oy + j * S;
    if (k < 4) {
      g.fillRect(snap(lerp(G.dots[k][0], tx, m)), snap(lerp(G.dots[k][1], ty, m)), S, S);
    } else {
      const a = clamp((p - 0.45 - (k - 4) * 0.07) / 0.12);
      if (a > 0) {
        g.globalAlpha = a;
        g.fillRect(tx, ty, S, S);
        g.globalAlpha = 1;
      }
    }
  });
}

function render(b: Btn) {
  const { el, cv, ov } = b;
  const p = b.p;
  el.classList.toggle('is-fx', p > 0);
  if (p <= 0) {
    // idle: the real button shows, the canvas is empty and the copy of the label is off
    cv.width = 0;
    cv.height = 0;
    ov.style.visibility = 'hidden';
    return;
  }
  if (b.dirty || !b.geo) {
    b.geo = measure(el, b.icon);
    b.dirty = false;
  }
  const G = b.geo;
  const { w, h, dpr } = G;

  // the canvas covers the whole border box, so the pixels also cover the outline of the secondary
  const bw = G.bw;
  cv.style.left = `${-bw}px`;
  cv.style.top = `${-bw}px`;
  // rounded up, so the canvas never ends a part of a pixel short of the button's edge
  const bw2 = Math.ceil(w * dpr - 0.05);
  const bh2 = Math.ceil(h * dpr - 0.05);
  // one canvas pixel on one screen pixel: stretched even by a fraction, the squares soften and differ
  cv.style.width = `${bw2 / dpr}px`;
  cv.style.height = `${bh2 / dpr}px`;
  if (cv.width !== bw2 || cv.height !== bh2) {
    cv.width = bw2;
    cv.height = bh2;
    b.buf.width = bw2;
    b.buf.height = bh2;
  }
  const g = cv.getContext('2d')!;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, w, h);

  // which pixels show: solid, no fade and no scale; floor position, size ceil + 1 so no seam opens
  const cs = Math.ceil(G.px) + 1;
  const on: [number, number, number, number][] = [];
  for (let j = 0; j < ROWS; j++) {
    for (let i = 0; i < G.cols; i++) {
      if (p > G.th[j * G.cols + i]) {
        const x = Math.floor(i * G.px);
        const y = Math.floor(j * G.px);
        on.push([x, y, Math.min(cs, w - x), Math.min(cs, h - y)]);
      }
    }
  }
  g.fillStyle = G.fill;
  on.forEach(([x, y, cw, ch]) => g.fillRect(x, y, cw, ch));

  // icon in its idle colour, then in the "on" colour where the fill covers it
  if (G.dots.length) {
    const bg = b.buf.getContext('2d')!;
    bg.setTransform(dpr, 0, 0, dpr, 0, 0);
    bg.globalCompositeOperation = 'source-over';
    bg.clearRect(0, 0, w, h);
    bg.fillStyle = G.iconIdle;
    drawIcon(bg, G, p);
    if (G.on !== G.iconIdle) {
      bg.globalCompositeOperation = 'source-atop';
      bg.fillStyle = G.on;
      on.forEach(([x, y, cw, ch]) => bg.fillRect(x, y, cw, ch));
    }
    g.drawImage(b.buf, 0, 0, bw2 / dpr, bh2 / dpr);
  }

  // the outline stays on top the whole time
  if (bw > 0) {
    g.strokeStyle = G.stroke;
    g.lineWidth = bw;
    g.strokeRect(bw / 2, bw / 2, w - bw, h - bw);
  }

  // the copy of the label shows only through the covered pixels (the copy starts at the inner edge of the outline)
  let d = '';
  for (const [x, y, cw, ch] of on) d += `M${x - bw} ${y - bw}h${cw}v${ch}h${-cw}z`;
  ov.style.clipPath = on.length ? `path('${d}')` : 'inset(100%)';
  ov.style.visibility = 'visible';
}

function initButton(el: HTMLElement) {
  const label = el.querySelector<HTMLElement>(':scope > [data-btn-label]');
  const icon = el.querySelector<HTMLElement>(':scope > [data-btn-icon]');
  if (!label) return;

  const cv = document.createElement('canvas');
  cv.className = 'fx-btn';
  cv.setAttribute('aria-hidden', 'true');
  // 0 x 0 until the first hover sizes it: a canvas with no size is 300 x 150 and would stick out of the button
  cv.width = 0;
  cv.height = 0;
  const ov = document.createElement('span');
  ov.className = 'fx-btn__on';
  ov.setAttribute('aria-hidden', 'true');
  ov.append(label.cloneNode(true));
  el.append(cv, ov);

  const b: Btn = { el, cv, buf: document.createElement('canvas'), ov, icon, geo: null, dirty: true, p: 0, to: 0, last: 0, raf: 0 };

  // Same loop as the reference: p moves at a constant rate toward `to`, and a change of mind turns around from where p is.
  const tick = (now: number) => {
    const dt = now - (b.last || now);
    b.last = now;
    b.p = b.to > b.p ? Math.min(1, b.p + dt / inMs) : Math.max(0, b.p - dt / outMs);
    render(b);
    if (b.p !== b.to) b.raf = requestAnimationFrame(tick);
    else b.last = 0;
  };
  const go = (to: number) => {
    b.to = to;
    cancelAnimationFrame(b.raf);
    b.last = 0;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      // no pixels and no arrow motion: the end state at once
      b.p = to;
      b.dirty = true;
      render(b);
      return;
    }
    if (b.p === 0) b.dirty = true; // measure again at the start of every hover: the page scale may have changed
    b.raf = requestAnimationFrame(tick);
  };

  const toggle = el.dataset.btn === 'toggle' ? el.querySelector<HTMLInputElement>('input[type="checkbox"]') : null;
  // a toggle runs 40% faster than a hover (user, 2026-12-09)
  const inMs = toggle ? IN * TOGGLE_SPEED : IN;
  const outMs = toggle ? OUT * TOGGLE_SPEED : OUT;
  if (toggle) {
    // A toggle (the pills of the contact form, user 2026-12-09) plays on a click, not on hover: the pixels fill it
    // when the box is switched on and leave when it is switched off, and it rests filled while it is on.
    // data-fx-ready tells the CSS that this script paints the on state (the plain CSS fill is for when it does not run).
    el.setAttribute('data-fx-ready', '');
    toggle.addEventListener('change', () => go(toggle.checked ? 1 : 0));
    if (toggle.checked) {
      b.p = b.to = 1;
      render(b);
    }
  } else {
    el.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'mouse' || e.pointerType === 'pen') go(1);
    });
    // a finger "leaves" as soon as it lifts: its fill is ended by the press below
    el.addEventListener('pointerleave', (e) => {
      if (!isFinger(e)) go(0);
    });
    el.addEventListener('focus', () => {
      if (el.matches(':focus-visible')) go(1);
    });
    // the press holds the fill, also when the tap moves the focus on (the form's submit button)
    let tapped = false;
    let release = 0;
    el.addEventListener('blur', () => {
      if (!tapped) go(0);
    });
    const empty = () => {
      tapped = false;
      go(0);
    };
    onPress(el, {
      ms: IN,
      start: () => {
        window.clearTimeout(release);
        tapped = true;
        go(1);
      },
      end: (left) => {
        window.clearTimeout(release);
        if (left === null) empty();
        else release = window.setTimeout(empty, left + HOLD);
      },
    });
  }

  // a resize while the button is lit: measure again and draw the same p
  new ResizeObserver(() => {
    b.dirty = true;
    if (b.p > 0 && b.p === b.to) render(b);
  }).observe(el);

  // dev only: __at(p) draws the button at progress p (0 to 1), as the reference's canvas.__at(p); __state() reads p and where it is heading
  if (import.meta.env.DEV) {
    const dev = el as unknown as { __at: (p: number) => void; __state: () => { p: number; to: number } };
    dev.__at = (p: number) => {
      cancelAnimationFrame(b.raf);
      b.p = b.to = p;
      b.dirty = true;
      render(b);
    };
    dev.__state = () => ({ p: b.p, to: b.to });
  }
}

document.querySelectorAll<HTMLElement>('[data-btn]').forEach(initButton);
