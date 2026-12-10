// @ts-nocheck
/*
  How it works: scroll-driven canvas scene.
  Scene maths ported unchanged from the Claude chat demo (howitworks-scroll-demo.html).
  Changes: background colour follows the page token (ink #1E1E1E), the canvas fills its CSS box and
  is re-rendered at that size, in design pixels (see fit()), and the DOM wiring (step list, readouts, footer) is new.

  Step 01 follows the Figma frame 606:10713 and the reference in reference/solution/ (the 40 node
  positions, the grid, rulers on the top and left, the frame, coordinates, labels, links). It draws in
  with the scroll through step 01 (solution-entrance.ts sets sol.E from onScroll below), from the last
  pixel of What we do to the end of --how-first. The story starts from the finished step 01 (p = P0)
  and scrolls on to step 05.

  Steps 02 to 05 follow the handoff reference, v2 (reference/howitworks/howitworks-reference.html,
  howitworks-spec.md): the camera is a real orthographic one (PJ), the step 02 edges run on the
  14px lattice, three more targets turn orange, the sources stay on the ground in step 05, and the
  scroll is 120vh per step (the 40vh hold at every step change is 0 since 2026-12-06, see HOLD, --how-dwell and SCRUB_EASE).
  Step 01 stays as built (the entrance).
  v2 adds stepMap (the scroll position PN becomes the motion position p), step 04 "Ask anything"
  (canvas part here, the two chat boxes in how-ask.ts) and the step cues (bracket pulse and label).
*/
import { sol } from './solution-state';
import { RULER_FRONT, rulerRadius } from './solution-util';
import { initSolutionEntrance } from './solution-entrance';
import { MAP_NODES, FRAME, drawMapExtras, nodeGrow } from './solution-map';
import { initStepTransition } from './step-transition';
import { initAsk, ASK_CELLS, BOX, chatPhase, chatLeft } from './how-ask';
import { isPhone, isTablet } from './viewport';
import { soon } from './defer';

/**
  The part at each end of a build segment where nothing moves, in p units (user, 2026-12-06: "the graphic almost freezes when
  it goes to the next step, keep it moving"). The reference has .08 at both ends, so at every change from one segment to the
  next the picture rested for .16 of a step (about 19vh). 0 joins the segments end to end. See segT and segR.
*/
const HOLD = 0;
/** where the story starts: step 01 complete, and the first segment of step 02 starts right there (the end hold, HOLD, comes off 1) */
const P0 = 1 - HOLD;

/*
  Variables from the handoff spec (reference/howitworks/howitworks-spec.md, section 6).
  The scroll length lives in HowItWorks.astro (--how-step: 120, --how-dwell: 0, --how-hold: dwell / 2, in vh) and is read from there.
*/
/** the radial darkening at the canvas edge: in the reference, not in Figma; it comes in with step 02 here */
const VIGNETTE = true;
/** besides the restricted target, this many more turn orange in step 02: 2 from the lower band (one left, one right), 1 from the upper half opposite the restricted one */
const ORANGE_LOWER = 2;
const ORANGE_UPPER = 1;
/** the seed that picks them, so every load is the same */
const ORANGE_SEED = 11;
/**
  Step cues (spec v2, section 5): at the start of steps 02 to 05 the frame's four corner brackets close in by 7px and open
  again over the first 7% of the step, and a small label above the frame's top left corner names the step. One flag, on.
*/
const CUES = true;
/** the four corner brackets of the frame closing in by 7px and opening again at the start of steps 02 to 05. Off since 2026-12-06 (user: the corners jerk at every new step); true brings it back. */
const CUE_PULSE = false;
/** the step's name above the frame's top left corner ("02  SET THE RULES"). Off since 2026-12-06 (user: take these texts out of the graphic); the footer title already names the step. true brings it back. */
const CUE_LABEL = false;
/** the first step (0-based) that gets the label. Step 01 is the Figma entrance, which has its own labels, so it gets none. */
const CUE_LABEL_FROM = 1;
/**
  How much of the reference's ease (cubic in-out) every build segment of steps 02 to 05 keeps, 0 to 1. The reference eases
  every segment, so the picture moves 3 times faster than the scroll in the middle of a segment and almost stands still at
  both ends: on a scroll that reads as "quiet, quiet, then everything at once" (user, 2026-12-06). At 0.5 the middle runs 2
  times faster and the ends keep half the speed. 1 is the reference exactly, 0 is a straight line (the picture follows the
  scroll one to one). 0.25 since 2026-12-06 (user: the graphic freezes between steps): the ends keep three quarters of the
  speed, so a segment hands over to the next one without a stop. The reference's holds at the ends of a segment are HOLD (0 now).
*/
const SCRUB_EASE = 0.25;
/**
  Step 03 ends with the wires drawing back and the cells flowing into the layer (the reference's segment 3). In the reference
  it runs the whole segment, but the step map ends step 03 at 77% of it, so the last cells had not started when the text
  changed and flew in during step 04 (user, 2026-12-06: "near the end of step 03 every node must already be in the layer").
  The wires and cells now run over the first NODES_DONE of the segment: every cell is in the layer at about 6% of a step
  before the end of step 03 (scroll position PN 2.94). The last 32% of the segment (cores draining, dimming) goes on moving.
  1 is the reference; a lower number finishes them earlier. The other things of the segment (cores draining, dimming) keep their time.
*/
const NODES_DONE = 0.68;

export function initHowItWorks(root) {
const SCENE = {"pts": [[146, 137], [1014, 165], [160, 529], [440, 109], [216, 459], [804, 137], [1042, 459], [272, 277], [314, 557], [384, 165], [230, 571], [160, 627], [874, 403], [384, 697], [944, 375], [188, 753], [1056, 585], [944, 599], [902, 697], [748, 669], [678, 95], [160, 263], [1042, 319], [300, 459], [468, 669], [566, 81], [286, 697], [62, 585], [272, 179], [930, 487], [608, 151], [664, 739], [398, 795], [902, 249], [62, 501], [776, 739], [76, 795], [1000, 529], [160, 361], [860, 571]], "tgt": [1, 4, 13, 19, 22, 28, 37, 3, 5, 2, 9, 14, 18], "restricted": 3, "edges": [[2, 4], [1, 5], [9, 28], [18, 19], [3, 9], [14, 22], [3, 28], [18, 37], [14, 37], [1, 22]], "wire": {"28": [[279, 186], [279, 260], [345, 260]], "4": [[223, 466], [223, 456], [345, 456]], "2": [[167, 536], [167, 540], [345, 540]], "1": [[1021, 172], [1021, 260], [793, 260]], "22": [[1049, 326], [1049, 316], [793, 316]], "14": [[951, 382], [951, 372], [793, 372]], "37": [[1007, 536], [1007, 540], [793, 540]], "18": [[909, 704], [909, 596], [793, 596]], "9": [[391, 172], [401, 172], [401, 204]], "3": [[447, 116], [457, 116], [457, 204]], "5": [[811, 144], [737, 144], [737, 204]], "13": [[391, 704], [401, 704], [401, 652]], "19": [[755, 676], [737, 676], [737, 652]]}, "gate": {"28": [[279, 186], [279, 260], [359, 260]], "4": [[223, 466], [223, 456], [359, 456]], "2": [[167, 536], [167, 540], [359, 540]], "1": [[1021, 172], [1021, 260], [779, 260]], "22": [[1049, 326], [1049, 316], [779, 316]], "14": [[951, 382], [951, 372], [779, 372]], "37": [[1007, 536], [1007, 540], [779, 540]], "18": [[909, 704], [909, 596], [779, 596]], "9": [[391, 172], [401, 172], [401, 218]], "3": [[447, 116], [457, 116], [457, 218]], "5": [[811, 144], [737, 144], [737, 218]], "13": [[391, 704], [401, 704], [401, 638]], "19": [[755, 676], [737, 676], [737, 638]]}, "chains": {"28": [[-8, -6], [-7, -6], [-6, -6]], "4": [[-8, 1], [-7, 1], [-6, 1]], "2": [[-8, 4], [-7, 4], [-6, 4], [-5, 4], [-4, 4]], "1": [[8, -6], [7, -6], [7, -5], [7, -4], [7, -3]], "22": [[8, -4]], "14": [[8, -2], [7, -2], [6, -2]], "37": [[8, 4], [7, 4], [6, 4], [5, 4]], "18": [[8, 6], [7, 6], [6, 6], [5, 6], [4, 6]], "9": [[-6, -8], [-6, -7]], "5": [[6, -8], [6, -7], [6, -6]], "13": [[-6, 8], [-6, 7], [-6, 6], [-6, 5]], "19": [[6, 8], [6, 7]]}, "rf": 1.4000000000000001};
// ---------- constants (match the static frames) ----------
// DW x DH is the Figma stage (1138x856, centre DCX, DCY). W, H, CX, CY are the live canvas in the
// same design pixels: fit() sets them from the real box, so the scene always fills its frame.
const DW = 1138, DH = 856, DCX = 569, DCY = 428, U = 14, M = 70, S = 14, C = 210, P = 28, KF = 6;
let W = DW, H = DH, CX = DCX, CY = DCY;
// Figma's stage has no grid line near its top edge in step 01 (above y 78). A canvas taller than the stage
// has the whole grid up there: without it the top of a tablet's canvas had vertical lines only (user, 2026-12-09)
let TOPGAP = true;
const INK = [30, 30, 30], CREAM = [232, 230, 224], ORANGE = [226, 87, 43];
const cv = root.querySelector('.how__canvas'), g = cv.getContext('2d');
const ask = initAsk(root.querySelector('[data-ask]'));      // the two chat boxes of step 04 (DOM over the canvas)
let scale = 1, dsNow = 1;
function fit() {
  // The canvas fills its box. One design pixel is one page-scale pixel (rem / 10), so the
  // picture keeps its Figma size and a wider or taller box just shows more of the lattice.
  const d = Math.min(window.devicePixelRatio || 1, 2);
  const px = parseFloat(getComputedStyle(document.documentElement).fontSize) / 10 || 1;
  // Phone (Figma 677:27532): the whole stage scaled to the height of its box and cropped at the
  // sides (0.59 on the 393x852 frame), not below 0.42 on a short screen.
  // Tablet: the picture is 20% under the page scale, with more of the lattice around it (user, 2026-12-09).
  const ds = isPhone() ? Math.max((cv.clientHeight || DH * px) / DH, .42 * px) : isTablet() ? .8 * px : px;
  dsNow = ds;
  if (ask) ask.layout(ds);
  const cw = cv.clientWidth || DW * ds, ch = cv.clientHeight || DH * ds;
  W = cw / ds; H = ch / ds;
  CX = Math.round(W / 2); CY = Math.round(H / 2);      // whole numbers keep the ruler ticks on the lattice
  TOPGAP = H < DH + M;
  scale = Math.min(Math.max(d * ds, 1), 3);
  cv.width = Math.round(W * scale); cv.height = Math.round(H * scale);
  g.setTransform(scale, 0, 0, scale, 0, 0);
  // where the map origin is on the stage, for the entrance of The solution
  const sb = root.querySelector('.how__sticky').getBoundingClientRect(), cb = cv.getBoundingClientRect();
  sol.ds = ds; sol.ox = cb.left - sb.left + CX * ds; sol.oy = cb.top - sb.top + CY * ds; sol.ty = cb.top - sb.top;
  // the rulers' waves (solution-util.ts): the top ruler runs out of the middle, its longest reach is a far corner of the
  // top edge; the left ruler runs from the top down, its longest reach is the height of the map
  sol.rMax = Math.hypot(Math.max(CX, W - CX), CY) - CY;
  sol.rMaxV = H;
  buildPieces();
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
// the tablet's picture column is narrower than the finished stack of step 05: it ends a little smaller there
const ISO_FIT = isTablet() ? .76 : 1;
// The camera numbers for the current tau. They are the same for every point of a frame, and PJ runs
// thousands of times a frame, so they are worked out once when tau changes.
const cam = { tau: -1, c: 1, s: 0, z: 1, sin: 1, cos: 0 };
function camera() {
  if (cam.tau === tau) return cam;
  const a = Math.PI / 4 * tau;
  // a real orthographic camera: zoom z and elevation phi move together, from top-down (phi 90deg) to true isometric (phi 35.26deg).
  // The ground depth is squashed by sin(phi) and height shows by cos(phi), so at tau 0 height is invisible and at tau 1 everything is exactly isometric.
  const phi = lerp(Math.PI / 2, Math.asin(1 / Math.sqrt(3)), tau);
  cam.tau = tau; cam.c = Math.cos(a); cam.s = Math.sin(a); cam.z = lerp(1, Math.sqrt(1.5) * ISO_FIT, tau); cam.sin = Math.sin(phi); cam.cos = Math.cos(phi);
  return cam;
}
function PJ(u, v, h = 0) {       // plane (u,v) at height h -> screen. Camera: rotate 45deg, squash Y (= isometric at tau 1)
  const k = camera();
  const ru = u * k.c - v * k.s, rv = u * k.s + v * k.c;
  return [CX + ru * k.z, CY + 96 * tau + rv * k.z * k.sin - h * k.z * k.cos];
}
// the part of the ground plane that is on the screen (the screen corners taken back through the camera), with a margin in px
function groundWindow(margin) {
  const k = camera(), us = [], vs = [];
  for (const x of [-margin, W + margin]) for (const y of [-margin, H + margin]) {
    const ru = (x - CX) / k.z, rv = (y - CY - 96 * tau) / (k.z * k.sin);
    us.push(ru * k.c + rv * k.s); vs.push(rv * k.c - ru * k.s);
  }
  return { u0: Math.min(...us), u1: Math.max(...us), v0: Math.min(...vs), v1: Math.max(...vs) };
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
// Shapes of one colour are collected in a path and painted in one call: one call per tick, cross and
// layer cell was about 7,000 calls a frame, too slow to follow the scroll.
function addLine(path, a, b) { path.moveTo(a[0], a[1]); path.lineTo(b[0], b[1]); }
function addPoly(path, pts) { pts.forEach((p, i) => i ? path.lineTo(p[0], p[1]) : path.moveTo(p[0], p[1])); path.closePath(); }
function strokePath(path, col) { g.strokeStyle = col; g.lineWidth = 1; g.stroke(path); }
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

// ---------- step 01 pieces: grid, crosses, frame (rebuilt in fit()) ----------
// Each long line is cut into 70px pieces that grow away from the map origin, so the grid ripples
// out from the centre (spec section 3). Used while the entrance plays; at rest the scene draws
// the full lines, which look the same.
let PIECES = null;
function buildPieces() {
  const dO = (x, y) => Math.hypot(x - CX, y - CY);
  const lines = [], crosses = [], frame = [];
  const add = (ax, ay, bx, by, al) => {
    if (dO(bx, by) < dO(ax, ay)) [ax, ay, bx, by] = [bx, by, ax, ay];
    lines.push({ ax, ay, bx, by, al, t0: .02 + dO((ax + bx) / 2, (ay + by) / 2) * .0007 });
  };
  const xs = [], ys = [];
  for (let x = CX % M; x < W; x += M) xs.push(x);
  for (let y = CY % M; y < H; y += M) if (!TOPGAP || y >= CY - 350) ys.push(y);      // Figma has no line above y 78 (TOPGAP)
  xs.forEach(x => { for (let y = 0; y < H; y += M) add(x, y, x, Math.min(H, y + M), x === CX ? .14 : .05); });
  ys.forEach(y => { for (let x = 0; x < W; x += M) add(x, y, Math.min(W, x + M), y, y === CY ? .14 : .05); });
  // the two diagonals through the origin, top edge to bottom edge, in 12 pieces each
  [[CX - CY, 0, CX + H - CY, H], [CX + CY, 0, CX - (H - CY), H]].forEach(([x0, y0, x1, y1]) => {
    for (let i = 0; i < 12; i++) add(x0 + (x1 - x0) * i / 12, y0 + (y1 - y0) * i / 12, x0 + (x1 - x0) * (i + 1) / 12, y0 + (y1 - y0) * (i + 1) / 12, .07);
  });
  xs.forEach(x => ys.forEach(y => crosses.push({ x, y, t0: .1 + dO(x, y) * .0007 })));
  // the frame: four edges of six pieces, going round from the top left; `arc` keeps the dashes in step
  const fx0 = CX + FRAME.x0, fy0 = CY + FRAME.y0, fx1 = CX + FRAME.x1, fy1 = CY + FRAME.y1;
  const corners = [[fx0, fy0], [fx1, fy0], [fx1, fy1], [fx0, fy1]];
  let arc = 0;
  for (let k = 0; k < 4; k++) {
    const a = corners[k], b = corners[(k + 1) % 4], len = Math.hypot(b[0] - a[0], b[1] - a[1]) / 6;
    for (let i = 0; i < 6; i++) {
      const s = [a[0] + (b[0] - a[0]) * i / 6, a[1] + (b[1] - a[1]) * i / 6];
      frame.push({ ax: s[0], ay: s[1], bx: a[0] + (b[0] - a[0]) * (i + 1) / 6, by: a[1] + (b[1] - a[1]) * (i + 1) / 6, arc, t0: .55 + dO(s[0], s[1]) * .0004 });
      arc += len;
    }
  }
  PIECES = { lines, crosses, frame };
}

// ---------- scene data ----------
// Box centres in plane coordinates. Step 01 of the new Figma frame has its own node positions
// (MAP_NODES, about 3px right and 11px lower than the old demo, two nodes moved further): every
// scene node takes the closest free one, and keeps its role in the story.
const oldC = SCENE.pts.map(([x, y]) => [x + 7 - DCX, y + 7 - DCY]);
const pts = [], meta = [];
{
  const pairs = [], usedI = new Set(), usedK = new Set();
  oldC.forEach((o, i) => MAP_NODES.forEach((m, k) => pairs.push([Math.hypot(o[0] - m.u, o[1] - m.v), i, k])));
  pairs.sort((a, b) => a[0] - b[0]);
  for (const [, i, k] of pairs) {
    if (usedI.has(i) || usedK.has(k)) continue;
    usedI.add(i); usedK.add(k);
    pts[i] = [MAP_NODES[k].u, MAP_NODES[k].v]; meta[i] = MAP_NODES[k];
  }
}
const N = pts.length, tgt = SCENE.tgt, R = SCENE.restricted;
const isT = new Set(tgt), linked = tgt.filter(t => t !== R);
const order0 = [...pts.keys()].sort((a, b) => Math.hypot(...pts[a]) - Math.hypot(...pts[b]));
const rank0 = new Map(order0.map((k, i) => [k, i]));
// ---------- the sources move onto the lattice ----------
// Every line of steps 02 and 03 runs on the 14px lattice of the background, but the nodes of step 01 (Figma) sit
// half a lattice step off it, so each line met its node beside the centre (user, 2026-12-10). The sources that carry
// lines (tgt) have a second place, on the lattice, and move there as step 02 begins; step 01 stays as in Figma.
// A wire ends in a lane of the layer: a row for a source that feeds it from the side, a column for one above or
// below. A source half a step from its lane goes onto the lane, so the wire runs straight in; any other source
// goes to the nearest lattice point away from the lane, and its wire turns once, at a right angle, into the lane.
/** the part of step 02's build over which the sources move (the first line has hardly started by its end) */
const SNAP = .12;
const lanes = {};      // per source: does it feed the layer from a side, and the lane's row or column
for (const k in SCENE.wire) {
  const [a, b] = SCENE.wire[k].slice(-2), side = a[1] === b[1];
  lanes[k] = { side, at: side ? b[1] - DCY : b[0] - DCX };
}
const lattice = pts.map((q) => q.slice());
tgt.forEach((t) => {
  const { side, at } = lanes[t], across = side ? 1 : 0, free = 1 - across;   // the axis that crosses the lane, and the other
  const d = pts[t][across] - at;
  lattice[t][across] = Math.abs(d) <= U / 2 ? at : at + Math.sign(d) * Math.ceil(Math.abs(d) / U) * U;
  lattice[t][free] = Math.sign(pts[t][free]) * Math.ceil(Math.abs(pts[t][free]) / U) * U;   // half a step away from the layer
});
const wire = {}, gate = {}, chains = {};
// from the source to the end of the path: straight if the source is on its lane, else one turn into it
const toLane = (path, t) => {
  const end = [path[path.length - 1][0] - DCX, path[path.length - 1][1] - DCY];
  const { side, at } = lanes[t], [u, v] = lattice[t];
  if (side ? v === at : u === at) return [[u, v], end];
  return [[u, v], side ? [u, at] : [at, v], end];
};
for (const k in SCENE.wire) wire[k] = toLane(SCENE.wire[k], +k);
for (const k in SCENE.gate) gate[k] = toLane(SCENE.gate[k], +k);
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
// step 02: a few of the selected sources (the ones with 4 corners) turn orange too, picked with a fixed seed so every load is the same.
// The restricted one is already up top, so take ORANGE_LOWER from the lower half (one left, one right) and ORANGE_UPPER from the upper half, on the other side from it.
// The pick runs on the reference's own coordinates (oldC), so it is the same set the reviewed reference shows.
const EXTRA_ORANGE = (() => {
  let sd = ORANGE_SEED; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const take = (pool, n) => { const out = []; while (out.length < n && pool.length) out.push(pool.splice(Math.floor(r() * pool.length), 1)[0]); return out; };
  const lower = tgt.filter(i => i !== R && oldC[i][1] > 120), upper = tgt.filter(i => i !== R && oldC[i][1] < 0 && Math.sign(oldC[i][0]) !== Math.sign(oldC[R][0]));
  const lo = take(lower, ORANGE_LOWER);
  if (lo.length === 2 && Math.sign(oldC[lo[0]][0]) === Math.sign(oldC[lo[1]][0])) { const other = lower.find(i => Math.sign(oldC[i][0]) !== Math.sign(oldC[lo[0]][0])); if (other !== undefined) lo[1] = other; }   // one left, one right
  return [...lo, ...take(upper, ORANGE_UPPER)];
})();
const extraIdx = new Map(EXTRA_ORANGE.map((k, i) => [k, i]));
// step 02 graph edges run on the 14px lattice instead of straight across: along A's row to B's column, then along
// that column into B. Both ends are on the lattice (above), so the line meets both nodes in the middle.
const edgeRoute = edges.map(([a, b]) => {
  const A = lattice[a], B = lattice[b];
  return [A, [B[0], A[1]], B];
});

// ---------- frame ----------
// Two clocks (spec v2, section 1). PN is the scroll position in steps, 0..5: step i is active while i <= PN < i + 1,
// and the sidebar, the step cues and the Ask motion (step 04) run on it. p is the position of the build motion
// (steps 01 to 03, the layer, the tilt of step 05): it is PN re-timed by stepMap, so steps 02 and 03 get more of the
// build and step 04 is free for the Ask motion. 0 empty, 1 end of the old step 1, ... 5 end of the tilt.
let PN = 0, p = 0, ASKO = 1;   // ASKO: how visible the Ask layer is (it clears in the first 12% of step 05)
/*
  Mai's step map:
    step 01  p 0 to 1                              as before
    step 02  p 1 to 2.45                           old step 2, plus old step 3 up to 45%
    step 03  p 2.45 to 3.73                        old step 3 from 45% to old step 4 at 73%
    step 04  p 3.73 to 4 in the first 22% (eased)  the rest of step 04 is the Ask motion, on PN
    step 05  p 4 to 5                              as before
*/
function stepMap(P) {
  if (P < 1) return P;
  if (P < 2) return 1 + (P - 1) * 1.45;
  if (P < 3) return 2.45 + (P - 2) * 1.28;
  if (P < 4) return 3.73 + clamp((P - 3) / .22) * .27;   // straight, not eased: the speed of step 03 (1.28 p per step) carries on (1.23 here), so there is no stop at the change to step 04
  return P;
}
const askOpacity = (P) => P < 4 ? 1 : 1 - clamp((P - 4) / .12);
function setPN(P) { PN = P; p = stepMap(P); ASKO = askOpacity(P); }
function segT(i) { const r = clamp((p - i - HOLD) / (1 - 2 * HOLD)); return lerp(r, eio(r), SCRUB_EASE); }   // eased segment progress, with a hold of HOLD at each end (SCRUB_EASE)
function segR(i) { return clamp((p - i - HOLD) / (1 - 2 * HOLD)); }              // raw (for staggering)

function draw() {
  const r0 = segR(0), r1 = segR(1), r2 = segR(2), r3 = segR(3), r4 = segR(4);
  const e0 = segT(0), e1 = segT(1), e2 = segT(2), e3 = segT(3), e4 = segT(4);
  const r3c = clamp(r3 / NODES_DONE);   // the same segment, but over the first NODES_DONE of it: wires and cells (see NODES_DONE)
  tau = e4;
  g.clearRect(0, 0, W, H); g.fillStyle = rgba(INK, 1); g.fillRect(0, 0, W, H);

  // E: seconds since The solution started to come in (it follows the scroll through step 01). -1 = not yet, 0 = the
  // first scroll, Infinity = finished. Before the first scroll only the rulers on the top and left edges are there
  // (user, 2026-12-06): everything else of step 01 comes in as the page scrolls. Once the plane tilts the entrance is over.
  const E = tau === 0 ? sol.E : Infinity, ent = E < Infinity;
  // Figma step 01 has no dot lattice, no vignette and no rulers on the bottom and right edges:
  // they come in as step 02 begins
  const later = eout(clamp((p - 1 - HOLD) / .6));
  const kE = (t0, d) => clamp((E - t0) / d);
  const dO = (x, y) => Math.hypot(x - CX, y - CY);

  // ===== ENVIRONMENT (lives on the ground plane, so it tilts with tau) =====
  const reveal = later * 1250;
  const RG = 1120;
  if (reveal > 0) {
    // only the lattice points that can be on the screen (RG is a whole number of U, so the steps stay on the lattice)
    const win = groundWindow(2);
    const uEnd = Math.min(RG, Math.ceil(win.u1 / U) * U), vStart = Math.max(-RG, Math.floor(win.v0 / U) * U), vEnd = Math.min(RG, Math.ceil(win.v1 / U) * U);
    g.fillStyle = rgba(CREAM, .09);
    for (let u = Math.max(-RG, Math.floor(win.u0 / U) * U); u <= uEnd; u += U) for (let v = vStart; v <= vEnd; v += U) {
      if (u % M === 0 && v % M === 0) continue;
      const d = Math.hypot(u, v); if (d > reveal) continue;
      const [x, y] = PJ(u, v); if (x < -2 || x > W + 2 || y < -2 || y > H + 2) continue;
      const sz = clamp((reveal - d) / 60);                // dots grow at the wave front
      g.fillRect(x, y, sz, sz);
    }
  }
  if (ent && PIECES) {
    // grid, axes, diagonals: pieces that grow away from the origin (one stroke per alpha)
    g.lineWidth = 1;
    for (const al of [.05, .14, .07]) {
      g.beginPath();
      for (const s of PIECES.lines) {
        if (s.al !== al) continue;
        const k = eout(kE(s.t0, .35)); if (k <= 0) continue;
        g.moveTo(s.ax, s.ay); g.lineTo(s.ax + (s.bx - s.ax) * k, s.ay + (s.by - s.ay) * k);
      }
      g.strokeStyle = rgba(CREAM, al); g.stroke();
    }
    // lattice crosses grow from a point to 3px arms
    g.beginPath();
    for (const c of PIECES.crosses) {
      const r = 3 * eout(kE(c.t0, .25)); if (r <= 0) continue;
      g.rect(c.x - r, c.y - .5, 2 * r, 1); g.rect(c.x - .5, c.y - r, 1, 2 * r);
    }
    g.fillStyle = rgba(CREAM, .25); g.fill();
  } else {
    // one path per direction and alpha: where two directions cross, the pixel is painted twice, as with single lines
    const down = new Path2D(), across = new Path2D(), axisDown = new Path2D(), axisAcross = new Path2D(), top = new Path2D();
    for (let k = -1400; k <= 1400; k += M) {
      addLine(k === 0 ? axisDown : down, PJ(k, -1400), PJ(k, 1400));
      addLine(k === 0 ? axisAcross : k === -420 && TOPGAP ? top : across, PJ(-1400, k), PJ(1400, k));
    }
    strokePath(down, rgba(CREAM, .05)); strokePath(across, rgba(CREAM, .05));
    strokePath(axisDown, rgba(CREAM, .14)); strokePath(axisAcross, rgba(CREAM, .14));
    strokePath(top, rgba(CREAM, .05 * later));        // Figma has no line above y 78
    const armsU = new Path2D(), armsV = new Path2D();
    for (let u = -RG; u <= RG; u += M) for (let v = -RG; v <= RG; v += M) {
      const d = Math.hypot(u, v); if (d > 1250) continue;
      const a = 3 * (v === -420 && TOPGAP ? later : 1);
      const c = PJ(u, v); if (c[0] < -10 || c[0] > W + 10 || c[1] < -10 || c[1] > H + 10) continue;
      addLine(armsU, PJ(u - a, v), PJ(u + a, v)); addLine(armsV, PJ(u, v - a), PJ(u, v + a));
    }
    strokePath(armsU, rgba(CREAM, .25)); strokePath(armsV, rgba(CREAM, .25));
    seg(PJ(-1400, -1400), PJ(1400, 1400), rgba(CREAM, .07)); seg(PJ(-1400, 1400), PJ(1400, -1400), rgba(CREAM, .07));
  }

  // rulers (screen chrome): the top and left edges are the first thing of step 01 (user, 2026-12-06): on the first stretch
  // of the scroll (sol.R, solution-entrance.ts) the ticks grow out of the edge, alone on the stage: the top ruler from the
  // middle outwards, the left ruler from the top down; the grid and the rest follow. The bottom and right edges come in
  // with step 02; all retract as the camera tilts
  const GX = CX % U, GY = CY % U, OX = CX % M, OY = CY % M;
  const rr = rulerRadius(sol.R, sol.rMax);                     // the wave front of the top ruler
  const rv = rulerRadius(sol.R, sol.rMaxV);                    // the wave front of the left ruler: the sidebar edge line (solution-entrance.ts) ends here
  const tickK = reach => eout(clamp((rr - reach) / RULER_FRONT));   // a tick grows over the RULER_FRONT behind it, so it is never there before the line beside it
  const tickKv = reach => eout(clamp((rv - reach) / RULER_FRONT));
  const ticksX = new Path2D(), ticksY = new Path2D();
  for (let x = GX; x <= W; x += U) {
    const k = Math.abs(x - CX) / CX, ret = 1 - eout(stag(r4, 1 - k, 2, .6));
    const len = (x - OX) % M === 0 ? 7 : 4;
    const top = tickK(dO(x, 0) - CY) * ret * len;
    if (top > 0) addLine(ticksX, [x + .5, 0], [x + .5, top]);
    const bot = eout(clamp((later * 1.3 - k * .5) / .5)) * ret * len;
    if (bot > 0) addLine(ticksX, [x + .5, H], [x + .5, H - bot]);
  }
  for (let y = GY; y <= H; y += U) {
    const k = Math.abs(y - CY) / CY, ret = 1 - eout(stag(r4, 1 - k, 2, .6));
    const len = (y - OY) % M === 0 ? 7 : 4;
    const left = tickKv(y) * ret * len;                          // reach = the distance from the top
    if (left > 0) addLine(ticksY, [0, y + .5], [left, y + .5]);
    const right = eout(clamp((later * 1.3 - k * .5) / .5)) * ret * len;
    if (right > 0) addLine(ticksY, [W, y + .5], [W - right, y + .5]);
  }
  strokePath(ticksX, rgba(CREAM, .25)); strokePath(ticksY, rgba(CREAM, .25));

  // ===== STEP 2 GRAPH EDGES (draw a->b, then retract in step 3) =====
  edges.forEach(([a, b], k) => {
    const grow = eio(stag(r1, k, edges.length, .5)), shrink = eio(stag(r2, k, edges.length, .4));
    const f = grow * (1 - shrink); if (f <= 0) return;
    const col = (a === R || b === R) ? ORANGE : CREAM;
    pathPlane(partial(edgeRoute[k], f), rgba(col, .6), 1, [2, 3]);   // 60%, dash 2/3
  });

  // ===== STEP 3 WIRES (draw source -> field, retract in step 4) =====
  const wireF = {};
  tgt.forEach((t, k) => {
    const grow = eio(stag(r2, k, tgt.length, .45)), shrink = eio(stag(r3c, k, tgt.length, .45));
    wireF[t] = grow;
    const path = t === R ? gate[t] : wire[t]; if (!path) return;
    const f = grow * (1 - shrink); if (f <= 0) return;
    // retract back toward the source
    // orange sources keep an orange wire so they read as joined to the cell they feed; the other wires are cream 30%
    const wc = t === R ? rgba(ORANGE, .9) : extraIdx.has(t) ? rgba(ORANGE, .75) : rgba(CREAM, .3);
    pathPlane(partial(path, f), wc, 1, t === R ? [2, 4] : null);
  });

  // ===== SOURCES (ground plane) =====
  const onto = eio(clamp(r1 / SNAP));                 // how far the sources with lines have moved onto the lattice
  pts.forEach(([u0, v0], i) => {
    const pop = ent ? nodeGrow(E, meta[i]) : 1;      // grows from a 2px dot to the box, as in the hero
    if (pop <= 0) return;
    // sources stay on the ground; the camera does the moving. Only the half step onto the lattice, early in step 02
    const u = lerp(u0, lattice[i][0], onto), v = lerp(v0, lattice[i][1], onto);
    const T = isT.has(i), red = i === R;
    const xo = extraIdx.has(i) ? eio(stag(r1, extraIdx.get(i), EXTRA_ORANGE.length, .35)) : 0;   // extra orange: one after another through step 02
    const col = red ? mix(CREAM, ORANGE, e1) : xo > 0 ? mix(CREAM, ORANGE, xo) : CREAM;
    let a0 = meta[i].bright ? .7 : .35;
    let a = T ? lerp(a0, 1, e1) : lerp(a0, .2, e1);
    if (T && !red) a = lerp(a, .45, e3);
    if (!red && !xo) a = lerp(a, .3, e4);
    // the restricted node gives up its highlight at the end of step 04 (corners and core go), so nothing is left marked going into step 05
    const kill = red ? eio(clamp((r3 - .75) / .25)) : 0;
    if (red) a = lerp(a, .3, kill);
    const hq = 1 + 5.5 * pop;                         // half width: 2px dot -> 13px box
    poly(quad(u, v, hq, 0), rgba(INK, 1));
    if (pop < 1) poly(quad(u, v, hq, 0), rgba(col, a * (1 - pop)));   // solid at first, then hollow
    poly(quad(u, v, hq, 0), null, rgba(col, a * Math.min(1, pop * 3)));
    if (T) {   // core: grows in step 2, drains out in step 4 (its data has moved into the layer)
      const core = 3 * back(clamp(e1 * 1.05)) * (1 - e3);
      if (core > .05) poly(quad(u, v, core, 0), rgba(col, 1));
      // reticle: four corners lock on in step 02; in step 03 every target's corners (the restricted one too) collapse into its box
      const conv = eout(clamp(r1 * 1.4 - .1));
      const col2 = eio(stag(r2, tgt.indexOf(i), tgt.length, .5));
      // the corners appear at full size out at 20 and only slide straight in along the diagonals to 13: no rotation, no growing arms
      const off = lerp(lerp(20, 13, conv), 7, col2), arm = conv > 0 ? 5 * (1 - col2) * (1 - kill) : 0;
      if (arm > .05) [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sy]) => {
        const cu = sx * off, cv_ = sy * off;
        const A = [u + cu - sx * arm, v + cv_], B = [u + cu, v + cv_], Cc = [u + cu, v + cv_ - sy * arm];
        g.beginPath(); const pa = PJ(...A), pb = PJ(...B), pc = PJ(...Cc);
        g.moveTo(...pa); g.lineTo(...pb); g.lineTo(...pc); g.strokeStyle = rgba(col, clamp(conv / .4)); g.lineWidth = 2; g.stroke();   // a light fade in over the first 40% of the slide
      });
    }
  });

  // ===== FIELD / LAYERS =====
  // The layers stand one grid square (M) apart, so every edge of the finished stack lies on a line of the ground grid
  // behind it (user, 2026-12-10; the reference had 64, which left the edges 6, 12 and 18 off). A height of h shows as the
  // ground point (u - h, v - h), and the edges are at C = 3 * M.
  const NL = 4, GAP = M;
  const h0 = (NL - 1) * GAP * e4;
  // Desktop (user, 2026-12-10): the lowest layer stays on the ground and the other three lift off it together, evenly
  // spaced the whole way, so every layer moves one way only. Phone and tablet keep the reference's motion, copies that
  // peel off the top layer and settle below it (there a layer rises and then sinks, and the last one passes two others).
  const even = !isPhone() && !isTablet();
  const copyH = k => even ? (NL - 1 - k) * GAP * e4 : lerp(h0, (NL - 1 - k) * GAP * e4, eio(stag(r4, k - 1, NL - 1, .6)));
  for (let k = NL - 1; k >= 1; k--) {
    if (e4 <= 0) break;
    const h = copyH(k), sep = h0 - h; if (sep < .5) continue;
    const fa = clamp(sep / (k * GAP));
    poly(quad(0, 0, C, h), rgba(INK, 1), rgba(CREAM, (.35 - .07 * k) * fa + .7 * (1 - fa)));
    const cores = new Path2D();
    slots.forEach(([su, sv]) => addPoly(cores, quad(su, sv, 3, h)));
    g.fillStyle = rgba(CREAM, lerp(1, .55 - .14 * k, fa)); g.fill(cores);
  }
  // rails between the stacked corners
  if (e4 > 0) [[-C, -C], [C, -C], [C, C], [-C, C]].forEach(([cu, cv_]) => {
    seg(PJ(cu, cv_, h0), PJ(cu, cv_, copyH(NL - 1)), rgba(CREAM, .25), 1, [2, 4]);
  });

  // top layer frame: dashed perimeter draws in (step 1) -> solid (step 3)
  const fill = e2;
  // Step 01's frame is a little larger than the field (433 x 432 against 420 x 420, Figma): it eases
  // to the field's size while step 02 runs
  const fx0 = lerp(FRAME.x0, -C, e1), fy0 = lerp(FRAME.y0, -C, e1), fx1 = lerp(FRAME.x1, C, e1), fy1 = lerp(FRAME.y1, C, e1);
  const per = [[fx0, fy0], [fx1, fy0], [fx1, fy1], [fx0, fy1], [fx0, fy0]];
  if (fill > 0) poly(quad(0, 0, C, h0), rgba(INK, fill));
  const alpha = lerp(.2, .7, e2), gap = 3 * (1 - e2);
  if (ent && PIECES) {
    // four edges of six pieces, each growing from its start; the dashes keep their step along the whole way round
    g.strokeStyle = rgba(CREAM, alpha); g.lineWidth = 1; g.setLineDash([2, 3]);
    for (const s of PIECES.frame) {
      const k = eout(kE(s.t0, .3)); if (k <= 0) continue;
      g.lineDashOffset = s.arc % 5;
      g.beginPath(); g.moveTo(s.ax, s.ay); g.lineTo(s.ax + (s.bx - s.ax) * k, s.ay + (s.by - s.ay) * k); g.stroke();
    }
    g.setLineDash([]); g.lineDashOffset = 0;
  } else {
    pathPlane(per, rgba(CREAM, alpha), 1, gap > .05 ? [2, gap] : null, h0);
  }
  // outer corner brackets of the frame: switch on at 0.85 s, then retract while the frame line turns from dashed to solid (e2),
  // so no bracket is left on the solid line (user, 2026-12-06: a faint corner stayed on it)
  const cb = (ent ? (E >= .85 ? 1 : 0) : 1) * (1 - eio(clamp(e2)));
  if (cb > 0) [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sy]) => {
    const x = sx > 0 ? fx1 : fx0, y = sy > 0 ? fy1 : fy0, a = 10 * cb;
    pathPlane([[x - sx * a, y], [x, y], [x, y - sy * a]], rgba(CREAM, .7), 1, null, h0);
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
  g.fillStyle = rgba(CREAM, .25);
  if (fr > 0) for (let i = -7; i <= 7; i++) for (let j = -7; j <= 7; j++) {
    const d = Math.hypot(i * P, j * P); if (d > fr) continue;
    const s = clamp((fr - d) / 40), q = PJ(i * P, j * P, h0);
    g.fillRect(q[0], q[1], s, s);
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
  // Once every cell is in its slot (from the end of step 03 on) they share one colour and cannot
  // overlap, so all of them go into one path
  const settled = r3c >= 1 ? { boxes: new Path2D(), cores: new Path2D() } : null;
  function cell(u, v, h, scale, coreScale, alpha = 1) {
    if (scale <= 0) return;
    if (settled && alpha > .999) {
      addPoly(settled.boxes, quad(u, v, 6.5 * scale, h));
      if (3 * coreScale > .05) addPoly(settled.cores, quad(u, v, 3 * coreScale, h));
      return;
    }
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
      const mv = eio(stag(r3c, cc.slot, slots.length, .55));
      const [su, sv] = slots[cc.slot];
      // L-shaped, first along the lane into the layer, then across: a cell never leaves its wire sideways
      const a1 = clamp(mv * 2), a2 = clamp(mv * 2 - 1);
      u = lerp(u, su, lanes[t].side ? a1 : a2); v = lerp(v, sv, lanes[t].side ? a2 : a1);
      const sc = back(clamp(loc * 3));
      const core = m === 0 ? eio(clamp(mv * 1.5)) : 1;
      cell(u, v, h0, sc, core * sc, m === 0 ? lerp(.5, 1, mv) : 1);
    });
  });
  // source cells: emitted by each linked source and travel (L-shaped) into the remaining slots
  srcCells.forEach(sc => {
    const k = linked.indexOf(sc.t);
    const start = (k / linked.length) * .25 + (sc.i / sc.n) * .45;
    const loc = clamp((r3c - start) / .3);
    if (loc <= 0) return;
    const e = eio(loc), [su, sv] = slots[sc.slot], [pu, pv] = lattice[sc.t];
    const u = lerp(pu, su, clamp(e * 2)), v = lerp(pv, sv, clamp(e * 2 - 1));
    const s = back(clamp(loc * 4));
    cell(u, v, h0, s, s);
  });
  if (settled) {
    g.fillStyle = rgba(INK, 1); g.fill(settled.boxes); strokePath(settled.boxes, rgba(CREAM, 1));
    g.fillStyle = rgba(CREAM, 1); g.fill(settled.cores);
  }

  // step 01 only: coordinates, node labels, links to the frame, counters. They leave as step 02 begins.
  const xf = 1 - clamp((p - 1 - HOLD) / .4);
  // (the names and links of a source that moves onto the lattice go with it while they fade)
  const shift = (n) => { const i = meta.indexOf(n); return [(lattice[i][0] - pts[i][0]) * onto, (lattice[i][1] - pts[i][1]) * onto]; };
  if (tau === 0 && xf > 0) drawMapExtras(g, { E, fade: xf, CX, CY, W, H, cream: CREAM, orange: ORANGE, shift });

  // vignette (not in step 01)
  if (VIGNETTE && later > 0) {
    const vg = g.createRadialGradient(W / 2, H / 2, .55 * .75 * W, W / 2, H / 2, .75 * W);
    vg.addColorStop(0, rgba(INK, 0)); vg.addColorStop(1, rgba(INK, .9 * later));
    g.fillStyle = vg; g.fillRect(0, 0, W, H);
  }

  // ===== STEP 04: ASK ANYTHING (spec v2, section 4) =====
  // No camera move. Four cells of the finished layer turn orange, a line from each runs out of the nearer side of the
  // layer along the gap between rows to one meeting point per side, and a chat box appears there (how-ask.ts, DOM).
  // Times are PN, every phase scrubbed. The boxes are placed from the meeting points, which go through PJ.
  if (PN > 3.2 && ASKO > 0) {
    g.save(); g.globalAlpha = ASKO;
    const T = (a, b) => clamp((PN - a) / (b - a)), OUT = C + P;
    // 1. the cells turn orange; four corners slide in from 20px to 12px   (step 04: 22% to 40%)
    //    (since 2026-12-06 the whole Ask motion is earlier so the chat boxes come in at about 60%: cells 22% to 40%, lines 31% to 55%, boxes 55% to 98.5%)
    ASK_CELLS.forEach(([ci, cj], k) => {
      const mu = ci * P, mv = cj * P;
      const f = T(3.22 + k * .03, 3.31 + k * .03); if (f <= 0) return;   // was .04 and .04 apart: the chat boxes start at 3.6 now (CHAT_FROM in how-ask.ts)
      const e = eio(f), off = lerp(20, 12, e);
      poly(quad(mu, mv, 6.5, h0), rgba(INK, 1), rgba(ORANGE, e));
      poly(quad(mu, mv, 3, h0), rgba(ORANGE, e));
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sy]) => {
        const cu = mu + sx * off, cv_ = mv + sy * off;
        pathPlane([[cu - sx * 4, cv_], [cu, cv_], [cu, cv_ - sy * 4]], rgba(ORANGE, clamp(f / .5)), 1.5, null, h0);
      });
    });
    // 2. the lines run out of the nearer side, in the gap above the cell's row, and turn on the grid to the layer's centre row
    ASK_CELLS.forEach(([ci, cj], k) => {
      const mu = ci * P, mv = cj * P;
      const f = eio(T(3.31 + k * .03, 3.46 + k * .03)); if (f <= 0) return;   // the last line ends at 3.55, where the chat boxes start (CHAT_FROM in how-ask.ts)
      const sd = mu < 0 ? -1 : 1;
      const route = [[mu, mv - 7], [mu, mv - P / 2], [sd * OUT, mv - P / 2], [sd * OUT, 0]];
      pathPlane(partial(route, f), rgba(ORANGE, .9), 1, null, h0);
      if (f < 1) { const h = lAt(route, f), q = PJ(h[0], h[1], h0); g.fillStyle = rgba(ORANGE, 1); g.fillRect(q[0] - 1.5, q[1] - 1.5, 3, 3); }
    });
    // 3. at each side's meeting point a 5px square, and the line runs on to the chat box (the box and the square on its edge are DOM)
    if (!isPhone() && !isTablet()) [-1, 1].forEach(sd => {     // on the phone and the tablet the boxes do not stand beside the layer
      const bus = PJ(sd * OUT, 0, h0), bf = chatPhase(PN, sd).line;
      if (bf <= 0) return;
      const edge = sd > 0 ? chatLeft(bus[0], sd) : chatLeft(bus[0], sd) + BOX.w;
      g.fillStyle = rgba(ORANGE, 1); g.fillRect(bus[0] - 2.5, bus[1] - 2.5, 5, 5);
      seg([bus[0], bus[1] + .5], [lerp(bus[0], edge, bf), bus[1] + .5], rgba(ORANGE, .9));
    });
    g.restore();
  }
  if (ask) ask.update(PN, ASKO, [-1, 1].map(sd => PJ(sd * (C + P), 0, h0)));

  // ===== STEP CUES (spec v2, section 5): make every step boundary readable =====
  if (CUES && cb > 0) {
    // the frame's corner brackets close in by 7px and open again over the first 7% of a step (steps 02 to 05)
    const pulse = CUE_PULSE ? [1, 2, 3, 4].reduce((m, i) => Math.max(m, Math.sin(Math.PI * clamp((PN - i) / .07))), 0) : 0;
    if (pulse > 0) [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sy]) => {
      const x = (sx > 0 ? fx1 : fx0) - sx * 7 * pulse, y = (sy > 0 ? fy1 : fy0) - sy * 7 * pulse, a = 10 * cb;
      pathPlane([[x - sx * a, y], [x, y], [x, y - sy * a]], rgba(CREAM, .9 * pulse), 1, null, h0);
    });
    // the step's name above the frame's top left corner, typed on over the first 6% of the step
    const si = clamp(Math.floor(PN), 0, 4);
    if (CUE_LABEL && si >= CUE_LABEL_FROM) {
      const name = (String(si + 1).padStart(2, '0') + '  ' + steps[si].title).toUpperCase();
      const n = Math.ceil(name.length * clamp((PN - si) / .06));
      const q = PJ(fx0, fy0, h0);
      if (n > 0) {
        g.save();
        g.font = '11px Monark, monospace'; if ('letterSpacing' in g) g.letterSpacing = '.22px';
        g.textBaseline = 'bottom'; g.fillStyle = rgba(CREAM, .6 * cb);
        g.fillText(name.slice(0, n), q[0], q[1] - 8);
        g.restore();
      }
    }
  }
}

// ---------- DOM wiring ----------
const steps = JSON.parse(root.dataset.steps);
const q = (s) => root.querySelector(s);
const qa = (s) => [...root.querySelectorAll(s)];
const rows = qa('[data-step-row]');
const readouts = qa('[data-readout]');

// ---------- the line in the step list ----------
// Every row of the step list has a line (.how__fill) over its dotted leader. While the story scrolls,
// the line of the active row fills from the name to the state word: it is a gauge of the step's own
// stretch of scroll (onScroll), and the five stretches are equal (--how-first, --how-dwell in
// HowItWorks.astro), so the rows differ in length but not in the scroll they take. When the line
// touches the end the step changes and the line slides off to the right and is gone.
// SLIDE: how long the line takes to leave, in ms.
const SLIDE = 650;
const fills = rows.map((row) => row.querySelector('.how__fill'));
const fillNow = fills.map(() => 0);   // how full each line is on screen, 0 to 1
const leaving = fills.map(() => null); // the slide-out of a line that has touched the end
function slideOut(i) {
  const el = fills[i];
  if (!el || leaving[i]) return;
  el.style.transform = 'scaleX(1)';
  const an = el.animate([{ translate: '0 0' }, { translate: '100% 0' }], { duration: SLIDE, easing: 'cubic-bezier(.65, 0, .35, 1)', fill: 'forwards' });
  leaving[i] = an;
  an.onfinish = () => {
    if (leaving[i] !== an) return;
    leaving[i] = null;
    an.cancel();
    el.style.transform = 'scaleX(0)';
  };
}
function renderFill(a, f) {
  if (reducedMotion || !fills[0]) return;
  fills.forEach((el, i) => {
    const full = i === 4 && a === 4 && f >= 1;
    if (i === a) {
      // scrolled back above the end: the line is a gauge again
      if (leaving[i] && !full) { leaving[i].cancel(); leaving[i] = null; }
      if (!leaving[i]) el.style.transform = `scaleX(${f})`;
      fillNow[i] = f;
    } else {
      if (!leaving[i]) el.style.transform = 'scaleX(0)';
      fillNow[i] = 0;
    }
  });
  // the last step has no next one: its line slides out when it is full, as the exit begins
  if (a === 4 && f >= 1) slideOut(4);
}

let active = -1;
let shown = -1;          // the step whose text is on screen (or on its way there); it trails `active` by SETTLE
let settle = 0;          // the timer that starts the text change
let stepFx = null;       // the change from one step to the next (step-transition.ts), made after the entrance
let entrance = null;

// The text change starts only when the story has stayed on the new step for SETTLE ms. A fast scroll
// that crosses several steps then plays one change, from the step that was on screen to the one it
// stops at, and not a chain of changes that cut each other off. Scrolling over a boundary and back
// within SETTLE plays nothing. Milliseconds; 0 plays every change at once.
const SETTLE = 140;

// `animate` is false when the page is put back by script (reset, dev helper): no transition then
function applyStep(a, animate = true) {
  const prev = active;
  active = a;
  root.dataset.step = String(a + 1);
  clearTimeout(settle);
  // the line of the step that has just been left touched the end: it slides off (a jump over
  // several steps, or a line that was not nearly full, just clears it)
  if (animate && !reducedMotion && prev >= 0 && a > prev && fillNow[prev] > 0.9) slideOut(prev);
  // The story can leave step 01 while the entrance is still playing (the first time through, with a quick scroll).
  // The entrance ends at once then, so the change plays as a transition like any other (before, the text just switched).
  if (animate && !reducedMotion && prev >= 0 && a > 0 && entrance && !entrance.isDone()) entrance.finish();
  // once The solution has come in, a change of step plays as a transition
  if (stepFx && entrance && entrance.isDone()) {
    if (animate && prev >= 0) {
      settle = setTimeout(() => {
        if (shown !== active) stepFx.go(shown, active);
        shown = active;
      }, SETTLE);
    } else {
      stepFx.rest(a);
      shown = a;
    }
    return;
  }
  if (stepFx) stepFx.finish();
  shown = a;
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
}

// ---------- scroll ----------
// The track starts with a lead (the reveal and the hold, see index.astro) while step 01 plays in,
// then the story runs from p0 to 5: every step is --how-step vh of scroll (120), and the last frame
// holds for --how-hold vh (40). Both numbers and p0 are CSS variables on .how (HowItWorks.astro).
// After the hold comes the exit (solution-exit.ts). The lead is 0 with reduced motion or without the reveal.
const leadEl = q('.how__lead');
const lead = () => (leadEl ? leadEl.offsetHeight : 0);
const inLead = () => -root.getBoundingClientRect().top - lead() <= 2;
const knob = (name, d) => { const v = parseFloat(getComputedStyle(root).getPropertyValue(name)); return isNaN(v) ? d : v; };
let p0 = knob('--how-p0', P0), stepVh = knob('--how-step', 120), dwellVh = knob('--how-dwell', 0);
const readKnobs = () => { p0 = knob('--how-p0', P0); stepVh = knob('--how-step', 120); dwellVh = knob('--how-dwell', 0); };
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const firstEl = q('.how__first');
const first = () => (firstEl ? firstEl.offsetHeight : 0);
const revealEl = q('.how__reveal');
const reveal = () => (revealEl ? revealEl.offsetHeight : 0);
// Phone: a screen is the stage's content, which stays the same when the address bar slides away
const frameEl = q('.how__frame');
const screenPx = () => (isPhone() ? frameEl.offsetHeight : window.innerHeight);
// The scene is a function of four numbers (below). Far above or below the section they stop changing
// (nothing built yet / the last frame), and then a scroll has nothing to redraw: the same full-screen
// canvas used to be painted again on every scroll frame from Products down to the footer. `lastKey`
// is the four numbers of the last draw; a resize or a change of the knobs clears it.
let lastKey = '';
function onScroll() {
  const r = root.getBoundingClientRect();
  const scrolled = Math.max(0, -r.top - lead());
  // Step 01 builds with the scroll (user, 2026-12-06): from the last pixel of What we do (the end of the
  // reveal) through the hold and --how-first. k is 0 there and 1 at the end of --how-first, where the story starts.
  // The entrance reaches its finished state a little before that (DONE_AT in solution-entrance.ts).
  const kE = clamp((-r.top - reveal()) / Math.max(1, lead() - reveal() + first()));
  // u: scroll since step 01's end, in step lengths. It starts below 0: the first stretch (--how-first)
  // comes before the story, with the picture of step 01 at rest while its line in the step list fills.
  // The story stops at every boundary between two steps (p = 1 to 4) for --how-dwell vh: p stays
  // still, so the picture rests and nothing moves. The text changes in the middle of that stop
  // (a = how many middles have been passed), so each step has a quiet stretch before its text
  // changes and another after, to read.
  const stepPx = stepVh / 100 * screenPx();
  const dw = dwellVh / stepVh;
  const u = (scrolled - first()) / stepPx;
  const uu = Math.max(0, u);
  let shift = 0, a = 0;
  for (let k = 1; k <= 4; k++) {
    const start = k - p0 + (k - 1) * dw;       // where the stop at boundary k begins, in step lengths
    // u and not uu: before the story starts u is below 0, and with p0 = 1 and no dwell the first boundary is at 0, so uu (never
    // below 0) would switch to step 02 while step 01 is still building (2026-12-06)
    if (u >= start + dw / 2) a = k;
    if (uu >= start + dw) shift += dw;
    else if (uu > start) shift += uu - start;
  }
  const pnScroll = clamp(p0 + uu - shift, 0, 5);
  // the line in the step list: how far the active step is through its own stretch of scroll. The five
  // stretches are the same length, step + dwell: from the middle of one stop to the middle of the next
  // (step 01 starts with --how-first, step 05 ends with the hold)
  const from = a === 0 ? -first() / stepPx : a - p0 + (a - 1) * dw + dw / 2;
  const f = clamp((u - from) / (1 + dw), 0, 1);
  const key = `${kE}|${pnScroll}|${a}|${f}`;
  if (key === lastKey && a === active) return;
  lastKey = key;
  if (entrance) entrance.scrub(kE);
  // reduced motion: no scrub, each step shows its end state while its row is active (step 04: both chat boxes with their full text)
  setPN(reducedMotion ? (a === 0 ? P0 : a + 0.999) : pnScroll);
  if (a !== active) applyStep(a);
  renderFill(a, f);
  draw();
}
let raf = 0;
addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(onScroll); }, { passive: true });
entrance = initSolutionEntrance(root, { sol: root.closest('.sol'), restore: () => applyStep(0, false), redraw: () => draw(), inLead });
if (entrance) stepFx = initStepTransition(root, {
  steps,
  chart1: (E, keepGrid) => entrance.chart(E, keepGrid),
  entranceDone: () => entrance.isDone(),
  animate: !matchMedia('(prefers-reduced-motion: reduce)').matches,
});
// The scene is fitted to its box and drawn, the first time and after every change of the box. `fittedTo` is the box
// of the last fit: the observer reports once by itself right after it starts, and that report used to fit and draw
// the whole scene a second time for the same box.
let fittedTo = '';
const boxNow = () => `${cv.clientWidth}x${cv.clientHeight}@${window.devicePixelRatio}`;
const refit = () => { fittedTo = boxNow(); readKnobs(); fit(); lastKey = ''; onScroll(); entrance && entrance.refresh(); stepFx && stepFx.redraw(); };
new ResizeObserver(() => { if (fittedTo && fittedTo !== boxNow()) refit(); }).observe(cv);
// The first fit and draw are a start-up step of their own (defer.ts): together with everything above they held the
// page's thread for 13 ms in one go while the hero intro played. With no intro running this runs on the spot.
soon(refit);

// dev helper: window.__howSetP(2.5) jumps the scene to a given progress
if (import.meta.env && import.meta.env.DEV) {
  // PN is the scroll position in steps (0 to 5), as the readout of the handoff reference: 3.9 is step 04 at 90%
  window.__howSetP = (v) => { setPN(v); applyStep(clamp(Math.floor(PN), 0, 4), false); draw(); };
  window.__howP = () => PN;      // the scroll position in steps (0 to 5)
  window.__howMotionP = () => p; // the position of the build motion after stepMap (0 to 5)
}
}
