// The image block of the airport section and of the four industry cards: photo, inspection frame, orange
// tag and halftone dots (src/scripts/inspect.ts). Numbers are from reference/inspect/inspect-motion-spec.md,
// section 2, in design pixels of the Figma block (airport 757:66555, cards 757:67302 / 757:67366 /
// 757:67427 / 757:67488). They are not re-derived; change them here.
//
// Checked against the current Figma on 2026-12-09 (airport 761:86138; cards 761:81555 / 761:82374 /
// 761:84308 / 761:85498, each with an `inspection-box` of 420 x 447 at x 128, y 142): the tag is at y 142 and
// the outline is 420 x 421 at y 168, one pixel above and one pixel taller than the handoff's numbers. The dimmed
// outside is still cut out at y 169, 420 x 420 (Figma's "Subtract" rectangle), so the outline and the cut-out are
// two boxes: `outline` and `frame`. The airport's outline is at x 559 while its cut-out is at x 558, the same way.
//
// The photo is an <img> in the page; the dot map is one pixel per dot (public/images/inspect).
// The tag text is copy. GATE B12, VESSEL 4417, TX-218 and LOAD 92% are invented (spec section 5).

export interface InspectBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface InspectGrid {
  /** centre of the first dot, then the distance between dot centres */
  x: number;
  y: number;
  p: number;
  cols: number;
  rows: number;
  /** side of the square a dot grows into */
  size: number;
}

export interface InspectData {
  /** design size of the picture */
  w: number;
  h: number;
  timeline: 'airport' | 'card';
  /** darkness outside the frame, 0 to 1 */
  dim: number;
  /** keeps each block's dot clusters different from the others */
  seed: number;
  dots: string;
  grid: InspectGrid;
  /** the cut-out of the dimmed outside (Figma's "Subtract" rectangle) */
  frame: InspectBox;
  /** the 1px cream outline, where Figma's inspection-frame is; the cut-out `frame` when left out */
  outline?: InspectBox;
  tag: InspectBox;
  /** added to each colour channel of every dot (0 to 255), to match a lighter layer that Figma draws on top of the
      dots (card 04: a Linear Dodge copy at 30%). Measured against the Figma render, not derived: see the card */
  lift?: number;
  /** the two words on the tag: left, and right (the code) */
  spot: { label: string; code: string };
}

export const airportInspect: InspectData = {
  w: 1512,
  h: 1045,
  timeline: 'airport',
  dim: 0.2,
  seed: 7,
  dots: '/images/inspect/airport-dots.png',
  grid: { x: 563.87, y: 35.74, p: 14.625, cols: 79, rows: 41, size: 8.83 },
  frame: { x: 558, y: 207, w: 524, h: 524 },
  outline: { x: 559, y: 207, w: 524, h: 524 },
  tag: { x: 559, y: 179, w: 234, h: 28 },
  spot: { label: 'Stand B12', code: 'Live' },
};

const card = {
  w: 676,
  h: 759,
  timeline: 'card' as const,
  dim: 0.25,
  frame: { x: 128, y: 169, w: 420, h: 420 },
  outline: { x: 128, y: 168, w: 420, h: 421 },
  tag: { x: 128, y: 142, w: 234, h: 26 },
};

/** in the order of the cards: airports, cargo, transport, energy */
export const cardInspect: InspectData[] = [
  {
    ...card,
    seed: 1,
    dots: '/images/inspect/industry-01-dots.png',
    grid: { x: 134.49, y: 209.0, p: 8.525, cols: 49, rows: 45, size: 5.15 },
    spot: { label: 'Gate B12', code: 'Live' },
  },
  {
    ...card,
    seed: 2,
    dots: '/images/inspect/industry-02-dots.png',
    grid: { x: 142.3, y: 216.37, p: 12.265, cols: 33, rows: 31, size: 7.41 },
    spot: { label: 'Vessel 4417', code: 'In transit' },
  },
  {
    ...card,
    seed: 3,
    dots: '/images/inspect/industry-03-dots.png',
    grid: { x: 141.78, y: 216.34, p: 12.28, cols: 33, rows: 31, size: 7.42 },
    spot: { label: 'Tram 150B', code: 'On route' },
  },
  {
    ...card,
    seed: 4,
    dots: '/images/inspect/industry-04-dots.png',
    // card 04 is the substation transformer now (the second handoff, 2026-12-09), with its own dot map
    grid: { x: 140.92, y: 195.06, p: 13.14, cols: 31, rows: 30, size: 7.93 },
    // Figma lightens these dots with a Linear Dodge copy; the map alone is about 22 levels darker than the render
    lift: 22,
    // Figma's tag for card 04 reads TX-218 / LOAD 92% (it was Tower T-218 / Live)
    spot: { label: 'TX-218', code: 'Load 92%' },
  },
];
