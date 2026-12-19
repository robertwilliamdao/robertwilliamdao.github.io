/*
  Entrance of the 404 page: only the headline, the text and the button come in (user, 2026-12-19). The header,
  the picture, the lines and the label are there from the first frame. The effects are the hero's (hero-intro.ts):

    headline        the data-dot sweep, one rendered line after another (text-fx.ts dotReveal)
    text            the pixel cursor, one line after another (text-fx.ts cursorReveal)
    button          wipes in from its left edge, like the hero's CTA

  The dots and the cursor are cream here: ink is the page's background (text-fx.ts: "ink background: cream").
  One GSAP timeline with t = 0 when the fonts are ready. The times are the T table below.

  Until it plays, NotFound.astro hides the three parts; adding `.is-in` to the page is the switch that shows
  them for good, once the timeline is done. If this script never runs the CSS shows everything after 8 s. With
  prefers-reduced-motion nothing is hidden and this script does nothing. In astro dev, window.__nfIntro is the
  timeline, so a test can pause and seek it.
*/
import { gsap } from 'gsap';
import { SplitText } from './split-text';
import { cursorReveal, dotReveal, type Fx } from './text-fx';
import { token } from './solution-util';

gsap.registerPlugin(SplitText);

/** seconds from the start: when each part begins (the headline and the text go line by line) */
const T = {
  headline: 0.1,
  headlineStep: 0.14,
  text: 0.7,
  textStep: 0.08,
  button: 0.85,
};

const wipeFrom = 'inset(0 100% 0 0)';
const wipeTo = 'inset(0 0% 0 0)';

export function initNotFoundIntro(page: HTMLElement) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  (document.fonts?.ready ?? Promise.resolve())
    .then(() => run(page))
    .catch((err) => {
      // never leave the page hidden behind an entrance that failed: show it as it is
      console.error('404 intro failed', err);
      page.classList.add('is-in');
    });
}

function run(page: HTMLElement) {
  const q = (s: string) => page.querySelector<HTMLElement>(s)!;
  const title = q('.nf__title');
  const text = q('.nf__text');
  const cta = q('.nf__cta');

  const dot = token('--cream');
  const mask = token('--ink');

  /* ---------- text effects, built while the lines are measurable ---------- */
  const titleSplit = SplitText.create(title, { type: 'lines', linesClass: 'fx-hl' });
  const headFx: Fx[] = (titleSplit.lines as HTMLElement[]).map((line) => {
    // dotReveal wants the text in one `.txt` child
    const txt = document.createElement('span');
    txt.className = 'txt';
    while (line.firstChild) txt.appendChild(line.firstChild);
    line.appendChild(txt);
    return dotReveal(line, { dot, mask });
  });

  const textSplit = SplitText.create(text, { type: 'lines', linesClass: 'fx-line' });
  const bodyFx: Fx[] = (textSplit.lines as HTMLElement[]).map((line) => cursorReveal(line, { color: dot }));

  // the headline and the text are empty until their own effect reaches them (clip, dots), so they can show now
  gsap.set(title, { opacity: 1 });
  gsap.set(text, { visibility: 'visible' });

  /* ---------- the timeline ---------- */
  const tl = gsap.timeline({ defaults: { ease: 'power3.out' }, onComplete: finish });
  if (import.meta.env.DEV) (window as unknown as { __nfIntro?: gsap.core.Timeline }).__nfIntro = tl;

  /** drives an Fx (a function of time in ms) from the timeline */
  const addFx = (fx: Fx, at: number) => {
    const s = { ms: 0 };
    tl.fromTo(s, { ms: 0 }, { ms: fx.duration, duration: fx.duration / 1000, ease: 'none', onUpdate: () => fx.render(s.ms) }, at);
  };
  headFx.forEach((fx, i) => addFx(fx, T.headline + i * T.headlineStep));
  bodyFx.forEach((fx, i) => addFx(fx, T.text + i * T.textStep));

  /* the button wipes in from its left edge */
  tl.set(cta, { visibility: 'visible' }, T.button);
  tl.fromTo(cta, { clipPath: wipeFrom }, { clipPath: wipeTo, duration: 0.5 }, T.button);

  function finish() {
    page.classList.add('is-in'); // the CSS stops hiding, so the inline values below can go
    headFx.forEach((fx) => fx.done());
    bodyFx.forEach((fx) => fx.done());
    titleSplit.revert();
    textSplit.revert();
    gsap.set([title, text, cta], { clearProps: 'opacity,visibility,clipPath' });
  }
}
