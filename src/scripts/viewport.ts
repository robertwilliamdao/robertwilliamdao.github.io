// Which layout is on screen. The phone layout is CSS at (max-width: 767px); this file tells the scripts
// the same thing, so the few parts that behave differently on a phone can ask.
//
// Crossing the breakpoint (turning a tablet, or dragging a desktop window narrow) reloads the page: the
// pinned scroll effects measure the page once, at load.
export const PHONE = '(max-width: 767px)';

const query = window.matchMedia(PHONE);
query.addEventListener('change', () => window.location.reload());

export const isPhone = () => query.matches;

// The tablet layout (Figma 686:39014, 834 wide): from the phone breakpoint up to 1100px.
export const TABLET = '(min-width: 768px) and (max-width: 1100px)';

const tablet = window.matchMedia(TABLET);
tablet.addEventListener('change', () => window.location.reload());

export const isTablet = () => tablet.matches;

let probe: HTMLElement | null = null;

// The height of the screen a pinned panel has to cover. A phone browser's address bar slides away as
// the page scrolls and the screen grows, so on a phone this is the tall one (CSS 100lvh), which does not
// change with the bar. On desktop it is the window height.
export const screenHeight = () => {
  if (!query.matches) return window.innerHeight;
  if (!probe) {
    probe = document.createElement('div');
    probe.setAttribute('aria-hidden', 'true');
    probe.style.cssText = 'position:fixed;top:0;left:0;width:0;height:100vh;height:100lvh;visibility:hidden;pointer-events:none';
    document.body.appendChild(probe);
  }
  return probe.offsetHeight || window.innerHeight;
};

// How many CSS px one design px of a line or a small fixed shape takes: the script side of --px in tokens.css.
// 1 on phone and tablet and on desktop up to the 1512 frame, more on a larger screen, where they grow with the page.
export const pageUnit = () =>
  query.matches || tablet.matches ? 1 : Math.max(1, (parseFloat(getComputedStyle(document.documentElement).fontSize) || 10) / 10);
