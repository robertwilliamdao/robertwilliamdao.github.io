/*
  Entrance of the 404 page: the same motion the home page has, for the parts of this page (user, 2026-12-09:
  "add motion for the nav bar, headline, text and button as usual"). It copies the hero intro (hero-intro.ts)
  and uses the same effects, so nothing here is new:

    header line     draws across from the left (the hero's header line)
    logo            wipes in from its left edge
    nav links       each one writes its label letter by letter (nav-fx.ts); the slash comes with its link;
                    on a phone the Menu button comes in instead
    strip line      the line above the text draws across from the left, like the header's
    label           "404 not found" wipes in from its left edge (like the hero's spec rows)
    headline        the data-dot sweep, one rendered line after another (text-fx.ts dotReveal)
    text            the pixel cursor, one line after another (text-fx.ts cursorReveal)
    button          wipes in from its left edge, like the hero's CTA

  The dots and the cursor are cream here: ink is the page's background (text-fx.ts: "ink background: cream").
  One GSAP timeline with t = 0 when the fonts are ready and the page transition (page-transition.ts) has
  opened the page, the same moment the picture starts (notfound-graphic.ts). The times are the T table below.

  Until it plays, NotFound.astro hides every part (visibility, and --rule: 0 for the two lines); adding
  `.is-in` to the page is the switch that shows them for good, once the timeline is done. If this script
  never runs the CSS shows everything after 8 s. With prefers-reduced-motion nothing is hidden and this
  script does nothing. In astro dev, window.__nfIntro is the timeline, so a test can pause and seek it.
*/
import { gsap } from 'gsap';
import { SplitText } from 'gsap/SplitText';
import { cursorReveal, dotReveal, type Fx } from './text-fx';
import { labelFlip } from './nav-fx';
import { token } from './solution-util';

gsap.registerPlugin(SplitText);

/** seconds from the start of the page: when each part begins (the headline and the text go line by line) */
const T = {
  headerLine: 0,
  logo: 0,
  nav: 0.08,
  navStep: 0.06,
  stripLine: 0.3,
  label: 0.4,
  headline: 0.5,
  headlineStep: 0.14,
  text: 1.1,
  textStep: 0.08,
  button: 1.25,
};
/** the longest the page waits for the page transition to open it (ms) */
const PAGE_WAIT_MS = 6000;

const wipeFrom = 'inset(0 100% 0 0)';
const wipeTo = 'inset(0 0% 0 0)';

export function initNotFoundIntro(page: HTMLElement) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  (document.fonts?.ready ?? Promise.resolve())
    .then(() => {
      // read now, not at load: the promise of a one-sweep transition is made when the new page is first drawn
      const wait = (window as unknown as { __ptWait?: Promise<void> }).__ptWait;
      return wait ? Promise.race([wait, new Promise<void>((done) => window.setTimeout(done, PAGE_WAIT_MS))]) : undefined;
    })
    .then(() => run(page))
    .catch((err) => {
      // never leave the page hidden behind an entrance that failed: show it as it is
      console.error('404 intro failed', err);
      page.classList.add('is-in');
    });
}

function run(page: HTMLElement) {
  const q = (s: string) => page.querySelector<HTMLElement>(s)!;
  const header = q('.ph');
  const strip = q('.nf__content');
  const logo = q('.ph__logo');
  const menu = q('.ph__menu'); // phone only, where it stands in for the links
  // the links, then request a demo; on a phone they are not drawn, so they are left out
  const navItems = [...page.querySelectorAll<HTMLElement>('.ph__nav-item, .ph__nav-right')].filter((el) => el.getClientRects().length > 0);
  const label = q('.nf__label');
  const title = q('.nf__title');
  const text = q('.nf__text');
  const cta = q('.nf__cta');

  const dot = token('--cream');
  const mask = token('--ink');

  /* ---------- text effects, built while the lines are measurable ---------- */
  // each link writes into its word only; the brackets around it (NavLink.astro) stay as they are
  const navFx: Fx[] = navItems.map((item, i) => labelFlip(item.querySelector<HTMLElement>('.navlink__word')!, 31 + i));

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
  gsap.set([title, text], { visibility: 'visible' });

  /* ---------- the timeline ---------- */
  const tl = gsap.timeline({ defaults: { ease: 'power3.out' }, onComplete: finish });
  if (import.meta.env.DEV) (window as unknown as { __nfIntro?: gsap.core.Timeline }).__nfIntro = tl;

  /** drives an Fx (a function of time in ms) from the timeline */
  const addFx = (fx: Fx, at: number) => {
    const s = { ms: 0 };
    tl.fromTo(s, { ms: 0 }, { ms: fx.duration, duration: fx.duration / 1000, ease: 'none', onUpdate: () => fx.render(s.ms) }, at);
  };

  /* the two lines draw across from the left */
  tl.to(header, { '--rule': 1, duration: 0.6 }, T.headerLine);
  tl.to(strip, { '--rule': 1, duration: 0.6 }, T.stripLine);

  /* the logo wipes in; each link switches on (its slash with it) and writes its label in */
  tl.set(logo, { visibility: 'visible' }, T.logo);
  tl.set(menu, { visibility: 'visible' }, T.nav);
  tl.fromTo(logo, { clipPath: wipeFrom }, { clipPath: wipeTo, duration: 0.4 }, T.logo);
  navItems.forEach((item, i) => {
    const at = T.nav + i * T.navStep;
    tl.set(item, { visibility: 'visible' }, at);
    addFx(navFx[i], at);
  });

  /* the label wipes in, then the headline and the text use the signed-off text effects */
  tl.set(label, { visibility: 'visible' }, T.label);
  tl.fromTo(label, { clipPath: wipeFrom }, { clipPath: wipeTo, duration: 0.4 }, T.label);
  headFx.forEach((fx, i) => addFx(fx, T.headline + i * T.headlineStep));
  bodyFx.forEach((fx, i) => addFx(fx, T.text + i * T.textStep));

  /* the button wipes in from its left edge */
  tl.set(cta, { visibility: 'visible' }, T.button);
  tl.fromTo(cta, { clipPath: wipeFrom }, { clipPath: wipeTo, duration: 0.5 }, T.button);

  function finish() {
    page.classList.add('is-in'); // the CSS stops hiding, so the inline values below can go
    header.style.removeProperty('--rule');
    strip.style.removeProperty('--rule');
    headFx.forEach((fx) => fx.done());
    bodyFx.forEach((fx) => fx.done());
    navFx.forEach((fx) => fx.done());
    titleSplit.revert();
    textSplit.revert();
    gsap.set([logo, menu, ...navItems, label, title, text, cta], { clearProps: 'visibility,clipPath' });
  }
}
