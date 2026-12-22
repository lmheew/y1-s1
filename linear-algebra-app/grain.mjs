// Dark mode's grain: draws the one small tile the app repeats behind its pages and writes it into index.html (the data URI after "grain tile").
//   node linear-algebra-app/grain.mjs          (writes the tile; says so if it is already there)
//   node linear-algebra-app/grain.mjs --check  (only says whether the page holds this tile: exit code 1 if not)
// The tile is SIZE pixels of the screen wide and high (--px in the page), an indexed PNG of 4 bits a pixel with alpha: dark specks and pale blue
// ones, from noise that wraps, so the tile repeats without a seam. How strong it shows is --grain in the page's styles, not here.
import { deflateSync, inflateSync, crc32 } from 'node:zlib';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const SIZE = 192;
const SEED = 7, LEAN = 0.35; // LEAN: how far each grain leans on its four neighbours, so the noise clumps like film instead of flickering pixel by pixel
const DARK = [3, 5, 12], LIGHT = [150, 180, 255];
const STEPS = [[-1.35, DARK, 0.42], [-0.7, DARK, 0.24], [-0.2, DARK, 0.1], [0.25, LIGHT, 0], [0.75, LIGHT, 0.05], [1.3, LIGHT, 0.1], [2.05, LIGHT, 0.16], [9, LIGHT, 0.21]]; // [up to this many standard deviations, colour, alpha]

// The tile's pixels, as the PNG packs them: a row is a filter byte (0) and two pixels a byte, each an index into STEPS
function rows() {
  let s = SEED; const rnd = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
  const N = SIZE * SIZE, w = Float64Array.from({ length: N }, gauss), v = new Float64Array(N), at = (x, y) => w[((y + SIZE) % SIZE) * SIZE + ((x + SIZE) % SIZE)];
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) v[y * SIZE + x] = at(x, y) + LEAN * (at(x - 1, y) + at(x + 1, y) + at(x, y - 1) + at(x, y + 1));
  let m = 0, q = 0; for (const a of v) m += a; m /= N; for (const a of v) q += (a - m) ** 2; const sd = Math.sqrt(q / N);
  const idx = Uint8Array.from(v, (a) => STEPS.findIndex((t) => (a - m) / sd < t[0]));
  const row = SIZE / 2 + 1, raw = Buffer.alloc(row * SIZE);
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x += 2) raw[y * row + 1 + x / 2] = (idx[y * SIZE + x] << 4) | idx[y * SIZE + x + 1];
  return raw;
}
const palette = () => Buffer.from(STEPS.flatMap((t) => t[1])), alphas = () => Buffer.from(STEPS.map((t) => Math.round(t[2] * 255)));
export function tile() {
  const chunk = (type, data) => { const b = Buffer.concat([Buffer.from(type, 'latin1'), data]), o = Buffer.alloc(8 + b.length); o.writeUInt32BE(data.length, 0); b.copy(o, 4); o.writeUInt32BE(crc32(b) >>> 0, 4 + b.length); return o; };
  const head = Buffer.alloc(13); head.writeUInt32BE(SIZE, 0); head.writeUInt32BE(SIZE, 4); head[8] = 4; head[9] = 3; // 4 bits a pixel, indexed colours
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('PLTE', palette()), chunk('tRNS', alphas()), chunk('IDAT', deflateSync(rows(), { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
// Is this PNG the tile? Its pixels, colours and alphas are compared, not its bytes: another version of zlib may pack the same pixels differently
export function isTile(png) {
  const parts = {}; for (let i = 8; i + 8 <= png.length;) { const n = png.readUInt32BE(i); parts[png.toString('latin1', i + 4, i + 8)] = png.subarray(i + 8, i + 8 + n); i += 12 + n; }
  return !!parts.IDAT && parts.IHDR.readUInt32BE(0) === SIZE && parts.IHDR.readUInt32BE(4) === SIZE && inflateSync(parts.IDAT).equals(rows()) && parts.PLTE.equals(palette()) && parts.tRNS.equals(alphas());
}

// The page's tile: the data URI after the comment "grain tile"
const RE = /(\/\* grain tile \*\/ background: url\("data:image\/png;base64,)([A-Za-z0-9+/=]+)("\))/g;
export function tileIn(html) { const m = [...html.matchAll(RE)]; if (m.length !== 1) throw new Error('expected one grain tile in the page, found ' + m.length); return Buffer.from(m[0][2], 'base64'); }

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const file = fileURLToPath(new URL('index.html', import.meta.url)), html = readFileSync(file, 'utf8');
  if (isTile(tileIn(html))) console.log('the grain in index.html is up to date');
  else if (process.argv.includes('--check')) { console.error('the grain in index.html is not what grain.mjs draws'); process.exit(1); }
  else { const png = tile(); writeFileSync(file, html.replace(RE, (all, a, b, c) => a + png.toString('base64') + c)); console.log('the grain is written into index.html (' + png.length + ' bytes)'); }
}
