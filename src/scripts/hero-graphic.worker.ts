/*
  The hero picture, drawn off the page's own thread. The page (hero-graphic.ts) hands its canvas over and
  sends the size, one message per frame, and the clicks; the drawing itself is hero-graphic-core.ts.
*/
import { createCore, type Core, type CoreMsg, type CoreOptions } from './hero-graphic-core';

type Init = { type: 'init'; canvas: OffscreenCanvas; options: CoreOptions };

let core: Core | undefined;

self.onmessage = (e: MessageEvent<Init | CoreMsg>) => {
  const m = e.data;
  if (m.type !== 'init') {
    core?.handle(m);
    return;
  }
  const ctx = m.canvas.getContext('2d');
  // an error here reaches the page as the worker's error event, and the page draws the picture itself
  if (!ctx) throw new Error('no 2d canvas in a worker');
  core = createCore(m.canvas, ctx, m.options, {
    defer: (job) => setTimeout(job, 0),
    stats: (stats) => self.postMessage({ type: 'stats', stats }),
  });
  self.postMessage({ type: 'ready' });
};
