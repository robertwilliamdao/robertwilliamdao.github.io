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
  /** opacity (0 to 1) of a second copy of the dots that Figma lays on top of them with the Screen blend, which makes
      them brighter (home card 02, aviation cards 1 and 3, logistics cards 1 and 2, the rail and energy cards). Drawn
      on its own canvas, [data-inspect-screen] */
  screen?: number;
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

/** in the order of the cards: airports, cargo, rail and transit, energy */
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
    // the Maersk truck (Figma 783:5669, read 2026-12-17): the same picture, dots, Screen copy and tag as the second
    // card of the logistics page, so the two files are copies of network-logistics-02-*
    grid: { x: 138, y: 179.5, p: 11.765, cols: 35, rows: 35, size: 7.1 },
    screen: 0.6,
    spot: { label: 'Truck 218', code: 'Loading' },
  },
  {
    ...card,
    seed: 3,
    dots: '/images/inspect/industry-03-dots.png',
    // the yellow and white train (Figma 1114:7729, read 2026-12-19), the one on the hero of the rail page
    grid: { x: 138, y: 179.5, p: 11.765, cols: 35, rows: 35, size: 7.11 },
    screen: 0.6,
    spot: { label: '07:42', code: 'Platform 3' },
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

/**
 * The three cards of "The network" on an industry page (Figma 1029:2079, the aviation desktop frame, read
 * 2026-12-16). The block is the same as the home cards (676 x 759, the same cut-out, outline and tag), so the same
 * `card` numbers apply; the photo, the dot map and the dot grid are the page's own. The dot maps are built from the
 * dots in Figma: one pixel per dot, each dot's own colour and opacity, on the lattice the dots sit on (no dot is
 * stacked on another here). Cards 1 and 3 have a Screen copy of their dots on top (50% and 30%), card 2 has none.
 * The tag words are Figma's (1029:2085, read again 2026-12-19).
 * Photos: public/images/inspect/network-0N-photo.jpg, 2x renders of Figma's picture layers with the black over
 * them baked in (25%); dot maps: network-0N-dots.png.
 */
export const networkInspect: InspectData[] = [
  {
    ...card,
    seed: 11,
    dots: '/images/inspect/network-01-dots.png',
    grid: { x: 138, y: 179.51, p: 11.765, cols: 35, rows: 35, size: 7.11 },
    screen: 0.5,
    spot: { label: 'TV 412', code: 'On stand' },
  },
  {
    ...card,
    seed: 12,
    dots: '/images/inspect/network-02-dots.png',
    grid: { x: 196.82, y: 332.44, p: 11.764, cols: 26, rows: 13, size: 7.12 },
    spot: { label: 'Stand B12', code: 'Free 14:00' },
  },
  {
    ...card,
    seed: 13,
    dots: '/images/inspect/network-03-dots.png',
    grid: { x: 138, y: 273.62, p: 11.764, cols: 35, rows: 20, size: 7.11 },
    screen: 0.3,
    spot: { label: 'Loader L-03', code: 'Ready' },
  },
];

/**
 * The picture blocks of the logistics page's network section (Figma 975:2049): its own photos in
 * `public/images/inspect/network-logistics-0N-photo.jpg` (the 20/20/30% black baked in) and dot maps built from
 * the Figma dot squares, with the tag words of the same frame.
 */
export const logisticsNetworkInspect: InspectData[] = [
  {
    ...card,
    seed: 11,
    dots: '/images/inspect/network-logistics-01-dots.png',
    grid: { x: 134.75, y: 175.87, p: 11.978, cols: 35, rows: 35, size: 7.24 },
    screen: 0.4,
    spot: { label: 'BF-20417', code: 'Booked' },
  },
  {
    ...card,
    seed: 12,
    dots: '/images/inspect/network-logistics-02-dots.png',
    grid: { x: 138, y: 179.5, p: 11.765, cols: 35, rows: 35, size: 7.1 },
    screen: 0.6,
    spot: { label: 'Truck 218', code: 'Loading' },
  },
  {
    ...card,
    seed: 13,
    dots: '/images/inspect/network-logistics-03-dots.png',
    grid: { x: 137.51, y: 228.84, p: 12.53, cols: 33, rows: 26, size: 7.57 },
    spot: { label: 'Dock 4', code: 'Open' },
  },
];

/**
 * The picture blocks of the rail transit page (Figma 975:7646): its own photos in
 * `public/images/inspect/network-rail-0N-photo.jpg` (the 30/35/30% black baked in), dot maps built from the Figma dot
 * squares, each with its Screen copy, and the tag words of the same frame.
 */
export const railNetworkInspect: InspectData[] = [
  {
    ...card,
    seed: 11,
    dots: '/images/inspect/network-rail-01-dots.png',
    grid: { x: 138, y: 180.5, p: 11.765, cols: 35, rows: 35, size: 7.11 },
    screen: 0.25,
    spot: { label: '07:42', code: 'Platform 3' },
  },
  {
    ...card,
    seed: 12,
    dots: '/images/inspect/network-rail-02-dots.png',
    grid: { x: 138, y: 179.5, p: 11.764, cols: 35, rows: 35, size: 7.11 },
    screen: 0.6,
    spot: { label: 'Signal 114', code: 'Clear' },
  },
  {
    ...card,
    seed: 13,
    dots: '/images/inspect/network-rail-03-dots.png',
    grid: { x: 161.53, y: 180.5, p: 11.764, cols: 33, rows: 27, size: 7.11 },
    screen: 0.6,
    spot: { label: 'Unit 3204', code: 'Ready 06:10' },
  },
];

/**
 * The picture blocks of the energy page (Figma 975:13243): its own photos in
 * `public/images/inspect/network-energy-0N-photo.jpg` (the 25% black baked in), dot maps built from the Figma dot
 * squares, each with its Screen copy, and the tag words of the same frame.
 */
export const energyNetworkInspect: InspectData[] = [
  {
    ...card,
    seed: 11,
    dots: '/images/inspect/network-energy-01-dots.png',
    grid: { x: 140.92, y: 195.06, p: 13.139, cols: 31, rows: 30, size: 7.93 },
    screen: 0.5,
    spot: { label: 'TX-218', code: 'Load 64%' },
  },
  {
    ...card,
    seed: 12,
    dots: '/images/inspect/network-energy-02-dots.png',
    grid: { x: 138, y: 179.01, p: 11.765, cols: 35, rows: 35, size: 7.11 },
    screen: 0.3,
    spot: { label: 'Crew 07', code: 'On site' },
  },
  {
    ...card,
    seed: 13,
    dots: '/images/inspect/network-energy-03-dots.png',
    grid: { x: 138.01, y: 179.51, p: 11.765, cols: 35, rows: 35, size: 7.1 },
    screen: 0.4,
    spot: { label: 'Feeder 12', code: '1,400 homes on' },
  },
];
