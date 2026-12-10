/*
  Products ("Four products. One layer."): the layer stack picture (motion spec v2).

  Ported from reference/products/reference/products-layers.js (the source of truth for every
  number; spec: reference/products/products-layers-spec.md). The four exports in
  public/graphics/products/ are fetched and put into the page as inline SVG (no <img>), and the
  new layer's own elements are animated in place:

    level 0  product-layers.svg   strata Foundation   just there, it never builds
    level 1  data-shelf.svg       Marketplace
    level 2  rule-book.svg        Governance
    level 3  ai-layer.svg         AI Agents

  Each export already holds the levels below it (one <g opacity="0.3"> each, with their full-ink
  outlines), the empty levels above it (ghost outlines at 18%) and the new layer in full ink. The
  end state of level N is the export of level N as it is. build() sorts the elements of the new
  layer by their Figma attributes (plane, outline, dot, diag, line, cell, risers, dim, lower
  outlines); draw() puts them in the state of one moment.

  One click is one animation, any distance:
    up    build(target, 'build', current) played forwards. A jump of 2 or more levels is a skip:
          the risers climb past the levels in between (CLIMB ms more per extra level, every later
          stage waits) and each level in between fades in to 30% as they pass (SWEEP ms).
    down  build(current, 'build', target) played backwards, DOWN times faster; then the target is
          shown finished.
    a click while it moves retargets from exactly where it is (go()), never back to the start.

  Reduced motion: no build, the finished export of the open item is swapped in.

  Phone (spec v2.1, section 7): the same build and the same timeline, seen through a window two
  levels tall (mobPrep / mobFrame). The stack slides down a level as the edges climb, so the open
  layer is always in the top slot and the one before it in the bottom slot at 30%. Tab 1 shows
  Foundation with the empty level above it.

  Numbers to tune: BASE (overall speed), DOWN (going down), CLIMB (extra climb per skipped level)
  and SWEEP (fade of a skipped level). Every time inside build() / draw() is the reference's,
  written in its own units (ms before BASE).
*/

import { isPhone, isTablet } from './viewport';

const NS = 'http://www.w3.org/2000/svg';
/** the height of one level: the box's vertical edges rise this far from the level below */
const LIFT = 105.714;
/** everything runs this much faster than the times written below: 1 / 1.2 is 1.2x faster */
export const BASE = 1 / 1.2;
/** going down the stack (the build played backwards) runs this much faster than going up */
export const DOWN = 1.2;
/** ms the climb of the box edges takes for each extra level of a skip; every later stage waits for it */
export const CLIMB = 260;
/** ms a skipped level takes to fade in (up) or out (down) as the edges pass it */
export const SWEEP = 380;

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
/** power3 out, and power3 in-out */
const eo = (t: number) => 1 - Math.pow(1 - t, 3);
const eio = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
/** the t (0 to 1) at which eio(t) reaches y */
function invEio(y: number) {
  let lo = 0;
  let hi = 1;
  for (let n = 0; n < 30; n++) {
    const m = (lo + hi) / 2;
    if (eio(m) < y) lo = m;
    else hi = m;
  }
  return lo;
}
/** ms the box edges take to rise through h levels */
const riseOf = (h: number) => 520 + CLIMB * (h - 1);

type Pt = [number, number];
type Kind = 'plane' | 'outline' | 'dot' | 'diag' | 'line' | 'cell';

interface Item {
  e: SVGGraphicsElement;
  kind: Kind;
  b: DOMRect;
  cx: number;
  cy: number;
  d0: string | null;
  orange: boolean;
  /** corners of a closed 4-corner line (it grows out of them) */
  P?: Pt[] | null;
  /** length of any other line (it draws along it) */
  len?: number;
  t0?: number;
  /** last opacity written, so an unchanged value is not written again */
  o?: number;
}

interface Riser {
  e: SVGGraphicsElement;
  x: number;
  lo: number;
  hi: number;
  from: number;
}

/** a level skipped by the build: its dim group fades in at tp (ms into the build) */
interface Skipped {
  k: number;
  g: SVGGraphicsElement;
  tp: number;
}

interface Scene {
  /** the level this build ends on (its top) */
  i: number;
  /** how many levels it climbs: 1 normally, 2 or more is a skip */
  hops: number;
  /** extra ms of climb for a skip */
  X: number;
  /** the level it builds up from */
  base: number;
  svg: SVGSVGElement;
  dim: SVGGraphicsElement[];
  /** full-ink outlines of the levels below, tagged with their level (0 = bottom) */
  lowerOut: Array<{ e: SVGGraphicsElement; k: number; o?: string }>;
  sweep: Skipped[];
  items: Item[];
  cells: Item[];
  out: Item;
  PL: Pt[];
  ov: { E: SVGPathElement };
  risers: Riser[];
  top: number;
  END: number;
  /** when it started (clock ms), moved when the direction turns */
  t0: number;
  dir: 1 | -1;
  done: boolean;
  /** shown finished at once, nothing plays */
  instant: boolean;
  /** the sort failed on this export: it is shown as it is */
  fallback?: boolean;
  onEnd?: (() => void) | null;
  /** phone: the two-level window this build is seen through */
  mob?: Window2 | null;
}

/** the group that slides, and everything that belongs to one level (so it can fade outside the window) */
interface Window2 {
  cam: SVGGElement;
  tags: Array<
    | { kind: 'dim' | 'ghost'; k: number; e: SVGGraphicsElement }
    | { kind: 'lower'; k: number; e: SVGGraphicsElement; w: { o?: string } }
  >;
}

/** a simple closed 4-corner shape? return its corners, so it can grow out of them */
function corners(d: string): Pt[] | null {
  if (!/^M[\d.\s]+(L[\d.\s]+){3,4}Z?$/.test(d.trim())) return null;
  const n = d.match(/-?\d+\.?\d*/g)!.map(Number);
  const P: Pt[] = [];
  for (let k = 0; k < n.length; k += 2) P.push([n[k], n[k + 1]]);
  if (P.length === 5) P.pop();
  return P.length === 4 ? P : null;
}

/** path for a 4-corner shape at growth k: from every corner, both edges run toward the edge midpoints */
function cornerPath(P: Pt[], k: number) {
  let s = '';
  for (let a = 0; a < 4; a++) {
    for (const b of [(a + 1) % 4, (a + 3) % 4]) {
      const mx = (P[a][0] + P[b][0]) / 2;
      const my = (P[a][1] + P[b][1]) / 2;
      s += `M${P[a][0]} ${P[a][1]}L${(P[a][0] + (mx - P[a][0]) * k).toFixed(2)} ${(P[a][1] + (my - P[a][1]) * k).toFixed(2)}`;
    }
  }
  return s;
}

function line(svg: SVGSVGElement, col = '#1C1C1B') {
  const p = document.createElementNS(NS, 'path');
  p.setAttribute('stroke', col);
  p.setAttribute('fill', 'none');
  svg.appendChild(p);
  return p;
}

/*
  Phone: crop the picture to a box two levels tall and put everything in one group that slides.
  `i` is the level the export ends on, `out` the outline of that level.
*/
function mobPrep(svg: SVGSVGElement, i: number, out: Item, PL: Pt[], dim: SVGGraphicsElement[], lowerOut: Scene['lowerOut'], items: Item[], risers: Riser[]): Window2 {
  const [PB, PR, PF, PLf] = PL;
  const H = PF[1] - PB[1];
  const Y0 = PB[1] + LIFT * i; // top corner of level 0
  const pad = 6;
  const y1 = Y0 - LIFT - pad;
  const y2 = Y0 + H + pad;
  svg.setAttribute('viewBox', `${(PLf[0] - pad).toFixed(2)} ${y1.toFixed(2)} ${(PR[0] - PLf[0] + 2 * pad).toFixed(2)} ${(y2 - y1).toFixed(2)}`);
  svg.removeAttribute('width');
  svg.removeAttribute('height');
  let defs = svg.querySelector('defs');
  if (!defs) {
    defs = document.createElementNS(NS, 'defs');
    svg.insertBefore(defs, svg.firstChild);
  }
  // The clip is the two-level box itself: the top slot's back corner and sides, down to the bottom slot's
  // sides and front corner. So the box's verticals stop at the bottom layer (Figma 677:27665).
  const cp = document.createElementNS(NS, 'clipPath');
  cp.id = 'products-window';
  cp.setAttribute('clipPathUnits', 'userSpaceOnUse');
  const d0 = LIFT * i;
  const e = 1.5;
  const P: Pt[] = [
    [PB[0], PB[1] + d0 - LIFT - e],
    [PR[0] + e, PR[1] + d0 - LIFT - e],
    [PR[0] + e, PR[1] + d0 + e],
    [PF[0], PF[1] + d0 + e],
    [PLf[0] - e, PLf[1] + d0 + e],
    [PLf[0] - e, PLf[1] + d0 - LIFT - e],
  ];
  const shape = document.createElementNS(NS, 'polygon');
  shape.setAttribute('points', P.map((p) => p.map((v) => v.toFixed(2)).join(',')).join(' '));
  cp.appendChild(shape);
  defs.appendChild(cp);
  const clip = document.createElementNS(NS, 'g');
  const cam = document.createElementNS(NS, 'g');
  clip.setAttribute('clip-path', 'url(#products-window)');
  [...svg.children].filter((el) => el !== defs).forEach((el) => cam.appendChild(el));
  clip.appendChild(cam);
  svg.appendChild(clip);
  // tag everything that belongs to one level
  const skip = new Set<Element>([...items.map((it) => it.e), ...risers.map((r) => r.e), ...lowerOut.map((o) => o.e), ...dim, out.e]);
  const tags: Window2['tags'] = [];
  dim.forEach((g, k) => tags.push({ kind: 'dim', k, e: g }));
  lowerOut.forEach((w) => tags.push({ kind: 'lower', k: w.k, e: w.e, w }));
  ([...cam.children] as SVGGraphicsElement[]).forEach((el) => {
    if (skip.has(el) || el.tagName !== 'path') return;
    const b = el.getBBox();
    if (b.width < 360) return; // verticals: the clip handles them
    tags.push({ kind: 'ghost', k: Math.round((Y0 - b.y) / LIFT), e: el }); // ghost and box outlines
  });
  return { cam, tags };
}

/** put the window at one moment: `lv` is how many levels the box edges have risen above the base */
function mobFrame(s: Scene, lv: number) {
  const wb = Math.max(0, s.base - 1 + lv); // the level in the bottom slot, moving with the edges
  s.mob!.cam.setAttribute('transform', `translate(0 ${(LIFT * wb).toFixed(2)})`);
  for (const g of s.mob!.tags) {
    const vis = g.k < wb ? clamp(1 - (wb - g.k)) : g.k > wb + 1 ? clamp(1 - (g.k - wb - 1)) : 1;
    let o = vis;
    if (g.kind === 'dim') o = +(g.e.getAttribute('opacity') ?? 1) * vis;
    else if (g.kind === 'lower') o = (g.w.o ? +g.w.o : 1) * vis; // draw() keeps its own value in w.o
    g.e.style.opacity = o.toFixed(3);
  }
}

/* ---------- desktop: the layers of the picture can be pointed at ---------- */

/** the corners of the bottom layer in the exports (viewBox 369 x 531): back, right, front, left */
const GROUND: Pt[] = [
  [184.107, 317.719],
  [367.214, 423.433],
  [184.107, 529.147],
  [1, 423.433],
];

/**
  The picture as a second set of tabs (desktop; user, 2026-12-11). A clear sheet over it has one diamond per layer.
  Pointing at a layer that is not open darkens it to about half of the open one, a click asks for it.
    above the open layer   its faint outline (18%) goes to 50%
    below the open layer   its outline is already full, so what is on it goes from 30% to 50%
  Where two diamonds overlap the open layer wins, then the higher one. The tabs stay the way in from the keyboard.
*/
export function layerPicker(fig: HTMLElement, onPick: (level: number) => void) {
  const sheet = document.createElementNS(NS, 'svg');
  sheet.setAttribute('class', 'fig__pick');
  sheet.setAttribute('viewBox', '0 0 369 531');
  sheet.setAttribute('aria-hidden', 'true');
  const planes = [0, 1, 2, 3].map((k) => {
    const p = document.createElementNS(NS, 'polygon');
    p.setAttribute('points', GROUND.map(([x, y]) => `${x},${(y - LIFT * k).toFixed(3)}`).join(' '));
    p.setAttribute('stroke', '#1C1C1B');
    p.setAttribute('data-level', String(k));
    p.setAttribute('data-cursor-item', String(k + 1)); // the cursor counts it, as over its tab
    p.setAttribute('data-cursor-pick', '');
    sheet.appendChild(p);
    return p;
  });
  fig.appendChild(sheet);

  let open = 0;
  let over = -1;
  const paint = () => {
    planes.forEach((p, k) => p.classList.toggle('is-over', k === over && k > open));
    // the levels under the open one are the groups of the picture, bottom one first
    fig.querySelectorAll('.fig__svg > svg > g[opacity]').forEach((g, k) => g.classList.toggle('is-over', k === over && k < open));
  };
  const level = (e: Event) => Number((e.target as Element).getAttribute('data-level') ?? -1);
  sheet.addEventListener('pointermove', (e) => {
    over = level(e);
    paint();
  });
  sheet.addEventListener('pointerleave', () => {
    over = -1;
    paint();
  });
  sheet.addEventListener('click', (e) => {
    const k = level(e);
    if (k >= 0) onPick(k);
  });

  return {
    /** the open layer changed: its diamond goes to the top of the sheet */
    set(k: number) {
      open = k;
      planes.forEach((p, i) => i !== k && sheet.appendChild(p));
      sheet.appendChild(planes[k]);
      paint();
    },
  };
}

interface Options {
  /** the four exports, level 0 first */
  urls: string[];
  /** the level to show on load (0 to 3) */
  tab: number;
  /** false: no build, the finished export is swapped in */
  animate: boolean;
}

export function initProductsLayers(fig: HTMLElement, opts: Options) {
  const host = fig.querySelector<HTMLElement>('.fig__svg')!;
  const animate = opts.animate;
  const mobile = isPhone() || isTablet(); // both see the stack through the window of two levels
  const clock = { now: () => performance.now() };
  /** 1 / 1.2 normally; four times that is the "slow" used to photograph a build */
  let slow = BASE;

  let templates: HTMLTemplateElement[] = [];
  let loaded = false;
  /** the level shown, or the top of the build that is running; -1 until the files are in */
  let cur = -1;
  let target = opts.tab;
  let scene: Scene | null = null;
  let raf = 0;
  const counts: Record<string, number>[] = [];

  let virt = false;
  let vt = 0;

  let resolveReady: () => void;
  const ready = new Promise<void>((res) => (resolveReady = res));

  /* ---------- files ---------- */

  function load() {
    Promise.all(
      opts.urls.map((u) =>
        fetch(u).then((r) => {
          if (!r.ok) throw new Error(`${u}: ${r.status}`);
          return r.text();
        }),
      ),
    )
      .then((texts) => {
        templates = texts.map((t) => {
          const tpl = document.createElement('template');
          tpl.innerHTML = t;
          return tpl;
        });
        loaded = true;
        cur = target;
        build(cur, 'static');
        fig.dataset.live = '';
        resolveReady();
        kick();
      })
      // the first <img> stays on screen
      .catch((err) => console.warn('products layers:', err));
  }

  // the files are about 1.2 MB together: fetch them when the section is near, not at page load
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        io.disconnect();
        load();
      },
      { rootMargin: '150% 0px' },
    );
    io.observe(fig);
  } else {
    load();
  }

  /* ---------- build one level ---------- */

  /** mode: 'build' (animate in), 'static' (show finished); base: the level it builds up from (default i - 1) */
  function build(i: number, mode: 'build' | 'static', base?: number | null) {
    const hops = base == null ? 1 : Math.max(1, i - base);
    const svg = templates[i].content.firstElementChild!.cloneNode(true) as SVGSVGElement;
    host.replaceChildren(svg);
    const kids = [...svg.children] as SVGGraphicsElement[];
    const dim = kids.filter((e) => e.tagName === 'g' && e.getAttribute('opacity') === '0.3');
    const plane = kids.find((e) => e.getAttribute('fill') === '#E8E6E0' && e.getAttribute('fill-opacity') === '0.88');
    if (!plane) return fallback(i, svg, dim, mode, 'no plane');
    const planeIdx = kids.indexOf(plane);
    const top = plane.getBBox().y;
    const isFrame = (e: Element) =>
      e.getAttribute('stroke-opacity') === '0.18' ||
      (!!e.getAttribute('stroke') && !e.getAttribute('stroke-opacity') && /^M[\d.]+ [\d.]+V[\d.]+$/.test(e.getAttribute('d')!));
    const isLowerOutline = (e: SVGGraphicsElement) =>
      e.getAttribute('stroke') === '#1C1C1B' &&
      !e.getAttribute('stroke-opacity') &&
      !e.getAttribute('fill') &&
      e.getBBox().width > 360 &&
      e.getBBox().y > top + 50;
    const active = kids.filter((e, k) => e.tagName === 'path' && !isFrame(e) && !isLowerOutline(e) && k >= planeIdx);
    const items: Item[] = active.map((e) => {
      const b = e.getBBox();
      const fill = e.getAttribute('fill');
      const st = e.getAttribute('stroke');
      const fo = e.getAttribute('fill-opacity');
      const so = e.getAttribute('stroke-opacity');
      let kind: Kind;
      if (e === plane) kind = 'plane';
      else if (st && !fill && b.width > 360) kind = 'outline';
      else if (fill === '#1C1C1B' && fo === '0.28' && b.width < 2) kind = 'dot';
      else if (so === '0.12') kind = 'diag';
      else if (st && (!fill || fill === 'none')) kind = 'line';
      else kind = 'cell';
      return { e, kind, b, cx: b.x + b.width / 2, cy: b.y + b.height / 2, d0: e.getAttribute('d'), orange: fill === '#E2572B' || st === '#E2572B' };
    });
    // lines: 4-corner shapes grow from their corners; everything else draws along its length
    items
      .filter((it) => it.kind === 'line' || it.kind === 'diag')
      .forEach((it) => {
        it.P = it.kind === 'line' ? corners(it.d0!) : null;
        if (!it.P) {
          it.len = (it.e as SVGGeometryElement).getTotalLength();
          it.e.style.strokeDasharray = `${it.len} ${it.len}`;
        }
      });
    const lines = items.filter((it) => it.kind === 'line').sort((a, b) => a.b.y - b.b.y);
    lines.forEach((it, k) => (it.t0 = 1000 + (k / Math.max(1, lines.length - 1)) * 420));
    // cells switch on row by row (iso rows are about 5.3px apart), back to front, hard: no scaling, no bounce
    const cells = items.filter((it) => it.kind === 'cell');
    const rows = [...new Set(cells.map((c) => Math.round(c.cy / 5.3)))].sort((a, b) => a - b);
    cells.forEach(
      (c) => (c.t0 = 1150 + (rows.indexOf(Math.round(c.cy / 5.3)) / Math.max(1, rows.length - 1)) * 520 + (c.orange ? 80 : 0)), // all rows within 520ms
    );
    // the new layer's diamond: corners
    const out = items.find((it) => it.kind === 'outline');
    const PL = out ? corners(out.d0!) : null; // [back, right, front, left] as Figma writes them
    if (!out || !PL) return fallback(i, svg, dim, mode, 'no outline');
    const ov = { E: line(svg) }; // the converging edges, drawn on top while building
    // the box's full-ink verticals (left, right, front) already run up to the new layer in the Figma file: they rise from the level below
    const risers: Riser[] = kids
      .filter((e) => e.getAttribute('stroke') === '#1C1C1B' && !e.getAttribute('stroke-opacity') && /^M[\d.]+ [\d.]+V[\d.]+$/.test(e.getAttribute('d')!))
      .map((e) => {
        const [x, y1, y2] = e.getAttribute('d')!.match(/[\d.]+/g)!.map(Number);
        const lo = Math.max(y1, y2);
        const hi = Math.min(y1, y2);
        return { e, x, lo, hi, from: lo - hi > LIFT * hops + 1 ? hi + LIFT * hops : lo }; // rise from the base level
      });
    // in the Figma file the level being built has no faint lines (they became the full ones), so while it builds,
    // keep its faint ghosts in place: the diamond and the risers at 18%, behind everything. The full lines draw over them.
    if (i > 0) {
      const ghost = (d: string) => {
        const p = document.createElementNS(NS, 'path');
        p.setAttribute('d', d);
        p.setAttribute('stroke', '#1C1C1B');
        p.setAttribute('stroke-opacity', '0.18');
        p.setAttribute('fill', 'none');
        svg.insertBefore(p, svg.firstChild);
      };
      ghost(out.d0!);
      risers.forEach((r) => ghost(`M${r.x} ${r.lo}V${r.hi}`));
    }
    // a skip (2+ levels) climbs further: the rise takes CLIMB ms more per extra level, and every later stage waits for it
    const X = CLIMB * (hops - 1);
    const END = Math.max(1500, ...cells.map((c) => c.t0! + 220), ...lines.map((l) => l.t0! + 500)) + X;
    // full-ink outlines of the levels below, tagged with their level (0 = bottom), so a skip can switch the ones in between
    const outB = out.b;
    const lowerOut = kids.filter((e) => e.tagName === 'path' && isLowerOutline(e)).map((e) => ({ e, k: i - Math.round((e.getBBox().y - outB.y) / LIFT) }));
    // the levels a skip passes fade in at 30% as the rising edges reach them (when? solve the rise curve; it starts a little before)
    const sweep: Skipped[] = [];
    if (hops > 1) {
      for (let k = i - hops + 1; k < i; k++) {
        const g = dim[k];
        if (!g) continue;
        const R = riseOf(hops);
        const goal = (k - (i - hops)) / hops;
        sweep.push({ k, g, tp: 120 + invEio(goal) * R - 80 });
      }
    }
    scene = { i, hops, X, base: i - hops, lowerOut, sweep, svg, dim, items, cells, out, PL, ov, risers, top, END, t0: clock.now(), dir: 1, done: false, instant: mode === 'static' || i === 0 };
    // last, once everything has been measured: it moves the elements into the sliding group
    scene.mob = mobile ? mobPrep(svg, i, out, PL, dim, lowerOut, items, risers) : null;

    if (!counts[i]) {
      const c: Record<string, number> = {};
      for (const it of items) c[it.kind] = (c[it.kind] || 0) + 1;
      c.orangeCells = cells.filter((x) => x.orange).length;
      c.risers = risers.length;
      c.dim = dim.length;
      c.lowerOutlines = lowerOut.length;
      counts[i] = c;
      if (import.meta.env?.DEV) console.log(`products level ${i}: ${JSON.stringify(c)}`);
    }
    // a finished level is put in its final state at once; a build is drawn by the caller once its direction and start are set
    if (scene.instant) draw(scene, 1e9);
  }

  /** the sort found nothing it knows: show the export as it is, with no motion */
  function fallback(i: number, svg: SVGSVGElement, dim: SVGGraphicsElement[], mode: string, why: string) {
    console.warn(`products layers: level ${i} (${mode}) is shown as exported (${why}); re-export it with the same attributes`);
    scene = {
      i,
      hops: 1,
      X: 0,
      base: i - 1,
      lowerOut: [],
      sweep: [],
      svg,
      dim,
      items: [],
      cells: [],
      out: null as unknown as Item,
      PL: [],
      ov: null as unknown as Scene['ov'],
      risers: [],
      top: 0,
      END: 0,
      t0: clock.now(),
      dir: 1,
      done: false,
      instant: true,
      fallback: true,
    };
  }

  /* ---------- one moment of a build ---------- */

  /** t: ms into the build (reference units); going down the same build plays backwards, so t runs from END to 0 */
  function draw(s: Scene, t: number) {
    if (s.fallback) return;
    // 1) the box's vertical edges run up from the base level to the new layer's corners (on a skip, past the levels in between)
    const [B, R, F, L] = s.PL;
    const up = eio(clamp((t - 120) / (520 + s.X)));
    // the base level steps back to 30%; the levels in between (a skip) fade in at 30% as the edges pass them; the rest stay at 30%
    const b = s.base;
    const lv = up * s.hops;
    s.dim.forEach((g, k) => {
      if (k > b) return; // the skipped levels are set just below
      const o = s.instant ? '0.3' : k === b ? (1 - 0.7 * eo(clamp(t / 300))).toFixed(3) : '0.3';
      if (g.getAttribute('opacity') !== o) g.setAttribute('opacity', o);
    });
    s.sweep.forEach((w) => {
      const sp = s.instant ? 1 : clamp((t - w.tp) / SWEEP);
      const o = (0.3 * eio(sp)).toFixed(3);
      if (w.g.getAttribute('opacity') !== o) w.g.setAttribute('opacity', o);
    });
    // their outlines light up as the edges reach them (and go back to a faint ghost when the edges sink past them)
    s.lowerOut.forEach((w) => {
      const o = s.instant || w.k <= b ? '' : (0.18 + 0.82 * eio(clamp(lv - (w.k - b) + 0.6))).toFixed(3);
      if (w.o !== o) {
        w.o = o;
        w.e.style.opacity = o;
      }
    });
    t -= s.X; // later stages wait for the longer climb
    s.risers.forEach((r) => r.e.setAttribute('d', `M${r.x} ${r.lo}V${(r.from + (r.hi - r.from) * up).toFixed(2)}`));
    // 2) from the tops of the sides, the edges run in to the back and front corners
    const run = eio(clamp((t - 470) / 500)); // starts before the risers finish, so it reads as one motion
    if (t < 1e8 && run < 1) {
      const to = (a: Pt, c: Pt) => `M${a[0]} ${a[1]}L${(a[0] + (c[0] - a[0]) * run).toFixed(2)} ${(a[1] + (c[1] - a[1]) * run).toFixed(2)}`;
      s.ov.E.setAttribute('d', run > 0 ? to(L, B) + to(L, F) + to(R, B) + to(R, F) : '');
      s.out.e.style.opacity = '0';
    } else {
      s.ov.E.setAttribute('d', '');
      s.out.e.style.opacity = '1';
    }
    const fade = (it: Item, o: number) => {
      if (it.o !== o) {
        it.o = o;
        it.e.style.opacity = String(o);
      }
    };
    for (const it of s.items) {
      if (it.kind === 'plane') fade(it, eo(clamp((t - 820) / 260))); // the layer fills as it closes
      else if (it.kind === 'dot') fade(it, eo(clamp((t - 860 - (it.cy - s.top) * 1.4) / 220))); // lattice comes on in one soft sweep, back to front
      else if (it.kind === 'diag') {
        const k = eio(clamp((t - 920) / 520));
        it.e.style.strokeDashoffset = String(it.len! * (1 - k));
      } else if (it.kind === 'line') {
        const k = eio(clamp((t - it.t0!) / 480));
        if (it.P) it.e.setAttribute('d', k >= 1 ? it.d0! : k <= 0 ? '' : cornerPath(it.P, k));
        else it.e.style.strokeDashoffset = String(it.len! * (1 - k));
      } else if (it.kind === 'cell') fade(it, eo(clamp((t - it.t0!) / 200))); // short fade per cell, rows overlap: smooth, still in order
    }
    if (s.mob) mobFrame(s, lv);
  }

  /** the build runs DOWN times faster going down */
  const rate = (s: Scene) => (s.dir < 0 ? DOWN : 1);
  /** ms into the scene's build at clock time now, in reference units (the same direction-free number go() works with) */
  const elapsed = (s: Scene, now: number) => ((now - s.t0) / slow) * rate(s);
  /** the t to draw: going down the same build plays backwards */
  const tOf = (s: Scene, now: number) => (s.instant ? 1e9 : s.dir > 0 ? elapsed(s, now) : s.END - elapsed(s, now));
  /** draw the scene as it is at this moment */
  const sync = (s: Scene) => draw(s, tOf(s, clock.now()));

  function frame(now: number) {
    raf = 0;
    const s = scene;
    if (!s || s.done) return;
    // going down the stack the same build plays backwards: cells go, lines retract into their corners, the edges run back to the sides, the risers sink
    const finishing = s.instant || elapsed(s, now) >= s.END;
    if (finishing) s.done = true;
    draw(s, tOf(s, now));
    if (finishing) setTimeout(() => stepDone(s), 0);
    else kick();
  }

  /** run the loop while a scene is moving; a finished level stays still, nothing runs */
  function kick() {
    if (virt || raf || !scene || scene.done) return;
    raf = requestAnimationFrame(frame);
  }

  /* ---------- the queue ---------- */

  // one animation per click. Up: build the target level from the current level, climbing past any levels in between (a skip).
  // Down: the same build plays backwards, from the current level down to the target. Neither rebuilds the levels in between.
  function go(i: number, animateIt = animate) {
    target = i;
    if (!loaded) return; // the files are not in yet: load() shows the level asked for last
    if (!animateIt) {
      // reduced motion: no build, the finished export of the open item
      if (scene) scene.done = true;
      cur = i;
      build(cur, 'static');
      if (scene) scene.done = true;
      return;
    }
    if (!scene || scene.done || scene.instant) {
      step();
      kick();
      return;
    }
    const s = scene;
    const now = clock.now();
    const el = elapsed(s, now);
    const t = s.dir > 0 ? el : s.END - el;
    if (target >= s.i) {
      // the target is at or above this build's top: head up (turn round if going down)
      if (s.dir < 0) {
        s.dir = 1;
        s.t0 = now - t * slow;
        s.onEnd = () => {
          cur = s.i;
        };
        sync(s);
      }
      return;
    }
    if (s.dir < 0 && target === s.base) return; // already heading there
    if (s.dir > 0 && target === s.base) {
      // back to where it started: just play this build backwards
      s.dir = -1;
      s.t0 = now - ((s.END - t) * slow) / DOWN;
      s.onEnd = () => {
        cur = s.base;
        build(cur, 'static');
      };
      sync(s);
      return;
    }
    // Retarget from exactly where it is, without going back to where it started.
    // A = how high the box edges are now, in levels (0 = bottom). Rebuild the same moment as a build that ends on the target.
    const R = riseOf(s.hops);
    const L = s.hops * eio(clamp((t - 120) / R));
    const A = s.base + L;
    const at = (n: number, base: number, lv: number) => {
      // the time in build(n, base) where the edges stand lv levels above base
      const h = n - base;
      const Rn = riseOf(h);
      return lv >= h - 1e-6 ? t - s.X + CLIMB * (h - 1) : 120 + Rn * invEio(clamp(lv / h));
    };
    if (A >= target) {
      // edges at or above the target: play this level's build backwards, down to the target
      const n = s.i;
      const tn = at(n, target, A - target);
      build(n, 'build', target);
      const to = target;
      scene!.dir = -1;
      scene!.t0 = clock.now() - ((scene!.END - tn) * slow) / DOWN; // after the rebuild, so its cost does not skip time
      scene!.onEnd = () => {
        cur = to;
        build(to, 'static');
      };
    } else {
      // edges still below the target: carry on up, but only as far as the target
      const n = target;
      const tn = at(n, s.base, L);
      build(n, 'build', s.base);
      scene!.dir = 1;
      scene!.t0 = clock.now() - tn * slow;
      scene!.onEnd = () => {
        cur = n;
      };
    }
    sync(scene!);
  }

  function step() {
    if (target > cur) {
      const from = cur;
      cur = target;
      build(target, 'build', from);
      sync(scene!);
    } else if (target < cur) {
      const top = cur;
      const to = target;
      build(top, 'build', to); // the build from the target level up to here, played backwards
      scene!.dir = -1;
      scene!.t0 = clock.now();
      scene!.onEnd = () => {
        cur = to;
        build(to, 'static');
      };
      sync(scene!);
    }
  }

  function stepDone(finished: Scene) {
    // a click may have started the next scene, or turned this one around, in the meantime
    if (scene !== finished || !finished.done) return;
    if (scene.onEnd) {
      const f = scene.onEnd;
      scene.onEnd = null;
      f();
    }
    if (scene && scene.instant) scene.done = true;
    step();
    kick();
  }

  if (import.meta.env?.DEV) {
    // dev: a clock that only moves when asked, so a test can photograph any moment of a build
    (window as unknown as Record<string, unknown>).__productsLayers = {
      counts: () => counts,
      state: () => ({
        loaded,
        cur,
        target,
        scene: scene && { i: scene.i, base: scene.base, hops: scene.hops, dir: scene.dir, done: scene.done, instant: scene.instant, END: scene.END, t: scene.fallback ? 0 : +(scene.dir > 0 ? elapsed(scene, clock.now()) : scene.END - elapsed(scene, clock.now())).toFixed(1) },
      }),
      go,
      slow(on: boolean) {
        slow = on ? 4 * BASE : BASE;
      },
      virtual(on: boolean) {
        virt = on;
        vt = performance.now();
        clock.now = on ? () => vt : () => performance.now();
        if (on && raf) {
          cancelAnimationFrame(raf);
          raf = 0;
        }
      },
      advance(ms: number) {
        vt += ms;
        frame(vt);
      },
      /** every child of the picture in the state it is in: for comparing with the reference */
      dump: () => {
        const num = (v: string | null) => (v == null || v === '' ? '' : Number.isNaN(+v) ? v : (+v).toFixed(3));
        return scene
          ? [...scene.svg.children].map((e) => [e.tagName, e.getAttribute('d'), num(e.getAttribute('opacity')), num((e as SVGElement).style.opacity), (e as SVGElement).style.strokeDashoffset].join('|'))
          : [];
      },
    };
  }

  return { ready, go, state: () => ({ cur, target, loaded }) };
}
