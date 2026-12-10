/*
  Hero graphic, the page half: the isometric field with the three-plane stack, the 11x11 matrix on top, the
  nodes that arrive and drift, and the hover and click behaviour.

  The picture is drawn by hero-graphic-core.ts, in a worker (hero-graphic.worker.ts): the canvas is handed
  over to it (OffscreenCanvas), so the page's own thread does not redraw it. That redraw took about three
  quarters of the thread's time while the hero was on show, on a phone most of all. This file keeps what
  needs the page: it measures the hero and the slot, owns the clock that the intro timeline drives, listens
  to the pointer, and sends the worker the size, one message per frame, and the clicks. A browser without
  OffscreenCanvas, or a worker that fails, gets the same drawing code on the page's thread, as before.

  Spec, geometry and paint order: see hero-graphic-core.ts.
*/
import { isPhone, isTablet, pageUnit } from './viewport';
import {
  createCore,
  DZ,
  END_DY,
  HOVER_RETICLE,
  LIVE_FROM,
  PHONE_SCALE,
  PHONE_STACK_H,
  STACK_OFF,
  START_DY,
  TABLET_SCALE,
  type Core,
  type CoreMsg,
  type Geometry,
  type Pt,
  type Stats,
} from './hero-graphic-core';

export interface HeroGraphicOptions {
  hero: HTMLElement;
  canvas: HTMLCanvasElement;
  /** the box in the right column where the graphic ends up (below the nav) */
  slot: HTMLElement;
  ink: string;
  orange: string;
  /** reticle color (open item: ink now) */
  reticle: string;
  reducedMotion: boolean;
  /**
    The contact page (user, 2026-12-09: "the same graphic as the hero, smaller"): the picture at this share of the
    page scale, always laid out as on desktop (never the phone or tablet layout), whatever the screen width.
  */
  scale?: number;
}

export interface HeroGraphic {
  clock: { t: number; move: number };
  /** after the intro: the clock keeps running in real time */
  free: boolean;
  /** the picture can be drawn: the worker has started (at once where the page draws it itself) */
  ready: Promise<void>;
  draw(): void;
  /** call every frame with the seconds since the last one */
  tick(dt: number): void;
  /**
   * Tells `run` whether the picture is on screen, now and at every change. Its owner calls tick() only while it
   * is, so the frame loop that drives it can stop when the picture has scrolled away.
   */
  watch(run: (onScreen: boolean) => void): void;
  /** the node counts; with a worker they are the ones of its last frame */
  stats(): Stats;
  /** dev and tests: drop a node on the lattice point nearest to a hero-local point, as a click would */
  drop(x: number, y: number): void;
  destroy(): void;
}

export function createHeroGraphic(o: HeroGraphicOptions): HeroGraphic {
  const { hero, slot, reducedMotion } = o;
  const options = { ink: o.ink, orange: o.orange, reticle: o.reticle, reducedMotion };
  let canvas = o.canvas;
  const clock = { t: 0, move: 0 };

  let geometry: Geometry | null = null;
  let dirty = true;
  let visible = true;
  let watcher: ((onScreen: boolean) => void) | null = null;
  // phone and tablet: the picture holds still while the page is being scrolled. Redrawing it took about half of
  // every frame and made the scroll to the airport photo stutter (user, 2026-12-08)
  const SCROLL_REST = 180; // ms without a scroll before it moves again
  let scrolledAt = -SCROLL_REST;
  const onScroll = () => {
    scrolledAt = performance.now();
  };
  if (isPhone() || isTablet()) window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- where the picture is drawn: a worker, or this thread ---------- */
  let core: Core | null = null;
  let worker: Worker | null = null;
  let counts: Stats = { live: 0, exiting: 0, total: 0 };
  const send = (m: CoreMsg) => {
    if (worker) worker.postMessage(m);
    else core?.handle(m);
  };
  const direct = () => {
    core = createCore(canvas, canvas.getContext('2d')!, options);
  };
  /** the worker did not start, or it failed: a canvas that was handed over cannot be taken back, so a copy takes its place */
  const fallback = () => {
    worker?.terminate();
    worker = null;
    const copy = canvas.cloneNode(false) as HTMLCanvasElement;
    canvas.replaceWith(copy);
    canvas = copy;
    direct();
    if (geometry) send({ type: 'size', g: geometry, t: clock.t, move: clock.move, draw: true });
  };
  let ready = Promise.resolve();
  let handed: OffscreenCanvas | null = null;
  if (typeof Worker === 'function' && 'transferControlToOffscreen' in canvas) {
    try {
      handed = canvas.transferControlToOffscreen();
    } catch {
      handed = null; // the canvas has been drawn on already
    }
  }
  if (!handed) direct();
  else {
    try {
      const w = new Worker(new URL('./hero-graphic.worker.ts', import.meta.url), { type: 'module' });
      worker = w;
      ready = new Promise<void>((done) => {
        w.onmessage = (e: MessageEvent<{ type: 'ready' } | { type: 'stats'; stats: Stats }>) => {
          if (e.data.type === 'ready') done();
          else counts = e.data.stats;
        };
        w.onerror = () => {
          if (worker !== w) return;
          fallback();
          done();
        };
      });
      w.postMessage({ type: 'init', canvas: handed, options }, [handed]);
    } catch {
      fallback();
    }
  }

  const measure = (draw: boolean) => {
    const h = hero.getBoundingClientRect();
    const sl = slot.getBoundingClientRect();
    const W = h.width;
    const H = h.height;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let s = parseFloat(getComputedStyle(document.documentElement).fontSize) / 10 || 1; // screen px per design unit
    const unit = pageUnit();
    const slotLeft = sl.left - h.left;
    const slotTop = sl.top - h.top;
    const slotBottom = sl.bottom - h.top;
    // The slot starts 2px left of the divider and 2px above the header rule, as in Figma, where the left
    // column covers that strip. Here the picture lies under both lines, so its lines showed on the far
    // side of them: it is cut at the lines themselves (the slot's box without its negative margins).
    const margin = getComputedStyle(slot);
    const edgeLeft = slotLeft - (parseFloat(margin.marginLeft) || 0);
    const edgeTop = slotTop - (parseFloat(margin.marginTop) || 0);
    let start: Pt;
    let end: Pt;
    if (isPhone() && !o.scale) {
      const px = s; // one design pixel of the phone frame
      s = px * Math.min(PHONE_SCALE, sl.height / px / PHONE_STACK_H);
      const drop = (DZ + STACK_OFF) * s; // the middle plane lies this far under the origin
      // iPhone: the hero runs past the screen to cover Safari's toolbar strip (Hero.astro, a negative margin gives the
      // distance back). The picture fills that strip too, and stays centred on the screen above it.
      const tail = Math.max(0, -(parseFloat(getComputedStyle(hero).marginBottom) || 0));
      start = [W / 2, (H - tail) / 2 - drop];
      end = [slotLeft + sl.width / 2, slotTop + sl.height / 2 - drop + 2 * px];
    } else if (isTablet() && !o.scale) {
      const px = s; // one design pixel of the tablet frame
      s = px * Math.min(TABLET_SCALE, sl.height / px / PHONE_STACK_H);
      const drop = (DZ + STACK_OFF) * s;
      start = [W / 2, H / 2 - drop];
      end = [slotLeft + sl.width / 2, slotTop + sl.height / 2 - drop + 4 * px];
    } else {
      s *= o.scale ?? 1;
      start = [W / 2, H / 2 + START_DY * s];
      end = [slotLeft + sl.width / 2, slotTop + sl.height / 2 + END_DY * s];
    }
    geometry = { W, H, dpr, unit, s, slotLeft, slotBottom, edgeLeft, edgeTop, start, end };
    send({ type: 'size', g: geometry, t: clock.t, move: clock.move, draw });
    dirty = !draw;
  };

  /* the pointer, hero-local: it goes to the drawing with every frame */
  const hov = { x: -1, y: -1, in: false };
  let lastPointer = 'mouse';
  const canHover = () => HOVER_RETICLE && lastPointer !== 'touch';
  const liveOn = () => clock.t > LIVE_FROM;

  const api: HeroGraphic = {
    clock,
    free: false,
    ready,
    draw() {
      send({ type: 'draw', t: clock.t, move: clock.move });
      dirty = false;
    },
    tick(dt) {
      if (!visible) return;
      if (api.free && performance.now() - scrolledAt < SCROLL_REST) return;
      if (api.free) clock.t += dt;
      // with reduced motion the picture is still: a frame goes out only when something changed
      if (reducedMotion && !dirty) return;
      send({ type: 'step', dt, t: clock.t, move: clock.move, hx: hov.x, hy: hov.y, hin: hov.in, hover: canHover(), dirty });
      dirty = false;
    },
    watch(run) {
      watcher = run;
      run(visible);
    },
    stats: () => (core ? core.stats() : counts),
    drop(x, y) {
      send({ type: 'drop', x, y, t: clock.t, move: clock.move });
    },
    destroy() {
      watcher?.(false);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener('scroll', onScroll);
      slot.removeEventListener('pointermove', onMove);
      slot.removeEventListener('pointerleave', onLeave);
      slot.removeEventListener('click', onClick);
      worker?.terminate();
    },
  };

  /* ---------- input: the field is the graphic slot, outside the stack ---------- */
  const onMove = (e: PointerEvent) => {
    lastPointer = e.pointerType;
    const r = hero.getBoundingClientRect();
    hov.x = e.clientX - r.left;
    hov.y = e.clientY - r.top;
    hov.in = true;
    dirty = true;
  };
  const onLeave = () => {
    hov.in = false;
    dirty = true;
  };
  const onClick = (e: MouseEvent) => {
    // touch has no hover, so no reticle and no drop (tap-to-drop is off by default)
    if ((e as PointerEvent).pointerType === 'touch' || !canHover()) return;
    // (a click on the stack is refused inside drop; the reticle's fade-in does not matter here)
    if (!liveOn()) return;
    const r = hero.getBoundingClientRect();
    api.drop(e.clientX - r.left, e.clientY - r.top);
  };
  slot.addEventListener('pointermove', onMove);
  slot.addEventListener('pointerleave', onLeave);
  slot.addEventListener('click', onClick);

  const ro = new ResizeObserver(() => measure(true));
  ro.observe(hero);
  ro.observe(slot);
  // nothing to draw or simulate while the hero has scrolled out of the screen
  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) dirty = true;
    watcher?.(visible);
  });
  io.observe(hero);

  measure(false);
  return api;
}
