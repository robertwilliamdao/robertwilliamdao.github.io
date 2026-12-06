/*
  Splits public/graphics/hero/hero-graphic.svg into two stacked layers, so the ambient data dots
  can run between them (behind the three tiers, above the background lattice).

    hero-graphic-bg.svg     orange base, the dot lattice and the long iso lines (paint order: first)
    hero-graphic-tiers.svg  everything painted after them (the tiers), transparent elsewhere

  The paths are copied byte for byte, nothing is redrawn or recolored. The Figma export has no
  layer ids, so the split follows paint order: the base rect, then the small lattice squares,
  then the long iso lines belong to the background; the first path after them starts the tiers.
  If the graphic is re-exported with separate layers, drop the two files in and delete this script.

  Run: node scripts/split-hero-svg.mjs
*/
import { readFileSync, writeFileSync } from 'node:fs';

const dir = new URL('../public/graphics/hero/', import.meta.url);
const src = readFileSync(new URL('hero-graphic.svg', dir), 'utf8');

const pathRe = /<path [^>]*\/>/g;
const all = [...src.matchAll(pathRe)];
const first = all[0].index;
const last = all[all.length - 1];
const head = src.slice(0, first);
const tail = src.slice(last.index + last[0].length);

const attr = (tag, name) => (tag.match(new RegExp(` ${name}="([^"]*)"`)) || [])[1];
const bbox = (d) => {
  const n = (d.match(/-?\d+\.?\d*/g) || []).map(Number);
  const xs = n.filter((_, i) => i % 2 === 0), ys = n.filter((_, i) => i % 2 === 1);
  return [Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)];
};
const isBg = (tag, i) => {
  const [w, h] = bbox(attr(tag, 'd') || '');
  if (i === 0) return attr(tag, 'fill') === '#E2572B' && w > 800 && h > 900;          // base rect
  if (w < 1 && h < 1 && attr(tag, 'opacity') === '0.22') return true;                   // lattice square
  return attr(tag, 'stroke-opacity') === '0.1' && attr(tag, 'stroke') === '#1C1C1B' && w > 1000; // iso line
};

let split = all.findIndex((m, i) => !isBg(m[0], i));
if (split < 1) throw new Error('could not find the end of the background paints');
const join = (list) => list.map((m) => m[0]).join('\n');

writeFileSync(new URL('hero-graphic-bg.svg', dir), head + join(all.slice(0, split)) + tail);
writeFileSync(new URL('hero-graphic-tiers.svg', dir), head + join(all.slice(split)) + tail);
console.log(`paths ${all.length}: background ${split}, tiers ${all.length - split}`);
