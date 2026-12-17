/*
  The dot grid of the headline data-dot, in one place for every headline that uses it: the hero, the
  section headlines (text-fx.ts dotReveal), the step titles of The solution (step-transition.ts) and
  the case headlines (case-text-anim.ts).

  Spec: reference/text/headline-dot-update.md, reference/text/headline-dot-reference.html (version C:
  no gap, solid). Two rows of square dots, together about 86% of the line height, vertically centred.
  The dots touch, so any seam shows. Three rules remove the seams; keep all three:
    1. the canvas is sized exactly: its backing store is W x H x dpr and its CSS size is W x H px
       (sizeCanvas), never 100% of a fractional line box, or the canvas is resampled;
    2. two passes: every backing first, then every dot (paintDots), so a later backing cannot cut a
       dot that is already drawn;
    3. each dot is drawn 1px larger than its cell, so it overlaps its right and lower neighbours and
       antialiasing at a fractional zoom cannot open a gap.
  Each dot also paints a backing in the background colour over its cell, so no letter peeks through.
*/

export interface DotGrid {
  /** dot size in px; the pitch is the same, there is no gap */
  S: number;
  /** top of the first row; the second row starts at top + S */
  top: number;
  rows: [number, number];
}

/** the grid for a line that is H px high (whole pixels) */
export function dotGrid(H: number): DotGrid {
  const S = Math.max(4, Math.floor((H * 0.86) / 2));
  const top = Math.round((H - 2 * S) / 2);
  return { S, top, rows: [top, top + S] };
}

/** size a canvas to exactly W x H css px (whole numbers) at the screen's pixel density, and return its context */
export function sizeCanvas(cv: HTMLCanvasElement, W: number, H: number): CanvasRenderingContext2D {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = W * dpr;
  cv.height = H * dpr;
  cv.style.width = `${W}px`;
  cv.style.height = `${H}px`;
  const ctx = cv.getContext('2d')!;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return ctx;
}

/**
 * draw the dots that are on screen: all backings, then all dots (the canvas must be cleared by the caller).
 * mask null: no backings, for a headline on a photo, where the caller cuts the text instead (text-fx.ts).
 */
export function paintDots(ctx: CanvasRenderingContext2D, g: DotGrid, H: number, live: { x: number; y: number }[], dot: string, mask: string | null) {
  if (mask) {
    ctx.fillStyle = mask;
    for (const d of live) {
      // the first row also covers the space above it, the second the space below it
      if (d.y === g.top) ctx.fillRect(d.x, 0, g.S, g.top + g.S);
      else ctx.fillRect(d.x, d.y, g.S, H - d.y);
    }
  }
  ctx.fillStyle = dot;
  for (const d of live) ctx.fillRect(d.x, d.y, g.S + 1, g.S + 1);
}
