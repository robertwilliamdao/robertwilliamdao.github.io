/*
  The bright part of a progress line down a list. The line reads it as --fill (0 to 1) on the list.
  "How we start" (industry-rollout.ts): from the top of the list towards the middle of the screen, and full
  when the section's end has reached the foot of the screen (the footer is all that follows).
  The line of the Problem section on a phone is CSS alone (IndustryStory.astro).
*/
export function lineFill(list: HTMLElement, section: HTMLElement) {
  const vh = window.innerHeight;
  const box = list.getBoundingClientRect();
  if (box.bottom < 0 || box.top > vh) return;
  const pad = parseFloat(getComputedStyle(section).paddingBottom) || 0;
  const length = box.height + pad - vh / 2;
  const fill = Math.min(1, Math.max(0, (vh / 2 - box.top) / Math.max(1, length)));
  list.style.setProperty('--fill', fill.toFixed(4));
}
