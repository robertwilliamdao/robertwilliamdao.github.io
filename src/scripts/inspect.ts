// The inspection image block: the photo, a cream inspection frame, a dimmed outside, an orange tag and
// halftone dots that resolve in clusters. One component for the airport section and the four industry
// cards. Ported from reference/inspect/reference/inspect-motion.js (spec: reference/inspect/inspect-motion-spec.md,
// which says "port it, do not re-derive it"): every time, easing and noise number below is the reference's.
//
// What the page holds (Airport.astro, Industries.astro), inside the host element:
//   the photo             an <img> that this file does not touch. It is on show from the first moment: the
//                         reference fades it up from ink and settles it from scale 1.06, and the user asked for
//                         neither (2026-12-09: "the photo is always there, not black first"). Only what is
//                         drawn on it comes in.
//   [data-inspect-canvas]  one canvas over the photo: the dimmed outside, the frame, the tag block, the dots.
//   [data-inspect-screen]  only where cfg.screen is set: a second canvas over the first, blended with Screen in CSS,
//                          holding a copy of the dots (a canvas cannot blend with the <img> under it by itself)
//   [data-inspect-tag]     the tag text as real text: [data-label] on the left, [data-code] on the right.
//                          The canvas draws the orange block under it. The text types on, so it is read from
//                          the markup (the full words) and written back one letter at a time.
// It plays ONCE, when the block is 55% in view (cfg.trigger replaces that for the airport, which waits under
// the hero), and never again.
//
// Layout. The picture has a design size (cfg.w x cfg.h, in Figma px). The photo fills the host like
// object-fit: cover, centred, and the canvas uses the same mapping, so the frame and the dots stay on the
// same spot of the photo at every window size (a card is 10% shorter than Figma, and a wide short window
// makes the airport wider than 1512 design px, so the photo is cropped). The canvas is sized in device
// pixels, so the dots stay sharp; the frame is one device-pixel-aligned CSS pixel line, as every line on
// the site. The tag block is the design size scaled with the photo; the tag text keeps the page's text
// scale (it is a text style class in the markup), so its size is the same as every other mono text.
// The tag block is the exception to "everything scales with the photo": it is as big as the page's text scale
// (rem), so it keeps the proportions of its text as in Figma (a 234 x 26 block around 12px text) when a wide, short
// window zooms the photo past the page scale. It stays anchored on the frame's top-left corner, which does scale
// with the photo. A CSS min-width / min-height on the tag keeps it readable where the photo is small (the phone).
// The mapping is published on the host as three custom properties, so the CSS can put something on the photo
// the way Figma does (the airport's spec table, Airport.astro): --inspect-s (css px per design px, a length),
// --inspect-x and --inspect-y (where the design's top-left corner is, in px, negative when the photo is cropped).
//
// rowsMotion is the small motion on a table that is already in the page (the airport's spec table): it runs on
// the same clock (cfg.onDraw), so it starts with its block. The industry cards' access table has no motion.
//
// Reduced motion: the end state at once, with no motion. In `astro dev`, window.__SLOW = 4 slows every
// block down and window.__inspect lists the mounted blocks ({ host, draw(t), play() }).

import { pageUnit } from './viewport';
import type { InspectData } from '../data/inspect';

const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const eo = (t: number) => 1 - Math.pow(1 - t, 3); // power3.out
const eio = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2); // power3.inOut

type Span = [number, number];
export interface Timeline {
  frame: Span;
  dim: Span;
  tagWipe: Span;
  label: Span;
  code: Span;
  dots: Span;
  end: number;
}

/* Timelines, in ms after the block comes into view. The airport was signed off with its own, slower one.
   The reference's `photo` entries (fade up from ink, settle from 106%) are not used: the photo is always on show. */
export const T_AIRPORT: Timeline = { frame: [500, 1150], dim: [900, 1400], tagWipe: [950, 1250], label: [1150, 1410], code: [1350, 1470], dots: [1200, 2300], end: 2800 };
export const T_CARD: Timeline = { frame: [300, 950], dim: [700, 1200], tagWipe: [750, 1050], label: [950, 1210], code: [1150, 1310], dots: [1000, 2000], end: 2200 };

export interface InspectConfig extends InspectData {
  /** called with the time (ms) after every draw: the rows and corners of the same block */
  onDraw?: (t: number) => void;
  /** replaces "55% of the block is in view": call play() when the block is really on show */
  trigger?: (play: () => void) => void;
  /** the photo: its object-position says which part of it is cropped (default: the centre) */
  image?: HTMLElement;
}

export interface Inspect {
  play(): void;
  draw(t: number): void;
  /** stops the clock and shows the block at time t (ms): for tests and screenshots */
  seek(t: number): void;
}

const reduce = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const slow = () => (import.meta.env.DEV && (window as unknown as { __SLOW?: number }).__SLOW) || 1;

/** a canvas this big (device pixels) costs too much memory: the pixel ratio drops until it fits */
const MAX_PIXELS = 12e6;

/** a cheap hash and a value noise, for the cluster thresholds of the dots */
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

interface Dot {
  x: number;
  y: number;
  col: string;
  th: number;
}

export function mountInspect(host: HTMLElement, cfg: InspectConfig): Inspect | null {
  const cv = host.querySelector<HTMLCanvasElement>('[data-inspect-canvas]');
  const tag = host.querySelector<HTMLElement>('[data-inspect-tag]');
  const tl = tag?.querySelector<HTMLElement>('[data-label]');
  const tr = tag?.querySelector<HTMLElement>('[data-code]');
  const g = cv?.getContext('2d');
  if (!cv || !tag || !tl || !tr || !g) return null;
  const lit = cfg.screen ? host.querySelector<HTMLCanvasElement>('[data-inspect-screen]') : null;
  const gl = lit?.getContext('2d') ?? null;

  const T = cfg.timeline === 'airport' ? T_AIRPORT : T_CARD;
  const W = cfg.w;
  const H = cfg.h;
  const F = cfg.frame;
  const OL = cfg.outline ?? cfg.frame;
  const G = cfg.grid;
  const TG = cfg.tag;
  const lift = cfg.lift ?? 0;
  const label = tl.textContent ?? '';
  const code = tr.textContent ?? '';

  // colours come from the tokens; the dots keep the colours of their map
  const css = getComputedStyle(document.documentElement);
  const token = (name: string, fallback: string) => css.getPropertyValue(name).trim() || fallback;
  const ORANGE = token('--orange', '#E2572B');
  const CREAM = token('--cream', '#E8E6E0');

  /* ---------- layout: the photo covers the host, the canvas follows it ---------- */
  let S = 1; // css px per design px
  let ox = 0;
  let oy = 0;
  let dpr = 1;
  let bw = 0;
  let bh = 0;
  let fr = { x1: 0, y1: 0, x2: 0, y2: 0 }; // the cut-out of the dimmed outside, in device pixels
  let ol = { x1: 0, y1: 0, x2: 0, y2: 0 }; // the 1px outline, in device pixels
  let tg = { x: 0, y: 0, w: 0, h: 0 }; // the tag block, in device pixels

  const box = host;
  const img = cfg.image ?? host.querySelector<HTMLElement>('img');
  /** where the photo sits in its box, from its object-position (0 to 1; 0.5 = centred) */
  const focus = () => {
    if (img) img.style.objectPosition = ''; // the CSS value, without the nudge below
    const [fx, fy] = (img ? getComputedStyle(img).objectPosition : '50% 50%').split(' ');
    const f = (v: string | undefined) => (v && v.endsWith('%') ? clamp(parseFloat(v) / 100) : 0.5);
    return [f(fx), f(fy)];
  };

  /** the width the tag's full text needs with its padding (the live text is typed on, so it is measured on a copy) */
  const textWidth = () => {
    const c = tag!.cloneNode(true) as HTMLElement;
    c.querySelector('[data-label]')!.textContent = label;
    c.querySelector('[data-code]')!.textContent = code;
    Object.assign(c.style, { position: 'absolute', left: '0', top: '0', width: 'max-content', height: 'auto', visibility: 'hidden' });
    c.removeAttribute('data-inspect-tag');
    tag!.parentElement!.appendChild(c);
    const w = c.offsetWidth;
    c.remove();
    return w;
  };

  function layout() {
    bw = box.clientWidth;
    bh = box.clientHeight;
    if (!bw || !bh) return false;
    S = Math.max(bw / W, bh / H);
    // the tag: as big as the page's text scale (or the photo's, when that is smaller), never under the tag's CSS minimum;
    // its bottom-left corner stays where Figma puts it on the photo (on the frame's top-left corner)
    const P = (parseFloat(getComputedStyle(document.documentElement).fontSize) || 10) / 10;
    const k = Math.min(S, P);
    const cs = getComputedStyle(tag!);
    // --tag-wide (CSS, on the tag): how much longer than that the block is drawn (tablet and phone: 1.2, user 2026-12-09)
    const wide = parseFloat(cs.getPropertyValue('--tag-wide')) || 1;
    const tw = Math.max(TG.w * k, parseFloat(cs.minWidth) || 0, textWidth() + 12 * P) * wide;
    const th = Math.max(TG.h * k, parseFloat(cs.minHeight) || 0);
    let [fx, fy] = focus();
    ox = (bw - W * S) * fx;
    oy = (bh - H * S) * fy;
    // a wide, short window zooms the photo until the crop can take the tag off the top of its box: show the photo
    // from higher up instead (the photo's object-position is set to match), as far as the photo reaches
    const slack = bh - H * S;
    const need = 2 + th - (TG.y + TG.h) * S; // the oy that leaves 2px above the tag
    if (img && slack < 0 && oy < need) {
      oy = Math.min(0, Math.max(slack, need));
      fy = oy / slack;
      img.style.objectPosition = `${fx * 100}% ${fy * 100}%`;
    }
    dpr = Math.min(2, window.devicePixelRatio || 1);
    while (bw * bh * dpr * dpr > MAX_PIXELS && dpr > 1) dpr = Math.max(1, dpr - 0.25);
    cv!.width = Math.round(bw * dpr);
    cv!.height = Math.round(bh * dpr);
    if (lit) {
      lit.width = cv!.width;
      lit.height = cv!.height;
    }
    host.style.setProperty('--inspect-s', `${S}px`);
    host.style.setProperty('--inspect-x', `${ox}px`);
    host.style.setProperty('--inspect-y', `${oy}px`);
    const snap = (v: number) => Math.round(v * dpr);
    fr = { x1: snap(ox + F.x * S), y1: snap(oy + F.y * S), x2: snap(ox + (F.x + F.w) * S), y2: snap(oy + (F.y + F.h) * S) };
    ol = { x1: snap(ox + OL.x * S), y1: snap(oy + OL.y * S), x2: snap(ox + (OL.x + OL.w) * S), y2: snap(oy + (OL.y + OL.h) * S) };
    tg = { x: snap(ox + TG.x * S), y: snap(oy + (TG.y + TG.h) * S - th), w: snap(tw), h: snap(th) };
    Object.assign(tag!.style, {
      left: `${tg.x / dpr}px`,
      top: `${tg.y / dpr}px`,
      width: `${tg.w / dpr}px`,
      height: `${tg.h / dpr}px`,
      visibility: 'visible',
    });
    return true;
  }

  /* ---------- dots: one pixel of the PNG per dot (RGB colour, A opacity), each with a cluster threshold ---------- */
  const dots: Dot[] = [];
  let ready = false;
  let last = 0;
  const map = new Image();
  map.onload = () => {
    const c = document.createElement('canvas');
    c.width = G.cols;
    c.height = G.rows;
    const x = c.getContext('2d', { willReadFrequently: true })!;
    x.drawImage(map, 0, 0);
    const d = x.getImageData(0, 0, G.cols, G.rows).data;
    const s = cfg.seed || 1;
    for (let j = 0; j < G.rows; j++) {
      for (let i = 0; i < G.cols; i++) {
        const k = (j * G.cols + i) * 4;
        if (!d[k + 3]) continue;
        dots.push({
          x: G.x + i * G.p,
          y: G.y + j * G.p,
          col: `rgba(${Math.min(255, d[k] + lift)},${Math.min(255, d[k + 1] + lift)},${Math.min(255, d[k + 2] + lift)},${(d[k + 3] / 255).toFixed(3)})`,
          // big blobs, detail and grain
          th: 0.55 * vnoise(i / 6, j / 6, s) + 0.25 * vnoise(i / 2.5, j / 2.5, s + 10) + 0.2 * hash(i, j, s + 20),
        });
      }
    }
    if (dots.length) {
      let lo = Infinity;
      let hi = -Infinity;
      for (const q of dots) {
        lo = Math.min(lo, q.th);
        hi = Math.max(hi, q.th);
      }
      for (const q of dots) q.th = 0.03 + (0.94 * (q.th - lo)) / (hi - lo || 1);
    }
    ready = true;
    draw(last);
  };
  map.src = cfg.dots;

  const seg = ([a, b]: Span, t: number) => clamp((t - a) / (b - a));

  function draw(t: number) {
    last = t;

    if (bw) {
      const cw = cv!.width;
      const ch = cv!.height;
      g!.setTransform(1, 0, 0, 1, 0, 0);
      g!.clearRect(0, 0, cw, ch);

      // 1. the outside of the frame dims (Figma "Subtract"), cut out along the frame's outer edge
      const dm = eo(seg(T.dim, t));
      if (dm > 0) {
        g!.fillStyle = `rgba(0,0,0,${(cfg.dim * dm).toFixed(3)})`;
        g!.beginPath();
        g!.rect(0, 0, cw, ch);
        g!.rect(fr.x1, fr.y2, fr.x2 - fr.x1, -(fr.y2 - fr.y1));
        g!.fill('evenodd');
      }

      // 2. the frame, one css pixel (more on a screen larger than the design): out of the top-left and the bottom-right corner to the other two,
      //    in one move, power3.out, with no pause at the start
      const k = eo(seg(T.frame, t));
      if (k > 0) {
        const lw = Math.max(1, Math.round(dpr * pageUnit()));
        const x1 = ol.x1 + lw / 2;
        const y1 = ol.y1 + lw / 2;
        const x2 = ol.x2 - lw / 2;
        const y2 = ol.y2 - lw / 2;
        g!.strokeStyle = CREAM;
        g!.lineWidth = lw;
        g!.beginPath();
        g!.moveTo(x1, y1);
        g!.lineTo(lerp(x1, x2, k), y1);
        g!.moveTo(x1, y1);
        g!.lineTo(x1, lerp(y1, y2, k));
        g!.moveTo(x2, y2);
        g!.lineTo(lerp(x2, x1, k), y2);
        g!.moveTo(x2, y2);
        g!.lineTo(x2, lerp(y2, y1, k));
        g!.stroke();
      }

      // 3. the tag: the orange block wipes in from the left (power3.inOut), then the label and the code type on
      const tw = tg.w * eio(seg(T.tagWipe, t));
      if (tw > 0) {
        g!.fillStyle = ORANGE;
        g!.fillRect(tg.x, tg.y, tw, tg.h);
      }

      // 4. the dots, in soft clusters: a dot shows as a 2px cream point (50%) while p is within .06 past its
      //    threshold, then fades into its square and colour
      if (ready) {
        g!.setTransform(dpr * S, 0, 0, dpr * S, dpr * ox, dpr * oy);
        const p = seg(T.dots, t);
        const side = G.size;
        const half = side / 2;
        for (const q of dots) {
          const d = (p - q.th) / 0.06;
          if (d <= 0) continue;
          if (d < 1) {
            g!.globalAlpha = 0.5;
            g!.fillStyle = CREAM;
            g!.fillRect(q.x - 1, q.y - 1, 2, 2);
          } else {
            g!.globalAlpha = clamp(d - 1);
            g!.fillStyle = q.col;
            g!.fillRect(q.x - half, q.y - half, side, side);
          }
        }
        g!.globalAlpha = 1;

        // the Screen copy: the same dots, arriving with them
        if (gl) {
          gl.setTransform(1, 0, 0, 1, 0, 0);
          gl.clearRect(0, 0, cw, ch);
          gl.setTransform(dpr * S, 0, 0, dpr * S, dpr * ox, dpr * oy);
          for (const q of dots) {
            const a = clamp((p - q.th) / 0.06 - 1);
            if (a <= 0) continue;
            gl.globalAlpha = a * cfg.screen!;
            gl.fillStyle = q.col;
            gl.fillRect(q.x - half, q.y - half, side, side);
          }
          gl.globalAlpha = 1;
        }
      }
    }

    tl!.textContent = label.slice(0, Math.ceil(label.length * seg(T.label, t)));
    tr!.textContent = code.slice(0, Math.ceil(code.length * seg(T.code, t)));
    cfg.onDraw?.(t); // the rows and corners of the same block
  }

  let played = false;
  let frozen = false;
  function play() {
    if (played) return;
    played = true;
    if (reduce()) {
      draw(1e6);
      return;
    }
    const t0 = performance.now();
    const k = slow();
    const loop = (now: number) => {
      if (frozen) return;
      const t = (now - t0) / k;
      draw(t);
      if (t < T.end) requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  layout();
  draw(0);
  // the tag's text width depends on the font: measure again once it is in
  document.fonts?.ready.then(() => {
    if (layout()) draw(last);
  });
  new ResizeObserver(() => {
    if (layout()) draw(last);
  }).observe(box);

  if (reduce()) {
    // no motion to wait for: show the end state now, so nobody sees an empty block
    play();
  } else if (cfg.trigger) {
    cfg.trigger(play);
  } else {
    // 55% of the block in view. A block taller than the screen can never show 55% (a phone held sideways: the page
    // scales with the width, so the photo is taller than the window), so it plays at 90% of what the screen can show.
    // The thresholds are steps of 5%, and the share asked for is rounded down to one of them.
    const io = new IntersectionObserver(
      (es) => {
        const e = es[es.length - 1];
        const need = Math.floor(Math.min(0.55, (0.9 * window.innerHeight) / Math.max(1, e.boundingClientRect.height)) * 20) / 20;
        if (e.isIntersecting && e.intersectionRatio >= need) {
          io.disconnect();
          play();
        }
      },
      { threshold: Array.from({ length: 21 }, (_, i) => i / 20) },
    );
    io.observe(host);
  }

  function seek(t: number) {
    played = true;
    frozen = true;
    draw(t);
  }

  const handle = { play, draw, seek };
  if (import.meta.env.DEV) {
    const w = window as unknown as { __inspect?: unknown[] };
    (w.__inspect ||= []).push({ host, ...handle });
  }
  return handle;
}

/** The rows of a table that is already in the page are wiped in from the left, one by one, the way the step list
    of The solution comes in (solution-entrance.ts): each row is clipped from the right and opens over `dur` ms
    (power3.out), each `step` ms after the last, so the label shows first, then the dotted leader draws across,
    then the value lands at the end. Returns a function of the block's time, for cfg.onDraw. */
export function rowsMotion(rows: HTMLElement[], start: number, step: number, dur = 350) {
  return (t: number) =>
    rows.forEach((r, i) => {
      const a = eo(clamp((t - start - step * i) / dur));
      r.style.clipPath = a >= 1 ? '' : `inset(0 ${(100 - a * 100).toFixed(2)}% 0 0)`;
    });
}

