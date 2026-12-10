/*
  The solution: the change from one step to the next (01 Map context to 05 Learn from use, and back).

  The map is drawn by the scene (how-it-works.ts) and follows the scroll. This file animates what
  sits around it, on a clock that starts when the story crosses into another step:

    - the paragraph: the pixel cursor runs back along each line and erases it, the new text types
      on behind the same cursor (text-fx.ts cursorReveal)
    - the four readout labels, the three status lines by the headline and the words of the mini
      chart (its title, START, NOW): the text is not erased. Each character that differs from the
      new text flips through random letters for a moment and lands on its new character, left to
      right (swapChars). A character that stays the same does not move.
    - the four readout numbers: count down to nothing and count up
    - the step list: the Done / Active / Queued words type in on the rows that change
    - the mini chart itself is taken apart from the right and drawn in again from the left. Step
      01's chart is drawn by solution-entrance.ts; the other four come from the user's SVG exports
      in public/graphics/how, read as lists of lines, dots and curves. The grid lines that both
      charts have (the four at CHART_GRID_Y, shared by steps 01, 03, 04 and 05) stay where they
      are the whole time; only the rest is taken apart and drawn in
    - the big step title: orange dots sweep over the old title, the text changes under them, and
      they clear to show the new one (the headline effect of text-fx.ts, with the swap in the middle)

  Every piece is a function of T, the seconds since the change, so it is one GSAP tween on one
  number. A change that comes while another is playing finishes the first at once. With
  prefers-reduced-motion nothing animates: the page switches text and chart in one go.

  Numbers to tune: the TM table (seconds) and END. The look of the chart draw-in is `CHART_*`.
*/
import { gsap } from 'gsap';
import { SplitText } from './split-text';
import { cursorReveal, type Fx } from './text-fx';
import { dotGrid, paintDots, sizeCanvas } from './dot-grid';
import { CHART_FRAME_W, CHART_GRID_Y, clamp, eio, eo, fitPixels, fmtNum, hexRgb, pixelMark, token } from './solution-util';

gsap.registerPlugin(SplitText);

/** seconds from the change of step to the last piece */
const END = 1.7;

/** when each piece goes out, swaps and comes in (seconds after the change) */
const TM = {
  /** paragraph: out starts at 0 (+ i * gap), takes `out`; the new text starts at `swap` (+ i * gap) */
  para: { gap: 0.04, out: 0.28, swap: 0.44, inGap: 0.08 },
  /**
    words that change character by character (readout labels, status lines, chart words): the
    first character starts flipping at `at` (+ i * gap for the i-th word of the group) and the
    last one starts `spread` later
  */
  label: { at: 0.3, gap: 0.05, spread: 0.26 },
  status: { at: 0.36, gap: 0.06, spread: 0.3 },
  hud: { at: 0.3, gap: 0.06, spread: 0.26 },
  /** numbers: count down by `swap`, count up from `in` (+ i * gap) */
  value: { off: 0.3, swap: 0.36, in: 0.4, dur: 0.85, gap: 0.07 },
  /** the chart: taken apart over `out`, drawn in from `in` over `dur` */
  chart: { out: 0.45, in: 0.5, dur: 0.9 },
  /** the Done / Active / Queued words */
  rows: { swap: 0.12, dur: 0.3 },
  /** the body box changes height, and the line, readouts and step list under it glide (a step with a longer or shorter body) */
  reflow: { at: 0.4, dur: 0.7 },
};
/** the time a pixel cursor takes to cross a line (text-fx.ts D) */
const D = 480;

/** a flipping character shows random letters for FLIP seconds, a new one every TICK seconds */
const FLIP = 0.2;
const TICK = 0.045;
const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

/** a repeatable number from 0 to 1 for three whole numbers (so the same moment always looks the same) */
function hash3(a: number, b: number, c: number) {
  let h = Math.imul(a + 1, 374761393) ^ Math.imul(b + 1, 668265263) ^ Math.imul(c + 1, 2147483629);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/**
  The words `a` and `b` at `t` seconds into the change: slot by slot, a character that is the same
  in both stays put; a character that differs waits for its turn (left to right over `spread`
  seconds, with a little jitter), flips through random letters for FLIP seconds, then shows the
  new one. Where one word is longer, its extra slots flip from or to nothing. `key` tells words
  apart so that two words do not flip in step.
*/
function swapChars(a: string, b: string, t: number, spread: number, key: number) {
  const n = Math.max(a.length, b.length);
  let out = '';
  for (let j = 0; j < n; j++) {
    const ca = a[j] ?? '';
    const cb = b[j] ?? '';
    if (ca === cb) {
      out += ca;
      continue;
    }
    const s = (n > 1 ? j / (n - 1) : 0) * spread + hash3(key, j, 7) * 0.06;
    if (t < s) out += ca;
    else if (t >= s + FLIP) out += cb;
    else out += GLYPHS[Math.floor(hash3(key, j, 11 + Math.floor((t - s) / TICK)) * GLYPHS.length)];
  }
  return out;
}

/** the step 01 chart is a function of E (solution-entrance.ts): its grid and stems draw between these */
const CHART1_E0 = 1.0;
const CHART1_E1 = 2.5;

/** where the 302 x 120 SVG charts sit in the chart canvas, in design px (so they land where step 01's chart does); x is then stretched to the box (drawMark) */
const CHART_DX = 1;
const CHART_DY = 20;

interface Step {
  intro: string;
  readouts: string[][];
  hud: string[];
  status: string[];
  title: string;
}

export interface StepFx {
  /** the story crossed from step `from` to step `to` (0 to 4) */
  go(from: number, to: number): void;
  /** end the transition now, at its last frame */
  finish(): void;
  /** show step `a` as it is at rest: text, rows and chart, no motion */
  rest(a: number): void;
  /** draw the chart of the current step again (after a resize) */
  redraw(): void;
  busy(): boolean;
}

interface Options {
  steps: Step[];
  /** step 01's chart at E seconds of the entrance (Infinity = finished); `keepGrid` draws its four grid lines complete */
  chart1: (E: number, keepGrid?: boolean) => void;
  /** step 01's chart belongs to the entrance until it has finished */
  entranceDone: () => boolean;
  /** false with prefers-reduced-motion */
  animate: boolean;
}

/* ---------- the SVG charts, read as a list of marks ---------- */

type Mark =
  | { t: 'line'; x1: number; y1: number; x2: number; y2: number; rgb: number[]; a: number; dash: number[]; sx: number }
  | { t: 'circle'; cx: number; cy: number; r: number; rgb: number[]; a: number; sx: number }
  | { t: 'rect'; x: number; y: number; w: number; h: number; rgb: number[]; a: number; sx: number }
  | { t: 'path'; p: Path2D; bx0: number; by0: number; bx1: number; by1: number; rgb: number[]; a: number; dash: number[]; sx: number; small: boolean; pk?: number; pp?: Path2D };

const num = (el: Element, name: string, d = 0) => (el.hasAttribute(name) ? parseFloat(el.getAttribute(name)!) : d);

function parseChart(text: string): Mark[] {
  const doc = new DOMParser().parseFromString(text, 'image/svg+xml');
  const marks: Mark[] = [];
  const W = 302;
  doc.documentElement.querySelectorAll('line, circle, rect, path').forEach((el) => {
    const stroke = el.getAttribute('stroke');
    const fill = el.getAttribute('fill');
    const col = stroke || fill || '#E8E6E0';
    const rgb = hexRgb(col);
    const a = num(el, stroke ? 'stroke-opacity' : 'fill-opacity', 1);
    const dash = (el.getAttribute('stroke-dasharray') || '').split(/[ ,]+/).filter(Boolean).map(Number);
    switch (el.tagName.toLowerCase()) {
      case 'line': {
        const x1 = num(el, 'x1'), y1 = num(el, 'y1'), x2 = num(el, 'x2'), y2 = num(el, 'y2');
        marks.push({ t: 'line', x1, y1, x2, y2, rgb, a, dash, sx: Math.min(x1, x2) / W });
        break;
      }
      case 'circle': {
        const cx = num(el, 'cx');
        marks.push({ t: 'circle', cx, cy: num(el, 'cy'), r: num(el, 'r'), rgb, a, sx: cx / W });
        break;
      }
      case 'rect': {
        const x = num(el, 'x');
        marks.push({ t: 'rect', x, y: num(el, 'y'), w: num(el, 'width'), h: num(el, 'height'), rgb, a, sx: x / W });
        break;
      }
      default: {
        const d = el.getAttribute('d') || '';
        const n = (d.match(/-?\d*\.?\d+/g) || []).map(Number);
        const xs = n.filter((_, i) => i % 2 === 0);
        const ys = n.filter((_, i) => i % 2 === 1);
        const bx0 = Math.min(...xs), bx1 = Math.max(...xs), by0 = Math.min(...ys), by1 = Math.max(...ys);
        marks.push({ t: 'path', p: new Path2D(d), bx0, by0, bx1, by1, rgb, a, dash, sx: bx0 / W, small: bx1 - bx0 < 30 });
      }
    }
  });
  return marks;
}

/** a grid line: horizontal and as wide as the chart */
const isGridLine = (m: Mark) => m.t === 'line' && m.y1 === m.y2 && m.x1 <= 0.5 && m.x2 >= CHART_FRAME_W - 1.5;

/** how much of a mark is drawn, 0 to 1, at chart progress u (0 to 1). Marks further right come later. */
const CHART_SWEEP = 0.5;
const CHART_LAG = 0.12;
const CHART_SPAN = 0.38;
function markK(m: Mark, u: number, out: boolean) {
  // dots and small marks land after the line they belong to; going out they leave first
  const lag = m.t === 'circle' || m.t === 'rect' || (m.t === 'path' && m.small) ? CHART_LAG : 0;
  if (!out) return clamp((u - m.sx * CHART_SWEEP - lag) / CHART_SPAN);
  return 1 - clamp((u - (1 - m.sx) * CHART_SWEEP - (CHART_LAG - lag)) / CHART_SPAN);
}

/*
  The charts fill their box. The SVGs were drawn 302 wide, but the box is as wide as the sidebar
  (it follows the 12-column grid, the chart's own size follows the rem scale), so at most window
  sizes the two differ. Positions along x are stretched to the box (kx); everything else keeps its
  size: a dot stays square, a line stays 1px, a dash stays 2 and 3. The height needs nothing: the
  box is as tall as the chart at every window size, because both follow the rem scale.
*/

/** how the marks are laid on the box: the stretch of x, the box width (design px) and the size of a canvas pixel */
interface Fit {
  kx: number;
  boxW: number;
  /** canvas pixels per design px */
  dev: number;
  /** the left edge of a screen pixel (for rects) */
  snap(v: number): number;
}

function drawMark(c: CanvasRenderingContext2D, m: Mark, k: number, g: Fit) {
  if (k <= 0) return;
  const { kx, boxW } = g;
  const e = eo(k);
  const col = `rgb(${m.rgb[0]},${m.rgb[1]},${m.rgb[2]})`;
  /** an x of the SVG, stretched to the box */
  const X = (x: number) => (x + CHART_DX) * kx;
  /*
    1px lines and the squares on them are laid out in whole canvas pixels (pixelMark in solution-util.ts), so a
    square is square and dead centre on its line. pxX and pxY: the first canvas pixel of the line at an x or a y
  */
  const px = pixelMark(g.dev).line;
  const pxX = (x: number) => Math.round(X(x) * g.dev - px / 2);
  const pxY = (y: number) => Math.round((y + CHART_DY) * g.dev - px / 2);
  c.globalAlpha = m.a;
  c.lineWidth = 1;
  switch (m.t) {
    case 'line': {
      // vertical lines grow up from their lower end, horizontal ones from the left
      let { y1, y2 } = m;
      if (m.x1 === m.x2 && y1 < y2) [y1, y2] = [y2, y1];
      // a horizontal line that spans the chart spans the box, edge to edge
      const flat = m.y1 === m.y2;
      const upright = m.x1 === m.x2;
      if (flat) y1 = y2 = (pxY(m.y1) + px / 2) / g.dev - CHART_DY;
      const xa = flat && m.x1 <= 0.5 ? 0 : upright ? (pxX(m.x1) + px / 2) / g.dev : X(m.x1);
      const xb = flat && m.x2 >= CHART_FRAME_W - 1.5 ? boxW : upright ? xa : X(m.x2);
      if (flat || upright) c.lineWidth = px / g.dev;
      c.strokeStyle = col;
      c.setLineDash(m.dash);
      c.beginPath();
      c.moveTo(xa, y1);
      c.lineTo(xa + (xb - xa) * e, y1 + (y2 - y1) * e);
      c.stroke();
      c.setLineDash([]);
      break;
    }
    case 'circle': {
      // the dots are squares, as step 01's chart draws them (user, 2026-12-10)
      const { edge, side } = pixelMark(g.dev, m.r * 2);
      const d = side / g.dev;
      const x = (pxX(m.cx) - edge) / g.dev;
      const y = (pxY(m.cy) - edge) / g.dev - CHART_DY;
      c.fillStyle = col;
      c.fillRect(x + (d * (1 - e)) / 2, y + (d * (1 - e)) / 2, d * e, d * e);
      break;
    }
    case 'rect': {
      c.fillStyle = col;
      if (m.w <= 1 && m.h <= 1) {
        // the faint 1px squares sit on the rows' lines: as wide as a line, on its pixels
        const d = px / g.dev;
        const x = pxX(m.x + m.w / 2) / g.dev;
        const y = pxY(m.y + m.h / 2) / g.dev - CHART_DY;
        c.fillRect(x + (d * (1 - e)) / 2, y + (d * (1 - e)) / 2, d * e, d * e);
        break;
      }
      // other rects keep their width; a wide one stretches
      const w = m.w > 4 ? m.w * kx : m.w;
      c.fillRect(g.snap(X(m.x)) + (w * (1 - e)) / 2, m.y + (m.h * (1 - e)) / 2, w * e, m.h * e);
      break;
    }
    case 'path': {
      c.strokeStyle = col;
      c.setLineDash(m.dash);
      c.save();
      if (m.small) {
        // a small mark moves to its stretched place and keeps its shape
        const cx = (m.bx0 + m.bx1) / 2, cy = (m.by0 + m.by1) / 2;
        c.translate(X(cx), cy);
        c.scale(e, e);
        c.translate(-cx, -cy);
        c.stroke(m.p);
      } else {
        // a curve is stretched as geometry (not as a drawing), so its stroke stays 1px
        if (m.pk !== kx || !m.pp) {
          m.pp = new Path2D();
          m.pp.addPath(m.p, new DOMMatrix([kx, 0, 0, 1, CHART_DX * kx, 0]));
          m.pk = kx;
        }
        c.beginPath();
        c.rect(X(m.bx0) - 2, m.by0 - 2, (X(m.bx1) - X(m.bx0) + 4) * e, m.by1 - m.by0 + 4);
        c.clip();
        c.stroke(m.pp);
      }
      c.restore();
      c.setLineDash([]);
      break;
    }
  }
}

/* ---------- the big title: dots sweep over it, the text changes underneath, the dots clear ---------- */

const T_IN = 520;
const T_HOLD = 60;
const T_OUT = 560;

function titleSwap(line: HTMLElement, txt: HTMLElement, o: { dot: string; mask: string; next: string }) {
  const cv = document.createElement('canvas');
  cv.className = 'fx-dots';
  cv.setAttribute('aria-hidden', 'true');
  line.appendChild(cv);
  let ctx = cv.getContext('2d')!;
  let W = 0;
  let H = 0;
  let g = dotGrid(0);
  let dots: { x: number; y: number; a: number; b: number }[] = [];
  let swapped = false;

  const layout = () => {
    const r = line.getBoundingClientRect();
    W = Math.round(r.width);
    H = Math.round(r.height);
    ctx = sizeCanvas(cv, W, H); // dot-grid.ts: exact size, dots touch (no gap)
    g = dotGrid(H);
    // the title is right aligned: the columns are counted from the right edge, so the dots keep
    // their places when the new title has another width
    const cols = Math.ceil(W / g.S);
    dots = [];
    for (let c = 0; c <= cols; c++) {
      for (const y of g.rows) {
        if (Math.random() < 0.05) continue;
        dots.push({ x: W - (c + 1) * g.S, y, a: (1 - c / cols) * 0.82 + Math.random() * 0.18, b: (1 - c / cols) * 0.6 + Math.random() * 0.4 });
      }
    }
  };
  layout();

  return {
    render(ms: number) {
      if (!swapped && ms >= T_IN + T_HOLD / 2) {
        txt.textContent = o.next;
        swapped = true;
        layout();
      }
      ctx.clearRect(0, 0, W, H);
      const pin = eo(clamp(ms / T_IN));
      const pout = ms > T_IN + T_HOLD ? eo(clamp((ms - T_IN - T_HOLD) / T_OUT)) : 0;
      paintDots(ctx, g, H, dots.filter((d) => pin >= d.a && pout < d.b), o.dot, o.mask);
    },
    done() {
      cv.remove();
      txt.textContent = o.next;
    },
  };
}

/* ---------- the engine ---------- */

export function initStepTransition(root: HTMLElement, o: Options): StepFx {
  const q = <T extends HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const qa = <T extends HTMLElement>(s: string) => [...root.querySelectorAll<T>(s)];
  const steps = o.steps;

  const intro = q('[data-bind="intro"]');
  const readouts = qa('[data-readout]').map((el) => ({
    dt: el.querySelector<HTMLElement>('[data-bind="label"]')!,
    dd: el.querySelector<HTMLElement>('[data-bind="value"]')!,
  }));
  const hudTitle = q('[data-bind="hud-title"]');
  const hudStart = q('[data-bind="hud-start"]');
  const hudEnd = q('[data-bind="hud-end"]');
  const chartCv = q<HTMLCanvasElement>('.how__hud-canvas');
  const chart = chartCv.getContext('2d')!;
  const status = [0, 1, 2].map((i) => q(`[data-bind="status-${i}"]`));
  const titleLine = q('.how__title-line');
  const titleTxt = q('[data-bind="title"]');
  const rows = qa('[data-step-row]');

  const CREAM = token('--cream');
  const INK = token('--ink');
  const ORANGE = token('--orange');
  const ds = () => (parseFloat(getComputedStyle(document.documentElement).fontSize) || 10) / 10;

  const WORDS: Record<string, string> = { done: 'Done', active: 'Active', queued: 'Queued' };
  const stateOf = (i: number, a: number) => (i < a ? 'done' : i === a ? 'active' : 'queued');

  /*
    The body sets how far everything under it sits: the box of the body (.how__intro) is as tall as
    its text, so the line, the readouts and the step list under it follow its length (40px of space
    around the line, as in Figma). When a step has a longer or shorter body, the box does not jump:
    during the change its height runs from the old text's height to the new one's (TM.reflow), and
    everything under it glides with it.
  */
  const introBox = intro.closest<HTMLElement>('.how__intro');
  let probe: HTMLElement | null = null;
  /** the height the body box has with the text of step `a` (measured on a hidden copy of the box) */
  const boxHeight = (a: number) => {
    if (!introBox) return 0;
    if (!probe) {
      probe = introBox.cloneNode(true) as HTMLElement;
      probe.removeAttribute('data-bind');
      probe.querySelectorAll('[data-bind]').forEach((e) => e.removeAttribute('data-bind'));
      probe.setAttribute('aria-hidden', 'true');
      probe.style.cssText = 'position:absolute;left:0;top:0;height:auto;visibility:hidden;pointer-events:none';
      introBox.parentElement!.appendChild(probe);
    }
    probe.style.width = `${introBox.offsetWidth}px`;
    probe.querySelector<HTMLElement>('.how__intro-text')!.textContent = steps[a].intro;
    return probe.offsetHeight;
  };
  let boxFrom = 0;
  let boxTo = 0;

  /* ----- the SVG charts: read once, drawn on the HUD canvas ----- */
  const charts: (Mark[] | null)[] = [null, null, null, null, null];
  let current = 0;
  let playing = false;
  // each address is written out in full, so the build can stamp it (scripts/stamp.mjs)
  const CHART_FILES: Record<number, string> = {
    2: '/graphics/how/step2-chart.svg',
    3: '/graphics/how/step3-chart.svg',
    4: '/graphics/how/step4-chart.svg',
    5: '/graphics/how/step5-chart.svg',
  };
  [2, 3, 4, 5].forEach((n) => {
    fetch(CHART_FILES[n])
      .then((r) => r.text())
      .then((t) => {
        charts[n - 1] = parseChart(t);
        if (!playing && current === n - 1) drawChart(n - 1, 1, false);
      })
      .catch(() => {});
  });

  /** the y of every grid line step `a`'s chart has (null: not read yet) */
  const gridOf = (a: number): number[] | null => {
    if (a === 0) return CHART_GRID_Y;
    const marks = charts[a];
    return marks ? marks.filter(isGridLine).map((m) => (m as { y1: number }).y1) : null;
  };
  /** does the chart `other` have a grid line at y? */
  const sharesLine = (other: number, y: number) => other >= 0 && !!gridOf(other)?.includes(y);

  /**
    step `a`'s chart at progress u (1 = drawn); `out` takes it apart instead of drawing it in.
    `other` is the chart it changes to or from: grid lines that chart has as well are drawn complete
    the whole time, so they do not move while everything else comes apart or draws in.
  */
  function drawChart(a: number, u: number, out: boolean, other = -1) {
    if (a === 0) {
      // step 01 is the entrance's chart, as a function of E
      if (!o.entranceDone() && u >= 1 && !out) return;
      const keep = other >= 0 && CHART_GRID_Y.every((y) => sharesLine(other, y));
      o.chart1(u >= 1 && !out ? Infinity : out ? CHART1_E1 - (CHART1_E1 - CHART1_E0) * u : CHART1_E0 + (CHART1_E1 - CHART1_E0) * u, keep);
      return;
    }
    const { w, h, dpr } = fitPixels(chartCv, chart);
    chart.clearRect(0, 0, w, h);
    const marks = charts[a];
    if (!marks) return;
    const kept = other >= 0 ? new Set(CHART_GRID_Y.filter((y) => sharesLine(other, y))) : null;
    const s = ds();
    const boxW = w / s; // the box in design px; the marks are stretched to it
    const dev = s * dpr; // screen pixels per design px
    const g: Fit = {
      kx: boxW / CHART_FRAME_W,
      boxW,
      dev,
      snap: (v) => Math.round(v * dev) / dev,
    };
    chart.save();
    chart.scale(s, s);
    chart.translate(0, CHART_DY);
    for (const m of marks) {
      const stays = kept && isGridLine(m) && kept.has((m as { y1: number }).y1);
      drawMark(chart, m, stays ? 1 : out ? markK(m, u, true) : u >= 1 ? 1 : markK(m, u, false), g);
    }
    chart.restore();
  }

  /* ----- text helpers ----- */
  const set = (el: HTMLElement, text: string) => {
    if (el.textContent !== text) el.textContent = text;
  };
  const typed = (el: HTMLElement, text: string, k: number) => set(el, k <= 0 ? '' : k >= 1 ? text : text.slice(0, Math.ceil(text.length * k)));
  const counted = (el: HTMLElement, full: string, k: number) => set(el, k <= 0 ? '' : k >= 1 ? full : fmtNum(full, k));

  /* ----- built things, taken down again at the end ----- */
  let split: SplitText | null = null;
  let paraFx: Fx[] = [];
  let paraShows = -1; // which step's paragraph is built (-1 none)
  let titleFx: ReturnType<typeof titleSwap> | null = null;

  const teardownPara = () => {
    paraFx.forEach((f) => f.done());
    paraFx = [];
    split?.revert();
    split = null;
    paraShows = -1;
  };
  const buildPara = (a: number) => {
    teardownPara();
    intro.textContent = steps[a].intro;
    split = SplitText.create(intro, { type: 'lines', linesClass: 'fx-line' });
    paraFx = split.lines.map((l) => cursorReveal(l as HTMLElement, { color: CREAM, u: ds() }));
    paraShows = a;
  };
  /** step `a` as it is at rest */
  function applyFinal(a: number) {
    const S = steps[a];
    teardownPara();
    intro.textContent = S.intro;
    if (introBox) introBox.style.height = ''; // back to the height of its text
    status.forEach((s, i) => set(s, S.status[i]));
    readouts.forEach((r, i) => {
      set(r.dt, S.readouts[i][0]);
      set(r.dd, S.readouts[i][1]);
    });
    set(hudTitle, S.hud[0]);
    set(hudStart, S.hud[1]);
    set(hudEnd, S.hud[2]);
    titleFx?.done();
    titleFx = null;
    titleTxt.textContent = S.title;
    rows.forEach((row, i) => {
      const st = stateOf(i, a);
      row.dataset.state = st;
      row.querySelector<HTMLElement>('[data-bind="row-status"]')!.textContent = WORDS[st];
    });
    current = a;
    drawChart(a, 1, false);
  }

  /* ----- the transition ----- */
  let from = 0;
  let to = 0;
  let T = 0;
  let tween: gsap.core.Tween | null = null;

  const render = (t: number) => {
    const A = steps[from];
    const B = steps[to];

    // paragraph: the cursor runs back along each line, then the new text types on behind it
    if (t < TM.para.swap) {
      if (paraShows !== from) buildPara(from);
      paraFx.forEach((f, i) => {
        const k = clamp((t - i * TM.para.gap) / TM.para.out);
        f.render(k <= 0 ? D + 300 : D * (1 - eio(k)));
      });
    } else {
      if (paraShows !== to) buildPara(to);
      paraFx.forEach((f, i) => f.render((t - (TM.para.swap + i * TM.para.inGap)) * 1000));
    }

    // the body box runs from the height of the old text to the height of the new one, and drags
    // everything under it along (nothing happens when both bodies have the same number of lines)
    if (introBox && boxFrom !== boxTo) {
      introBox.style.height = `${boxFrom + (boxTo - boxFrom) * eio(clamp((t - TM.reflow.at) / TM.reflow.dur))}px`;
    }

    // status lines: the characters that differ flip to their new letters
    status.forEach((el, i) => {
      set(el, swapChars(A.status[i], B.status[i], t - (TM.status.at + i * TM.status.gap), TM.status.spread, 20 + i));
    });

    // readouts: the label flips, the number counts
    readouts.forEach((r, i) => {
      set(r.dt, swapChars(A.readouts[i][0], B.readouts[i][0], t - (TM.label.at + i * TM.label.gap), TM.label.spread, 30 + i));
      const vo = TM.value;
      if (t < vo.swap) counted(r.dd, A.readouts[i][1], 1 - eo(clamp((t - i * 0.04) / vo.off)));
      else counted(r.dd, B.readouts[i][1], eo(clamp((t - (vo.in + i * vo.gap)) / vo.dur)));
    });

    // step list
    rows.forEach((row, i) => {
      const was = stateOf(i, from);
      const now = stateOf(i, to);
      const label = row.querySelector<HTMLElement>('[data-bind="row-status"]')!;
      if (t < TM.rows.swap) {
        if (row.dataset.state !== was) row.dataset.state = was;
        set(label, WORDS[was]);
      } else {
        if (row.dataset.state !== now) row.dataset.state = now;
        typed(label, WORDS[now], was === now ? 1 : clamp((t - TM.rows.swap) / TM.rows.dur));
      }
    });

    // mini chart: its words flip, then the chart
    [hudTitle, hudStart, hudEnd].forEach((el, i) => {
      set(el, swapChars(A.hud[i], B.hud[i], t - (TM.hud.at + i * TM.hud.gap), TM.hud.spread, 40 + i));
    });
    const c = TM.chart;
    if (t < c.out) drawChart(from, clamp(t / c.out), true, to);
    else if (t < c.in) drawChart(to, 0, false, from); // nothing but the lines both charts share
    else drawChart(to, clamp((t - c.in) / c.dur), false, from);

    // the big title
    if (!titleFx) {
      set(titleTxt, A.title);
      titleFx = titleSwap(titleLine, titleTxt, { dot: ORANGE, mask: INK, next: B.title });
    }
    titleFx.render(t * 1000);
  };

  const finish = () => {
    if (!playing) return;
    tween?.kill();
    tween = null;
    playing = false;
    applyFinal(to);
    root.classList.remove('is-step-fx');
  };

  const begin = (a: number, b: number) => {
    finish();
    from = a;
    to = b;
    current = b;
    playing = true;
    root.classList.add('is-step-fx');
    paraShows = -1;
    boxFrom = boxHeight(a);
    boxTo = boxHeight(b);
  };

  const api: StepFx = {
    go(a, b) {
      if (!o.animate) {
        applyFinal(b);
        return;
      }
      begin(a, b);
      T = 0;
      render(0);
      const state = { T: 0 };
      tween = gsap.to(state, {
        T: END,
        duration: END,
        ease: 'none',
        onUpdate: () => render(state.T),
        onComplete: finish,
      });
    },
    finish,
    rest(a) {
      finish();
      applyFinal(a);
    },
    redraw() {
      if (!playing) drawChart(current, 1, false);
    },
    busy: () => playing,
  };

  if (import.meta.env?.DEV) {
    // dev only: window.__stepFx.seek(0, 1, 0.6) shows the change from step 01 to 02 at 0.6 s and holds it there
    (window as unknown as Record<string, unknown>).__stepFx = {
      seek(a: number, b: number, t: number) {
        begin(a, b);
        render(t);
      },
      go: api.go,
      finish,
      rest: api.rest,
    };
  }
  return api;
}
