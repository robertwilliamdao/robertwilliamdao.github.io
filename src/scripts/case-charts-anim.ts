// Case studies: how the two charts change when another case opens (called from case-menu.ts).
// Every case has its own copy of both charts in the page; this script only animates the one that
// has just been shown. It never changes what the charts say, only how they arrive.
//
//   Questions asked, live   the stems start at the heights of the case that was open and grow or
//                           shrink to their own height, left to right (a wave across the plot).
//   Sources by domain       the same wave: every source moves from the place it had in the case that
//                           was open to its own place (its link, its leader line and its label go
//                           with it), left to right in the order of the list. The chart is not drawn
//                           again, only what differs between the two cases moves.
//
// The look is these numbers: DURATION, SPREAD (both charts) and the times in radialBloom(). Stem
// heights and node positions come from the DOM (data-h on each stem, the SVG attributes, the places of the squares), which come
// from src/data/case-charts.ts, so a case with other data needs no change here. When the two cases
// have a different number of stems, the stems grow up from the baseline instead of morphing; when
// they have a different number of sources, the sources bloom out of the hub (radialBloom()). The
// words of the labels change in case-text-anim.ts.
import { gsap } from 'gsap';

/** length of the stem wave, in seconds */
const DURATION = 1.6;
/** how much of the wave is spent moving from the first stem to the last (0 = all at once) */
const SPREAD = 0.6;

/** a custom property the charts are drawn from (a number of rem, scaled by CSS: AnswerStems, SourceRadial) */
const read = (el: HTMLElement, name: string) => parseFloat(el.style.getPropertyValue(name));
const write = (el: HTMLElement, name: string, v: number) => el.style.setProperty(name, String(+v.toFixed(3)));
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const HIDE = 'inset(0% 100% 0% 0%)';
const SHOW = 'inset(0% 0% 0% 0%)';

type Run = { tl: gsap.core.Timeline; done: () => void };
const running = new WeakMap<HTMLElement, Run>();

const num = (el: Element, name: string) => Number(el.getAttribute(name));
const all = <T extends Element>(root: ParentNode, selector: string) => Array.from(root.querySelectorAll<T>(selector));

/** the stem heights (design px) that are on screen in a panel right now, even in the middle of a change */
const currentHeights = (panel: HTMLElement) => all<HTMLElement>(panel, '.stems__stem').map((el) => read(el, '--sh') * 10);

/** finish a running change at once, so the panel rests in its final state */
const finish = (panel: HTMLElement) => {
  const run = running.get(panel);
  if (!run) return;
  running.delete(panel);
  run.tl.progress(1, false).kill();
  run.done();
};

/** `panel` has just been shown; `from` is the panel of the case that was open before it */
export function animateCaseCharts(panel: HTMLElement, from: HTMLElement | null) {
  // what is on screen right now, even in the middle of a change
  const before = from ? currentHeights(from) : [];
  const beforeRadial = from ? readRadial(from) : null;
  if (from) finish(from);
  finish(panel);

  const tl = gsap.timeline();
  const cleanups: (() => void)[] = [];
  stems(tl, panel, before);
  if (!beforeRadial || !radialMorph(tl, panel, beforeRadial)) radialBloom(tl, panel, cleanups);

  const done = () => cleanups.forEach((fn) => fn());
  running.set(panel, { tl, done });
  tl.eventCallback('onComplete', () => {
    if (running.get(panel)?.tl === tl) running.delete(panel);
    done();
  });
}

function stems(tl: gsap.core.Timeline, panel: HTMLElement, before: number[]) {
  const els = all<HTMLElement>(panel, '.stems__stem');
  if (!els.length) return;

  const to = els.map((el) => Number(el.dataset.h));
  const start = before.length === els.length ? before : els.map(() => 0);
  const ease = gsap.parseEase('power3.out');
  const last = Math.max(1, els.length - 1);

  /** t = 0..1 over the whole wave; every stem has its own slice of it, later for stems further right */
  const apply = (t: number) => {
    for (let i = 0; i < els.length; i++) {
      const local = clamp(t * (1 + SPREAD) - (i / last) * SPREAD);
      const h = start[i] + (to[i] - start[i]) * ease(local);
      write(els[i], '--sh', h / 10); // the top of the stem follows in CSS
    }
  };

  apply(0);
  const wave = { t: 0 };
  tl.to(wave, { t: 1, duration: DURATION, ease: 'none', onUpdate: () => apply(wave.t), onComplete: () => apply(1) }, 0);
}

/* a source and the hub are squares laid over the drawing (SourceRadial.astro): their middle and width are custom properties, as numbers of rem */
interface Square {
  cx: number;
  cy: number;
  d: number;
}
const place = (el: HTMLElement): Square => ({ cx: read(el, '--cx'), cy: read(el, '--cy'), d: read(el, '--d') });
const move = (el: HTMLElement, a: Square, b: Square, e: number) => {
  write(el, '--cx', mix(a.cx, b.cx, e));
  write(el, '--cy', mix(a.cy, b.cy, e));
  write(el, '--d', mix(a.d, b.d, e));
};
/** a square travels from one place and width to another, on the timeline */
const fly = (tl: gsap.core.Timeline, el: HTMLElement, a: Square, b: Square, duration: number, at: number) => {
  const ease = gsap.parseEase('power3.out');
  const k = { t: 0 };
  const apply = () => move(el, a, b, ease(k.t));
  apply();
  tl.to(k, { t: 1, duration, ease: 'none', onUpdate: apply, onComplete: apply }, at);
};

/** where everything of the sources chart is, as numbers (the squares, SVG attributes, and the label places: --lx, --ly, --ldy) */
interface RadialState {
  nodes: Square[];
  links: { x2: number; y2: number }[];
  leaders: { x1: number; x2: number; y: number }[];
  labels: { x: number; y: number; dy: number }[];
}

const nodeLabels = (panel: HTMLElement) => all<HTMLElement>(panel, '.radial__label:not(.radial__label--ring)');

function readRadial(panel: HTMLElement): RadialState {
  return {
    nodes: all<HTMLElement>(panel, '.radial__node').map(place),
    links: all<SVGLineElement>(panel, '.radial__links line').map((el) => ({ x2: num(el, 'x2'), y2: num(el, 'y2') })),
    leaders: all<SVGLineElement>(panel, '.radial__leaders line').map((el) => ({ x1: num(el, 'x1'), x2: num(el, 'x2'), y: num(el, 'y1') })),
    labels: nodeLabels(panel).map((el) => ({ x: read(el, '--lx'), y: read(el, '--ly'), dy: read(el, '--ldy') })),
  };
}

const mix = (a: number, b: number, e: number) => (e >= 1 ? b : a + (b - a) * e);

/**
 * The sources move from where they were to where the new case has them. Same wave as the stems
 * (a source starts a little later than the one before it). Returns false when the two charts do
 * not have the same parts, so the caller can draw the new chart in instead.
 */
function radialMorph(tl: gsap.core.Timeline, panel: HTMLElement, from: RadialState) {
  const to = readRadial(panel);
  const n = to.nodes.length;
  if (!n || from.nodes.length !== n || from.links.length !== to.links.length || from.leaders.length !== to.leaders.length || from.labels.length !== to.labels.length) return false;

  const nodes = all<HTMLElement>(panel, '.radial__node');
  const links = all<SVGLineElement>(panel, '.radial__links line');
  const leaders = all<SVGLineElement>(panel, '.radial__leaders line');
  const labels = nodeLabels(panel);
  const ease = gsap.parseEase('power3.out');
  const last = Math.max(1, n - 1);
  const set = (el: Element, attrs: Record<string, number>) => Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, String(+v.toFixed(3))));

  const apply = (t: number) => {
    for (let i = 0; i < n; i++) {
      const e = ease(clamp(t * (1 + SPREAD) - (i / last) * SPREAD));
      move(nodes[i], from.nodes[i], to.nodes[i], e);
      if (links[i]) set(links[i], { x2: mix(from.links[i].x2, to.links[i].x2, e), y2: mix(from.links[i].y2, to.links[i].y2, e) });
      if (leaders[i]) {
        const y = mix(from.leaders[i].y, to.leaders[i].y, e);
        set(leaders[i], { x1: mix(from.leaders[i].x1, to.leaders[i].x1, e), x2: mix(from.leaders[i].x2, to.leaders[i].x2, e), y1: y, y2: y });
      }
      if (labels[i]) {
        write(labels[i], '--lx', mix(from.labels[i].x, to.labels[i].x, e));
        write(labels[i], '--ly', mix(from.labels[i].y, to.labels[i].y, e));
        write(labels[i], '--ldy', mix(from.labels[i].dy, to.labels[i].dy, e));
      }
    }
  };

  apply(0);
  const wave = { t: 0 };
  tl.to(wave, { t: 1, duration: DURATION, ease: 'none', onUpdate: () => apply(wave.t), onComplete: () => apply(1) }, 0);
  return true;
}

/** a chart that cannot change from the one before (other parts): it is drawn in from the hub */
function radialBloom(tl: gsap.core.Timeline, panel: HTMLElement, cleanups: (() => void)[]) {
  const hub = panel.querySelector<HTMLElement>('.radial__hub');
  const links = all<SVGLineElement>(panel, '.radial__links line');
  if (!hub || !links.length) return;
  const home = place(hub);
  // the middle and half width of the hub in the drawing's own units, for the SVG parts (every link starts there)
  const hx = num(links[0], 'x1');
  const hy = num(links[0], 'y1');
  const hr = home.d * 5;

  const rings = all<SVGCircleElement>(panel, '.radial__rings circle');
  const leaders = all<SVGLineElement>(panel, '.radial__leaders line');
  const nodes = all<HTMLElement>(panel, '.radial__node');
  const ringLabels = all<HTMLElement>(panel, '.radial__label--ring');
  const labels = all<HTMLElement>(panel, '.radial__label:not(.radial__label--ring)');

  // the hub pulses once, the rings widen out of it
  fly(tl, hub, { ...home, d: home.d * 2 }, home, 0.7, 0);
  rings.forEach((ring, i) => {
    tl.fromTo(ring, { attr: { r: hr } }, { attr: { r: num(ring, 'r') }, duration: 0.8, ease: 'power3.out' }, 0.05 + i * 0.09);
  });
  ringLabels.forEach((label, i) => {
    tl.fromTo(label, { clipPath: HIDE }, { clipPath: SHOW, duration: 0.35, ease: 'power2.out' }, 0.45 + i * 0.09);
  });

  // every source flies out of the hub; its link stretches after it, then the leader line and the label draw in
  nodes.forEach((node, i) => {
    const at = 0.2 + i * 0.07;
    const link = links[i];
    const cx = link ? num(link, 'x2') : hx; // the source's x in the drawing, read before the link is pulled in
    fly(tl, node, { cx: home.cx, cy: home.cy, d: 0 }, place(node), 0.85, at);

    if (link) tl.fromTo(link, { attr: { x2: hx, y2: hy } }, { attr: { x2: num(link, 'x2'), y2: num(link, 'y2') }, duration: 0.85, ease: 'power3.out' }, at);

    const leader = leaders[i];
    if (leader) {
      const x1 = num(leader, 'x1');
      const x2 = num(leader, 'x2');
      // the leader grows away from the node: from x1 when the node is at the x1 end, from x2 otherwise
      const fromX1 = Math.abs(x1 - cx) < Math.abs(x2 - cx);
      if (fromX1) tl.fromTo(leader, { attr: { x2: x1 } }, { attr: { x2 }, duration: 0.4, ease: 'power2.out' }, at + 0.6);
      else tl.fromTo(leader, { attr: { x1: x2 } }, { attr: { x1 }, duration: 0.4, ease: 'power2.out' }, at + 0.6);
    }

    if (labels[i]) tl.fromTo(labels[i], { clipPath: HIDE }, { clipPath: SHOW, duration: 0.35, ease: 'power2.out' }, at + 0.7);
  });

  // the wipe leaves no inline style behind
  cleanups.push(() => gsap.set([...ringLabels, ...labels], { clearProps: 'clipPath' }));
}
