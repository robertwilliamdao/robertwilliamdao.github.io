/* strata buttons: pixel-fill hover (cluster). Reference for Claude Code: this file is the source of truth for every number. */
const INK = '#1E1E1E', CREAM = '#E8E6E0', ORANGE = '#E2572B', KRAFT = '#C7AE90';
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t;
const eio = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
function hash(i, j, s) { let n = i * 374761393 + j * 668265263 + s * 1442695041; n = (n ^ (n >>> 13)) * 1274126177; return ((n ^ (n >>> 16)) >>> 0) / 4294967295; }
function vnoise(x, y, s) { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  return lerp(lerp(hash(i, j, s), hash(i + 1, j, s), sx), lerp(hash(i, j + 1, s), hash(i + 1, j + 1, s), sx), sy); }

/* One recipe for every button: 4 rows of pixels (pixel = height / 4) break through in soft clusters, leaning left to right.
   The 2 × 2 icon slides into a 5 × 5 pixel arrow and 5 more dots fill it in. Label and icon take the "on" colour where the fill covers them. */
const BTN = {
  primary: { w: 700, h: 88, bg: INK, stroke: null, fill: KRAFT, label: 'REQUEST A DEMO', font: '400 34px Monark', ls: '-.68px', tx: 20, ty: 58,
             idle: CREAM, iconIdle: ORANGE, on: INK, icon: { x: 652, y: 30, s: 7, gap: 14 }, ap: 7 },
  's-ink':   { w: 290, h: 52, bg: null, stroke: INK, fill: INK, label: 'LEARN MORE', font: '400 14px Monark', ls: '-.28px', tx: 21, ty: 31,
             idle: INK, iconIdle: INK, on: CREAM, icon: { x: 259, y: 20, s: 3, gap: 6 }, ap: 3 },
  's-kraft': { w: 290, h: 52, bg: null, stroke: INK, fill: KRAFT, label: 'LEARN MORE', font: '400 14px Monark', ls: '-.28px', tx: 21, ty: 31,
             idle: INK, iconIdle: INK, on: INK, icon: { x: 259, y: 20, s: 3, gap: 6 }, ap: 3 },
};
const ARROW = [[0, 2], [2, 0], [2, 4], [4, 2], [1, 2], [2, 2], [3, 2], [3, 1], [3, 3]];   // first 4: where the icon dots go
function prep(B) {
  B.px = B.h / 4; B.cols = Math.ceil(B.w / B.px); B.rows = 4; B.th = [];
  // soft clusters, leaning left to right: column bias + big blobs + mid detail + grain (same mix as the What we do break-up)
  for (let j = 0; j < 4; j++) for (let i = 0; i < B.cols; i++)
    B.th.push(.25 * (i / B.cols) + .35 * vnoise(i / 4.5, j / 1.5, 1) + .22 * vnoise(i / 1.5, j / .75, 2) + .18 * hash(i, j, 3));
  const lo = Math.min(...B.th), hi = Math.max(...B.th); B.th = B.th.map(v => .03 + .94 * (v - lo) / (hi - lo));
}
function iconArrow(g, B, p) {
  const I = B.icon, S = B.ap, span = I.s * 2 + I.gap;
  const src = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([i, j]) => [I.x + i * (I.s + I.gap), I.y + j * (I.s + I.gap)]);
  const ox = Math.round(I.x + span / 2 - 2.5 * S + S * .3), oy = Math.round(I.y + span / 2 - 2.5 * S), m = eio(clamp(p / .55));
  ARROW.forEach(([i, j], k) => {
    const tx = ox + i * S, ty = oy + j * S;
    if (k < 4) g.fillRect(Math.round(lerp(src[k][0], tx, m)), Math.round(lerp(src[k][1], ty, m)), I.s, I.s);
    else { const a = clamp((p - .45 - (k - 4) * .07) / .12); if (a > 0) { g.globalAlpha = a; g.fillRect(tx, ty, S, S); g.globalAlpha = 1; } }
  });
}
let DPR = Math.min(2, devicePixelRatio || 1);
function draw(g, B, p) {
  const { w, h } = B;
  g.setTransform(DPR, 0, 0, DPR, 0, 0); g.clearRect(0, 0, w, h);
  if (B.bg) { g.fillStyle = B.bg; g.fillRect(0, 0, w, h); }
  const on = []; for (let j = 0; j < 4; j++) for (let i = 0; i < B.cols; i++) if (p > B.th[j * B.cols + i]) on.push([Math.floor(i * B.px), Math.floor(j * B.px)]);
  const cs = Math.ceil(B.px) + 1;
  g.fillStyle = B.fill; on.forEach(([x, y]) => g.fillRect(x, y, Math.min(cs, w - x), Math.min(cs, h - y)));
  // label + icon in their idle colours, then repainted in the "on" colour where the fill covers them
  const c = B.buf || (B.buf = document.createElement('canvas')); c.width = w * DPR; c.height = h * DPR;
  const b = c.getContext('2d'); b.setTransform(DPR, 0, 0, DPR, 0, 0);
  b.font = B.font; if ('letterSpacing' in b) b.letterSpacing = B.ls; b.fillStyle = B.idle; b.fillText(B.label, B.tx, B.ty);
  b.fillStyle = B.iconIdle; iconArrow(b, B, p);
  if (B.on !== B.idle || B.on !== B.iconIdle) { b.globalCompositeOperation = 'source-atop'; b.fillStyle = B.on; on.forEach(([x, y]) => b.fillRect(x, y, cs, cs)); }
  g.drawImage(c, 0, 0, w, h);
  if (B.stroke) { g.strokeStyle = B.stroke; g.lineWidth = 1; g.strokeRect(.5, .5, w - 1, h - 1); }
}
const IN = 420, OUT = 320;
document.fonts.load('400 34px Monark').catch(() => {}).then(() => document.querySelectorAll('canvas').forEach(cv => {
  const B = Object.assign({}, BTN[cv.dataset.b], { buf: null }); prep(B);
  cv.width = B.w * DPR; cv.height = B.h * DPR; cv.style.width = B.w + 'px'; cv.style.height = B.h + 'px';
  const g = cv.getContext('2d'), st = { p: 0, to: 0, last: 0, raf: 0 };
  const tick = now => {
    const dt = now - (st.last || now); st.last = now;
    st.p = st.to > st.p ? Math.min(1, st.p + dt / IN) : Math.max(0, st.p - dt / OUT);
    draw(g, B, st.p); if (st.p !== st.to) st.raf = requestAnimationFrame(tick); else st.last = 0;
  };
  const go = to => { st.to = to; cancelAnimationFrame(st.raf); st.last = 0; st.raf = requestAnimationFrame(tick); };
  cv.onmouseenter = () => go(1); cv.onmouseleave = () => go(0);
  cv.__at = p => { st.p = p; draw(g, B, p); };
  draw(g, B, 0);
}));
