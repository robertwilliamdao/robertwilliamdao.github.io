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

/**
  The mini charts' 1px line and the square that sits on it, in whole canvas pixels (user, 2026-12-10: every
  square must be square and dead centre on its line). `dev` is canvas pixels per design px and `size` the
  square in the drawing, 2 or 3 design px. The line is `line` pixels wide; the square is the line plus `edge`
  pixels on every side, so the two always share a centre. The 3px squares get one pixel more than the 2px ones.
*/
export function pixelMark(dev: number, size = 2) {
  const line = Math.max(1, Math.round(dev));
  const edge = Math.max(1, Math.round((2 * dev - line) / 2)) + (size > 2 ? 1 : 0);
  return { line, edge, side: line + 2 * edge };
}

/**
  A mini chart's canvas, one of its pixels to one screen pixel (user, 2026-12-10: a square must be square).
  The box CSS gives it is a fraction of a pixel wide, so the browser resampled the drawing and painted a 3px
  square 4 wide. Here the canvas holds a whole number of screen pixels and is shown at exactly that size.
*/
export function fitPixels(cv: HTMLCanvasElement, ctx: CanvasRenderingContext2D) {
  const dpr = window.devicePixelRatio || 1;
  const style = cv.style;
  style.width = style.height = ''; // back to the box CSS gives it
  const box = getComputedStyle(cv);
  const W = Math.round(parseFloat(box.width) * dpr);
  const H = Math.round(parseFloat(box.height) * dpr);
  if (cv.width !== W || cv.height !== H) {
    cv.width = W;
    cv.height = H;
  }
  style.width = `${W / dpr}px`;
  style.height = `${H / dpr}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { w: W / dpr, h: H / dpr, dpr };
}

/**
  1234.5 with 1 decimal is "1,234.5": the text toLocaleString('en-US') gives. That call is not used, because the
  first time a page asks the browser to format a number it sets up its number formatting, which takes about 8 ms
  of the page's thread (measured on the home page, in the start-up of the numbers that count up).
*/
export function formatNumber(value: number, decimals = 0, group = true) {
  const [whole, fraction] = value.toFixed(decimals).split('.');
  return (group ? whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',') : whole) + (fraction ? `.${fraction}` : '');
}

/** "38,902" or "1.2M" or "6 sec" scaled to k (0 to 1) of its value, keeping its decimals and its suffix */
export function fmtNum(full: string, k: number) {
  const m = /^([\d,.]+)(.*)$/.exec(full);
  if (!m) return full;
  const target = parseFloat(m[1].replace(/,/g, ''));
  const decimals = (m[1].split('.')[1] || '').length;
  return formatNumber(target * k, decimals) + m[2];
}
