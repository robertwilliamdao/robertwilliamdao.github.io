/*
  People: one description at a time, and pixels over the other faces.

  Desktop (Figma 665:6574). Nothing is open until the pointer is on a photo (the name beside it does
  not count), or a person has keyboard focus, or a photo is tapped (touch screen). Then
    - their description types on in the column left of the rule, behind the pixel cursor (text-fx.ts),
    - every other face is partly covered by pixels: some squares of a COLS x COLS grid, most of them
      over the face. The squares are ink at 95% (user, 2026-12-08; they were orange before), and the
      photo under them drops to DIM (50%) as they land (user, 2026-12-09, to try).
  Leaving plays both backwards. Moving from one photo to the next swaps them with no wait.

  Phone (Figma 703:66487). A description opens under the row of its person. Nobody is open on load
  (user, 2026-12-09; the frame draws the first one open): the first description opens on the first tap.
  Tapping another person folds it away and unfolds theirs, while the tapped portrait stays
  where it is on the screen. From the first tap on, the other faces are partly covered by the same
  pixels as on desktop (user, 2026-12-08); on load all faces are clear. Tapping the picked
  person again lifts the pixels, and once more puts them back.

  Tablet (Figma 703:66303). The same as the phone, with three people to a row.

  Numbers to tune: COLS and COVER (the pixels), DIM, IN_MS, OUT_MS, TEXT_SPEED, LINE_GAP, LEAVE_MS.
  Reduced motion: everything switches at once.
*/
import { gsap } from 'gsap';
import { SplitText } from 'gsap/SplitText';
import { cursorReveal } from './text-fx';
import { clamp, noiseField, rng, token } from './solution-util';
import { isPhone, isTablet } from './viewport';

gsap.registerPlugin(SplitText);

/** squares across a face, and the share of them that cover it */
const COLS = 6;
const COVER = 0.55;
/** how visible a covered photo stays between its squares (1 = as it is) */
const DIM = 0.5;
/** ms for the squares to land and to leave */
const IN_MS = 420;
const OUT_MS = 300;
/** the cursor over the description: its speed, the ms between two lines, how much faster it takes the text away */
const TEXT_SPEED = 1.35;
const LINE_GAP = 70;
const ERASE = 3;
/** ms the pointer may be between two photos before everything clears */
const LEAVE_MS = 150;
/** phone: seconds for a description to fold or unfold */
const FOLD = 0.36;

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

/** the description behind the pixel cursor: render(ms) draws a moment of it, end() leaves plain text */
function typeOn(p: HTMLElement) {
  const split = SplitText.create(p, { type: 'lines', aria: 'none' });
  const color = token('--cream');
  const fx = split.lines.map((line) => cursorReveal(line as HTMLElement, { color }));
  const length = fx.length ? fx[0].duration + (fx.length - 1) * LINE_GAP : 0;
  const render = (ms: number) => fx.forEach((f, k) => f.render(clamp(ms - k * LINE_GAP, 0, f.duration)));
  render(0);
  return {
    length,
    render,
    end() {
      fx.forEach((f) => f.done());
      split.revert();
    },
  };
}
type Typing = ReturnType<typeof typeOn>;

/* ---------- the pixels over a face ---------- */

interface Square {
  col: number;
  row: number;
  /** progress at which it lands */
  at: number;
}

/** which squares cover the face of person `index`, and in what order: the same on every visit, different per person */
function squares(index: number): Square[] {
  const seed = 101 + index * 13;
  const r = rng(seed);
  r();
  r(); // the first draws of a small seed are close to zero
  const noise = noiseField(COLS, COLS, 2, seed + 5);
  const all: { col: number; row: number; score: number; order: number }[] = [];
  for (let row = 0; row < COLS; row++) {
    for (let col = 0; col < COLS; col++) {
      const x = (col + 0.5) / COLS;
      const y = (row + 0.5) / COLS;
      const face = Math.max(0, 1 - Math.hypot((x - 0.5) / 0.45, (y - 0.45) / 0.5));
      all.push({ col, row, score: r() * 0.65 + noise(col, row) * 0.35 + face * 0.55, order: y * 0.3 + r() * 0.7 });
    }
  }
  const picked = all
    .sort((a, b) => b.score - a.score)
    .slice(0, Math.round(all.length * COVER))
    .sort((a, b) => a.order - b.order);
  return picked.map((s, i) => ({ col: s.col, row: s.row, at: i / picked.length }));
}

interface Face {
  box: HTMLElement;
  photo: HTMLElement;
  squares: Square[];
  canvas: HTMLCanvasElement | null;
  p: number;
  target: number;
}

/** draw a face's squares at its progress, on whole device pixels so no seam opens between two of them */
function paint(f: Face, color: string) {
  f.photo.style.opacity = f.p > 0 ? String(1 - (1 - DIM) * f.p) : '';
  if (f.p <= 0) {
    f.canvas?.remove();
    f.canvas = null;
    return;
  }
  if (!f.canvas) {
    f.canvas = document.createElement('canvas');
    f.canvas.setAttribute('aria-hidden', 'true');
    f.box.appendChild(f.canvas);
  }
  const rect = f.box.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  const w = Math.round(rect.width * dpr);
  const h = Math.round(rect.height * dpr);
  if (f.canvas.width !== w || f.canvas.height !== h) {
    f.canvas.width = w;
    f.canvas.height = h;
  }
  const ctx = f.canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = color;
  for (const s of f.squares) {
    if (f.p <= s.at) continue;
    const x = Math.round((s.col * w) / COLS);
    const y = Math.round((s.row * h) / COLS);
    ctx.fillRect(x, y, Math.round(((s.col + 1) * w) / COLS) - x, Math.round(((s.row + 1) * h) / COLS) - y);
  }
}

/** the squares over all the faces: show(i) covers every face but person i's, show(null) clears them all */
function covers(cards: HTMLElement[]) {
  const faces: Face[] = cards.map((card, i) => ({
    box: card.querySelector<HTMLElement>('.person__face')!,
    photo: card.querySelector<HTMLElement>('.person__photo')!,
    squares: squares(i),
    canvas: null,
    p: 0,
    target: 0,
  }));
  const shade = token('--ink-a95');
  let running = false;
  let last = 0;

  const tick = (time: number) => {
    const dt = (time - last) * 1000;
    last = time;
    let busy = false;
    for (const f of faces) {
      if (f.p === f.target) continue;
      f.p = f.target > f.p ? Math.min(f.target, f.p + dt / IN_MS) : Math.max(f.target, f.p - dt / OUT_MS);
      paint(f, shade);
      if (f.p !== f.target) busy = true;
    }
    if (!busy) {
      gsap.ticker.remove(tick);
      running = false;
    }
  };

  return {
    faces,
    show(except: number | null) {
      faces.forEach((f, i) => {
        f.target = except !== null && i !== except ? 1 : 0;
        if (reduced.matches) {
          f.p = f.target;
          paint(f, shade);
        }
      });
      if (running || reduced.matches) return;
      running = true;
      last = gsap.ticker.time;
      gsap.ticker.add(tick);
    },
    /** the squares are measured in px: draw them again at a new window size */
    repaint() {
      faces.forEach((f) => paint(f, shade));
    },
  };
}

function initHover(root: HTMLElement, cards: HTMLElement[], bios: HTMLElement[]) {
  const pixels = covers(cards);
  const { faces } = pixels;

  /* the description that is on screen: `t` ms into its typing, going forward (1) or being taken away (-1) */
  let text: { i: number; typing: Typing | null; t: number; length: number; dir: 1 | -1 } | null = null;

  const showBio = (i: number, on: boolean) => {
    bios[i].classList.toggle('is-on', on);
    bios[i].toggleAttribute('data-live', on);
  };
  const split = (d: NonNullable<typeof text>) => {
    d.typing = typeOn(bios[d.i].firstElementChild as HTMLElement);
    d.length = d.typing.length;
  };
  const unsplit = (d: NonNullable<typeof text>) => {
    d.typing?.end();
    d.typing = null;
  };
  const drop = () => {
    if (!text) return;
    unsplit(text);
    showBio(text.i, false);
    text = null;
  };

  const write = (i: number) => {
    if (text?.i === i) {
      text.dir = 1; // back on the same person while the text was leaving: carry on from there
      return;
    }
    drop();
    showBio(i, true);
    if (reduced.matches) {
      text = { i, typing: null, t: 0, length: 0, dir: 1 };
      return;
    }
    text = { i, typing: null, t: 0, length: 0, dir: 1 };
    split(text);
  };
  const erase = () => {
    if (!text) return;
    if (reduced.matches) {
      drop();
      return;
    }
    text.dir = -1;
    if (!text.typing) {
      split(text);
      text.t = text.length;
      text.typing!.render(text.t);
    }
  };

  let running = false;
  let last = 0;
  const tick = (time: number) => {
    const dt = (time - last) * 1000;
    last = time;
    let busy = false;
    if (text?.typing) {
      const d = text;
      d.t = d.dir > 0 ? Math.min(d.length, d.t + dt * TEXT_SPEED) : Math.max(0, d.t - dt * ERASE);
      d.typing!.render(d.t);
      if (d.dir > 0 && d.t >= d.length) unsplit(d);
      else if (d.dir < 0 && d.t <= 0) drop();
      else busy = true;
    }
    if (!busy) {
      gsap.ticker.remove(tick);
      running = false;
    }
  };
  const run = () => {
    if (running) return;
    running = true;
    last = gsap.ticker.time;
    gsap.ticker.add(tick);
  };

  /* who is picked: the one under the mouse, else the one with keyboard focus, else the one tapped */
  let hover: number | null = null;
  let focus: number | null = null;
  let tap: number | null = null;
  let active: number | null = null;
  let leaving = 0;

  const apply = () => {
    const next = hover ?? focus ?? tap;
    if (next === active) return;
    active = next;
    pixels.show(next);
    if (next === null) erase();
    else write(next);
    run();
  };

  const enter = (i: number) => {
    window.clearTimeout(leaving);
    hover = i;
    apply();
  };
  const leave = () => {
    window.clearTimeout(leaving);
    leaving = window.setTimeout(() => {
      hover = null;
      apply();
    }, LEAVE_MS);
  };

  let px = -1;
  let py = -1;
  root.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType === 'touch') return;
      px = e.clientX;
      py = e.clientY;
    },
    { passive: true },
  );

  cards.forEach((card, i) => {
    // the pointer and the finger count on the photo only; keyboard focus is on the whole button
    const photo = faces[i].box;
    photo.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'touch') enter(i);
    });
    photo.addEventListener('pointerleave', (e) => {
      if (e.pointerType !== 'touch') leave();
    });
    photo.addEventListener('click', (e) => {
      if ((e as PointerEvent).pointerType !== 'touch') return;
      tap = tap === i ? null : i;
      apply();
    });
    card.addEventListener('focus', () => {
      focus = card.matches(':focus-visible') ? i : null;
      apply();
    });
    card.addEventListener('blur', () => {
      focus = null;
      apply();
    });
  });
  document.addEventListener('pointerdown', (e) => {
    if (tap === null || (e.target as Element).closest?.('.person__face')) return;
    tap = null;
    apply();
  });

  // the page can scroll under a mouse that does not move: look again at who is under it
  let queued = false;
  window.addEventListener(
    'scroll',
    () => {
      if (queued || hover === null) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        const under = document.elementFromPoint(px, py)?.closest<HTMLElement>('.person__face');
        const i = faces.findIndex((f) => f.box === under);
        if (i < 0) leave();
        else if (i !== hover) enter(i);
      });
    },
    { passive: true },
  );

  // the lines and the squares are measured in px, so a new window size starts them again from where they are
  window.addEventListener('resize', () => {
    if (text?.typing) {
      if (text.dir < 0) drop();
      else unsplit(text);
    }
    pixels.repaint();
  });
}

/* ---------- phone and tablet: one description open under its row ---------- */

function initFold(cards: HTMLElement[], bios: HTMLElement[]) {
  const pixels = covers(cards);
  /* the faces are clear on load; the first tap covers the others */
  let covered = false;
  window.addEventListener('resize', () => pixels.repaint());
  /* how open each description is, 0 to 1 */
  const open = bios.map((b) => (b.classList.contains('is-on') ? 1 : 0));
  let picked = open.indexOf(1);
  let fold: gsap.core.Tween | null = null;
  let text: Typing | null = null;
  let t = 0;
  let last = 0;

  const type = (time: number) => {
    t += (time - last) * 1000 * TEXT_SPEED;
    last = time;
    text?.render(t);
    if (!text || t >= text.length) stopTyping();
  };
  const stopTyping = () => {
    gsap.ticker.remove(type);
    text?.end();
    text = null;
  };

  const set = (i: number, v: number) => {
    open[i] = v;
    const el = bios[i];
    el.classList.toggle('is-on', v > 0 || i === picked);
    if (v >= 1 || (v <= 0 && i !== picked)) {
      el.style.height = el.style.marginTop = el.style.marginBottom = '';
      return;
    }
    // the margins of the open state (Team.astro) shrink with the height, so nothing jumps when it is gone
    el.style.height = `${(el.firstElementChild as HTMLElement).offsetHeight * v}px`;
    el.style.marginTop = `${-0.4 * v}rem`;
    el.style.marginBottom = `${(isTablet() ? 2.4 : 2) * v}rem`;
  };

  const choose = (i: number) => {
    // the picked person again: the pixels come and go, the description stays open
    covered = i === picked ? !covered : true;
    pixels.show(covered ? i : null);
    if (i === picked) return;
    const card = cards[i];
    const top = card.getBoundingClientRect().top;
    fold?.kill();
    stopTyping();
    picked = i;
    cards.forEach((c, j) => c.setAttribute('aria-expanded', String(j === i)));

    bios[i].classList.add('is-on'); // shown before it is measured
    const p = bios[i].firstElementChild as HTMLElement;
    // if the description would open below the screen, move up by as much as it needs, but keep the portrait in view
    const bottom = top + card.offsetHeight + p.offsetHeight + 16;
    const shift = clamp(bottom - window.innerHeight, 0, Math.max(0, top - 80));
    const from = open.slice();
    const to = open.map((_, j) => (j === i ? 1 : 0));

    if (!reduced.matches) {
      text = typeOn(p);
      t = 0;
      last = gsap.ticker.time;
      gsap.ticker.add(type);
    }

    const root = document.documentElement;
    root.style.overflowAnchor = 'none'; // the browser must not correct the scroll a second time
    const step = (k: number) => {
      to.forEach((end, j) => {
        if (from[j] !== end) set(j, from[j] + (end - from[j]) * k);
      });
      const off = card.getBoundingClientRect().top - (top - shift * k);
      if (Math.abs(off) >= 0.5) window.scrollBy({ top: off, behavior: 'instant' });
    };
    if (reduced.matches) {
      step(1);
      root.style.overflowAnchor = '';
      return;
    }
    step(0);
    const at = { k: 0 };
    fold = gsap.to(at, {
      k: 1,
      duration: FOLD,
      ease: 'power2.inOut',
      onUpdate: () => step(at.k),
      onComplete: () => {
        root.style.overflowAnchor = '';
      },
    });
  };

  cards.forEach((card, i) => {
    card.setAttribute('aria-controls', bios[i].id);
    card.setAttribute('aria-expanded', String(i === picked));
    card.addEventListener('click', () => choose(i));
  });
}

export function initTeamPeople(root: HTMLElement) {
  const cards = [...root.querySelectorAll<HTMLElement>('[data-person]')];
  const bios = [...root.querySelectorAll<HTMLElement>('[data-bio]')];
  if (!cards.length || cards.length !== bios.length) return;
  if (isPhone() || isTablet()) initFold(cards, bios);
  else initHover(root, cards, bios);
}
