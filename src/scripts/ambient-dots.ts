/*
  Ambient data dots for the hero graphic.

  Small squares drift along the isometric lattice of the graphic, hop from node to node, now and
  then turn onto the other diagonal, and shrink away at the end of a run. The canvas sits between
  the two graphic layers (see scripts/split-hero-svg.mjs), so the dots pass behind the tiers.

  The lattice is the one in the Figma export: nodes every 40.08px on a row, rows 11.57px apart,
  every other row shifted half a step (890 x 928 design px). The canvas follows the way the image
  is cropped (object-fit: cover), so a dot always sits on a lattice dot of the picture.
*/
import { gsap } from 'gsap';

const SRC_W = 890;
const SRC_H = 928;
const X0 = 23.8; // x of the first node on row 0
const DX = 20.039; // half a node step: a node (r, c) exists when r and c have the same parity
const Y0 = -0.76;
const DY = 11.569;
const ROWS = 81;
const C_MIN = -1;
const C_MAX = 43;

type Dir = [number, number]; // [row step, column step]
const DIRS: Dir[] = [
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
];

interface Dot {
  r: number;
  c: number;
  dr: number;
  dc: number;
  t: number; // 0..1 along the hop to the next node
  speed: number; // hops per second
  life: number; // hops left
  k: number; // 0..1 size
  phase: 'in' | 'run' | 'out';
  trail: { x: number; y: number }[];
}

const valid = (r: number, c: number) =>
  r >= 0 && r < ROWS && c >= C_MIN && c <= C_MAX && ((c - r) & 1) === 0 && X0 + DX * c >= 0 && X0 + DX * c <= SRC_W;

const rand = (a: number, b: number) => a + Math.random() * (b - a);

function spawn(): Dot {
  for (let i = 0; i < 50; i++) {
    const r = Math.floor(rand(0, ROWS));
    const c = Math.floor(rand(C_MIN, C_MAX + 1));
    if (!valid(r, c)) continue;
    const dirs = DIRS.filter(([dr, dc]) => valid(r + dr, c + dc));
    if (!dirs.length) continue;
    const [dr, dc] = dirs[Math.floor(Math.random() * dirs.length)];
    return { r, c, dr, dc, t: 0, speed: rand(0.7, 1.25), life: Math.floor(rand(8, 22)), k: 0, phase: 'in', trail: [] };
  }
  return { r: 40, c: 20, dr: 1, dc: 1, t: 0, speed: 1, life: 10, k: 0, phase: 'in', trail: [] };
}

/**
 * layer: the box the picture fills (its size gives the crop). canvas: drawn over the lower layer.
 * Returns a stop function.
 */
export function startAmbientDots(layer: HTMLElement, canvas: HTMLCanvasElement, color: string): () => void {
  const ctx = canvas.getContext('2d')!;
  let w = 0;
  let h = 0;
  let s = 1; // design px to screen px
  let ox = 0;
  let oy = 0;
  let u = 1; // one page pixel
  let dpr = 1;

  const resize = () => {
    const r = layer.getBoundingClientRect();
    w = Math.round(r.width);
    h = Math.round(r.height);
    dpr = window.devicePixelRatio || 1;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    s = Math.max(w / SRC_W, h / SRC_H);
    ox = (w - SRC_W * s) / 2;
    oy = (h - SRC_H * s) / 2;
    u = parseFloat(getComputedStyle(document.documentElement).fontSize) / 10 || 1;
  };
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(layer);

  const count = Math.round(22 * Math.min(1, (w * h) / (SRC_W * SRC_H * 0.8)));
  const dots: Dot[] = Array.from({ length: Math.max(10, count) }, () => {
    const d = spawn();
    d.life = Math.floor(rand(2, d.life)); // stagger the first deaths
    return d;
  });

  const pos = (d: Dot) => {
    const x0 = X0 + DX * d.c;
    const y0 = Y0 + DY * d.r;
    const x = x0 + DX * d.dc * d.t;
    const y = y0 + DY * d.dr * d.t;
    return { x: Math.round(ox + x * s), y: Math.round(oy + y * s) };
  };

  let visible = true;
  const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
  io.observe(layer);

  const tick = () => {
    if (!visible) return;
    const dt = Math.min(0.05, gsap.ticker.deltaRatio(60) / 60);
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = color;
    const size = Math.max(3, Math.round(4 * u));

    for (let i = 0; i < dots.length; i++) {
      let d = dots[i];
      if (d.phase === 'in') {
        d.k = Math.min(1, d.k + dt / 0.6);
        if (d.k >= 1) d.phase = 'run';
      } else if (d.phase === 'out') {
        d.k = Math.max(0, d.k - dt / 0.6);
        if (d.k <= 0) {
          dots[i] = d = spawn();
          continue;
        }
      }
      if (d.phase !== 'out') {
        d.t += d.speed * dt;
        while (d.t >= 1) {
          d.t -= 1;
          d.r += d.dr;
          d.c += d.dc;
          d.life--;
          // sometimes turn onto the other diagonal, never straight back
          const opts = DIRS.filter(([dr, dc]) => valid(d.r + dr, d.c + dc) && !(dr === -d.dr && dc === -d.dc));
          if (!opts.length || d.life <= 0) {
            d.phase = 'out';
            d.t = 0;
            break;
          }
          const same = opts.find(([dr, dc]) => dr === d.dr && dc === d.dc);
          const [dr, dc] = same && Math.random() > 0.3 ? same : opts[Math.floor(Math.random() * opts.length)];
          d.dr = dr;
          d.dc = dc;
        }
      }

      const p = pos(d);
      const last = d.trail[0];
      if (!last || Math.hypot(p.x - last.x, p.y - last.y) >= 5 * u) {
        d.trail.unshift(p);
        if (d.trail.length > 3) d.trail.pop();
      }

      const sz = Math.round(size * d.k);
      if (sz < 1) continue;
      ctx.globalAlpha = 0.9;
      ctx.fillRect(p.x, p.y, sz, sz);
      for (let j = 1; j < d.trail.length; j++) {
        ctx.globalAlpha = j === 1 ? 0.5 : 0.25;
        ctx.fillRect(d.trail[j].x, d.trail[j].y, sz, sz);
      }
    }
    ctx.globalAlpha = 1;
  };
  gsap.ticker.add(tick);

  return () => {
    gsap.ticker.remove(tick);
    ro.disconnect();
    io.disconnect();
    ctx.clearRect(0, 0, w, h);
  };
}
