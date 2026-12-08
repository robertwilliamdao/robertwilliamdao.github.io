/*
  Two small helpers for text that changes in place (the case studies; the same swap as the one in
  step-transition.ts).

    swapChars     a word turns into another word: a character that is the same stays put, one that
                  differs flips through random letters for a moment and lands on its new character,
                  left to right.
    morphNumber   a number counts from one value to another and keeps its suffix ("1,200+" to "640+").

  Both are pure functions of the time `t` (seconds), so an animation built on them can be scrubbed,
  paused or ended at once.
*/

/** a flipping character shows random letters for FLIP seconds, a new one every TICK seconds */
export const FLIP = 0.2;
export const TICK = 0.045;
const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
/** for running text: a small letter flips through small letters */
const SMALL = 'abcdefghijklmnopqrstuvwxyz';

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
  apart so that two words do not flip in step. `keepCase` is for text that is not set in capitals.
*/
export function swapChars(a: string, b: string, t: number, spread: number, key: number, keepCase = false) {
  if (a === b) return b;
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
    else if (t >= s + FLIP || (keepCase && cb === ' ')) out += cb; // in a sentence a space lands at once, so words keep their shape
    else {
      const from = keepCase && !/[A-Z0-9]/.test(cb || ca) ? SMALL : GLYPHS;
      out += from[Math.floor(hash3(key, j, 11 + Math.floor((t - s) / TICK)) * from.length)];
    }
  }
  return out;
}

const NUM = /^([−+-]?)(\d[\d,]*(?:\.\d+)?)(.*)$/;

/**
  `a` counted into `b` at k (0 to 1): "−99%" to "−97%", "1,200+" to "640+". The decimals and the
  thousands commas follow the two values, the suffix of `a` stays until the half and then becomes
  the suffix of `b`. Returns null when one of them is not a number, so the caller can flip the
  characters instead.
*/
export function morphNumber(a: string, b: string, k: number): string | null {
  if (a === b) return b;
  const ma = NUM.exec(a);
  const mb = NUM.exec(b);
  if (!ma || !mb) return null;
  const sign = (m: RegExpExecArray) => (m[1] === '−' || m[1] === '-' ? -1 : 1);
  const va = sign(ma) * parseFloat(ma[2].replace(/,/g, ''));
  const vb = sign(mb) * parseFloat(mb[2].replace(/,/g, ''));
  const decimals = Math.max((ma[2].split('.')[1] || '').length, (mb[2].split('.')[1] || '').length);
  const group = ma[2].includes(',') || mb[2].includes(',');
  const v = va + (vb - va) * k;
  const minus = mb[1] === '-' ? '-' : '−';
  const shown = Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals, useGrouping: group });
  return (v < 0 && Math.abs(v) >= 0.5 * 10 ** -decimals ? minus : '') + shown + (k < 0.5 ? ma[3] : mb[3]);
}
