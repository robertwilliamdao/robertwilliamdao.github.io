/*
  Hero graphic: the isometric field with the three-plane stack, the 11x11 matrix on top, the
  nodes that arrive and drift, and the hover and click behaviour.

  Source: reference/hero/hero-intro-reference.html (timing and behaviour) and
  reference/hero/hero-intro-spec.md. Geometry is checked against the Figma export
  public/graphics/hero/hero-graphic.svg (see the end-state comparison in the report).

  How it is built
  - One canvas over the whole hero. It draws every layer: grid, lattice, axes, the three planes
    (layer-1 base, layer-2, layer-3 top), matrix, nodes, and the hover reticle. The spec allows
    this: about 840 lattice crosses and 44 moving nodes with trails, plus 121 matrix cells, are
    redrawn every frame. A single canvas needs no layer swapping and keeps 60 fps.
  - Everything is drawn in design units (the 1512x982 frame) and scaled by `s`, the page scale
    (one design pixel in screen pixels), so it follows the same rem scale as the rest of the page.
  - The graphic is a function of `clock.t` (seconds on the intro timeline) and `clock.move` (0 to 1,
    how far it has moved to the right column). hero-intro.ts drives both from the GSAP master
    timeline, so the intro scrubs, pauses and seeks like every other part. After the intro the
    clock keeps running in real time and the live behaviour (drift, flips, hover) takes over.

  Layers, in paint order: grid, lattice, axes, layer-1, layer-2, layer-3, matrix, nodes, hover.
*/
import { isPhone, isTablet } from './viewport';

/* ---------- open items from the spec (section 6), built as variables ---------- */
/** hover over the stack pulls the three layers apart */
const HOVER_STACK_LIFT = true;
/** hover over the field shows the reticle and the connectors, and a click drops a node */
const HOVER_RETICLE = true;
/** the reticle color comes from the CSS variable --hero-reticle on .hero (ink now, cream is the alternative) */

/* ---------- geometry (design units) ---------- */
const C30 = Math.cos(Math.PI / 6);
const S30 = 0.5;
/* read from Figma node 600:2676: plane 460.9 x 266.1, gap between planes 52.89, grid step 50.078 across (57.825 along the axis) */
const G = 57.825; // grid cell in plane units: 100px wide diamonds
/*
  The stack sits on the tilted grid (user, 2026-12-07: "make it fit the tilted grid", with the corners of the lowest plane marked).
  Figma has the plane 460.9px wide (4.6 cells) and the gap between planes 52.89 (0.91 cell), so the plane edges crossed the grid
  lines in the middle of a cell and the corners of the lower planes hung between lattice points. Now the plane side is a whole
  number of cells and the gap is one cell: every edge of every plane lies on a grid line and every corner on a lattice point
  (the bottom corner of the stack sits on a lattice point of the vertical axis). The hover pull-apart moves the layers off the
  grid while it lasts. 4 cells = 400.6px wide, 5 cells = 500.8px, 6 cells = 600.9px (Figma 460.9px).
  With an odd number of cells the plane edges lie half a cell from the axes, so the whole stack moves half a cell along both
  axes (STACK_OFF: straight up on the screen by half a cell) and its edges still land on grid lines.
*/
const PLANE_CELLS = 5; // side of a plane, in grid cells (user, 2026-12-07: 5, after 4)
const GAP_CELLS = 1; // gap between stacked planes, in grid cells
const L = PLANE_CELLS * G; // plane size in plane units: 500.8px wide (Figma 460.9px)
const DZ = GAP_CELLS * G; // gap between stacked planes (Figma 52.89)
/** the stack's centre in plane units (u and v) from the origin: half a cell for an odd number of cells, 0 for an even one */
const STACK_OFF = PLANE_CELLS % 2 ? -G / 2 : 0;
/** the Figma sizes (node 600:2676): the stack centre is FIGMA_DZ below the origin there, and the nodes may not stand inside this zone either */
const FIGMA_L = 266.09;
const FIGMA_DZ = 52.89;
/** the stack is centred in the slot as in Figma: the origin moves by the difference of the two stack centres (ours is DZ + STACK_OFF below the origin) */
const RECENTER = FIGMA_DZ - (DZ + STACK_OFF);
/** cells along one side of the top matrix: 11, as in the spec and the reference (the user chose to keep 11 on 2026-12-06; the older Figma export in public/graphics/hero shows 9) */
const MATRIX_N = 11;
const START_DY = -22 + RECENTER; // origin at the start: hero centre, 22 above it (469 in the 982 frame), moved by RECENTER
const END_DY = -65 + RECENTER; // origin at the end: centre of the graphic slot, 65 above it (453), moved by RECENTER

/*
  Phone (Figma 665:20121): the same picture at this share of its size, so the stack is 332 wide in
  the 393 frame, and its middle plane sits in the middle of the box. On a short screen it shrinks
  further, so the whole stack (PHONE_STACK_H design units with some air) stays inside the box.
*/
const PHONE_SCALE = 0.66;
const PHONE_STACK_H = 440;
/* Tablet (Figma 697:59359): the stack is 363 wide, 0.72 of the desktop one, in the middle of the column */
const TABLET_SCALE = 0.72;

/* ---------- timing (seconds on the intro timeline) ---------- */
const NODE_GROW = 0.5;
const NODE_TRAVEL = 1.8;
const NODE_EXIT = 1.6;
const NODES_FROM = 3.0;
const NODES_SPAN = 1.6;
const AMBIENT_FROM = 3.8;
const LIVE_FROM = 5.8; // hover and click become live
const MAX_NODES = 48; // 44 from the intro + 4
const FLIPS_PER_SECOND = 1.8;

/* hover easing: time constants in seconds (95% of the way in about three of these) */
const TAU_LIFT = 0.1; // layers lift apart: about 0.3 s
const TAU_RETICLE_FADE = 0.05; // reticle and connectors fade: about 0.15 s
const TAU_RETICLE_MOVE = 0.035; // reticle snaps to the lattice point: about 0.1 s

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const eo = (t: number) => 1 - Math.pow(1 - t, 3); // power3.out
const eio = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2); // power3.inOut
/** progress 0..1 of t inside [a, b] */
const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));

type Pt = [number, number];
type Route = { pts: Pt[]; cum: number[]; len: number };

interface GNode {
  /** home: a lattice point, plane units */
  u: number;
  v: number;
  /** drift away from home */
  du: number;
  dv: number;
  from: Pt;
  to: Pt;
  /** drift step, ms on the live clock */
  t0: number;
  dur: number;
  wait: number;
  r: number;
  /** arrival time on the intro timeline */
  at: number;
  user?: boolean;
  route: Route;
  exit?: { t0: number; dir: Pt; bx: number; by: number };
  gone?: boolean;
}

const mkRoute = (pts: Pt[]): Route => {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { pts, cum, len: cum[cum.length - 1] };
};
const routeAt = (r: Route, q: number): Pt => {
  const d = q * r.len;
  for (let i = 1; i < r.pts.length; i++) {
    if (d <= r.cum[i]) {
      const f = (d - r.cum[i - 1]) / (r.cum[i] - r.cum[i - 1] || 1);
      return [r.pts[i - 1][0] + (r.pts[i][0] - r.pts[i - 1][0]) * f, r.pts[i - 1][1] + (r.pts[i][1] - r.pts[i - 1][1]) * f];
    }
  }
  return r.pts[r.pts.length - 1];
};

/** keep-out zone: the top plane extruded down to the base, plus a margin (screen-space test, plane units in) */
function onStack(u: number, v: number, m = 46, l = L, dz = DZ, off = STACK_OFF) {
  const x = (u - v) * C30;
  const y = (u + v) * S30 - off; // the stack's centre is `off` from the origin in both u and v
  const A = l * C30 + m;
  const B = l * S30 + m;
  if (Math.abs(x) >= A) return false;
  const k = (1 - Math.abs(x) / A) * B;
  return y >= -k && y <= 2 * dz * 1.4 + k;
}
const routeClear = (pts: Pt[], l = L, dz = DZ, off = STACK_OFF) => {
  for (let i = 1; i < pts.length; i++) {
    for (let f = 0; f <= 1; f += 0.1) {
      const u = pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f;
      const v = pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f;
      if (onStack(u, v, 46, l, dz, off)) return false;
    }
  }
  return true;
};

/* ---------- placement: seeded, so every load looks the same ---------- */
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

function placeNodes(): GNode[] {
  const nodes: GNode[] = [];
  for (let i = 0; i < 4000 && nodes.length < 44; i++) {
    const a = Math.round((rnd() - 0.5) * 30);
    const b = Math.round((rnd() - 0.5) * 30);
    const u = a * G;
    const v = b * G;
    const x = (u - v) * C30;
    const y = (u + v) * S30;
    if (Math.abs(x) > 1150 || y < -520 || y > 560) continue; // inside the field at the start and at the end
    if (onStack(u, v, 90, FIGMA_L, FIGMA_DZ, 0) || onStack(u, v, 90)) continue; // outside the Figma zone and the real one
    if (nodes.some((n) => Math.hypot(n.u - u, n.v - v) < 2.3 * G)) continue; // no clumps
    const sx = rnd() < 0.5 ? 1 : -1;
    const sy = rnd() < 0.5 ? 1 : -1;
    const first = rnd() < 0.5;
    // L-shaped route on grid lines: 2 cells, turn at a lattice point, 1 cell (or 1 then 2)
    const pts: Pt[] = first
      ? [[u - 2 * G * sx, v - G * sy], [u - 2 * G * sx, v], [u, v]]
      : [[u - G * sx, v - 2 * G * sy], [u, v - 2 * G * sy], [u, v]];
    if (!routeClear(pts, FIGMA_L, FIGMA_DZ, 0) || !routeClear(pts)) continue; // the route never crosses the stack
    const r = rnd();
    nodes.push({ u, v, du: 0, dv: 0, from: [0, 0], to: [0, 0], t0: 0, dur: 0, wait: 0, r, at: NODES_FROM + r * NODES_SPAN, route: mkRoute(pts) });
  }
  return nodes;
}

interface Cell {
  i: number;
  j: number;
  at: number;
  on: boolean;
}
function placeMatrix(): Cell[] {
  const cells: Cell[] = [];
  for (let i = 0; i < MATRIX_N; i++) for (let j = 0; j < MATRIX_N; j++) cells.push({ i, j, at: 2.45 + Math.hypot(i, j) * 0.055 + rnd() * 0.12, on: true });
  return cells;
}

/* ---------- the graphic ---------- */

export interface HeroGraphicOptions {
  hero: HTMLElement;
  canvas: HTMLCanvasElement;
  /** the box in the right column where the graphic ends up (below the nav) */
  slot: HTMLElement;
  ink: string;
  orange: string;
  /** reticle color (open item: ink now) */
  reticle: string;
  reducedMotion: boolean;
  /**
    The contact page (user, 2026-12-09: "the same graphic as the hero, smaller"): the picture at this share of the
    page scale, always laid out as on desktop (never the phone or tablet layout), whatever the screen width.
  */
  scale?: number;
}

export interface HeroGraphic {
  clock: { t: number; move: number };
  /** after the intro: the clock keeps running in real time */
  free: boolean;
  draw(): void;
  /** call every frame with the seconds since the last one */
  tick(dt: number): void;
  stats(): { live: number; exiting: number; total: number };
  /** dev and tests: drop a node on the lattice point nearest to a hero-local point, as a click would */
  drop(x: number, y: number): void;
  destroy(): void;
}

export function createHeroGraphic(o: HeroGraphicOptions): HeroGraphic {
  const { hero, canvas, slot, ink, orange, reticle, reducedMotion } = o;
  const ctx = canvas.getContext('2d')!;
  const clock = { t: 0, move: 0 };

  let nodes = placeNodes();
  const cells = placeMatrix();

  /* hero-local pixels */
  let W = 0;
  let H = 0;
  let dpr = 1;
  let s = 1; // screen px per design unit
  let slotLeft = 0;
  let slotTop = 0;
  let slotBottom = 0;
  let edgeLeft = 0; // where the picture is cut once it sits in its column
  let edgeTop = 0;
  let start: Pt = [0, 0];
  let end: Pt = [0, 0];
  let dirty = true;
  let visible = true;
  let now = 0; // ms of running time, for the drift
  // phone and tablet: the picture holds still while the page is being scrolled. Redrawing it took about half of
  // every frame and made the scroll to the airport photo stutter (user, 2026-12-08)
  const SCROLL_REST = 180; // ms without a scroll before it moves again
  let scrolledAt = -SCROLL_REST;
  const onScroll = () => {
    scrolledAt = performance.now();
  };
  if (isPhone() || isTablet()) window.addEventListener('scroll', onScroll, { passive: true });

  const measure = () => {
    const h = hero.getBoundingClientRect();
    const sl = slot.getBoundingClientRect();
    W = h.width;
    H = h.height;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    s = parseFloat(getComputedStyle(document.documentElement).fontSize) / 10 || 1;
    slotLeft = sl.left - h.left;
    slotTop = sl.top - h.top;
    slotBottom = sl.bottom - h.top;
    // The slot starts 2px left of the divider and 2px above the header rule, as in Figma, where the left
    // column covers that strip. Here the picture lies under both lines, so its lines showed on the far
    // side of them: it is cut at the lines themselves (the slot's box without its negative margins).
    const margin = getComputedStyle(slot);
    edgeLeft = slotLeft - (parseFloat(margin.marginLeft) || 0);
    edgeTop = slotTop - (parseFloat(margin.marginTop) || 0);
    if (isPhone() && !o.scale) {
      const px = s; // one design pixel of the phone frame
      s = px * Math.min(PHONE_SCALE, sl.height / px / PHONE_STACK_H);
      const drop = (DZ + STACK_OFF) * s; // the middle plane lies this far under the origin
      start = [W / 2, H / 2 - drop];
      end = [slotLeft + sl.width / 2, slotTop + sl.height / 2 - drop + 2 * px];
    } else if (isTablet() && !o.scale) {
      const px = s; // one design pixel of the tablet frame
      s = px * Math.min(TABLET_SCALE, sl.height / px / PHONE_STACK_H);
      const drop = (DZ + STACK_OFF) * s;
      start = [W / 2, H / 2 - drop];
      end = [slotLeft + sl.width / 2, slotTop + sl.height / 2 - drop + 4 * px];
    } else {
      s *= o.scale ?? 1;
      start = [W / 2, H / 2 + START_DY * s];
      end = [slotLeft + sl.width / 2, slotTop + sl.height / 2 + END_DY * s];
    }
    dirty = true;
  };

  /* hover state */
  const hov = { x: -1, y: -1, in: false, lift: 0, ret: 0, ru: 0, rv: 0 };
  let lastPointer = 'mouse';
  const canHover = () => HOVER_RETICLE && lastPointer !== 'touch';

  /* ---------- drawing helpers, in design units around the origin ---------- */
  let lw = 1;
  const P = (u: number, v: number, z = 0): Pt => [(u - v) * C30, (u + v) * S30 + z];
  /** the same for the stack: u and v are measured from the stack's centre, which is STACK_OFF from the origin */
  const PS = (u: number, v: number, z = 0): Pt => P(u + STACK_OFF, v + STACK_OFF, z);

  const line = (a: Pt, b: Pt, alpha = 1, w = 1, dash: number[] | null = null, prog = 1) => {
    if (prog <= 0) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = ink;
    ctx.lineWidth = w * lw;
    if (dash) ctx.setLineDash(dash);
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(a[0] + (b[0] - a[0]) * prog, a[1] + (b[1] - a[1]) * prog);
    ctx.stroke();
    ctx.restore();
  };
  const isoSquare = (u: number, v: number, size: number, z = 0, fill = false, alpha = 1, color = ink) => {
    const h = size / 2;
    const pts = [P(u - h, v - h, z), P(u + h, v - h, z), P(u + h, v + h, z), P(u - h, v + h, z)];
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = color;
      ctx.fill();
    } else {
      ctx.strokeStyle = color;
      ctx.lineWidth = lw;
      ctx.stroke();
    }
    ctx.restore();
  };

  /* Shapes that share a style are collected in one path and painted in one call. The matrix and the
     nodes alone were about 700 calls a frame, which dropped frames on a slower laptop. */
  const addLine = (path: Path2D, a: Pt, b: Pt, prog = 1) => {
    path.moveTo(a[0], a[1]);
    path.lineTo(a[0] + (b[0] - a[0]) * prog, a[1] + (b[1] - a[1]) * prog);
  };
  const addSquare = (path: Path2D, u: number, v: number, size: number, z = 0) => {
    const h = size / 2;
    const pts = [P(u - h, v - h, z), P(u + h, v - h, z), P(u + h, v + h, z), P(u - h, v + h, z)];
    pts.forEach((p, i) => (i ? path.lineTo(p[0], p[1]) : path.moveTo(p[0], p[1])));
    path.closePath();
  };
  /** an iso square whose outline draws in (prog 0..1), starting at its back corner */
  const addSquareProg = (path: Path2D, u: number, v: number, size: number, z: number, prog: number) => {
    if (prog <= 0) return;
    const h = size / 2;
    const pts = [P(u - h, v - h, z), P(u + h, v - h, z), P(u + h, v + h, z), P(u - h, v + h, z), P(u - h, v - h, z)];
    let rem = prog * 4;
    for (let k = 0; k < 4 && rem > 0; k++) {
      addLine(path, pts[k], pts[k + 1], Math.min(1, rem));
      rem -= 1;
    }
  };
  const strokeInk = (path: Path2D, alpha = 1, dash: number[] | null = null) => {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = ink;
    ctx.lineWidth = lw;
    if (dash) ctx.setLineDash(dash);
    ctx.stroke(path);
    ctx.restore();
  };
  /** a plane outline grows out of its 4 corners at once; each corner's two edges meet at the edge midpoints */
  const planeOutline = (z: number, prog: number) => {
    const h = L / 2;
    const V = [PS(-h, h, z), PS(-h, -h, z), PS(h, -h, z), PS(h, h, z)];
    if (prog >= 1) {
      ctx.save();
      ctx.fillStyle = orange;
      ctx.beginPath();
      V.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
      ctx.fill();
      ctx.restore();
    }
    const edges = new Path2D();
    for (let k = 0; k < 4; k++) {
      const a = V[k];
      const n = V[(k + 1) % 4];
      const b = V[(k + 3) % 4];
      addLine(edges, a, [(a[0] + n[0]) / 2, (a[1] + n[1]) / 2], prog);
      addLine(edges, a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], prog);
    }
    strokeInk(edges, 0.9);
    // a 3px square tick sits on each corner while it grows
    if (prog > 0 && prog < 1) {
      ctx.fillStyle = ink;
      V.forEach((p) => ctx.fillRect(p[0] - 1.5, p[1] - 1.5, 3, 3));
    }
  };

  /** where a node is on the lattice right now (route + drift) */
  const nodePos = (n: GNode, t: number): Pt => {
    const t1 = n.at + NODE_GROW;
    const h = routeAt(n.route, eio(seg(t, t1, t1 + NODE_TRAVEL)));
    return [h[0] + n.du, h[1] + n.dv];
  };

  /* ---------- one frame ---------- */
  const draw = () => {
    dirty = false;
    const t = clock.t;
    const mp = clock.move;
    const ox = start[0] + (end[0] - start[0]) * mp;
    const oy = start[1] + (end[1] - start[1]) * mp;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    // the left side and the top are masked off as the graphic moves into its column
    // (on the phone also the bottom, where the headline sits under the picture)
    const cl = edgeLeft * mp;
    const ct = edgeTop * mp;
    const cb = H - (H - slotBottom) * mp;
    ctx.beginPath();
    ctx.rect(cl, ct, W - cl, cb - ct);
    ctx.clip();
    ctx.translate(ox, oy);
    ctx.scale(s, s);
    lw = 1 / s;
    ctx.fillStyle = ink;
    ctx.strokeStyle = ink;
    ctx.lineWidth = lw;

    // visible window in design units, for culling
    const vx0 = (cl - ox) / s - 6;
    const vx1 = (W - ox) / s + 6;
    const vy0 = (ct - oy) / s - 6;
    const vy1 = (H - oy) / s + 6;

    /* grid: every line grows outward from the main axis, lines further out start later (it ripples open) */
    ctx.save();
    ctx.globalAlpha = 0.14;
    ctx.beginPath();
    for (let k = -24; k <= 24; k++) {
      const d = Math.abs(k) * 0.045;
      const gp = eo(seg(t, 0.1 + d, 1.5 + d));
      if (gp <= 0) continue;
      const len = 26 * G * gp;
      const a0 = P(k * G, 0);
      const a1 = P(k * G, len);
      const a2 = P(k * G, -len);
      const b0 = P(0, k * G);
      const b1 = P(len, k * G);
      const b2 = P(-len, k * G);
      ctx.moveTo(a0[0], a0[1]);
      ctx.lineTo(a1[0], a1[1]);
      ctx.moveTo(a0[0], a0[1]);
      ctx.lineTo(a2[0], a2[1]);
      ctx.moveTo(b0[0], b0[1]);
      ctx.lineTo(b1[0], b1[1]);
      ctx.moveTo(b0[0], b0[1]);
      ctx.lineTo(b2[0], b2[1]);
    }
    ctx.stroke();
    ctx.restore();

    /* lattice: a cross at every lattice point, popping in by distance from the centre */
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    for (let a = -14; a <= 14; a++) {
      for (let b = -14; b <= 14; b++) {
        const at = 0.5 + Math.max(Math.abs(a), Math.abs(b)) * 0.055;
        if (t < at) continue;
        const x = (a - b) * G * C30;
        const y = (a + b) * G * S30;
        if (x < vx0 || x > vx1 || y < vy0 || y > vy1) continue;
        const r = 1.5 * eo(seg(t, at, at + 0.25)); // grows from a point to a 3px cross
        ctx.rect(x - r, y - 0.5, 2 * r, 1);
        ctx.rect(x - 0.5, y - r, 1, 2 * r);
      }
    }
    ctx.fill();
    ctx.restore();

    /* axes: four run out from the centre, plus a dashed vertical up and a solid one down from the stack */
    const ap = eo(seg(t, 0.2, 1.7));
    const R = 30 * G;
    line(P(0, 0), P(R, 0), 0.5, 1, null, ap);
    line(P(0, 0), P(-R, 0), 0.5, 1, null, ap);
    line(P(0, 0), P(0, R), 0.5, 1, null, ap);
    line(P(0, 0), P(0, -R), 0.5, 1, null, ap);
    line([0, 0], [0, -700], 0.3, 1, [2, 3], ap);
    line([0, 2 * DZ + L * S30 + STACK_OFF], [0, 900], 0.25, 1, null, ap); // from the bottom corner of the stack down

    /* stack: the base plane draws, then each plane lifts out of the one below */
    const base = 2 * DZ;
    const r1 = eo(seg(t, 1.35, 1.9));
    const r2 = eo(seg(t, 1.75, 2.45));
    const DZh = DZ * (1 + 0.45 * hov.lift); // hovering the stack pulls the layers apart
    const zs = [base, base - DZh * r1, base - DZh * r1 - DZh * r2]; // layer-1 (base), layer-2, layer-3 (top)
    const drawn = [eo(seg(t, 0.8, 1.2)), eo(seg(t, 1.15, 1.35)), eo(seg(t, 1.55, 1.75))];
    if (r1 > 0) {
      for (const [u, v] of [[-L / 2, L / 2], [L / 2, -L / 2], [L / 2, L / 2]]) line(PS(u, v, base), PS(u, v, zs[2]), 0.55, 1, [2, 3]);
    }
    zs.forEach((z, i) => {
      if (drawn[i] <= 0) return;
      planeOutline(z, drawn[i]);
      if (i < 2) {
        // after a plane settles, its 11 front-edge dots tick on, one every 0.025 s
        const settle = i === 0 ? 1.9 : 2.45;
        const h = L / 2 - 14;
        ctx.fillStyle = ink;
        ctx.globalAlpha = i ? 0.9 : 0.45;
        // one path per edge: the two edges share the front corner dot, which paints twice
        const edges = [new Path2D(), new Path2D()];
        for (let k = 0; k < 11; k++) {
          if (t < settle + k * 0.025) continue;
          const f = -h + 2 * h * (k / 10);
          [[h, f], [f, h]].forEach(([u, v], e) => {
            const [x, y] = PS(u, v, z);
            edges[e].rect(x - 1.5, y - 1, 3, 2);
          });
        }
        edges.forEach((path) => ctx.fill(path));
        ctx.globalAlpha = 1;
      }
    });
    line(PS(-L / 2, -L / 2, zs[2]), PS(-L / 2, -L / 2, zs[2] - 110), 0.7, 1, [2, 3], eo(seg(t, 2.3, 2.7)));

    /* matrix: each cell is fed. A data point drops in, its outline draws, then the core locks in. */
    const zTop = zs[2];
    const cs = L / (MATRIX_N + 1);
    const feeds = new Path2D(); // the short lines above the falling points
    const outlines = new Path2D();
    const solids = new Path2D(); // falling points and locked cores
    for (const m of cells) {
      if (t < m.at) continue;
      const u = -L / 2 + cs * (m.i + 1) + STACK_OFF;
      const v = -L / 2 + cs * (m.j + 1) + STACK_OFF;
      const rise = eo(seg(t, m.at, m.at + 0.22));
      if (rise < 1) {
        const zc = zTop - 36 * (1 - rise);
        const [x, y] = P(u, v, zc);
        solids.rect(x - 1, y - 1, 2, 2);
        addLine(feeds, P(u, v, zc - 10), P(u, v, zc));
        continue;
      }
      addSquareProg(outlines, u, v, cs * 0.6, zTop, eo(seg(t, m.at + 0.22, m.at + 0.42)));
      if (m.on && t > m.at + 0.46) {
        const blink = t < m.at + 0.52 || (t > m.at + 0.58 && t < m.at + 0.64);
        if (!blink) addSquare(solids, u, v, cs * 0.22, zTop);
      }
    }
    strokeInk(feeds, 0.4);
    strokeInk(outlines);
    ctx.fillStyle = ink;
    ctx.fill(solids);

    /* nodes */
    const trails = new Path2D();
    const squares = new Path2D();
    for (const n of nodes) {
      if (t < n.at) continue;
      const t1 = n.at + NODE_GROW;
      const g = eo(seg(t, n.at, t1)); // grow from a grid dot to the hollow square
      const p = eio(seg(t, t1, t1 + NODE_TRAVEL));
      const tp = eio(seg(t, t1 + 0.6, t1 + NODE_TRAVEL + 0.6)); // the tail follows 0.6 s behind
      const head = routeAt(n.route, p);

      if (n.exit) {
        // leaving: runs straight along one grid line, slow then fast, off the frame
        const e = seg(t, n.exit.t0, n.exit.t0 + NODE_EXIT);
        const d = e * e * e * 30 * G;
        const [du, dv] = n.exit.dir;
        const hx = n.exit.bx + du * d;
        const hy = n.exit.by + dv * d;
        const tl = Math.max(0, d - 2 * G);
        const a0 = P(n.exit.bx + du * tl, n.exit.by + dv * tl);
        const a1 = P(hx, hy);
        addLine(trails, a0, a1);
        addSquare(squares, hx, hy, 14);
        if (e >= 1) n.gone = true;
        continue;
      }
      if (g < 1) {
        // a solid 2-unit square, the size of a lattice mark, scales up to the hollow 14-unit square
        const sz = 2 + 12 * g;
        isoSquare(head[0], head[1], sz, 0, true, 1 - g);
        isoSquare(head[0], head[1], sz, 0, false, Math.min(1, g * 3));
        continue;
      }
      if (tp < 1) {
        // trail: the route between tail and head, dotted
        const q = [routeAt(n.route, tp), ...n.route.pts.filter((_, i) => n.route.cum[i] / n.route.len > tp && n.route.cum[i] / n.route.len < p), head];
        q.forEach((c, i) => {
          const [x, y] = P(c[0], c[1]);
          if (i) trails.lineTo(x, y);
          else trails.moveTo(x, y);
        });
      }
      addSquare(squares, head[0] + n.du, head[1] + n.dv, 14);
    }
    strokeInk(trails, 0.22, [1, 3]);
    strokeInk(squares);
    if (nodes.some((n) => n.gone)) nodes = nodes.filter((n) => !n.gone);

    /* hover: the reticle and the connectors to the nodes near it */
    if (hov.ret >= 0.02) {
      const ru = hov.ru;
      const rv = hov.rv;
      const a = hov.ret;
      for (const n of nodes) {
        if (n.exit || t < n.at + NODE_GROW) continue;
        const [nu, nv] = nodePos(n, t);
        if (Math.hypot(nu - ru, nv - rv) > 3.2 * G) continue;
        ctx.save();
        ctx.globalAlpha = 0.45 * a;
        ctx.strokeStyle = reticle;
        ctx.lineWidth = lw;
        ctx.setLineDash([1, 3]);
        ctx.beginPath();
        [[nu, nv], [ru, nv], [ru, rv]].forEach((c, i) => {
          const [x, y] = P(c[0], c[1]);
          if (i) ctx.lineTo(x, y);
          else ctx.moveTo(x, y);
        });
        ctx.stroke();
        ctx.restore();
      }
      isoSquare(ru, rv, 18, 0, false, a, reticle);
      isoSquare(ru, rv, 6, 0, true, a, reticle);
      for (const [du, dv] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const a0 = P(ru + du * 15, rv + dv * 15);
        const a1 = P(ru + du * 22, rv + dv * 22);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.strokeStyle = reticle;
        ctx.lineWidth = lw;
        ctx.beginPath();
        ctx.moveTo(a0[0], a0[1]);
        ctx.lineTo(a1[0], a1[1]);
        ctx.stroke();
        ctx.restore();
      }
    }

    ctx.restore();
  };

  /* ---------- live behaviour ---------- */

  const liveNodes = () => nodes.filter((n) => !n.exit && clock.t >= n.at);

  /** the node leaves along the grid direction that points most away from the stack */
  const leave = (n: GNode) => {
    if (reducedMotion) {
      n.gone = true;
      dirty = true;
      return;
    }
    const [pu, pv] = nodePos(n, clock.t);
    const dirs: Pt[] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    dirs.sort((a, b) => b[0] * pu + b[1] * pv - (a[0] * pu + a[1] * pv));
    n.exit = { t0: clock.t, dir: dirs[0], bx: pu, by: pv };
  };

  /** hero-local pixel to plane units around the current origin */
  const toPlane = (px: number, py: number): Pt => {
    const mp = clock.move;
    const x = (px - (start[0] + (end[0] - start[0]) * mp)) / s;
    const y = (py - (start[1] + (end[1] - start[1]) * mp)) / s;
    return [(x / C30 + y / S30) / 2, (y / S30 - x / C30) / 2];
  };

  const drop = (px: number, py: number) => {
    const [u, v] = toPlane(px, py);
    const su = Math.round(u / G) * G;
    const sv = Math.round(v / G) * G;
    if (onStack(su, sv)) return;
    const t = clock.t;
    // a node already on that point makes room
    liveNodes()
      .filter((n) => {
        const [nu, nv] = nodePos(n, t);
        return Math.hypot(nu - su, nv - sv) < 0.6 * G;
      })
      .forEach(leave);
    // with reduced motion the node appears at full size and does not drift
    const at = reducedMotion ? t - NODE_GROW - NODE_TRAVEL - 1 : t;
    nodes.push({ u: su, v: sv, du: 0, dv: 0, from: [0, 0], to: [0, 0], t0: 0, dur: 0, wait: 0, r: 0, at, user: true, route: mkRoute([[su, sv], [su, sv]]) });
    // too many: the oldest leave, so the field never fills up
    const on = liveNodes().sort((a, b) => a.at - b.at);
    while (on.length > MAX_NODES) leave(on.shift()!);
    dirty = true;
  };

  const liveOn = () => clock.t > LIVE_FROM;

  const hoverUpdate = (dt: number) => {
    if (!liveOn() || !canHover()) {
      hov.ret = 0;
      hov.lift = 0;
      return;
    }
    const [u, v] = toPlane(hov.x, hov.y);
    const overStack = hov.in && onStack(u, v, 0);
    const overField = hov.in && !overStack && hov.x > slotLeft + 18 * s;
    const lift = HOVER_STACK_LIFT && overStack ? 1 : 0;
    const ret = overField ? 1 : 0;
    const snap = (tau: number) => (reducedMotion ? 1 : 1 - Math.exp(-dt / tau));
    hov.lift += (lift - hov.lift) * snap(TAU_LIFT);
    hov.ret += (ret - hov.ret) * snap(TAU_RETICLE_FADE);
    if (overField) {
      const su = Math.round(u / G) * G;
      const sv = Math.round(v / G) * G;
      if (!onStack(su, sv)) {
        hov.ru += (su - hov.ru) * snap(TAU_RETICLE_MOVE);
        hov.rv += (sv - hov.rv) * snap(TAU_RETICLE_MOVE);
      }
    }
  };

  /** nodes step one grid cell at a time; matrix cores flip at random (time based) */
  const ambient = (dt: number) => {
    const t = clock.t;
    for (const n of nodes) {
      if (n.exit || t < n.at + NODE_GROW + NODE_TRAVEL) continue; // starts as soon as it has arrived
      if (n.wait === 0) n.wait = now + Math.random() * 250;
      if (!n.dur) {
        if (now > n.wait) {
          const dir = ([[1, 0], [-1, 0], [0, 1], [0, -1]] as Pt[])[(Math.random() * 4) | 0];
          n.from = [n.du, n.dv];
          n.to = [n.du + dir[0] * G, n.dv + dir[1] * G];
          // never more than 2 cells from home, never into the keep-out zone
          if (
            Math.abs(n.to[0]) > 2 * G ||
            Math.abs(n.to[1]) > 2 * G ||
            onStack(n.u + n.to[0], n.v + n.to[1]) ||
            onStack(n.u + (n.to[0] + n.du) / 2, n.v + (n.to[1] + n.dv) / 2)
          )
            n.to = [0, 0];
          n.t0 = now;
          n.dur = 2600 + Math.random() * 1800;
        }
        continue;
      }
      const p = eio(clamp((now - n.t0) / n.dur));
      n.du = n.from[0] + (n.to[0] - n.from[0]) * p;
      n.dv = n.from[1] + (n.to[1] - n.from[1]) * p;
      if (p >= 1) {
        n.dur = 0;
        n.wait = now + 800 + Math.random() * 2600;
      }
    }
    if (t > AMBIENT_FROM && Math.random() < 1 - Math.exp(-FLIPS_PER_SECOND * dt)) {
      const m = cells[(Math.random() * cells.length) | 0];
      m.on = !m.on;
    }
  };

  const api: HeroGraphic = {
    clock,
    free: false,
    draw,
    tick(dt) {
      if (!visible) return;
      if (api.free && performance.now() - scrolledAt < SCROLL_REST) return;
      if (api.free) clock.t += dt;
      now += dt * 1000;
      hoverUpdate(dt);
      if (!reducedMotion && clock.t > 3.0) ambient(dt);
      // with reduced motion the picture is still: draw only when something changed
      if (reducedMotion && !dirty) return;
      draw();
    },
    stats() {
      const live = liveNodes().length;
      return { live, exiting: nodes.filter((n) => n.exit).length, total: nodes.length };
    },
    drop,
    destroy() {
      ro.disconnect();
      io.disconnect();
      window.removeEventListener('scroll', onScroll);
      slot.removeEventListener('pointermove', onMove);
      slot.removeEventListener('pointerleave', onLeave);
      slot.removeEventListener('click', onClick);
    },
  };

  /* ---------- input: the field is the graphic slot, outside the stack ---------- */
  const onMove = (e: PointerEvent) => {
    lastPointer = e.pointerType;
    const r = hero.getBoundingClientRect();
    hov.x = e.clientX - r.left;
    hov.y = e.clientY - r.top;
    hov.in = true;
    dirty = true;
  };
  const onLeave = () => {
    hov.in = false;
    dirty = true;
  };
  const onClick = (e: MouseEvent) => {
    // touch has no hover, so no reticle and no drop (tap-to-drop is off by default)
    if ((e as PointerEvent).pointerType === 'touch' || !canHover()) return;
    // (a click on the stack is refused inside drop; the reticle's fade-in does not matter here)
    if (!liveOn()) return;
    const r = hero.getBoundingClientRect();
    drop(e.clientX - r.left, e.clientY - r.top);
  };
  slot.addEventListener('pointermove', onMove);
  slot.addEventListener('pointerleave', onLeave);
  slot.addEventListener('click', onClick);

  const ro = new ResizeObserver(() => {
    measure();
    draw();
  });
  ro.observe(hero);
  ro.observe(slot);
  // nothing to draw or simulate while the hero has scrolled out of the screen
  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) dirty = true;
  });
  io.observe(hero);

  measure();
  return api;
}
