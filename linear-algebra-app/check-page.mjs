// Browser check for index.html: KaTeX render errors, console errors, sideways scroll,
// the drawer, the theme, progress storage, every practice generator, the labs, the exam page, the quizzes,
// the Overview (the study map, its search, zoom and pan, deep links, phones, reduced motion), the module pages (the 80/20 layer, the card panel,
// the one-box question types, the column rule), the contrast of the text and the focus ring.
//   node linear-algebra-app/check-page.mjs                 (uses the real CDNs)
//   node linear-algebra-app/check-page.mjs --assets DIR    (serves the CDN files from DIR instead:
//        DIR/katex/… = KaTeX's dist folder, DIR/tailwind.css = a prebuilt Tailwind v3 stylesheet)
//   add --shots DIR to save screenshots.
//   With SITE_PASSWORD set it also unlocks the sealed in-class sheets, and checks every page with them open.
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
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: opts.dsf || 1, colorScheme: opts.dark ? 'dark' : 'light', reducedMotion: opts.reduce ? 'reduce' : 'no-preference' });
  await routeAssets(ctx, opts);
  if (opts.initScript) await ctx.addInitScript(opts.initScript);
  if (opts.unlockKey) await ctx.addInitScript((k) => { try { localStorage.setItem('cla1-unlock-key', k); } catch (e) { /* ignore */ } }, opts.unlockKey);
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
    document.querySelectorAll('#main [data-tview]:not(.is-all)').forEach((tv) => { const b = tv.closest('section').querySelector('[data-action="expand-all"]'); if (b) b.click(); }); // every question type, listed open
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

// A long glide (a deep link far down a page) takes more than a second: wait until the page has stopped moving for a dozen frames
const stillScroll = (page) => page.evaluate(() => new Promise((res) => { let last = -1, same = 0; const t0 = performance.now();
  const tick = () => { const y = window.scrollY; if (y === last) same++; else { same = 0; last = y; } if (same >= 12 || performance.now() - t0 > 5000) res(); else requestAnimationFrame(tick); }; requestAnimationFrame(tick); }));

// Contrast: every piece of visible text against the colours behind it (opacity included): 4.5:1, or 3:1 from 24 px (18.7 px bold).
// Left out: text dimmed on purpose (a map node that doesn't match the search), disabled buttons, and KaTeX's hidden MathML copy.
const CONTRAST = (sel) => {
  const parse = (s) => { const m = /rgba?\(([^)]+)\)/.exec(s || ''); if (!m) return null; const p = m[1].split(/[\s,\/]+/).filter(Boolean).map(Number); return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1]; };
  const over = (top, bot) => { const a = top[3]; return [0, 1, 2].map((i) => top[i] * a + bot[i] * (1 - a)).concat(1); };
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const bgOf = (el) => {
    const chain = []; for (let e = el; e && e.nodeType === 1; e = e.parentElement) chain.unshift(e);
    let bg = [255, 255, 255, 1];
    for (const e of chain) {
      const cs = getComputedStyle(e), img = cs.backgroundImage;
      if (/linear-gradient/.test(img)) { const c = parse(img); if (c) bg = over(c, bg); } // a card's faint gradient: its first stop
      const c = parse(cs.backgroundColor); if (c && c[3] > 0) bg = over(c, bg);
    }
    return bg;
  };
  const out = [], seen = new Set(), root = document.querySelector(sel) || document.body;
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let t = walk.nextNode(); t; t = walk.nextNode()) {
    const el = t.parentElement;
    if (!t.nodeValue.trim() || !el || seen.has(el)) continue;
    seen.add(el);
    if (el.closest('.katex-mathml, script, style, noscript, .is-dim, [aria-hidden="true"], button:disabled, [hidden]')) continue;
    const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
    if (!r.width || !r.height || cs.visibility !== 'visible') continue;
    let op = 1; for (let e = el; e && e.nodeType === 1; e = e.parentElement) op *= +getComputedStyle(e).opacity;
    const fg0 = parse(cs.color); if (!fg0 || op < 0.05) continue;
    const bg = bgOf(el), fg = over([fg0[0], fg0[1], fg0[2], fg0[3] * op], bg);
    const size = parseFloat(cs.fontSize), need = size >= 24 || (size >= 18.66 && +cs.fontWeight >= 700) ? 3 : 4.5, got = ratio(fg, bg);
    if (got < need - 0.005) out.push(got.toFixed(2) + ':1 at ' + size + 'px, ' + el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + ' "' + t.nodeValue.trim().slice(0, 40) + '" (' + cs.color + ')');
  }
  return [...new Set(out)];
};
async function contrast(page, where, sel = 'body') {
  const r = await page.evaluate(CONTRAST, sel);
  for (const x of r.slice(0, 12)) bad(where + ': contrast ' + x);
  if (r.length > 12) bad(where + ': ' + (r.length - 12) + ' more pieces of text below the contrast they need');
  return r.length;
}

// The sealed sheets: with SITE_PASSWORD, the key a device remembers after an unlock (the same as the study site's)
const PW = process.env.SITE_PASSWORD || '';
const BOX = JSON.parse(/Q\.box = (\{.*\});\n\/\* SEALED:END/.exec(readFileSync(join(ROOT, 'index.html'), 'utf8'))[1]);
let RAW = '';
if (PW) {
  const c = globalThis.crypto.subtle, base = await c.importKey('raw', new TextEncoder().encode(PW.toLowerCase().replace(/[\s-]+/g, '')), 'PBKDF2', false, ['deriveBits']);
  RAW = Buffer.from(await c.deriveBits({ name: 'PBKDF2', salt: Buffer.from(BOX.salt, 'base64'), iterations: BOX.iter, hash: 'SHA-256' }, base, 256)).toString('base64');
}
const opened = (page) => page.waitForFunction(() => window.LA && LA.QUIZ && !LA.QUIZ.lockedNos().length, null, { timeout: 20000 });

const ROUTES = ['#/', '#/m1', '#/m2', '#/m3', '#/m4', '#/m5', '#/m6', '#/m7', '#/m8', '#/m9', '#/lab/transform', '#/lab/rref', '#/lab/det', '#/exam', '#/exam/xmas', '#/exam/final',
  '#/m5/m5-rule-3', '#/m2/m2-type-2', '#/quizzes', '#/quizzes/11', '#/quizzes/12', '#/quizzes/run', '#/quizzes/99', '#/nope'];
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

  console.log('Quizzes (phones 360 and 390, desktop; light and dark)' + (RAW ? ', the sealed sheets open' : ', the sealed sheets locked (SITE_PASSWORD not set)'));
  {
    const qstate = (page) => page.evaluate(() => { const st = LA.QUIZUI.state(); return { title: st.quiz && st.quiz.title, seed: st.quiz && st.quiz.seed, running: st.running, finished: st.finished, n: st.quiz ? st.quiz.questions.reduce((s, q) => s + q.keys.length, 0) : 0 }; });
    // type every final answer through the page's own boxes and buttons
    async function answerAll(page) {
      const plan = await page.evaluate(() => { const st = LA.QUIZUI.state(); return st.quiz.questions.map((q, i) => q.keys.map((k, j) => ({ i, j, type: k.type, fixed: !!k.fixed, want: LA.QUIZ.solved(k) }))).flat(); });
      const cur = (i, j) => page.evaluate(([i, j]) => { const s = LA.QUIZUI.state().inputs[i][j]; const m = s && s.mat ? s.mat : s; return { r: m.r, c: m.c }; }, [i, j]);
      for (const { i, j, type, fixed, want } of plan) {
        const sel = (x) => '[data-q="' + i + '"][data-k="' + j + '"]' + x;
        const setSize = async (r, c) => {
          for (let g = 0; g < 8; g++) { const z = await cur(i, j); if (z.r === r && z.c === c) return; await page.click(sel('[data-d="' + (z.r !== r ? 'r' : 'c') + ((z.r !== r ? z.r < r : z.c < c) ? '+' : '-') + '"]')); }
        };
        const cells = async (m) => { for (let r = 0; r < m.r; r++) for (let c = 0; c < m.c; c++) await page.fill(sel('[data-f="m' + r + '_' + c + '"]'), m.cells[r][c]); };
        if (type === 'num') await page.fill(sel('[data-f="v"]'), want);
        else if (type === 'nums' || type === 'vec' || type === 'size') for (let t = 0; t < want.length; t++) await page.fill(sel('[data-f="' + t + '"]'), want[t]);
        else if (type === 'mat') { if (!fixed) await setSize(want.r, want.c); await cells(want); }
        else if (type === 'prod' || type === 'psize') {
          await page.click(sel('[data-qz="def"][data-v="' + (want.def ? 1 : 0) + '"]'));
          if (want.def && type === 'prod') { await setSize(want.mat.r, want.mat.c); await cells(want.mat); }
          if (want.def && type === 'psize') { await page.fill(sel('[data-f="s0"]'), want.size[0]); await page.fill(sel('[data-f="s1"]'), want.size[1]); }
        } else if (type === 'choice') await page.click(sel('[data-qz="choice"][data-v="' + want + '"]'));
      }
      return plan;
    }
    async function finishAndCheck(page, tag, plan) {
      await page.click('#qz-bar [data-qz="finish"]'); await page.waitForTimeout(300);
      for (const { i, j, type } of plan) if (type === 'self') await page.click('[data-q="' + i + '"][data-k="' + j + '"][data-qz="self"][data-v="1"]');
      const z = await qstate(page), txt = await page.$eval('#qz-state', (e) => e.textContent), sc = await page.$eval('#qz-score', (e) => e.textContent);
      if (!z.finished || txt !== 'Marked: ' + z.n + ' of ' + z.n + ' right' || !sc.includes(z.n + ' / ' + z.n)) bad(tag + ' ' + z.title + ' #' + z.seed + ': right answers typed in, but "' + txt + '"');
      if ((await page.$$('#qz-run .cell-bad')).length) bad(tag + ' ' + z.title + ': a right entry is marked wrong');
      if ((await page.$$('#qz-run details:not([open])')).length) bad(tag + ' ' + z.title + ': the solutions are not open after marking');
    }
    const start = async (page, tpl, mode, timer) => {
      await page.goto(BASE + '#/quizzes'); await settle(page);
      await page.click('[data-qz="tpl"][data-v="' + tpl + '"]'); await page.click('[data-qz="mode"][data-v="' + mode + '"]');
      if (mode === 'test') await page.selectOption('[data-qz="timer"]', String(timer));
      await page.click('[data-qz="new"]'); await page.waitForFunction(() => document.getElementById('qz-bar')); await page.waitForTimeout(150);
    };
    for (const [label, vp, dark] of [['phone 360', { width: 360, height: 760 }, false], ['phone 360 dark', { width: 360, height: 760 }, true], ['phone 390', { width: 390, height: 844 }, false],
      ['phone 390 dark', { width: 390, height: 844 }, true], ['desktop', { width: 1280, height: 900 }, false], ['desktop dark', { width: 1280, height: 900 }, true]]) {
      const { ctx, page } = await newPage(browser, vp, { dark, unlockKey: RAW });
      await page.goto(BASE + '#/quizzes'); await settle(page);
      if (RAW) await opened(page);
      if ((await page.evaluate(() => document.documentElement.classList.contains('dark'))) !== dark) bad(label + ': wrong theme');
      if (!(await page.$('#sidebar [data-nav="#/quizzes"][aria-current="page"]'))) bad(label + ': Quizzes not marked in the sidebar');
      await audit(page, label + ' quizzes hub');
      await page.goto(BASE + '#/quizzes/11'); await settle(page);
      const secs = await page.$$eval('#main section', (s) => s.length);
      if (secs < 9) bad(label + ' Quiz 11 page: ' + secs + ' sections (sheet and follow-ups)');
      if (RAW ? !(await page.$('#sq-2')) || (await page.$('#qz-unlock')) : !(await page.$('#qz-unlock')) || (await page.$('#sq-0'))) bad(label + ' Quiz 11 page: the sheet should be ' + (RAW ? 'open' : 'locked'));
      if (!(await page.$('#sidebar [data-nav="#/quizzes"][aria-current="page"]'))) bad(label + ': Quizzes not marked on the Quiz 11 page');
      await audit(page, label + ' Quiz 11 page, every answer open');
      await page.goto(BASE + '#/quizzes/12'); await settle(page);
      if (RAW ? !(await page.$('#sq-2')) : !(await page.$('#qz-unlock'))) bad(label + ' Quiz 12 page: the sheet should be ' + (RAW ? 'open' : 'locked'));
      await audit(page, label + ' Quiz 12 page, every answer open');
      for (const tpl of ['like:11', 'like:12', 'mixed', 'mistakes']) {
        await start(page, tpl, 'practice');
        if ((await page.$$('#qz-run input.qz-in')).length) bad(label + ' ' + tpl + ': practice mode shows answer boxes');
        await audit(page, label + ' ' + tpl + ' practice, every solution open');
      }
      // a test: right answers typed in → full marks, saved under Scores
      const tpl = ['like:11', 'mistakes', 'mixed', 'like:12'][(vp.width + (dark ? 1 : 0)) % 4];
      await start(page, tpl, 'test', 20);
      if (!(await page.$('#qz-clock'))) bad(label + ': no clock in Test mode');
      if (await page.$('#qz-run details')) bad(label + ': solutions shown before the test is marked');
      await audit(page, label + ' ' + tpl + ' test, before marking');
      const plan = await answerAll(page);
      await finishAndCheck(page, label, plan);
      await audit(page, label + ' ' + tpl + ' test, marked');
      await page.goto(BASE + '#/quizzes'); await settle(page);
      if ((await page.$$('#qz-hist li')).length !== 1) bad(label + ': the score is not listed under Scores');
      await audit(page, label + ' hub with a score');
      await ctx.close();
    }

    // every template and every real sheet through the boxes, then slips, the timer, storage (phone 390)
    const { ctx, page } = await newPage(browser, { width: 390, height: 844 }, { unlockKey: RAW });
    if (page.clock) await page.clock.install();
    const TPLS = ['like:11', 'like:12', 'like:12', 'mistakes', 'mistakes', 'mixed', 'mixed', 'mixed', 'mixed'];
    for (const tpl of TPLS) {
      await start(page, tpl, 'test', 0);
      if (!/so far/.test(await page.$eval('#qz-bar', (e) => e.textContent))) bad(tpl + ': with the timer off the clock should count up');
      await finishAndCheck(page, 'phone 390', await answerAll(page));
    }
    const REAL = (RAW ? ['sheet:11', 'sheet:12'] : []).concat(['fu:11:A', 'fu:11:B', 'fu:12:A', 'fu:12:B']);
    for (const v of REAL) {
      await page.goto(BASE + '#/quizzes/' + v.split(':')[1]); await settle(page);
      await page.click('[data-qz="take"][data-v="' + v + '"]'); await page.waitForFunction(() => document.getElementById('qz-bar')); await page.waitForTimeout(150);
      await finishAndCheck(page, 'phone 390 ' + v, await answerAll(page));
    }
    // slips are named, empty answers need a second Finish, answers survive leaving the page
    await page.goto(BASE + '#/quizzes/11'); await settle(page);
    await page.click('[data-qz="take"][data-v="fu:11:B"]'); await page.waitForFunction(() => document.getElementById('qz-bar'));
    await page.fill('[data-q="0"][data-k="0"][data-f="0"]', '2'); await page.fill('[data-q="0"][data-k="0"][data-f="1"]', '3');
    await page.fill('[data-q="1"][data-k="0"][data-f="v"]', '−3');
    await page.goto(BASE + '#/m1'); await settle(page); await page.goto(BASE + '#/quizzes/run'); await settle(page);
    if ((await page.$eval('[data-q="1"][data-k="0"][data-f="v"]', (e) => e.value)) !== '−3') bad('a typed answer was lost after leaving the page');
    await page.click('#qz-bar [data-qz="finish"]'); await page.waitForTimeout(150);
    if (!/still empty/.test(await page.$eval('#qz-msg', (e) => e.textContent))) bad('no warning about empty answers');
    if ((await qstate(page)).finished) bad('marked although answers were empty and Finish was pressed once');
    await page.click('#qz-bar [data-qz="finish"]'); await page.waitForTimeout(300);
    const k0 = await page.$eval('#kw-0-0', (e) => e.textContent), k1 = await page.$eval('#kw-1-0', (e) => e.textContent);
    if (!/Rows come first/.test(k0)) bad('a swapped size is not named: ' + k0);
    if (!/scalar triple product itself/.test(k1)) bad('a negative volume is not named: ' + k1);
    const nk = (await qstate(page)).n;
    if ((await page.$eval('#qz-state', (e) => e.textContent)) !== 'Marked: 0 of ' + nk + ' right') bad('wrong answers scored: ' + (await page.$eval('#qz-state', (e) => e.textContent)));
    await audit(page, 'Follow-up B with slips, marked');
    // the timer running out marks everything
    if (page.clock) {
      await start(page, 'like:11', 'test', 5);
      await page.fill('[data-q="1"][data-k="0"][data-f="v"]', '7');
      await page.clock.fastForward('05:02'); await page.waitForTimeout(400);
      const t = await page.$eval('#qz-state', (e) => e.textContent).catch(() => '');
      if (!/Time is up/.test(t)) bad('the time running out does not mark the quiz: "' + t + '"');
      if (await page.$('#qz-run input.qz-in:not([readonly])')) bad('boxes still editable after the time ran out');
    }
    // scores are kept after a reload; Retake starts the same quiz; Clear asks twice
    await page.reload(); await settle(page); await page.goto(BASE + '#/quizzes'); await settle(page);
    const nh = await page.evaluate(() => LA.UI.store.quiz.hist.length), rows = await page.$$eval('#qz-hist li', (l) => l.length);
    if (nh < TPLS.length + REAL.length + 2) bad('scores not kept after a reload: ' + nh);
    if (rows !== 8) bad('the Scores list should show the newest 8 at first, shows ' + rows);
    await page.click('[data-qz="showall"]'); if ((await page.$$('#qz-hist li')).length !== nh) bad('Show all does not list every score');
    if (page.clock && !/time ran out/.test(await page.$eval('#qz-hist li', (e) => e.textContent))) bad('the newest score should say the time ran out');
    const first = await page.$eval('#qz-hist li', (e) => e.textContent);
    await page.click('#qz-hist [data-qz="retake"]'); await page.waitForFunction(() => document.getElementById('qz-bar'));
    const z = await qstate(page);
    if (!z.running || !first.startsWith(z.title)) bad('Retake did not start "' + first.slice(0, 30) + '" (got ' + z.title + ')');
    await page.goto(BASE + '#/quizzes'); await settle(page);
    await page.click('[data-qz="clear"]'); if ((await page.$$('#qz-hist li')).length === 0) bad('scores cleared on the first press');
    await page.click('[data-qz="clear"]'); if ((await page.$$('#qz-hist li')).length !== 0) bad('scores not cleared on the second press');
    // choices are kept
    await page.click('[data-qz="tpl"][data-v="mistakes"]'); await page.click('[data-qz="mode"][data-v="test"]'); await page.selectOption('[data-qz="timer"]', '30');
    await page.reload(); await settle(page);
    if ((await page.$eval('[data-qz="tpl"][aria-pressed="true"]', (b) => b.dataset.v)) !== 'mistakes' || (await page.$eval('[data-qz="timer"]', (s) => s.value)) !== '30') bad('template and timer not kept after a reload');
    if (!(await page.evaluate(() => /20 minutes/.test(document.querySelector('[data-qz="timer"] option[value="20"]').textContent)))) bad('timer options');
    // "New quiz like it" from the sheet page
    await page.goto(BASE + '#/quizzes/11'); await settle(page);
    await page.click('[data-qz="like"]'); await settle(page); await page.waitForTimeout(150);
    if ((await page.$eval('[data-qz="tpl"][aria-pressed="true"]', (b) => b.dataset.v)) !== 'like:11') bad('"New quiz like it" does not pick Like Quiz 11');
    await audit(page, 'quizzes after interactions');
    await ctx.close();
  }

  console.log('The sealed sheets: the password panel' + (PW ? ', unlocking, the key shared with the study site, Lock again' : ' (SITE_PASSWORD not set: unlocking not tested)'));
  {
    const { ctx, page } = await newPage(browser, { width: 390, height: 844 });
    await page.goto(BASE + '#/quizzes'); await settle(page);
    if (!/opens with the site password/.test(await page.$eval('#qz-sheets', (e) => e.textContent))) bad('the hub does not say the sheet is locked');
    await page.goto(BASE + '#/quizzes/11'); await settle(page);
    if (!(await page.$('#qz-unlock')) || (await page.$('#sq-0')) || (await page.$('[data-qz="take"][data-v="sheet:11"]'))) bad('a sealed sheet should show the password panel, not the sheet or its test');
    if (!(await page.$('#fu-A section')) || !(await page.$('[data-qz="take"][data-v="fu:11:B"]'))) bad('the follow-ups should stay open while the sheet is sealed');
    await page.click('#qz-unlock [type="submit"]');
    if (!/Enter the password/.test(await page.$eval('#qz-umsg', (e) => e.textContent))) bad('no message for an empty password');
    await page.fill('#qz-pw', 'not-the-password');
    await page.click('[data-qz="showpw"]');
    if ((await page.$eval('#qz-pw', (e) => e.type)) !== 'text') bad('Show does not show the password');
    await page.click('#qz-unlock [type="submit"]');
    await page.waitForFunction(() => /didn’t work/.test(document.getElementById('qz-umsg').textContent), null, { timeout: 30000 }).catch(() => bad('no message for a wrong password'));
    if (await page.$('#sq-0')) bad('a wrong password opened the sheet');
    await audit(page, 'sealed sheet, password panel');
    await page.click('[data-qz="like"]'); await settle(page); await page.click('[data-qz="new"]'); await page.waitForFunction(() => document.getElementById('qz-bar'));
    if (!/Like Quiz 11/.test(await page.$eval('#qz-bar', (e) => e.textContent))) bad('Like Quiz 11 does not work while the sheet is sealed');
    await ctx.close();
    if (PW) {
      // the password, typed in another case: open for this tab only
      const a = await newPage(browser, { width: 390, height: 844 });
      await a.page.goto(BASE + '#/quizzes/11'); await settle(a.page);
      await a.page.fill('#qz-pw', ' ' + PW.toUpperCase() + ' '); await a.page.click('#qz-unlock [type="submit"]');
      await a.page.waitForSelector('#sq-2', { timeout: 30000 }).catch(() => bad('the password did not open the sheet'));
      const keys = await a.page.evaluate(() => [localStorage.getItem('cla1-unlock-key'), sessionStorage.getItem('cla1-unlock-key')]);
      if (keys[0] !== null || keys[1] !== RAW) bad('without Remember the key should be kept for this tab only, and be the study site\'s key');
      await a.page.reload(); await settle(a.page); await a.page.waitForSelector('#sq-2', { timeout: 20000 }).catch(() => bad('the sheet locked again on a reload in the same tab'));
      await audit(a.page, 'opened sheet, every answer open');
      await a.ctx.close();
      // a device where the study site remembered its key opens the app's sheets at once
      const b = await newPage(browser, { width: 1280, height: 900 }, { unlockKey: RAW });
      await b.page.goto(BASE + '#/quizzes/11'); await settle(b.page);
      await b.page.waitForSelector('#sq-0', { timeout: 20000 }).catch(() => bad('a key remembered by the study site does not open the sheets'));
      await b.ctx.close();
      // Remember on this device, then Lock again
      const c = await newPage(browser, { width: 390, height: 844 }, { dark: true });
      await c.page.goto(BASE + '#/quizzes/11'); await settle(c.page);
      if (!(await c.page.$('#qz-unlock'))) bad('a new device should see the password panel');
      await c.page.fill('#qz-pw', PW); await c.page.check('#qz-unlock input[name="remember"]'); await c.page.click('#qz-unlock [type="submit"]');
      await c.page.waitForSelector('#sq-0', { timeout: 30000 }).catch(() => bad('the password with Remember did not open the sheet'));
      if ((await c.page.evaluate(() => localStorage.getItem('cla1-unlock-key'))) !== RAW) bad('Remember on this device did not keep the study site\'s key');
      await c.page.click('[data-qz="lockagain"]'); await c.page.waitForLoadState(); await settle(c.page);
      if (!(await c.page.$('#qz-unlock')) || (await c.page.evaluate(() => localStorage.getItem('cla1-unlock-key') || sessionStorage.getItem('cla1-unlock-key')))) bad('Lock again did not lock the sheet and forget the key');
      await audit(c.page, 'locked again');
      await c.ctx.close();
    }
  }

  console.log('The Overview: the map at 1024, 1280×800 and 1440×900, search, shortcuts, zoom and pan, deep links, phones, reduced motion');
  {
    const WANT = { m1: '#/m1', m2: '#/m2', m3: '#/m3', m4: '#/m4', m5: '#/m5', m6: '#/m6', m7: '#/m7', m8: '#/m8', m9: '#/m9', xmas: '#/exam/xmas', final: '#/exam/final',
      'lab-transform': '#/lab/transform', 'lab-rref': '#/lab/rref', 'lab-det': '#/lab/det', quizzes: '#/quizzes', practice: '#/exam' };
    const nodesOf = (page) => page.$$eval('#ov-world .mnode', (ns) => ns.map((n) => ({ id: n.dataset.node, href: n.getAttribute('href'), tag: n.tagName, label: n.getAttribute('aria-label'), badge: !!n.querySelector('.mnode-badge'), done: n.classList.contains('is-done') })));
    const scaleOf = (page) => page.$eval('#ov-canvas', (c) => +c.dataset.scale);
    const view = (page) => page.$eval('#ov-world', (w) => { const s = getComputedStyle(w); return { tx: parseFloat(s.getPropertyValue('--tx')), ty: parseFloat(s.getPropertyValue('--ty')), s: parseFloat(s.getPropertyValue('--s')) }; });
    const notInView = (page) => page.evaluate(() => {
      const cb = document.querySelector('#ov-canvas').getBoundingClientRect();
      return [...document.querySelectorAll('#ov-world .mnode')].filter((n) => { const b = n.getBoundingClientRect(); return b.left < cb.left - 0.5 || b.right > cb.right + 0.5 || b.top < cb.top - 0.5 || b.bottom > cb.bottom + 0.5; })
        .map((n) => n.dataset.node).concat(cb.bottom > innerHeight + 0.5 ? ['the canvas ends below the window'] : []);
    });
    const active = (page) => page.evaluate(() => document.activeElement && document.activeElement.id);
    const search = (page) => page.evaluate(() => {
      const q = document.querySelector('#ov-q'), l = document.querySelector('#ov-results');
      return { value: q.value, expanded: q.getAttribute('aria-expanded'), act: q.getAttribute('aria-activedescendant'), hidden: l.hidden, empty: !!l.querySelector('.ov-empty'),
        opts: [...l.querySelectorAll('[role="option"]')].map((o) => o.dataset.href), marks: l.querySelectorAll('mark').length, groups: l.querySelectorAll('[role="group"]').length,
        dim: [...document.querySelectorAll('.mnode.is-dim')].map((n) => n.dataset.node), labels: Object.fromEntries([...document.querySelectorAll('.mnode')].map((n) => [n.dataset.node, n.getAttribute('aria-label')])) };
    });
    const current = (page) => page.evaluate(() => { const a = document.querySelector('#sidebar [aria-current="page"]'); return a ? a.getAttribute('data-nav') : ''; });

    // Fit to view on first load, light and dark: every node a real link with its page, inside the canvas, the canvas inside the window
    for (const [w, h, dark] of [[1024, 768, false], [1280, 800, true], [1440, 900, false], [1280, 800, false], [1024, 768, true]]) {
      const tag = w + '×' + h + (dark ? ' dark' : '');
      const { ctx, page } = await newPage(browser, { width: w, height: h }, { dark });
      await page.goto(BASE + '#/'); await settle(page); await page.waitForTimeout(150);
      const nodes = await nodesOf(page);
      if (nodes.length !== 16) bad(tag + ': ' + nodes.length + ' nodes on the map');
      for (const n of nodes) if (n.tag !== 'A' || WANT[n.id] !== n.href) bad(tag + ': node ' + n.id + ' is <' + n.tag + '> to ' + n.href);
      const out = await notInView(page); if (out.length) bad(tag + ': not in view on first load: ' + out.join(', '));
      const st = await page.evaluate(() => ({ wide: document.querySelector('#main').classList.contains('is-wide'), zoom: getComputedStyle(document.querySelector('.ov-zoom')).display,
        names: [...document.querySelectorAll('.ov-zoom button')].map((b) => b.getAttribute('aria-label')).join('|'), ph: document.querySelector('#ov-q').placeholder, kbd: document.querySelector('.ov-kbd').textContent,
        bg: getComputedStyle(document.body).backgroundColor, node: getComputedStyle(document.querySelector('.mnode')).backgroundColor, ink: getComputedStyle(document.querySelector('.mnode-t')).color, prog: document.querySelector('#ov-progress').textContent }));
      if (!st.wide || st.zoom !== 'flex' || st.names !== 'Zoom in|Zoom out|Fit map to view') bad(tag + ': layout or zoom buttons ' + JSON.stringify(st));
      if (st.ph !== 'Type a keyword, theorem, or module (e.g., LDU, Cramer, Eigenvalues)...' || !/K \/ \//.test(st.kbd)) bad(tag + ': search box ' + st.ph + ' / ' + st.kbd);
      if (st.prog !== '0/9 modules done') bad(tag + ': progress pill says ' + st.prog);
      const look = dark ? ['rgb(8, 8, 10)', 'rgb(18, 18, 21)', 'rgb(244, 244, 245)'] : ['rgb(250, 250, 250)', 'rgb(255, 255, 255)', 'rgb(24, 24, 27)'];
      if ([st.bg, st.node, st.ink].join() !== look.join()) bad(tag + ': theme colours ' + [st.bg, st.node, st.ink].join(' / '));
      // each column's heading (its block, dates, name and what it covers) ends above the nodes of its column
      const heads = await page.evaluate(() => [...document.querySelectorAll('.ov-stage-h')].filter((h) => getComputedStyle(h).display !== 'none').map((h) => {
        const b = h.getBoundingClientRect(), below = [...document.querySelectorAll('#ov-world .mnode')].map((n) => n.getBoundingClientRect()).filter((r) => r.right > b.left && r.left < b.right && r.top >= b.top);
        return { id: h.closest('.ov-stage').dataset.stage, gap: Math.min(...below.map((r) => r.top)) - b.bottom, what: (h.querySelector('.ov-col-d') || {}).textContent || '' };
      }));
      for (const x of heads) if (!(x.gap >= 2)) bad(tag + ': the heading of ' + x.id + ' runs into its nodes (' + x.gap + ' px)');
      if (heads.filter((x) => x.what).length !== 4) bad(tag + ': ' + heads.filter((x) => x.what).length + ' block headings say what the block covers, not 4');
      await audit(page, tag + ' overview');
      await ctx.close();
    }

    const { ctx, page } = await newPage(browser, { width: 1280, height: 800 });
    await page.goto(BASE + '#/'); await settle(page); await page.waitForTimeout(150);
    // ⌘K / Ctrl+K and / focus the search; / still types into the search box itself and into any other box
    for (const k of ['Control+k', 'Meta+k', '/']) {
      await page.evaluate(() => document.activeElement && document.activeElement.blur());
      await page.keyboard.press(k);
      if ((await active(page)) !== 'ov-q' || (await page.$eval('#ov-q', (q) => q.value)) !== '') bad(k + ' does not focus the search');
    }
    await page.keyboard.type('a/b');
    if ((await page.$eval('#ov-q', (q) => q.value)) !== 'a/b') bad('/ cannot be typed into the search box');
    await page.fill('#ov-q', '');
    await page.evaluate(() => { const i = document.createElement('input'); i.id = 'other-box'; document.querySelector('.ov-after').prepend(i); i.focus(); });
    await page.keyboard.type('x/y');
    if ((await page.$eval('#other-box', (i) => i.value)) !== 'x/y' || (await active(page)) !== 'other-box') bad('/ was taken from another input');
    await page.evaluate(() => document.getElementById('other-box').remove());
    const prevented = (key, ctrl) => page.evaluate(([key, ctrl]) => { document.activeElement && document.activeElement.blur(); const e = new KeyboardEvent('keydown', { key, ctrlKey: ctrl, bubbles: true, cancelable: true }); document.body.dispatchEvent(e); const p = e.defaultPrevented; document.activeElement && document.activeElement.blur(); return p; }, [key, ctrl]);
    if (!(await prevented('/', false)) || !(await prevented('k', true))) bad('the Overview does not handle / and Ctrl+K');
    if (await prevented('j', true)) bad('Ctrl+J should be left to the browser');

    // Search: a title match, the results list (combobox), keyboard navigation, the dimming, Enter, Back
    await page.click('#ov-q'); await page.keyboard.type('LDU'); await page.waitForTimeout(100);
    let s = await search(page);
    if (s.expanded !== 'true' || s.hidden || s.opts[0] !== '#/m7' || s.act !== 'ov-opt-0' || !s.marks || s.groups !== 2) bad('search "LDU": ' + JSON.stringify({ ...s, labels: 0 }));
    if (s.dim.length !== 15 || s.dim.includes('m7') || !/, not a match$/.test(s.labels.m5) || !/, matches the search$/.test(s.labels.m7)) bad('search "LDU" dims the wrong nodes: ' + s.dim.join());
    const roles = await page.evaluate(() => { const q = document.querySelector('#ov-q'); return [q.getAttribute('role'), q.getAttribute('aria-controls'), document.getElementById(q.getAttribute('aria-controls')).getAttribute('role')].join(); });
    if (roles !== 'combobox,ov-results,listbox') bad('combobox roles: ' + roles);
    const n = s.opts.length;
    for (const [key, want] of [['ArrowDown', 1], ['ArrowUp', 0], ['ArrowUp', n - 1], ['ArrowDown', 0], ['ArrowDown', 1]]) {
      await page.keyboard.press(key);
      const a = await page.evaluate(() => [document.querySelector('#ov-q').getAttribute('aria-activedescendant'), document.querySelector('#ov-results [aria-selected="true"]').id]);
      if (a[0] !== 'ov-opt-' + want || a[1] !== a[0]) bad('after ' + key + ' the active result is ' + a.join(' / ') + ', not ov-opt-' + want);
    }
    const second = s.opts[1];
    await page.keyboard.press('Enter'); await settle(page); await page.waitForTimeout(900);
    if ((await page.evaluate(() => location.hash)) !== second) bad('Enter did not open the active result ' + second);
    if ((await current(page)) !== '#/m7') bad('a deep link into Module 7 does not mark it in the sidebar');
    await page.goBack(); await settle(page);
    s = await search(page);
    if ((await page.evaluate(() => location.hash)) !== '#/' || s.value !== '' || s.dim.length) bad('Back from a result does not return to a clear Overview');

    // A content result on a question type that isn't the one shown: it shows in the one-box view, scrolls into view and pulses
    await page.click('#ov-q'); await page.keyboard.type('Cramer'); await page.waitForTimeout(100);
    s = await search(page);
    if (!s.opts.includes('#/m5/m5-type-7') || !s.opts.includes('#/m5/m5-rule-9') || s.opts[0] !== '#/m5') bad('search "Cramer": ' + s.opts.join(' '));
    await page.click('#ov-results [data-href="#/m5/m5-type-7"]');
    await page.waitForFunction(() => location.hash === '#/m5/m5-type-7' && document.getElementById('m5-type-7')); await page.waitForTimeout(150);
    let d = await page.$eval('#m5-type-7', (el) => ({ shown: el.classList.contains('is-cur') && !!el.offsetParent, only: [...el.parentElement.children].filter((b) => b.offsetParent).length,
      tab: (document.querySelector('[role="tab"][aria-controls="m5-type-7"]') || { getAttribute: () => '' }).getAttribute('aria-selected'), pulse: el.classList.contains('la-pulse'), anim: getComputedStyle(el).animationName, first: !el.parentElement.querySelector('.type-box').isSameNode(el) }));
    if (!d.shown || d.only !== 1 || d.tab !== 'true' || !d.pulse || d.anim !== 'la-pulse' || !d.first) bad('the Cramer question type did not show with a pulse: ' + JSON.stringify(d));
    await stillScroll(page);
    d = await page.$eval('#m5-type-7', (el) => { const b = el.getBoundingClientRect(); return { top: Math.round(b.top), focus: document.activeElement === el, y: Math.round(scrollY) }; });
    if (d.top < 0 || d.top > 200 || !d.focus || d.y < 300) bad('the result did not land on its card: ' + JSON.stringify(d));
    if ((await current(page)) !== '#/m5') bad('#/m5/m5-type-7 does not mark Module 5');
    await page.waitForTimeout(1500);
    if (await page.$eval('#m5-type-7', (el) => el.classList.contains('la-pulse'))) bad('the pulse does not end');
    await page.goBack(); await settle(page);
    if (!(await page.$('#ov-canvas'))) bad('Back from a deep link does not return to the Overview');

    // The empty state; Esc clears the search, closes the list and stops there (the drawer never sees it)
    await page.click('#ov-q'); await page.keyboard.type('zzzz'); await page.waitForTimeout(100);
    s = await search(page);
    if (!s.empty || s.opts.length || s.dim.length !== 16 || s.expanded !== 'true') bad('no empty state for "zzzz": ' + JSON.stringify({ ...s, labels: 0 }));
    await page.evaluate(() => { window.__esc = 0; document.addEventListener('keydown', (e) => { if (e.key === 'Escape') window.__esc++; }); });
    await page.keyboard.press('Escape');
    s = await search(page);
    if (s.value || !s.hidden || s.expanded !== 'false' || s.dim.length || (await page.evaluate(() => window.__esc))) bad('Esc in the search: ' + JSON.stringify({ ...s, labels: 0, esc: await page.evaluate(() => window.__esc) }));

    // Hover a node: its wires and its neighbours light up
    await page.hover('.mnode[data-node="m5"]'); await page.waitForTimeout(100);
    const hot = await page.evaluate(() => ({ wires: [...document.querySelectorAll('.ov-wire.is-hot')].map((w) => w.dataset.a + '-' + w.dataset.b).sort().join(), rel: [...document.querySelectorAll('.mnode.is-rel')].map((x) => x.dataset.node).sort().join() }));
    if (hot.wires !== 'lab-det-m5,m4-m5,m5-m6' || hot.rel !== 'lab-det,m4,m6') bad('hovering Module 5 lights ' + JSON.stringify(hot));
    await page.mouse.move(5, 5);

    // Zoom: the buttons, reset to fit; Ctrl+wheel zooms around the pointer; a plain wheel scrolls the page
    const s0 = await scaleOf(page);
    await page.click('[data-zoom="in"]'); const s1 = await scaleOf(page);
    await page.click('[data-zoom="out"]'); const s2 = await scaleOf(page);
    await page.click('[data-zoom="in"]'); await page.click('[data-zoom="in"]'); await page.click('[data-zoom="fit"]'); const s3 = await scaleOf(page);
    if (Math.abs(s1 / s0 - 1.25) > 0.01 || Math.abs(s2 - s0) > 0.001 || Math.abs(s3 - s0) > 0.001) bad('zoom buttons: ' + [s0, s1, s2, s3].join(' → '));
    await page.waitForTimeout(600);
    const cb = await page.$eval('#ov-canvas', (c) => { const b = c.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height }; });
    const px = cb.x + cb.w * 0.6, py = cb.y + cb.h * 0.55;
    let v0 = await view(page);
    const wx = (px - cb.x - v0.tx) / v0.s, wy = (py - cb.y - v0.ty) / v0.s;
    await page.mouse.move(px, py);
    await page.keyboard.down('Control'); await page.mouse.wheel(0, -200); await page.keyboard.up('Control'); await page.waitForTimeout(200);
    let v1 = await view(page);
    if (!(v1.s > v0.s * 1.2) || (await page.evaluate(() => scrollY)) !== 0) bad('Ctrl+wheel: scale ' + v0.s + ' → ' + v1.s);
    if (Math.abs((px - cb.x - v1.tx) / v1.s - wx) > 1 || Math.abs((py - cb.y - v1.ty) / v1.s - wy) > 1) bad('Ctrl+wheel does not zoom around the pointer');
    await page.click('[data-zoom="fit"]'); await page.waitForTimeout(600);
    await page.mouse.move(px, py); await page.mouse.wheel(0, 300); await page.waitForTimeout(400);
    if (Math.abs((await scaleOf(page)) - s0) > 0.001 || (await page.evaluate(() => scrollY)) < 100) bad('a plain wheel over the map should scroll the page, not zoom it');
    await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(100);

    // Pan: drag the empty background; a drag that starts on a node does not pan; a click on a node opens its page
    const spot = await page.evaluate(() => { // an empty point of the canvas
      const cv = document.querySelector('#ov-canvas'), b = cv.getBoundingClientRect();
      for (let y = b.bottom - 20; y > b.top + 80; y -= 15) for (let x = b.right - 20; x > b.left + 150; x -= 15) {
        const el = document.elementFromPoint(x, y);
        if (el && (el === cv || el.id === 'ov-world' || el.closest('.ov-wires')) && !el.closest('.mnode, .ov-top, .ov-zoom')) return { x, y };
      }
      return null;
    });
    if (!spot) bad('no empty point to drag on the map');
    else {
      v0 = await view(page);
      await page.mouse.move(spot.x, spot.y); await page.mouse.down(); await page.mouse.move(spot.x - 120, spot.y - 40, { steps: 8 }); await page.mouse.up();
      v1 = await view(page);
      if (Math.abs(v1.tx - v0.tx + 120) > 2 || Math.abs(v1.ty - v0.ty + 40) > 2 || v1.s !== v0.s || (await page.evaluate(() => location.hash)) !== '#/') bad('pan: ' + JSON.stringify([v0, v1]));
      if (await page.evaluate(() => getSelection().toString())) bad('panning selected text');
    }
    await page.click('[data-zoom="fit"]'); await page.waitForTimeout(600);
    v0 = await view(page);
    const nb = await page.$eval('.mnode[data-node="m9"]', (e) => { const b = e.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; });
    await page.mouse.move(nb.x, nb.y); await page.mouse.down(); await page.mouse.move(nb.x - 60, nb.y - 30, { steps: 6 }); await page.mouse.up();
    v1 = await view(page);
    if (v1.tx !== v0.tx || v1.ty !== v0.ty) bad('a drag that starts on a node panned the map');
    await page.evaluate(() => { if (location.hash !== '#/') location.hash = '#/'; }); await settle(page); await page.waitForTimeout(200);
    await page.click('.mnode[data-node="m6"]'); await settle(page);
    if ((await page.evaluate(() => location.hash)) !== '#/m6') bad('a click on a node does not open its page');
    // the shortcuts belong to the Overview only
    if ((await prevented('/', false)) || (await prevented('k', true))) bad('/ or Ctrl+K are still taken on a module page');

    // Completion: a check badge and ", done" on the node, kept after a reload; exams and tools are never marked
    await page.goto(BASE + '#/m5'); await settle(page);
    await page.click('[data-action="toggle-done"][data-mod="m5"]');
    await page.goto(BASE + '#/'); await settle(page);
    for (const round of ['after marking', 'after a reload']) {
      const ns = await nodesOf(page), m5 = ns.find((x) => x.id === 'm5');
      if (!m5.badge || !m5.done || m5.label !== 'Module 5, Determinants, done') bad('Module 5 ' + round + ': ' + JSON.stringify(m5));
      if (ns.filter((x) => x.badge || x.done).length !== 1) bad('other nodes marked ' + round);
      if ((await page.$eval('#ov-progress', (e) => e.textContent)) !== '1/9 modules done') bad('progress pill ' + round);
      if (round === 'after marking') { await page.reload(); await settle(page); }
    }
    const look5 = await page.$eval('.mnode[data-node="m5"] .mnode-badge', (b) => { const r = b.getBoundingClientRect(), s = getComputedStyle(b); return { w: r.width / +document.querySelector('#ov-canvas').dataset.scale, bg: s.backgroundColor }; });
    if (Math.abs(look5.w - 14) > 0.5 || look5.bg !== 'rgb(79, 70, 229)') bad('the check badge: ' + JSON.stringify(look5));
    await page.goto(BASE + '#/m5'); await settle(page); await page.click('[data-action="toggle-done"][data-mod="m5"]');

    // The exam nodes choose the exam page's mode; #/exam still works
    for (const [h, m] of [['#/exam/final', 'final'], ['#/exam/xmas', 'xmas'], ['#/exam', 'xmas']]) {
      await page.goto(BASE + h); await settle(page);
      const got = await page.$eval('[data-ex="mode"][aria-pressed="true"]', (b) => b.dataset.m).catch(() => '');
      if (got !== m) bad(h + ' opens the exam page in mode "' + got + '"');
      if ((await current(page)) !== '#/exam') bad(h + ' does not mark Exam-style practice in the sidebar');
    }
    // A deep link opened directly: the module renders, the card is marked, the page has scrolled to it
    await page.goto(BASE + '#/m5/m5-rule-3'); await settle(page); await page.waitForTimeout(200); await stillScroll(page);
    d = await page.$eval('#m5-rule-3', (el) => { const b = el.getBoundingClientRect(); return { top: Math.round(b.top), target: el.classList.contains('la-target') }; });
    if (!d.target || d.top < 0 || d.top > 200 || (await current(page)) !== '#/m5') bad('#/m5/m5-rule-3: ' + JSON.stringify(d));
    await audit(page, 'Overview interactions');
    await ctx.close();

    // Phones: the stages stacked, two columns, an exam a full row; no wires, zoom or transform; no sideways scroll; 44 px targets
    for (const [w, h, dark] of [[390, 844, false], [390, 844, true], [360, 760, false]]) {
      const tag = 'phone ' + w + (dark ? ' dark' : '');
      const p = await newPage(browser, { width: w, height: h }, { dark });
      await p.page.goto(BASE + '#/'); await settle(p.page); await p.page.waitForTimeout(150);
      const st = await p.page.evaluate(() => {
        const disp = (sel) => getComputedStyle(document.querySelector(sel)).display, grid = document.querySelector('.ov-grid').getBoundingClientRect();
        const xm = document.querySelector('[data-node="xmas"]').getBoundingClientRect(), m1 = document.querySelector('[data-node="m1"]').getBoundingClientRect();
        return { zoom: disp('.ov-zoom'), wires: disp('.ov-wires'), tf: getComputedStyle(document.querySelector('#ov-world')).transform, cols: getComputedStyle(document.querySelector('.ov-grid')).gridTemplateColumns.split(' ').length,
          xmasFull: Math.abs(xm.width - document.querySelector('[data-node="xmas"]').closest('.ov-grid').getBoundingClientRect().width) < 1, half: m1.width < grid.width * 0.6,
          minH: Math.min(...[...document.querySelectorAll('.mnode')].map((n) => n.getBoundingClientRect().height)), searchH: document.querySelector('.ov-search').getBoundingClientRect().height,
          stages: document.querySelectorAll('.ov-stage').length, heads: [...document.querySelectorAll('.ov-stage-h')].filter((x) => getComputedStyle(x).display !== 'none').length,
          whats: [...document.querySelectorAll('.ov-col-d')].filter((x) => x.getBoundingClientRect().height > 0).length, wide: document.documentElement.scrollWidth - innerWidth };
      });
      if (st.zoom !== 'none' || st.wires !== 'none' || st.tf !== 'none' || st.cols !== 2 || !st.xmasFull || !st.half || st.stages !== 6 || st.heads !== 6 || st.whats !== 4) bad(tag + ': stacked layout ' + JSON.stringify(st));
      if (st.minH < 44 || st.searchH < 44 || st.wide > 0) bad(tag + ': targets or width ' + JSON.stringify(st));
      await p.page.click('#ov-q'); await p.page.keyboard.type('Hermitian'); await p.page.waitForTimeout(100);
      s = await search(p.page);
      if (s.opts[0] !== '#/m2' || s.hidden) bad(tag + ': search "Hermitian": ' + s.opts.join(' '));
      await p.page.keyboard.press('Escape');
      const dr = await p.page.evaluate(() => [document.getElementById('sidebar').classList.contains('-translate-x-full'), document.getElementById('menu-btn').getAttribute('aria-expanded'), document.querySelector('#ov-q').value]);
      if (!dr[0] || dr[1] !== 'false' || dr[2]) bad(tag + ': Esc in the search changed the drawer or kept the query: ' + dr);
      await p.page.click('.mnode[data-node="xmas"]'); await settle(p.page);
      if ((await p.page.evaluate(() => location.hash)) !== '#/exam/xmas') bad(tag + ': tapping the Christmas exam');
      await audit(p.page, tag + ' overview');
      await p.ctx.close();
    }

    // Reduced motion: no lifts, no animated zoom, no pulse (a still highlighted border), no smooth scroll
    {
      const p = await newPage(browser, { width: 1280, height: 800 }, { reduce: true });
      await p.page.goto(BASE + '#/'); await settle(p.page); await p.page.waitForTimeout(100);
      await p.page.hover('.mnode[data-node="m2"]'); await p.page.waitForTimeout(80);
      const rm = await p.page.evaluate(() => ({ lift: getComputedStyle(document.querySelector('.mnode[data-node="m2"]')).transform, world: getComputedStyle(document.querySelector('#ov-world')).transitionDuration }));
      await p.page.click('[data-zoom="in"]');
      const rz = await p.page.evaluate(() => ({ cls: document.querySelector('#ov-world').classList.contains('is-anim'), dur: getComputedStyle(document.querySelector('#ov-world')).transitionDuration }));
      if (rm.lift !== 'none' || rz.dur !== '0s') bad('reduced motion: nodes lift or the zoom glides ' + JSON.stringify([rm, rz]));
      await p.page.goto(BASE + '#/m5/m5-type-3'); await settle(p.page);
      const rp = await p.page.$eval('#m5-type-3', (el) => { const s = getComputedStyle(el), b = el.getBoundingClientRect(); return { anim: s.animationName, border: s.borderTopColor, top: Math.round(b.top), open: el.classList.contains('is-cur') && !!el.offsetParent }; });
      if (rp.anim !== 'none' || rp.border !== 'rgba(79, 70, 229, 0.55)' || rp.top < 0 || rp.top > 200 || !rp.open) bad('reduced motion deep link: ' + JSON.stringify(rp));
      for (const e of p.page.errors.splice(0)) bad('reduced motion: ' + e);
      await p.ctx.close();
    }
  }

  console.log('Module pages with the 80/20 layer: their sections, the sticky section nav, deep links to Core, Shortcuts and Checks, phones, reduced motion, print');
  {
    const probe = await newPage(browser, { width: 1280, height: 800 });
    await probe.page.goto(BASE + '#/'); await settle(probe.page);
    const LAYERS = await probe.page.evaluate(() => Object.keys(LA.CONTENT).filter((k) => /^m\d$/.test(k) && (LA.CONTENT[k].core || LA.CONTENT[k].checks))
      .map((k) => { const c = LA.CONTENT[k]; return { id: k, core: (c.core || []).length, shortcuts: (c.shortcuts || []).length, checks: c.checks.length, types: c.types.length }; }));
    await probe.ctx.close();
    if (!LAYERS.some((l) => l.id === 'm5')) bad('Module 5 has no 80/20 layer');
    const NAVOF = (L) => [L.core && 'Core 20%', L.shortcuts && 'Shortcuts', 'Checks', 'Rules', 'Question types', 'Worked example', 'Practice'].filter(Boolean).join('|');
    const navState = (page) => page.evaluate(() => {
      const nav = document.querySelector('.secnav'), strip = nav.querySelector('.secnav-in'), cur = [...nav.querySelectorAll('a[aria-current="true"]')];
      return { cur: cur.map((a) => a.dataset.sec).join(','), top: Math.round(nav.getBoundingClientRect().top), bottom: Math.round(nav.getBoundingClientRect().bottom),
        pos: getComputedStyle(nav).position, inView: cur.length === 1 && (() => { const a = cur[0].getBoundingClientRect(), s = strip.getBoundingClientRect(); return a.left >= s.left - 1 && a.right <= s.right + 1; })() };
    });
    const topOf = (page, id) => page.evaluate((i) => Math.round(document.getElementById(i).getBoundingClientRect().top), id);
    const still = stillScroll;
    for (const L of LAYERS) for (const [w, h, dark] of [[1280, 800, false], [390, 844, true], [360, 760, false]]) {
      const tag = L.id + ' at ' + w + (dark ? ' dark' : '');
      const { ctx, page } = await newPage(browser, { width: w, height: h }, { dark });
      await page.goto(BASE + '#/' + L.id); await settle(page); await page.waitForTimeout(150);
      // the sections, in order, with every item at its own anchor
      const st = await page.evaluate((mid) => {
        const order = ['core', 'shortcuts', 'checks', 'big', 'rules', 'types', 'worked', 'practice'].map((id) => document.getElementById(id)).filter(Boolean);
        const ids = (pre) => [...document.querySelectorAll('[id^="' + mid + '-' + pre + '-"]')].map((e) => e.id);
        return { all: order.every(Boolean), inOrder: order.every((el, i) => !i || (order[i - 1] && (order[i - 1].compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING))),
          nav: [...document.querySelectorAll('.secnav a')].map((a) => a.textContent).join('|'), hrefs: [...document.querySelectorAll('.secnav a')].every((a) => a.getAttribute('href') === '#/' + mid + '/' + a.dataset.sec),
          core: ids('core'), short: ids('short'), check: ids('check'), flow: [...document.querySelectorAll('#types .type-box')].map((d) => [...d.querySelectorAll('.flow-step > .mlbl')].map((x) => x.textContent).join('>')),
          links: [...document.querySelectorAll('.core-go')].map((a) => a.dataset.goto).filter((g) => !document.getElementById(g)), full: !!document.getElementById('full') };
      }, L.id);
      const wantSecs = ['core', 'shortcuts', 'checks'].filter((x) => (x === 'core' ? L.core : x === 'shortcuts' ? L.shortcuts : L.checks));
      const have = await page.evaluate(() => ['core', 'shortcuts', 'checks'].filter((x) => document.getElementById(x)));
      if (!st.all || !st.inOrder || !st.full || have.join() !== wantSecs.join()) bad(tag + ': the sections are missing or out of order ' + JSON.stringify([st, have]));
      if (st.nav !== NAVOF(L) || !st.hrefs) bad(tag + ': section nav ' + st.nav);
      const want = (pre, n) => Array.from({ length: n }, (_, i) => L.id + '-' + pre + '-' + (i + 1)).join();
      if (st.core.join() !== want('core', L.core) || st.short.join() !== want('short', L.shortcuts) || st.check.join() !== want('check', L.checks)) bad(tag + ': item anchors ' + JSON.stringify([st.core, st.short, st.check]));
      if (st.flow.length !== L.types || st.flow.some((f) => f !== 'Method>Trick>Check>Common slip')) bad(tag + ': question types are not laid out Method → Trick → Check → Common slip: ' + st.flow.join(' / '));
      if (st.links.length) bad(tag + ': Core links to nothing: ' + st.links.join(', '));
      // the nav: sticky below the top bar; a click scrolls to its section, marks it, keeps the address
      let n = await navState(page);
      if (n.pos !== 'sticky') bad(tag + ': the section nav is not sticky');
      for (const sec of ['types', 'checks', 'worked', L.core ? 'core' : 'checks']) {
        await page.click('.secnav a[data-sec="' + sec + '"]'); await still(page); await page.waitForTimeout(250);
        n = await navState(page);
        const t = await topOf(page, sec), hash = await page.evaluate(() => location.hash);
        if (n.cur !== sec || !n.inView) bad(tag + ': after clicking ' + sec + ' the nav marks "' + n.cur + '"' + (n.inView ? '' : ' (its link is scrolled out of the strip)'));
        if (t < n.bottom - 2 || t > n.bottom + 40) bad(tag + ': ' + sec + ' lands at ' + t + ', the nav ends at ' + n.bottom);
        if (n.top !== (w < 1024 ? 56 : 0)) bad(tag + ': the nav sits at ' + n.top + ' while scrolled');
        if (hash !== '#/' + L.id) bad(tag + ': a nav click changed the address to ' + hash);
      }
      // scrolling marks the section on screen; the end of the page marks the last one
      await page.evaluate(() => { const el = document.getElementById('rules'), nb = document.querySelector('.secnav').getBoundingClientRect().bottom; window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - nb - 8); }); await page.waitForTimeout(250);
      if ((await navState(page)).cur !== 'rules') bad(tag + ': scrolling the rules up to the nav marks "' + (await navState(page)).cur + '"');
      await page.evaluate(() => { const el = document.getElementById('rules'), nb = document.querySelector('.secnav').getBoundingClientRect().bottom; window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - nb - 200); }); await page.waitForTimeout(250);
      if ((await navState(page)).cur !== 'checks') bad(tag + ': above the rules (the big idea) the nav should still mark Checks, marks "' + (await navState(page)).cur + '"');
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); await page.waitForTimeout(250);
      n = await navState(page);
      if (n.cur !== 'practice' || !n.inView) bad(tag + ': the end of the page marks "' + n.cur + '"');
      await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(250);
      if (!['', L.core ? 'core' : L.shortcuts ? 'shortcuts' : 'checks'].includes((await navState(page)).cur)) bad(tag + ': the top of the page marks "' + (await navState(page)).cur + '"');
      // a Core item's link opens its target in place: no new page, a question type shows in the one-box view (another one showed before), the pulse; the card's panel stays shut
      if (L.core) {
      const goto = await page.$eval('#' + L.id + '-core-1 .core-go', (a) => a.dataset.goto);
      await page.evaluate((g) => { const d = document.getElementById(g); if (d && d.classList.contains('type-box')) { const t = [...d.closest('[data-tview]').querySelectorAll('[data-ttab]')].find((x) => x.getAttribute('aria-controls') !== g); if (t) t.click(); } }, goto);
      const hist = await page.evaluate(() => history.length);
      await page.click('#' + L.id + '-core-1 .core-go'); await still(page); await page.waitForTimeout(150);
      const g = await page.evaluate((id) => { const el = document.getElementById(id), b = el.getBoundingClientRect(), rd = document.getElementById('la-reader');
        return { open: !el.classList.contains('type-box') || (el.classList.contains('is-cur') && !!el.offsetParent), pulse: el.classList.contains('la-target'), top: Math.round(b.top), hash: location.hash, hist: history.length, panel: !!rd && !rd.hidden }; }, goto);
      if (!g.open || !g.pulse || g.top < 0 || g.top > 220 || g.hash !== '#/' + L.id || g.hist !== hist || g.panel) bad(tag + ': the Core link to ' + goto + ': ' + JSON.stringify(g));
      }
      // Expand all lists every question type open (its label turns to Collapse all, the tabs and < > go); Collapse all goes back to one box
      const ea = () => page.evaluate(() => { const b = document.querySelector('#types [data-action="expand-all"]'), boxes = [...document.querySelectorAll('#types .type-box')];
        return { label: b.textContent.trim(), pressed: b.getAttribute('aria-pressed'), shown: boxes.filter((x) => x.offsetParent).length, n: boxes.length, tabs: getComputedStyle(document.querySelector('#types .tview-tabs')).display,
          nav: [...document.querySelectorAll('#types .tview-nav')].filter((x) => getComputedStyle(x).display !== 'none').length, panels: boxes.filter((x) => x.getAttribute('role') === 'tabpanel').length }; });
      let e0 = await ea();
      if (e0.label !== 'Expand all' || e0.pressed !== 'false' || e0.shown !== 1 || e0.tabs === 'none' || e0.panels !== e0.n) bad(tag + ': the question types before Expand all ' + JSON.stringify(e0));
      await page.click('#types [data-action="expand-all"]'); await page.waitForTimeout(150);
      e0 = await ea();
      if (e0.label !== 'Collapse all' || e0.pressed !== 'true' || e0.shown !== e0.n || e0.tabs !== 'none' || e0.nav || e0.panels) bad(tag + ': Expand all ' + JSON.stringify(e0));
      await page.click('#types [data-action="expand-all"]'); await page.waitForTimeout(150);
      e0 = await ea();
      if (e0.label !== 'Expand all' || e0.pressed !== 'false' || e0.shown !== 1 || e0.tabs === 'none' || e0.panels !== e0.n) bad(tag + ': Collapse all ' + JSON.stringify(e0));
      await audit(page, tag);
      await ctx.close();
    }
    // deep links straight to the new anchors (and to the last question type, a rule) land on them with the pulse
    for (const L of LAYERS) for (const [w, h] of [[1280, 800], [390, 844]]) {
      const { ctx, page } = await newPage(browser, { width: w, height: h });
      for (const a of [L.core && L.id + '-core-2', L.shortcuts && L.id + '-short-' + L.shortcuts, L.id + '-check-1', L.id + '-type-' + L.types, L.id + '-rule-2', 'checks'].filter(Boolean)) {
        await page.goto(BASE + '#/' + L.id + '/' + a); await settle(page); await page.waitForTimeout(100); await still(page);
        const d = await page.evaluate((id) => { const el = document.getElementById(id), b = el.getBoundingClientRect(), nav = document.querySelector('.secnav').getBoundingClientRect();
          return { target: el.classList.contains('la-target'), open: !el.classList.contains('type-box') || (el.classList.contains('is-cur') && !!el.offsetParent), top: Math.round(b.top), below: b.top >= nav.bottom - 2, cur: (document.querySelector('#sidebar [aria-current="page"]') || {}).dataset }; }, a);
        if (!d.target || !d.open || d.top > 220 || !d.below) bad('#/' + L.id + '/' + a + ' at ' + w + ': ' + JSON.stringify(d));
      }
      await audit(page, L.id + ' deep links at ' + w);
      await ctx.close();
    }
    // the Overview's search finds a shortcut and lands on it
    {
      const { ctx, page } = await newPage(browser, { width: 1280, height: 800 });
      await page.goto(BASE + '#/'); await settle(page);
      await page.click('#ov-q'); await page.keyboard.type('Sarrus'); await page.waitForTimeout(150);
      const opt = await page.$('#ov-results [data-href="#/m5/m5-short-1"]');
      if (!opt) bad('search "Sarrus" does not list the Sarrus shortcut');
      else {
        await opt.click(); await page.waitForTimeout(100); await still(page);
        const d = await page.evaluate(() => ({ hash: location.hash, pulse: document.getElementById('m5-short-1').classList.contains('la-target'), top: Math.round(document.getElementById('m5-short-1').getBoundingClientRect().top) }));
        if (d.hash !== '#/m5/m5-short-1' || !d.pulse || d.top < 0 || d.top > 220) bad('the Sarrus search result: ' + JSON.stringify(d));
      }
      await audit(page, 'search to a shortcut');
      await ctx.close();
    }
    // reduced motion: a nav click jumps at once; print leaves the nav out
    {
      const { ctx, page } = await newPage(browser, { width: 390, height: 844 }, { reduce: true });
      await page.goto(BASE + '#/m5'); await settle(page);
      await page.click('.secnav a[data-sec="worked"]'); await page.waitForTimeout(60);
      const t = await topOf(page, 'worked'), n = await navState(page);
      if (t < n.bottom - 2 || t > n.bottom + 40 || n.cur !== 'worked') bad('reduced motion: the nav click does not jump at once: ' + t + ' / ' + JSON.stringify(n));
      const tr = await page.$eval('.secnav a', (a) => getComputedStyle(a).transitionDuration);
      if (tr !== '0s') bad('reduced motion: the nav links still animate (' + tr + ')');
      await page.emulateMedia({ media: 'print' });
      if ((await page.$eval('.secnav', (e) => getComputedStyle(e).display)) !== 'none') bad('print: the section nav is printed');
      if ((await page.$eval('#core', (e) => getComputedStyle(e).display)) === 'none') bad('print: Core 20% is not printed');
      await page.emulateMedia({ media: 'screen' });
      await ctx.close();
    }
  }

  console.log('Card panels and the one-box question types: a card opens in a panel (its tabs, the keys, Esc, the back gesture, outside, X, the focus, Core links), the question types one at a time, the hover rule, the column rule, the Home Screen app, print');
  {
    // The panel's state: what it shows, its tabs, where the focus is, the page behind it, its box
    const RD = () => {
      const el = document.getElementById('la-reader'), root = document.documentElement, behind = document.getElementById('main').parentElement;
      if (!el || el.hidden) return { open: false, cls: root.classList.contains('reader-open'), inert: !!behind.inert, state: !!(history.state && history.state.laReader), hash: location.hash, sr: history.scrollRestoration };
      const box = el.querySelector('.reader-box'), body = el.querySelector('.reader-body'), strip = el.querySelector('.reader-tabs'), tabs = [...el.querySelectorAll('[data-rtab]')], x = el.querySelector('.reader-x');
      const sel = tabs.findIndex((t) => t.getAttribute('aria-selected') === 'true'), b = box.getBoundingClientRect(), s = strip.getBoundingClientRect(), a = tabs[sel] && tabs[sel].getBoundingClientRect(), ae = document.activeElement;
      return { open: true, role: box.getAttribute('role'), modal: box.getAttribute('aria-modal'), title: ((document.getElementById(box.getAttribute('aria-labelledby')) || {}).textContent || '').trim(),
        n: tabs.length, sel, stops: tabs.filter((t) => t.tabIndex === 0).length, label: strip.getAttribute('aria-label'), panel: body.getAttribute('aria-labelledby') === 'rtab-' + sel,
        focus: !el.contains(ae) ? 'outside: ' + (ae && ae.tagName) : ae === body ? 'body' : ae.dataset.rtab != null ? 'tab' + ae.dataset.rtab : String(ae.className),
        inert: [document.getElementById('topbar'), document.getElementById('sidebar'), behind].filter(Boolean).every((e) => e.inert), cls: root.classList.contains('reader-open'),
        state: !!(history.state && history.state.laReader), hash: location.hash, sr: history.scrollRestoration,
        box: { l: Math.round(b.left), r: Math.round(b.right), t: Math.round(b.top), b: Math.round(b.bottom), w: Math.round(b.width), h: Math.round(b.height) }, head: Math.round(el.querySelector('.reader-head').getBoundingClientRect().top),
        vw: innerWidth, vh: innerHeight, wide: root.scrollWidth > innerWidth + 1 || body.scrollWidth > body.clientWidth + 1,
        inView: !!a && a.left >= s.left - 1 && a.right <= s.right + 1, scrolls: strip.scrollWidth > strip.clientWidth + 1,
        targets: Math.round(Math.min(...tabs.map((t) => t.getBoundingClientRect().height), x.getBoundingClientRect().height, x.getBoundingClientRect().width)) };
    };
    // The panel shows the card's own content (formulas aside: a formula may be stacked again for the panel's width), bigger
    const SAME = (secId) => {
      const plain = (root) => { const c = root.cloneNode(true); c.querySelectorAll('.katex').forEach((k) => k.replaceWith('§')); return c.textContent.replace(/\s+/g, ' ').trim(); };
      const el = document.getElementById('la-reader'), sel = [...el.querySelectorAll('[data-rtab]')].findIndex((t) => t.getAttribute('aria-selected') === 'true');
      const card = document.querySelectorAll('#' + secId + ' [data-card]')[sel], k1 = el.querySelector('.reader-doc .katex'), k0 = card.querySelector('.katex');
      return { same: plain(el.querySelector('.reader-doc')) === plain(card), title: card.querySelector('.ccard-btn').textContent.trim(), grow: k0 && k1 ? +(k1.getBoundingClientRect().width / k0.getBoundingClientRect().width).toFixed(2) : null };
    };
    const TV = (id) => {
      const tv = document.getElementById(id), boxes = [...tv.querySelectorAll('.type-box')], tabs = [...tv.querySelectorAll('[data-ttab]')], ae = document.activeElement;
      const cur = boxes.findIndex((b) => b.classList.contains('is-cur')), s = tv.querySelector('.tview-tabs').getBoundingClientRect(), a = tabs[cur] ? tabs[cur].getBoundingClientRect() : null;
      const vis = (sel) => { const cs = getComputedStyle(tv.querySelector(sel)); return cs.display !== 'none' && cs.visibility === 'visible'; };
      return { cur, n: boxes.length, shown: boxes.filter((b) => b.offsetParent).length, sel: tabs.findIndex((t) => t.getAttribute('aria-selected') === 'true'), stops: tabs.filter((t) => t.tabIndex === 0).length,
        prev: vis('.tview-prev'), next: vis('.tview-next'), list: !!tv.querySelector('[role="tablist"]'),
        aria: tabs.every((t, k) => t.getAttribute('role') === 'tab' && t.getAttribute('aria-controls') === boxes[k].id && boxes[k].getAttribute('aria-labelledby') === t.id && boxes[k].getAttribute('role') === 'tabpanel'),
        inView: !!a && a.left >= s.left - 1 && a.right <= s.right + 1, wide: document.documentElement.scrollWidth > innerWidth + 1,
        focus: !ae ? '' : ae.dataset.ttab != null ? 'tab' + ae.dataset.ttab : ae.classList.contains('type-box') ? 'box' + boxes.indexOf(ae) : ae.tagName.toLowerCase(),
        targets: Math.round(Math.min(...tabs.map((t) => t.getBoundingClientRect().height), ...[...tv.querySelectorAll('.tview-nav')].map((b) => Math.min(b.getBoundingClientRect().width, b.getBoundingClientRect().height)))) };
    };
    const shownIn = (page, id) => page.evaluate((i) => !!document.getElementById(i).closest('[data-card]') && !!document.activeElement && !!document.activeElement.closest('#' + i) && document.activeElement.matches('.ccard-btn'), id);
    for (const [vp, dark] of [[{ width: 1280, height: 800 }, false], [{ width: 390, height: 844 }, true], [{ width: 360, height: 760 }, false]]) {
      const tag = 'm5 at ' + vp.width + (dark ? ' dark' : ''), phone = vp.width < 640;
      const { ctx, page } = await newPage(browser, vp, { dark });
      await page.goto(BASE + '#/m5'); await settle(page); await page.evaluate(() => document.fonts.ready);
      // a mark on the page (a new render would drop it), and a count of the Escapes that reach the document (where the drawer listens)
      await page.evaluate(() => { document.querySelector('#main > *').dataset.keep = '1'; window.__esc = 0; document.addEventListener('keydown', (e) => { if (e.key === 'Escape') window.__esc++; }); });
      const kept = () => page.evaluate(() => document.querySelector('#main > *').dataset.keep === '1');
      const sec = await page.evaluate(() => ({ n: document.querySelectorAll('#rules [data-card]').length, h2: document.querySelector('#rules h2').textContent.trim() }));
      // a click on the card's text, not its title, opens it: a modal dialog over the page with the card's own content, bigger, and a tab per card of its section
      const h0 = await page.evaluate(() => history.length);
      await page.$eval('#m5-rule-3', (el) => el.scrollIntoView({ block: 'center' }));
      const cb = await (await page.$('#m5-rule-3')).boundingBox();
      await page.mouse.click(cb.x + 8, cb.y + cb.height - 6); await page.waitForTimeout(100);
      await page.evaluate(() => Promise.all(document.getElementById('la-reader').getAnimations({ subtree: true }).map((x) => x.finished))); // the panel has glided in
      let r = await page.evaluate(RD), s = await page.evaluate(SAME, 'rules');
      if (!r.open || r.role !== 'dialog' || r.modal !== 'true' || r.n !== sec.n || r.sel !== 2 || r.stops !== 1 || !r.panel || r.title !== s.title || r.label !== sec.h2) bad(tag + ': a click on a rule card opens ' + JSON.stringify({ r, s }));
      if (!s.same || !(s.grow >= (phone ? 1 : 1.1))) bad(tag + ': the panel does not show the card\'s own content, bigger ' + JSON.stringify(s));
      if (r.focus !== 'body' || !r.inert || !r.cls || !r.state || r.hash !== '#/m5' || (await page.evaluate(() => history.length)) !== h0 + 1) bad(tag + ': the open panel: its focus, the inert page and its history entry ' + JSON.stringify(r));
      if (r.wide || r.box.l < 0 || r.box.r > r.vw) bad(tag + ': the panel scrolls sideways or runs off the screen ' + JSON.stringify(r.box));
      if (phone ? (r.box.l !== 0 || r.box.r !== r.vw || r.box.t !== 44 || r.box.b !== r.vh) : (r.box.w < 600 || r.box.h < 280)) bad(tag + ': the panel\'s size ' + JSON.stringify(r.box));
      if (!r.inView || (phone && (!r.scrolls || r.targets < 44))) bad(tag + ': the tab row: the shown card\'s tab in view' + (phone ? ', scrolling sideways, 44 px targets ' : ' ') + JSON.stringify(r));
      // a tab switches the panel; → and ← too, while the focus is inside it (on a tab the focus follows); the ends stay put
      await page.click('#rtab-5'); r = await page.evaluate(RD); s = await page.evaluate(SAME, 'rules');
      if (r.sel !== 5 || r.title !== s.title || !s.same || !r.inView || !r.panel) bad(tag + ': a tab does not switch the panel ' + JSON.stringify({ sel: r.sel, title: r.title, s }));
      await page.keyboard.press('ArrowRight'); r = await page.evaluate(RD);
      if (r.sel !== 6 || r.focus !== 'tab6') bad(tag + ': → on a tab ' + JSON.stringify([r.sel, r.focus]));
      await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowLeft'); r = await page.evaluate(RD);
      if (r.sel !== 4 || r.focus !== 'tab4') bad(tag + ': ← on a tab ' + JSON.stringify([r.sel, r.focus]));
      await page.focus('#la-reader .reader-body'); await page.keyboard.press('ArrowRight'); r = await page.evaluate(RD);
      if (r.sel !== 5 || r.focus !== 'body') bad(tag + ': → in the panel\'s text ' + JSON.stringify([r.sel, r.focus]));
      await page.click('#rtab-' + (sec.n - 1)); await page.keyboard.press('ArrowRight'); r = await page.evaluate(RD);
      if (r.sel !== sec.n - 1 || !r.inView) bad(tag + ': → on the last card should stay there ' + JSON.stringify([r.sel, r.inView]));
      await page.click('#rtab-0'); await page.keyboard.press('ArrowLeft'); r = await page.evaluate(RD);
      if (r.sel !== 0 || !r.inView) bad(tag + ': ← on the first card should stay there ' + JSON.stringify([r.sel, r.inView]));
      // a long formula that scrolls sideways keeps the arrow keys: the panel does not switch
      const narrow = await page.addStyleTag({ content: '#la-reader .reader-doc .katex-display { max-width: 3rem; }' });
      const sx = await page.evaluate(() => { const d = document.querySelector('#la-reader .reader-doc .katex-display'); if (!d) return false; d.tabIndex = 0; d.focus(); return d.scrollWidth > d.clientWidth; });
      await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight'); await page.waitForTimeout(250);
      const fx = await page.evaluate(() => ({ sel: [...document.querySelectorAll('[data-rtab]')].findIndex((t) => t.getAttribute('aria-selected') === 'true'), x: document.querySelector('#la-reader .reader-doc .katex-display').scrollLeft }));
      if (!sx || fx.sel !== 0 || !(fx.x > 0)) bad(tag + ': the arrow keys in a formula that scrolls sideways ' + JSON.stringify({ sx, ...fx }));
      await narrow.evaluate((e) => e.remove());
      // Tab stays in the panel: the page behind it is inert
      await page.focus('#la-reader .reader-body');
      const outside = [];
      for (let k = 0; k < 12; k++) { await page.keyboard.press('Tab'); const w = await page.evaluate(() => { const a = document.activeElement; return !a || a === document.body || document.getElementById('la-reader').contains(a) ? '' : a.tagName + '.' + a.className; }); if (w) outside.push(w); }
      if (outside.length) bad(tag + ': Tab leaves the panel for ' + outside.slice(0, 3).join(', '));
      // Esc closes the panel and stops there (the drawer never sees it); the focus goes back to the card shown last, in view; the history entry goes, no new render
      await page.click('#rtab-1'); await page.keyboard.press('Escape'); await page.waitForTimeout(250);
      r = await page.evaluate(RD);
      const f1 = await page.evaluate(() => { const c = document.getElementById('m5-rule-2').getBoundingClientRect(); return { esc: window.__esc, inView: c.bottom > 0 && c.top < innerHeight }; });
      if (r.open || r.cls || r.inert || r.state || r.hash !== '#/m5' || r.sr !== 'auto' || f1.esc || !f1.inView || !(await shownIn(page, 'm5-rule-2')) || !(await kept())) bad(tag + ': Esc ' + JSON.stringify({ r, f1 }));
      // the card's title is a button: Enter opens it. The back gesture closes it, with no new render and the address kept
      await page.focus('#m5-rule-4 .ccard-btn'); await page.keyboard.press('Enter'); await page.waitForTimeout(150);
      r = await page.evaluate(RD);
      if (!r.open || r.sel !== 3) bad(tag + ': Enter on a card\'s title ' + JSON.stringify([r.open, r.sel]));
      await page.click('#rtab-6'); await page.evaluate(() => history.back()); await page.waitForTimeout(350);
      r = await page.evaluate(RD);
      const f2 = await page.evaluate(() => { const c = document.getElementById('m5-rule-7').getBoundingClientRect(); return { inView: c.bottom > 0 && c.top < innerHeight }; });
      if (r.open || r.inert || r.state || r.hash !== '#/m5' || r.sr !== 'auto' || !f2.inView || !(await shownIn(page, 'm5-rule-7')) || !(await kept())) bad(tag + ': the back gesture ' + JSON.stringify({ r, f2 }));
      // a click on the panel's own text keeps it open; a click outside it closes it; so does its X
      await page.click('#m5-rule-5 .ccard-btn'); await page.waitForTimeout(150);
      const pb = await page.evaluate(() => { const b = document.querySelector('#la-reader .reader-body').getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + 30 }; });
      await page.mouse.click(pb.x, pb.y); await page.waitForTimeout(80);
      if (!(await page.evaluate(RD)).open) bad(tag + ': a click inside the panel closes it');
      await page.mouse.click(phone ? vp.width / 2 : 120, phone ? 20 : vp.height / 2); await page.waitForTimeout(250);
      r = await page.evaluate(RD);
      if (r.open || r.state || !(await shownIn(page, 'm5-rule-5'))) bad(tag + ': a click outside the panel ' + JSON.stringify(r));
      await page.click('#m5-check-2 .ccard-btn'); await page.waitForTimeout(150);
      if ((await page.evaluate(RD)).title !== (await page.$eval('#m5-check-2 .ccard-btn', (b) => b.textContent.trim()))) bad(tag + ': a check card does not open in the panel');
      await page.click('#la-reader .reader-x'); await page.waitForTimeout(250);
      r = await page.evaluate(RD);
      if (r.open || r.state || !(await shownIn(page, 'm5-check-2'))) bad(tag + ': the X ' + JSON.stringify(r));
      // a Core item's link inside the panel: the panel closes and the link's target shows (a question type in the one-box view; a rule with the pulse)
      const goto = await page.$eval('#m5-core-1 .core-go', (a) => a.dataset.goto);
      await page.evaluate((g) => { const t = [...document.querySelectorAll('#m5-tview [data-ttab]')].find((x) => x.getAttribute('aria-controls') !== g); t.click(); }, goto);
      await page.click('#m5-core-1 .ccard-btn'); await page.waitForTimeout(150);
      await page.click('#la-reader .core-go'); await page.waitForTimeout(200); await stillScroll(page); await page.waitForTimeout(150);
      const cg = await page.evaluate((g) => { const el = document.getElementById(g), b = el.getBoundingClientRect();
        return { open: !document.getElementById('la-reader').hidden, shown: !el.classList.contains('type-box') || (el.classList.contains('is-cur') && !!el.offsetParent), pulse: el.classList.contains('la-target'), top: Math.round(b.top), hash: location.hash, state: !!(history.state && history.state.laReader) }; }, goto);
      if (cg.open || !cg.shown || !cg.pulse || cg.top < 0 || cg.top > 220 || cg.hash !== '#/m5' || cg.state) bad(tag + ': the Core link inside the panel to ' + goto + ': ' + JSON.stringify(cg));
      // every card grid of the page: each card in the panel, with its own content and no sideways scroll
      for (const id of await page.evaluate(() => [...document.querySelectorAll('#main [data-cards]')].map((g) => g.closest('section').id))) {
        await page.click('#' + id + ' [data-card] .ccard-btn'); await page.waitForTimeout(100);
        const n = await page.evaluate((i) => document.querySelectorAll('#' + i + ' [data-card]').length, id);
        for (let k = 0; k < n; k++) {
          if (k) await page.keyboard.press('ArrowRight');
          const [a, b] = [await page.evaluate(RD), await page.evaluate(SAME, id)];
          if (a.sel !== k || a.n !== n || a.wide || !b.same || a.title !== b.title) bad(tag + ' #' + id + ' card ' + (k + 1) + ' in the panel: ' + JSON.stringify({ sel: a.sel, n: a.n, wide: a.wide, b }));
        }
        await page.keyboard.press('Escape'); await page.waitForTimeout(200);
      }
      // the question types: one box at a time, a tab per type above it, < and > beside it (< hidden on the first, > on the last)
      await page.$eval('#types', (el) => el.scrollIntoView());
      let t = await page.evaluate(TV, 'm5-tview');
      if (t.cur !== 0 || t.shown !== 1 || t.sel !== 0 || t.stops !== 1 || t.prev || !t.next || !t.list || !t.aria || !t.inView || t.wide) bad(tag + ': the question types at first ' + JSON.stringify(t));
      if (phone && t.targets < 44) bad(tag + ': the question types\' tabs and buttons are under 44 px (' + t.targets + ')');
      await page.click('#m5-tview .tview-next'); t = await page.evaluate(TV, 'm5-tview');
      if (t.cur !== 1 || t.sel !== 1 || !t.prev || !t.next || t.shown !== 1) bad(tag + ': > ' + JSON.stringify(t));
      await page.click('#m5-tview .tview-prev'); t = await page.evaluate(TV, 'm5-tview');
      if (t.cur !== 0 || t.prev || t.focus !== 'tab0') bad(tag + ': < back to the first box (it hides itself; the focus goes to the first tab) ' + JSON.stringify(t));
      await page.click('#m5-tview [data-ttab="' + (t.n - 1) + '"]'); t = await page.evaluate(TV, 'm5-tview');
      if (t.cur !== t.n - 1 || t.next || !t.prev || !t.inView || t.wide || t.shown !== 1) bad(tag + ': the last tab ' + JSON.stringify(t));
      // the arrow keys, only while the focus is inside the section: on a tab the focus follows, from inside the box the new box takes it
      await page.keyboard.press('ArrowLeft'); t = await page.evaluate(TV, 'm5-tview');
      if (t.cur !== t.n - 2 || t.focus !== 'tab' + (t.n - 2)) bad(tag + ': ← on a tab ' + JSON.stringify(t));
      await page.focus('#m5-type-' + (t.n - 1)); await page.keyboard.press('ArrowLeft'); t = await page.evaluate(TV, 'm5-tview');
      if (t.cur !== t.n - 3 || t.focus !== 'box' + (t.n - 3)) bad(tag + ': ← in the box ' + JSON.stringify(t));
      await page.keyboard.press('ArrowRight'); t = await page.evaluate(TV, 'm5-tview');
      if (t.cur !== t.n - 2 || t.focus !== 'box' + (t.n - 2)) bad(tag + ': → in the box ' + JSON.stringify(t));
      await page.evaluate(() => document.activeElement.blur()); await page.keyboard.press('ArrowLeft');
      await page.focus('#m5-rule-1 .ccard-btn'); await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowRight');
      t = await page.evaluate(TV, 'm5-tview');
      if (t.cur !== t.n - 2) bad(tag + ': the arrow keys switch the question types from outside their section (now ' + t.cur + ')');
      if ((await page.evaluate(RD)).open) bad(tag + ': an arrow key opened the panel');
      // Expand all lists every box open and the arrow keys do nothing; Collapse all goes back to the box that was shown
      await page.click('#types [data-action="expand-all"]');
      await page.focus('#m5-type-2'); await page.keyboard.press('ArrowRight'); t = await page.evaluate(TV, 'm5-tview');
      if (t.shown !== t.n || t.cur !== t.n - 2) bad(tag + ': with every box open the arrow keys should do nothing ' + JSON.stringify(t));
      await page.click('#types [data-action="expand-all"]'); t = await page.evaluate(TV, 'm5-tview');
      if (t.shown !== 1 || t.cur !== t.n - 2) bad(tag + ': Collapse all should show the box that was shown ' + JSON.stringify(t));
      await audit(page, tag + ' after the panel and the question types');
      await ctx.close();
    }
    // Every module, phone and desktop: the first and the last card of each grid in the panel, with nothing inside it that scrolls the page sideways
    for (const [vp, dark] of [[{ width: 390, height: 844 }, true], [{ width: 1280, height: 800 }, false]]) {
      const { ctx, page } = await newPage(browser, vp, { dark, reduce: true });
      for (let m = 1; m <= 9; m++) {
        await page.goto(BASE + '#/m' + m); await settle(page);
        for (const id of await page.evaluate(() => [...document.querySelectorAll('#main [data-cards]')].map((g) => g.closest('section').id))) {
          const n = await page.evaluate((i) => document.querySelectorAll('#' + i + ' [data-card]').length, id);
          await page.click('#' + id + ' [data-card] .ccard-btn'); await page.waitForTimeout(60);
          for (const k of [0, n - 1]) {
            if (k) { await page.click('#rtab-' + k); await page.waitForTimeout(40); }
            const [a, b] = [await page.evaluate(RD), await page.evaluate(SAME, id)];
            if (!a.open || a.sel !== k || a.wide || !b.same) bad(vp.width + 'px m' + m + ' #' + id + ' card ' + (k + 1) + ' in the panel: ' + JSON.stringify({ open: a.open, sel: a.sel, wide: a.wide, b }));
          }
          await page.keyboard.press('Escape'); await page.waitForTimeout(120);
        }
      }
      for (const e of page.errors.splice(0)) bad(vp.width + 'px panels: ' + e);
      await ctx.close();
    }
    // Deep links to a question type that isn't the first, a rule and a check: the type shows in the one-box view, the cards pulse; Back leaves the module
    for (const [w, h] of [[1280, 800], [360, 760]]) {
      const { ctx, page } = await newPage(browser, { width: w, height: h });
      await page.goto(BASE + '#/'); await settle(page);
      for (const a of ['m5-type-3', 'm6-type-4', 'm5-rule-4', 'm5-check-2']) {
        const mid = a.split('-')[0];
        await page.goto(BASE + '#/' + mid + '/' + a); await settle(page); await page.waitForTimeout(100); await stillScroll(page);
        const d = await page.evaluate((id) => { const el = document.getElementById(id), b = el.getBoundingClientRect(), tv = el.closest('[data-tview]');
          return { shown: !el.offsetParent ? false : !tv || (el.classList.contains('is-cur') && tv.querySelector('[aria-selected="true"]').getAttribute('aria-controls') === id), pulse: el.classList.contains('la-target'),
            top: Math.round(b.top), wide: document.documentElement.scrollWidth > innerWidth + 1, reader: !!document.getElementById('la-reader') && !document.getElementById('la-reader').hidden }; }, a);
        if (!d.shown || !d.pulse || d.top < 0 || d.top > 220 || d.wide || d.reader) bad('#/' + mid + '/' + a + ' at ' + w + ': ' + JSON.stringify(d));
      }
      await ctx.close();
    }
    // The hover rule for clickable cards: with a mouse a card lifts 1 px with the deeper shadow, its surface and edge brighten (tokens), and its text keeps 4.5:1.
    // In light mode the card is already white (#FFFFFF), so there only its edge and shadow deepen
    const RGB = (hex) => { const h = hex.replace('#', ''); return 'rgb(' + [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)).join(', ') + ')'; };
    const LUM = (rgb) => { const c = rgb.match(/\d+(\.\d+)?/g).slice(0, 3).map(Number).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
    const STYLE = (sel) => { const el = document.querySelector(sel), cs = getComputedStyle(el), root = getComputedStyle(document.documentElement);
      return { tf: cs.transform, sh: cs.boxShadow, bg: cs.backgroundColor, bd: cs.borderTopColor, cursor: cs.cursor, tokBg: root.getPropertyValue('--card-hover').trim(), tokCard: root.getPropertyValue('--card').trim() }; };
    for (const dark of [false, true]) {
      const tag = 'hover, ' + (dark ? 'dark' : 'light');
      const { ctx, page } = await newPage(browser, { width: 1280, height: 800 }, { dark });
      await page.goto(BASE + '#/m5'); await settle(page);
      for (const sel of ['#m5-short-2', '#m5-rule-2', '#m5-core-1', '#m5-check-1']) {
        await page.$eval(sel, (el) => el.scrollIntoView({ block: 'center' })); await page.mouse.move(2, 2); await page.waitForTimeout(400);
        const s0 = await page.evaluate(STYLE, sel);
        await page.hover(sel); await page.waitForTimeout(450);
        const s1 = await page.evaluate(STYLE, sel);
        const brighter = dark ? LUM(s1.bg) > LUM(s0.bg) : s1.bg === 'rgb(255, 255, 255)' && s0.bg === 'rgb(255, 255, 255)';
        if (s0.cursor !== 'pointer' || s1.tf !== 'matrix(1, 0, 0, 1, 0, -1)' || s1.sh === s0.sh || s1.bd === s0.bd || s1.bg !== RGB(s1.tokBg) || !brighter) bad(tag + ' ' + sel + ': ' + JSON.stringify({ s0, s1 }));
        await contrast(page, tag + ' ' + sel + ' hovered', sel);
      }
      await ctx.close();
    }
    // a touch screen: no hover (a card stays put under a finger) and a tap opens the card; with reduced motion nothing lifts and the panel does not glide in
    {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
      await routeAssets(ctx); const page = await ctx.newPage();
      await page.goto(BASE + '#/m5'); await settle(page);
      const mq = await page.evaluate(() => matchMedia('(hover: hover) and (pointer: fine)').matches);
      await page.$eval('#m5-rule-2', (el) => el.scrollIntoView({ block: 'center' }));
      await page.hover('#m5-rule-2'); await page.waitForTimeout(400);
      const tf = await page.$eval('#m5-rule-2', (el) => getComputedStyle(el).transform);
      if (mq || tf !== 'none') bad('touch screen: a card should have no hover ' + JSON.stringify({ mq, tf }));
      await page.tap('#m5-rule-2'); await page.waitForTimeout(250);
      const r = await page.evaluate(RD);
      if (!r.open || r.sel !== 1 || r.wide) bad('touch screen: a tap should open the card in the panel ' + JSON.stringify(r));
      await ctx.close();
    }
    {
      const { ctx, page } = await newPage(browser, { width: 1280, height: 800 }, { reduce: true });
      await page.goto(BASE + '#/m5'); await settle(page);
      await page.$eval('#m5-rule-2', (el) => el.scrollIntoView({ block: 'center' })); await page.hover('#m5-rule-2'); await page.waitForTimeout(100);
      const tf = await page.$eval('#m5-rule-2', (el) => getComputedStyle(el).transform);
      await page.click('#m5-rule-2 .ccard-btn'); await page.waitForTimeout(50);
      const an = await page.evaluate(() => [getComputedStyle(document.querySelector('#la-reader .reader-box')).animationName, getComputedStyle(document.querySelector('#la-reader .reader-scrim')).animationName]);
      if (tf !== 'none' || an.some((a) => a !== 'none')) bad('reduced motion: a card lifts or the panel glides in ' + JSON.stringify([tf, an]));
      await ctx.close();
    }
    // The column rule from 1280 px: the count from 2 to 4 that fills the last row (3 → 3, 4 → 2, 6 → 3, 8 → 2, 9 → 3), else 2 with a shorter last row, left-aligned;
    // row by row (the reading order), each card as tall as its content. Below 1280 px Core, Shortcuts and Checks take one column, and the rules two from 768 px; phones one
    const COLS = (n) => (n % 3 === 0 ? 3 : 2);
    for (let n = 1; n <= 12; n++) if ([2, 3, 4].some((c) => n % c === 0) !== (n % COLS(n) === 0)) bad('the column rule for ' + n + ' cards: ' + COLS(n) + ' columns');
    for (const w of [1280, 1440, 1024, 390]) {
      const { ctx, page } = await newPage(browser, { width: w, height: 900 });
      for (let m = 1; m <= 9; m++) {
        await page.goto(BASE + '#/m' + m); await settle(page);
        const g = await page.evaluate(() => [...document.querySelectorAll('#main [data-cards]')].map((l) => {
          const cs = getComputedStyle(l), it = [...l.children].map((c) => c.getBoundingClientRect());
          const order = it.every((r, k) => !k || r.top > it[k - 1].top + 1 || (Math.abs(r.top - it[k - 1].top) <= 1 && r.left > it[k - 1].left));
          const lastTop = it[it.length - 1].top, row = it.filter((r) => Math.abs(r.top - lastTop) <= 1);
          return { sec: l.closest('section').id, n: it.length, cols: cs.gridTemplateColumns.split(' ').length, order, align: cs.alignItems, self: [...l.children].every((c) => ['auto', 'start'].includes(getComputedStyle(c).alignSelf)),
            left: Math.abs(row[0].left - Math.min(...it.map((r) => r.left))) <= 1, attr: +l.dataset.cols };
        }));
        for (const x of g) {
          const want = w >= 1280 ? COLS(x.n) : w >= 768 && x.sec === 'rules' ? 2 : 1;
          if (x.cols !== want || x.attr !== COLS(x.n) || !x.order || x.align !== 'start' || !x.self || !x.left) bad(w + 'px m' + m + ' #' + x.sec + ': ' + x.n + ' cards in ' + x.cols + ' column(s), want ' + want + ' ' + JSON.stringify(x));
        }
      }
      await ctx.close();
    }
    // The Home Screen app: the panel and its pinned tab row start below the status bar (24 px where the system reports no inset); in a browser nothing moves
    for (const [vp, app] of [[{ width: 390, height: 844 }, true], [{ width: 1180, height: 820 }, true], [{ width: 390, height: 844 }, false], [{ width: 1180, height: 820 }, false]]) {
      const room = app ? 24 : 0, phone = vp.width < 640, tag = vp.width + 'px' + (app ? ' in the Home Screen app' : ' in a browser');
      const { ctx, page } = await newPage(browser, vp, { reduce: true, initScript: app ? () => { Object.defineProperty(navigator, 'standalone', { get: () => true }); } : undefined });
      await page.goto(BASE + '#/m5'); await settle(page);
      await page.click('#m5-check-1 .ccard-btn'); await page.waitForTimeout(150);
      const r = await page.evaluate(RD), want = room + (phone ? 44 : Math.min(72, Math.max(24, 0.07 * vp.height)));
      if (!r.open || Math.abs(r.box.t - want) > 1 || Math.abs(r.head - r.box.t) > 1 || (phone && r.box.b !== r.vh)) bad(tag + ': the panel starts at ' + r.box.t + ' (its tabs at ' + r.head + '), want ' + Math.round(want) + ' ' + JSON.stringify(r.box));
      await ctx.close();
    }
    // Print: every rule, check and question type in full; no panel, no tabs, no < and >. beforeprint shows every question type, afterprint one again
    for (const dark of [false, true]) {
      const { ctx, page } = await newPage(browser, { width: 1280, height: 900 }, { dark });
      await page.goto(BASE + '#/m5'); await settle(page);
      await page.click('#m5-rule-2 .ccard-btn'); await page.waitForTimeout(120);
      await page.emulateMedia({ media: 'print' });
      const p = await page.evaluate(() => { const d = (s) => [...document.querySelectorAll(s)].map((e) => getComputedStyle(e).display);
        return { reader: d('#la-reader')[0], tabs: d('.tview-tabs').concat(d('.tview-nav')).filter((x) => x !== 'none').length, types: d('#types .type-box').filter((x) => x === 'none').length,
          cards: d('#main [data-card]').filter((x) => x === 'none').length, root: getComputedStyle(document.documentElement).overflowY, ink: getComputedStyle(document.querySelector('#m5-rule-2')).color }; });
      if (p.reader !== 'none' || p.tabs || p.types || p.cards || p.root !== 'visible') bad((dark ? 'dark' : 'light') + ' print with the panel open: ' + JSON.stringify(p));
      await page.emulateMedia({ media: 'screen' });
      await page.keyboard.press('Escape'); await page.waitForTimeout(200);
      const bp = await page.evaluate(() => { const n = () => [...document.querySelectorAll('#types .type-box')].filter((b) => getComputedStyle(b).display !== 'none').length;
        window.dispatchEvent(new Event('beforeprint')); const during = n(); window.dispatchEvent(new Event('afterprint')); return [during, n(), document.querySelectorAll('#types .type-box').length]; });
      if (bp[0] !== bp[2] || bp[1] !== 1) bad((dark ? 'dark' : 'light') + ': beforeprint should show every question type and afterprint one again: ' + bp);
      await ctx.close();
    }
  }

  console.log('The compact pass: one level of cards (the card panel too), soft shadows (and none in print), the height budgets, the phone header, the plural');
  {
    const probe = await newPage(browser, { width: 1280, height: 800 });
    await probe.page.goto(BASE + '#/'); await settle(probe.page);
    const LAYERS = await probe.page.evaluate(() => Object.keys(LA.CONTENT).filter((k) => /^m\d$/.test(k) && (LA.CONTENT[k].core || LA.CONTENT[k].checks)).map((k) => ({ id: k, core: (LA.CONTENT[k].core || []).length })));
    await probe.ctx.close();
    // A box is an element with a visible border on all four sides or a shadow. Controls, KaTeX, inline code and small badges (the numbers, the icon chips) are left out.
    // No box may sit inside another: a section is flat, its items are cards, and inside a card a box is a borderless well.
    const NESTED = (rootSel) => {
      const root = document.querySelector(rootSel); if (!root) return ['no ' + rootSel];
      root.querySelectorAll('details').forEach((d) => { d.open = true; });
      const seen = (c) => c && c !== 'transparent' && !/^rgba\(\d+, \d+, \d+, 0\)$/.test(c);
      const box = (el) => {
        if (el.closest('.katex') || el.matches('button, select, input, textarea, summary, code, kbd, .btn-1, .btn-2, .cell')) return false;
        const r = el.getBoundingClientRect(); if (!r.width || (r.width < 44 && r.height < 44)) return false;
        const cs = getComputedStyle(el);
        return cs.boxShadow !== 'none' || ['Top', 'Right', 'Bottom', 'Left'].every((x) => parseFloat(cs['border' + x + 'Width']) > 0 && cs['border' + x + 'Style'] !== 'none' && seen(cs['border' + x + 'Color']));
      };
      const name = (el) => el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + '.' + [...el.classList].slice(0, 3).join('.');
      const out = [];
      for (const el of root.querySelectorAll('*')) {
        if (!box(el)) continue;
        for (let a = el.parentElement; a && a !== root.parentElement; a = a.parentElement) if (box(a)) { out.push(name(el) + ' inside ' + name(a)); break; }
      }
      return out;
    };
    const nested = async (page, where, sel = '#main') => { const r = await page.evaluate(NESTED, sel); for (const x of r.slice(0, 6)) bad(where + ': a box inside a box: ' + x); if (r.length > 6) bad(where + ': ' + (r.length - 6) + ' more boxes inside boxes'); };
    for (const [vp, dark] of [[{ width: 1280, height: 900 }, false], [{ width: 1280, height: 900 }, true], [{ width: 390, height: 844 }, false]]) {
      const tag = vp.width + 'px ' + (dark ? 'dark' : 'light');
      const { ctx, page } = await newPage(browser, vp, { dark, reduce: true });
      for (const h of ['#/m1', '#/m2', '#/m3', '#/m4', '#/m5', '#/m6', '#/m7', '#/m8', '#/m9', '#/quizzes', '#/quizzes/11', '#/quizzes/14', '#/lab/transform', '#/lab/rref', '#/lab/det']) {
        await page.goto(BASE + h); await settle(page); await page.waitForTimeout(150);
        await nested(page, tag + ' ' + h);
      }
      await page.goto(BASE + '#/'); await settle(page); await nested(page, tag + ' the Overview\'s cards', '.ov-after');
      // the card panel is the only card: what it shows sits in wells, its tabs are chips
      await page.goto(BASE + '#/m5'); await settle(page);
      for (const c of ['#m5-short-1', '#m5-core-2', '#m5-check-1', '#m5-rule-5']) {
        await page.click(c + ' .ccard-btn'); await page.waitForTimeout(80);
        await nested(page, tag + ' the card panel of ' + c, '#la-reader');
        await page.keyboard.press('Escape'); await page.waitForTimeout(150);
      }
      // a quiz marked after a test, and the exam page with a paper, its score and a bank question
      await page.goto(BASE + '#/quizzes'); await settle(page);
      await page.click('[data-qz="tpl"][data-v="mixed"]'); await page.click('[data-qz="mode"][data-v="test"]'); await page.selectOption('[data-qz="timer"]', '0');
      await page.click('[data-qz="new"]'); await page.waitForFunction(() => document.getElementById('qz-bar'));
      await page.click('#qz-bar [data-qz="finish"]'); await page.click('#qz-bar [data-qz="finish"]'); await page.waitForTimeout(250);
      await nested(page, tag + ' a marked quiz');
      await page.goto(BASE + '#/exam'); await settle(page);
      await page.selectOption('[data-ex="timer"]', '0'); await page.click('[data-ex="new"]'); await page.waitForTimeout(300);
      await page.click('[data-ex="mark"][data-q="0"][data-v="1"]');
      await page.click('[data-ex="bank"]'); await page.waitForTimeout(250);
      await nested(page, tag + ' the exam page with a paper and a bank question');
      await ctx.close();
    }

    // The shadow tokens: set in both themes (the dark one with its top highlight); cards and nodes wear them; a link or a node lifts on hover; none in print, and print is dark ink on white
    for (const dark of [false, true]) {
      const tag = dark ? 'dark' : 'light';
      const { ctx, page } = await newPage(browser, { width: 1280, height: 900 }, { dark });
      await page.goto(BASE + '#/m5'); await settle(page);
      const tk = await page.evaluate(() => { const cs = getComputedStyle(document.documentElement), v = (k) => cs.getPropertyValue(k).trim();
        return { card: v('--card-shadow'), hover: v('--card-shadow-hover'), node: v('--node-shadow'), nodeHover: v('--node-shadow-hover'), pop: v('--pop-shadow'), item: getComputedStyle(document.getElementById('m5-core-1')).boxShadow }; });
      for (const k of ['card', 'hover', 'node', 'nodeHover', 'pop']) if (!tk[k] || tk[k] === 'none') bad(tag + ': the shadow token ' + k + ' is not set');
      if (tk.card === tk.hover) bad(tag + ': the hover shadow is the same as the card\'s');
      if (dark !== /inset/.test(tk.card)) bad(tag + ': ' + (dark ? 'the dark card shadow has no top highlight' : 'the light card shadow should have no inset highlight') + ': ' + tk.card);
      if (tk.item === 'none' || (tk.item.match(/rgba?\(/g) || []).length < 2) bad(tag + ': a Core card does not wear the layered shadow: ' + tk.item);
      await page.goto(BASE + '#/quizzes'); await settle(page);
      const card = '#qz-sheets a.glass';
      const s0 = await page.$eval(card, (a) => getComputedStyle(a).boxShadow);
      await page.hover(card); await page.waitForTimeout(400);
      const s1 = await page.$eval(card, (a) => ({ sh: getComputedStyle(a).boxShadow, tf: getComputedStyle(a).transform }));
      if (s1.sh === s0 || s1.tf === 'none') bad(tag + ': a quiz card does not lift with a deeper shadow on hover ' + JSON.stringify(s1));
      await page.goto(BASE + '#/'); await settle(page); await page.waitForTimeout(150);
      const z = await page.evaluate(() => [getComputedStyle(document.querySelector('.ov-zbtn')).boxShadow, getComputedStyle(document.querySelector('.mnode')).boxShadow, getComputedStyle(document.documentElement).getPropertyValue('--pop-shadow').trim()]);
      if (z[0] === 'none' || z[0] === z[1]) bad(tag + ': the zoom buttons should have the stronger shadow ' + JSON.stringify(z));
      await page.hover('.mnode[data-node="m3"]'); await page.waitForTimeout(400);
      const nh = await page.$eval('.mnode[data-node="m3"]', (n) => getComputedStyle(n).boxShadow);
      if (nh === z[1]) bad(tag + ': a map node keeps its shadow on hover');
      for (const h of ['#/m5', '#/quizzes', '#/exam', '#/']) {
        await page.goto(BASE + h); await settle(page);
        await page.emulateMedia({ media: 'print' });
        const pr = await page.evaluate(() => { const cs = getComputedStyle(document.documentElement), v = (k) => cs.getPropertyValue(k).trim();
          const shadows = [...document.querySelectorAll('#main *')].filter((e) => getComputedStyle(e).boxShadow !== 'none').map((e) => e.tagName + '.' + e.className.toString().split(' ')[0]);
          return { shadows: shadows.slice(0, 4), n: shadows.length, card: v('--card-shadow'), bg: getComputedStyle(document.body).backgroundColor, ink: v('--fg-strong'), surface: v('--card') }; });
        if (pr.n) bad(tag + ' print ' + h + ': ' + pr.n + ' elements still have a shadow: ' + pr.shadows.join(', '));
        if (pr.card !== 'none' || pr.bg !== 'rgb(255, 255, 255)' || pr.ink.toUpperCase() !== '#18181B' || pr.surface.toUpperCase() !== '#FFFFFF') bad(tag + ' print ' + h + ': not dark ink on white ' + JSON.stringify(pr));
        await page.emulateMedia({ media: 'screen' });
      }
      // printing takes off the dark theme's utilities and puts them back after
      const pd = await page.evaluate(() => { const h = document.documentElement, was = h.classList.contains('dark'); window.dispatchEvent(new Event('beforeprint')); const during = h.classList.contains('dark'); window.dispatchEvent(new Event('afterprint')); return [was, during, h.classList.contains('dark')]; });
      if (pd[1] || pd[2] !== pd[0]) bad(tag + ': printing should leave out the dark theme and restore it after: ' + pd);
      await ctx.close();
    }

    // The height budgets: scrollHeight after load, nothing opened, Math.random seeded so the practice problem is the same every time.
    // MAIN: main at 0c494c6, before this pass (measured by the user). BUDGET: what this pass brought each page down to, with about 3% for other fonts.
    // A module page that grows back past its budget fails; at 1440 px m1, m3, m5 and m6 must stay at least 25% under main; the Quizzes and exam pages never grow.
    const SEEDED = () => { let x = 1; Math.random = () => ((x = (x * 16807) % 2147483647) / 2147483647); };
    const MAIN = { 1440: { m1: 10775, m3: 9256, m5: 11581, m6: 8764, quizzes: 1859, exam: 1079 }, 390: { m1: 16045, m3: 12129, m5: 16028, m6: 12386, quizzes: 2624, exam: 1688 } };
    const BUDGET = { // measured 11 Dec 2026 (m1 7656 / 13237 px …), plus 4%
      1440: { m1: 8000, m2: 6250, m3: 6750, m4: 6300, m5: 8300, m6: 6750, m7: 6150, m8: 3900, m9: 5600, quizzes: 1600, exam: 950 },
      390: { m1: 13800, m2: 10350, m3: 10250, m4: 10600, m5: 13600, m6: 10600, m7: 9500, m8: 6150, m9: 8050, quizzes: 2450, exam: 1500 }
    };
    const seen = {};
    for (const [w, h] of [[1440, 900], [390, 844]]) {
      const { ctx, page } = await newPage(browser, { width: w, height: h }, { reduce: true, initScript: SEEDED });
      for (const k of Object.keys(BUDGET[w])) {
        await page.goto(BASE + '#/' + k); await page.reload(); await settle(page); // a reload seeds Math.random again
        await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(300);
        const H = await page.evaluate(() => document.documentElement.scrollHeight);
        (seen[w] = seen[w] || {})[k] = H;
        if (H > BUDGET[w][k]) bad(w + 'px #/' + k + ': ' + H + ' px tall, over its budget of ' + BUDGET[w][k]);
        if (MAIN[w][k] && (k === 'quizzes' || k === 'exam' ? H > MAIN[w][k] : w === 1440 && H > 0.75 * MAIN[w][k])) bad(w + 'px #/' + k + ': ' + H + ' px, ' + (k === 'quizzes' || k === 'exam' ? 'taller than on main (' + MAIN[w][k] + ')' : 'not 25% under main (' + MAIN[w][k] + ')'));
      }
      await ctx.close();
    }
    console.log('  heights: ' + JSON.stringify(seen));

    // Phones: a short header, so the first Core item starts on the first screen: #core within 320 px, the first item's title above the fold
    for (const L of LAYERS.filter((x) => x.core)) {
      const { ctx, page } = await newPage(browser, { width: 390, height: 844 }, { reduce: true });
      await page.goto(BASE + '#/' + L.id); await settle(page); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(200);
      const c = await page.evaluate(() => ({ core: Math.round(document.getElementById('core').getBoundingClientRect().top), title: Math.round(document.querySelector('#core .core-t').getBoundingClientRect().bottom) }));
      if (c.core > 320 || c.title > 844) bad(L.id + ' at 390×844: #core starts at ' + c.core + ' px and its first title ends at ' + c.title + ' px (want ≤ 320 and ≤ 844)');
      await ctx.close();
    }

    // The phone header: Mark module complete is a small round button beside the title, with the same name and aria-pressed; it still counts in #prog-text
    {
      const { ctx, page } = await newPage(browser, { width: 390, height: 844 });
      await page.goto(BASE + '#/m3'); await settle(page);
      const b = await page.evaluate(() => { const btn = document.querySelector('[data-action="toggle-done"]'), r = btn.getBoundingClientRect(), t = document.querySelector('.mhead h1').getBoundingClientRect();
        return { w: Math.round(r.width), h: Math.round(r.height), beside: r.top < t.bottom && r.left >= t.right - 1, pressed: btn.getAttribute('aria-pressed') }; });
      if (b.w > 48 || b.h < 44 || !b.beside || b.pressed !== 'false') bad('phone: Mark module complete should be a 44 px button beside the title ' + JSON.stringify(b));
      const byName = page.getByRole('button', { name: 'Mark module complete', exact: true });
      if ((await byName.count()) !== 1) bad('phone: no button named "Mark module complete"');
      await byName.click();
      const after = await page.evaluate(() => ({ pressed: document.querySelector('[data-action="toggle-done"]').getAttribute('aria-pressed'), prog: document.getElementById('prog-text').textContent, top: document.getElementById('top-progress').textContent, focus: document.activeElement && document.activeElement.dataset.action }));
      if (after.pressed !== 'true' || after.prog !== '1/9 modules done' || after.top !== '1/9 done' || after.focus !== 'toggle-done') bad('phone: marking a module complete ' + JSON.stringify(after));
      if ((await page.getByRole('button', { name: 'Completed', exact: true }).count()) !== 1) bad('phone: the pressed button is not named "Completed"');
      await page.keyboard.press('Enter'); await page.waitForTimeout(80);
      if ((await page.$eval('#prog-text', (e) => e.textContent)) !== '0/9 modules done' || (await page.$eval('[data-action="toggle-done"]', (e) => e.getAttribute('aria-pressed'))) !== 'false') bad('phone: Enter on the button does not unmark the module');
      // More: the intro shows two lines; Tab reaches More, Enter opens the whole intro (aria-expanded), Space closes it again
      const intro = () => page.evaluate(() => { const p = document.querySelector('.mintro'), m = document.querySelector('.mmore');
        return { lines: Math.round(p.clientHeight / parseFloat(getComputedStyle(p).lineHeight)), cut: p.scrollHeight > p.clientHeight + 1, exp: m.getAttribute('aria-expanded'), ctl: m.getAttribute('aria-controls') === p.id, shown: getComputedStyle(m).display !== 'none' && !m.hidden, text: m.textContent.trim(), h: m.getBoundingClientRect().height }; });
      let i = await intro();
      if (i.lines !== 2 || !i.cut || i.exp !== 'false' || !i.ctl || !i.shown || i.text !== 'More' || i.h < 44) bad('phone: the intro should show two lines and a More button ' + JSON.stringify(i));
      await page.focus('[data-action="toggle-done"]'); await page.keyboard.press('Tab');
      if (!(await page.evaluate(() => document.activeElement.classList.contains('mmore')))) bad('phone: Tab from Mark module complete does not reach More');
      await page.keyboard.press('Enter'); await page.waitForTimeout(80);
      i = await intro();
      if (i.cut || i.exp !== 'true' || i.lines < 3 || i.text !== 'Less') bad('phone: Enter on More does not open the whole intro ' + JSON.stringify(i));
      await page.keyboard.press('Space'); await page.waitForTimeout(80);
      i = await intro();
      if (!i.cut || i.exp !== 'false' || i.lines !== 2) bad('phone: Space on Less does not close the intro again ' + JSON.stringify(i));
      // every module: More shows exactly when two lines cut the intro short
      for (const L of LAYERS) {
        await page.goto(BASE + '#/' + L.id); await settle(page); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(80);
        const r = await page.evaluate(() => { const p = document.querySelector('.mintro'), m = document.querySelector('.mmore'); return { cut: p.scrollHeight > p.clientHeight + 1, shown: getComputedStyle(m).display !== 'none' }; });
        if (r.cut !== r.shown) bad('phone ' + L.id + ': More is ' + (r.shown ? 'shown' : 'hidden') + ' though the intro ' + (r.cut ? 'is cut short' : 'fits'));
      }
      await audit(page, 'phone header');
      await ctx.close();
      // desktop keeps the whole intro and the pill with its words
      const d = await newPage(browser, { width: 1280, height: 900 });
      await d.page.goto(BASE + '#/m3'); await settle(d.page);
      const dk = await d.page.evaluate(() => { const p = document.querySelector('.mintro'), m = document.querySelector('.mmore'), b = document.querySelector('[data-action="toggle-done"]');
        return { cut: p.scrollHeight > p.clientHeight + 1, more: getComputedStyle(m).display, words: getComputedStyle(b.querySelector('.mdone-t')).position !== 'absolute' && b.getBoundingClientRect().width > 120 }; });
      if (dk.cut || dk.more !== 'none' || !dk.words) bad('desktop: the whole intro, no More, and the pill with its words ' + JSON.stringify(dk));
      await d.ctx.close();
    }

    // The plural: 1 question, not "1 questions", on the Quizzes page, in a template's line and in the quiz and exam bars
    {
      const { ctx, page } = await newPage(browser, { width: 1280, height: 900 });
      await page.goto(BASE + '#/quizzes'); await settle(page);
      const t = await page.evaluate(() => ({ hub: document.getElementById('qz-sheets').textContent, tpl: document.querySelector('[data-qz="tpl"][data-v="like:14"]').textContent, fn: [LA.UI.plural(1, 'question'), LA.UI.plural(4, 'question')].join('|') }));
      if (/\b1 questions\b/.test(t.hub) || !/Quiz 14[\s\S]*· 1 question ·/.test(t.hub)) bad('the Quizzes page counts Quiz 14 as "' + (/\d+ questions?/.exec(t.hub.slice(t.hub.indexOf('Quiz 14'))) || [''])[0] + '"');
      if (!/^Like Quiz 14\s*1 question of the kinds/.test(t.tpl)) bad('the Like Quiz 14 template says: ' + t.tpl);
      if (t.fn !== '1 question|4 questions') bad('plural(): ' + t.fn);
      await page.click('[data-qz="tpl"][data-v="like:14"]'); await page.click('[data-qz="mode"][data-v="test"]'); await page.selectOption('[data-qz="timer"]', '0');
      await page.click('[data-qz="new"]'); await page.waitForFunction(() => document.getElementById('qz-bar'));
      const bar = await page.$eval('#qz-bar', (e) => e.textContent);
      if (!/1 question · \d+ answers/.test(bar) || /1 questions/.test(bar)) bad('the quiz bar says: ' + bar);
      await page.goto(BASE + '#/exam'); await settle(page);
      await page.selectOption('[data-ex="count"]', '4'); await page.selectOption('[data-ex="timer"]', '0'); await page.click('[data-ex="new"]'); await page.waitForTimeout(300);
      const eb = await page.evaluate(() => [document.getElementById('ex-bar').textContent, document.getElementById('ex-score').textContent]);
      if (!/4 questions · 100 pt/.test(eb[0]) || !/0 of 4 questions marked/.test(eb[1])) bad('the exam bar and score say: ' + eb.join(' / '));
      await ctx.close();
    }
  }

  console.log('The Home Screen app\'s status bar: the strip at the top edge (iPad and phone sizes, light and dark, and a theme switch)');
  {
    // iPadOS and iOS 26+ blur the page under a Home Screen app's status bar unless a fixed, full-width box more than 10 px tall sits at the
    // top edge; they fill the status bar with its colour instead. Only a device shows the status bar itself: here, the strip's place, size and colour
    const EDGE = () => { const e = document.querySelector('.sb-edge'); if (!e) return null; const cs = getComputedStyle(e), r = e.getBoundingClientRect();
      return { first: document.body.firstElementChild === e, n: document.querySelectorAll('.sb-edge').length, pos: cs.position, top: r.top, left: r.left, w: r.width, h: r.height, vw: document.documentElement.clientWidth,
        z: cs.zIndex, pe: cs.pointerEvents, bg: cs.backgroundColor, clip: cs.backgroundClip || cs.webkitBackgroundClip, hidden: e.getAttribute('aria-hidden'),
        tc: (document.querySelector('meta[name="theme-color"]') || { getAttribute: () => '' }).getAttribute('content'), dark: document.documentElement.classList.contains('dark') }; };
    const COLOUR = { false: ['rgb(250, 250, 250)', '#FAFAFA'], true: ['rgb(8, 8, 10)', '#08080A'] };
    const edgeOK = (e) => e && e.first && e.n === 1 && e.pos === 'fixed' && e.top === 0 && e.left === 0 && Math.abs(e.w - e.vw) <= 1 && e.h > 10 && e.z === '2147483647' && e.pe === 'none'
      && e.bg === COLOUR[e.dark][0] && e.clip === 'text' && e.hidden === 'true' && e.tc === COLOUR[e.dark][1];
    for (const [vp, dark] of [[{ width: 1180, height: 820 }, false], [{ width: 1180, height: 820 }, true], [{ width: 820, height: 1180 }, false], [{ width: 390, height: 844 }, true]]) {
      const tag = vp.width + '×' + vp.height + (dark ? ' dark' : ' light');
      const { ctx, page } = await newPage(browser, vp, { dark, reduce: true });
      for (const h of ['#/', '#/m5', '#/quizzes', '#/exam', '#/lab/det']) {
        await page.goto(BASE + h); await settle(page);
        await page.evaluate(() => scrollTo(0, 400)); await page.waitForTimeout(120);
        const e = await page.evaluate(EDGE);
        if (!edgeOK(e)) bad(tag + ' ' + h + ': the status bar strip ' + JSON.stringify(e));
        // it paints nothing: the top edge looks the same without it
        const shot = () => page.screenshot({ clip: { x: 0, y: 0, width: vp.width, height: 12 } });
        const a = await shot(); await page.evaluate(() => { document.querySelector('.sb-edge').style.display = 'none'; });
        const b = await shot(); await page.evaluate(() => { document.querySelector('.sb-edge').style.display = ''; });
        if (!a.equals(b)) bad(tag + ' ' + h + ': the strip paints something on the page');
      }
      // a theme switch: the strip and theme-color take the new colour, and the strip is a new element (the system looks again only at a new one)
      const old = await page.evaluateHandle(() => [document.querySelector('.sb-edge'), document.querySelector('.sb-cap')]);
      await page.evaluate(() => document.querySelector('#sidebar [data-action="theme"]').click()); await page.waitForTimeout(80);
      const sw = await page.evaluate(([o, c]) => ({ fresh: document.querySelector('.sb-edge') !== o, gone: !o.isConnected, cap: document.querySelector('.sb-cap') !== c && !c.isConnected, capAfter: document.querySelector('.sb-edge').nextElementSibling === document.querySelector('.sb-cap') }), old);
      const e2 = await page.evaluate(EDGE);
      if (!sw.fresh || !sw.gone || !sw.cap || !sw.capAfter || !edgeOK(e2) || e2.dark === dark) bad(tag + ': after a theme switch the strip (and the cap) is ' + JSON.stringify([sw, e2]));
      await page.reload(); await settle(page);
      if (!edgeOK(await page.evaluate(EDGE))) bad(tag + ': the strip after a reload in the other theme ' + JSON.stringify(await page.evaluate(EDGE)));
      await page.emulateMedia({ media: 'print' });
      if ((await page.$$eval('.sb-edge, .sb-cap', (es) => es.map((e) => getComputedStyle(e).display).join())) !== 'none,none') bad(tag + ': the strip or the cap is printed');
      await page.emulateMedia({ media: 'screen' });
      await ctx.close();
    }
    // The Home Screen app: the status bar lies over the top of the page, so the bars start below it (24 px where the system reports no inset,
    // as Chromium does here); in a browser nothing moves. The phone's top bar and the sidebar, the section nav stuck on a module page, the quiz bar
    const ROOM = async (page) => page.evaluate(() => { const px = (el, k) => el ? parseFloat(getComputedStyle(el)[k]) : null, top = (sel) => { const e = document.querySelector(sel); return e ? Math.round(e.getBoundingClientRect().top) : null; };
      return { app: document.documentElement.classList.contains('is-app'), topbar: px(document.getElementById('topbar'), 'paddingTop'), side: px(document.querySelector('#sidebar > :first-child'), 'paddingTop'), nav: top('.secnav'), qz: top('#qz-bar') }; });
    for (const [vp, app] of [[{ width: 1180, height: 820 }, true], [{ width: 390, height: 844 }, true], [{ width: 1180, height: 820 }, false], [{ width: 390, height: 844 }, false]]) {
      const tag = vp.width + 'px' + (app ? ' in the Home Screen app' : ' in a browser'), room = app ? 24 : 0, wide = vp.width >= 1024;
      const { ctx, page } = await newPage(browser, vp, { initScript: app ? () => { Object.defineProperty(navigator, 'standalone', { get: () => true }); } : undefined });
      await page.goto(BASE + '#/m5'); await settle(page);
      await page.evaluate(() => scrollTo(0, 3000)); await page.waitForTimeout(150);
      let r = await ROOM(page);
      if (r.app !== app || r.topbar !== room || r.side !== 20 + room || r.nav !== (wide ? 0 : 56) + room) bad(tag + ': room for the status bar ' + JSON.stringify(r));
      // whatever the inset, the page never shows above the bars: the cap fills it in the bars' colour (no height in a browser), and the section nav is solid
      const BAND = (sat) => page.evaluate((sat) => { const seen = new Set();
        for (let y = 1; y < sat; y += 6) for (const x of [60, 400, 700, 1000, 1170].filter((v) => v < innerWidth)) { const e = document.elementFromPoint(x, y);
          seen.add(!e ? 'none' : e.closest('.sb-cap') ? 'cap' : e.closest('#sidebar') ? 'sidebar' : 'page: ' + e.tagName.toLowerCase() + '.' + String(e.className).split(' ')[0]); }
        const cap = document.querySelector('.sb-cap'), nav = document.querySelector('.secnav');
        return { seen: [...seen], cap: cap ? Math.round(cap.getBoundingClientRect().height) : -1, bg: cap ? getComputedStyle(cap).backgroundColor : '', nav: nav ? getComputedStyle(nav).backgroundColor : '' }; }, sat);
      let band = await BAND(room);
      if (band.cap !== room || band.seen.some((x) => x.startsWith('page')) || /rgba/.test(band.nav)) bad(tag + ': above the bars ' + JSON.stringify(band));
      if (app) { // iPadOS 26 reports a top inset of about 56 px under its 24 px status bar
        const tall = await page.addStyleTag({ content: 'html.is-app { --sat: 56px !important; }' }); await page.waitForTimeout(120);
        band = await BAND(56);
        if (band.cap !== 56 || band.seen.some((x) => x.startsWith('page')) || band.seen.includes('none')) bad(tag + ': with a 56 px inset the page shows above the bars ' + JSON.stringify(band));
        await tall.evaluate((e) => e.remove());
      }
      await page.goto(BASE + '#/quizzes'); await settle(page);
      await page.click('[data-qz="tpl"][data-v="mixed"]'); await page.click('[data-qz="mode"][data-v="practice"]'); await page.click('[data-qz="new"]'); await page.waitForFunction(() => document.getElementById('qz-bar'));
      await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight)); await page.waitForTimeout(150);
      r = await ROOM(page);
      if (r.qz !== (wide ? 12 : 68) + room) bad(tag + ': the quiz bar sticks at ' + r.qz + ', not ' + ((wide ? 12 : 68) + room));
      await audit(page, tag + ' quiz with room for the status bar');
      await ctx.close();
    }
  }

  console.log('Contrast of the text (every page, light and dark, desktop and phone) and the focus ring');
  {
    const PAGES = ['#/', '#/m1', '#/m2', '#/m3', '#/m4', '#/m5', '#/m6', '#/m7', '#/m8', '#/m9', '#/lab/transform', '#/lab/rref', '#/lab/det', '#/exam', '#/quizzes', '#/quizzes/12'];
    for (const dark of [false, true]) for (const vp of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
      const tag = vp.width + 'px ' + (dark ? 'dark' : 'light');
      const { ctx, page } = await newPage(browser, vp, { dark, reduce: true });
      let n = 0;
      for (const h of PAGES) {
        await page.goto(BASE + h); await settle(page);
        await page.evaluate(() => document.querySelectorAll('#main details').forEach((d) => { d.open = true; }));
        await page.waitForTimeout(40);
        n += await contrast(page, tag + ' ' + h);
        if (await page.$('#types [data-action="expand-all"]')) { // every question type, not only the one shown
          await page.click('#types [data-action="expand-all"]'); await page.waitForTimeout(40);
          n += await contrast(page, tag + ' ' + h + ' every question type', '#types');
        }
      }
      // the card panel: a shortcut (with its example well) and a rule, the chosen tab
      await page.goto(BASE + '#/m5'); await settle(page);
      for (const c of ['#m5-short-1', '#m5-rule-3']) {
        await page.click(c + ' .ccard-btn'); await page.waitForTimeout(80);
        n += await contrast(page, tag + ' the card panel of ' + c, '#la-reader');
        await page.keyboard.press('Escape'); await page.waitForTimeout(150);
      }
      // the search list, with its highlights and the chosen option
      await page.goto(BASE + '#/'); await settle(page);
      await page.click('#ov-q'); await page.keyboard.type('Cramer'); await page.keyboard.press('ArrowDown'); await page.waitForTimeout(100);
      n += await contrast(page, tag + ' search list', '#ov-results');
      // a module ticked done: its badge and its border
      await page.evaluate(() => { LA.UI.store.done.m5 = true; LA.UI.save(); LA.UI.render(); });
      await page.waitForTimeout(80);
      n += await contrast(page, tag + ' map with a module done', '#ov-canvas');
      await page.evaluate(() => { delete LA.UI.store.done.m5; LA.UI.save(); });
      // the exam clock when time is short
      await page.goto(BASE + '#/exam'); await settle(page);
      await page.selectOption('[data-ex="timer"]', '60'); await page.click('[data-ex="new"]'); await page.waitForTimeout(200);
      await page.evaluate(() => { const c = document.querySelector('#ex-clock'); c.classList.add('text-amber-700', 'dark:text-amber-400'); });
      n += await contrast(page, tag + ' exam clock, time short', '#ex-bar');
      if (n) bad(tag + ': ' + n + ' pieces of text below 4.5:1');
      await ctx.close();
    }
    // the focus ring: a node reached with Tab, the search box, a button and a link on a module page
    for (const dark of [false, true]) {
      const { ctx, page } = await newPage(browser, { width: 1280, height: 800 }, { dark });
      await page.goto(BASE + '#/'); await settle(page);
      const ring = (sel) => page.$eval(sel, (el) => { const s = getComputedStyle(el); return { style: s.outlineStyle, width: parseFloat(s.outlineWidth), color: s.outlineColor, fv: el.matches(':focus-visible') || el.matches(':focus-within') }; });
      await page.click('#ov-q'); let r = await ring('.ov-search');
      if (r.style === 'none' || r.width < 2) bad((dark ? 'dark' : 'light') + ': the search box shows no focus ring ' + JSON.stringify(r));
      await page.keyboard.press('Tab'); await page.waitForTimeout(350);
      const id = await page.evaluate(() => document.activeElement.dataset.node || document.activeElement.id);
      r = await ring(':focus');
      if (id !== 'm1' || r.style === 'none' || r.width < 2 || !r.fv) bad((dark ? 'dark' : 'light') + ': Tab from the search should reach Module 1 with a ring: ' + id + ' ' + JSON.stringify(r));
      await page.goto(BASE + '#/m5'); await settle(page);
      for (const sel of ['[data-action="toggle-done"]', '#main summary', '#m5-rule-1 .ccard-btn', '#m5-tview [data-ttab="0"]', '#m5-tview .tview-next']) {
        await page.focus(sel); await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Tab'); await page.waitForTimeout(80);
        r = await ring(':focus');
        if (r.style === 'none' || r.width < 2) bad((dark ? 'dark' : 'light') + ': ' + sel + ' shows no focus ring ' + JSON.stringify(r));
      }
      await ctx.close();
    }
  }

  console.log('The link back to the study site');
  {
    const { ctx, page } = await newPage(browser, { width: 1280, height: 900 });
    await page.goto(BASE + '#/'); await settle(page);
    if ((await page.getAttribute('#home-link', 'href')) !== '../' || !(await page.isVisible('#home-link'))) bad('the sidebar has no link back to the study site');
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
    await page.goto(BASE + '#/quizzes/11'); await settle(page);
    await page.click('[data-qz="take"][data-v="fu:11:B"]'); await page.waitForFunction(() => document.getElementById('qz-bar'));
    await page.click('#qz-bar [data-qz="finish"]'); await page.click('#qz-bar [data-qz="finish"]'); await page.waitForTimeout(200);
    await page.goto(BASE + '#/quizzes'); await settle(page);
    if ((await page.$$('#qz-hist li')).length !== 1) bad('without storage, the score should still be listed for this visit');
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
    const shots = [['desktop-overview-dark.png', { width: 1280, height: 800 }, true, '#/', false], ['desktop-overview-light.png', { width: 1280, height: 800 }, false, '#/', false],
      ['desktop-search-dark.png', { width: 1280, height: 800 }, true, '#/', 'search'], ['desktop-search-light.png', { width: 1280, height: 800 }, false, '#/', 'search'],
      ['phone-overview-light.png', { width: 390, height: 844 }, false, '#/', false], ['phone-overview-dark.png', { width: 390, height: 844 }, true, '#/', false],
      ['desktop-answer-dark.png', { width: 1280, height: 800 }, true, '#/m1', 'answer'], ['desktop-answer-light.png', { width: 1280, height: 800 }, false, '#/m1', 'answer'],
      ['desktop-m1-dark.png', { width: 1280, height: 900 }, true, '#/m1', false], ['phone-practice.png', { width: 390, height: 844 }, false, '#/m1', 'practice'],
      ['phone-worked-dark.png', { width: 390, height: 844 }, true, '#/m1', 'worked'], ['desktop-types.png', { width: 1280, height: 900 }, false, '#/m1', 'types'],
      ['m5-desktop-dark.png', { width: 1280, height: 800 }, true, '#/m5', false], ['m5-desktop-light.png', { width: 1280, height: 800 }, false, '#/m5', false],
      ['m5-desktop-shortcuts-dark.png', { width: 1280, height: 800 }, true, '#/m5', 'shortcuts'], ['m5-desktop-checks-light.png', { width: 1280, height: 800 }, false, '#/m5', 'checks'],
      ['m5-desktop-types-light.png', { width: 1280, height: 800 }, false, '#/m5', 'types'], ['m5-phone-light.png', { width: 390, height: 844 }, false, '#/m5', false],
      ['m5-phone-dark.png', { width: 390, height: 844 }, true, '#/m5', false], ['m5-phone-shortcuts-dark.png', { width: 390, height: 844 }, true, '#/m5', 'shortcuts'],
      ['m5-phone-shortcuts-light.png', { width: 390, height: 844 }, false, '#/m5', 'shortcuts']];
    // the compact pass: the Overview, Module 5 (top and scrolled), Quizzes and the exam page, at 1440×900 and 390×844, light and dark
    for (const [w, h] of [[1440, 900], [390, 844]]) for (const dark of [false, true]) {
      const t = w + '-' + (dark ? 'dark' : 'light');
      shots.push(['compact-overview-' + t + '.png', { width: w, height: h }, dark, '#/', false], ['compact-m5-top-' + t + '.png', { width: w, height: h }, dark, '#/m5', false],
        ['compact-m5-scrolled-' + t + '.png', { width: w, height: h }, dark, '#/m5', 'shortcuts'], ['compact-quizzes-' + t + '.png', { width: w, height: h }, dark, '#/quizzes', false],
        ['compact-exam-' + t + '.png', { width: w, height: h }, dark, '#/exam', false]);
    }
    // the card panel (a rule and a shortcut) and the one-box question types, desktop and phone, light and dark; a hovered card; the 3-column grids at 1440
    for (const [w, h] of [[1280, 800], [390, 844]]) for (const dark of [false, true]) {
      const t = (w > 640 ? 'desktop' : 'phone') + '-' + (dark ? 'dark' : 'light');
      shots.push(['panel-rule-' + t + '.png', { width: w, height: h }, dark, '#/m5', 'reader:#m5-rule-3'], ['panel-shortcut-' + t + '.png', { width: w, height: h }, dark, '#/m5', 'reader:#m5-short-1'],
        ['types-' + t + '.png', { width: w, height: h }, dark, '#/m5', 'types']);
    }
    shots.push(['hover-desktop-dark.png', { width: 1280, height: 800 }, true, '#/m5', 'hover:#m5-short-2'], ['hover-desktop-light.png', { width: 1280, height: 800 }, false, '#/m5', 'hover:#m5-short-2'],
      ['grid-1440-m4-rules-light.png', { width: 1440, height: 900 }, false, '#/m4', 'grid:rules'], ['grid-1440-m7-core-dark.png', { width: 1440, height: 900 }, true, '#/m7', 'grid:core'],
      ['grid-1440-m5-rules-dark.png', { width: 1440, height: 900 }, true, '#/m5', 'grid:rules']);
    for (const [file, vp, dark, h, jump] of shots) {
      const { ctx, page } = await newPage(browser, vp, { dark, dsf: 2, reduce: h === '#/m5' });
      await page.goto(BASE + h); await settle(page); await page.waitForTimeout(400);
      if (jump === 'search') { await page.click('#ov-q'); await page.keyboard.type('Cramer'); await page.waitForTimeout(250); }
      else if (jump && /^(reader|hover|grid):/.test(jump)) {
        const [kind, sel] = [jump.split(':')[0], jump.slice(jump.indexOf(':') + 1)];
        if (kind === 'grid') { await page.evaluate((id) => { const el = document.getElementById(id), nb = document.querySelector('.secnav').getBoundingClientRect().bottom; window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - nb - 8); }, sel); }
        else { await page.$eval(sel, (el) => el.scrollIntoView({ block: 'center' })); if (kind === 'reader') await page.click(sel + ' .ccard-btn'); else await page.hover(sel); }
        await page.waitForTimeout(450);
      }
      else if (jump === 'answer') { await page.evaluate(() => document.querySelector('#worked .tint').scrollIntoView({ block: 'center' })); await page.waitForTimeout(450); }
      else if (jump) {
        if (jump === 'practice') await page.evaluate(() => document.querySelectorAll('#prob-m1 details').forEach((d) => { d.open = true; }));
        if (h === '#/m5') await page.click('.secnav a[data-sec="' + jump + '"]'); // through the section nav, as a reader would
        else await page.evaluate((j) => document.getElementById(j).scrollIntoView({ block: 'start' }), jump);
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
