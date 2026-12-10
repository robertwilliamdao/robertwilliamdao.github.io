/*
  The picture of the 404 page, "layer not found" (NotFound.astro, Figma 743:29410): the hero's field with no
  layer in it. The slot where the layer should be is empty, and three things show the error:
    1. the empty slot: a dashed outline that grows out of its four corners, solid corner marks, and no grid
       inside it (the grid is clipped out of the slot, the lattice marks skip it, the main axes stop at it)
    2. a scan that finds nothing: a level line runs down the slot, back up, and down again with no pause
    3. lost nodes: about one in seven carries an x inside and a dashed ring, and drifts like the others
  Cream lines on ink, drawn on one canvas that fills the picture area of the page.

  Ported from the user's handoff (reference/404/, 2026-12-09): reference/404-graphic.js is the source of
  every number and 404-graphic-spec.md the spec; nothing here is re-derived. What changed in the port:
  the canvas takes the size of its box instead of the window, colours come from the tokens, the dev
  controls (Replay, Slow x4, window.__t) are gone, the loop stops while the tab is hidden, and the build
  waits for the page-transition blocks (window.__ptWait) as the hero intro does. The route helpers of the
  reference are not ported: it never draws them. Its geometry matches the hero's, but the hero's code keeps
  its own G (57.825, not exported) and a plane of 500.8, so G (57.735) and the slot (266) stay as the
  handoff writes them on the desktop. The tablet and the phone draw the picture smaller, as their Figma
  frames do (CELL below).

  Reduced motion: one still frame of the settled field with no scan (spec section 3). With no script the
  page shows reference/404/404-still.png (public/images/404-still.png) from a <noscript>.

  Numbers to tune (spec section 4): K (build-in speed), SCAN_LEG, GRID_A, MARK_A, AXIS_A, LOST_SHARE, MAX_NODES.
  In astro dev, window.__nf.seek(t) draws the frame at t seconds and stops the loop, window.__nf.play() runs it again.
*/
import { token } from './solution-util';
import { isPhone, isTablet, pageUnit } from './viewport';

/** background lines, quiet: grid, lattice marks, main axes */
const GRID_A = 0.06;
const MARK_A = 0.3;
const AXIS_A = 0.16;
/** the build-in runs K times faster than its timings are written (written at 1x, read on t * K) */
const K = 1.5;
/** seconds for one leg of the scan (power3 in-out) */
const SCAN_LEG = 2.2;
/** the share of nodes that are lost (carry an x), and the most nodes there are */
const LOST_SHARE = 0.14;
const MAX_NODES = 46;
/** the clock of the still frame: everything is built, the nodes are all in */
const STILL_T = 3;

const C30 = Math.cos(Math.PI / 6);
const S30 = 0.5;
/** grid cell (100px wide diamonds) and the slot (the hero's plane size, 4.6 cells), as the handoff has them */
const G0 = 57.735;
const L0 = 266;
/*
  The whole picture is drawn smaller on the narrower layouts, as Figma draws it: the tablet frame (746:29451)
  has cells of 56 and the phone frame (746:29484) cells of 28, so the empty slot fits the screen (224 wide on the
  phone, where the handoff size would be 462 and run off both sides). Lines stay 1px; shapes scale with the cell.
*/
const CELL = isPhone() ? 28 : isTablet() ? 56 : G0;
const S = CELL / G0;
const G = CELL;
const L = L0 * S;

type Pt = [number, number];
interface Node {
  u: number;
  v: number;
  du: number;
  dv: number;
  dur: number;
  wait: number;
  at: number;
  lost: boolean;
  from?: Pt;
  to?: Pt;
  t0?: number;
}

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const eo = (t: number) => 1 - Math.pow(1 - t, 3);
const eio = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));

export function initNotFoundGraphic(stage: HTMLElement) {
  const canvas = stage.querySelector<HTMLCanvasElement>('canvas');
  const ctx = canvas?.getContext('2d');
  if (!canvas || !ctx) return;

  const INK = token('--cream');
  const BG = token('--ink');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let W = 0;
  let H = 0;
  let dpr = 1;
  let unit = 1;
  let O = { x: 0, y: 0 };
  const fit = () => {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    // drawn in design px: on a screen larger than the design the whole picture, lines too, grows with the page
    unit = pageUnit();
    W = stage.clientWidth / unit;
    H = stage.clientHeight / unit;
    canvas.width = Math.round(stage.clientWidth * dpr);
    canvas.height = Math.round(stage.clientHeight * dpr);
    O = { x: W / 2, y: H / 2 };
  };

  const P = (u: number, v: number): Pt => [O.x + (u - v) * C30, O.y + (u + v) * S30];
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  function line(a: Pt, b: Pt, alpha = 1, w = 1, dash: number[] | null = null, prog = 1) {
    if (prog <= 0) return;
    ctx!.save();
    ctx!.globalAlpha = alpha;
    ctx!.strokeStyle = INK;
    ctx!.lineWidth = w;
    if (dash) ctx!.setLineDash(dash);
    ctx!.beginPath();
    ctx!.moveTo(a[0], a[1]);
    ctx!.lineTo(a[0] + (b[0] - a[0]) * prog, a[1] + (b[1] - a[1]) * prog);
    ctx!.stroke();
    ctx!.restore();
  }
  function poly(pts: Pt[], alpha = 1, fill = false, dash: number[] | null = null) {
    ctx!.save();
    ctx!.globalAlpha = alpha;
    ctx!.beginPath();
    pts.forEach((p, i) => (i ? ctx!.lineTo(p[0], p[1]) : ctx!.moveTo(p[0], p[1])));
    ctx!.closePath();
    if (fill) {
      ctx!.fillStyle = INK;
      ctx!.fill();
    } else {
      ctx!.strokeStyle = INK;
      ctx!.lineWidth = 1;
      if (dash) ctx!.setLineDash(dash);
      ctx!.stroke();
    }
    ctx!.restore();
  }
  const isoSq = (u: number, v: number, s: number): Pt[] => [P(u - s / 2, v - s / 2), P(u + s / 2, v - s / 2), P(u + s / 2, v + s / 2), P(u - s / 2, v + s / 2)];
  /** an x lying in the plane */
  function cross(u: number, v: number, s: number, alpha = 1) {
    line(P(u - s, v - s), P(u + s, v + s), alpha);
    line(P(u - s, v + s), P(u + s, v - s), alpha);
  }
  const inSlot = (u: number, v: number, m = 0) => Math.abs(u) < L / 2 + m && Math.abs(v) < L / 2 + m;

  /* ---- nodes: placed on lattice points around the empty slot, the same layout for the same size ---- */
  let NODES: Node[] = [];
  function makeNodes() {
    seed = 7;
    NODES = [];
    for (let i = 0; i < 6000 && NODES.length < MAX_NODES; i++) {
      const a = Math.round((rnd() - 0.5) * 34);
      const b = Math.round((rnd() - 0.5) * 34);
      const u = a * G;
      const v = b * G;
      const x = (u - v) * C30;
      const y = (u + v) * S30;
      if (Math.abs(x) > W / 2 - 30 || Math.abs(y) > H / 2 - 30) continue;
      if (inSlot(u, v, 1.6 * G)) continue;
      if (NODES.some((n) => Math.hypot(n.u - u, n.v - v) < 2.3 * G)) continue;
      const sx = rnd() < 0.5 ? 1 : -1;
      const sy = rnd() < 0.5 ? 1 : -1;
      const first = rnd() < 0.5;
      const route: Pt[] = first ? [[u - 2 * G * sx, v - G * sy], [u - 2 * G * sx, v], [u, v]] : [[u - G * sx, v - 2 * G * sy], [u, v - 2 * G * sy], [u, v]];
      if (route.some((p) => inSlot(p[0], p[1], 0.8 * G))) continue;
      NODES.push({ u, v, du: 0, dv: 0, dur: 0, wait: 0, at: 1.7 + rnd() * 1.4, lost: rnd() < LOST_SHARE });
    }
  }

  /* ---- one frame: t is seconds on the page clock; scan false leaves the scan out (the still frame) ---- */
  function draw(t: number, scan = true) {
    const c = ctx!;
    const ti = t * K; // build-in clock
    c.setTransform(dpr * unit, 0, 0, dpr * unit, 0, 0);
    c.fillStyle = BG;
    c.fillRect(0, 0, W, H);
    const span = Math.ceil(Math.max(W, H) / G) + 4;

    // 1. the iso grid ripples open from the centre; the slot is a hole in it: no grid where the layer should be
    const hh = L / 2;
    const SV = [P(-hh, hh), P(-hh, -hh), P(hh, -hh), P(hh, hh)];
    c.save();
    c.beginPath();
    c.rect(0, 0, W, H);
    SV.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])));
    c.closePath();
    c.clip('evenodd');
    for (let k = -span; k <= span; k++) {
      const d = Math.abs(k) * 0.045;
      const gp = eo(seg(ti, 0.1 + d, 1.5 + d));
      if (gp <= 0) continue;
      const len = (span + 2) * G * gp;
      line(P(k * G, 0), P(k * G, len), GRID_A);
      line(P(k * G, 0), P(k * G, -len), GRID_A);
      line(P(0, k * G), P(len, k * G), GRID_A);
      line(P(0, k * G), P(-len, k * G), GRID_A);
    }
    c.restore();
    // lattice marks pop in by distance from the centre; inside the slot there are none: the data is missing there
    for (let a = -span; a <= span; a++) {
      for (let b = -span; b <= span; b++) {
        const u = a * G;
        const v = b * G;
        if (inSlot(u, v, -1)) continue;
        const at = 0.5 + Math.max(Math.abs(a), Math.abs(b)) * 0.055;
        if (ti < at) continue;
        const [x, y] = P(u, v);
        if (x < -4 || x > W + 4 || y < -4 || y > H + 4) continue;
        const r = 1.5 * eo(seg(ti, at, at + 0.25));
        c.fillStyle = INK;
        c.globalAlpha = MARK_A;
        c.fillRect(x - r, y - 0.5, 2 * r, 1);
        c.fillRect(x - 0.5, y - r, 1, 2 * r);
        c.globalAlpha = 1;
      }
    }
    // main axes run in from the centre, and stop at the slot: nothing to cross
    const ap = eo(seg(ti, 0.2, 1.7));
    const R = (span + 2) * G;
    const h = L / 2;
    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([du, dv]) => line(P(du * h, dv * h), P(du * R, dv * R), AXIS_A, 1, null, ap));

    // 2. the empty slot: the dashed outline grows out of its 4 corners; the corner marks are solid
    const sp = eo(seg(ti, 0.8, 1.5));
    const V = [P(-h, h), P(-h, -h), P(h, -h), P(h, h)];
    for (let k = 0; k < 4; k++) {
      const a = V[k];
      const n = V[(k + 1) % 4];
      const b = V[(k + 3) % 4];
      line(a, [(a[0] + n[0]) / 2, (a[1] + n[1]) / 2], 0.7, 1, [3, 4], sp);
      line(a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], 0.7, 1, [3, 4], sp);
    }
    const cm = eo(seg(ti, 1.2, 1.6)) * 22 * S;
    [[-1, 1], [-1, -1], [1, -1], [1, 1]].forEach(([su, sv]) => {
      const cu = su * h;
      const cvv = sv * h;
      line(P(cu, cvv), P(cu - su * cm, cvv), 1, 1.5);
      line(P(cu, cvv), P(cu, cvv - sv * cm), 1, 1.5);
    });

    // 3. the scan: a level line runs down the empty slot, then back up, then down again, without a pause, and
    //    finds nothing. It is clipped to the slot, so its length follows the diamond.
    if (scan && ti > 2.2) {
      const q = (t - 2.2 / K) / SCAN_LEG;
      const k = Math.floor(q);
      const f = eio(q - k);
      const d = k % 2 ? 1 - f : f; // 0 = top corner, 1 = bottom corner
      const top = P(-h, -h)[1];
      const bot = P(h, h)[1];
      const y = top + (bot - top) * d;
      const cx = O.x;
      const reach = P(h, -h)[0] - O.x;
      const half = (1 - Math.abs(y - O.y) / ((bot - top) / 2)) * reach;
      const dir = k % 2 ? -1 : 1;
      line([cx - half, y], [cx + half, y], 0.8);
      for (let n = 1; n <= 4; n++) {
        // a short fading wake behind it
        const yy = y - dir * n * 5 * S;
        const hw = (1 - Math.abs(yy - O.y) / ((bot - top) / 2)) * reach;
        if (hw > 0) line([cx - hw, yy], [cx + hw, yy], 0.14 * (1 - n / 5));
      }
      if (half > 2) {
        // heads ride the slot's edges
        c.fillStyle = INK;
        c.fillRect(cx - half - 2, y - 2, 4, 4);
        c.fillRect(cx + half - 2, y - 2, 4, 4);
      }
    }

    // 4. nodes: each one grows from its grid dot where it sits (no travel in), then steps along the grid;
    //    the lost ones carry an x
    NODES.forEach((n) => {
      if (ti < n.at) return;
      const g = eo(seg(ti, n.at, n.at + 0.5));
      const u = n.u + n.du;
      const v = n.v + n.dv;
      if (g < 1) {
        const s = (2 + 12 * g) * S;
        poly(isoSq(u, v, s), 1 - g, true);
        poly(isoSq(u, v, s), Math.min(1, g * 3));
        return;
      }
      poly(isoSq(u, v, 14 * S), 1);
      if (n.lost) {
        cross(u, v, 4.5 * S, 1);
        poly(isoSq(u, v, 20 * S), 0.35, false, [2, 3]);
      }
    });
  }

  /* ---- ambient: nodes step one grid cell at a time, within 2 cells of home (the hero's loop) ---- */
  function ambient(now: number, t: number) {
    NODES.forEach((n) => {
      if (t * K < n.at + 0.5) return; // steps start once it has appeared
      if (!n.wait) n.wait = now + Math.random() * 400;
      if (!n.dur) {
        if (now > n.wait) {
          const dir = [[1, 0], [-1, 0], [0, 1], [0, -1]][(Math.random() * 4) | 0];
          const to: Pt = [n.du + dir[0] * G, n.dv + dir[1] * G];
          const ru = n.u + to[0];
          const rv = n.v + to[1];
          if (Math.abs(to[0]) > 2 * G || Math.abs(to[1]) > 2 * G || inSlot(ru, rv, 1.2 * G)) {
            n.wait = now + 300;
            return;
          }
          n.from = [n.du, n.dv];
          n.to = to;
          n.t0 = now;
          n.dur = 700;
        }
        return;
      }
      const p = eio(clamp((now - (n.t0 as number)) / n.dur));
      const from = n.from as Pt;
      const to = n.to as Pt;
      n.du = from[0] + (to[0] - from[0]) * p;
      n.dv = from[1] + (to[1] - from[1]) * p;
      if (p >= 1) {
        n.dur = 0;
        n.wait = now + 900 + Math.random() * 2600;
      }
    });
  }

  /* ---- the loop: one steady clock, nothing changes speed mid-way; it stops while the tab is hidden ---- */
  let vt = 0;
  let last: number | null = null;
  let raf = 0;
  let live = false;
  const frame = (now: number) => {
    if (last === null) last = now;
    vt += (now - last) / 1000;
    last = now;
    // the steps run on the page clock (vt), not the browser's, so a hidden tab does not make a node jump to the end of its step
    ambient(vt * 1000, vt);
    draw(vt);
    raf = requestAnimationFrame(frame);
  };
  const play = () => {
    if (live || reduce) return;
    live = true;
    last = null;
    raf = requestAnimationFrame(frame);
  };
  const stop = () => {
    live = false;
    cancelAnimationFrame(raf);
  };

  fit();
  makeNodes();
  if (reduce) draw(STILL_T, false);

  // a new size: fit the canvas again and place the nodes again (seeded, so the same layout for the same size)
  new ResizeObserver(() => {
    fit();
    makeNodes();
    if (reduce) draw(STILL_T, false);
    else if (!live) draw(vt);
  }).observe(stage);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
    else if (started) play();
  });

  // the build starts once the fonts are in and the pixel blocks of a page change have opened
  let started = false;
  void (async () => {
    await document.fonts.ready;
    const pt = (window as unknown as { __ptWait?: Promise<void> }).__ptWait;
    if (pt) await Promise.race([pt, new Promise((done) => setTimeout(done, 6000))]);
    started = true;
    if (!document.hidden) play();
  })();

  if (import.meta.env.DEV) {
    (window as unknown as { __nf?: unknown }).__nf = {
      seek(t: number) {
        stop();
        started = false;
        vt = t;
        draw(t);
      },
      play() {
        started = true;
        play();
      },
    };
  }
}
