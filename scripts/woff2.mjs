/*
  Makes the WOFF2 copy that the page loads for every TTF font in public/fonts (about half the bytes).
  The TTF stays as it is: it is the source, and the second choice in src/styles/fonts.css for a browser
  that cannot read the WOFF2. Run this again after a TTF is added or replaced.

    npm run fonts

  A WOFF2 file is the font's own tables, one after the other, packed with Brotli. Node has Brotli built
  in, so there is nothing to install. The tables go in untouched: the format's optional re-packing of the
  glyph table is left out (it would save a few KB more and needs a font library).
*/
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { brotliCompressSync, constants as z } from 'node:zlib';

const dir = fileURLToPath(new URL('../public/fonts', import.meta.url));

// the tags WOFF2 writes as one number instead of four letters, in the order of the specification
const KNOWN = ['cmap', 'head', 'hhea', 'hmtx', 'maxp', 'name', 'OS/2', 'post', 'cvt ', 'fpgm', 'glyf', 'loca', 'prep', 'CFF ', 'VORG', 'EBDT', 'EBLC', 'gasp', 'hdmx', 'kern', 'LTSH', 'PCLT', 'VDMX', 'vhea', 'vmtx', 'BASE', 'GDEF', 'GPOS', 'GSUB', 'EBSC', 'JSTF', 'MATH', 'CBDT', 'CBLC', 'COLR', 'CPAL', 'SVG ', 'sbix', 'acnt', 'avar', 'bdat', 'bloc', 'bsln', 'cvar', 'fdsc', 'feat', 'fmtx', 'fvar', 'gvar', 'hsty', 'just', 'lcar', 'mort', 'morx', 'opbd', 'prop', 'trak', 'Zapf', 'Silf', 'Glat', 'Gloc', 'Feat', 'Sill'];

/** a whole number in the format's 7-bits-per-byte form */
function base128(n) {
  const bytes = [n & 0x7f];
  for (n = Math.floor(n / 128); n > 0; n = Math.floor(n / 128)) bytes.unshift((n & 0x7f) | 0x80);
  return Buffer.from(bytes);
}

function woff2(ttf) {
  const count = ttf.readUInt16BE(4);
  const tables = [];
  for (let i = 0; i < count; i++) {
    const at = 12 + i * 16;
    tables.push({ tag: ttf.toString('latin1', at, at + 4), offset: ttf.readUInt32BE(at + 8), length: ttf.readUInt32BE(at + 12) });
  }
  tables.sort((a, b) => a.offset - b.offset); // the order they have in the file

  const entries = tables.map((t) => {
    const known = KNOWN.indexOf(t.tag);
    // glyf and loca: 3 in the top two bits says "as in the TTF"; for every other table that is 0
    const flags = (known < 0 ? 63 : known) | (t.tag === 'glyf' || t.tag === 'loca' ? 3 << 6 : 0);
    return Buffer.concat([Buffer.from([flags]), known < 0 ? Buffer.from(t.tag, 'latin1') : Buffer.alloc(0), base128(t.length)]);
  });
  const directory = Buffer.concat(entries);

  const data = Buffer.concat(tables.map((t) => ttf.subarray(t.offset, t.offset + t.length)));
  const packed = brotliCompressSync(data, {
    params: { [z.BROTLI_PARAM_MODE]: z.BROTLI_MODE_FONT, [z.BROTLI_PARAM_QUALITY]: 11, [z.BROTLI_PARAM_LGWIN]: 24, [z.BROTLI_PARAM_SIZE_HINT]: data.length },
  });

  const round4 = (n) => (n + 3) & ~3;
  const length = round4(48 + directory.length + packed.length);
  const head = Buffer.alloc(48);
  head.write('wOF2', 0, 'latin1');
  ttf.copy(head, 4, 0, 4); // the kind of font, as in the TTF
  head.writeUInt32BE(length, 8);
  head.writeUInt16BE(count, 12);
  head.writeUInt32BE(12 + 16 * count + tables.reduce((sum, t) => sum + round4(t.length), 0), 16); // size once unpacked
  head.writeUInt32BE(packed.length, 20);
  head.writeUInt16BE(1, 24); // version 1.0; no metadata and no private block (the rest stays 0)

  const out = Buffer.alloc(length);
  Buffer.concat([head, directory, packed]).copy(out);
  return out;
}

for (const name of readdirSync(dir).filter((f) => f.endsWith('.ttf'))) {
  const ttf = readFileSync(join(dir, name));
  const out = woff2(ttf);
  writeFileSync(join(dir, name.replace(/\.ttf$/, '.woff2')), out);
  console.log(`${name}: ${ttf.length} -> ${out.length} bytes (${Math.round((1 - out.length / ttf.length) * 100)}% smaller)`);
}
