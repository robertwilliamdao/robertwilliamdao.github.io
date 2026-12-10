/*
  The solution's entrance, option 2 "after the reveal".

  Spec: reference/solution/solution-reveal-spec.md (section 3 and 4). Reference to compare
  against: reference/solution/solution-reveal-reference.html.

  Nothing of The solution shows while What we do breaks up (only its dark background). When the
  last pixel clears, solution-reveal.ts sends `sol:reveal` with p = 1 and the entrance starts to
  build with the scroll through step 01 (user, 2026-12-06; it used to play on a clock): how-it-works.ts
  reports `scrub(k)`, k = 0 at the last cleared pixel and 1 at the end of step 01, and `sol.E`
  (solution-state.ts, seconds from 0 to END) follows k through PACE. Every piece is a plain function
  of E, as in the reference, so the entrance scrubs both ways, seeks, and starts again after a reset:

    - the sidebar and the footer are the real page elements; this script types text on, counts
      numbers up, clips rows and lines in, and runs the pixel-cursor and data-dot effects from
      text-fx.ts on them;
    - the sidebar edge and the footer rule are drawn on an overlay canvas while it plays (the real
      lines are hidden until it ends);
    - the chart in the sidebar (grid, 49 stems, the NOW stem) is one small canvas;
    - the map is drawn by the scene (how-it-works.ts, which reads sol.E on every redraw).

  Scrolling back up until less than 90% of What we do is cleared resets everything to empty, so it
  builds again on the next full reveal. Past DONE_AT of the scroll the finished page takes over
  (the text effects are taken down); scrolling back before it builds the page up again. With
  prefers-reduced-motion, or without the reveal, there is no entrance: E is Infinity and the page
  shows the finished state.

  Live loop (from 2.0 s, while the stage is on screen): the Active dot blinks (CSS, .is-live), the
  NOW stem head blinks every 500 ms, and "Reading" cycles its dots every 400 ms.
*/
import { gsap } from 'gsap';
import { SplitText } from './split-text';
import { cursorReveal, dotReveal, type Fx } from './text-fx';
import { sol } from './solution-state';
import { CHART_FRAME_W, clamp, eo, fitPixels, fmtNum, hexRgb, pixelMark, token } from './solution-util';
import { isPhone, isTablet, pageUnit } from './viewport';

gsap.registerPlugin(SplitText);

/** seconds from the last cleared pixel to the last piece of the entrance */
const END = 3.9;
/**
  the entrance is complete at this share of the scroll through step 01. It was 0.85, which left 15% of the step (about 19vh)
  with nothing moving before step 02 (user, 2026-12-06: the graphic freezes between steps). 1 = the last piece lands as
  step 02 starts to move.
*/
const DONE_AT = 1;
/**
  Once the story has been past step 01, the finished step 01 stays whole on the way back until this share of the scroll,
  and takes itself apart below it. Taking it apart from DONE_AT cut off the change from step 02 back to step 01 after
  about 40px of scroll, so the text just switched (user, 2026-12-10). 0.6 leaves the change about 800px to play.
*/
const BACK_AT = 0.6;
/**
  The rulers on the top and left edges of the map are the first thing of step 01 (user, 2026-12-06): they draw in over
  the first RULER_K of the scroll through it (0.1 is about 23vh; 0.15 since the user asked for them a little slower),
  alone on the stage. The top ruler runs out of the middle, the left ruler (and the sidebar edge line) from the top down.
  The grid, the frame, the nodes and the sidebar start when the rulers are RULER_OVERLAP of the way there (0 = after they
  are complete, 1 = together).
*/
const RULER_K = 0.15;
const RULER_OVERLAP = 0.7;
/*
  How the entrance is spread over that scroll: the second of the entrance (E) reached at every 10% of it, 0% to 100%.
  Measured on the page (changed pixels of the map, the chart, the rules and the sidebar text, every 0.05 s): 70% of
  everything that moves happens before 1.3 s and only 10% after 2.0 s. At an even pace the map would be built in the
  first 40% of the scroll and the rest would be near still. These numbers are half way between an even pace (E grows
  at the same rate) and an even amount of change per scroll: the dense start is stretched, the quiet end is squeezed.
  Even pace is 0, 0.39, 0.78 ... 3.9. Raise a number to let that stretch of scroll run faster, lower it to slow it down.
*/
const PACE = [0, 0.28, 0.44, 0.72, 0.96, 1.25, 1.55, 1.98, 2.6, 3.25, 3.9];
/** the live loop starts here */
const LIVE_AT = 2.0;
/** the reveal must fall below this before The solution resets to empty */
const RESET_BELOW = 0.9;
/*
  Phone: only the map builds. While the stage scrolls up it shows the finished grid alone (rulers, lines,
  crosses; no frame, no squares), and it goes on from there once the stage is pinned (user, 2026-12-08).
  [share of the pinned scroll through step 01, second of the map]. Second 0.55 is the grid just before the
  frame starts; the squares grow from 0.8 and the links travel from 1.7.
*/
const MAP_PACE: [number, number][] = [[0, 0.55], [0.35, 1.8], [1, 3.9]];
/*
  Tablet: the same, and the map is further on at first sight (the frame and the first squares) and built
  sooner, because the user asked for everything of The solution to show up earlier there (2026-12-08).
*/
const MAP_PACE_TABLET: [number, number][] = [[0, 0.9], [0.2, 2.2], [1, 3.9]];
const mapAt = (x: number) => {
  const pace = isTablet() ? MAP_PACE_TABLET : MAP_PACE;
  const i = Math.max(1, pace.findIndex(([at]) => x <= at));
  const [x0, e0] = pace[i - 1];
  const [x1, e1] = pace[i];
  return e0 + (e1 - e0) * clamp((x - x0) / (x1 - x0));
};

/*
  Heights of the 49 stems of the chart, from the Figma hud-chart (y of the top of each stem in the
  1512x982 frame; the baseline is y 914). Numbers in the chart are invented for the concept.
*/
const STEMS = [
  889, 885, 876, 871, 862, 850, 836, 829, 824, 827, 825, 832, 840, 849, 856, 858, 866, 871, 875, 883, 883, 881, 879, 877,
  874, 877, 867, 860, 855, 851, 844, 846, 840, 845, 854, 863, 863, 871, 870, 871, 871, 868, 861, 859, 860, 860, 859, 872, 877,
];
/** the chart box starts at y 776 of the frame (the title above it ends there), is 302 x 152 */
const CHART_TOP = 776;
const BASE = 914 - CHART_TOP;
const GRID_Y = [800, 838, 877, 915].map((y) => y - CHART_TOP + 0.5);
const NOW_X = 333 - 36;
const NOW_H = 38;

/** E for a share x (0 to 1) of the scroll through the entrance, from PACE */
const paceAt = (x: number) => {
  const t = clamp(x) * (PACE.length - 1);
  const i = Math.min(PACE.length - 2, Math.floor(t));
  return PACE[i] + (PACE[i + 1] - PACE[i]) * (t - i);
};

const dotsAt = (now: number) => ['.', '..', '...'][Math.floor(now / 400) % 3];

interface Options {
  /** the .sol wrapper, or null when the section is used alone (no reveal, no entrance) */
  sol: HTMLElement | null;
  /** put the step 01 text back into the page (it is rewritten when the story moves on) */
  restore: () => void;
  /** redraw the scene */
  redraw: () => void;
  /** true while the story has not left step 01 yet */
  inLead: () => boolean;
}

export interface Entrance {
  /** call after the scene has re-measured its canvas */
  refresh(): void;
  /** true once the entrance has finished (the page shows the finished step 01) */
  isDone(): boolean;
  /** end the entrance at once (the story has left step 01 before it finished); does nothing when it is done */
  finish(): void;
  /** the scroll through step 01: 0 = What we do has just cleared, 1 = step 01 is complete (the entrance builds with it) */
  scrub(k: number): void;
  /** the step 01 chart at E seconds of the entrance (Infinity = finished); the step transitions use it. `keepGrid` draws the four grid lines complete, whatever E is */
  chart(E: number, keepGrid?: boolean): void;
}

export function initSolutionEntrance(root: HTMLElement, o: Options): Entrance | null {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (!o.sol) {
    sol.E = Infinity;
    return null;
  }
  const solEl = o.sol;
  const still = reduce.matches; // reduced motion: only the finished chart is drawn, once

  const q = <T extends HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const qa = <T extends HTMLElement>(s: string) => [...root.querySelectorAll<T>(s)];
  const stage = q('.how__sticky');
  const sidebar = q('.how__sidebar');
  const footer = q('.how__footer');
  const labelEl = q('.how__intro .section-label');
  const labelTx = q('.how__intro .section-label__text');
  const intro = q('[data-bind="intro"]');
  const dividers = qa('.how__divider');
  const note = q('.how__example');
  const readouts = qa('[data-readout]');
  const rows = qa('[data-step-row]');
  const hud = q('.how__hud');
  const hudTitle = q('[data-bind="hud-title"]');
  const hudStart = q('[data-bind="hud-start"]');
  const hudEnd = q('[data-bind="hud-end"]');
  const hudAxis = q('.how__hud-axis');
  const status = [0, 1, 2].map((i) => q(`[data-bind="status-${i}"]`));
  const titleLine = q('.how__title-line');
  const chartCv = q<HTMLCanvasElement>('.how__hud-canvas');
  const rulesCv = q<HTMLCanvasElement>('.how__rules');
  const chart = chartCv.getContext('2d')!;
  const rules = rulesCv.getContext('2d')!;

  const CREAM = token('--cream');
  const INK = token('--ink');
  const ORANGE = token('--orange');
  const creamRgb = hexRgb(CREAM);
  const orangeRgb = hexRgb(ORANGE);
  const rgba = (c: number[], a: number) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

  const ds = () => (parseFloat(getComputedStyle(document.documentElement).fontSize) || 10) / 10;

  // ---------- what the entrance builds on the page, and takes down again ----------
  let split: SplitText | null = null;
  let paraFx: Fx[] = [];
  /** "Example: ..." over the readouts: written by the same pixel cursor as the paragraph (two lines on a tablet) */
  let noteSplit: SplitText | null = null;
  let noteFx: Fx[] = [];
  let statusFx: Fx[] = [];
  let titleFx: Fx | null = null;
  let full = { label: '', dt: [] as string[], dd: [] as string[], hudTitle: '', hudStart: '', hudEnd: '' };
  let built = false;

  const build = () => {
    if (built) return;
    built = true;
    const u = ds();
    full = {
      label: labelTx.textContent || '',
      dt: readouts.map((r) => r.querySelector('dt')!.textContent || ''),
      dd: readouts.map((r) => r.querySelector('dd')!.textContent || ''),
      hudTitle: hudTitle.textContent || '',
      hudStart: hudStart.textContent || '',
      hudEnd: hudEnd.textContent || '',
    };
    split = SplitText.create(intro, { type: 'lines', linesClass: 'fx-line' });
    paraFx = split.lines.map((l) => cursorReveal(l as HTMLElement, { color: CREAM, u }));
    noteSplit = SplitText.create(note, { type: 'lines', linesClass: 'fx-line' });
    noteFx = noteSplit.lines.map((l) => cursorReveal(l as HTMLElement, { color: CREAM, u }));
    statusFx =status.map((s) => cursorReveal(s, { color: CREAM, u }));
    titleFx = dotReveal(titleLine, { dot: ORANGE, mask: INK });
  };

  const teardown = () => {
    if (!built) return;
    built = false;
    paraFx.forEach((f) => f.done());
    statusFx.forEach((f) => f.done());
    titleFx?.done();
    split?.revert();
    split = null;
    paraFx = [];
    noteFx.forEach((f) => f.done());
    noteSplit?.revert();
    noteSplit = null;
    noteFx = [];
    statusFx = [];
    titleFx = null;
    status.forEach((s) => {
      s.style.position = s.style.display = s.style.width = s.style.maxWidth = '';
    });
    // the finished page
    labelEl.style.removeProperty('--sq');
    labelTx.textContent = full.label;
    dividers.forEach((d) => d.style.removeProperty('--k'));
    readouts.forEach((r, i) => {
      r.querySelector('dt')!.textContent = full.dt[i];
      r.querySelector('dd')!.textContent = full.dd[i];
    });
    rows.forEach((r) => (r.style.clipPath = ''));
    hud.classList.remove('is-pre');
    hudAxis.style.removeProperty('--k');
    hudTitle.textContent = full.hudTitle;
    hudStart.textContent = full.hudStart;
    hudEnd.textContent = full.hudEnd;
    root.classList.remove('is-sol-pre');
  };

  // ---------- drawing ----------
  const fitCanvas = (cv: HTMLCanvasElement, ctx: CanvasRenderingContext2D) => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = cv.clientWidth;
    const h = cv.clientHeight;
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { w, h };
  };

  /** the mini chart (step 01): grid, 49 stems, the orange NOW stem */
  const drawChart = (E: number, keepGrid = false) => {
    const { w, h, dpr } = fitPixels(chartCv, chart);
    chart.clearRect(0, 0, w, h);
    if (E < 0) return;
    const s = ds();
    // the box is as wide as the sidebar, not as wide as the drawing: x positions stretch to fill it,
    // sizes (1px lines, 2px dots) do not
    const boxW = w / s;
    const kx = boxW / CHART_FRAME_W;
    const dev = s * dpr; // screen pixels per design px
    chart.save();
    chart.scale(s, s);
    const k = (t0: number, d: number) => clamp((E - t0) / d);
    chart.fillStyle = rgba(creamRgb, 1);
    chart.strokeStyle = rgba(creamRgb, 1);
    // grid lines draw from the left, edge to edge, on the same pixels as the lines of the other steps' charts
    const px = pixelMark(dev).line;
    chart.lineWidth = px / dev;
    const gk = keepGrid ? 1 : eo(k(1.0, 0.5));
    if (gk > 0) {
      chart.globalAlpha = 0.05;
      chart.beginPath();
      for (const y of GRID_Y) {
        const mid = (Math.round(y * dev - px / 2) + px / 2) / dev;
        chart.moveTo(0, mid);
        chart.lineTo(boxW * gk, mid);
      }
      chart.stroke();
    }
    // stems grow up from the baseline, left to right. A stem and the square on it are laid out in whole canvas
    // pixels (pixelMark), so the square is square and dead centre at every screen scale
    const dot = pixelMark(dev, 2);
    STEMS.forEach((top, i) => {
      const sk = eo(k(1.2 + i * 0.018, 0.4));
      if (sk <= 0) return;
      const L = Math.round((3 + i * 6) * kx * dev);
      const T = Math.round((BASE - (BASE - (top - CHART_TOP)) * sk) * dev);
      chart.globalAlpha = 0.1;
      chart.fillRect(L / dev, T / dev, dot.line / dev, BASE - T / dev);
      chart.globalAlpha = 0.55;
      chart.fillRect((L - dot.edge) / dev, (T - dot.edge) / dev, dot.side / dev, dot.side / dev);
    });
    // NOW stem
    const nk = eo(k(2.1, 0.4));
    if (nk > 0) {
      const head = pixelMark(dev, 3);
      const L = Math.round(NOW_X * kx * dev);
      const T = Math.round((BASE - NOW_H * nk) * dev);
      chart.fillStyle = rgba(orangeRgb, 1);
      chart.globalAlpha = 0.8;
      chart.fillRect(L / dev, T / dev, head.line / dev, BASE - T / dev);
      if (still || Math.floor(performance.now() / 500) % 2 === 0) chart.fillRect((L - head.edge) / dev, (T - head.edge) / dev, head.side / dev, head.side / dev);
    }
    chart.restore();
  };

  /** the entrance's own calls: step 01 only, and not while a step transition owns the canvas */
  const chartHere = (E: number) => {
    if (root.classList.contains('is-step-fx')) return;
    if (E === Infinity && root.dataset.step !== '1') return;
    drawChart(E);
  };

  /**
    The sidebar edge and the footer rule. The sidebar edge runs from the top down at the pace of the rulers (sol.R), and the
    ticks of the left ruler beside it (how-it-works.ts) bloom right behind its end.
    The footer rule is drawn in 70px pieces that grow away from the origin (E).
  */
  const drawRules = (E: number) => {
    const { w, h } = fitCanvas(rulesCv, rules);
    rules.clearRect(0, 0, w, h);
    if (E < 0 || E === Infinity) return;
    const s = ds();
    const step = 70 * s;
    const line = pageUnit(); // the CSS lines these stand in for are --px thick
    const x = sidebar.offsetWidth - line / 2;
    const y = footer.getBoundingClientRect().top - stage.getBoundingClientRect().top + line / 2;
    // on the tablet the footer runs under the sidebar too, and the sidebar edge stops at it
    const left = isTablet() ? 0 : sidebar.offsetWidth;
    const bottom = isTablet() ? y - line / 2 : h;
    rules.strokeStyle = rgba(creamRgb, 0.2);
    rules.lineWidth = line;
    rules.beginPath();
    // the line runs from the top of the map down to the bottom of the stage, at the pace of R. It is always a little ahead of the
    // wave of the left ruler (the map is shorter than the stage), so the ticks bloom behind its end and never in front of it
    if (sol.R > 0) {
      rules.moveTo(x, Math.max(0, sol.ty));
      rules.lineTo(x, Math.min(bottom, sol.ty + sol.R * (h - sol.ty)));
    }
    const piece = (ax: number, ay: number, bx: number, by: number) => {
      const da = Math.hypot(ax - sol.ox, ay - sol.oy);
      const db = Math.hypot(bx - sol.ox, by - sol.oy);
      if (db < da) [ax, ay, bx, by] = [bx, by, ax, ay]; // grows away from the origin
      const d = Math.hypot((ax + bx) / 2 - sol.ox, (ay + by) / 2 - sol.oy) / s;
      const k = eo(clamp((E - (0.02 + d * 0.0007)) / 0.35));
      if (k <= 0) return;
      rules.moveTo(ax, ay);
      rules.lineTo(ax + (bx - ax) * k, ay + (by - ay) * k);
    };
    for (let px = left; px < w; px += step) piece(px, y, Math.min(w, px + step), y);
    rules.stroke();
  };

  // ---------- the entrance as a function of E ----------
  const typeOn = (el: HTMLElement, text: string, k: number) => {
    const t = k <= 0 ? '' : k >= 1 ? text : text.slice(0, Math.ceil(text.length * k));
    if (el.textContent !== t) el.textContent = t;
  };
  const readingEl = () => status[0].querySelector<HTMLElement>('.fx-t') || status[0];

  const render = (E: number) => {
    if (!built) return;
    const k = (t0: number, d: number) => clamp((E - t0) / d);

    // sidebar
    labelEl.style.setProperty('--sq', E >= 0.05 ? '1' : '0');
    typeOn(labelTx, full.label, k(0.1, 0.3));
    paraFx.forEach((f, i) => f.render((E - (0.25 + i * 0.08)) * 1000));
    dividers.forEach((d, i) => d.style.setProperty('--k', String(eo(k(0.5 + i * 0.3, 0.4)))));
    // after the line above it has started, just before the readout labels type on
    noteFx.forEach((f, i) => f.render((E - (0.55 + i * 0.08)) * 1000));
    readouts.forEach((r, i) => {
      typeOn(r.querySelector('dt')!, full.dt[i], k(0.6 + (i % 4) * 0.06, 0.3));
      const nk = eo(k(0.65 + i * 0.08, 1.1));
      const dd = r.querySelector('dd')!;
      const txt = nk <= 0 ? '' : nk >= 1 ? full.dd[i] : fmtNum(full.dd[i], nk);
      if (dd.textContent !== txt) dd.textContent = txt;
    });
    rows.forEach((r, i) => {
      const rk = eo(k(0.9 + i * 0.06, 0.35));
      r.style.clipPath = rk >= 1 ? '' : `inset(0 ${100 - rk * 100}% 0 0)`;
    });
    hud.classList.toggle('is-pre', E < 0.9);
    typeOn(hudTitle, full.hudTitle, k(1.0, 0.35));
    hudAxis.style.setProperty('--k', String(eo(k(1.0, 0.5))));
    typeOn(hudStart, full.hudStart, k(1.1, 0.2));
    typeOn(hudEnd, full.hudEnd, k(2.1, 0.2));

    // footer
    statusFx.forEach((f, i) => f.render((E - (1.3 + i * 0.08)) * 1000));
    titleFx?.render(Math.max(-1, (E - 1.4) * 1000));

    root.classList.toggle('is-live', E >= LIVE_AT);
    if (E >= LIVE_AT && root.dataset.step === '1') readingEl().textContent = 'Reading' + dotsAt(performance.now());
  };

  const tick = (redraw = true) => {
    render(sol.E);
    chartHere(sol.E);
    drawRules(sol.E);
    if (redraw) o.redraw();
  };

  // ---------- lifecycle: idle (empty) -> playing -> done ----------
  let phase: 'idle' | 'playing' | 'done' = 'idle';
  let tween: gsap.core.Tween | null = null;

  const enterIdle = () => {
    tween?.kill();
    tween = null;
    teardown();
    o.restore();
    build();
    root.classList.add('is-sol-pre');
    phase = 'idle';
    sol.E = -1;
    sol.R = 0;
    tick();
  };

  const finishNow = () => {
    tween?.kill();
    tween = null;
    if (!built) {
      o.restore();
      build();
    }
    sol.E = Infinity;
    sol.R = 1;
    render(Infinity);
    teardown();
    phase = 'done';
    root.classList.add('is-live');
    chartHere(Infinity);
    drawRules(Infinity);
    o.redraw();
  };

  const start = () => {
    if (phase !== 'idle') return;
    phase = 'playing';
    sol.E = 0;
    tween = gsap.fromTo(
      sol,
      { E: 0 },
      { E: END, duration: END, ease: 'none', onUpdate: tick, onComplete: finishNow },
    );
  };

  /*
    The entrance follows the scroll through step 01 (user, 2026-12-06: step 01 had no motion while
    scrolling; the build-up used to play on a clock right after What we do cleared). how-it-works.ts
    reports `scrub(k)`: k is how far the story has come through step 01, 0 = the last pixel of What
    we do has just cleared, 1 = step 01 is complete. E is a function of k, so the entrance builds
    while the page scrolls and takes itself apart again when the page scrolls back.
  */
  let revealP = 0;
  let scrubK = 0;
  /** where on that scroll the page is finished: DONE_AT on the way in, BACK_AT after the story has been further */
  let doneAt = DONE_AT;
  /** `redraw` is false when the caller redraws the scene itself right after (the scroll handler does) */
  const sync = (redraw = true) => {
    if (revealP < RESET_BELOW) return; // What we do is still mostly there: the page is empty (enterIdle)
    if (scrubK >= DONE_AT) doneAt = BACK_AT;
    if (scrubK >= doneAt) {
      if (phase !== 'done') finishNow();
      return;
    }
    if (phase === 'done') {
      // a little room before it takes the finished page apart, so a scroll that rests on the line does not rebuild it again and again
      if (scrubK > doneAt - 0.02) return;
      enterIdle();
    }
    tween?.kill();
    tween = null;
    phase = 'playing';
    // the rulers first (R), then everything else (E) from a little before the rulers are complete
    const k = (scrubK / doneAt) * DONE_AT; // stretched over the shorter way back, so nothing jumps where it starts
    sol.R = clamp(k / RULER_K);
    const e0 = RULER_K * RULER_OVERLAP;
    sol.E = paceAt((k - e0) / (DONE_AT - e0));
    tick(redraw);
  };

  /** the text is split into lines for one width and one font: build it again when either changes, and carry on from the scroll */
  const rebuild = () => {
    if (phase === 'done') return;
    enterIdle();
    sync();
  };

  /*
    Phone and tablet: the text of step 01 is simply there (user, 2026-12-08), so it shows through the
    first holes of the break-up. Nothing on the page is built or taken apart, so the change to step 02
    and back plays like any other. Only the map follows the scroll.
  */
  if ((isPhone() || isTablet()) && !still) {
    sol.R = 1;
    sol.E = mapAt(0);
    root.classList.add('is-live');
    return {
      refresh: () => {},
      isDone: () => true,
      finish: () => {},
      // the caller redraws the scene right after
      scrub: (k) => {
        sol.E = k >= DONE_AT ? Infinity : mapAt(k);
      },
      chart: drawChart,
    };
  }

  solEl.addEventListener('sol:reveal', (ev) => {
    const { p } = (ev as CustomEvent<{ p: number; first: boolean }>).detail;
    revealP = p;
    if (p >= RESET_BELOW) {
      sync();
    } else {
      doneAt = DONE_AT; // What we do is back over it: the next time is a first time again
      if (phase !== 'idle') enterIdle();
    }
  });

  // ---------- live loop ----------
  let visible = true;
  new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(stage);
  let lastBlink = -1;
  setInterval(() => {
    if (!visible || sol.E < LIVE_AT || root.dataset.step !== '1' || root.classList.contains('is-step-fx')) return;
    const now = performance.now();
    if (phase !== 'idle') {
      const el = readingEl();
      const text = 'Reading' + dotsAt(now);
      if (el.textContent !== text) el.textContent = text;
    }
    const blink = Math.floor(now / 500) % 2;
    if (blink !== lastBlink) {
      lastBlink = blink;
      if (phase !== 'idle') chartHere(sol.E);
    }
  }, 100);

  // reduced motion: the page is the finished state; the chart is the one thing drawn by script
  if (still) {
    sol.E = Infinity;
    chartHere(Infinity);
    new ResizeObserver(() => chartHere(Infinity)).observe(chartCv);
    return { refresh: () => chartHere(Infinity), isDone: () => true, finish: () => {}, scrub: () => {}, chart: drawChart };
  }

  // ---------- start: empty, until the fonts are in and the reveal reports ----------
  enterIdle();
  document.fonts?.ready.then(rebuild); // the lines break differently once the real font is in
  new ResizeObserver(rebuild).observe(stage);

  if (import.meta.env?.DEV) {
    // dev only: window.__sol.seek(1.5) shows the entrance at 1.5 s and holds it there
    (window as unknown as Record<string, unknown>).__sol = {
      seek(t: number) {
        if (phase !== 'idle') enterIdle();
        tween?.kill();
        phase = 'playing';
        sol.E = t;
        sol.R = 1;
        tick();
      },
      play: () => {
        if (phase !== 'idle') enterIdle();
        start();
      },
      reset: () => enterIdle(),
      done: () => finishNow(),
      phase: () => phase,
      E: () => sol.E,
    };
  }

  return {
    refresh() {
      chartHere(sol.E);
      drawRules(sol.E);
    },
    isDone: () => phase === 'done',
    finish: () => {
      if (phase !== 'done') finishNow();
    },
    scrub(k: number) {
      scrubK = k;
      sync(false);
    },
    chart: drawChart,
  };
}
