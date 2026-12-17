/*
  A phone accordion's open tab is about one screen tall, so the tapped tab glides to just under the sticky nav
  while the panels trade height, and the open panel shows below it. (Holding the tab under the finger scrolled
  the page back a whole panel, into the break-up above Products; user, 2026-12-08.) A finger or a wheel on the
  page ends the glide. Used by the home page's Products and an industry page's decisions.
*/
let letGo: (() => void) | null = null;

/** start a glide of `btn`; call what comes back with the progress of the change, 0 to 1 */
export function glideUp(btn: HTMLElement) {
  letGo?.();
  const from = btn.getBoundingClientRect().top;
  const to = document.querySelector<HTMLElement>('.sitenav')?.offsetHeight ?? 0;
  let held = true;
  const release = () => {
    held = false;
    window.removeEventListener('touchstart', release);
    window.removeEventListener('wheel', release);
  };
  window.addEventListener('touchstart', release, { passive: true });
  window.addEventListener('wheel', release, { passive: true });
  letGo = release;
  return (t: number) => {
    if (!held) return;
    const move = btn.getBoundingClientRect().top - (from + (to - from) * t);
    if (Math.abs(move) >= 0.5) {
      const lenis = (window as unknown as { lenis?: { scrollTo(y: number, o: object): void } }).lenis;
      if (lenis) lenis.scrollTo(window.scrollY + move, { immediate: true, force: true });
      else window.scrollBy(0, move);
    }
    if (t >= 1) release();
  };
}
