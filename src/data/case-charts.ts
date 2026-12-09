// Case study chart data, one entry per case (same ids as cases.ts).
// Case 01 (Torvane Aviation) is the chart of the Figma frames 530:79913 (questions asked, live) and
// 530:80174 (sources by domain). In the updated Figma frames (761:68216, 2026-12-09) all four cases draw
// that same chart; only the labels of the round chart change per case. Cases 02-04 keep their own shapes
// (a different series and different node places per case, as built on 2026-12-06 at the user's request),
// so the chart change when a case opens still has something to morph. Their 9 source labels are the ones
// in the Figma frames, in the same order (the last one, the restricted source, is orange).
//
// Coordinates are design pixels (Figma pixels at the 1512 frame), measured inside each chart.

export type StemChart = {
  title: string;
  /** plot area: 703 wide, 255.65 high; the baseline sits at y = baseline */
  baseline: number;
  /** [x, height] of each stem; a dot sits on top of each stem */
  stems: [number, number][];
  /** vertical grid lines and their labels: [x, label] */
  gridX: [number, string][];
  /** horizontal grid lines: y */
  gridY: number[];
};

export type RadialNode = {
  label: string;
  /** node centre and radius */
  cx: number; cy: number; r: number;
  /** leader line: from x1 to x2 at the node's y */
  x1: number; x2: number;
  /** top-left of the label */
  lx: number; ly: number;
  /** restricted source: drawn in orange, dashed link */
  hot?: boolean;
};

export type RadialChart = {
  /** the chart box, as the viewBox: x y width height */
  box: [number, number, number, number];
  hub: [number, number];
  hubR: number;
  /** rings: [radius, label] */
  rings: [number, string][];
  nodes: RadialNode[];
};

export type CaseCharts = { answers: StemChart; sources: RadialChart };

export const caseCharts: Record<string, CaseCharts> = {
  'torvane-aviation': {
    answers: {
      title: 'Questions asked, live',
      baseline: 247.63,
      stems: [
        [0, 127.32], [6, 150.38], [12, 140.36], [18, 143.36], [24, 157.4], [30, 155.39], [36, 157.4], [42, 176.45],
        [48, 188.48], [54, 194.49], [60, 208.53], [66, 216.55], [72, 229.58], [78, 216.55], [84, 220.56], [90, 224.57],
        [96, 220.56], [102, 203.52], [108, 216.55], [114, 208.53], [121, 211.54], [127, 201.51], [133, 174.44], [139, 174.44],
        [145, 178.45], [151, 169.43], [157, 164.42], [163, 150.38], [169, 145.37], [175, 133.34], [181, 117.3], [187, 113.29],
        [193, 118.3], [199, 97.25], [205, 84.21], [211, 77.2], [217, 74.19], [223, 69.18], [229, 77.2], [235, 57.15],
        [241, 45.11], [247, 36.09], [253, 13.03], [259, 15.04], [265, 16.04], [271, 10.03], [277, 5.01], [283, 5.01],
        [289, 16.04], [295, 5.01], [301, 5.01], [307, 5.01], [313, 13.03], [319, 20.05], [325, 13.03], [331, 10.03],
        [337, 20.05], [343, 21.05], [349, 23.06], [356, 33.08], [362, 51.13], [368, 72.18], [374, 82.21], [380, 76.19],
        [386, 97.25], [392, 96.24], [398, 115.29], [404, 115.29], [410, 118.3], [416, 118.3], [422, 123.31], [428, 137.35],
        [434, 150.38], [440, 143.36], [446, 153.39], [452, 143.36], [458, 153.39], [464, 148.38], [470, 150.38], [476, 153.39],
        [482, 163.41], [488, 164.42], [494, 143.36], [500, 157.4], [506, 140.36], [512, 145.37], [518, 132.34], [524, 122.31],
        [530, 135.34], [536, 112.29], [542, 118.3], [548, 104.26], [554, 108.27], [560, 104.26], [566, 89.23], [572, 102.26],
        [578, 101.26], [584, 99.25], [591, 96.24], [597, 92.23], [603, 84.21], [609, 69.18], [615, 62.16], [621, 69.18],
        [627, 67.17], [633, 69.18], [639, 86.22], [645, 79.2], [651, 92.23], [657, 87.22], [663, 94.24], [669, 86.22],
        [675, 104.26], [681, 92.23], [687, 97.25], [693, 112.29], [699, 94.24],
      ],
      gridX: [
        [0, '0s'], [90.39, '15s'], [180.78, '30s'], [271.16, '45s'],
        [361.55, '60s'], [451.93, '75s'], [542.32, '90s'], [632.71, '105s'],
      ],
      gridY: [10.03, 74.19, 139.35, 204.52],
    },
    sources: {
      box: [0, 4, 281, 338],
      hub: [141, 180.17],
      hubR: 7.58,
      rings: [[43.33, '5s'], [86.67, '10s'], [130, '15s']],
      nodes: [
        { label: 'SAP FI', cx: 193, cy: 90.25, r: 7.58, x1: 202.75, x2: 245, lx: 207.08, ly: 74 },
        { label: 'SAP MM', cx: 86.83, cy: 102.17, r: 5.42, x1: 26.17, x2: 79.25, lx: 26.17, ly: 85.92 },
        { label: 'Contracts', cx: 183.25, cy: 172.58, r: 4.33, x1: 189.75, x2: 256.92, lx: 194.08, ly: 156.33 },
        { label: 'Policies', cx: 108.5, cy: 168.25, r: 3.25, x1: 51.08, x2: 103.08, lx: 51.08, ly: 152 },
        { label: 'Rosters', cx: 63, cy: 186.67, r: 5.42, x1: 1.25, x2: 55.42, lx: 1.25, ly: 170.42 },
        { label: 'GSE', cx: 104.17, cy: 217, r: 3.25, x1: 70.58, x2: 98.75, lx: 70.58, ly: 200.75 },
        { label: 'Schedule', cx: 130.17, cy: 239.75, r: 4.33, x1: 60.83, x2: 123.67, lx: 60.83, ly: 223.5 },
        { label: 'Gate ops', cx: 159.42, cy: 247.33, r: 6.5, x1: 168.08, x2: 227.67, lx: 172.42, ly: 231.08 },
        { label: 'SAP HR', cx: 246.08, cy: 119.5, r: 5.42, x1: 189.75, x2: 238.5, lx: 189.75, ly: 103.25, hot: true },
      ],
    },
  },
};

// ---------------------------------------------------------------------------------------------
// Chosen data for cases 02-04 (the series and the node places are not in Figma, the labels are). Each one has the
// same shape as Torvane (117 stems, 9 nodes, the same grid and rings) so the charts can change
// from one case to the next with the morph in src/scripts/case-charts-anim.ts. Keep the stem and
// node count when you replace an entry, or the morph falls back to a plain draw-in.
// ---------------------------------------------------------------------------------------------
const f2 = (n: number) => +n.toFixed(2);

/** a small seeded random generator, so the placeholder series are the same on every build */
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const bump = (t: number, centre: number, width: number) => Math.exp(-((t - centre) ** 2) / (2 * width * width));
const smooth = (x: number) => {
  const c = Math.min(1, Math.max(0, x));
  return c * c * (3 - 2 * c);
};

/** the answers chart: the title, grid and baseline of Torvane, with a series made from a shape */
function placeholderAnswers(seed: number, shape: (t: number) => number): StemChart {
  const v = caseCharts['torvane-aviation'].answers;
  const rand = seeded(seed);
  const count = v.stems.length;
  return {
    title: v.title,
    baseline: v.baseline,
    gridX: v.gridX,
    gridY: v.gridY,
    stems: Array.from({ length: count }, (_, i) => {
      const h = shape(i / (count - 1)) + (rand() - 0.5) * 22;
      return [Math.round(i * (v.stems[count - 1][0] / (count - 1))), f2(Math.min(232, Math.max(5, h)))] as [number, number];
    }),
  };
}

type NodeSpec = [label: string, cx: number, cy: number, r: number, side: 'l' | 'r', leader: number, hot?: boolean];

/**
 * The sources chart: the hub and rings of Torvane, with nodes from a short list. `side` says on
 * which side of the node the leader line and the label sit, `leader` is the length of the line.
 */
function placeholderSources(nodes: NodeSpec[]): RadialChart {
  const v = caseCharts['torvane-aviation'].sources;
  return {
    box: v.box,
    hub: v.hub,
    hubR: v.hubR,
    rings: v.rings,
    nodes: nodes.map(([label, cx, cy, r, side, leader, hot]) => {
      const near = side === 'r' ? cx + r + 2.17 : cx - r - 2.17;
      const x1 = side === 'r' ? near : near - leader;
      const x2 = side === 'r' ? near + leader : near;
      return { label, cx, cy, r, x1: f2(x1), x2: f2(x2), lx: f2(side === 'r' ? x1 + 4.33 : x1), ly: f2(cy - 16.25), ...(hot ? { hot: true } : {}) };
    }),
  };
}

// 02 Brennick Freight: two sorting waves at the hubs, a dip at midday
caseCharts['brennick-freight'] = {
  answers: placeholderAnswers(7, (t) => 36 + 150 * bump(t, 0.24, 0.11) + 120 * bump(t, 0.72, 0.13)),
  sources: placeholderSources([
    ['TMS', 170, 74, 6.5, 'r', 62],
    ['WMS', 76, 118, 6.5, 'l', 48],
    ['Customs', 206, 150, 5.4, 'r', 55],
    ['Rates', 118, 150, 3.25, 'l', 60],
    ['Hub scans', 52, 204, 4.3, 'l', 40],
    ['ERP', 112, 232, 3.25, 'l', 34],
    ['Contracts', 146, 262, 7, 'r', 60],
    ['Email', 190, 214, 4.3, 'r', 66],
    ['Telematics', 240, 104, 5.4, 'l', 44, true],
  ]),
};

// 03 Tessaly Transit: a sharp morning rush, a steady day, a lower evening rush
caseCharts['tessaly-transit'] = {
  answers: placeholderAnswers(23, (t) => 56 + 170 * bump(t, 0.15, 0.06) + 60 * bump(t, 0.45, 0.16) + 120 * bump(t, 0.76, 0.08)),
  sources: placeholderSources([
    ['GPS', 200, 96, 7, 'r', 50],
    ['Timetable', 70, 92, 5.4, 'l', 52],
    ['Depots', 214, 176, 4.3, 'r', 50],
    ['Incidents', 106, 160, 3.25, 'l', 58],
    ['Rosters', 56, 196, 5.4, 'l', 44],
    ['ERP', 118, 222, 3.25, 'l', 40],
    ['Contracts', 134, 250, 5.4, 'l', 58],
    ['Maintenance', 176, 240, 6.5, 'r', 54],
    ['Card data', 244, 126, 5.4, 'l', 48, true],
  ]),
};

// 04 Quillon Grid: short bursts when an outage or an alarm comes in
caseCharts['quillon-grid'] = {
  answers: placeholderAnswers(41, (t) => 44 + 118 * bump(t, 0.12, 0.035) + 160 * bump(t, 0.41, 0.04) + 100 * bump(t, 0.6, 0.05) + 175 * bump(t, 0.86, 0.035)),
  sources: placeholderSources([
    ['SCADA', 186, 86, 7.6, 'r', 56],
    ['GIS', 90, 104, 5.4, 'l', 54],
    ['Sensors', 196, 166, 4.3, 'r', 60],
    ['Crews', 110, 172, 3.25, 'l', 50],
    ['Outages', 66, 190, 5.4, 'l', 54],
    ['ERP', 100, 214, 3.25, 'l', 30],
    ['Contracts', 128, 244, 4.3, 'l', 62],
    ['Maintenance', 164, 252, 6.5, 'r', 58],
    ['Meter data', 244, 118, 5.4, 'l', 46, true],
  ]),
};
