// Case studies on the phone and the tablet: the case tabs are not part of the page. They wait under the
// screen, slide up once the reader is about 30% into the section, and slide back down as the next
// section comes in (user, 2026-12-08 and -09). The look and the slide are CSS in CaseStudies.astro: this
// only says when, with .is-reading on the section.
//
// Numbers to tune: INTO, the share of the section that has passed the middle of the screen when the tabs
// come, and LEAVE, a share of the screen height (they go when the bottom of the section is above it).
const INTO = 0.3;
const LEAVE = 0.85;

export function initCaseTabs(root: HTMLElement) {
  const sync = () => {
    const box = root.getBoundingClientRect();
    const vh = window.innerHeight;
    root.classList.toggle('is-reading', box.top + box.height * INTO <= vh * 0.5 && box.bottom >= vh * LEAVE);
  };
  window.addEventListener('scroll', sync, { passive: true });
  window.addEventListener('resize', sync);
  sync();
}
