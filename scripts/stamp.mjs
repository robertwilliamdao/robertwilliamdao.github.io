/*
  Runs at the end of `npm run build`. In the built site (dist/) it adds ?v=<8 letters made from the file's
  content> to every address of a font, a graphic or a photo that the pages, styles and scripts name:

    /images/inspect/airport-photo.jpg  ->  /images/inspect/airport-photo.jpg?v=3fa9c1d2

  The host can then tell browsers to keep these files for a year (public/_headers): a file that is replaced
  gets a new address, so nobody is left looking at the old one. The files themselves are not touched.

  An address has to be written out in full for this to find it. One that is put together while the page runs
  (`/graphics/${name}.svg`) is not found, and is listed at the end as a file nothing points to with a stamp.
*/
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = fileURLToPath(new URL('../dist', import.meta.url));
const FOLDERS = ['fonts', 'graphics', 'images'];
const ADDRESS = new RegExp(`/(?:${FOLDERS.join('|')})/[A-Za-z0-9_./-]+[.](?:woff2|ttf|svg|png|jpe?g|webp|avif|gif)(?:[?]v=[0-9a-f]{8})?(?![A-Za-z0-9_./?-])`, 'g');

const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));
const stamps = new Map();
const stampOf = (address) => {
  if (!stamps.has(address)) {
    const file = join(dist, address);
    stamps.set(address, existsSync(file) ? createHash('sha256').update(readFileSync(file)).digest('hex').slice(0, 8) : '');
  }
  return stamps.get(address);
};

let changed = 0;
for (const file of walk(dist).filter((f) => /\.(html|css|js)$/.test(f))) {
  const text = readFileSync(file, 'utf8');
  // (an address that already carries a stamp gets a fresh one, so running this twice changes nothing)
  const out = text.replace(ADDRESS, (found) => {
    const address = found.split('?')[0];
    return stampOf(address) ? `${address}?v=${stampOf(address)}` : found;
  });
  if (out !== text) {
    writeFileSync(file, out);
    changed++;
  }
}

const stamped = [...stamps].filter(([, stamp]) => stamp).map(([address]) => address);
const all = FOLDERS.flatMap((folder) => (existsSync(join(dist, folder)) ? walk(join(dist, folder)) : [])).map((f) => f.slice(dist.length).split(sep).join('/'));
const loose = all.filter((address) => !stamped.includes(address) && !/\.txt$/.test(address));
console.log(`stamp: ${stamped.length} addresses stamped in ${changed} files`);
if (loose.length) console.log(`stamp: ${loose.length} files that no page names in full (not used, or their address is built while the page runs):\n  ${loose.join('\n  ')}`);
