/*
  The page transition between the pages (user, 2026-12-09: "a pixel block transition, running from top to
  bottom"; later: sideways on the phone like the menu, and a one-sweep version to try). It uses the pixels of
  the other transitions (pixel-breakup.ts, menu-pixels.ts): square blocks in a grid (44 across on the desktop,
  26 on a tablet, 15 on a phone, as the break-up), a ragged front, and every block shows orange for a moment.

  Which version runs is one word in src/data/transition.ts ('single' or 'double'). Both are kept.

  DIRECTION. Desktop and tablet: the front runs from the top row to the bottom row. Phone: sideways, like the
  menu sheet (menu-pixels.ts): blocks come in from the right edge and leave to the right.

  'single' (one sweep, the browser does the hand-over). Both pages opt in to cross-page view transitions
  (Base.astro). The browser keeps the old page as a picture, and the new page is a live layer on top of it.
  Here the new layer is cut by a clip-path staircase that follows the front, so the new page is uncovered
  behind the front as it passes. The blocks that have just changed are orange for BEAT (drawn on a canvas
  inside the new page, so it is cut by the same staircase). Chrome, Edge and Safari 18.2+; other browsers
  run 'double'. Back, forward and reload show the page as usual.

  'double' (the first version: two sweeps). Two halves, one on each page:
    1. LEAVE (any page): a click on a link to another page (PAGES) does not go at once. Ink blocks fill the
       screen (COVER_MS), and only then does the browser go. Ctrl / Cmd / Shift clicks, a new-tab link and a
       download are left alone.
    2. ARRIVE (a page whose <html> has data-pt="in"): the new page starts under a whole ink screen, put there
       before the first paint by Base.astro (html.is-pt, global.css), so the old page never flashes. When the
       fonts and the page are ready the blocks leave (REVEAL_MS) and the page is there.
  The first half hands the second one a mark in sessionStorage, so only a click on a link starts it.

  F5 ON A PAGE THAT IS NOT THE HOME (user, 2026-12-09). The page opens under the same ink blocks as after a
  click and they leave from the top (the second half, also in 'single', where there is no old page to sweep
  over), and the page starts at the top: no restored scroll position, no "#..." in the address. Base.astro
  sees the reload before the first paint and sets window.__ptReload. The home keeps its own loading on F5.

  A LINK TO THE PAGE YOU ARE ON does nothing but scroll to the top. It used to reload the whole page, and on
  the phone the menu lagged when "Request a demo" was tapped on the contact page. A plain "#" is not such a
  link: it is a placeholder, and a click on it does not move the page (user, 2026-12-10; before, "Learn more"
  threw the visitor back to the top).

  The home page has the hero intro, which must not run under the blocks: Base.astro makes a promise,
  window.__ptWait, when a transition is running, and this file releases it (window.__ptRelease) once the
  blocks have gone, or at once when there is nothing to wait for. hero-intro.ts waits for it before it starts.

  The blocks are drawn on whole screen pixels, so two neighbours share an edge and no seam opens. The canvas
  is only there while the transition runs. Off with prefers-reduced-motion: the link is a plain link. When the
  page comes back from the browser's back/forward cache with the cover still on it, the cover is taken away
  (pageshow).

  Numbers to tune: COVER_MS, REVEAL_MS, BEAT, HOLD_MS (double); SWEEP_MS, SWEEP_BEAT (single); RAGGED_ROWS, ORANGE_ROWS (tablet); and the mix in
  thresholds() (how straight the front is).
*/
import { gsap } from 'gsap';
import { noiseField, rng, token } from './solution-util';

/** the pages; a click from one to another goes with the pixels */
const PAGES = ['/', '/contact', '/privacy', '/industries/aviation', '/industries/logistics', '/industries/rail-transit', '/industries/energy'];
const KEY = 'strata-pt';
// 'double'
const COVER_MS = 700;
const REVEAL_MS = 850;
const BEAT = 0.07;
const HOLD_MS = 160;
/** the new page waits at most this long for its fonts and its load before the blocks open */
const MAX_WAIT_MS = 1800;
// 'single'
const SWEEP_MS = 900;
/** share of the sweep a block stays orange after it has changed */
const SWEEP_BEAT = 0.1;
/*
  The tablet is tall and only 26 blocks wide, so a front as ragged as the desktop's, as a share of the screen,
  made columns of up to 15 blocks that read as long bars (user, 2026-12-19: they must read as squares). There the
  front is as ragged as on a screen of RAGGED_ROWS rows, and the orange is about ORANGE_ROWS blocks deep.
*/
const RAGGED_ROWS = 18;
const ORANGE_ROWS = 2.5;

const root = document.documentElement;
const still = window.matchMedia('(prefers-reduced-motion: reduce)');
const phone = window.matchMedia('(max-width: 767px)');
const tablet = window.matchMedia('(min-width: 768px) and (max-width: 1100px)');
const columns = () => (phone.matches ? 15 : tablet.matches ? 26 : 44);
const pathOf = (p: string) => p.replace(/\/$/, '') || '/';
type LenisLike = { stop(): void; start(): void; scrollTo?(y: number, o?: { immediate?: boolean; force?: boolean }): void };
const lenis = () => (window as unknown as { lenis?: LenisLike }).lenis;
/** lets the hero intro start (see the header): the promise itself is made in Base.astro */
const release = () => (window as unknown as { __ptRelease?: () => void }).__ptRelease?.();
const wait = (ms: number) => new Promise<void>((res) => window.setTimeout(res, ms));

/** F5 on a page that is not the home (see the header): set by Base.astro */
const reloaded = !!(window as unknown as { __ptReload?: boolean }).__ptReload;

/** one sweep (the browser does the hand-over) where it can, else the two-sweep version */
const oneSweep = root.dataset.ptMode === 'single' && 'PageRevealEvent' in window && !still.matches;

type Mode = 'cover' | 'reveal';
/** where the front starts: the top row, the right column (the sheet comes in from the right) or the left column */
type Axis = 'top' | 'right' | 'left';

/**
  One number per block, the share of the sweep at which it changes: the starting line first, then clusters and
  crumbs. The numbers are spread from `lo` to `hi`.
*/
function thresholds(cols: number, rows: number, seed: number, axis: Axis, lo: number, hi: number): Float64Array {
  const clusters = noiseField(cols, rows, 6, seed);
  const r = rng(seed + 11);
  const rough = tablet.matches ? Math.min(1, RAGGED_ROWS / rows) : 1;
  const th = new Float64Array(cols * rows);
  for (let row = 0; row < rows; row++) {
    for (let c = 0; c < cols; c++) {
      const bc = Math.floor(c / 3) * 3 + 1;
      const br = Math.floor(row / 3) * 3 + 1;
      const along = axis === 'top' ? (row + 0.5) / rows : axis === 'right' ? 1 - (c + 0.5) / cols : (c + 0.5) / cols;
      th[row * cols + c] = along * 0.62 + (clusters(bc, br) * 0.26 + r() * 0.12) * rough;
    }
  }
  let min = Infinity;
  let max = -Infinity;
  for (const t of th) {
    if (t < min) min = t;
    if (t > max) max = t;
  }
  for (let i = 0; i < th.length; i++) th[i] = lo + ((th[i] - min) / (max - min)) * (hi - lo);
  return th;
}

/** where the front starts, for a version: the phone goes sideways, like the menu */
const axisFor = (mode: Mode): Axis => (phone.matches ? (mode === 'cover' ? 'right' : 'left') : 'top');

/**
  The canvas of blocks ('double'). 'cover' starts empty and fills with ink; 'reveal' starts full and empties.
  A block shows orange in the BEAT before it changes, in both.
*/
function overlay(mode: Mode) {
  const canvas = document.createElement('canvas');
  canvas.className = 'pt is-on';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d')!;
  const ink = token('--ink');
  const front = token('--orange');
  const state = { p: 0 };
  let W = 0;
  let H = 0;
  let cols = 0;
  let rows = 0;
  let xs: number[] = [];
  let ys: number[] = [];
  let th = new Float64Array(0);

  // device pixels all the way: every edge is a whole number, and two neighbours use the same one
  const lay = () => {
    const box = canvas.getBoundingClientRect();
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    W = canvas.width = Math.round(box.width * dpr);
    H = canvas.height = Math.round(box.height * dpr);
    cols = columns();
    const size = W / cols;
    rows = Math.ceil(H / size);
    xs = Array.from({ length: cols + 1 }, (_, i) => (i === cols ? W : Math.round(i * size)));
    ys = Array.from({ length: rows + 1 }, (_, i) => (i === rows ? H : Math.min(H, Math.round(i * size))));
    th = thresholds(cols, rows, mode === 'cover' ? 31 : 47, axisFor(mode), BEAT + 0.01, 0.99);
  };

  const draw = () => {
    const p = state.p;
    ctx.clearRect(0, 0, W, H);
    const beats: number[] = [];
    ctx.fillStyle = ink;
    for (let r = 0; r < rows; r++) {
      let run = -1;
      for (let c = 0; c <= cols; c++) {
        let s = 0; // 0 nothing, 1 ink, 2 orange
        if (c < cols) {
          const t = th[r * cols + c];
          s = mode === 'cover' ? (p >= t ? 1 : p >= t - BEAT ? 2 : 0) : p >= t ? 0 : p >= t - BEAT ? 2 : 1;
        }
        if (s === 2) beats.push(r * cols + c);
        if (s === 1 && run < 0) run = c;
        else if (s !== 1 && run >= 0) {
          ctx.fillRect(xs[run], ys[r], xs[c] - xs[run], ys[r + 1] - ys[r]);
          run = -1;
        }
      }
    }
    ctx.fillStyle = front;
    for (const i of beats) {
      const c = i % cols;
      const r = Math.floor(i / cols);
      ctx.fillRect(xs[c], ys[r], xs[c + 1] - xs[c], ys[r + 1] - ys[r]);
    }
  };

  const resize = () => {
    lay();
    draw();
  };
  window.addEventListener('resize', resize);
  lay();
  draw();

  return {
    canvas,
    play(ms: number, done?: () => void) {
      gsap.to(state, {
        p: 1,
        duration: ms / 1000,
        ease: 'none',
        onUpdate: draw,
        onComplete: () => {
          draw();
          done?.();
        },
      });
    },
    remove() {
      gsap.killTweensOf(state);
      window.removeEventListener('resize', resize);
      canvas.remove();
    },
  };
}

let leaving = false;
let active: ReturnType<typeof overlay> | null = null;

/** 'double', first half: fill the screen, then go */
function leave(url: string) {
  if (leaving) return;
  leaving = true;
  try {
    sessionStorage.setItem(KEY, String(Date.now()));
  } catch {
    // no storage: the page still goes, it just opens without the second half
  }
  lenis()?.stop();
  active = overlay('cover');
  let gone = false;
  const go = () => {
    if (gone) return;
    gone = true;
    window.location.assign(url);
  };
  active.play(COVER_MS, go);
  // a page that is not drawing (a hidden tab) still goes
  window.setTimeout(go, COVER_MS + 700);
  // the visitor stopped the load (Esc) or it never answered: this page is still here, so it must not stay under ink
  window.setTimeout(() => {
    if (leaving) restore();
  }, COVER_MS + 6000);
}

/** 'double', second half: the page is under ink (html.is-pt), the blocks leave */
function arrive() {
  let marked = false;
  try {
    const v = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);
    marked = !!v && Date.now() - Number(v) < 10000;
  } catch {
    // no storage, no mark
  }
  if ((!marked && !reloaded) || still.matches || root.dataset.pt !== 'in') {
    root.classList.remove('is-pt');
    release();
    return;
  }
  const t0 = performance.now();
  const ov = overlay('reveal');
  active = ov;
  // the canvas is the same whole ink screen as the CSS one, so taking the CSS one away shows nothing
  root.classList.remove('is-pt');
  const loaded = document.readyState === 'complete' ? Promise.resolve() : new Promise<void>((res) => window.addEventListener('load', () => res(), { once: true }));
  Promise.race([Promise.all([document.fonts.ready, loaded]), wait(MAX_WAIT_MS)])
    .then(() => new Promise<void>((res) => requestAnimationFrame(() => requestAnimationFrame(() => res()))))
    .then(() => wait(Math.max(0, HOLD_MS - (performance.now() - t0))))
    .then(() =>
      ov.play(REVEAL_MS, () => {
        ov.remove();
        active = null;
        release();
      }),
    );
}

type ViewTransitionLike = { ready: Promise<void>; finished: Promise<void>; skipTransition(): void };

/**
  'single': the new page is under the browser's view transition (Base.astro). A clip-path staircase on the
  new layer follows the front, built from the same blocks as the orange canvas, so the two stay together.
*/
function sweep(vt: ViewTransitionLike) {
  const canvas = document.createElement('canvas');
  canvas.className = 'pt';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d')!;
  const front = token('--orange');
  lenis()?.stop();

  const box = canvas.getBoundingClientRect();
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  const W = (canvas.width = Math.round(box.width * dpr));
  const H = (canvas.height = Math.round(box.height * dpr));
  const cols = columns();
  const size = W / cols;
  const rows = Math.ceil(H / size);
  const xs = Array.from({ length: cols + 1 }, (_, i) => (i === cols ? W : Math.round(i * size)));
  const ys = Array.from({ length: rows + 1 }, (_, i) => (i === rows ? H : Math.min(H, Math.round(i * size))));
  const axis = axisFor('cover');
  const beat = tablet.matches ? Math.min(SWEEP_BEAT, ORANGE_ROWS / rows) : SWEEP_BEAT;
  const th = thresholds(cols, rows, 31, axis, 0.01, 0.99 - beat);

  // a block never changes before the ones ahead of it in its line, so what is uncovered is one clean staircase
  if (axis === 'top') {
    for (let r = 1; r < rows; r++) for (let c = 0; c < cols; c++) th[r * cols + c] = Math.max(th[r * cols + c], th[(r - 1) * cols + c]);
  } else {
    for (let r = 0; r < rows; r++) for (let c = cols - 2; c >= 0; c--) th[r * cols + c] = Math.max(th[r * cols + c], th[r * cols + c + 1]);
  }

  // edges in CSS px for the clip-path (the last edge is the exact size of the screen)
  const cssX = xs.map((x, i) => (i === cols ? box.width : x / dpr));
  const cssY = ys.map((y, i) => (i === rows ? box.height : y / dpr));
  const num = (v: number) => `${Math.round(v * 100) / 100}px`;

  /** the uncovered area at share p of the sweep, as a polygon with the same number of points at every p */
  const polygon = (p: number) => {
    const pts: string[] = [];
    if (axis === 'top') {
      pts.push('0px 0px', `${num(cssX[cols])} 0px`);
      for (let c = cols - 1; c >= 0; c--) {
        let k = 0;
        while (k < rows && th[k * cols + c] <= p) k++;
        pts.push(`${num(cssX[c + 1])} ${num(cssY[k])}`, `${num(cssX[c])} ${num(cssY[k])}`);
      }
    } else {
      pts.push(`${num(cssX[cols])} 0px`);
      for (let r = 0; r < rows; r++) {
        let k = 0;
        while (k < cols && th[r * cols + (cols - 1 - k)] <= p) k++;
        pts.push(`${num(cssX[cols - k])} ${num(cssY[r])}`, `${num(cssX[cols - k])} ${num(cssY[r + 1])}`);
      }
      pts.push(`${num(cssX[cols])} ${num(cssY[rows])}`);
    }
    return `polygon(${pts.join(', ')})`;
  };

  /** the blocks that have just changed show orange */
  const draw = (p: number) => {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = front;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const t = th[r * cols + c];
        if (p >= t && p < t + beat) ctx.fillRect(xs[c], ys[r], xs[c + 1] - xs[c], ys[r + 1] - ys[r]);
      }
    }
  };

  let ended = false;
  let raf = 0;
  const end = () => {
    if (ended) return;
    ended = true;
    cancelAnimationFrame(raf);
    canvas.remove();
    root.classList.remove('is-vt');
    try {
      vt.skipTransition();
    } catch {
      // already over
    }
    release();
    lenis()?.start();
  };
  // never stay under a sweep that cannot finish
  window.setTimeout(end, SWEEP_MS + 2500);
  vt.finished.then(end, end);

  vt.ready.then(() => {
    if (ended) return;
    const frames = Math.max(2, Math.round(SWEEP_MS / 16.7));
    const keyframes = Array.from({ length: frames + 1 }, (_, i) => ({
      clipPath: polygon(i / frames),
      offset: i / frames,
      easing: 'steps(1, end)',
    }));
    const anim = root.animate(keyframes, {
      duration: SWEEP_MS,
      easing: 'linear',
      fill: 'both',
      pseudoElement: '::view-transition-new(root)',
    } as KeyframeAnimationOptions);
    const tick = () => {
      const p = Math.min(1, Number(anim.currentTime ?? 0) / SWEEP_MS);
      draw(p);
      if (p < 1 && !ended) raf = requestAnimationFrame(tick);
    };
    tick();
    anim.finished.then(end, end);
  }, end);
}

/** the page was kept by the browser while a cover was on it: take the cover away */
function restore() {
  leaving = false;
  active?.remove();
  active = null;
  document.querySelectorAll('canvas.pt').forEach((c) => c.remove());
  root.classList.remove('is-pt');
  release();
  lenis()?.start();
}

document.addEventListener('click', (e) => {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const link = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
  if (!link || (link.target && link.target !== '_self') || link.hasAttribute('download')) return;
  // href="#" has nothing to open yet (Learn more, the lists in the phone menu): the page stays where it is
  if (link.getAttribute('href') === '#') {
    e.preventDefault();
    return;
  }
  const url = new URL(link.href, window.location.href);
  if (url.origin !== window.location.origin) return;
  const to = pathOf(url.pathname);
  const here = pathOf(window.location.pathname);
  // a link to the page you are on (no "#" part) has nothing to load: it used to reload the page, and the phone menu lagged
  if (to === here && !url.hash && PAGES.includes(to)) {
    e.preventDefault();
    if (window.scrollY > 8) {
      const l = lenis();
      if (l?.scrollTo) l.scrollTo(0);
      else window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    return;
  }
  if (still.matches || !PAGES.includes(to) || to === here) return;
  // 'single': the browser does the whole transition, the link just goes
  if (oneSweep) return;
  e.preventDefault();
  leave(url.href);
});

window.addEventListener('pageshow', (e) => {
  if (e.persisted) restore();
});

if (reloaded) {
  // back to the top, also when the browser restores a position after the load
  const top = () => {
    const l = lenis();
    if (l?.scrollTo) l.scrollTo(0, { immediate: true, force: true });
    else window.scrollTo(0, 0);
  };
  top();
  window.addEventListener('load', top, { once: true });
}

if (oneSweep && !reloaded) {
  // the head script of Base.astro caught the event before this module ran (or fires it a moment after)
  const w = window as unknown as { __ptVT?: ViewTransitionLike };
  if (w.__ptVT) sweep(w.__ptVT);
  else window.addEventListener('strata-vt', () => w.__ptVT && sweep(w.__ptVT), { once: true });
} else {
  arrive();
}

// the other page is fetched while the visitor reads, so the cover only waits for the blocks
const here = pathOf(window.location.pathname);
if (PAGES.includes(here) && !still.matches) {
  const prefetch = () => {
    PAGES.filter((p) => p !== here).forEach((page) => {
      const link = document.createElement('link');
      link.rel = 'prefetch';
      link.href = page;
      document.head.appendChild(link);
    });
  };
  const idle = (window as unknown as { requestIdleCallback?: (cb: () => void) => void }).requestIdleCallback;
  window.addEventListener('load', () => (idle ? idle(prefetch) : window.setTimeout(prefetch, 1500)), { once: true });
}
