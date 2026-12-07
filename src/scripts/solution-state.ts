// Shared state between the entrance of The solution (solution-entrance.ts) and its scene
// (how-it-works.ts). Plain numbers, no logic.
export const sol = {
  /**
   * Seconds since the last pixel of What we do cleared.
   *   -1        the reveal has not finished: only the dark background shows
   *   0 .. END  the entrance is playing
   *   Infinity  finished (also the value with reduced motion, and without the reveal)
   */
  E: Infinity,
  /**
   * How far the rulers on the top and left edges of the map have drawn in, 0 to 1. They are the first thing of step 01
   * (the first stretch of the scroll through it), then the grid and the rest follow on E. 1 when finished (also the value
   * with reduced motion, and without the reveal).
   */
  R: 1,
  /** the longest way a tick of the top ruler lies behind the start of its wave (the middle), in design px (set by the scene; see rulerRadius in solution-util.ts) */
  rMax: 1,
  /** the length of the left ruler, which draws from the top down, in design px (set by the scene; the wave of the left ruler is its distance from the top) */
  rMaxV: 1,
  /** the top of the map canvas in css px from the top of the sticky stage: where the left ruler and the sidebar edge line start */
  ty: 0,
  /** the scene's origin (+000, +000) in css px from the top left of the sticky stage, and one design px in css px */
  ox: 0,
  oy: 0,
  ds: 1,
};
