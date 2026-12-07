// Small helpers shared by the What we do -> The solution scripts.

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
/** ease out, cubic (power3.out) */
export const eo = (t: number) => 1 - Math.pow(1 - t, 3);
/** ease in-out, cubic (power3.inOut) */
export const eio = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/**
  The rulers of step 01 (the ticks on the top and left edges of the map, and the sidebar edge line beside the left ones)
  are drawn by waves, so a tick is never there before the line next to it.
    The top ruler: the wave starts at the point nearest the map origin and runs out along the edge both ways; a tick is
    `reach` design px behind the start when it is its distance from the origin minus the distance of the nearest point of
    the edge (CY). Its longest reach is sol.rMax.
    The left ruler and the sidebar edge line: the wave starts at the top of the map and runs down (user, 2026-12-06: it ran
    out of the middle before). The reach of a tick is its distance from the top. Its longest reach is sol.rMaxV, the height
    of the map.
  Both rulers start at R = 0 and are complete at R = 1. Everything with reach <= rulerRadius is drawn, and a tick grows over
  the RULER_FRONT design px behind the front. R is sol.R (0 to 1); rMax is the longest reach of the ruler.
*/
export const RULER_FRONT = 60;
export const rulerRadius = (R: number, rMax: number) => (rMax + RULER_FRONT) * R;

/** Park-Miller random numbers, the same sequence as the reference, so the break-up matches it exactly */
export function rng(seed: number) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

/** smooth value noise on a grid of `cell`-sized cells, as in the reference */
export function noiseField(cols: number, rows: number, cell: number, seed: number) {
  const r = rng(seed);
  const gw = Math.ceil(cols / cell) + 2;
  const gh = Math.ceil(rows / cell) + 2;
  const g: number[] = [];
  for (let i = 0; i < gw * gh; i++) g.push(r());
  const sm = (t: number) => t * t * (3 - 2 * t);
  return (c: number, rr: number) => {
    const x = c / cell;
    const y = rr / cell;
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const fx = sm(x - x0);
    const fy = sm(y - y0);
    const a = g[y0 * gw + x0];
    const b = g[y0 * gw + x0 + 1];
    const d = g[(y0 + 1) * gw + x0];
    const e = g[(y0 + 1) * gw + x0 + 1];
    return (a * (1 - fx) + b * fx) * (1 - fy) + (d * (1 - fx) + e * fx) * fy;
  };
}

/** "#E8E6E0" -> [232, 230, 224] */
export function hexRgb(hex: string): [number, number, number] {
  const h = hex.trim().replace('#', '');
  const n = parseInt(h.length === 3 ? h.replace(/./g, '$&$&') : h.slice(0, 6), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** a design token from :root, e.g. token('--cream') */
export function token(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

/**
  The width the mini charts are drawn in, in design px (302 of chart plus 1 of offset). The box they
  sit in is as wide as the sidebar, which follows the grid and not the rem scale, so every chart
  stretches its x positions by (box width / this) to fill the box (step-transition.ts, solution-entrance.ts).
*/
export const CHART_FRAME_W = 303;

/**
  The four grid lines of the mini charts, in the 302 x 120 frame of the step 02 to 05 SVGs (the
  frame sits 20 design px lower on the canvas than step 01's, which draws the same four lines).
  Steps 01, 03, 04 and 05 share them: when the story moves between two charts that both have a
  line, that line stays and only the rest of the chart is taken apart and drawn in.
*/
export const CHART_GRID_Y = [4.5, 42.5, 81.5, 119.5];

/** "38,902" or "1.2M" or "6 sec" scaled to k (0 to 1) of its value, keeping its decimals and its suffix */
export function fmtNum(full: string, k: number) {
  const m = /^([\d,.]+)(.*)$/.exec(full);
  if (!m) return full;
  const target = parseFloat(m[1].replace(/,/g, ''));
  const decimals = (m[1].split('.')[1] || '').length;
  return (target * k).toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) + m[2];
}
