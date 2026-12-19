/*
  The strata cursor follower (the user's second handoff, 2026-12-10; Figma 812:41). The look is in
  src/styles/cursor-follower.css. The browser's own arrow is hidden while the follower is on show (a trial the
  user asked for, 2026-12-10; delete setOff's second line to bring the arrow back). Mounted once, from Base.astro, on
  every page; not on touch screens.

  A section turns on the interactive state (corner brackets, orange diamond and a text) with attributes:
    data-cursor-count="4"     on the section: how many items it has
    data-cursor-current="1"   on the same element: the open one, kept up to date by the section's own script
    data-cursor-item="3"      on a clickable item inside it: hovering shows that number
    data-cursor-label="Drag"  instead of a count: the state is on and the text is this word
    data-cursor-ground="cream" with a word label that lands on text (a copied email address): the word gets a patch
                              of this colour token, the colour of the page there, so the text under it does not show
    data-cursor-theme="cream" on any dark area: the shape turns cream ("ink" turns it back inside one)
    data-cursor-theme="color" on a coloured ground: all of it is ink (Figma 815:65): the footer's link
                              columns, the open product tab, a use-case card once it has its colour
    data-cursor-nodot         over a picture with its own hover mark (hero, request a demo): no centre dot
    data-cursor-wait          on a section: the corners and the text are on, but the centre stays the square until the
    data-cursor-pick          pointer is on something marked this way (user, 2026-12-11; the products tabs and layers)
    data-cursor-media="playing" | "paused"  on a section that changes by itself, kept by its script: away from
                              its items the text is Pause (the centre two bars) or Resume (the diamond; not Play, which reads as a video)
  Over a button, a link, a form field or pill, or a FAQ item the follower fades away, except where it is naming that thing (a
  count item or a word label). A script that changes a theme sends `cursor-refresh` on window.
  Today: 01/04 on Four products one layer; Pause / Resume on the case study body, with 02/04 over its tabs;
  "Drag" on the use-case cards and "Coming soon" on the footer's link columns (user, 2026-12-10).

  Differences from the handoff file, none of them visible: it is a module; the animation loop sleeps when
  the frame has caught up instead of running for ever (the build's performance rule); a scroll is read once
  per frame; and the word labels, the wait between two labelled areas and the touch-pointer check were
  added.
*/
import '../styles/cursor-follower.css';

/** where the follower fades away */
const HIDE_ON = 'a[href], button, .faq__item, input, textarea, select, .field__box, .chip, .dd, [role="listbox"]';

export function mountCursor({ lag = 0.35 } = {}) {
  if (matchMedia('(hover: none), (pointer: coarse)').matches) return null;
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cur = document.createElement('div');
  cur.className = 'sc-cur is-off';
  cur.setAttribute('aria-hidden', 'true');
  cur.innerHTML =
    '<div class="sc-frame"><div class="sc-box"></div><i class="sc-k sc-k1"></i><i class="sc-k sc-k2"></i><i class="sc-k sc-k3"></i><i class="sc-k sc-k4"></i></div>' +
    '<div class="sc-dot"></div><svg class="sc-pause" width="9" height="11" viewBox="0 0 9 11"><rect width="3" height="11"/><rect x="6" width="3" height="11"/></svg>' +
    '<div class="sc-cnt"></div>';
  document.body.appendChild(cur);
  const frame = cur.firstElementChild as HTMLElement;
  const cnt = cur.lastElementChild as HTMLElement;
  const pad = (n: number) => String(n).padStart(2, '0');
  let mx = 0, my = 0, bx = 0, by = 0, seen = false, raf = 0;

  /** the follower on show or faded away; the browser's arrow takes over whenever it is away */
  const setOff = (off: boolean) => {
    cur.classList.toggle('is-off', off);
    document.documentElement.classList.toggle('sc-nocursor', !off);
  };

  const tick = () => {
    raf = 0;
    const k = RM ? 1 : lag;
    bx += (mx - bx) * k;
    by += (my - by) * k;
    const rest = Math.abs(mx - bx) < 0.05 && Math.abs(my - by) < 0.05;
    if (rest) {
      bx = mx;
      by = my;
    }
    cur.style.transform = `translate(${mx}px,${my}px)`;
    frame.style.transform = `translate(${(bx - mx).toFixed(2)}px,${(by - my).toFixed(2)}px)`;
    if (!rest) wake();
  };
  const wake = () => {
    if (!raf) raf = requestAnimationFrame(tick);
  };

  // counter: characters run in. Digits roll through digits, the slash through / \ | -, so the width never jumps.
  // Each character flips every 40ms from 35·i ms and settles 90 + 35·i ms later. Same section, new number: only the two digits run.
  let shown = '';
  let timers: number[] = [];
  const stopRoll = () => {
    timers.forEach(clearInterval);
    timers = [];
  };
  const render = (txt: string, all: boolean, word: boolean) => {
    stopRoll();
    // in "01/04" the last three characters are grey; a word is all one colour
    if (all || cnt.children.length !== txt.length) cnt.innerHTML = [...txt].map((c, i) => `<span class="${!word && i >= 2 ? 'g' : ''} h">${c}</span>`).join('');
    const t0 = performance.now();
    [...cnt.children].forEach((sp, i) => {
      if (RM || txt[i] === ' ' || (!all && i >= 2)) {
        sp.textContent = txt[i];
        sp.classList.remove('h');
        return;
      }
      const start = 35 * i, settle = 90 + 35 * i, pool = txt[i] === '/' ? '/\\|-' : word ? 'ABCDEFGHIJKLMNOPQRSTUVWXYZ' : '0123456789';
      const id = window.setInterval(() => {
        const t = performance.now() - t0;
        if (t < start) return;
        sp.classList.remove('h');
        if (t >= start + settle) {
          sp.textContent = txt[i];
          clearInterval(id);
        } else sp.textContent = pool[Math.floor(Math.random() * pool.length)];
      }, 40);
      timers.push(id);
    });
  };

  // a word label stays this long after the pointer leaves it, so crossing the gap between two footer
  // columns does not switch the state off and on again (the same wait the old chip had)
  const CROSS_MS = 180;
  let onWord = false;
  let leaving = 0;
  const stay = () => {
    clearTimeout(leaving);
    leaving = 0;
  };

  const update = (el: Element | null) => {
    const control = !!el?.closest(HIDE_ON) && !el.closest('[data-cursor-item], [data-cursor-label]');
    setOff(control);
    cur.classList.toggle('is-nodot', !!el?.closest('[data-cursor-nodot]'));
    cur.classList.toggle('is-wait', !!el?.closest('[data-cursor-wait]') && !el.closest('[data-cursor-pick]'));
    const theme = el?.closest<HTMLElement>('[data-cursor-theme]')?.dataset.cursorTheme;
    const paint = () => {
      cur.classList.toggle('is-cream', theme === 'cream');
      cur.classList.toggle('is-color', theme === 'color');
    };
    // a section that changes by itself says what a click does, except over one of its items (a click there opens it)
    const media = el && !el.closest('[data-cursor-item]') ? el.closest<HTMLElement>('[data-cursor-media]')?.dataset.cursorMedia : undefined;
    cur.classList.toggle('is-pause', media === 'playing');
    const word = media ? (media === 'playing' ? 'PAUSE' : 'RESUME') : (el?.closest<HTMLElement>('[data-cursor-label]')?.dataset.cursorLabel?.toUpperCase() ?? '');
    const sec = el?.closest<HTMLElement>('[data-cursor-count]') ?? null;
    const total = (sec && Number(sec.dataset.cursorCount)) || 0;
    const was = cur.classList.contains('is-int');

    if (!word && !total) {
      if (onWord) {
        if (!leaving)
          leaving = window.setTimeout(() => {
            leaving = 0;
            onWord = false;
            atPointer();
          }, CROSS_MS);
        return; // the colours of the word stay until the state itself goes
      }
      paint();
      cur.classList.remove('is-int');
      if (was) {
        stopRoll();
        cnt.innerHTML = '';
        shown = '';
      }
      return;
    }

    paint();
    stay();
    onWord = !!word && !media; // the wait on leaving is for the gaps between word labels
    cur.classList.add('is-int');
    const ground = el?.closest<HTMLElement>('[data-cursor-label]')?.dataset.cursorGround;
    cur.classList.toggle('is-ground', !!ground);
    if (ground) cur.style.setProperty('--ground', `var(--${ground})`);
    let v = word;
    if (!v && sec) {
      const item = el!.closest<HTMLElement>('[data-cursor-item]');
      const n = item && sec.contains(item) ? Number(item.dataset.cursorItem) : Number(sec.dataset.cursorCurrent || 1);
      v = pad(n) + '/' + pad(total);
    }
    if (v === shown) return;
    // the same section with a new number: only the two digits run
    const all = !was || !!word || shown.slice(2) !== v.slice(2);
    shown = v;
    render(v, all, !!word);
  };
  const atPointer = () => {
    if (seen) update(document.elementFromPoint(mx, my));
  };

  const onMove = (e: PointerEvent) => {
    if (e.pointerType === 'touch') {
      setOff(true);
      return;
    }
    mx = e.clientX;
    my = e.clientY;
    if (!seen) {
      bx = mx;
      by = my;
      seen = true;
    }
    // while a button is held (dragging the cards) the browser reports the row itself: look at what is really there
    update(e.buttons ? document.elementFromPoint(mx, my) : (e.target as Element));
    wake();
  };
  const onOut = (e: PointerEvent) => {
    if (!e.relatedTarget) setOff(true);
  };
  let scrolled = 0;
  const onScroll = () => {
    if (!scrolled)
      scrolled = requestAnimationFrame(() => {
        scrolled = 0;
        atPointer();
      });
  };
  const onClick = () => requestAnimationFrame(atPointer); // site code updates data-cursor-current on click; read it next frame
  addEventListener('pointermove', onMove, { passive: true });
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('click', onClick);
  addEventListener('cursor-refresh', atPointer);
  document.addEventListener('pointerout', onOut);

  return {
    refresh: atPointer, // call after changing data-cursor-current from code that is not a click
    destroy() {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(scrolled);
      stopRoll();
      stay();
      removeEventListener('pointermove', onMove);
      removeEventListener('scroll', onScroll);
      removeEventListener('click', onClick);
      removeEventListener('cursor-refresh', atPointer);
      document.removeEventListener('pointerout', onOut);
      cur.remove();
      document.documentElement.classList.remove('sc-nocursor');
    },
  };
}

mountCursor();
