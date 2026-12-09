/*
  The contact page (Contact.astro). The page is a concept: nothing is sent or stored. Submitting a valid
  form (the browser checks the required fields and the email) swaps the headline and the form for the
  success message of Figma 727:24782: "Thanks, <first name>." and the time the request was "sent" in
  the strata office's time (Melbourne, AEST or AEDT in summer).
  The email has an error line (initEmailCheck below). Not designed in Figma, so not built: an error
  state for the name and company (the browser's own messages show) and a sending state.

  The change (user, 2026-12-09: "what disappears fades, the thank-you animates in"):
    1. what leaves fades out: the form and the headline "Talk to our team" (FADE seconds, opacity only);
       at the same time the page glides to the top, where the new headline is
    2. the swap, then the thank-you is drawn in with the page's own text effects (text-fx.ts):
       the headline "Request received" through the data-dot sweep, line by line (as the section headlines),
       the status line and the message through the pixel cursor (as the body text), and the "back to home"
       button wipes in from the left once the message has landed
  The real text is in the page the whole time (only clipped), so a screen reader reads it at once. The
  timing numbers are the constants below. With prefers-reduced-motion nothing is animated: the swap is at
  once and the page jumps to the top.
*/
import { gsap } from 'gsap';
import { SplitText } from 'gsap/SplitText';
import { cursorReveal, dotReveal, type Fx } from './text-fx';

gsap.registerPlugin(SplitText);

const TZ = 'Australia/Melbourne';

/** seconds the form and the old headline take to fade out */
const FADE = 0.35;
/** seconds the page takes to glide to the top (it runs while the form fades) */
const GLIDE = 0.9;
/** the longest the entrance waits for that glide, in ms */
const GLIDE_WAIT = 1200;
/** ms between one line of the headline and the next (the same as the other headlines, text-reveal.ts) */
const HEAD_GAP = 140;
/** ms after the headline starts that the status line starts */
const STATUS_AT = 260;
/** ms after the headline starts that the message starts, and ms between its lines */
const LEAD_AT = 480;
const LEAD_GAP = 110;
/** ms after the last line of the message starts that the button starts, and ms the button's wipe takes */
const BACK_AFTER = 560;
const BACK_TIME = 480;

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

/** "09:47 AEST" in the strata office's time */
function officeTime(now = new Date()): string {
  const time = new Intl.DateTimeFormat('en-AU', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(now);
  const parts = new Intl.DateTimeFormat('en-AU', { timeZone: TZ, timeZoneName: 'shortOffset' }).formatToParts(now);
  const offset = parts.find((p) => p.type === 'timeZoneName')?.value ?? '';
  return `${time} ${offset === 'GMT+11' ? 'AEDT' : 'AEST'}`;
}

const token = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

type LenisLike = { scrollTo: (y: number, o?: object) => void };

/** scroll to the top; resolves when it has arrived (at once when it is there already or the page does not glide) */
function scrollToTop(glide: boolean): Promise<void> {
  const lenis = (window as unknown as { lenis?: LenisLike }).lenis;
  if (window.scrollY < 2) return Promise.resolve();
  if (!glide) {
    if (lenis) lenis.scrollTo(0, { immediate: true, force: true });
    else window.scrollTo({ top: 0 });
    return Promise.resolve();
  }
  if (!lenis) {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return new Promise((res) => setTimeout(res, GLIDE * 1000));
  }
  // done when it is within a few pixels of the top (the last stretch of an eased glide is slow and not worth waiting for)
  return new Promise((res) => {
    lenis.scrollTo(0, { duration: GLIDE, onComplete: () => res() });
    const watch = () => (window.scrollY < 24 ? res() : requestAnimationFrame(watch));
    requestAnimationFrame(watch);
  });
}

/**
  The email line (user, 2026-12-09; Figma 743:29409): a wrong or empty email shows "Enter a work email,
  like name@company.com" in orange under the field. The browser still checks the form (type=email plus
  a pattern that wants a dot and a two-letter ending), and its own bubble is taken off for this field
  only: the `invalid` event fires when a submit is tried, and its default (the bubble) is stopped. It
  also shows when the field is left with something wrong in it, and it goes as soon as the email is
  right. The empty field is only called wrong on submit, so tabbing through does not shout. The words
  are in data-error of the line, which is a polite live region, so a screen reader hears them.
*/
function initEmailCheck(form: HTMLFormElement) {
  const input = form.querySelector<HTMLInputElement>('input[name="email"]');
  const line = form.querySelector<HTMLElement>('.field__error');
  if (!input || !line) return;
  const words = line.dataset.error ?? '';
  const show = (on: boolean) => {
    if (on === (line.textContent !== '')) return;
    line.textContent = on ? words : '';
    if (on) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
  };
  input.addEventListener('invalid', (e) => {
    // stopping the browser's bubble also stops it moving the focus here, so when this is the first wrong
    // field the focus goes to it by hand (when the name or company comes first, the browser focuses that)
    e.preventDefault();
    show(true);
    if (form.querySelector(':invalid') === input) input.focus();
  });
  input.addEventListener('blur', () => {
    if (input.value !== '' && !input.validity.valid) show(true);
  });
  input.addEventListener('input', () => {
    if (input.validity.valid) show(false);
  });
}

export function initContactForm(root: HTMLElement) {
  const form = root.querySelector<HTMLFormElement>('[data-form]');
  const success = root.querySelector<HTMLElement>('[data-success]');
  if (!form || !success) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  initEmailCheck(form);

  /** the swap: the headline and the form go, the success shows */
  const swap = () => {
    root.dataset.state = 'success';
    root.querySelectorAll<HTMLElement>('[data-when]').forEach((el) => {
      el.hidden = el.dataset.when !== 'success';
    });
    form.hidden = true;
    success.hidden = false;
    document.title = 'strata: request received';
  };

  /** the thank-you is drawn in: build every effect at once (nothing shows), then one tween plays them */
  const enter = () => {
    const title = root.querySelector<HTMLElement>('[data-when="success"]')!;
    const status = success.querySelector<HTMLElement>('.section-label__text')!;
    const statusRow = success.querySelector<HTMLElement>('.cp__status')!;
    const lead = success.querySelector<HTMLElement>('.cp__lead')!;
    const back = success.querySelector<HTMLElement>('.cp__back')!;
    const orange = token('--orange');
    const cream = token('--cream');

    // headline: one dot sweep per rendered line (the text goes in a .txt child, as dotReveal wants)
    const titleSplit = SplitText.create(title, { type: 'lines', linesClass: 'fx-hl' });
    const head: Fx[] = (titleSplit.lines as HTMLElement[]).map((line) => {
      const txt = document.createElement('span');
      txt.className = 'txt';
      while (line.firstChild) txt.appendChild(line.firstChild);
      line.appendChild(txt);
      return dotReveal(line, { dot: orange, mask: cream });
    });
    // the status line and the message: the pixel cursor
    const leadSplit = SplitText.create(lead, { type: 'lines', linesClass: 'fx-line' });
    const statusSplit = SplitText.create(status, { type: 'lines', linesClass: 'fx-line' });
    const statusFx = cursorReveal(statusSplit.lines[0] as HTMLElement, { color: orange });
    const leadFx: Fx[] = (leadSplit.lines as HTMLElement[]).map((line) => cursorReveal(line, { color: orange }));

    // nothing shows before its turn: the orange square of the status line and the button wait too
    statusRow.dataset.pending = '';
    back.style.clipPath = 'inset(0 100% 0 0)';
    head.forEach((f) => f.render(0));
    statusFx.render(0);
    leadFx.forEach((f) => f.render(0));

    const leadLast = LEAD_AT + (leadFx.length - 1) * LEAD_GAP;
    const backAt = leadLast + BACK_AFTER;
    const total = Math.max(
      (head.length - 1) * HEAD_GAP + head[0].duration,
      STATUS_AT + statusFx.duration,
      leadLast + leadFx[0].duration,
      backAt + BACK_TIME,
    );

    const clock = { ms: 0 };
    gsap.to(clock, {
      ms: total,
      duration: total / 1000,
      ease: 'none',
      onUpdate: () => {
        const t = clock.ms;
        head.forEach((f, i) => f.render(Math.max(0, t - i * HEAD_GAP)));
        if (t >= STATUS_AT) delete statusRow.dataset.pending;
        statusFx.render(Math.max(0, t - STATUS_AT));
        leadFx.forEach((f, i) => f.render(Math.max(0, t - LEAD_AT - i * LEAD_GAP)));
        const k = Math.min(1, Math.max(0, (t - backAt) / BACK_TIME));
        back.style.clipPath = k >= 1 ? '' : `inset(0 ${(1 - easeOut(k)) * 100}% 0 0)`;
      },
      onComplete: () => {
        head.forEach((f) => f.done());
        statusFx.done();
        leadFx.forEach((f) => f.done());
        titleSplit.revert();
        statusSplit.revert();
        leadSplit.revert();
        delete statusRow.dataset.pending;
        back.style.clipPath = '';
      },
    });
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    // only a valid form gets here: the browser has already checked it
    if (root.dataset.state === 'sending' || root.dataset.state === 'success') return;

    const name = (new FormData(form).get('name') as string).trim().split(/\s+/)[0] || 'there';
    success.querySelector('[data-name]')!.textContent = name;
    success.querySelector('[data-time]')!.textContent = officeTime();

    // the success lies where the form was; bring the headline and the message into view and tell a screen reader
    if (reduced.matches) {
      swap();
      void scrollToTop(false);
      success.focus({ preventScroll: true });
      return;
    }

    root.dataset.state = 'sending';
    form.inert = true;
    form.setAttribute('aria-busy', 'true');
    const glide = scrollToTop(true);
    const leaving = root.querySelectorAll<HTMLElement>('[data-when="idle"]');
    gsap.to([form, ...leaving], {
      opacity: 0,
      duration: FADE,
      ease: 'power1.out',
      onComplete: () => {
        // wait for the page to reach the top (but never long), then swap and draw the thank-you in
        Promise.race([glide, new Promise((res) => setTimeout(res, GLIDE_WAIT))]).then(() => {
          swap();
          enter();
          success.focus({ preventScroll: true });
        });
      },
    });
  });
}
