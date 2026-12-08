/*
  The small dot icons on the rail of the spec cards (What we do, case study): a 17 x 10 box of 3px
  squares, one to four of them.

  As plain boxes they were smeared on screens scaled to 125% or 150% and at a zoomed browser: the card
  sits on a fraction of a screen pixel (it is inside a pinned panel), so every square got grey fringes
  and each one came out a different shape. Here they are drawn as SVG on whole screen pixels with
  anti-aliasing off, so all squares are sharp and the same size, with the same gaps.

  Markup: <span data-dots="00 11"> with one child per square as the fallback without script.
  A square is named column then row in the 2 x 2 grid ("00" top left); "c" is the single middle one.
  The icon keeps its Figma size on small screens and grows with the page on large ones.
*/
const NS = 'http://www.w3.org/2000/svg';

function draw(el: HTMLElement) {
  const dpr = window.devicePixelRatio || 1;
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 10;
  /** screen pixels per Figma pixel */
  const k = Math.max(1, rem / 10) * dpr;
  const size = Math.round(3 * k);
  const step = size + Math.round(4 * k);
  // The box is padded to a whole number of CSS pixels, so one unit of the viewBox is exactly one
  // screen pixel. With a fraction there, some squares came out a pixel wider than others.
  let whole = 1;
  while (whole < 20 && Math.abs(whole / dpr - Math.round(whole / dpr)) > 0.001) whole++;
  const pad = (v: number) => Math.ceil(v / whole) * whole;
  const width = pad(Math.max(Math.round(17 * k), step + size));
  const height = pad(step + size);
  /** left edge of the first column: the grid sits in the middle of the box (3px in Figma) */
  const left = Math.floor((width - step - size) / 2);

  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
  svg.setAttribute('width', String(width / dpr));
  svg.setAttribute('height', String(height / dpr));
  svg.setAttribute('shape-rendering', 'crispEdges');
  svg.style.display = 'block';
  for (const cell of (el.dataset.dots ?? '').split(' ')) {
    const half = Math.round(step / 2);
    const [x, y] = cell === 'c' ? [left + half, half] : [left + Number(cell[0]) * step, Number(cell[1]) * step];
    const square = document.createElementNS(NS, 'rect');
    square.setAttribute('x', String(x));
    square.setAttribute('y', String(y));
    square.setAttribute('width', String(size));
    square.setAttribute('height', String(size));
    square.setAttribute('fill', 'currentColor');
    svg.appendChild(square);
  }
  el.style.width = `${width / dpr}px`;
  el.style.height = `${height / dpr}px`;
  el.replaceChildren(svg);
}

export function initPixelIcons(root: ParentNode) {
  const icons = Array.from(root.querySelectorAll<HTMLElement>('[data-dots]'));
  if (!icons.length) return;
  const all = () => icons.forEach(draw);
  all();
  // a resize also follows a change of browser zoom or a move to a screen with another scaling
  window.addEventListener('resize', all);
}
