// @ts-nocheck
/*
  How it works: scroll-driven canvas scene.
  Scene maths ported unchanged from the Claude chat demo (howitworks-scroll-demo.html).
  Changes: background colour follows the page token (ink #1E1E1E), the canvas fills its CSS box and
  is re-rendered at that size, in design pixels (see fit()), and the DOM wiring (step list, readouts, footer) is new.
*/
export function initHowItWorks(root) {
const SCENE = {"pts": [[146, 137], [1014, 165], [160, 529], [440, 109], [216, 459], [804, 137], [1042, 459], [272, 277], [314, 557], [384, 165], [230, 571], [160, 627], [874, 403], [384, 697], [944, 375], [188, 753], [1056, 585], [944, 599], [902, 697], [748, 669], [678, 95], [160, 263], [1042, 319], [300, 459], [468, 669], [566, 81], [286, 697], [62, 585], [272, 179], [930, 487], [608, 151], [664, 739], [398, 795], [902, 249], [62, 501], [776, 739], [76, 795], [1000, 529], [160, 361], [860, 571]], "tgt": [1, 4, 13, 19, 22, 28, 37, 3, 5, 2, 9, 14, 18], "restricted": 3, "edges": [[2, 4], [1, 5], [9, 28], [18, 19], [3, 9], [14, 22], [3, 28], [18, 37], [14, 37], [1, 22]], "wire": {"28": [[279, 186], [279, 260], [345, 260]], "4": [[223, 466], [223, 456], [345, 456]], "2": [[167, 536], [167, 540], [345, 540]], "1": [[1021, 172], [1021, 260], [793, 260]], "22": [[1049, 326], [1049, 316], [793, 316]], "14": [[951, 382], [951, 372], [793, 372]], "37": [[1007, 536], [1007, 540], [793, 540]], "18": [[909, 704], [909, 596], [793, 596]], "9": [[391, 172], [401, 172], [401, 204]], "3": [[447, 116], [457, 116], [457, 204]], "5": [[811, 144], [737, 144], [737, 204]], "13": [[391, 704], [401, 704], [401, 652]], "19": [[755, 676], [737, 676], [737, 652]]}, "gate": {"28": [[279, 186], [279, 260], [359, 260]], "4": [[223, 466], [223, 456], [359, 456]], "2": [[167, 536], [167, 540], [359, 540]], "1": [[1021, 172], [1021, 260], [779, 260]], "22": [[1049, 326], [1049, 316], [779, 316]], "14": [[951, 382], [951, 372], [779, 372]], "37": [[1007, 536], [1007, 540], [779, 540]], "18": [[909, 704], [909, 596], [779, 596]], "9": [[391, 172], [401, 172], [401, 218]], "3": [[447, 116], [457, 116], [457, 218]], "5": [[811, 144], [737, 144], [737, 218]], "13": [[391, 704], [401, 704], [401, 638]], "19": [[755, 676], [737, 676], [737, 638]]}, "chains": {"28": [[-8, -6], [-7, -6], [-6, -6]], "4": [[-8, 1], [-7, 1], [-6, 1]], "2": [[-8, 4], [-7, 4], [-6, 4], [-5, 4], [-4, 4]], "1": [[8, -6], [7, -6], [7, -5], [7, -4], [7, -3]], "22": [[8, -4]], "14": [[8, -2], [7, -2], [6, -2]], "37": [[8, 4], [7, 4], [6, 4], [5, 4]], "18": [[8, 6], [7, 6], [6, 6], [5, 6], [4, 6]], "9": [[-6, -8], [-6, -7]], "5": [[6, -8], [6, -7], [6, -6]], "13": [[-6, 8], [-6, 7], [-6, 6], [-6, 5]], "19": [[6, 8], [6, 7]]}, "rf": 1.4000000000000001};
// ---------- constants (match the static frames) ----------
// DW x DH is the Figma stage (1138x856, centre DCX, DCY). W, H, CX, CY are the live canvas in the
// same design pixels: fit() sets them from the real box, so the scene always fills its frame.
const DW = 1138, DH = 856, DCX = 569, DCY = 428, U = 14, M = 70, S = 14, C = 210, P = 28, KF = 6;
let W = DW, H = DH, CX = DCX, CY = DCY;
const C30 = Math.cos(Math.PI / 6);
const INK = [30, 30, 30], CREAM = [232, 230, 224], ORANGE = [226, 87, 43];
const cv = root.querySelector('canvas'), g = cv.getContext('2d');
let scale = 1;
function fit() {
  // The canvas fills its box. One design pixel is one page-scale pixel (rem / 10), so the
  // picture keeps its Figma size and a wider or taller box just shows more of the lattice.
  const d = Math.min(window.devicePixelRatio || 1, 2);
  const ds = parseFloat(getComputedStyle(document.documentElement).fontSize) / 10 || 1;
  const cw = cv.clientWidth || DW * ds, ch = cv.clientHeight || DH * ds;
  W = cw / ds; H = ch / ds;
  CX = Math.round(W / 2); CY = Math.round(H / 2);      // whole numbers keep the ruler ticks on the lattice
  scale = Math.min(Math.max(d * ds, 1), 3);
  cv.width = Math.round(W * scale); cv.height = Math.round(H * scale);
  g.setTransform(scale, 0, 0, scale, 0, 0);
}

// ---------- helpers ----------
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const eio = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;      // ease in-out cubic
const eout = t => 1 - Math.pow(1 - t, 3);
const back = t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
const stag = (t, k, n, span = .5) => clamp((t - (n > 1 ? k / (n - 1) : 0) * (1 - span)) / span);
const rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

let tau = 0;                     // 0 = flat 2D, 1 = isometric
function PJ(u, v, h = 0) {       // plane (u,v) at height h -> screen. Camera: rotate 45deg, squash Y (= isometric at tau 1)
  const a = Math.PI / 4 * tau, c = Math.cos(a), s = Math.sin(a);
  const ru = u * c - v * s, rv = u * s + v * c;
  const sx = lerp(1, Math.SQRT2 * C30, tau), sy = lerp(1, Math.SQRT1_2, tau);
  return [CX + ru * sx, CY + 96 * tau + rv * sy - h];
}
function quad(u, v, hw, h) { return [PJ(u - hw, v - hw, h), PJ(u + hw, v - hw, h), PJ(u + hw, v + hw, h), PJ(u - hw, v + hw, h)]; }
function poly(pts, fill, stroke, lw = 1) {
  g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath();
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); }
}
function seg(a, b, col, lw = 1, dash) {
  g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.strokeStyle = col; g.lineWidth = lw;
  g.setLineDash(dash || []); g.stroke(); g.setLineDash([]);
}
// partial polyline in plane coords, drawn from start for fraction f (f<0: from end, retracting toward start)
function partial(ptsUV, f, h = 0) {
  const L = []; let tot = 0;
  for (let i = 1; i < ptsUV.length; i++) { const d = Math.hypot(ptsUV[i][0] - ptsUV[i - 1][0], ptsUV[i][1] - ptsUV[i - 1][1]); L.push(d); tot += d; }
  let rem = f * tot; const out = [ptsUV[0]];
  for (let i = 1; i < ptsUV.length && rem > 0; i++) {
    const d = L[i - 1], k = Math.min(1, rem / d);
    out.push([lerp(ptsUV[i - 1][0], ptsUV[i][0], k), lerp(ptsUV[i - 1][1], ptsUV[i][1], k)]); rem -= d;
  }
  return out;
}
function pathPlane(ptsUV, col, lw = 1, dash, h = 0) {
  if (ptsUV.length < 2) return;
  g.beginPath(); ptsUV.forEach((p, i) => { const s = PJ(p[0], p[1], h); i ? g.lineTo(s[0], s[1]) : g.moveTo(s[0], s[1]); });
  g.strokeStyle = col; g.lineWidth = lw; g.setLineDash(dash || []); g.stroke(); g.setLineDash([]);
}
function lAt(path, f) { // point at fraction along polyline (plane)
  const p = partial(path, f); return p[p.length - 1];
}

// ---------- scene data ----------
const pts = SCENE.pts.map(([x, y]) => [x + 7 - DCX, y + 7 - DCY]);          // box centres in plane coords
const N = pts.length, tgt = SCENE.tgt, R = SCENE.restricted;
const isT = new Set(tgt), linked = tgt.filter(t => t !== R);
const order0 = [...pts.keys()].sort((a, b) => Math.hypot(...pts[a]) - Math.hypot(...pts[b]));
const rank0 = new Map(order0.map((k, i) => [k, i]));
const wire = {}, gate = {}, chains = {};
for (const k in SCENE.wire) wire[k] = SCENE.wire[k].map(([x, y]) => [x - DCX, y - DCY]);
for (const k in SCENE.gate) gate[k] = SCENE.gate[k].map(([x, y]) => [x - DCX, y - DCY]);
for (const k in SCENE.chains) chains[k] = SCENE.chains[k].map(([i, j]) => [i * P, j * P]);
const chainKeys = Object.keys(chains).map(Number);

// layer slots 13 x 13, assign chain cells first (nearest free slot), then the rest to the nearest linked source
const slots = []; for (let j = -KF; j <= KF; j++) for (let i = -KF; i <= KF; i++) slots.push([i * P, j * P]);
const slotOwner = new Array(slots.length).fill(null);   // {kind:'chain', t, m} | {kind:'src', t}
const chainCells = [];  // {t, m, n}
chainKeys.forEach(t => chains[t].forEach((c, m) => chainCells.push({ t, m, n: chains[t].length, pos: c })));
chainCells.slice().sort((a, b) => Math.hypot(...a.pos) - Math.hypot(...b.pos)).forEach(cc => {
  let best = -1, bd = 1e9;
  slots.forEach((s, k) => { if (slotOwner[k]) return; const d = Math.hypot(s[0] - cc.pos[0], s[1] - cc.pos[1]); if (d < bd) { bd = d; best = k; } });
  slotOwner[best] = { kind: 'chain', cc }; cc.slot = best;
});
const srcCells = [];
slots.forEach((s, k) => {
  if (slotOwner[k]) return;
  let best = linked[0], bd = 1e9;
  linked.forEach(t => { const d = Math.hypot(s[0] - pts[t][0], s[1] - pts[t][1]); if (d < bd) { bd = d; best = t; } });
  const sc = { t: best, slot: k }; slotOwner[k] = { kind: 'src', sc }; srcCells.push(sc);
});
// stagger order per source: nearest slots leave first
const perSrc = {}; srcCells.forEach(sc => (perSrc[sc.t] = perSrc[sc.t] || []).push(sc));
Object.values(perSrc).forEach(list => {
  list.sort((a, b) => Math.hypot(slots[a.slot][0] - pts[a.t][0], slots[a.slot][1] - pts[a.t][1]) - Math.hypot(slots[b.slot][0] - pts[b.t][0], slots[b.slot][1] - pts[b.t][1]));
  list.forEach((sc, i) => { sc.i = i; sc.n = list.length; });
});
const edges = SCENE.edges;

// ---------- frame ----------
let p = 0;   // 0..5  (0 empty, 1 step1, 2 step2, 3 step3, 4 step4, 5 step5)
function segT(i) { return eio(clamp((p - i - .08) / .84)); }        // eased segment progress with short holds
function segR(i) { return clamp((p - i - .08) / .84); }              // raw (for staggering)

function draw() {
  const r0 = segR(0), r1 = segR(1), r2 = segR(2), r3 = segR(3), r4 = segR(4);
  const e0 = segT(0), e1 = segT(1), e2 = segT(2), e3 = segT(3), e4 = segT(4);
  tau = e4;
  g.clearRect(0, 0, W, H); g.fillStyle = rgba(INK, 1); g.fillRect(0, 0, W, H);

  // ===== ENVIRONMENT (lives on the ground plane, so it tilts with tau) =====
  const reveal = eout(r0) * 1250;
  const RG = 1120;
  for (let u = -RG; u <= RG; u += U) for (let v = -RG; v <= RG; v += U) {
    if (u % M === 0 && v % M === 0) continue;
    const d = Math.hypot(u, v); if (d > reveal) continue;
    const [x, y] = PJ(u, v); if (x < -2 || x > W + 2 || y < -2 || y > H + 2) continue;
    const sz = clamp((reveal - d) / 60);                // dots grow at the wave front
    g.fillStyle = rgba(CREAM, .09); g.fillRect(x, y, sz, sz);
  }
  const LG = 1400 * eout(r0);
  for (let k = -1400; k <= 1400; k += M) {
    seg(PJ(k, -LG), PJ(k, LG), rgba(CREAM, .04));
    seg(PJ(-LG, k), PJ(LG, k), rgba(CREAM, .04));
  }
  for (let u = -RG; u <= RG; u += M) for (let v = -RG; v <= RG; v += M) {
    const d = Math.hypot(u, v); if (d > reveal) continue;
    const a = 3 * clamp((reveal - d) / 80);
    const c = PJ(u, v); if (c[0] < -10 || c[0] > W + 10 || c[1] < -10 || c[1] > H + 10) continue;
    seg(PJ(u - a, v), PJ(u + a, v), rgba(CREAM, .22)); seg(PJ(u, v - a), PJ(u, v + a), rgba(CREAM, .22));
  }
  const LA = 1400 * eio(clamp(r0 * 1.4));
  seg(PJ(-LA, 0), PJ(LA, 0), rgba(CREAM, .12)); seg(PJ(0, -LA), PJ(0, LA), rgba(CREAM, .12));
  seg(PJ(-LA, -LA), PJ(LA, LA), rgba(CREAM, .07)); seg(PJ(-LA, LA), PJ(LA, -LA), rgba(CREAM, .07));

  // rulers (screen chrome): grow out from the centre in step 1, retract as the camera tilts
  const GX = CX % U, GY = CY % U, OX = CX % M, OY = CY % M;
  for (let x = GX; x <= W; x += U) {
    const k = Math.abs(x - CX) / CX, gr = eout(clamp((r0 * 1.3 - k * .5) / .5)) * (1 - eout(stag(r4, 1 - k, 2, .6)));
    const h = ((x - OX) % M === 0 ? 6 : 3) * gr; if (h <= 0) continue;
    seg([x + .5, 0], [x + .5, h], rgba(CREAM, .35)); seg([x + .5, H], [x + .5, H - h], rgba(CREAM, .35));
  }
  for (let y = GY; y <= H; y += U) {
    const k = Math.abs(y - CY) / CY, gr = eout(clamp((r0 * 1.3 - k * .5) / .5)) * (1 - eout(stag(r4, 1 - k, 2, .6)));
    const h = ((y - OY) % M === 0 ? 6 : 3) * gr; if (h <= 0) continue;
    seg([0, y + .5], [h, y + .5], rgba(CREAM, .35)); seg([W, y + .5], [W - h, y + .5], rgba(CREAM, .35));
  }

  // ===== STEP 2 GRAPH EDGES (draw a->b, then retract in step 3) =====
  edges.forEach(([a, b], k) => {
    const grow = eio(stag(r1, k, edges.length, .5)), shrink = eio(stag(r2, k, edges.length, .4));
    const f = grow * (1 - shrink); if (f <= 0) return;
    const A = pts[a], B = pts[b];
    const end = [lerp(A[0], B[0], f), lerp(A[1], B[1], f)];
    const col = (a === R || b === R) ? ORANGE : CREAM;
    seg(PJ(...A), PJ(...end), rgba(col, .3), 1, [2, 4]);
  });

  // ===== STEP 3 WIRES (draw source -> field, retract in step 4) =====
  const wireF = {};
  tgt.forEach((t, k) => {
    const grow = eio(stag(r2, k, tgt.length, .45)), shrink = eio(stag(r3, k, tgt.length, .45));
    wireF[t] = grow;
    const path = t === R ? gate[t] : wire[t]; if (!path) return;
    const f = grow * (1 - shrink); if (f <= 0) return;
    // retract back toward the source
    pathPlane(partial(path, f), t === R ? rgba(ORANGE, .9) : rgba(CREAM, .18), 1, t === R ? [2, 4] : null);
  });

  // ===== SOURCES (ground plane) =====
  pts.forEach(([u0, v0], i) => {
    const pop = back(clamp((r0 * 1.6 - rank0.get(i) / N * .9) / .35));
    if (pop <= 0) return;
    const fEnd = i === R ? SCENE.rf : 1.3, f = lerp(1, fEnd, e4);
    const u = u0 * f, v = v0 * f;
    const T = isT.has(i), red = i === R;
    const col = red ? mix(CREAM, ORANGE, e1) : CREAM;
    let a0 = i % 3 ? .75 : .42;
    let a = T ? lerp(a0, 1, e1) : lerp(a0, .2, e1);
    if (T && !red) a = lerp(a, .45, e3);
    if (!red) a = lerp(a, .3, e4);
    const hw = 7 * pop;
    poly(quad(u, v, hw - .5, 0), rgba(INK, 1), rgba(col, a));
    if (T) {   // core: grows in step 2, drains out in step 4 (its data has moved into the layer)
      const core = 3 * back(clamp(e1 * 1.05)) * (red ? 1 : 1 - e3);
      if (core > .05) poly(quad(u, v, core, 0), rgba(col, 1));
      // reticle: four corners converge + unrotate in step 2; non-restricted collapse into the box in step 3
      const conv = eout(clamp(r1 * 1.4 - .1));
      const col2 = red ? 0 : eio(stag(r2, tgt.indexOf(i), tgt.length, .5));
      const off = lerp(lerp(26, 13, conv), 7, col2), arm = 5 * conv * (1 - col2);
      const rot = (1 - conv) * Math.PI / 4;
      if (arm > .05) [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sy]) => {
        const cu = sx * off, cv_ = sy * off;
        const r = (du, dv) => { const c = Math.cos(rot), s = Math.sin(rot); return [u + du * c - dv * s, v + du * s + dv * c]; };
        const A = r(cu - sx * arm, cv_), B = r(cu, cv_), Cc = r(cu, cv_ - sy * arm);
        g.beginPath(); const pa = PJ(...A), pb = PJ(...B), pc = PJ(...Cc);
        g.moveTo(...pa); g.lineTo(...pb); g.lineTo(...pc); g.strokeStyle = rgba(col, 1); g.lineWidth = 2; g.stroke();
      });
    }
  });

  // ===== FIELD / LAYERS =====
  const NL = 4, GAP = 64;
  const h0 = 192 * e4;
  // copies peel off the top layer and settle below it
  const copyH = k => lerp(h0, (NL - 1 - k) * GAP * e4, eio(stag(r4, k - 1, NL - 1, .6)));
  for (let k = NL - 1; k >= 1; k--) {
    if (e4 <= 0) break;
    const h = copyH(k), sep = h0 - h; if (sep < .5) continue;
    const fa = clamp(sep / (k * GAP));
    poly(quad(0, 0, C, h), rgba(INK, 1), rgba(CREAM, (.35 - .07 * k) * fa + .7 * (1 - fa)));
    slots.forEach(([su, sv]) => poly(quad(su, sv, 3, h), rgba(CREAM, lerp(1, .55 - .14 * k, fa))));
  }
  // rails between the stacked corners
  if (e4 > 0) [[-C, -C], [C, -C], [C, C], [-C, C]].forEach(([cu, cv_]) => {
    seg(PJ(cu, cv_, h0), PJ(cu, cv_, copyH(NL - 1)), rgba(CREAM, .25), 1, [2, 4]);
  });

  // top layer frame: dashed perimeter draws in (step 1) -> solid (step 3)
  const fill = e2;
  const per = [[-C, -C], [C, -C], [C, C], [-C, C], [-C, -C]];
  if (fill > 0) poly(quad(0, 0, C, h0), rgba(INK, fill));
  const fd = eio(clamp(r0 * 1.5 - .35));
  if (fd > 0) {
    const fp = partial(per, fd);
    const alpha = lerp(.14, .7, e2), gap = 4 * (1 - e2);
    pathPlane(fp, rgba(CREAM, alpha), 1, gap > .05 ? [2, gap] : null, h0);
  }
  // outer corner brackets of the field (steps 1-4), retract as it becomes a layer
  const cb = eout(clamp(r0 * 1.5 - .5)) * (1 - eio(clamp(r4 * 1.6)));
  if (cb > 0) [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sy]) => {
    const x = sx * C, y = sy * C, a = 10 * cb;
    pathPlane([[x - sx * a, y], [x, y], [x, y - sy * a]], rgba(CREAM, .5), 1, null, h0);
  });
  // inner corner ticks (step 3 on)
  const it = eout(clamp(r2 * 2)) * (1 - eio(clamp(r4 * 1.6)));
  if (it > 0) {
    const a = 6 * it;
    pathPlane([[-C + 16, C - 16 - a], [-C + 16, C - 16], [-C + 16 + a, C - 16]], rgba(CREAM, .6), 1, null, h0);
    pathPlane([[C - 16 - a, -C + 16], [C - 16, -C + 16], [C - 16, -C + 16 + a]], rgba(CREAM, .6), 1, null, h0);
  }
  // field lattice: radial wave from the centre in step 3
  const fr = eout(r2) * 260;
  if (fr > 0) for (let i = -7; i <= 7; i++) for (let j = -7; j <= 7; j++) {
    const d = Math.hypot(i * P, j * P); if (d > fr) continue;
    const s = clamp((fr - d) / 40), q = PJ(i * P, j * P, h0);
    g.fillStyle = rgba(CREAM, .25); g.fillRect(q[0], q[1], s, s);
  }
  // centre cross: grows in step 3, shrinks in step 4
  const cr = 6 * eout(clamp(r2 * 1.5)) * (1 - eio(clamp(r3 * 1.5)));
  if (cr > .2) { seg(PJ(-cr, 0, h0), PJ(cr, 0, h0), rgba(CREAM, .8)); seg(PJ(0, -cr, h0), PJ(0, cr, h0), rgba(CREAM, .8)); }

  // restricted gate mark
  if (gate[R]) {
    const gp = gate[R][gate[R].length - 1];
    const xs = back(clamp((wireF[R] - .9) * 10)) * (1 - eio(clamp(r3 * 1.4)));
    if (xs > 0) { const a = 4 * xs; seg(PJ(gp[0] - a, gp[1] - a), PJ(gp[0] + a, gp[1] + a), rgba(ORANGE, 1)); seg(PJ(gp[0] + a, gp[1] - a), PJ(gp[0] - a, gp[1] + a), rgba(ORANGE, 1)); }
  }

  // ===== CELLS =====
  function cell(u, v, h, scale, coreScale, alpha = 1) {
    if (scale <= 0) return;
    poly(quad(u, v, 6.5 * scale, h), rgba(INK, 1), rgba(CREAM, alpha));
    const c = 3 * coreScale; if (c > .05) poly(quad(u, v, c, h), rgba(CREAM, 1));
  }
  // chain cells: conveyor from the lane start, then (step 4) an L-shaped move into their slot
  chainKeys.forEach((t) => {
    const path = chains[t], n = path.length, k = tgt.indexOf(t);
    const cp = clamp((r2 - (k / tgt.length) * .45 - .3) / .45);
    path.forEach((_, m) => {
      const g8 = .1, loc = clamp((cp - (n - 1 - m) * g8) / Math.max(.2, 1 - (n - 1) * g8));
      if (loc <= 0) return;
      const idx = m * eio(loc), i0 = Math.floor(idx), fr_ = idx - i0;
      const A = path[i0], B = path[Math.min(n - 1, i0 + 1)];
      let u = lerp(A[0], B[0], fr_), v = lerp(A[1], B[1], fr_);
      const cc = chainCells.find(c => c.t === t && c.m === m);
      const mv = eio(stag(r3, cc.slot, slots.length, .55));
      const [su, sv] = slots[cc.slot];
      // L-shaped: first along u, then along v
      const a1 = clamp(mv * 2), a2 = clamp(mv * 2 - 1);
      u = lerp(u, su, a1); v = lerp(v, sv, a2);
      const sc = back(clamp(loc * 3));
      const core = m === 0 ? eio(clamp(mv * 1.5)) : 1;
      cell(u, v, h0, sc, core * sc, m === 0 ? lerp(.5, 1, mv) : 1);
    });
  });
  // source cells: emitted by each linked source and travel (L-shaped) into the remaining slots
  srcCells.forEach(sc => {
    const k = linked.indexOf(sc.t);
    const start = (k / linked.length) * .25 + (sc.i / sc.n) * .45;
    const loc = clamp((r3 - start) / .3);
    if (loc <= 0) return;
    const e = eio(loc), [su, sv] = slots[sc.slot], [pu, pv] = pts[sc.t];
    const u = lerp(pu, su, clamp(e * 2)), v = lerp(pv, sv, clamp(e * 2 - 1));
    const s = back(clamp(loc * 4));
    cell(u, v, h0, s, s);
  });

  // vignette
  const vg = g.createRadialGradient(W / 2, H / 2, .55 * .75 * W, W / 2, H / 2, .75 * W);
  vg.addColorStop(0, rgba(INK, 0)); vg.addColorStop(1, rgba(INK, .9));
  g.fillStyle = vg; g.fillRect(0, 0, W, H);
}

// ---------- DOM wiring ----------
const steps = JSON.parse(root.dataset.steps);
const q = (s) => root.querySelector(s);
const qa = (s) => [...root.querySelectorAll(s)];
const rows = qa('[data-step-row]');
const readouts = qa('[data-readout]');
let active = -1;

function applyStep(a) {
  active = a;
  const s = steps[a];
  q('[data-bind="intro"]').textContent = s.intro;
  readouts.forEach((el, i) => {
    el.querySelector('[data-bind="label"]').textContent = s.readouts[i][0];
    el.querySelector('[data-bind="value"]').textContent = s.readouts[i][1];
  });
  q('[data-bind="hud-title"]').textContent = s.hud[0];
  q('[data-bind="hud-start"]').textContent = s.hud[1];
  q('[data-bind="hud-end"]').textContent = s.hud[2];
  s.status.forEach((t, i) => { q('[data-bind="status-' + i + '"]').textContent = t; });
  q('[data-bind="title"]').textContent = s.title;
  rows.forEach((row, i) => {
    const state = i < a ? 'done' : i === a ? 'active' : 'queued';
    row.dataset.state = state;
    row.querySelector('[data-bind="row-status"]').textContent =
      state === 'done' ? 'Done' : state === 'active' ? 'Active' : 'Queued';
  });
  root.dataset.step = String(a + 1);
}

// ---------- scroll ----------
function onScroll() {
  const r = root.getBoundingClientRect();
  const max = r.height - window.innerHeight;
  const s = max > 0 ? clamp(-r.top / max) : 0;
  p = s * 5.2;                                    // small hold at the very end
  const a = clamp(Math.round(p - .5), 0, 4);
  if (a !== active) applyStep(a);
  draw();
}
let raf = 0;
addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(onScroll); }, { passive: true });
new ResizeObserver(() => { fit(); onScroll(); }).observe(cv);
fit();
onScroll();

// dev helper: window.__howSetP(2.5) jumps the scene to a given progress
if (import.meta.env && import.meta.env.DEV) window.__howSetP = (v) => { p = v; applyStep(clamp(Math.round(p - .5), 0, 4)); draw(); };
}
