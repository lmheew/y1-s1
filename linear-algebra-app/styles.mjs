// Builds the page's Tailwind styles (Tailwind v3) from the class names the page uses, and writes them into it, before the page's
// own styles (<style id="la-tailwind">). The page loads nothing from Tailwind itself. Until 23 Dec 2026 it loaded Tailwind's Play
// CDN script, which builds the same styles in the browser: that tripled the time to the first paint on a phone and more than doubled
// the work of opening a module (it reads every class on the page again after each change), its reset came after the page's own
// styles and undid some of them, and the page could not open without a connection.
//   npm install --prefix DIR tailwindcss@3        (DIR: a folder outside the repository)
//   node linear-algebra-app/styles.mjs --tailwind DIR [--check]
// Run it after adding or removing a class name; write class names whole in the scripts, never glued together from parts, or they are
// not found. --check only says whether the page's styles are up to date. check-page.mjs fails on a class that has no style.
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';

const config = {
  darkMode: 'class',
  theme: {
    extend: {
      colors: { // the accent, from the page's own tokens: one class for both modes
        accent: { DEFAULT: 'var(--accent)', ink: 'var(--accent-ink)', soft: 'var(--accent-soft)', line: 'var(--accent-line)' }
      },
      fontFamily: {
        sans: ['ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'Hiragino Sans', 'Noto Sans JP', 'Helvetica Neue', 'Arial', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Consolas', 'monospace']
      }
    }
  }
};
const i = process.argv.indexOf('--tailwind'), DIR = i > 0 ? resolve(process.argv[i + 1]) : '';
if (!DIR) { console.error('Usage: node styles.mjs --tailwind DIR [--check]   (DIR: where "npm install --prefix DIR tailwindcss@3" put Tailwind)'); process.exit(1); }
const PAGE = new URL('index.html', import.meta.url), html = readFileSync(PAGE, 'utf8');
const A = '<style id="la-tailwind">', B = '</style>', a = html.indexOf(A), b = html.indexOf(B, a);
if (a < 0 || b < 0) throw new Error('index.html has no ' + A);
const bare = html.slice(0, a) + html.slice(b); // the styles themselves aren't searched for class names, or one no longer used would stay
const tmp = mkdtempSync(join(tmpdir(), 'la-styles-'));
let css;
try {
  writeFileSync(join(tmp, 'page.html'), bare);
  writeFileSync(join(tmp, 'config.cjs'), 'module.exports = ' + JSON.stringify({ ...config, content: [join(tmp, 'page.html')] }) + ';');
  writeFileSync(join(tmp, 'in.css'), '@tailwind base;\n@tailwind components;\n@tailwind utilities;\n');
  execFileSync(join(DIR, 'node_modules/.bin/tailwindcss'), ['-c', join(tmp, 'config.cjs'), '-i', join(tmp, 'in.css'), '-o', join(tmp, 'out.css'), '--minify'], { cwd: DIR, stdio: ['ignore', 'ignore', 'pipe'] });
  css = readFileSync(join(tmp, 'out.css'), 'utf8').trim();
} finally { rmSync(tmp, { recursive: true, force: true }); }
if (css.includes('</')) throw new Error('the styles would close their own element');
const now = html.slice(a + A.length, b).trim();
if (process.argv.includes('--check')) { console.log(now === css ? 'The Tailwind styles in index.html are up to date (' + css.length + ' characters).' : 'The Tailwind styles in index.html are out of date: run styles.mjs without --check.'); process.exit(now === css ? 0 : 1); }
if (now === css) console.log('The Tailwind styles in index.html were up to date (' + css.length + ' characters).');
else { writeFileSync(PAGE, html.slice(0, a + A.length) + '\n' + css + '\n' + html.slice(b)); console.log('Wrote ' + css.length + ' characters of Tailwind styles into index.html.'); }
