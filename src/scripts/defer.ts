/*
  The start-up of everything below the hero, kept out of the way of the first screen.

  While the hero intro plays, <html> has .is-intro (Base.astro) and the page cannot be scrolled, so nothing below
  the hero can be seen. All of those sections used to start in one burst right after the first paint, which held
  the main thread for one long stretch (several hundred ms on a slow phone, most of the page's Total Blocking
  Time). Now each start-up is a job that waits its turn: one job per idle moment of the browser, in the order
  the jobs were handed in, which is the order of the page. They are done long before the intro ends; whatever is
  left when it ends runs at once, before the page can be scrolled.

  With no intro (reduced motion, an address with "#section" in it, the other pages) nothing waits: later(job)
  runs the job on the spot, exactly as before.

    later(job)       a start-up that the first screen does not need
    soon(job)        the second half of a start-up that is too long for one idle moment: it runs in the next one,
                     ahead of the jobs that wait, so the order of the start-ups stays as it is in the page
    afterLater(job)  runs once after the last waiting job, only if jobs did wait (the page measures itself again)
*/
type Job = () => void;

const root = document.documentElement;
const jobs: Job[] = [];
const after: Job[] = [];
/** the hero intro is playing: jobs wait their turn */
let waiting = root.classList.contains('is-intro');
/** every script of the page has handed in its jobs (they all run before DOMContentLoaded) */
let ready = document.readyState === 'complete';
let queued = false;

/** how long a job may wait for an idle moment before it runs anyway, in ms */
const PATIENCE = 250;

const run = (job: Job) => {
  try {
    job();
  } catch (err) {
    console.error(err);
  }
};

const idle: (f: () => void) => void =
  'requestIdleCallback' in window ? (f) => window.requestIdleCallback(f, { timeout: PATIENCE }) : (f) => window.setTimeout(f, 32);

function finish() {
  while (after.length) run(after.shift()!);
}

function pump() {
  if (queued || !ready || !jobs.length) return;
  queued = true;
  idle(() => {
    queued = false;
    const job = jobs.shift();
    if (job) run(job);
    if (jobs.length) pump();
    else finish();
  });
}

/** the intro is over (or never started): nothing waits any more */
function release() {
  waiting = false;
  ready = true;
  while (jobs.length) run(jobs.shift()!);
  finish();
}

if (waiting) {
  if (!ready) {
    document.addEventListener(
      'DOMContentLoaded',
      () => {
        ready = true;
        pump();
      },
      { once: true },
    );
  }
  const watch = new MutationObserver(() => {
    if (root.classList.contains('is-intro')) return;
    watch.disconnect();
    release();
  });
  watch.observe(root, { attributes: true, attributeFilter: ['class'] });
}

export function later(job: Job) {
  if (!waiting && !jobs.length) {
    job();
    return;
  }
  jobs.push(job);
  pump();
}

export function soon(job: Job) {
  if (!waiting) {
    job();
    return;
  }
  jobs.unshift(job);
  pump();
}

export function afterLater(job: Job) {
  if (!waiting && !jobs.length) return;
  after.push(job);
}
