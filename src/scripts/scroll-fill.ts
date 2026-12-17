/*
  The bright part of a progress line down a list. The line reads it as --fill (0 to 1) on the list.
    "How we start" (industry-rollout.ts): from the top of the list towards the middle of the screen, and full
      when the section's end has reached the foot of the screen (the footer is all that follows).
    The Problem section on a phone: it ends at the middle of the screen, where the text being read is.
*/
export function lineFill(list: HTMLElement, section: HTMLElement, fullAtFoot = true) {
  const vh = window.innerHeight;
  const box = list.getBoundingClientRect();
  if (box.bottom < 0 || box.top > vh) return;
  const pad = parseFloat(getComputedStyle(section).paddingBottom) || 0;
  const length = fullAtFoot ? box.height + pad - vh / 2 : box.height;
  const fill = Math.min(1, Math.max(0, (vh / 2 - box.top) / Math.max(1, length)));
  list.style.setProperty('--fill', fill.toFixed(4));
}

/** keeps a line that ends at the middle of the screen in step with the scroll */
export function followLine(list: HTMLElement, section: HTMLElement) {
  let queued = false;
  const update = () => {
    queued = false;
    lineFill(list, section, false);
  };
  const queue = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(update);
  };
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue);
  update();
}
