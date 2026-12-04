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
      if (keys.length < 3) bad(mid + ': only ' + keys.length + ' practice types');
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

  console.log('Labs (phone 360, then desktop)');
  for (const vp of [{ width: 360, height: 760 }, { width: 1280, height: 900 }]) {
    const tag = vp.width + 'px';
    const { ctx, page } = await newPage(browser, vp);
    // Lab 1: the visualizer
    await page.goto(BASE + '#/lab/transform'); await settle(page); await page.waitForTimeout(200);
    const painted = async () => page.$eval('#tf-canvas', (c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let k = 0; for (let i = 3; i < d.length; i += 16) if (d[i] > 0) k++; return { w: c.clientWidth, h: c.clientHeight, k }; });
    let pc = await painted();
    if (pc.w < 200 || Math.abs(pc.w - pc.h) > 2 || pc.k < 500) bad(tag + ' visualizer canvas not drawn: ' + JSON.stringify(pc));
    for (const pr of ['identity', 'rotation', 'shear', 'reflect', 'project', 'scale', 'singular']) {
      await page.click('[data-tf="preset"][data-p="' + pr + '"]'); await page.waitForTimeout(250);
      const txt = await page.$eval('#tf-read', (e) => e.textContent);
      const want = { identity: /every line/, rotation: /Complex eigenvalues/, shear: /only one/, reflect: /Two real/, project: /Two real/, scale: /Two real/, singular: /Two real/ }[pr];
      if (!want.test(txt)) bad(tag + ' preset ' + pr + ': readout says "' + txt.slice(0, 120) + '"');
      if (pr === 'singular' && !/invertible\?no/.test(txt.replace(/\s/g, ''))) bad(tag + ' singular preset not reported as non-invertible');
      await audit(page, tag + ' visualizer ' + pr);
    }
    await page.click('[data-tf="preset"][data-p="rotation"]');
    await page.$eval('#tf-ang', (e) => { e.value = '37'; e.dispatchEvent(new Event('input', { bubbles: true })); }); await page.waitForTimeout(250);
    if ((await page.$eval('#tf-grid input[data-r="0"][data-c="0"]', (e) => e.value)) !== 'cos 37') bad(tag + ' rotation by 37° should fill cos 37');
    await page.$eval('#tf-ang', (e) => { e.value = '60'; e.dispatchEvent(new Event('input', { bubbles: true })); }); await page.waitForTimeout(250);
    if ((await page.$eval('#tf-grid input[data-r="1"][data-c="0"]', (e) => e.value)) !== '√3/2') bad(tag + ' rotation by 60° should fill √3/2');
    await page.click('[data-tf="play"]'); await page.waitForTimeout(1900);
    if ((await page.$eval('#tf-t', (e) => e.value)) !== '1') bad(tag + ' play did not finish at t = 1');
    await page.fill('#tf-grid input[data-r="0"][data-c="1"]', 'abc'); await page.waitForTimeout(150);
    if (!(await page.$eval('#tf-err', (e) => /not a number/.test(e.textContent)))) bad(tag + ' no message for a bad entry');
    if (!(await page.$('#tf-grid .cell-bad'))) bad(tag + ' bad entry not highlighted');
    await page.fill('#tf-grid input[data-r="0"][data-c="1"]', '1/2'); await page.waitForTimeout(250);
    if (await page.$('#tf-grid .cell-bad')) bad(tag + ' highlight stays after fixing the entry');
    await page.evaluate(() => document.documentElement.classList.toggle('dark')); await page.waitForTimeout(120);
    pc = await painted(); if (pc.k < 500) bad(tag + ' canvas blank after a theme change');
    await page.evaluate(() => document.documentElement.classList.toggle('dark'));
    await audit(page, tag + ' visualizer after interactions');
    // Lab 2: RREF and systems
    await page.goto(BASE + '#/lab/rref'); await settle(page); await page.waitForTimeout(400);
    if (!(await page.$eval('#rr-out', (e) => /rank/.test(e.textContent)))) bad(tag + ' RREF lab shows no result for the example');
    for (const [m, n] of [[4, 4], [2, 3], [3, 2], [1, 1]]) {
      await page.selectOption('[data-rr="m"]', String(m)); await page.waitForTimeout(150);
      await page.selectOption('[data-rr="n"]', String(n)); await page.waitForTimeout(150);
      for (const k of ['unique', 'indeterminate', 'none']) {
        await page.click('[data-rr="rand"][data-k="' + k + '"]'); await page.waitForTimeout(250);
        const txt = await page.$eval('#rr-out', (e) => e.textContent);
        if (!/rank A/.test(txt)) bad(tag + ' RREF ' + m + '×' + n + ' ' + k + ': no ranks');
        await audit(page, tag + ' RREF ' + m + '×' + n + ' ' + k);
      }
    }
    await page.click('[data-rr="aug"]'); await page.waitForTimeout(250);
    await page.selectOption('[data-rr="m"]', '4'); await page.waitForTimeout(150); await page.selectOption('[data-rr="n"]', '5'); await page.waitForTimeout(150);
    for (let i = 0; i < 3; i++) { await page.click('[data-rr="rand"][data-k="matrix"]'); await page.waitForTimeout(250); await audit(page, tag + ' RREF matrix 4×5 #' + i); }
    if ((await page.$$('#rr-grid input.cell')).length !== 20) bad(tag + ' 4×5 grid should have 20 boxes');
    await page.fill('#rr-grid input[data-r="0"][data-c="0"]', '1/0'); await page.waitForTimeout(450);
    if (!(await page.$eval('#rr-err', (e) => /divides by zero/.test(e.textContent)))) bad(tag + ' RREF: no message for 1/0');
    await page.click('[data-rr="clear"]'); await page.waitForTimeout(400);
    if (!(await page.$eval('#rr-out', (e) => /rank/.test(e.textContent)))) bad(tag + ' RREF: the zero matrix should still give a rank');
    await audit(page, tag + ' RREF cleared');
    await page.click('[data-rr="aug"]'); await page.waitForTimeout(250);
    // Lab 3: determinants and inverses
    await page.goto(BASE + '#/lab/det'); await settle(page); await page.waitForTimeout(400);
    for (const n of [1, 2, 3, 4]) {
      await page.selectOption('[data-dt="n"]', String(n)); await page.waitForTimeout(200);
      for (const method of ['cofactor', 'rows']) {
        await page.selectOption('[data-dt="method"]', method); await page.waitForTimeout(200);
        for (const which of ['rand', 'rand-sing']) {
          if (n === 1 && which === 'rand-sing') continue;
          await page.click('[data-dt="' + which + '"]'); await page.waitForTimeout(300);
          const dTxt = await page.$eval('#dt-det', (e) => e.textContent), iTxt = await page.$eval('#dt-inv', (e) => e.textContent);
          if (which === 'rand-sing' && !/singular/.test(dTxt + iTxt)) bad(tag + ' det ' + n + ' ' + method + ': singular matrix not reported');
          if (which === 'rand' && !/Check/.test(iTxt)) bad(tag + ' det ' + n + ' ' + method + ': no inverse shown');
          await audit(page, tag + ' det ' + n + '×' + n + ' ' + method + ' ' + which);
        }
      }
      if (n >= 3) {
        await page.selectOption('[data-dt="method"]', 'cofactor'); await page.waitForTimeout(200);
        for (const line of ['r2', 'c' + n, 'best']) { await page.selectOption('[data-dt="line"]', line); await page.waitForTimeout(250); await audit(page, tag + ' det ' + n + ' along ' + line); }
      }
    }
    await page.goto(BASE + '#/m1'); await settle(page); await audit(page, tag + ' leaving the labs');
    await ctx.close();
  }

  console.log('Exam page (phone 390, then desktop)');
  for (const vp of [{ width: 390, height: 844 }, { width: 1280, height: 900 }]) {
    const tag = vp.width + 'px';
    const { ctx, page } = await newPage(browser, vp);
    if (page.clock) await page.clock.install();
    await page.goto(BASE + '#/exam'); await settle(page);
    // a whole Christmas paper, no timer: answers open at once
    await page.click('[data-ex="mode"][data-m="xmas"]');
    await page.selectOption('[data-ex="count"]', '99'); await page.selectOption('[data-ex="timer"]', '0');
    await page.click('[data-ex="new"]'); await page.waitForTimeout(500);
    const n1 = await page.$$eval('#ex-paper section', (s) => s.length);
    if (n1 !== 7) bad(tag + ' Christmas paper should have 7 questions, has ' + n1);
    const titles = await page.$$eval('#ex-paper section h2', (h) => h.map((x) => x.textContent).join(' | '));
    if (/LDU|least-squares|MATLAB|Eigenvalues/.test(titles)) bad(tag + ' Christmas paper has a final-only question: ' + titles);
    await page.click('#exq-0 details summary'); await page.waitForTimeout(150);
    if (!(await page.$eval('#exq-0 details', (d) => d.open))) bad(tag + ' without a timer the answer should open');
    await audit(page, tag + ' Christmas paper');
    // a Final paper with a timer: answers locked until Finish
    await page.click('[data-ex="mode"][data-m="final"]');
    await page.selectOption('[data-ex="count"]', '6'); await page.selectOption('[data-ex="timer"]', '60');
    await page.click('[data-ex="new"]'); await page.waitForTimeout(500);
    if ((await page.$$eval('#ex-paper section', (s) => s.length)) !== 6) bad(tag + ' Final paper with 6 questions');
    if (!(await page.$('#ex-clock'))) bad(tag + ' no clock with a timer');
    await page.click('#exq-0 details summary'); await page.waitForTimeout(150);
    if (await page.$eval('#exq-0 details', (d) => d.open)) bad(tag + ' answer opened during the timer');
    if (!(await page.$eval('#ex-msg', (e) => /Finish/.test(e.textContent)))) bad(tag + ' no message when an answer is locked');
    await page.click('[data-ex="mark"][data-q="0"][data-v="1"]'); await page.click('[data-ex="mark"][data-q="1"][data-v="0.5"]'); await page.waitForTimeout(100);
    if (!(await page.$eval('#ex-score', (e) => /2 of 6/.test(e.textContent)))) bad(tag + ' score does not count marked questions');
    await page.click('[data-ex="finish"]'); await page.waitForTimeout(200);
    await page.click('#exq-0 details summary'); await page.waitForTimeout(150);
    if (!(await page.$eval('#exq-0 details', (d) => d.open))) bad(tag + ' answer still locked after Finish');
    await audit(page, tag + ' Final paper after Finish');
    // the time running out
    if (page.clock) {
      await page.selectOption('[data-ex="timer"]', '60'); await page.click('[data-ex="new"]'); await page.waitForTimeout(300);
      await page.clock.fastForward('01:00:05'); await page.waitForTimeout(300);
      if (!(await page.$eval('#ex-bar', (e) => /Time is up/.test(e.textContent)))) bad(tag + ' time running out does not open the answers');
      await page.click('#exq-0 details summary'); await page.waitForTimeout(150);
      if (!(await page.$eval('#exq-0 details', (d) => d.open))) bad(tag + ' answers locked after the time ran out');
    }
    // the bank: one question of each type
    const types = await page.$$eval('[data-ex="bank"]', (b) => b.map((x) => x.dataset.t));
    if (types.length < 11) bad(tag + ' bank has ' + types.length + ' types');
    for (const t of types) { await page.click('[data-ex="bank"][data-t="' + t + '"]'); await page.waitForTimeout(250); await audit(page, tag + ' bank ' + t); }
    // leaving and coming back keeps the paper
    await page.goto(BASE + '#/m1'); await settle(page); await page.goto(BASE + '#/exam'); await settle(page);
    if ((await page.$$eval('#ex-paper section', (s) => s.length)) !== 6) bad(tag + ' paper lost after leaving the page');
    await audit(page, tag + ' exam page again');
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
