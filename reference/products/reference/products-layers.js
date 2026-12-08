/* strata Products layer stack motion, desktop + mobile. Source of truth for every number. */
/* The four product graphics are one stack: Foundation (layer 1, bottom) → Marketplace (2) → Governance (3) → AI Agents (4, top).
   Each SVG from Figma already holds the layers below it at 30% and the empty levels above as ghost outlines.
   Review notes applied:
   1. outlines grow out of their 4 corners, like the hero preload planes
   2. Foundation (step 1) just shows, no build-in
   3. going to the next layer: the two side edges run up from the layer below, then run in to the back and front corners
   4. calm, industrial: no bounce, no scaling, no blinking storm; one thing moves at a time in the idle loop.
      Smooth, not abrupt: every step eases (power3 in-out / out), the stages overlap, cells and dots fade in over 200ms.
   5. once a layer is built it stays still: no idle loop
   6. the faint frame of the level being built stays visible while it builds */
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const eo = t => 1 - Math.pow(1 - t, 3), eio = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const host = document.getElementById('host'), LIFT = 105.714, NS = 'http://www.w3.org/2000/svg';
const BASE = 1 / 1.2;            // everything runs 1.2× faster than the timings written below
const SWEEP = 380;               // a skipped layer's sweep, centre to corners
const DOWN = 1.2;                // going down the stack (reverse playback) runs 1.2× faster than going up
const rate = s => s.dir < 0 ? DOWN : 1;
let SKIPFX = 'fade';
/* MOBILE: only two levels show at a time, in a fixed window: the bottom slot and the top slot.
   Step 1: Foundation + the empty level above it. Step n (2–4): layer n on top, layer n − 1 (30%) below it.
   The window's bottom level wb = max(0, n − 1). When it changes, the whole stack slides down (or up) one level
   while the box edges climb (or sink), so it reads as one motion: the old bottom layer leaves through the bottom of the window. */
const MOB = document.body.dataset.mobile === '1';   // the mobile 2-level window (set data-mobile="1" on body)
function mobPrep(svg, i, out, dim, lowerOut, items, risers) {
  const [PB, PR, PF, PLf] = corners(out.d0), H = PF[1] - PB[1], Y0 = PB[1] + LIFT * i;   // Y0: top corner of level 0
  const pad = 6, y1 = Y0 - LIFT - pad, y2 = Y0 + H + pad;
  svg.setAttribute('viewBox', `${(PLf[0] - pad).toFixed(2)} ${y1.toFixed(2)} ${(PR[0] - PLf[0] + 2 * pad).toFixed(2)} ${(y2 - y1).toFixed(2)}`);
  svg.removeAttribute('width'); svg.removeAttribute('height');
  // everything moves in one camera group, clipped to the window (the box's verticals run beyond it)
  let defs = svg.querySelector('defs'); if (!defs) { defs = document.createElementNS(NS, 'defs'); svg.insertBefore(defs, svg.firstChild); }
  const cp = document.createElementNS(NS, 'clipPath'); cp.id = 'mwin'; cp.setAttribute('clipPathUnits', 'userSpaceOnUse');
  // the clip is the 2-level box itself: top slot's back corner, its sides, down to the bottom slot's sides and front corner.
  // So the box's verticals stop at the bottom layer, as in Figma 677:27665.
  const d0 = LIFT * i, e = 1.5, P = [
    [PB[0], PB[1] + d0 - LIFT - e], [PR[0] + e, PR[1] + d0 - LIFT - e], [PR[0] + e, PR[1] + d0 + e],
    [PF[0], PF[1] + d0 + e], [PLf[0] - e, PLf[1] + d0 + e], [PLf[0] - e, PLf[1] + d0 - LIFT - e]];
  const r = document.createElementNS(NS, 'polygon'); r.setAttribute('points', P.map(p => p.map(v => v.toFixed(2)).join(',')).join(' ')); cp.appendChild(r); defs.appendChild(cp);
  const clip = document.createElementNS(NS, 'g'), cam = document.createElementNS(NS, 'g'); clip.setAttribute('clip-path', 'url(#mwin)');
  [...svg.children].filter(e => e !== defs).forEach(e => cam.appendChild(e)); clip.appendChild(cam); svg.appendChild(clip);
  // tag every level-bound element with its level, so levels outside the window can fade
  const skip = new Set([...items.map(it => it.e), ...risers.map(r => r.e), ...lowerOut.map(o => o.e), ...dim]);
  const tags = [];
  dim.forEach((g, k) => tags.push({ e: g, k, kind: 'dim' }));
  lowerOut.forEach(o => tags.push({ e: o.e, k: o.k, kind: 'lo', o }));
  [...cam.children].forEach(e => {
    if (skip.has(e) || e.tagName !== 'path') return;
    const b = e.getBBox(); if (b.width < 360) return;             // verticals: the clip handles them
    tags.push({ e, k: Math.round((Y0 - b.y) / LIFT), kind: 'gh' });  // ghost and box outlines
  });
  return { cam, tags };
}
function mobFrame(s, lv) {
  const wb = Math.max(0, s.base - 1 + lv);                         // bottom level of the window, moves with the box edges
  s.mob.cam.setAttribute('transform', `translate(0 ${(LIFT * wb).toFixed(2)})`);
  for (const g of s.mob.tags) {
    const vis = g.k < wb ? clamp(1 - (wb - g.k)) : g.k > wb + 1 ? clamp(1 - (g.k - wb - 1)) : 1;
    if (g.kind === 'dim') g.e.style.opacity = (+g.e.getAttribute('opacity') * vis).toFixed(3);
    else if (g.kind === 'lo') { const o = g.e.style.opacity === '' ? 1 : +g.e.style.opacity; g.e.style.opacity = (o * vis).toFixed(3); }
    else g.e.style.opacity = vis.toFixed(3);
  }
}             // how a skipped layer goes: 'fade' (default) or 'sweep'
let SLOW = BASE, cur = -1, scene = null;

// a simple closed 4-corner shape? return its corners, so it can grow out of them
function corners(d) {
  if (!/^M[\d.\s]+(L[\d.\s]+){3,4}Z?$/.test(d.trim())) return null;
  const n = d.match(/-?\d+\.?\d*/g).map(Number), P = [];
  for (let k = 0; k < n.length; k += 2) P.push([n[k], n[k + 1]]);
  if (P.length === 5) P.pop();
  return P.length === 4 ? P : null;
}
// path for a 4-corner shape at growth k: from every corner, both edges run toward the edge midpoints
function cornerPath(P, k) {
  let s = '';
  for (let a = 0; a < 4; a++) for (const b of [(a + 1) % 4, (a + 3) % 4]) {
    const mx = (P[a][0] + P[b][0]) / 2, my = (P[a][1] + P[b][1]) / 2;
    s += `M${P[a][0]} ${P[a][1]}L${(P[a][0] + (mx - P[a][0]) * k).toFixed(2)} ${(P[a][1] + (my - P[a][1]) * k).toFixed(2)}`;
  }
  return s;
}
function line(svg, col = '#1C1C1B') { const p = document.createElementNS(NS, 'path'); p.setAttribute('stroke', col); p.setAttribute('fill', 'none'); svg.appendChild(p); return p; }

function build(i, mode, base) {    // mode: 'build' (animate in), 'static' (show finished); base: the level it builds up from (default i - 1)
  const hops = base == null ? 1 : Math.max(1, i - base);
  host.innerHTML = window.SVGS[i];
  const svg = host.querySelector('svg'), kids = [...svg.children];
  const dim = kids.filter(e => e.tagName === 'g' && e.getAttribute('opacity') === '0.3');
  const plane = kids.find(e => e.getAttribute('fill') === '#E8E6E0' && e.getAttribute('fill-opacity') === '0.88');
  const top = plane.getBBox().y;
  const isFrame = e => e.getAttribute('stroke-opacity') === '0.18' || (e.getAttribute('stroke') && !e.getAttribute('stroke-opacity') && /^M[\d.]+ [\d.]+V[\d.]+$/.test(e.getAttribute('d')));
  const isLowerOutline = e => e.getAttribute('stroke') === '#1C1C1B' && !e.getAttribute('stroke-opacity') && !e.getAttribute('fill') && e.getBBox().width > 360 && e.getBBox().y > top + 50;
  const active = kids.filter(e => e.tagName === 'path' && !isFrame(e) && !isLowerOutline(e) && kids.indexOf(e) >= kids.indexOf(plane));
  const items = active.map(e => {
    const b = e.getBBox(), fill = e.getAttribute('fill'), st = e.getAttribute('stroke'), fo = e.getAttribute('fill-opacity'), so = e.getAttribute('stroke-opacity');
    let kind;
    if (e === plane) kind = 'plane';
    else if (st && !fill && b.width > 360) kind = 'outline';
    else if (fill === '#1C1C1B' && fo === '0.28' && b.width < 2) kind = 'dot';
    else if (so === '0.12') kind = 'diag';
    else if (st && (!fill || fill === 'none')) kind = 'line';
    else kind = 'cell';
    return { e, kind, b, cx: b.x + b.width / 2, cy: b.y + b.height / 2, d0: e.getAttribute('d'), orange: fill === '#E2572B' || st === '#E2572B' };
  });
  // lines: 4-corner shapes grow from their corners; everything else draws along its length
  items.filter(it => it.kind === 'line' || it.kind === 'diag').forEach(it => {
    it.P = it.kind === 'line' ? corners(it.d0) : null;
    if (!it.P) { it.len = it.e.getTotalLength(); it.e.style.strokeDasharray = `${it.len} ${it.len}`; }
  });
  const lines = items.filter(it => it.kind === 'line').sort((a, b) => a.b.y - b.b.y);
  lines.forEach((it, k) => it.t0 = 1000 + (k / Math.max(1, lines.length - 1)) * 420);
  // cells switch on row by row (iso rows are about 5.3px apart), back to front, hard: no scaling, no bounce
  const cells = items.filter(it => it.kind === 'cell');
  const rows = [...new Set(cells.map(c => Math.round(c.cy / 5.3)))].sort((a, b) => a - b);
  cells.forEach(c => c.t0 = 1150 + rows.indexOf(Math.round(c.cy / 5.3)) / Math.max(1, rows.length - 1) * 520 + (c.orange ? 80 : 0));   // all rows within 520ms
  // the new layer's diamond: corners
  const out = items.find(it => it.kind === 'outline'), PL = corners(out.d0);          // [back, right, front, left] as Figma writes them
  const ov = { E: line(svg) };                                                      // the converging edges, drawn on top while building
  // the box's full-ink verticals (left, right, front) already run up to the new layer in the Figma file: they rise from the level below
  const risers = kids.filter(e => e.getAttribute('stroke') === '#1C1C1B' && !e.getAttribute('stroke-opacity') && /^M[\d.]+ [\d.]+V[\d.]+$/.test(e.getAttribute('d'))).map(e => {
    const [x, y1, y2] = e.getAttribute('d').match(/[\d.]+/g).map(Number), lo = Math.max(y1, y2), hi = Math.min(y1, y2);
    return { e, x, lo, hi, from: lo - hi > LIFT * hops + 1 ? hi + LIFT * hops : lo };   // rise from the base level
  });
  // in the Figma file the level being built has no faint lines (they became the full ones), so while it builds,
  // keep its faint ghosts in place: the diamond and the risers at 18%, behind everything. The full lines draw over them.
  if (i > 0) {
    const ghost = d => { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); p.setAttribute('stroke', '#1C1C1B'); p.setAttribute('stroke-opacity', '0.18'); p.setAttribute('fill', 'none'); svg.insertBefore(p, svg.firstChild); };
    ghost(out.d0); risers.forEach(r => ghost(`M${r.x} ${r.lo}V${r.hi}`));
  }
  // a skip (2+ levels) climbs further: the rise takes 260ms more per extra level, and every later stage waits for it
  const X = 260 * (hops - 1);
  const END = Math.max(1500, ...cells.map(c => c.t0 + 220), ...lines.map(l => l.t0 + 500)) + X;
  // full-ink outlines of the levels below, tagged with their level (0 = bottom), so a skip can switch the ones in between
  const outB = out.b;
  const lowerOut = kids.filter(e => e.tagName === 'path' && isLowerOutline(e)).map(e => ({ e, k: i - Math.round((e.getBBox().y - outB.y) / LIFT) }));
  // skipped levels get swept: two vertical lines run from the layer's centre out to its left and right corners.
  // Going up they reveal the layer between them; going down they wipe it away behind them.
  const sweep = [];
  if (hops > 1) {
    const [PB, PR, PF, PLf] = corners(out.d0), a = (PR[0] - PLf[0]) / 2, bh = (PF[1] - PB[1]) / 2, cx = (PR[0] + PLf[0]) / 2;
    let defs = svg.querySelector('defs'); if (!defs) { defs = document.createElementNS(NS, 'defs'); svg.insertBefore(defs, svg.firstChild); }
    for (let k = i - hops + 1; k < i; k++) {
      const g = dim[k]; if (!g) continue;
      const cp = document.createElementNS(NS, 'clipPath'), id = 'sw' + k; cp.id = id; cp.setAttribute('clipPathUnits', 'userSpaceOnUse');
      const r1 = document.createElementNS(NS, 'rect'), r2 = document.createElementNS(NS, 'rect');
      [r1, r2].forEach(r => { r.setAttribute('y', -1e4); r.setAttribute('height', 2e4); cp.appendChild(r); });
      defs.appendChild(cp); g.setAttribute('clip-path', `url(#${id})`);
      const cy = (PB[1] + PF[1]) / 2 + LIFT * (i - k);
      // when do the rising edges pass this level? (solve the rise curve), the sweep starts a little before and runs SWEEP ms
      const R = 520 + 260 * (hops - 1), goal = (k - (i - hops)) / hops; let lo = 0, hi = 1;
      for (let n = 0; n < 30; n++) { const m = (lo + hi) / 2; if (eio(m) < goal) lo = m; else hi = m; }
      sweep.push({ k, g, r1, r2, cx, cy, a, bh, tp: 120 + lo * R - 80, L1: line(svg), L2: line(svg) });
    }
  }
  const mob = MOB ? mobPrep(svg, i, out, dim, lowerOut, items, risers) : null;
  scene = { i, hops, X, base: i - hops, lowerOut, sweep, mob, mode: 'reveal', svg, dim, items, cells, out, PL, ov, risers, top, END, t0: performance.now(), dir: 1, done: false, instant: mode === 'static' || i === 0 };
}

/* ---------- build-in ---------- */
function frame(now) {
  if (scene) {
    const s = scene, el = (now - s.t0) / SLOW * rate(s);
    // going down the stack the same build plays backwards: cells go, lines retract into their corners, the edges run back to the sides, the risers sink
    let t = s.instant || reduce ? 1e9 : s.dir > 0 ? el : s.END - el;
    if (!s.done && (s.instant || reduce || el >= s.END)) { s.done = true; setTimeout(stepDone, 0); }
    // only the layer just below steps back to 30% (and comes back to full when the top layer goes away); the rest stay at 30%
    // 1) the box's vertical edges run up from the base level to the new layer's corners (on a skip, past the levels in between)
    const [B, R, F, L] = s.PL, up = eio(clamp((t - 120) / (520 + s.X)));
    // the base layer steps back to 30%; on a skip, each level in between fades in at 30% as the edges pass it; the rest stay at 30%
    const b = s.base, lv = up * s.hops;
    s.dim.forEach((g, k) => g.setAttribute('opacity', s.instant ? '0.3'
      : k === b ? (1 - .7 * eo(clamp(t / 300))).toFixed(3)
      : k > b ? (s.sweep.length && SKIPFX === 'sweep' ? '0.3' : (.3 * eo(clamp((lv - (k - b)) * 3 + 1))).toFixed(3)) : '0.3'));
    // the sweep of each skipped level runs as the edges pass it (sp 0 → 1 going up, 1 → 0 going down)
    s.sweep.forEach(w => {
      const sp = s.instant ? 1 : clamp((t - w.tp) / SWEEP), set = (r, x, wd) => { r.setAttribute('x', x.toFixed(2)); r.setAttribute('width', Math.max(0, wd).toFixed(2)); };
      // 'reveal' (built going up): visible between the lines; 'erase' (built going down): visible outside them
      if (SKIPFX === 'fade') {                    // fade: no clip, no lines; the layer fades over the same SWEEP window
        set(w.r1, -1e4, 2e4); set(w.r2, 0, 0); w.L1.setAttribute('d', ''); w.L2.setAttribute('d', '');
        w.g.setAttribute('opacity', (.3 * eio(sp)).toFixed(3)); return;
      }
      const open = s.mode === 'reveal' ? eio(sp) : eio(1 - sp), d = open * w.a * 1.02;
      if (s.mode === 'reveal') { set(w.r1, w.cx - d, 2 * d); set(w.r2, 0, 0); }
      else { set(w.r1, -1e4, 1e4 + w.cx - d); set(w.r2, w.cx + d, 1e4); }
      const moving = open > 0 && open < 1, hh = w.bh * Math.max(0, 1 - d / w.a);
      w.L1.setAttribute('d', moving ? `M${(w.cx - d).toFixed(2)} ${(w.cy - hh).toFixed(2)}V${(w.cy + hh).toFixed(2)}` : '');
      w.L2.setAttribute('d', moving ? `M${(w.cx + d).toFixed(2)} ${(w.cy - hh).toFixed(2)}V${(w.cy + hh).toFixed(2)}` : '');
    });
    // their outlines light up as the edges reach them (and go back to a faint ghost when the edges sink past them)
    s.lowerOut.forEach(o => o.e.style.opacity = s.instant || o.k <= b ? '' : (.18 + .82 * eio(clamp(lv - (o.k - b) + .6))).toFixed(3));
    t -= s.X;                                         // later stages wait for the longer climb
    s.risers.forEach(r => r.e.setAttribute('d', `M${r.x} ${r.lo}V${(r.from + (r.hi - r.from) * up).toFixed(2)}`));
    // 2) from the tops of the sides, the edges run in to the back and front corners
    const run = eio(clamp((t - 470) / 500));        // starts before the risers finish, so it reads as one motion
    if (t < 1e8 && run < 1) {
      const to = (a, b) => `M${a[0]} ${a[1]}L${(a[0] + (b[0] - a[0]) * run).toFixed(2)} ${(a[1] + (b[1] - a[1]) * run).toFixed(2)}`;
      s.ov.E.setAttribute('d', run > 0 ? to(L, B) + to(L, F) + to(R, B) + to(R, F) : '');
      s.out.e.style.opacity = 0;
    } else { s.ov.E.setAttribute('d', ''); s.out.e.style.opacity = 1; }
    for (const it of s.items) {
      if (it.kind === 'plane') it.e.style.opacity = eo(clamp((t - 820) / 260));                              // the layer fills as it closes
      else if (it.kind === 'dot') it.e.style.opacity = eo(clamp((t - 860 - (it.cy - s.top) * 1.4) / 220));    // lattice comes on in one soft sweep, back to front
      else if (it.kind === 'diag') { const k = eio(clamp((t - 920) / 520)); it.e.style.strokeDashoffset = it.len * (1 - k); }
      else if (it.kind === 'line') {
        const k = eio(clamp((t - it.t0) / 480));
        if (it.P) it.e.setAttribute('d', k >= 1 ? it.d0 : k <= 0 ? '' : cornerPath(it.P, k));
        else it.e.style.strokeDashoffset = it.len * (1 - k);
      }
      else if (it.kind === 'cell') it.e.style.opacity = eo(clamp((t - it.t0) / 200));                       // short fade per cell, rows overlap: smooth, still in order
    }
    if (s.mob) mobFrame(s, lv);
  }
  requestAnimationFrame(frame);
}

/* ---------- controls ---------- */
const tabs = [...document.querySelectorAll('#tabs li')];
// one layer at a time: up builds the next layer, down plays the current layer's build backwards, then shows the one below finished.
// Jumping several steps chains them, a little faster in between.
let target = 0;
// one animation per click. Up: build the target layer from the current level, climbing past any levels in between (a skip).
// Down: the same build plays backwards, from the current layer down to the target level. Neither rebuilds the layers in between.
function invEio(y) { let lo = 0, hi = 1; for (let n = 0; n < 30; n++) { const m = (lo + hi) / 2; if (eio(m) < y) lo = m; else hi = m; } return lo; }
const riseOf = h => 520 + 260 * (h - 1);
function go(i) {
  target = i; tabs.forEach((li, k) => li.classList.toggle('on', k === i));
  if (!scene || scene.done || scene.instant) return step();
  const s = scene, now = performance.now(), el = (now - s.t0) / SLOW * rate(s), t = s.dir > 0 ? el : s.END - el;
  if (target >= s.i) {                                    // the target is at or above this build's top: head up (turn round if going down)
    if (s.dir < 0) { s.dir = 1; s.t0 = now - t * SLOW; s.onEnd = () => { cur = s.i; }; }
    return;
  }
  if (s.dir < 0 && target === s.base) return;             // already heading there
  if (s.dir > 0 && target === s.base) {                   // back to where it started: just play this build backwards
    s.dir = -1; s.mode = 'erase'; s.t0 = now - (s.END - t) * SLOW / DOWN; s.onEnd = () => { cur = s.base; build(cur, 'static'); }; return;
  }
  // Retarget from exactly where it is, without going back to where it started.
  // A = how high the box edges are now, in levels (0 = bottom). Rebuild the same moment as a build that ends on the target.
  const R = riseOf(s.hops), L = s.hops * eio(clamp((t - 120) / R)), A = s.base + L;
  const at = (n, base, lv) => {                           // the time in build(n, base) where the edges stand lv levels above base
    const h = n - base, Rn = riseOf(h);
    return lv >= h - 1e-6 ? t - s.X + 260 * (h - 1) : 120 + Rn * invEio(clamp(lv / h));
  };
  let tn, n;
  if (A >= target) {                                      // edges at or above the target: play this layer's build backwards, down to the target
    n = s.i; tn = at(n, target, A - target); build(n, 'build', target);
    scene.dir = -1; scene.mode = 'erase'; scene.t0 = performance.now() - (scene.END - tn) * SLOW / DOWN;   // after the rebuild, so its cost does not skip time
    const to = target; scene.onEnd = () => { cur = to; build(to, 'static'); };
  } else {                                                // edges still below the target: carry on up, but only as far as the target
    n = target; tn = at(n, s.base, L); build(n, 'build', s.base);
    scene.dir = 1; scene.t0 = performance.now() - tn * SLOW;
    scene.onEnd = () => { cur = n; };
  }
}
function step() {
  if (target > cur) { const from = cur; cur = target; build(target, 'build', from); }
  else if (target < cur) {
    const top = cur, to = target;
    build(top, 'build', to);                          // the build from the target level up to here, played backwards
    scene.dir = -1; scene.t0 = performance.now(); scene.mode = 'erase';
    scene.onEnd = () => { cur = to; build(to, 'static'); };
  }
}
function stepDone() { if (scene && scene.onEnd) { const f = scene.onEnd; scene.onEnd = null; f(); } if (scene && scene.instant) scene.done = true; step(); }
tabs.forEach(li => li.onclick = () => go(+li.dataset.i));
document.getElementById('replay').onclick = () => { if (cur > 0 && scene && (scene.done || scene.instant)) build(cur, 'build'); };
let autoT = null;
document.getElementById('auto').onclick = e => { if (autoT) { clearInterval(autoT); autoT = null; } else autoT = setInterval(() => go((target + 1) % 4), 4200 * SLOW / BASE); e.target.textContent = 'Auto-cycle: ' + (autoT ? 'on' : 'off'); e.target.classList.toggle('on', !!autoT); };
document.getElementById('fx').onclick = e => { SKIPFX = SKIPFX === 'fade' ? 'sweep' : 'fade'; e.target.textContent = 'Skipped layer: ' + SKIPFX; e.target.classList.toggle('on', SKIPFX === 'sweep'); };
document.getElementById('slow').onclick = e => { SLOW = SLOW === BASE ? 4 * BASE : BASE; const on = SLOW > BASE; e.target.textContent = 'Slow ×4: ' + (on ? 'on' : 'off'); e.target.classList.toggle('on', on); };
cur = 0; build(0, 'static'); requestAnimationFrame(frame);
