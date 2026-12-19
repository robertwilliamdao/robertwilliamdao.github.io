/*
  Phone: how the button at the foot of a hero comes in, on the home page and the industry pages (user, 2026-12-19:
  it came in with jerks). The button stands still under a sheet in the colour of the page, and the sheet slides
  off to the right, so the button is uncovered from its left edge. The sheet is one plain layer with one transform,
  which the graphics processor moves by itself while the main thread is busy with the text. Before, the home page
  moved a clip-path (drawn again on every frame) and the industry pages slid two layers against each other.

  It starts and stops softly: at the desktop's curve (power3.out over half a second) the edge crossed a phone
  in strides of 50 px and more a frame, which reads as jumps.

  Numbers to tune: MS and EASE. The desktop and the tablet keep their own wipe.
*/
const MS = 700;
const EASE = 'cubic-bezier(0.65, 0, 0.35, 1)';
/** ms for the browser to draw the button and the sheet before the sheet moves */
const READY = 60;

/** cover: a colour token, the ground the button stands on; delay: ms before the sheet moves */
export function wipeButton(button: HTMLElement, cover: string, delay = READY) {
  const sheet = document.createElement('span');
  sheet.setAttribute('aria-hidden', 'true');
  // 1px over each edge, so no line of the button shows round it
  sheet.style.cssText = `position:absolute;inset:-1px;z-index:9;background:var(${cover});pointer-events:none;will-change:transform`;
  button.style.overflow = 'hidden';
  button.appendChild(sheet);
  const done = () => {
    sheet.remove();
    button.style.removeProperty('overflow');
  };
  const move = sheet.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(100%)' }], { duration: MS, delay, easing: EASE, fill: 'both' });
  move.finished.then(done, done);
}
