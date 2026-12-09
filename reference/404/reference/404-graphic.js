/* strata 404: the hero's field with no layer in it. The slot where the layer should be is empty, and the field shows the error:
   1. the slot: a dashed outline (grown from its 4 corners, like the hero planes) with solid corner marks
   2. a level scan line runs down the empty slot and back up, again and again, and finds nothing
   3. a few nodes are lost: hollow, with an × inside, still drifting
   Everything else is the hero: iso grid that ripples open, lattice marks, nodes that grow from a grid dot (in place, no travel in) and step along the grid. */
const INK = '#E8E6E0', BG = '#1E1E1E';   // dark version: graphic in cream on ink
const GRID_A = .06, MARK_A = .3, AXIS_A = .16;   // background lines, quiet (Mai's reference)
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const eo = t => 1 - Math.pow(1 - t, 3), eio = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const seg = (t, a, b) => clamp((t - a) / (b - a));
const cv = document.getElementById('g'), ctx = cv.getContext('2d');
let W = 0, H = 0, dpr = 1, O = { x: 0, y: 0 };
function fit() {
  dpr = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight;
  cv.width = W * dpr; cv.height = H * dpr; O = { x: W / 2, y: H / 2 };
}
addEventListener('resize', fit); fit();

/* ---- geometry (same as the hero) ---- */
const C30 = Math.cos(Math.PI / 6), S30 = .5, G = 57.735, L = 266;     // grid cell (100px wide diamonds), slot = the hero's plane size
const P = (u, v) => [O.x + (u - v) * C30, O.y + (u + v) * S30];
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function line(a, b, alpha = 1, w = 1, dash = null, prog = 1) {
  if (prog <= 0) return;
  ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = INK; ctx.lineWidth = w; if (dash) ctx.setLineDash(dash);
  ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(a[0] + (b[0] - a[0]) * prog, a[1] + (b[1] - a[1]) * prog); ctx.stroke(); ctx.restore();
}
function poly(pts, alpha = 1, fill = false, dash = null) {
  ctx.save(); ctx.globalAlpha = alpha; ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath();
  if (fill) { ctx.fillStyle = INK; ctx.fill(); } else { ctx.strokeStyle = INK; ctx.lineWidth = 1; if (dash) ctx.setLineDash(dash); ctx.stroke(); } ctx.restore();
}
const isoSq = (u, v, s) => [P(u - s / 2, v - s / 2), P(u + s / 2, v - s / 2), P(u + s / 2, v + s / 2), P(u - s / 2, v + s / 2)];
function cross(u, v, s, alpha = 1) {            // an × lying in the plane
  line(P(u - s, v - s), P(u + s, v + s), alpha); line(P(u - s, v + s), P(u + s, v - s), alpha);
}
const inSlot = (u, v, m = 0) => Math.abs(u) < L / 2 + m && Math.abs(v) < L / 2 + m;

/* ---- route helpers (same as the hero) ---- */
function mkRoute(pts) { const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return { pts, cum, len: cum[cum.length - 1] }; }
function routeAt(r, q) { const d = q * r.len; for (let i = 1; i < r.pts.length; i++) if (d <= r.cum[i]) { const f = (d - r.cum[i - 1]) / (r.cum[i] - r.cum[i - 1] || 1); return [r.pts[i - 1][0] + (r.pts[i][0] - r.pts[i - 1][0]) * f, r.pts[i - 1][1] + (r.pts[i][1] - r.pts[i - 1][1]) * f]; } return r.pts[r.pts.length - 1]; }
function partial(r, a, b) {                     // the route between fractions a and b, as plane points
  const pts = [routeAt(r, a)]; r.pts.forEach((p, i) => { const q = r.cum[i] / r.len; if (q > a && q < b) pts.push(p); }); pts.push(routeAt(r, b)); return pts;
}
function polyline(pts, alpha, dash) { ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = INK; if (dash) ctx.setLineDash(dash); ctx.beginPath(); pts.forEach((q, i) => { const [x, y] = P(q[0], q[1]); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.stroke(); ctx.restore(); }

/* ---- nodes: placed on lattice points around the empty slot ---- */
let NODES = [];
function makeNodes() {
  seed = 7; NODES = [];
  for (let i = 0; i < 6000 && NODES.length < 46; i++) {
    const a = Math.round((rnd() - .5) * 34), b = Math.round((rnd() - .5) * 34), u = a * G, v = b * G, x = (u - v) * C30, y = (u + v) * S30;
    if (Math.abs(x) > W / 2 - 30 || Math.abs(y) > H / 2 - 30) continue;
    if (inSlot(u, v, 1.6 * G)) continue;
    if (NODES.some(n => Math.hypot(n.u - u, n.v - v) < 2.3 * G)) continue;
    const sx = rnd() < .5 ? 1 : -1, sy = rnd() < .5 ? 1 : -1, first = rnd() < .5;
    const pts = first ? [[u - 2 * G * sx, v - G * sy], [u - 2 * G * sx, v], [u, v]] : [[u - G * sx, v - 2 * G * sy], [u, v - 2 * G * sy], [u, v]];
    if (pts.some(p => inSlot(p[0], p[1], .8 * G))) continue;
    NODES.push({ u, v, du: 0, dv: 0, dur: 0, wait: 0, at: 1.7 + rnd() * 1.4, route: mkRoute(pts), lost: rnd() < .14 });
  }
}
makeNodes();

/* ---- error events (time-based, in seconds of the page clock) ---- */

/* ---- one frame ---- */
const K = 1.5;                                     // the build-in runs 1.5× faster: its timings are written at 1× and divided by K
function draw(t) {
  const ti = t * K;                                // build-in clock
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H);
  const span = Math.ceil(Math.max(W, H) / G) + 4;
  // 1. iso grid ripples open from the centre (the hero's build); the slot is a hole in it: no grid where the layer should be
  const hh = L / 2, SV = [P(-hh, hh), P(-hh, -hh), P(hh, -hh), P(hh, hh)];
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); SV.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); ctx.clip('evenodd');
  for (let k = -span; k <= span; k++) {
    const d = Math.abs(k) * .045, gp = eo(seg(ti, .1 + d, 1.5 + d)); if (gp <= 0) continue;
    const len = (span + 2) * G * gp;
    line(P(k * G, 0), P(k * G, len), GRID_A); line(P(k * G, 0), P(k * G, -len), GRID_A);
    line(P(0, k * G), P(len, k * G), GRID_A); line(P(0, k * G), P(-len, k * G), GRID_A);
  }
  ctx.restore();
  // lattice marks pop in by distance from the centre; inside the slot there are none: the data is missing there
  for (let a = -span; a <= span; a++) for (let b = -span; b <= span; b++) {
    const u = a * G, v = b * G; if (inSlot(u, v, -1)) continue;
    const at = .5 + Math.max(Math.abs(a), Math.abs(b)) * .055; if (ti < at) continue;
    const [x, y] = P(u, v); if (x < -4 || x > W + 4 || y < -4 || y > H + 4) continue;
    const r = 1.5 * eo(seg(ti, at, at + .25));
    ctx.fillStyle = INK; ctx.globalAlpha = MARK_A; ctx.fillRect(x - r, y - .5, 2 * r, 1); ctx.fillRect(x - .5, y - r, 1, 2 * r); ctx.globalAlpha = 1;
  }
  // main axes run in from the centre, and stop at the slot: nothing to cross
  const ap = eo(seg(ti, .2, 1.7)), R = (span + 2) * G, h = L / 2;
  [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([du, dv]) => line(P(du * h, dv * h), P(du * R, dv * R), AXIS_A, 1, null, ap));

  // 2. the empty slot: dashed outline grows out of its 4 corners; corner marks solid
  const sp = eo(seg(ti, .8, 1.5)), V = [P(-h, h), P(-h, -h), P(h, -h), P(h, h)];
  for (let k = 0; k < 4; k++) {
    const a = V[k], n = V[(k + 1) % 4], b = V[(k + 3) % 4];
    line(a, [(a[0] + n[0]) / 2, (a[1] + n[1]) / 2], .7, 1, [3, 4], sp); line(a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], .7, 1, [3, 4], sp);
  }
  const cm = eo(seg(ti, 1.2, 1.6)) * 22;
  [[-1, 1], [-1, -1], [1, -1], [1, 1]].forEach(([su, sv]) => {
    const cu = su * h, cv_ = sv * h;
    line(P(cu, cv_), P(cu - su * cm, cv_), 1, 1.5); line(P(cu, cv_), P(cu, cv_ - sv * cm), 1, 1.5);
  });

  // 3. the scan: a level line runs down the empty slot, then back up, then down again, without a pause, and finds nothing.
  //    It is clipped to the slot, so its length follows the diamond.
  if (ti > 2.2) {
    const leg = 2.2, q = (t - 2.2 / K) / leg, k = Math.floor(q), f = eio(q - k), d = k % 2 ? 1 - f : f;   // 0 = top corner, 1 = bottom corner
    const top = P(-h, -h)[1], bot = P(h, h)[1], y = top + (bot - top) * d, cx = O.x, half = (W, (1 - Math.abs(y - O.y) / ((bot - top) / 2)) * (P(h, -h)[0] - O.x));
    const dir = k % 2 ? -1 : 1;
    line([cx - half, y], [cx + half, y], .8);
    for (let n = 1; n <= 4; n++) {                                     // a short fading wake behind it
      const yy = y - dir * n * 5, hw = (1 - Math.abs(yy - O.y) / ((bot - top) / 2)) * (P(h, -h)[0] - O.x);
      if (hw > 0) line([cx - hw, yy], [cx + hw, yy], .14 * (1 - n / 5));
    }
    if (half > 2) { ctx.fillStyle = INK; ctx.fillRect(cx - half - 2, y - 2, 4, 4); ctx.fillRect(cx + half - 2, y - 2, 4, 4); }   // heads ride the slot's edges
  }

  // 4. nodes: grow from a grid dot, travel in, then step along the grid (the hero's ambient); lost ones carry an ×
  NODES.forEach(n => {
    if (ti < n.at) return;
    // on load a node only appears where it sits (it grows out of its grid dot); no travel in. Then it steps along the grid.
    const g = eo(seg(ti, n.at, n.at + .5)), u = n.u + n.du, v = n.v + n.dv;
    if (g < 1) { const s = 2 + 12 * g; poly(isoSq(u, v, s), 1 - g, true); poly(isoSq(u, v, s), Math.min(1, g * 3)); return; }
    poly(isoSq(u, v, 14), 1);
    if (n.lost) { cross(u, v, 4.5, 1); poly(isoSq(u, v, 20), .35, false, [2, 3]); }
  });


}

/* ---- ambient: nodes step one grid cell at a time, within 2 cells of home (the hero's loop) ---- */
function ambient(now, t) {
  NODES.forEach(n => {
    if (t * K < n.at + .5) return;                  // steps start once it has appeared
    if (!n.wait) n.wait = now + Math.random() * 400;
    if (!n.dur) {
      if (now > n.wait) {
        const dir = [[1, 0], [-1, 0], [0, 1], [0, -1]][(Math.random() * 4) | 0], to = [n.du + dir[0] * G, n.dv + dir[1] * G];
        const ru = n.u + to[0], rv = n.v + to[1];
        if (Math.abs(to[0]) > 2 * G || Math.abs(to[1]) > 2 * G || inSlot(ru, rv, 1.2 * G)) { n.wait = now + 300; return; }
        n.from = [n.du, n.dv]; n.to = to; n.t0 = now; n.dur = 700;
      }
      return;
    }
    const p = eio(clamp((now - n.t0) / n.dur));
    n.du = n.from[0] + (n.to[0] - n.from[0]) * p; n.dv = n.from[1] + (n.to[1] - n.from[1]) * p;
    if (p >= 1) { n.dur = 0; n.wait = now + 900 + Math.random() * 2600; }
  });
}

let vt = 0, last = null, SLOWK = 1;

function frame(now) {
  if (last === null) last = now; vt += (now - last) / 1000 / SLOWK; last = now;   // one steady clock: nothing changes speed mid-way
  if (reduce) { draw(3); return; }                       // reduced motion: one still frame, the slot and the field, no events
  ambient(now, vt); draw(vt); requestAnimationFrame(frame);
}
document.fonts.ready.then(() => requestAnimationFrame(frame));
addEventListener('resize', () => { makeNodes(); if (reduce) draw(3); });
document.getElementById('replay').onclick = () => { vt = 0; makeNodes(); };
document.getElementById('slow').onclick = e => { SLOWK = SLOWK === 1 ? 4 : 1; e.target.textContent = 'Slow ×4: ' + (SLOWK > 1 ? 'on' : 'off'); e.target.classList.toggle('on', SLOWK > 1); };
window.__t = () => vt;
