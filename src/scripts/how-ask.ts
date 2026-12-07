/*
  How it works, step 04 "Ask anything": the two chat boxes.

  Ported from the handoff reference (reference/howitworks/howitworks-reference.html, spec section 4).
  The orange cells, the lines out of the layer and the dots at the meeting points stay on the canvas
  (how-it-works.ts draws them). The boxes themselves are real DOM over the canvas, so their text is
  crisp and selectable; the whole layer is aria-hidden like the canvas.

  Everything runs on PN, the scroll position in steps (3 to 4 is step 04): nothing here has a timer,
  so the typing scrubs and reverses with the scroll. The times below are the reference's numbers, spread over CHAT_FROM to CHAT_TO.
  The copy is in src/data/ask-chats.ts.
*/

const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const eio = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** the four cells that turn orange, in slots from the centre of the layer (3 feed the left box, 1 the right) */
export const ASK_CELLS: [number, number][] = [[-3, -4], [-5, 1], [-1, 4], [4, -1]];

/** the box: 236 wide, 16 from the meeting point (design pixels) */
export const BOX = { w: 236, gap: 16 };

/** the right box runs a beat behind the left one, in steps */
const RIGHT_LAG = 0.012;

/**
  The chat boxes start at CHAT_FROM (3.55; the reference starts them at 3.8) and the answer is complete at CHAT_TO (3.985, as in
  the reference), so the boxes keep moving to the end of the step and the picture does not rest before step 05 (user,
  2026-12-06: "bring the question animation out earlier, at about 60% of step 04"). With 3.55 the line to the box runs from
  55% and the four corners of the box come in at 62%, the question types from 73% and the answer from 87%. The reference times
  below (3.8 to 3.985) are spread over CHAT_FROM to CHAT_TO by `at`, so every part keeps its place in the order. The lines out
  of the layer end at CHAT_FROM (how-it-works.ts, step 04 part 2).
*/
export const CHAT_FROM = 3.55;
const CHAT_TO = 3.985;
const at = (t: number) => CHAT_FROM + (t - 3.8) * ((CHAT_TO - CHAT_FROM) / (3.985 - 3.8));
const T = (PN: number, a: number, b: number) => clamp((PN - at(a)) / (at(b) - at(a)));

/** how far each part of a box has come, 0 to 1, at scroll position PN. sd: -1 left box, 1 right box */
export function chatPhase(PN: number, sd: number) {
  const D = sd < 0 ? 0 : RIGHT_LAG;
  return {
    line: eio(T(PN, 3.8, 3.84)),            // the line runs from the meeting point to the box edge
    corners: eio(T(PN, 3.83 + D, 3.86 + D)), // 4 corners slide in from 14px out
    frame: eio(T(PN, 3.85 + D, 3.87 + D)),   // fill and outline
    eyebrow: T(PN, 3.86 + D, 3.88 + D),
    bubble: T(PN, 3.87 + D, 3.88 + D),
    question: T(PN, 3.875 + D, 3.91 + D),
    waiting: T(PN, 3.91 + D, 3.93 + D),      // "ANSWERING..."
    outline: T(PN, 3.93 + D, 3.935 + D),
    answer: T(PN, 3.935 + D, 3.985 + D),
  };
}

/** left edge of a box (design pixels) from the x of its meeting point */
export const chatLeft = (busX: number, sd: number) => Math.round(sd > 0 ? busX + BOX.gap : busX - BOX.gap - BOX.w);

/** text that types on: a typed span and a hidden rest, so the line breaks never change while it types */
function typer(el: HTMLElement) {
  const text = el.textContent || '';
  el.textContent = '';
  const on = document.createElement('span');
  const off = document.createElement('span');
  off.dataset.off = '';
  off.textContent = text;
  el.append(on, off);
  let last = 0;
  return (f: number) => {
    const n = Math.ceil(text.length * f);
    if (n === last) return;
    last = n;
    on.textContent = text.slice(0, n);
    off.textContent = text.slice(n);
  };
}

export function initAsk(host: HTMLElement | null) {
  if (!host) return null;
  const boxes = [...host.querySelectorAll<HTMLElement>('[data-chat]')].map((el) => {
    const part = (n: string) => el.querySelector<HTMLElement>(`[data-part="${n}"]`)!;
    return {
      el,
      sd: el.dataset.side === 'left' ? -1 : 1,
      h: 0,                                   // height in design pixels, measured in layout()
      eyebrow: typer(part('eyebrow')),
      question: typer(part('question')),
      answer: typer(part('answer')),
      wait: el.querySelector<HTMLElement>('[data-wait]')!,
      waitText: '',
    };
  });

  return {
    /** the boxes take their height from their text: measure it (ds = one design pixel in CSS pixels) */
    layout(ds: number) {
      for (const b of boxes) b.h = b.el.offsetHeight / ds;
    },
    /**
      bus: where each side's lines meet (design pixels, from the camera), left then right.
      ASKO: how visible the whole layer is (it clears in the first 12% of step 05).
    */
    update(PN: number, ASKO: number, bus: [number, number][]) {
      host.style.opacity = String(ASKO);
      boxes.forEach((b, i) => {
        const ph = chatPhase(PN, b.sd);
        const on = ASKO > 0 && ph.corners > 0;
        b.el.classList.toggle('is-on', on);
        if (!on) return;
        const [bx, by] = [chatLeft(bus[i][0], b.sd), Math.round(bus[i][1] - b.h / 2)];
        const st = b.el.style;
        st.setProperty('--x', String(bx));
        st.setProperty('--y', String(by));
        st.setProperty('--o', (lerp(14, 0, ph.corners)).toFixed(2));
        st.setProperty('--ca', clamp(ph.corners / 0.5).toFixed(3));
        st.setProperty('--fa', ph.frame.toFixed(3));
        st.setProperty('--bub', ph.bubble.toFixed(3));
        st.setProperty('--oa', ph.outline.toFixed(3));
        b.eyebrow(ph.eyebrow);
        b.question(ph.question);
        b.answer(ph.answer);
        // "ANSWERING" with 1 to 3 dots while the answer is on its way
        const w = ph.waiting > 0 && ph.waiting < 1 ? 'ANSWERING' + '...'.slice(0, 1 + (Math.floor(ph.waiting * 9) % 3)) : '';
        if (w !== b.waitText) { b.waitText = w; b.wait.textContent = w; }
      });
    },
  };
}
