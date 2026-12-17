/*
  The Problem section of an industry page: a drawn scene stays on the screen while the texts move past it, one
  screen-pinned pane (IndustryStory.astro). The text being read is bright and tells the scene which story to play.
  With motion only; reduced motion keeps plain texts with a still picture each, and the phone the same texts one
  under another.

  Desktop: the texts ride up beside the scene. Tablet: the scene is on top and the texts are a row under it that
  slides sideways as the page scrolls (Figma 1001:37990, user 2026-12-14); the line over the row fills as far as
  you have come (--fill). Both move one px for one px of scroll. After the last text has come to rest the pane
  stands still for HOLD, as after step 05 on the home page, and then (desktop) breaks up over the next section
  ([slug].astro).

  On a desktop a text's label, title and body are written in when it becomes the one being read, with the site's
  own typed label, headline dots and typing cursor (text-reveal.ts). On a tablet nothing is written in: the texts
  are there from the start, dim, and the one being read comes up to full (user, 2026-12-14). On a phone
  text-reveal plays them as they scroll into view, like every other one.

  The scene (and its drawings, about 200 kB) is loaded when the section is a screen away, and draws only while
  the section is on screen.
*/
import { playBody, playEyebrow, playHeadline } from './text-reveal';
import { isPhone, isTablet } from './viewport';

/** the scenes, by the name in src/data/industries.ts */
const scenes = {
  aviation: () => import('./industry-scene-aviation'),
  logistics: () => import('./industry-scene-logistics'),
  'rail-transit': () => import('./industry-scene-rail-transit'),
  energy: () => import('./industry-scene-energy'),
};

/** design px of still scroll after the last text has come to rest (--sol-rest on the home page) */
const HOLD = 600;
/** the same on a tablet, where nothing breaks up after it */
const HOLD_TABLET = 200;

export function initStory(root: HTMLElement) {
  if (isPhone() || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  const tablet = isTablet();

  const pane = root.querySelector<HTMLElement>('.istory__pane')!;
  const gfx = root.querySelector<HTMLElement>('.istory__gfx')!;
  const canvas = gfx.querySelector('canvas')!;
  const column = root.querySelector<HTMLElement>('.istory__col')!;
  const stack = root.querySelector<HTMLElement>('.istory__stack')!;
  const run = root.querySelector<HTMLElement>('.istory__run')!;
  const texts = [...stack.querySelectorAll<HTMLElement>('.istory__block')];
  root.classList.add('is-live');

  // taken from text-reveal, which would play them as soon as they are seen; a desktop holds each back until its
  // turn, a tablet shows them as they are
  const words = texts.map((text) => {
    const label = text.querySelector<HTMLElement>('.istory__index')!;
    const title = text.querySelector<HTMLElement>('.istory__title')!;
    const body = text.querySelector<HTMLElement>('.istory__body')!;
    for (const el of [label, title, body]) {
      el.removeAttribute('data-reveal');
      if (!tablet) el.style.opacity = '0';
    }
    return { label, title, body, written: tablet };
  });
  // the lines break differently once the real font is in, so nothing is written before that
  let fontsIn = false;

  /** write a text in (play), or just show it: one that was scrolled past in a jump */
  const write = (i: number, play: boolean) => {
    const word = words[i];
    if (word.written) return;
    word.written = true;
    if (play) {
      playEyebrow(word.label);
      playHeadline(word.title);
      playBody(word.body);
    } else {
      for (const el of [word.label, word.title, word.body]) el.style.opacity = '';
    }
  };

  /** where each text sits in the stack (down it, or along it on a tablet), and where the first one rests on the screen */
  let tops: number[] = [];
  let heights: number[] = [];
  let rest = 0;
  let step = -1;
  let scene: { size(): void; play(): void; step(i: number): void; run(on: boolean): void } | null = null;

  /** 1 at the 1512 frame: the page's scale */
  const unit = () => (parseFloat(getComputedStyle(document.documentElement).fontSize) || 10) / 10;

  const place = () => {
    const box = root.getBoundingClientRect();
    const scrolled = Math.max(0, -box.top);
    const end = tops[tops.length - 1];
    const at = Math.min(scrolled, end);

    let now = 0;
    if (tablet) {
      stack.style.transform = `translate3d(${(-at).toFixed(1)}px, 0, 0)`;
      root.style.setProperty('--fill', (0.2 + 0.8 * (end ? at / end : 0)).toFixed(4));
      // the text nearest the left edge is the one being read
      now = Math.round(at / (tops[1] || 1));
    } else {
      stack.style.transform = `translate3d(0, ${(rest - at).toFixed(1)}px, 0)`;
      // a text takes over when its top rises past 55% of the screen
      const reach = scrolled + window.innerHeight * 0.55 - column.offsetTop - rest;
      tops.forEach((top, i) => {
        if (reach >= top) now = i;
      });
    }
    if (now !== step) {
      step = now;
      texts.forEach((text, i) => text.classList.toggle('lit', i === now));
      scene?.step(now);
    }
    if (scene && box.top < window.innerHeight * 0.5) scene.play();

    if (fontsIn && !words[now].written) {
      // the text being read is written in once all of it is on the screen
      const top = Math.max(box.top, 0) + column.offsetTop + rest + tops[now] - at;
      if (top + heights[now] <= window.innerHeight) {
        for (let i = 0; i < now; i++) write(i, false);
        write(now, true);
      }
    }
  };

  const layout = () => {
    const u = unit();
    const side = tablet ? 'offsetLeft' : 'offsetTop';
    const first = texts[0][side];
    tops = texts.map((text) => text[side] - first);
    heights = texts.map((text) => text.offsetHeight);
    // desktop: 330 of the column's 938 above the first text (Figma: it starts 352 down the 982 frame)
    rest = Math.round((pane.clientHeight - 44 * u) * (330 / 938));
    run.style.height = `${Math.round(tops[tops.length - 1] + (tablet ? HOLD_TABLET : HOLD) * u)}px`;
    place();
  };

  layout();
  new ResizeObserver(() => {
    layout();
    scene?.size();
  }).observe(pane);
  document.fonts.ready.then(() => {
    fontsIn = true;
    layout();
  });

  window.addEventListener('scroll', place, { passive: true });
  // with the smooth scroll the texts have to move in the same frame as the page: its own event comes first
  document.addEventListener(
    'DOMContentLoaded',
    () => (window as unknown as { lenis?: { on: (e: string, f: () => void) => void } }).lenis?.on('scroll', place),
    { once: true },
  );

  let onScreen = false;
  new IntersectionObserver(
    (entries) => {
      onScreen = entries[entries.length - 1].isIntersecting;
      scene?.run(onScreen);
    },
    { threshold: 0 },
  ).observe(root);

  const near = new IntersectionObserver(
    async (entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      near.disconnect();
      const load = scenes[root.dataset.scene as keyof typeof scenes];
      if (!load) return;
      const [{ createScene }] = await Promise.all([load(), document.fonts.load('12px Monark').catch(() => null)]);
      scene = createScene(canvas, pane, gfx, tablet);
      scene!.size();
      if (step > 0) scene!.step(step);
      place();
      scene!.run(onScreen);
    },
    { rootMargin: '100% 0px' },
  );
  near.observe(root);

  return true;
}
