/* strata nav: hover = drawn brackets + letter scramble. Source of truth for every number. */
const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#/+-_:.';
const FLIP = 40;                       // a scrambling letter changes glyph every 40ms
const SETTLE = i => 90 + 35 * i;       // letter i lands on its real glyph at this ms
const SLOWK = () => document.body.classList.contains('slow') ? 4 : 1;

document.querySelectorAll('a.ni').forEach(a => {
  // 1. brackets live in the text flow ("[ " + word + " ]") so they always hold their room: showing them never moves the layout.
  //    The glyphs are transparent; the visible bracket is drawn (b > i.v upright, i.t1 / i.t2 ticks), see the CSS.
  const word = a.textContent.trim().toUpperCase();
  const draw = '<b><i class="v"></i><i class="t1"></i><i class="t2"></i></b>';
  a.innerHTML = `<span class="br l">[ ${draw}</span><span class="w"></span><span class="br r"> ]${draw}</span>`;
  // 2. each letter is its own span, fixed to the width of its real glyph, so random glyphs never move the layout
  const w = a.querySelector('.w');
  w.innerHTML = [...word].map(c => `<span class="ch">${c}</span>`).join('');
  const chs = [...w.children];
  document.fonts.ready.then(() => chs.forEach(c => c.style.width = c.offsetWidth + 'px'));
  // 3. scramble on enter only: every letter flips through random glyphs, then they land left to right. Spaces stay spaces.
  let raf = 0;
  a.addEventListener('mouseenter', () => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    cancelAnimationFrame(raf);
    const t0 = performance.now(), K = SLOWK();
    const tick = now => {
      const t = (now - t0) / K; let busy = false;
      chs.forEach((c, i) => {
        const real = word[i]; if (real === ' ') return;
        if (t >= SETTLE(i)) { c.textContent = real; return; }
        busy = true; const step = Math.floor(t / FLIP);
        c.textContent = GLYPHS[(step * 7 + i * 13 + (i * step) % 5) % GLYPHS.length];
      });
      if (busy) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  });
});
document.getElementById('slow').onclick = e => {
  document.body.classList.toggle('slow');
  const on = document.body.classList.contains('slow');
  e.target.textContent = 'Slow ×4: ' + (on ? 'on' : 'off'); e.target.classList.toggle('on', on);
};
