// Browser check for index.html: KaTeX render errors, console errors, sideways scroll,
// the drawer, the theme, progress storage and every practice generator.
//   node linear-algebra-app/check-page.mjs                 (uses the real CDNs)
//   node linear-algebra-app/check-page.mjs --assets DIR    (serves the CDN files from DIR instead:
//        DIR/katex/… = KaTeX's dist folder, DIR/tailwind.css = a prebuilt Tailwind v3 stylesheet)
//   add --shots DIR to save screenshots.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
import { join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const ASSETS = arg('--assets'), SHOTS = arg('--shots');
const ROOT = fileURLToPath(new URL('.', import.meta.url));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf' };

const server = createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = join(ROOT, p === '/' ? 'index.html' : p.slice(1));
  if (!file.startsWith(ROOT) || !existsSync(file)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' });
  res.end(readFileSync(file));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = 'http://127.0.0.1:' + server.address().port + '/';

let problems = 0;
const bad = (msg) => { problems++; console.log('  ✗ ' + msg); };

async function routeAssets(ctx, opts = {}) {
  if (!ASSETS) return;
  const css = readFileSync(join(ASSETS, 'tailwind.css'), 'utf8');
  await ctx.route('https://cdn.tailwindcss.com/**', (r) => r.fulfill({ contentType: 'text/javascript',
    body: 'window.tailwind = window.tailwind || {};(function(){var s=document.createElement("style");s.textContent=' + JSON.stringify(css) + ';document.head.appendChild(s);})();' }));
  await ctx.route('https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/**', (r) => {
    if (opts.noKatex) return r.fulfill({ status: 404, body: '' });
    const rest = new URL(r.request().url()).pathname.replace(/^\/npm\/katex@0\.16\.11\/dist\//, '');
    const f = join(ASSETS, 'katex', rest);
    if (!existsSync(f)) return r.fulfill({ status: 404, body: '' });
    return r.fulfill({ contentType: TYPES[extname(f)] || 'application/octet-stream', body: readFileSync(f) });
  });
}
async function newPage(browser, viewport, opts = {}) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1, colorScheme: opts.dark ? 'dark' : 'light' });
  await routeAssets(ctx, opts);
  if (opts.initScript) await ctx.addInitScript(opts.initScript);
  const page = await ctx.newPage();
  page.errors = [];
  page.on('console', (m) => { if (m.type() === 'error') page.errors.push('console: ' + m.text()); });
  page.on('pageerror', (e) => page.errors.push('pageerror: ' + e.message));
  page.on('requestfailed', (r) => page.errors.push('request failed: ' + r.url()));
  return { ctx, page };
}
async function settle(page) { await page.waitForFunction(() => document.querySelector('#main').children.length > 0); await page.waitForTimeout(60); }
async function audit(page, where) {
  const r = await page.evaluate(() => {
    document.querySelectorAll('#main details').forEach((d) => { d.open = true; });
    const main = document.querySelector('#main');
    const errs = main.querySelectorAll('.katex-error').length;
    const clone = main.cloneNode(true);
    clone.querySelectorAll('.katex, pre, code, script').forEach((n) => n.remove());
    const raw = clone.textContent;
    const leftover = /\$|\\(frac|begin|mathbf|cdot|times|sqrt|left|right)/.exec(raw);
    const wide = document.documentElement.scrollWidth - window.innerWidth;
    let culprit = '';
    if (wide > 1) {
      const all = Array.from(document.querySelectorAll('#main *'));
      const w = all.find((el) => { const b = el.getBoundingClientRect(); return b.right > window.innerWidth + 1 && !el.closest('.katex-display, .scroll-x, .step, li, p'); });
      culprit = w ? w.tagName + '.' + w.className : '?';
    }
    return { errs, leftover: leftover ? raw.slice(Math.max(0, leftover.index - 40), leftover.index + 40) : '', wide, culprit, katex: main.querySelectorAll('.katex').length };
  });
  if (r.errs) bad(where + ': ' + r.errs + ' .katex-error');
  if (r.leftover) bad(where + ': raw TeX left over near "' + r.leftover.replace(/\s+/g, ' ') + '"');
  if (r.wide > 1) bad(where + ': page scrolls sideways by ' + r.wide + 'px (' + r.culprit + ')');
  for (const e of page.errors.splice(0)) bad(where + ': ' + e);
  return r;
}

const ROUTES = ['#/', '#/m1', '#/m2', '#/m3', '#/m4', '#/m5', '#/m6', '#/m7', '#/m8', '#/m9', '#/lab/transform', '#/lab/rref', '#/lab/det', '#/exam', '#/nope'];
const browser = await chromium.launch();
try {
  for (const [label, vp, dark] of [['phone 360', { width: 360, height: 760 }, false], ['phone 390 dark', { width: 390, height: 844 }, true], ['desktop', { width: 1280, height: 900 }, false]]) {
    console.log('Pages at ' + label);
    const { ctx, page } = await newPage(browser, vp, { dark });
    for (const h of ROUTES) {
      await page.goto(BASE + h); await settle(page);
      const r = await audit(page, label + ' ' + h);
      if (/^#\/m[1-7]$/.test(h) && r.katex < 60) bad(label + ' ' + h + ': only ' + r.katex + ' formulas rendered');
    }
    await ctx.close();
  }

  const PER = +(arg('--per') || 6);
  console.log('Every practice type of every module, ' + PER + ' problems each (phone 360)');
  {
    const { ctx, page } = await newPage(browser, { width: 360, height: 760 });
    let total = 0;
    for (const mid of ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8', 'm9']) {
      await page.goto(BASE + '#/' + mid); await settle(page);
      if (!(await page.$('#ptype-' + mid))) continue;
      const keys = await page.$$eval('#ptype-' + mid + ' option', (os) => os.map((o) => o.value).filter(Boolean));
      if (keys.length < 4) bad(mid + ': only ' + keys.length + ' practice types');
      for (const k of keys) {
        await page.selectOption('#ptype-' + mid, k);
        for (let i = 0; i < PER; i++) {
          await page.click('[data-action="new-problem"][data-mod="' + mid + '"]');
          await audit(page, 'practice ' + k + ' #' + i);
          const label = await page.$eval('#prob-' + mid, (b) => b.textContent);
          if (!/Self-checked/.test(label)) bad('practice ' + k + ': no problem shown');
          total++;
        }
      }
      await page.selectOption('#ptype-' + mid, '');
    }
    console.log('  ' + total + ' problems audited');
    await page.goto(BASE + '#/m1'); await settle(page);
    if ((await page.$eval('#ptype-m1', (s) => s.value)) !== '') bad('type choice did not reset to Any');
    await ctx.close();
  }

  console.log('Drawer, theme and progress (phone 390)');
  {
    const { ctx, page } = await newPage(browser, { width: 390, height: 844 });
    await page.goto(BASE + '#/'); await settle(page);
    const x0 = await page.$eval('#sidebar', (s) => s.getBoundingClientRect().right);
    if (x0 > 1) bad('drawer visible before opening');
    await page.click('#menu-btn'); await page.waitForTimeout(400);
    const x1 = await page.$eval('#sidebar', (s) => s.getBoundingClientRect().left);
    if (Math.abs(x1) > 1) bad('drawer did not open (left = ' + x1 + ')');
    if (await page.$eval('#menu-btn', (b) => b.getAttribute('aria-expanded')) !== 'true') bad('aria-expanded not true');
    if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: join(SHOTS, 'phone-drawer.png') }); }
    await page.click('#sidebar a[href="#/m1"]'); await page.waitForTimeout(400);
    if (!(await page.$eval('#sidebar', (s) => s.classList.contains('-translate-x-full')))) bad('drawer did not close after choosing a module');
    if (!(await page.evaluate(() => location.hash === '#/m1'))) bad('link did not open Module 1');
    await page.click('#menu-btn'); await page.waitForTimeout(350); await page.keyboard.press('Escape'); await page.waitForTimeout(350);
    if (!(await page.$eval('#sidebar', (s) => s.classList.contains('-translate-x-full')))) bad('Esc did not close the drawer');
    const before = await page.evaluate(() => document.documentElement.classList.contains('dark'));
    await page.click('#menu-btn'); await page.waitForTimeout(350);
    await page.click('#sidebar [data-action="theme"]');
    const after = await page.evaluate(() => document.documentElement.classList.contains('dark'));
    if (before === after) bad('theme toggle did nothing');
    await page.keyboard.press('Escape');
    await page.click('[data-action="toggle-done"][data-mod="m1"]');
    const t1 = await page.$eval('#prog-text', (e) => e.textContent);
    if (t1 !== '1/9 modules done') bad('progress text after marking: ' + t1);
    await page.reload(); await settle(page);
    if ((await page.evaluate(() => document.documentElement.classList.contains('dark'))) !== after) bad('theme not kept after reload');
    if ((await page.$eval('#prog-text', (e) => e.textContent)) !== '1/9 modules done') bad('progress not kept after reload');
    if ((await page.$eval('[data-action="toggle-done"]', (b) => b.getAttribute('aria-pressed'))) !== 'true') bad('complete button not pressed after reload');
    if (SHOTS) await page.screenshot({ path: join(SHOTS, 'phone-m1-top.png') });
    await page.click('[data-action="toggle-done"][data-mod="m1"]');
    if ((await page.$eval('#prog-text', (e) => e.textContent)) !== '0/9 modules done') bad('unmarking did not work');
    await audit(page, 'after interactions');
    await ctx.close();
  }

  console.log('Blocked storage and a missing KaTeX');
  {
    const { ctx, page } = await newPage(browser, { width: 390, height: 844 }, {
      initScript: () => { const no = () => { throw new Error('blocked'); }; Object.defineProperty(window, 'localStorage', { get: no }); } });
    await page.goto(BASE + '#/m1'); await settle(page);
    await page.click('[data-action="toggle-done"][data-mod="m1"]');
    if ((await page.$eval('#prog-text', (e) => e.textContent)) !== '1/9 modules done') bad('progress should still work in memory without storage');
    for (const e of page.errors.splice(0)) bad('blocked storage: ' + e);
    await ctx.close();
    if (ASSETS) {
      const n = await newPage(browser, { width: 390, height: 844 }, { noKatex: true });
      await n.page.goto(BASE + '#/m1'); await settle(n.page);
      const warn = await n.page.evaluate(() => /KaTeX\) did not load/.test(document.body.textContent));
      if (!warn) bad('no notice when KaTeX is missing');
      const pe = n.page.errors.filter((e) => e.startsWith('pageerror'));
      for (const e of pe) bad('missing KaTeX: ' + e);
      await n.ctx.close();
    }
  }

  if (SHOTS) {
    console.log('Screenshots → ' + SHOTS);
    const shots = [['desktop-home.png', { width: 1280, height: 900 }, false, '#/', false], ['desktop-m1-dark.png', { width: 1280, height: 900 }, true, '#/m1', false],
      ['phone-practice.png', { width: 390, height: 844 }, false, '#/m1', 'practice'], ['phone-worked-dark.png', { width: 390, height: 844 }, true, '#/m1', 'worked'],
      ['desktop-types.png', { width: 1280, height: 900 }, false, '#/m1', 'types']];
    for (const [file, vp, dark, h, jump] of shots) {
      const { ctx, page } = await newPage(browser, vp, { dark });
      await page.goto(BASE + h); await settle(page); await page.waitForTimeout(400);
      if (jump) {
        if (jump === 'practice') await page.evaluate(() => document.querySelectorAll('#prob-m1 details').forEach((d) => { d.open = true; }));
        await page.evaluate((j) => document.getElementById(j).scrollIntoView({ block: 'start' }), jump);
        await page.waitForTimeout(450);
      }
      await page.screenshot({ path: join(SHOTS, file) });
      await ctx.close();
    }
  }
} finally {
  await browser.close();
  server.close();
}
console.log(problems ? problems + ' problem(s) found.' : 'All page checks passed.');
process.exit(problems ? 1 : 0);
