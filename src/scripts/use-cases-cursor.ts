/*
  Use cases: the "Drag" label that follows the mouse over the cards (user request, 2026-12-07).

  The label itself, how it follows and what it does while the button is down are in cursor-label.ts, shared
  with the footer's "Coming soon". Here the label is the cursor: the browser's own cursor is hidden over the
  row (`.uc--cursor` in UseCases.astro). It is a cream chip with ink text so it reads on the dark card and
  on every card colour.
*/
import { cursorLabel } from './cursor-label';

export function initUseCasesCursor(root: HTMLElement) {
  const track = root.querySelector<HTMLElement>('[data-track]');
  const label = root.querySelector<HTMLElement>('[data-cursor]');
  if (!track || !label) return;
  // shows the label and hides the browser's cursor over the row
  if (cursorLabel(track, label)) root.classList.add('uc--cursor');
}
