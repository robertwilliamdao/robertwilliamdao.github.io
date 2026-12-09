/* strata · inspection image motion (section-airport + the 4 industry cards). Source of truth for every number.
   One component: a photo, an inspection frame, a dimmed outside, an orange tag, and halftone dots that resolve in clusters.
   It plays ONCE, when the block scrolls into view (IntersectionObserver, 55% visible).

   mountInspect(el, cfg) → { play(), draw(t) }
     el  : the image block (position:relative; overflow:hidden). Its size = cfg.w × cfg.h (design px).
     cfg : { w, h, photo, dots, grid:{x,y,p,cols,rows,size}, frame:{x,y,w,h}, tag:{x,y,w,h,label,code,font},
             dim, T (timeline, ms), seed }
   rowsMotion(rows, start, step) : rows that come in one by one (the airport section's spec table). */

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t;
const eo = t => 1 - Math.pow(1 - t, 3);                                         // power3.out
const eio = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;      // power3.inOut
const ORANGE = '#E2572B', CREAM = '#E8E6E0';
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function hash(i, j, s) { let n = i * 374761393 + j * 668265263 + s * 1442695041; n = (n ^ (n >>> 13)) * 1274126177; return ((n ^ (n >>> 16)) >>> 0) / 4294967295; }
function vnoise(x, y, s) {
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  return lerp(lerp(hash(i, j, s), hash(i + 1, j, s), sx), lerp(hash(i, j + 1, s), hash(i + 1, j + 1, s), sx), sy);
}

/* Timelines (ms after the block scrolls into view). Airport was signed off with its own, slightly slower one. */
const T_AIRPORT = { photo: [0, 1400], frame: [500, 1150], dim: [900, 1400], tagWipe: [950, 1250], label: [1150, 1410], code: [1350, 1470], dots: [1200, 2300], end: 2800 };
const T_CARD    = { photo: [0, 1200], frame: [300,  950], dim: [700, 1200], tagWipe: [750, 1050], label: [950, 1210],  code: [1150, 1310], dots: [1000, 2000], end: 2200 };

function mountInspect(el, cfg) {
  const T = cfg.T, W = cfg.w, H = cfg.h, F = cfg.frame, G = cfg.grid, TG = cfg.tag;
  // layers: photo (div), overlay canvas (dim, frame, tag block, dots), tag text (spans, real text)
  const ph = document.createElement('div');
  Object.assign(ph.style, { position: 'absolute', inset: '0', background: `#1E1E1E url(${cfg.photo}) 0 0/${W}px ${H}px no-repeat`, opacity: 0, willChange: 'transform,opacity' });
  const cv = document.createElement('canvas'); Object.assign(cv.style, { position: 'absolute', inset: '0', width: W + 'px', height: H + 'px' });
  cv.setAttribute('aria-hidden', 'true');
  const tag = document.createElement('div');
  Object.assign(tag.style, { position: 'absolute', left: TG.x + 'px', top: TG.y + 'px', width: TG.w + 'px', height: TG.h + 'px', font: TG.font, letterSpacing: '.02em', textTransform: 'uppercase', color: '#1E1E1E' });
  const tl = document.createElement('span'), tr = document.createElement('span');
  Object.assign(tl.style, { position: 'absolute', left: '12px', top: '7px', whiteSpace: 'pre' }); Object.assign(tr.style, { position: 'absolute', right: '12px', top: '7px', whiteSpace: 'pre' });
  tag.append(tl, tr); tag.setAttribute('aria-label', `${TG.label} ${TG.code}`);
  el.style.background = '#1E1E1E'; el.append(ph, cv, tag);
  const g = cv.getContext('2d'); let dpr = 1;
  const size = () => { dpr = Math.min(2, devicePixelRatio || 1); cv.width = W * dpr; cv.height = H * dpr; };
  size(); addEventListener('resize', () => { size(); draw(last); });

  // dots: one pixel of the PNG per dot (RGB colour, A opacity). Each gets a cluster threshold: big blobs + detail + grain.
  const dots = []; let ready = false, last = 0;
  const m = new Image();
  m.onload = () => {
    const c = document.createElement('canvas'); c.width = G.cols; c.height = G.rows; const x = c.getContext('2d'); x.drawImage(m, 0, 0);
    const d = x.getImageData(0, 0, G.cols, G.rows).data, s = cfg.seed || 1;
    for (let j = 0; j < G.rows; j++) for (let i = 0; i < G.cols; i++) {
      const k = (j * G.cols + i) * 4; if (!d[k + 3]) continue;
      dots.push({ x: G.x + i * G.p, y: G.y + j * G.p, col: `rgba(${d[k]},${d[k + 1]},${d[k + 2]},${(d[k + 3] / 255).toFixed(3)})`,
        th: .55 * vnoise(i / 6, j / 6, s) + .25 * vnoise(i / 2.5, j / 2.5, s + 10) + .2 * hash(i, j, s + 20) });
    }
    const lo = Math.min(...dots.map(q => q.th)), hi = Math.max(...dots.map(q => q.th));
    dots.forEach(q => q.th = .03 + .94 * (q.th - lo) / (hi - lo));
    ready = true; draw(last);
  };
  m.src = cfg.dots;
  const seg = ([a, b], t) => clamp((t - a) / (b - a));

  function draw(t) {
    last = t;
    // 1. photo: fades up from ink and settles from 106% to 100%
    const ip = eo(seg(T.photo, t)); ph.style.opacity = ip.toFixed(3); ph.style.transform = `scale(${(1.06 - .06 * ip).toFixed(4)})`;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    // 2. outside the frame dims (Figma "Subtract": 20% airport, 25% cards)
    const dm = eo(seg(T.dim, t));
    if (dm > 0) { g.fillStyle = `rgba(0,0,0,${(cfg.dim * dm).toFixed(3)})`; g.beginPath(); g.rect(0, 0, W, H); g.rect(F.x, F.y + F.h, F.w, -F.h); g.fill('evenodd'); }
    // 3. frame (1px cream): straight out of top-left and bottom-right to the other two corners, one move, power3.out (no pause at the start)
    const k = eo(seg(T.frame, t));
    if (k > 0) {
      const x1 = F.x + .5, y1 = F.y + .5, x2 = F.x + F.w - .5, y2 = F.y + F.h - .5;
      g.strokeStyle = CREAM; g.lineWidth = 1; g.beginPath();
      g.moveTo(x1, y1); g.lineTo(lerp(x1, x2, k), y1); g.moveTo(x1, y1); g.lineTo(x1, lerp(y1, y2, k));
      g.moveTo(x2, y2); g.lineTo(lerp(x2, x1, k), y2); g.moveTo(x2, y2); g.lineTo(x2, lerp(y2, y1, k)); g.stroke();
    }
    // 4. tag: the orange block wipes in from the left (power3.inOut), then the label and the code type on
    const tw = TG.w * eio(seg(T.tagWipe, t)); if (tw > 0) { g.fillStyle = ORANGE; g.fillRect(TG.x, TG.y, tw, TG.h); }
    tl.textContent = TG.label.slice(0, Math.ceil(TG.label.length * seg(T.label, t)));
    tr.textContent = TG.code.slice(0, Math.ceil(TG.code.length * seg(T.code, t)));
    // 5. dots, in soft clusters: a dot shows as a 2px cream point (50%) while p is within .06 past its threshold, then fades into its square and colour
    if (ready) {
      const p = seg(T.dots, t), S = G.size, hs = S / 2;
      for (const q of dots) {
        const d = (p - q.th) / .06; if (d <= 0) continue;
        if (d < 1) { g.fillStyle = 'rgba(232,230,224,.5)'; g.fillRect(q.x - 1, q.y - 1, 2, 2); }
        else { g.globalAlpha = clamp(d - 1); g.fillStyle = q.col; g.fillRect(q.x - hs, q.y - hs, S, S); g.globalAlpha = 1; }
      }
    }
    cfg.onDraw && cfg.onDraw(t);                     // hook: the airport spec table rows
  }
  let played = false;
  function play() {
    if (played) return; played = true;
    if (reduce()) { draw(1e6); return; }              // reduced motion: the end state, no motion
    const t0 = performance.now(), loop = now => { const t = (now - t0) / (window.__SLOW || 1); draw(t); if (t < T.end) requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }
  draw(0);
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { play(); io.disconnect(); } }), { threshold: .55 });
  io.observe(el);
  return { play, draw, reset() { played = false; draw(0); io.observe(el); } };
}

/* rows that come in one by one: opacity 0 → 1 over 280–300ms (power3.out), each `step` ms after the last; their dotted leader scales out from the left */
function rowsMotion(rows, start, step, dur = 300) {
  return t => rows.forEach((r, i) => {
    const a = eo(clamp((t - start - step * i) / dur)); r.style.opacity = a.toFixed(3);
    const l = r.querySelector('[data-leader]'); if (l) { l.style.transformOrigin = '0 50%'; l.style.transform = `scaleX(${a.toFixed(3)})`; }
  });
}
