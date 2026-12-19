/*
  People: one description at a time, and pixels over the other faces.

  Desktop (Figma 839:220). Nothing is open until the pointer is on a photo (the name beside it does
  not count), or a person has keyboard focus, or a photo is tapped (touch screen). Then
    - their description and facts type on in the column left of the rule, behind the pixel cursor (text-fx.ts),
    - every other face is partly covered by pixels: some squares of a COLS x COLS grid, most of them
      over the face. The squares are ink at 95% (user, 2026-12-08; they were orange before), and the
      photo under them drops to DIM (50%) as they land (user, 2026-12-09, to try).
  Leaving plays both backwards. Moving from one photo to the next swaps them with no wait.

  Phone (Figma 839:2353). A description opens under the row of its person. Nobody is open on load
  (user, 2026-12-09; the frame draws the first one open): the first description opens on the first tap.
  Tapping another person folds it away and unfolds theirs, while the tapped portrait stays
  where it is on the screen. While somebody is open, the other faces are partly covered by the same
  pixels as on desktop (user, 2026-12-08). Tapping the open person again folds their description
  away and clears every face (user, 2026-12-10; before, the second tap only lifted the pixels).
  Phone and tablet (user, 2026-12-10): tapping another person of the same row changes the words in the
  open description, with no folding; and the line over a description draws in from the left as it
  opens and runs out to the right as it closes.

  The page never scrolls frame by frame here (user, 2026-12-19: on an iPhone it shook up and down). It used to
  measure the portrait and correct the scroll on every frame; Safari scrolls in another process, so the
  measurement came back late and the corrections chased each other. Now a change does at most two scrolls, both
  worked out before it starts: one instant, to hold the tapped portrait while a description above it goes (ghost),
  and one native smooth scroll, to make room for a description that would open below the screen.

  Tablet (Figma 839:2416). The same as the phone, with the desktop's rows (two, three, three).

  Numbers to tune: COLS and COVER (the pixels), DIM, IN_MS, OUT_MS, TEXT_SPEED, LINE_GAP, LEAVE_MS, FOLD, LINE.
  Reduced motion: everything switches at once.
*/
import { gsap } from 'gsap';
import { SplitText } from './split-text';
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
/** phone and tablet: seconds for a description to fold or unfold */
const FOLD = 0.36;
/** phone and tablet: seconds for the line over a description to draw in, or to run out */
const LINE = 0.5;

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

/** the description and the facts behind the pixel cursor, line after line: render(ms) draws a moment of it, end() leaves plain text */
function typeOn(box: HTMLElement) {
  const split = SplitText.create(box.querySelectorAll<HTMLElement>('[data-bio-type]'), { type: 'lines', aria: 'none' });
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

  /*
    Where the mouse is, anywhere in the window: the check on scroll (below) needs it. It used to be read over this
    section only, so a photo scrolled under a resting mouse was checked against an old spot, taken for "not on a
    photo" and cleared, and nothing happened until the mouse left the photo and came back (user, 2026-12-11).
  */
  let px = -1;
  let py = -1;
  window.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType === 'touch') return;
      px = e.clientX;
      py = e.clientY;
    },
    { passive: true },
  );

  // a wheel turn also says where the mouse is: a mouse left still since the page opened is only known from it
  window.addEventListener(
    'wheel',
    (e) => {
      px = e.clientX;
      py = e.clientY;
    },
    { passive: true },
  );
  /** this section is on screen: only then is the place under the mouse looked at while the page scrolls */
  const onScreen = () => {
    const r = root.getBoundingClientRect();
    return r.bottom > 0 && r.top < window.innerHeight;
  };
  cards.forEach((card, i) => {
    // the pointer and the finger count on the photo only; keyboard focus is on the whole button
    const photo = faces[i].box;
    photo.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'touch') enter(i);
    });
    // a move over a photo counts too, in case the way in was missed (the section starts late, or a scroll cleared it)
    photo.addEventListener(
      'pointermove',
      (e) => {
        if (e.pointerType !== 'touch') enter(i);
      },
      { passive: true },
    );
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

  // the page can scroll under a mouse that does not move: look again at who is under it, also when no one was
  // (user, 2026-12-17: a photo scrolled under a still mouse did not play)
  let queued = false;
  window.addEventListener(
    'scroll',
    () => {
      if (queued || px < 0 || (hover === null && !onScreen())) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        const under = document.elementFromPoint(px, py)?.closest<HTMLElement>('.person__face');
        const i = faces.findIndex((f) => f.box === under);
        if (i < 0) {
          if (hover !== null) leave();
        } else if (i !== hover) enter(i);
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

function initFold(root: HTMLElement, cards: HTMLElement[], bios: HTMLElement[]) {
  /* the faces are clear until somebody is picked */
  const pixels = covers(cards);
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
    el.style.marginBottom = `${(isTablet() ? 3.6 : 3.2) * v}rem`;
  };

  /* the line over each description is the piece of the width from lineS to lineE, 0 to 1 (Team.astro) */
  const lineS = bios.map(() => 0);
  const lineE = bios.map(() => 1);
  const line = (i: number, s: number, e: number) => {
    lineS[i] = s;
    lineE[i] = e;
    bios[i].style.setProperty('--line-s', String(s));
    bios[i].style.setProperty('--line-e', String(e));
  };
  const ease = gsap.parseEase('power2.inOut');

  // the row of a person (tablet: the rows of the page; phone: pairs)
  const pageRows = [...new Set(cards.map((c) => c.closest('.team__row')))];
  const rowOf = (k: number) => (isTablet() ? pageRows.indexOf(cards[k].closest('.team__row')) : Math.floor(k / 2));

  /*
    A description that closes ABOVE the tapped portrait. Its room goes at once and the page scrolls back by the same
    amount, once, so the portrait and all below it stand still; what is above is drawn where it was and slides
    down into place with transforms, while the description (a ghost with no height of its own) folds away.
  */
  interface Ghost {
    /** how far above its place the content over this description still is, in px */
    rest: number;
    draw(): void;
    end(): void;
  }
  const ghosts = new Map<number, Ghost>();
  const header = root.querySelector<HTMLElement>('.team__header');
  /** the distance still to go for something in `row`, from every ghost under it */
  const restUnder = (row: number, own = true) => {
    let sum = 0;
    ghosts.forEach((g, j) => {
      if (rowOf(j) > row || (own && rowOf(j) === row)) sum += g.rest;
    });
    return sum;
  };
  const drawGhosts = () => {
    const put = (el: HTMLElement | null, y: number) => {
      if (el) el.style.transform = y ? `translateY(${-y}px)` : '';
    };
    put(header, restUnder(-1));
    cards.forEach((c, j) => put(c, restUnder(rowOf(j))));
    ghosts.forEach((g) => g.draw());
  };
  /** returns how much room the description gave up */
  const ghost = (j: number, card: HTMLElement) => {
    const el = bios[j];
    const inner = el.firstElementChild as HTMLElement;
    const h = el.offsetHeight;
    const innerTop = inner.getBoundingClientRect().top;
    const cardTop = card.getBoundingClientRect().top;
    open[j] = 0;
    el.classList.add('is-on', 'is-ghost');
    el.style.height = el.style.marginTop = el.style.marginBottom = '0px';
    const full = inner.offsetHeight;
    const room = cardTop - card.getBoundingClientRect().top;
    const y0 = innerTop - (inner.getBoundingClientRect().top + room);
    const s0 = lineS[j];
    const e0 = lineE[j];
    const at = { x: 0 };
    let k = 0;
    const g: Ghost = {
      rest: room,
      draw() {
        inner.style.transform = `translateY(${y0 * (1 - k) - restUnder(rowOf(j), false)}px)`;
        inner.style.clipPath = `inset(0 0 ${full - h * (1 - k)}px 0)`;
      },
      end() {
        tween.kill();
        ghosts.delete(j);
        el.classList.remove('is-ghost');
        el.classList.toggle('is-on', j === picked);
        el.style.height = el.style.marginTop = el.style.marginBottom = '';
        inner.style.transform = inner.style.clipPath = '';
        drawGhosts();
      },
    };
    ghosts.set(j, g);
    const tween = gsap.to(at, {
      x: 1,
      duration: LINE,
      ease: 'none',
      onUpdate() {
        k = ease(clamp((at.x * LINE - (LINE - FOLD)) / FOLD, 0, 1));
        g.rest = room * (1 - k);
        const kLine = ease(at.x);
        line(j, s0 + (1 - s0) * kLine, e0 + (1 - e0) * kLine);
        drawGhosts();
      },
      onComplete: () => g.end(),
    });
    return room;
  };

  const choose = (i: number) => {
    // the picked person again closes: their description folds away and every face is clear (-1 = nobody)
    const was = picked;
    const next = i === picked ? -1 : i;
    if (next >= 0) ghosts.get(next)?.end(); // picked again while it was folding away
    // another person of the same row takes over the open description, so only the words change
    const swap = was >= 0 && next >= 0 && rowOf(was) === rowOf(next);
    pixels.show(next < 0 ? null : next);
    const card = cards[i];
    let top = card.getBoundingClientRect().top;
    let y = window.scrollY;
    fold?.kill();
    stopTyping();
    picked = next;
    cards.forEach((c, j) => c.setAttribute('aria-expanded', String(j === next)));

    /* a swap: the new description starts where the old one stands (height, margins, line) */
    let startH = 0;
    if (swap) {
      startH = bios[was].offsetHeight;
      line(next, lineS[was], lineE[was]);
      const v = open[was];
      set(was, 0);
      open[next] = v;
    }

    const page = document.documentElement;
    page.style.overflowAnchor = 'none'; // the browser must not correct the scroll on its own
    /* descriptions above the tapped person go away (see ghost) */
    let held = 0;
    open.forEach((v, j) => {
      if (v <= 0 || rowOf(j) >= rowOf(i)) return;
      const css = getComputedStyle(bios[j]);
      const room = bios[j].offsetHeight + parseFloat(css.marginTop) + parseFloat(css.marginBottom);
      // the top of the section is on screen: no hold, the rows just move up with the fold
      if (reduced.matches || root.getBoundingClientRect().top + room <= 0) {
        if (reduced.matches) {
          set(j, 0);
          held += room;
        } else held += ghost(j, card);
      } else top -= room;
    });
    if (held) {
      y -= held;
      window.scrollTo({ top: y, behavior: 'instant' });
    }

    let p: HTMLElement | null = null;
    let full = 0;
    let shift = 0;
    if (next >= 0) {
      bios[next].classList.add('is-on'); // shown before it is measured
      p = bios[next].firstElementChild as HTMLElement;
      full = p.offsetHeight;
      // if the description would open below the screen, move up by as much as it needs, but keep the portrait in view
      const bottom = top + card.offsetHeight + full + 16;
      if (!swap) shift = clamp(bottom - window.innerHeight, 0, Math.max(0, top - 80));
    }
    // a description that was shut, or on its way out, draws its line from the left again
    if (next >= 0 && !swap && (open[next] === 0 || lineS[next] > 0)) line(next, 0, 0);
    const fromS = lineS.slice();
    const fromE = lineE.slice();
    const from = open.slice();
    const to = open.map((_, j) => (j === next ? 1 : 0));

    if (p && !reduced.matches) {
      text = typeOn(p);
      t = 0;
      last = gsap.ticker.time;
      gsap.ticker.add(type);
    }

    // x runs from 0 to 1 over the LINE seconds of the whole change
    const step = (x: number) => {
      // a box that opens moves first and a box that closes moves last, so the line has time to get out
      const kIn = ease(Math.min(1, (x * LINE) / FOLD));
      const kOut = ease(clamp((x * LINE - (LINE - FOLD)) / FOLD, 0, 1));
      const kLine = ease(x);
      to.forEach((end, j) => {
        if (end || from[j] > 0) {
          // opening: the right end travels to the edge. Closing: the left end follows it out.
          const s = end ? fromS[j] * (1 - kLine) : fromS[j] + (1 - fromS[j]) * kLine;
          line(j, s, fromE[j] + (1 - fromE[j]) * kLine);
        }
        if (from[j] !== end) set(j, from[j] + (end - from[j]) * (end ? kIn : kOut));
      });
      if (swap) bios[next].style.height = kIn < 1 ? `${startH + (full - startH) * kIn}px` : '';
    };
    if (reduced.matches) {
      step(1);
      if (shift) window.scrollTo({ top: y + shift, behavior: 'instant' });
      page.style.overflowAnchor = '';
      return;
    }
    step(0);
    // one scroll, run by the browser itself; a finger on the page stops it
    if (shift) {
      const to = y + shift;
      if (held) requestAnimationFrame(() => requestAnimationFrame(() => picked === next && window.scrollTo({ top: to, behavior: 'smooth' })));
      else window.scrollTo({ top: to, behavior: 'smooth' });
    }
    const at = { x: 0 };
    fold = gsap.to(at, {
      x: 1,
      duration: LINE,
      ease: 'none',
      onUpdate: () => step(at.x),
      onComplete: () => {
        page.style.overflowAnchor = '';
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
  if (isPhone() || isTablet()) initFold(root, cards, bios);
  else initHover(root, cards, bios);
}
