/*
  Text motion for the sections below the hero and The solution (Hero and The solution have their own).
  Two effects, both used sparingly and both off with prefers-reduced-motion:

    data-reveal="headline"   the headline shows through the data-dot sweep of text-fx.ts (dotReveal),
                             one rendered line after another, when it scrolls into view
    data-count               a big number counts up from 0 when it scrolls into view

  Headline (dots are orange, ink on an orange background such as the footer): until it is in view the headline is not on show (opacity 0, so a screen reader still finds it). When it comes in, it is split into its
  rendered lines (SplitText), every line gets the dots, and when the last dot has cleared the
  markup is put back exactly as it was (split.revert()), so a window resize afterwards re-wraps it
  as usual. The split is made at that moment, not at load, so it always matches the real layout.

  Count: the real text stays in the page (hidden by colour, so a screen reader still reads the
  final number) and an aria-hidden copy sits on top of it, left aligned, showing the number at k of
  its value. At the end the copy is removed.

  Numbers to tune: STAGGER (ms between lines), COUNT_TIME (s), and the IntersectionObserver
  thresholds. The dot look (IN, HOLD, OUT) is in text-fx.ts.
*/
import { gsap } from 'gsap';
import { SplitText } from './split-text';
import { dotReveal, type Fx } from './text-fx';
import { eo, fmtNum, hexRgb, token } from './solution-util';

gsap.registerPlugin(SplitText);

/** ms between one line of a headline and the next */
const STAGGER = 140;
/** seconds a number takes to count up */
const COUNT_TIME = 1.1;
/** how much of a headline / a number must be on screen before it plays */
const HEADLINE_IN_VIEW = 0.5;
const COUNT_IN_VIEW = 0.6;

/** the colour behind an element: the first ancestor with a background of its own */
function backgroundBehind(el: HTMLElement): string {
  for (let n: HTMLElement | null = el; n; n = n.parentElement) {
    const c = getComputedStyle(n).backgroundColor;
    if (c && c !== 'transparent' && !/^rgba\(.*,\s*0\)$/.test(c)) return c;
  }
  return token('--cream');
}

/** the dots are orange, except on an orange background (the footer), where they are ink */
function dotColorOn(background: string): string {
  const m = /rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/.exec(background);
  const [r, g, b] = hexRgb(token('--orange'));
  const near = m && Math.abs(+m[1] - r) + Math.abs(+m[2] - g) + Math.abs(+m[3] - b) < 30;
  return near ? token('--ink') : token('--orange');
}

/* ---------- headline ---------- */

function playHeadline(el: HTMLElement) {
  const split = SplitText.create(el, { type: 'lines', linesClass: 'fx-hl' });
  const mask = backgroundBehind(el);
  const opts = { dot: dotColorOn(mask), mask };
  const fxs: Fx[] = (split.lines as HTMLElement[]).map((line) => {
    // dotReveal wants the text in one `.txt` child, so the nested colour spans stay inside it
    const txt = document.createElement('span');
    txt.className = 'txt';
    while (line.firstChild) txt.appendChild(line.firstChild);
    line.appendChild(txt);
    return dotReveal(line, opts);
  });
  fxs.forEach((f) => f.render(0));
  el.style.opacity = '';

  const total = (fxs.length - 1) * STAGGER + fxs[0].duration;
  const t = { ms: 0 };
  gsap.to(t, {
    ms: total,
    duration: total / 1000,
    ease: 'none',
    onUpdate: () => fxs.forEach((f, i) => f.render(Math.max(0, t.ms - i * STAGGER))),
    onComplete: () => {
      fxs.forEach((f) => f.done());
      split.revert();
    },
  });
}

function initHeadline(el: HTMLElement) {
  // not on show yet, but still a heading for a screen reader (visibility: hidden would take it out of the
  // list of headings until it has scrolled into view)
  el.style.opacity = '0';
  const io = new IntersectionObserver(
    (entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      playHeadline(el);
    },
    { threshold: HEADLINE_IN_VIEW },
  );
  io.observe(el);
}

/* ---------- count ---------- */

/** the leading number of a text like "30", "−99%", "1,200+", "10x": [sign, number with its suffix] */
const NUMBER = /^([−-]?)([\d,.]+.*)$/;

function initCount(el: HTMLElement) {
  const textNode = [...el.childNodes].find((n) => n.nodeType === Node.TEXT_NODE && n.textContent!.trim());
  const m = textNode && NUMBER.exec(textNode.textContent!.trim());
  if (!m) return;
  const [, sign, full] = m;

  const color = getComputedStyle(el).color;
  const live = document.createElement('span');
  live.setAttribute('aria-hidden', 'true');
  live.style.cssText = `position:absolute;left:0;top:0;white-space:nowrap;color:${color}`;
  const number = document.createTextNode('');
  live.appendChild(number);
  // anything after the number (a unit in a smaller style) is copied and counts along as it is
  el.querySelectorAll(':scope > *').forEach((child) => live.appendChild(child.cloneNode(true)));

  const show = (k: number) => {
    number.data = sign + fmtNum(full, k);
  };
  show(0);
  if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
  el.style.color = 'transparent';
  el.appendChild(live);

  const io = new IntersectionObserver(
    (entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      const t = { k: 0 };
      gsap.to(t, {
        k: 1,
        duration: COUNT_TIME,
        ease: 'none',
        onUpdate: () => show(eo(t.k)),
        onComplete: () => {
          live.remove();
          el.style.color = '';
        },
      });
    },
    { threshold: COUNT_IN_VIEW },
  );
  io.observe(el);
}

/* ---------- page headline ---------- */

/** the longest the headline waits for the page transition to open the page (ms) */
const PAGE_WAIT_MS = 3000;

/**
  The headline of a page that is not the home page (the privacy page). It plays the same data-dot sweep as
  the headlines above, but without waiting to scroll into view: it is at the top. It starts once the fonts
  are in and the page transition (page-transition.ts) has opened the page, so it does not run under the
  pixel blocks. The page keeps the headline hidden with CSS until then; adding `is-in` to it is the switch,
  and it is added in the same frame as the first dots, so the whole headline never shows first. Off with
  prefers-reduced-motion (the page does not hide it then).
*/
export function initPageHeadline(el: HTMLElement) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  (document.fonts?.ready ?? Promise.resolve())
    .then(() => {
      // read now, not at load: the promise of a one-sweep transition is made when the new page is first drawn
      const wait = (window as unknown as { __ptWait?: Promise<void> }).__ptWait;
      return wait ? Promise.race([wait, new Promise<void>((done) => window.setTimeout(done, PAGE_WAIT_MS))]) : undefined;
    })
    .then(() => {
      el.classList.add('is-in');
      playHeadline(el);
    });
}

/* ---------- start ---------- */

export function initTextReveal() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const headlines = [...document.querySelectorAll<HTMLElement>('[data-reveal="headline"]')];
  const counts = [...document.querySelectorAll<HTMLElement>('[data-count]')];
  counts.forEach(initCount);
  // the lines break differently once the real font is in, so the headlines wait for it
  (document.fonts?.ready ?? Promise.resolve()).then(() => headlines.forEach(initHeadline));
}
