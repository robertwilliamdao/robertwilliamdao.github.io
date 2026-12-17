/*
  "One decision, live in 30 days" (IndustryRollout.astro), on a desktop. Tablet and phone show a plain list.

    the line     --fill (0 to 1) on the list: the bright part runs from the top of the list to the middle of the
                 screen, and is full when the section's end has reached the foot of the screen.
    the picture  the row that lies on the middle of the screen says which week's picture shows. A new one comes
                 in square by square, each square orange for a moment before the picture is there (the pixel
                 language of the site; the order is the one of the use-case cards, use-cases-hover.ts). With
                 reduced motion it swaps at once.

  Numbers to tune: COLS (squares across the picture), TIME (seconds a change takes), BEAT (how long the orange
  shows, as a share of TIME).
*/
import { gsap } from 'gsap';
import { thresholds } from './use-cases-hover';
import { token } from './solution-util';
import { lineFill } from './scroll-fill';
import { isPhone, isTablet } from './viewport';

/** squares across the picture */
const COLS = 11;
const TIME = 0.7;
const BEAT = 0.07;

export function initRollout(root: HTMLElement) {
  if (isPhone() || isTablet()) return;
  const list = root.querySelector<HTMLElement>('[data-roll-list]')!;
  const steps = [...root.querySelectorAll<HTMLElement>('[data-roll-step]')];
  const frame = root.querySelector<HTMLElement>('[data-roll-frame]')!;
  const layers = [...frame.querySelectorAll<HTMLImageElement>('img')];
  const canvas = frame.querySelector('canvas')!;
  const ctx = canvas.getContext('2d')!;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const orange = token('--orange');

  let base = 0;
  let coming = -1;
  let tween: gsap.core.Tween | null = null;

  /** rows of squares in the frame */
  const rowsNow = () => Math.max(1, Math.ceil((frame.clientHeight / frame.clientWidth) * COLS - 0.01));

  /** the squares at progress p: the new picture where p has passed, orange just ahead of it */
  const draw = (p: number, th: Float64Array) => {
    const width = frame.clientWidth;
    const height = frame.clientHeight;
    const dpr = window.devicePixelRatio || 1;
    const rows = rowsNow();
    const at = Array.from({ length: Math.max(COLS, rows) + 1 }, (_, i) => Math.round(((i * width) / COLS) * dpr) / dpr);
    if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = orange;
    let d = '';
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < COLS; c++) {
        const t = th[r * COLS + c] * (1 - BEAT) + BEAT;
        if (p >= t) d += `M${at[c]} ${at[r]}H${at[c + 1]}V${at[r + 1]}H${at[c]}Z`;
        else if (p >= t - BEAT) ctx.fillRect(at[c], at[r], at[c + 1] - at[c], at[r + 1] - at[r]);
      }
    }
    layers[coming].style.clipPath = d ? `path('${d}')` : 'polygon(0 0, 0 0, 0 0)';
  };

  /** the new picture becomes the one underneath */
  const settle = () => {
    tween?.kill();
    tween = null;
    if (coming >= 0) base = coming;
    coming = -1;
    layers.forEach((img, i) => {
      img.classList.toggle('is-base', i === base);
      img.style.clipPath = '';
      img.style.visibility = '';
      img.style.zIndex = '';
    });
    ctx.clearRect(0, 0, frame.clientWidth, frame.clientHeight);
  };

  const show = (n: number) => {
    if (n === (coming >= 0 ? coming : base)) return;
    if (tween) settle();
    if (n === base) return;
    coming = n;
    if (reduce.matches) {
      settle();
      return;
    }
    const th = thresholds(rowsNow(), n, COLS);
    layers[n].style.visibility = 'visible';
    layers[n].style.zIndex = '2';
    const clock = { p: 0 };
    draw(0, th);
    tween = gsap.to(clock, { p: 1, duration: TIME, ease: 'none', onUpdate: () => draw(clock.p, th), onComplete: settle });
  };

  let queued = false;
  const update = () => {
    queued = false;
    const vh = window.innerHeight;
    const box = list.getBoundingClientRect();
    if (box.bottom < 0 || box.top > vh) return;
    lineFill(list, root);
    const line = vh / 2;
    let n = 0;
    steps.forEach((s, i) => {
      if (s.getBoundingClientRect().top <= line) n = i;
    });
    show(n);
  };
  const queue = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(update);
  };
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue);
  update();

  // dev only: window.__rollout(2) shows a week's picture without scrolling
  if (import.meta.env?.DEV) (window as unknown as Record<string, unknown>).__rollout = show;
}
