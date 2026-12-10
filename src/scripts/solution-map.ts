/*
  The map of The solution, step 01 "Map context": the numbers and the parts only step 01 has.

  Spec: reference/solution/solution-reveal-spec.md (section 3, "Map"). The map in Figma is a flat
  image, so the node positions are the NODES of the reference (measured from that image).
  how-it-works.ts draws the grid, rulers, frame and nodes; this file adds what the scene did not
  have: the coordinates, the node labels, the links to the frame and the two counters.

  Open items (spec section 5), kept as values here:
    SHOW_LINKS  the links and the OBJECTS / LINKED counters are not in Figma yet; on by default
    MAP_FONT    the label font is unknown (the Figma map is an image); the reference's system
                monospace until the user decides
*/
import { clamp, eio, eo, rng } from './solution-util';
import { isTablet } from './viewport';

export const SHOW_LINKS = true;
export const MAP_FONT = '12px ui-monospace, "SF Mono", Menlo, Consolas, monospace';

/** left edge of the map stage in the 1512 frame, and the centre of the design canvas the scene uses */
const STAGE_LEFT = 374;
const DCX = 569;
const DCY = 428;

/** the frame of step 01 in plane coordinates (map origin = 0, 0): 733.5, 218.5 to 1166.5, 650.5 in the frame */
export const FRAME = { x0: -209.5, y0: -209.5, x1: 223.5, y1: 222.5 };

// [x, y, bright, label, label side]: top left of a 15px box in the 1512 frame, as measured from the Figma image
const NODES: [number, number, number, string?, string?][] = [
  [943, 92, 1], [1055, 106, 1], [817, 120, 0, 'SAP / HR', 'r'], [1181, 148, 1, 'ROSTERS', 'l'], [985, 162, 0],
  [761, 176, 0], [1391, 176, 1, 'SAP / FI', 'l'], [649, 190, 1, 'EMAIL', 'l'], [1279, 260, 0], [537, 274, 0],
  [523, 148, 0], [649, 288, 1], [1419, 330, 1, 'OPS LOG', 'l'], [537, 372, 1, 'ERP', 'r'], [1321, 386, 1],
  [1251, 414, 0], [467, 428, 0], [593, 470, 1, 'SHAREPOINT', 'l'], [677, 470, 1], [1419, 470, 0], [1307, 498, 1],
  [439, 512, 1], [537, 540, 1], [1377, 540, 0], [691, 568, 1], [607, 582, 1], [1237, 582, 1], [439, 596, 0],
  [1433, 596, 1], [1321, 610, 1], [537, 638, 1], [845, 680, 0], [1125, 680, 1, 'PDF / 2.1K', 'l'],
  [761, 708, 1, 'CRM', 'r'], [663, 708, 1], [1279, 708, 0], [453, 736, 0], [1041, 750, 1], [1153, 750, 1],
  [565, 764, 0],
];

export interface MapNode {
  /** centre, in plane coordinates (map origin = 0, 0) */
  u: number;
  v: number;
  bright: boolean;
  label?: string;
  side?: 'l' | 'r';
  /** a fixed random 0 to 1 per node, so the nodes do not all arrive in rings */
  j: number;
}

export const MAP_NODES: MapNode[] = NODES.map(([x, y, b, label, side], i) => ({
  u: x + 7 - STAGE_LEFT - DCX,
  v: y + 7 - DCY,
  bright: !!b,
  label,
  side: side as 'l' | 'r' | undefined,
  j: rng(100 + i)(),
}));

const dist = (u: number, v: number) => Math.hypot(u, v);

/**
  when the first node starts to grow (seconds after the reveal). 0.8 since 2026-12-06 (was 1.0): the frame lines are done at
  about 1.0 s, so with 1.0 the map had nothing moving for about 13vh of scroll (user: the graphic must not freeze). The
  OBJECTS / LINKED counters start with it.
*/
export const NODES_FROM = 0.8;
/** when a node starts to grow (seconds after the reveal), and how far it has grown (0 to 1) */
export const nodeStart = (n: { u: number; v: number; j: number }) => NODES_FROM + dist(n.u, n.v) * 0.0008 + n.j * 0.3;
export const nodeGrow = (E: number, n: { u: number; v: number; j: number }) => eo(clamp((E - nodeStart(n)) / 0.5));

/** the part of a polyline up to fraction k */
function polyAt(pts: number[][], k: number) {
  const L: number[] = [];
  let tot = 0;
  for (let i = 1; i < pts.length; i++) {
    const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    L.push(l);
    tot += l;
  }
  let d = tot * k;
  const out = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    if (d >= L[i - 1]) {
      out.push(pts[i]);
      d -= L[i - 1];
    } else {
      const f = d / L[i - 1];
      out.push([pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f]);
      break;
    }
  }
  return out;
}

interface Extras {
  /** seconds after the reveal; Infinity when finished */
  E: number;
  /** 0 to 1: how much of this layer is left (it leaves as step 02 begins) */
  fade: number;
  /** map origin on the canvas, and the canvas size, in design px */
  CX: number;
  CY: number;
  W: number;
  H: number;
  cream: number[];
  orange: number[];
  /** how far a node has moved from its step 01 place (the scene moves some onto the lattice as step 02 begins) */
  shift: (n: MapNode) => number[];
}

/** coordinates, node labels, links and counters. Flat (step 01 only), drawn over the scene. */
export function drawMapExtras(g: CanvasRenderingContext2D, c: Extras) {
  const { E, fade, CX, CY, W, H, shift } = c;
  if (fade <= 0 || E < 0) return;
  const K = (t0: number, d: number) => clamp((E - t0) / d);
  const rgb = (a: number[]) => `rgb(${a[0]},${a[1]},${a[2]})`;
  const dO = (x: number, y: number) => Math.hypot(x - CX, y - CY);

  g.save();
  g.setLineDash([]);
  g.lineWidth = 1;
  g.font = MAP_FONT;
  g.textBaseline = 'middle';
  g.fillStyle = rgb(c.cream);
  g.strokeStyle = rgb(c.cream);

  // coordinates along the top and down the left side type on
  const tag = (v: number) => (v > 0 ? '+' : v < 0 ? '' : '+') + String(v).padStart(v < 0 ? 4 : 3, '0');
  const coords = [
    ...[-420, -280, -140, 0, 140, 280, 420].map((v) => ({ t: tag(v), x: CX + v + 5, y: 16 })),
    ...[-280, -140, 0, 140, 280].map((v) => ({ t: tag(v), x: 12, y: CY + v - 9 })),
  ];
  for (const t of coords) {
    const k = K(0.45 + dO(t.x, t.y) * 0.0005, 0.3);
    if (k <= 0) continue;
    g.globalAlpha = 0.22 * fade;
    g.fillText(t.t.slice(0, Math.ceil(t.t.length * k)), t.x, t.y);
  }

  // node labels (the nodes themselves are drawn by the scene)
  let shown = 0;
  for (const n of MAP_NODES) {
    if (nodeGrow(E, n) <= 0) continue;
    shown++;
    if (!n.label) continue;
    const [du, dv] = shift(n);
    const x = CX + n.u + du;
    const y = CY + n.v + dv;
    const kl = K(nodeStart(n) + 0.45, 0.35);
    if (kl <= 0) continue;
    // tablet: the picture column is narrower than the map, so a name that an edge would cut in half is left out
    if (isTablet()) {
      const width = g.measureText(n.label).width;
      const from = n.side === 'l' ? x - 15 - width : x + 15;
      if (from < 4 || from + width > W - 4) continue;
    }
    const t = n.label.slice(0, Math.ceil(n.label.length * kl));
    g.globalAlpha = 0.45 * fade;
    g.textAlign = n.side === 'l' ? 'right' : 'left';
    g.fillText(n.side === 'l' ? n.label.slice(n.label.length - t.length) : t, n.side === 'l' ? x - 15 : x + 15, y + 1);
  }
  g.textAlign = 'left';

  if (SHOW_LINKS) {
    // links: dotted routes along the grid from each named source to the frame; a 3px head travels in
    const fx0 = CX + FRAME.x0;
    const fx1 = CX + FRAME.x1;
    const fy0 = CY + FRAME.y0;
    const fy1 = CY + FRAME.y1;
    let linked = 0;
    MAP_NODES.filter((n) => n.label).forEach((n, i) => {
      const [du, dv] = shift(n);
      const x = CX + n.u + du;
      const y = CY + n.v + dv;
      const k = eio(K(1.7 + i * 0.14, 1.0));   // 1.9 + i * .12 over .9 s before 2026-12-06: it started late and left little moving at 1.9 to 2.2 s; same end (3.8 s)
      if (k <= 0) return;
      let pts: number[][];
      if (x > fx0 && x < fx1) {
        // above or below the frame: straight in
        pts = [[x, y], [x, clamp(y, fy0, fy1)]];
      } else {
        // beside it: step one sub-cell (14px) off the label's line first, then along the grid to the frame
        const sy = y < (fy0 + fy1) / 2 ? 14 : -14;
        const y1 = y + sy;
        const tx = clamp(x, fx0, fx1);
        const ty = clamp(y1, fy0, fy1);
        pts = [[x, y], [x, y1], [tx, y1]];
        if (ty !== y1) pts.push([tx, ty]);
      }
      const part = polyAt(pts, k);
      g.globalAlpha = 0.3 * fade;
      g.setLineDash([1, 3]);
      g.beginPath();
      part.forEach((q, j) => (j ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])));
      g.stroke();
      g.setLineDash([]);
      const h = part[part.length - 1];
      g.globalAlpha = fade;
      g.fillStyle = rgb(k < 1 ? c.cream : c.orange);
      g.fillRect(h[0] - 1.5, h[1] - 1.5, 3, 3);
      g.fillStyle = rgb(c.cream);
      if (k >= 1) linked++;
    });

    // counters, bottom right
    if (K(NODES_FROM, 0.2) > 0) {
      g.globalAlpha = 0.45 * fade;
      g.textAlign = 'right';
      g.fillText('OBJECTS ' + String(Math.round((40 * shown) / MAP_NODES.length)).padStart(3, '0'), W - 40, H - 56);
      g.fillText('LINKED ' + String(linked * 4).padStart(3, '0'), W - 40, H - 36);
      g.textAlign = 'left';
    }
  }
  g.restore();
}
