// Case studies: how the words and numbers change when another case opens (called from
// case-menu.ts, together with the charts in case-charts-anim.ts).
//
// Every case has its own copy of its text in the page. The panel that has just been shown starts
// with the text of the case that was open (read from that panel) and turns it into its own text:
//
//   headline            orange dots sweep over the old lines, the text changes under them, the dots
//                       clear to show the new lines (the headline effect of text-fx.ts, as on the big
//                       step title of The solution)
//   summary             the pixel cursor runs back along each line and erases it, the new text types
//                       on behind the same cursor (text-fx.ts cursorReveal). On the phone it changes
//                       letter by letter instead, line under line (user, 2026-12-08). When the new text
//                       has more or fewer lines, its box glides to the new height (no one-line jump).
//   the big "01/04"     desktop: both digits of the first number flip through digits, "/04" stays (user, 2026-12-11).
//                       Phone and tablet: the same on the number after "success story" (user, 2026-12-11)
//   KPI numbers         count from the old number to the new one
//   short words         the rail labels, KPI labels, the text under the KPI numbers, table cells and
//                       the names of the sources: a character that is the same stays, one that
//                       differs flips through random letters and lands on its new character
//                       (text-swap.ts). The text under the KPI numbers can be longer or shorter, so
//                       its box glides from the old height to the new one (no jump below it).
//   photo               fades over the old one (a copy of the old photo lies on top and fades out), when the
//                       two cases use different photos (user, 2026-12-09: a plain fade, it was a wipe from the top)
//
// Everything is a function of one clock T (seconds since the click), driven by one GSAP tween, so a
// click while a change is playing ends that change at once and starts the next from its last frame.
// A text that is the same in both cases does not move. The look is the TM table below.
import { gsap } from 'gsap';
import { SplitText } from './split-text';
import { cursorReveal, type Fx } from './text-fx';
import { FLIP, TICK, morphNumber, swapChars } from './text-swap';
import { dotGrid, paintDots, sizeCanvas, type DotGrid } from './dot-grid';
import { clamp, eio, eo, token } from './solution-util';
import { isPhone, isTablet } from './viewport';

gsap.registerPlugin(SplitText);

/** seconds from the click to the last piece */
const END = 2.2;

/** when each piece starts, in seconds after the click (+ i * gap for the i-th one of its kind) */
const TM = {
  rail: { at: 0, spread: 0.3 },
  /** the dots: sweep in 520 ms, clear out 560 ms (text-fx.ts); every line starts `lineGap` after the one above */
  headline: { at: 0.05, lineGap: 0.12 },
  /** the cursor: out starts at 0 (+ i * gap) and takes `out`; the new text starts at `swap` (+ i * inGap) */
  para: { gap: 0.04, out: 0.28, swap: 0.44, inGap: 0.08 },
  summary: { at: 0.1 },
  /** the big number: each digit flips for `flip`, the second `gap` after the first; "/04" takes `glide` to move over */
  count: { at: 0.05, flip: 0.34, gap: 0.1, glide: 0.2 },
  /** phone and tablet, the number in the eyebrow: it flips once the list has folded off it, or once the glide up to it is nearly over */
  eyebrow: { at: 0.35, afterGlide: 0.75 },
  kpiLabel: { at: 0.3, gap: 0.07, spread: 0.26 },
  kpiValue: { at: 0.35, gap: 0.09, dur: 0.9 },
  /** the text under a KPI number flips like a table cell; `spread` is longer because the text is */
  kpiText: { at: 0.45, gap: 0.09, spread: 0.5 },
  source: { at: 0.25, gap: 0.05, spread: 0.3 },
  chartWord: { at: 0.3, spread: 0.26 },
  table: { at: 0.55, rowGap: 0.07, spread: 0.3 },
  photo: { at: 0.1, dur: 0.8 },
};

/** the time a pixel cursor takes to cross a line (text-fx.ts D) */
const D = 480;
const DOT_IN = 520;
const DOT_HOLD = 60;
const DOT_OUT = 560;

interface Piece {
  /** draw the frame at t seconds */
  render(t: number): void;
  /** put the final text back and take down everything that was built */
  done(): void;
}

const all = <T extends Element>(root: ParentNode, selector: string) => Array.from(root.querySelectorAll<T>(selector));
/** the text of the element itself, without anything laid over it (the count-up copy of text-reveal.ts sits in a child span) */
const textOf = (el: Element) =>
  [...el.childNodes]
    .filter((n) => n.nodeType === Node.TEXT_NODE)
    .map((n) => n.textContent ?? '')
    .join('')
    .trim();
const set = (el: HTMLElement, text: string) => {
  if (el.textContent !== text) el.textContent = text;
};
const ds = () => (parseFloat(getComputedStyle(document.documentElement).fontSize) || 10) / 10;

/* ---------- the kinds of change ---------- */

/** short words: the characters that differ flip */
function flip(el: HTMLElement, a: string, b: string, at: number, spread: number, key: number): Piece {
  return {
    render: (t) => set(el, swapChars(a, b, t - at, spread, key)),
    done: () => set(el, b),
  };
}

/**
 * a sentence that wraps (the text under a KPI number): the characters flip as in flip(), and the
 * box glides from the height of the old text to the height of the new one, so the charts and the
 * table below it do not jump when the line count changes.
 *
 * The box has a set height for the whole flip, also when the old and the new text have the same
 * number of lines. A random letter is wider or narrower than the real one, so for a frame or two
 * the half-flipped sentence can break into one more (or one less) line. With a free height that
 * line pushed the table, the charts and the summary down by one line and back in 2 to 4 frames
 * (the layout "jerked" on every tab change). The set height keeps the layout still; the clip keeps
 * the extra line from drawing over the table.
 */
function flipText(el: HTMLElement, a: string, b: string, at: number, spread: number, key: number): Piece {
  let ha = -1;
  let hb = -1;
  const measure = () => {
    el.style.height = '';
    set(el, a);
    ha = el.getBoundingClientRect().height;
    set(el, b);
    hb = el.getBoundingClientRect().height;
  };
  return {
    render(t) {
      if (ha < 0) measure();
      set(el, swapChars(a, b, t - at, spread, key));
      const k = eio(clamp((t - at) / (spread + FLIP + 0.06)));
      el.style.height = `${ha + (hb - ha) * k}px`;
      el.style.overflow = 'hidden';
    },
    done() {
      set(el, b);
      el.style.height = '';
      el.style.overflow = '';
    },
  };
}

/** numbers: count from a to b (flip when they are not numbers) */
function count(el: HTMLElement, a: string, b: string, at: number, dur: number, key: number): Piece {
  return {
    render(t) {
      const k = eo(clamp((t - at) / dur));
      set(el, k <= 0 ? a : k >= 1 ? b : (morphNumber(a, b, k) ?? swapChars(a, b, t - at, 0.3, key)));
    },
    done: () => set(el, b),
  };
}

/** the digits that are as wide as each other in Monark: "1" and "7" are narrower and would shake the line */
const WIDE_DIGITS = '02345689';

/**
 * The big number over the summary ("01" of "01/04"): its digits flip through digits, left to right. Monark's digits
 * differ in width (a "1" is half of a "2"), so the box holds the wider of the two numbers while they flip, and
 * "/04" glides over before the flip (a wider number) or after it (a narrower one).
 */
function counter(el: HTMLElement, a: string, b: string, at: number): Piece {
  const C = TM.count;
  let wa = -1;
  let wb = -1;
  const measure = () => {
    el.style.width = '';
    set(el, a);
    wa = el.getBoundingClientRect().width;
    set(el, b);
    wb = el.getBoundingClientRect().width;
  };
  return {
    render(t) {
      if (wa < 0) measure();
      const u = t - at;
      const wider = wb > wa;
      const flipAt = wider ? C.glide : 0;
      const glideAt = wider ? 0 : C.flip + C.gap * (b.length - 1);
      el.style.width = `${wa + (wb - wa) * eio(clamp((u - glideAt) / C.glide))}px`;
      set(
        el,
        [...b]
          .map((to, j) => {
            const s = flipAt + j * C.gap;
            if (u < s) return a[j] ?? '';
            if (u >= s + C.flip) return to;
            return WIDE_DIGITS[(Math.floor((u - s) / TICK) * 3 + j * 5) % WIDE_DIGITS.length];
          })
          .join(''),
      );
    },
    done() {
      set(el, b);
      el.style.width = '';
    },
  };
}

/** seconds the box of a paragraph takes to glide to the height of its new text (it starts when the new text does) */
const PARA_GLIDE = 0.5;

/**
 * a paragraph: the cursor erases the old lines, then types the new ones. The summary sits at the
 * bottom of its column, so when the new text has one line more or less, the top of the paragraph moved
 * by a whole line in one frame. The box now glides from the old height to the new one instead.
 */
function paragraph(el: HTMLElement, a: string, b: string, at: number): Piece {
  const color = token('--cream');
  let split: SplitText | null = null;
  let fx: Fx[] = [];
  let shows: 'a' | 'b' | null = null;
  let ha = -1;
  let hb = -1;
  const measure = () => {
    el.style.height = '';
    el.textContent = a;
    ha = el.getBoundingClientRect().height;
    el.textContent = b;
    hb = el.getBoundingClientRect().height;
  };

  const teardown = () => {
    fx.forEach((f) => f.done());
    fx = [];
    split?.revert();
    split = null;
    shows = null;
  };
  const build = (which: 'a' | 'b') => {
    teardown();
    el.textContent = which === 'a' ? a : b;
    split = SplitText.create(el, { type: 'lines', linesClass: 'fx-line' });
    fx = split.lines.map((l) => cursorReveal(l as HTMLElement, { color, u: ds() }));
    shows = which;
  };
  const P = TM.para;

  return {
    render(t) {
      const u = t - at;
      if (ha < 0) measure();
      if (u < P.swap) {
        if (shows !== 'a') build('a');
        fx.forEach((f, i) => {
          const k = clamp((u - i * P.gap) / P.out);
          f.render(k <= 0 ? D + 300 : D * (1 - eio(k)));
        });
      } else {
        if (shows !== 'b') build('b');
        fx.forEach((f, i) => f.render((u - (P.swap + i * P.inGap)) * 1000));
      }
      el.style.height = ha === hb ? '' : `${ha + (hb - ha) * eio(clamp((u - P.swap) / PARA_GLIDE))}px`;
    },
    done() {
      teardown();
      el.textContent = b;
      el.style.height = '';
    },
  };
}

/** phone: seconds the letters of one line of the summary take to turn over, left to right, and how long after the line above it starts */
const LETTERS = { spread: 0.5, lineGap: 0.09 };

/**
 * a paragraph on the phone: it changes letter by letter, like the short words. The old and the new text
 * are cut into the lines they make on screen, and line i turns into line i while it is held on one line,
 * so no word jumps to another line on the way (a random letter is wider or narrower than the real one).
 */
function letters(el: HTMLElement, a: string, b: string, at: number, key: number): Piece {
  let rows: HTMLElement[] = [];
  let A: string[] = [];
  let B: string[] = [];
  let ha = 0;
  let hb = 0;
  /** the lines a text makes in the paragraph, and the height it takes */
  const measure = (text: string) => {
    el.textContent = text;
    const split = SplitText.create(el, { type: 'lines' });
    const lines = split.lines.map((l) => l.textContent ?? '');
    split.revert();
    el.textContent = text;
    return { lines, height: el.getBoundingClientRect().height };
  };
  const prepare = () => {
    el.style.height = '';
    ({ lines: A, height: ha } = measure(a));
    ({ lines: B, height: hb } = measure(b));
    rows = Array.from({ length: Math.max(A.length, B.length) }, () => {
      const row = document.createElement('span');
      row.style.cssText = 'display:block;white-space:nowrap';
      return row;
    });
    el.replaceChildren(...rows);
    el.style.overflow = 'hidden';
  };

  return {
    render(t) {
      if (!rows.length) prepare();
      const u = t - at;
      rows.forEach((row, i) => set(row, swapChars(A[i] ?? '', B[i] ?? '', u - i * LETTERS.lineGap, LETTERS.spread, key + i, true)));
      el.style.height = `${ha + (hb - ha) * eio(clamp(u / PARA_GLIDE))}px`;
    },
    done() {
      rows = [];
      el.textContent = b;
      el.style.height = '';
      el.style.overflow = '';
    },
  };
}

/**
 * A headline of any number of lines: dots cover the old lines, the text changes under them, the dots
 * clear. The cover is built once, before the first frame, and stays the same through the swap:
 *   - every line of it is as wide as the wider of the old and the new line, so the orange block does
 *     not jump wider or narrower when the text changes (the lines of the two texts have different
 *     lengths), and the dots that are missing do not move;
 *   - the clear front is measured over that one width, so every line clears at the same speed in px;
 *   - the box glides from the old height to the new one while the dots clear, so when the two texts
 *     have a different number of lines, nothing below the headline jumps.
 * The text itself is plain text in a single text node (no wrapped lines), so nothing reflows when
 * the effect ends. The dots lie on a layer inside the headline.
 */
function headline(el: HTMLElement, a: string, b: string, at: number): Piece {
  const dot = token('--orange');
  const mask = token('--ink');
  interface Line {
    ctx: CanvasRenderingContext2D;
    W: number;
    H: number;
    g: DotGrid;
    dots: { x: number; y: number; a: number; b: number }[];
  }

  /** the height of the box and the width of each rendered line of a text (measured on the real element) */
  const measure = (text: string) => {
    el.textContent = text;
    const box = el.getBoundingClientRect();
    const range = document.createRange();
    range.selectNodeContents(el);
    const rects = Array.from(range.getClientRects()).filter((r) => r.width > 0);
    const lines: { left: number; width: number; top: number }[] = [];
    for (const r of rects.sort((p, q) => p.top - q.top)) {
      const last = lines[lines.length - 1];
      if (last && Math.abs(r.top - last.top) < box.height / 4) last.width = Math.max(last.width, r.right - r.left);
      else lines.push({ left: r.left - box.left, width: r.width, top: r.top });
    }
    return { h: box.height, lines };
  };

  let text: Text | null = null;
  let layer: HTMLDivElement | null = null;
  let lines: Line[] = [];
  let Ha = 0;
  let Hb = 0;
  let swapAt = 0;
  let glide = 1;
  let shows: 'a' | 'b' = 'a';

  const prepare = () => {
    const A = measure(a);
    const B = measure(b);
    Ha = A.h;
    Hb = B.h;
    const lh = parseFloat(getComputedStyle(el).lineHeight) || Math.max(A.h / Math.max(1, A.lines.length), 1);
    const H = Math.round(lh);
    const n = Math.max(A.lines.length, B.lines.length);
    const left = Math.min(...A.lines.map((l) => l.left), ...B.lines.map((l) => l.left));
    const W = Math.ceil(Math.max(...A.lines.map((l) => l.width), ...B.lines.map((l) => l.width)));

    if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
    text = document.createTextNode(a);
    layer = document.createElement('div');
    layer.setAttribute('aria-hidden', 'true');
    layer.style.cssText = `position:absolute;left:${left}px;top:0;pointer-events:none`;
    el.replaceChildren(text, layer);

    // two rows of square dots that nearly fill the line, as in the headline effect of text-fx.ts
    const g = dotGrid(H);
    const cols = Math.ceil(W / g.S);
    lines = Array.from({ length: n }, (_, i) => {
      const cv = document.createElement('canvas');
      cv.style.cssText = `position:absolute;left:0;top:${Math.round(i * lh)}px;pointer-events:none`;
      layer!.appendChild(cv);
      const ctx = sizeCanvas(cv, W, H); // dot-grid.ts: exact size, dots touch (no gap)
      const dots: Line['dots'] = [];
      for (let c = 0; c <= cols; c++) {
        for (const y of g.rows) {
          if (Math.random() < 0.05) continue; // a few gaps, so it reads as data
          dots.push({ x: c * g.S, y, a: (c / cols) * 0.82 + Math.random() * 0.18, b: (c / cols) * 0.6 + Math.random() * 0.4 });
        }
      }
      return { ctx, W, H, g, dots };
    });
    el.style.height = `${Ha}px`;
    // all lines are covered when the last one has finished its sweep
    swapAt = (n - 1) * TM.headline.lineGap + (DOT_IN + DOT_HOLD / 2) / 1000;
    // the box takes its new height while the dots clear
    glide = (DOT_HOLD / 2 + DOT_OUT) / 1000 + (n - 1) * TM.headline.lineGap;
    shows = 'a';
  };
  const draw = (l: Line, pin: number, pout: number) => {
    l.ctx.clearRect(0, 0, l.W, l.H);
    paintDots(l.ctx, l.g, l.H, l.dots.filter((d) => pin >= d.a && pout < d.b), dot, mask);
  };

  return {
    render(t) {
      const u = t - at;
      if (!layer) prepare();
      if (u < swapAt) {
        if (shows !== 'a') {
          text!.nodeValue = a;
          shows = 'a';
        }
        lines.forEach((l, i) => draw(l, eo(clamp((u * 1000 - i * TM.headline.lineGap * 1000) / DOT_IN)), 0));
      } else {
        if (shows !== 'b') {
          text!.nodeValue = b;
          shows = 'b';
        }
        lines.forEach((l, j) => {
          const ms = (u - swapAt) * 1000 - j * TM.headline.lineGap * 1000;
          draw(l, 1, ms > DOT_HOLD / 2 ? eo(clamp((ms - DOT_HOLD / 2) / DOT_OUT)) : 0);
        });
      }
      if (Ha === Hb) return;
      if (isPhone() || isTablet()) {
        // The dots cover as many lines as the longer headline has. The box is that tall while they are
        // there, or their last line lies on the summary under it: it grows as they sweep in, and shrinks
        // once they have cleared.
        const most = Math.max(Ha, Hb);
        const h = u < swapAt + glide ? Ha + (most - Ha) * eio(clamp(u / 0.3)) : most + (Hb - most) * eio(clamp((u - swapAt - glide) / 0.28));
        el.style.height = `${h}px`;
      } else el.style.height = `${Ha + (Hb - Ha) * eio(clamp((u - swapAt) / glide))}px`;
    },
    done() {
      layer = null;
      lines = [];
      el.textContent = b;
      el.style.height = '';
      el.style.position = '';
    },
  };
}

/**
  A photo that is not the one before: it fades (user, 2026-12-09, a plain fade, not a wipe). The old panel is
  hidden, so a copy of its photo is laid over the new one, in the same place, and fades out. The new photo
  sits whole underneath, so the picture never dips to the dark page in the middle.
*/
function photo(img: HTMLImageElement, was: HTMLImageElement, at: number, dur: number): Piece | null {
  if (img.getAttribute('src') === was.getAttribute('src')) return null;
  // the phone has no photo (display: none): nothing to fade
  if (!img.getClientRects().length) return null;
  let ghost: HTMLImageElement | null = null;
  const prepare = () => {
    ghost = document.createElement('img');
    ghost.src = was.getAttribute('src') ?? '';
    ghost.alt = '';
    ghost.setAttribute('aria-hidden', 'true');
    ghost.style.cssText = 'position:absolute;left:0;top:0;display:block;object-fit:cover;pointer-events:none;opacity:1';
    img.before(ghost);
  };
  /** put the copy exactly over the new photo (the layout can move while the other pieces play) */
  const place = () => {
    if (!ghost) return;
    const g = ghost.getBoundingClientRect();
    const r = img.getBoundingClientRect();
    ghost.style.left = `${(parseFloat(ghost.style.left) || 0) + r.left - g.left}px`;
    ghost.style.top = `${(parseFloat(ghost.style.top) || 0) + r.top - g.top}px`;
    ghost.style.width = `${r.width}px`;
    ghost.style.height = `${r.height}px`;
  };
  return {
    render(t) {
      if (!ghost) prepare();
      place();
      const k = eio(clamp((t - at) / dur));
      ghost!.style.opacity = String(1 - k);
    },
    done: () => {
      ghost?.remove();
      ghost = null;
    },
  };
}

/* ---------- the change ---------- */

interface Run {
  tween: gsap.core.Tween;
  pieces: Piece[];
}
const running = new WeakMap<HTMLElement, Run>();

/** end a running change at once, so the panel rests with its own text */
function finish(main: HTMLElement | null) {
  const run = main ? running.get(main) : undefined;
  if (!main || !run) return;
  running.delete(main);
  run.tween.kill();
  run.pieces.forEach((p) => p.done());
}

export interface CasePanels {
  /** .cases__main: headline, card, KPIs, charts, table */
  main: HTMLElement | null;
  /** .cases__context: summary and photo */
  ctx: HTMLElement | null;
}

/** the panels of the case that has just been shown (`after`) and of the case that was open (`before`) */
export function animateCaseText(after: CasePanels, before: CasePanels) {
  if (!after.main || !before.main) return;
  finish(before.main);
  finish(after.main);

  const pieces: Piece[] = [];
  const add = (p: Piece | null) => {
    if (p) pieces.push(p);
  };
  /** the elements of `sel` in the new panel, each with the element at the same place in the old one */
  const pairs = (root: HTMLElement | null, old: HTMLElement | null, sel: string) => {
    if (!root || !old) return [];
    const was = all<HTMLElement>(old, sel);
    return all<HTMLElement>(root, sel).flatMap((el, i) => (was[i] ? [{ el, a: textOf(was[i]), b: textOf(el), i, was: was[i] }] : []));
  };
  const changed = <T extends { a: string; b: string }>(list: T[]) => list.filter((p) => p.a !== p.b);

  // the card rail: "Case 02 / Meridian Air" and "DOC. 002 / 004"
  changed(pairs(after.main, before.main, '.ccard__rail-label')).forEach((p) => add(flip(p.el, p.a, p.b, TM.rail.at, TM.rail.spread, 1 + p.i)));

  // the headline
  changed(pairs(after.main, before.main, '.cases__headline')).forEach((p) => add(headline(p.el, p.a, p.b, TM.headline.at)));

  // the big number, the summary and the photo under the menu
  if (!isPhone() && !isTablet()) changed(pairs(after.ctx, before.ctx, '.cases__count-now')).forEach((p) => add(counter(p.el, p.a, p.b, TM.count.at)));
  else {
    // the number in the eyebrow ("success story · 01/04"). A pick made further down glides the page up to the
    // start of the case (case-menu.ts), so when the number is above the screen its digits wait for it
    const nav = document.querySelector<HTMLElement>('.sitenav')?.offsetHeight ?? 0;
    changed(pairs(after.main, before.main, '.cases__eyebrow-now')).forEach((p) =>
      add(counter(p.el, p.a, p.b, p.el.getBoundingClientRect().top < nav ? TM.eyebrow.afterGlide : TM.eyebrow.at)),
    );
  }
  changed(pairs(after.ctx, before.ctx, '.cases__summary')).forEach((p) =>
    add(isPhone() ? letters(p.el, p.a, p.b, TM.summary.at, 80) : paragraph(p.el, p.a, p.b, TM.summary.at)),
  );
  pairs(after.ctx, before.ctx, '.cases__photo').forEach((p) => add(photo(p.el as HTMLImageElement, p.was as HTMLImageElement, TM.photo.at, TM.photo.dur)));

  // the four KPIs
  changed(pairs(after.main, before.main, '.kpi__label')).forEach((p) => add(flip(p.el, p.a, p.b, TM.kpiLabel.at + p.i * TM.kpiLabel.gap, TM.kpiLabel.spread, 10 + p.i)));
  changed(pairs(after.main, before.main, '.kpi__value')).forEach((p) => add(count(p.el, p.a, p.b, TM.kpiValue.at + p.i * TM.kpiValue.gap, TM.kpiValue.dur, 20 + p.i)));
  changed(pairs(after.main, before.main, '.kpi__text')).forEach((p) =>
    add(flipText(p.el, p.a, p.b, TM.kpiText.at + p.i * TM.kpiText.gap, TM.kpiText.spread, 30 + p.i)),
  );

  // words in the charts: the names of the sources, and the titles and ticks when a case has its own
  changed(pairs(after.main, before.main, '.radial__label:not(.radial__label--ring)')).forEach((p) =>
    add(flip(p.el, p.a, p.b, TM.source.at + p.i * TM.source.gap, TM.source.spread, 40 + p.i)),
  );
  changed(pairs(after.main, before.main, '.chart__title, .radial__label--ring, .stems__tick')).forEach((p) =>
    add(flip(p.el, p.a, p.b, TM.chartWord.at, TM.chartWord.spread, 60 + p.i)),
  );

  // the table: every row flips, one after the other from the top
  const rows = all<HTMLElement>(after.main, '.qtable__row:not(.qtable__row--head)');
  const rowsWas = all<HTMLElement>(before.main, '.qtable__row:not(.qtable__row--head)');
  rows.forEach((row, r) => {
    const was = rowsWas[r];
    if (!was) return;
    const cells = all<HTMLElement>(row, ':scope > span');
    const cellsWas = all<HTMLElement>(was, ':scope > span');
    cells.forEach((cell, c) => {
      const a = cellsWas[c] ? textOf(cellsWas[c]) : '';
      const b = textOf(cell);
      if (a === b) return;
      // the question wraps on the phone, so it holds its height like the text under a KPI; the rest are one line
      const change = c === 0 ? flipText : flip;
      add(change(cell, a, b, TM.table.at + r * TM.table.rowGap, TM.table.spread, 100 + r * 5 + c));
    });
  });

  if (!pieces.length) return;
  const render = (t: number) => pieces.forEach((p) => p.render(t));
  render(0);
  const state = { T: 0 };
  const tween = gsap.to(state, {
    T: END,
    duration: END,
    ease: 'none',
    onUpdate: () => render(state.T),
    onComplete: () => finish(after.main),
  });
  running.set(after.main, { tween, pieces });
}
