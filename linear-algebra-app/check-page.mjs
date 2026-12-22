// Browser check for index.html: KaTeX render errors, console errors, sideways scroll,
// the drawer, the theme, progress storage, every practice generator, the labs, the exam page, the quizzes,
// the Overview (the study map, its search, zoom and pan, deep links, phones, reduced motion), the module pages (the 80/20 layer, the card grids
// with their cap and Show more, the big view in place, the one-box question types, the column rule, the title bar that hides, back to top,
// the scrollbars), the contrast of the text and the focus ring.
//   node linear-algebra-app/check-page.mjs          (KaTeX comes from katex/, the app's own copy of the files the page names on the CDN)
//   node linear-algebra-app/check-page.mjs --cdn    (KaTeX comes from the CDN itself)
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
const CDN = process.argv.includes('--cdn'), SHOTS = arg('--shots');
const ROOT = fileURLToPath(new URL('.', import.meta.url));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf' };

const server = createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p === '/site.json') { const f = join(ROOT, '..', 'site.json'); res.writeHead(200, { 'content-type': 'application/json' }); res.end(existsSync(f) ? readFileSync(f) : '{}'); return; } // the study site's own list, which the home screen reads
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
  if (CDN) return;
  await ctx.route('https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/**', (r) => { // KaTeX's files as the page names them on the CDN, from the app's copy of them (katex/)
    const f = join(ROOT, 'katex', new URL(r.request().url()).pathname.replace(/^\/npm\/katex@0\.16\.11\/dist\//, ''));
    return opts.noKatex || !existsSync(f) ? r.fulfill({ status: 404, body: '' }) : r.fulfill({ contentType: TYPES[extname(f)] || 'application/octet-stream', body: readFileSync(f) });
  });
}
// The whole site, at its address on GitHub Pages. site.delay: a slow network; site.page: a newer page of the app; site.miss: a file that can't be had; site.pause: the app's page
// arrives in two parts, its shell first and its scripts that much later (what a slow phone shows meanwhile)
async function wholeSite() {
  const TOP = join(ROOT, '..'), APP = '/y1-s1/linear-algebra-app/', site = { delay: 0, page: '', miss: '', pause: 0 }, wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const srv = createServer(async (req, res) => {
    const p = decodeURIComponent(new URL(req.url, 'http://x').pathname); let f = join(TOP, p.replace(/^\/y1-s1\//, '')); if (p.endsWith('/')) f = join(f, 'index.html');
    if (!p.startsWith('/y1-s1/') || !f.startsWith(TOP) || !existsSync(f) || (site.miss && p.includes(site.miss))) { res.writeHead(404); res.end(); return; }
    if (p === APP && site.delay) await wait(site.delay);
    res.writeHead(200, { 'content-type': f.endsWith('.json') ? 'application/json' : TYPES[extname(f)] || 'application/octet-stream', 'cache-control': 'no-cache' });
    if (p === APP && site.pause) { const html = readFileSync(f, 'utf8'), cut = html.indexOf('<script id="la-core">'); res.write(html.slice(0, cut)); await wait(site.pause); res.end(html.slice(cut)); return; }
    res.end(p === APP && site.page ? site.page : readFileSync(f));
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r)); return { site, url: 'http://localhost:' + srv.address().port + '/y1-s1/', close: () => srv.close() };
}
async function newPage(browser, viewport, opts = {}) {
  const looks = { colorScheme: opts.dark ? 'dark' : 'light', reducedMotion: opts.reduce ? 'reduce' : 'no-preference' };
  const ctx = await browser.newContext(viewport ? { viewport, deviceScaleFactor: opts.dsf || 1, ...looks, isMobile: !!opts.mobile, hasTouch: !!opts.mobile } : { viewport: null, ...looks }); // null: the browser's own window, at its display's scaling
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
// A page change fades (a view transition: html.vt while it runs), and the page is drawn in its update (#main's data-route is the address it
// drew); it is typeset in steps (its first screen at once, the rest while the page is idle): #main gets data-ready="1" once all of it is;
// (html.mod-glide, the colour glide between modules, is gone since 18 Dec 2026: every page has one colour)
async function settle(page) {
  await page.waitForFunction(() => { const m = document.querySelector('#main'), c = document.documentElement.classList; return m.children.length > 0 && m.dataset.route === location.hash && m.dataset.ready === '1' && !c.contains('vt') && !c.contains('mod-glide'); });
  await page.waitForTimeout(60);
}
// What a press started is at its end: the app does at once whatever still waits for a fade or a frame, ends its glides, and sets the maths that is left (as it does
// before printing). For checks of what a page says; the motion itself has checks of its own, which wait for it
const done = (page) => page.evaluate(() => LA.UI.flush());
// A class name in the page without a rule in any of its styles: a Tailwind class added since styles.mjs was last run, or a slip. HOOKS only name something for the scripts
const HOOKS = new Set(['sec-t', 'sec-row', 'tview-prev', 'tview-tabs', 'tview-next', 'bv-prev', 'bv-tabs', 'bv-next', 'flow-steps', 'tex-later', 'ex-ans', 'kw-no', 'qz-got', 'vt', 'no-jt']);
const bare = (page) => page.evaluate((hooks) => {
  if (!window.__has) { const has = (window.__has = new Set()), walk = (rs) => { for (const r of rs) { if (r.selectorText) for (const m of r.selectorText.matchAll(/\.((?:\\.|[\w-]|[^\x00-\x7f])+)/g)) has.add(m[1].replace(/\\(.)/g, '$1')); if (r.cssRules) walk(r.cssRules); } }; for (const s of document.styleSheets) { try { walk(s.cssRules); } catch (e) { /* KaTeX's, from another origin */ } } }
  const out = new Set(); for (const e of document.querySelectorAll('[class]')) if (!e.closest('.katex')) for (const c of e.classList) if (!window.__has.has(c) && !hooks.includes(c)) out.add(c); return [...out];
}, [...HOOKS]);
async function audit(page, where) {
  for (const c of await bare(page)) bad(where + ': the class ' + c + ' has no style (run styles.mjs?)');
  const r = await page.evaluate(() => {
    document.querySelectorAll('#main details').forEach((d) => { d.open = true; });
    document.querySelectorAll('#main [data-tview]:not(.is-all)').forEach((tv) => { const b = tv.closest('section').querySelector('[data-action="expand-all"]'); if (b) b.click(); }); // every question type, listed open
    LA.UI.flush(); // what just opened is typeset when its toggle event comes: now, so it is checked here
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
// Where a deep link (or a link inside a page) landed: a card of a grid opens in its section's big view (its tab chosen, the big box marked and
// focused, one section open); a question type is the one shown; anything else is marked itself. The landing sits below the section nav
const LANDED = (id) => {
  const el = document.getElementById(id), nav = document.querySelector('.secnav'), grid = el && el.closest('[data-cards]');
  if (!el) return { ok: false, missing: id };
  let mark = el, land = el, ok = true;
  if (grid) {
    const sec = el.closest('section'), tab = sec.querySelector('[data-bvtab][aria-selected="true"]');
    mark = sec.querySelector('.bv-box'); land = sec.querySelector('.bigview');
    ok = sec.classList.contains('is-big') && !!tab && +tab.dataset.bvtab === [...grid.querySelectorAll(':scope > [data-card]')].indexOf(el) && document.querySelectorAll('#main section.is-big').length === 1;
  } else if (el.classList.contains('type-box')) ok = el.classList.contains('is-cur') && el.getClientRects().length > 0;
  const top = land ? land.getBoundingClientRect().top : -1, floor = nav ? nav.getBoundingClientRect().bottom : 0;
  return { ok, pulse: !!mark && mark.classList.contains('la-target'), focus: !!mark && document.activeElement === mark, top: Math.round(top), floor: Math.round(floor), below: top >= floor - 2, hash: location.hash, hist: history.length };
};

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

const ROUTES = ['#/', '#/map', '#/m1', '#/m2', '#/m3', '#/m4', '#/m5', '#/m6', '#/m7', '#/m8', '#/m9', '#/lab/transform', '#/lab/rref', '#/lab/det', '#/exam', '#/exam/xmas', '#/exam/final',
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
    await page.goto(BASE + '#/lab/transform'); await settle(page); await done(page);
    const painted = async () => page.$eval('#tf-canvas', (c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let k = 0; for (let i = 3; i < d.length; i += 16) if (d[i] > 0) k++; return { w: c.clientWidth, h: c.clientHeight, k }; });
    let pc = await painted();
    if (pc.w < 200 || Math.abs(pc.w - pc.h) > 2 || pc.k < 500) bad(tag + ' visualizer canvas not drawn: ' + JSON.stringify(pc));
    for (const pr of ['identity', 'rotation', 'shear', 'reflect', 'project', 'scale', 'singular']) {
      await page.click('[data-tf="preset"][data-p="' + pr + '"]'); await done(page);
      const txt = await page.$eval('#tf-read', (e) => e.textContent);
      const want = { identity: /every line/, rotation: /Complex eigenvalues/, shear: /only one/, reflect: /Two real/, project: /Two real/, scale: /Two real/, singular: /Two real/ }[pr];
      if (!want.test(txt)) bad(tag + ' preset ' + pr + ': readout says "' + txt.slice(0, 120) + '"');
      if (pr === 'singular' && !/invertible\?no/.test(txt.replace(/\s/g, ''))) bad(tag + ' singular preset not reported as non-invertible');
      await audit(page, tag + ' visualizer ' + pr);
    }
    await page.click('[data-tf="preset"][data-p="rotation"]');
    await page.$eval('#tf-ang', (e) => { e.value = '37'; e.dispatchEvent(new Event('input', { bubbles: true })); }); await done(page);
    if ((await page.$eval('#tf-grid input[data-r="0"][data-c="0"]', (e) => e.value)) !== 'cos 37') bad(tag + ' rotation by 37° should fill cos 37');
    await page.$eval('#tf-ang', (e) => { e.value = '60'; e.dispatchEvent(new Event('input', { bubbles: true })); }); await done(page);
    if ((await page.$eval('#tf-grid input[data-r="1"][data-c="0"]', (e) => e.value)) !== '√3/2') bad(tag + ' rotation by 60° should fill √3/2');
    await page.click('[data-tf="play"]'); await page.waitForTimeout(1900);
    if ((await page.$eval('#tf-t', (e) => e.value)) !== '1') bad(tag + ' play did not finish at t = 1');
    await page.fill('#tf-grid input[data-r="0"][data-c="1"]', 'abc'); await done(page);
    if (!(await page.$eval('#tf-err', (e) => /not a number/.test(e.textContent)))) bad(tag + ' no message for a bad entry');
    if (!(await page.$('#tf-grid .cell-bad'))) bad(tag + ' bad entry not highlighted');
    await page.fill('#tf-grid input[data-r="0"][data-c="1"]', '1/2'); await done(page);
    if (await page.$('#tf-grid .cell-bad')) bad(tag + ' highlight stays after fixing the entry');
    await page.evaluate(() => document.documentElement.classList.toggle('dark')); await page.waitForTimeout(120);
    pc = await painted(); if (pc.k < 500) bad(tag + ' canvas blank after a theme change');
    await page.evaluate(() => document.documentElement.classList.toggle('dark'));
    await audit(page, tag + ' visualizer after interactions');
    // Lab 2: RREF and systems
    await page.goto(BASE + '#/lab/rref'); await settle(page); await page.waitForTimeout(400);
    if (!(await page.$eval('#rr-out', (e) => /rank/.test(e.textContent)))) bad(tag + ' RREF lab shows no result for the example');
    for (const [m, n] of [[4, 4], [2, 3], [3, 2], [1, 1]]) {
      await page.selectOption('[data-rr="m"]', String(m)); await done(page);
      await page.selectOption('[data-rr="n"]', String(n)); await done(page);
      for (const k of ['unique', 'indeterminate', 'none']) {
        await page.click('[data-rr="rand"][data-k="' + k + '"]'); await done(page);
        const txt = await page.$eval('#rr-out', (e) => e.textContent);
        if (!/rank A/.test(txt)) bad(tag + ' RREF ' + m + '×' + n + ' ' + k + ': no ranks');
        await audit(page, tag + ' RREF ' + m + '×' + n + ' ' + k);
      }
    }
    await page.click('[data-rr="aug"]'); await done(page);
    await page.selectOption('[data-rr="m"]', '4'); await done(page); await page.selectOption('[data-rr="n"]', '5'); await done(page);
    for (let i = 0; i < 3; i++) { await page.click('[data-rr="rand"][data-k="matrix"]'); await done(page); await audit(page, tag + ' RREF matrix 4×5 #' + i); }
    if ((await page.$$('#rr-grid input.cell')).length !== 20) bad(tag + ' 4×5 grid should have 20 boxes');
    await page.fill('#rr-grid input[data-r="0"][data-c="0"]', '1/0'); await page.waitForTimeout(450);
    if (!(await page.$eval('#rr-err', (e) => /divides by zero/.test(e.textContent)))) bad(tag + ' RREF: no message for 1/0');
    await page.click('[data-rr="clear"]'); await page.waitForTimeout(400);
    if (!(await page.$eval('#rr-out', (e) => /rank/.test(e.textContent)))) bad(tag + ' RREF: the zero matrix should still give a rank');
    await audit(page, tag + ' RREF cleared');
    await page.click('[data-rr="aug"]'); await done(page);
    // Lab 3: determinants and inverses
    await page.goto(BASE + '#/lab/det'); await settle(page); await page.waitForTimeout(400);
    for (const n of [1, 2, 3, 4]) {
      await page.selectOption('[data-dt="n"]', String(n)); await done(page);
      for (const method of ['cofactor', 'rows']) {
        await page.selectOption('[data-dt="method"]', method); await done(page);
        for (const which of ['rand', 'rand-sing']) {
          if (n === 1 && which === 'rand-sing') continue;
          await page.click('[data-dt="' + which + '"]'); await done(page);
          const dTxt = await page.$eval('#dt-det', (e) => e.textContent), iTxt = await page.$eval('#dt-inv', (e) => e.textContent);
          if (which === 'rand-sing' && !/singular/.test(dTxt + iTxt)) bad(tag + ' det ' + n + ' ' + method + ': singular matrix not reported');
          if (which === 'rand' && !/Check/.test(iTxt)) bad(tag + ' det ' + n + ' ' + method + ': no inverse shown');
          await audit(page, tag + ' det ' + n + '×' + n + ' ' + method + ' ' + which);
        }
      }
      if (n >= 3) {
        await page.selectOption('[data-dt="method"]', 'cofactor'); await done(page);
        for (const line of ['r2', 'c' + n, 'best']) { await page.selectOption('[data-dt="line"]', line); await done(page); await audit(page, tag + ' det ' + n + ' along ' + line); }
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
    // a whole Christmas paper, no timer: answers open at once. It is always the four problems of the last two Christmas
    // exams, [1]–[4], so the Christmas mode has no Questions menu
    await page.click('[data-ex="mode"][data-m="xmas"]');
    if (await page.$('[data-ex="count"]')) bad(tag + ' the Christmas mode should have no Questions menu');
    await page.selectOption('[data-ex="timer"]', '0');
    await page.click('[data-ex="new"]'); await page.waitForTimeout(500);
    const n1 = await page.$$eval('#ex-paper section', (s) => s.length);
    if (n1 !== 4) bad(tag + ' Christmas paper should have 4 problems, has ' + n1);
    const titles = await page.$$eval('#ex-paper section h2', (h) => h.map((x) => x.textContent).join(' | '));
    if (/LDU|least-squares|MATLAB|Eigenvalues/.test(titles)) bad(tag + ' Christmas paper has a final-only question: ' + titles);
    if (!/^\[1\] Four matrices[^|]*\| \[2\] A linear map[^|]*\| \[3\] Four equations[^|]*\| \[4\] A 4×4 determinant/.test(titles)) bad(tag + ' Christmas paper: ' + titles);
    const pts = await page.$$eval('#ex-paper section h2 + span', (s) => s.map((x) => x.textContent).join(' '));
    if (pts !== '37 pt 24 pt 20 pt 19 pt') bad(tag + ' Christmas paper points: ' + pts);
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
    // the past papers (20 Dec 2026): five, in two lists, locked behind the study site's password until it is given here or on the
    // Quizzes page; with SITE_PASSWORD, unlock here and take one against its own clock: its title and points in the bar, the
    // answers locked until Finish, marked by hand out of its points
    const rows = await page.$$eval('#ex-past .sec-row', (r) => r.map((x) => x.textContent));
    if (rows.length !== 5 || !/Christmas exam AY2025/.test(rows[0]) || !/Remedial exam AY2023/.test(rows[4])) bad(tag + ' past papers: ' + rows.length + ' rows');
    if (!(await page.$('#ex-unlock')) || (await page.$$('[data-ex="past"]')).length) bad(tag + ' past papers should be locked, with a password form');
    if (PW) {
      try {
        await page.fill('#ex-pw', PW); await page.click('#ex-unlock [type="submit"]');
        await page.waitForSelector('[data-ex="past"]', { timeout: 20000 });
      } catch (e) { bad(tag + ' past papers: unlocking failed'); }
      if ((await page.$$('[data-ex="past"]')).length !== 5 || await page.$('#ex-unlock')) bad(tag + ' past papers: not every paper opened');
      await page.click('[data-ex="past"][data-id="p2025"]'); await page.waitForTimeout(600);
      const bar = await page.$eval('#ex-bar', (e) => e.textContent);
      if (!/Christmas exam AY2025/.test(bar) || !/4 questions · 100 pt/.test(bar) || !(await page.$('#ex-clock'))) bad(tag + ' past paper bar: ' + bar.slice(0, 80));
      await page.click('#exq-0 details summary'); await page.waitForTimeout(150);
      if (await page.$eval('#exq-0 details', (d) => d.open)) bad(tag + ' past paper: an answer opened during the timer');
      await page.click('[data-ex="finish"]'); await page.waitForTimeout(200);
      await page.click('#exq-0 details summary'); await page.waitForTimeout(150);
      if (!(await page.$eval('#exq-0 details', (d) => d.open))) bad(tag + ' past paper: answer still locked after Finish');
      await page.click('[data-ex="mark"][data-q="0"][data-v="1"]'); await page.waitForTimeout(100);
      const pts0 = await page.$eval('#exq-0 h2 + span', (e) => e.textContent);
      if (!(await page.$eval('#ex-score', (e, p0) => new RegExp('Self-marked: ' + parseInt(p0, 10) + ' / 100').test(e.textContent), pts0))) bad(tag + ' past paper: the score');
      await audit(page, tag + ' past paper after Finish');
      await page.goto(BASE + '#/m1'); await settle(page); await page.goto(BASE + '#/exam'); await settle(page);
      if ((await page.$$('[data-ex="past"]')).length !== 5) bad(tag + ' past papers locked again after a change of page');
    }
    // the bank: one question of each type
    const types = await page.$$eval('[data-ex="bank"]', (b) => b.map((x) => x.dataset.t));
    if (types.length < 11) bad(tag + ' bank has ' + types.length + ' types');
    for (const t of types) { await page.click('[data-ex="bank"][data-t="' + t + '"]'); await page.waitForTimeout(250); await audit(page, tag + ' bank ' + t); }
    // leaving and coming back keeps the paper: the last one taken (with SITE_PASSWORD, the AY2025 paper's four questions)
    await page.goto(BASE + '#/m1'); await settle(page); await page.goto(BASE + '#/exam'); await settle(page);
    const kept = await page.$$eval('#ex-paper section', (s) => s.length);
    if (kept !== (PW ? 4 : 6) || (PW && !/Christmas exam AY2025/.test(await page.$eval('#ex-bar', (e) => e.textContent)))) bad(tag + ' paper lost after leaving the page (' + kept + ' questions)');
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
          for (let g = 0; g < 8; g++) { const z = await cur(i, j); if (z.r === r && z.c === c) return done(page); await page.click(sel('[data-d="' + (z.r !== r ? 'r' : 'c') + ((z.r !== r ? z.r < r : z.c < c) ? '+' : '-') + '"]')); }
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
      await page.click('#qz-bar [data-qz="finish"]'); await done(page);
      for (const { i, j, type } of plan) if (type === 'self') await page.click('[data-q="' + i + '"][data-k="' + j + '"][data-qz="self"][data-v="1"]');
      const z = await qstate(page), txt = await page.$eval('#qz-state', (e) => e.textContent), sc = await page.$eval('#qz-score', (e) => e.textContent);
      if (!z.finished || txt !== 'Marked: ' + z.n + ' of ' + z.n + ' right' || !sc.includes(z.n + ' / ' + z.n)) bad(tag + ' ' + z.title + ' #' + z.seed + ': right answers typed in, but "' + txt + '"');
      if ((await page.$$('#qz-run .cell-bad')).length) bad(tag + ' ' + z.title + ': a right entry is marked wrong');
      if ((await page.$$('#qz-run details:not([open])')).length) bad(tag + ' ' + z.title + ': the solutions are not open after marking');
    }
    const start = async (page, tpl, mode, timer) => { // "tf:det": True or false, about determinants; "past:p25-14": like that earlier year's quiz
      await page.goto(BASE + '#/quizzes'); await settle(page);
      const tf = /^tf(:|$)/.test(tpl), past = /^past:/.test(tpl);
      await page.click('[data-qz="tpl"][data-v="' + (tf ? 'tf' : past ? 'past' : tpl) + '"]');
      if (tf) await page.click('[data-qz="tftopic"][data-v="' + (tpl.split(':')[1] || 'all') + '"]');
      if (past) await page.click('[data-qz="pastpick"][data-v="' + tpl.split(':')[1] + '"]');
      await page.click('[data-qz="mode"][data-v="' + mode + '"]');
      if (mode === 'test') await page.selectOption('[data-qz="timer"]', String(timer));
      await page.click('[data-qz="new"]'); await page.waitForFunction(() => document.getElementById('qz-bar')); await settle(page);
    };
    for (const [label, vp, dark] of [['phone 360', { width: 360, height: 760 }, false], ['phone 360 dark', { width: 360, height: 760 }, true], ['phone 390', { width: 390, height: 844 }, false],
      ['phone 390 dark', { width: 390, height: 844 }, true], ['desktop', { width: 1280, height: 900 }, false], ['desktop dark', { width: 1280, height: 900 }, true]]) {
      const { ctx, page } = await newPage(browser, vp, { dark, unlockKey: RAW });
      await page.goto(BASE + '#/quizzes'); await settle(page);
      if (RAW) await opened(page);
      if ((await page.evaluate(() => document.documentElement.classList.contains('dark'))) !== dark) bad(label + ': wrong theme');
      if (!(await page.$('#sidebar [data-nav="#/quizzes"][aria-current="page"]'))) bad(label + ': Quizzes not marked in the sidebar');
      await audit(page, label + ' quizzes hub');
      // the earlier years' quizzes (21 Dec 2026): folded at first behind Show more and opened in place (clip-path and transforms, no
      // height animation); by year, AY2025 then AY2024, each by quiz number, one line (44 px) a quiz; the note names Classes 35–58.
      // "Like an earlier year's quiz" groups its choices the same way, and says what the chosen one asks
      {
        const f0 = await page.evaluate(() => { const box = document.getElementById('qz-past-fold'), b = document.querySelector('[data-qz="pastfold"]');
          return { hidden: box.hidden, exp: b.getAttribute('aria-expanded'), ctl: b.getAttribute('aria-controls'), lbl: b.textContent, note: document.getElementById('qz-past').textContent }; });
        if (!f0.hidden || f0.exp !== 'false' || f0.ctl !== 'qz-past-fold' || !/Show more/.test(f0.lbl) || !/10 quizzes/.test(f0.lbl)) bad(label + ': the earlier years\' quizzes should start folded behind Show more: ' + JSON.stringify(f0).slice(0, 200));
        if (!/Classes 35–58/.test(f0.note) || /45–52/.test(f0.note)) bad(label + ': the note under the earlier years\' quizzes: ' + f0.note.slice(-160));
        await page.click('[data-qz="pastfold"]');
        const anim = await page.evaluate(() => document.getAnimations().flatMap((a) => (a.effect && a.effect.getKeyframes ? a.effect.getKeyframes() : []).flatMap((k) => Object.keys(k))));
        if (!anim.includes('clipPath') || anim.some((k) => ['height', 'top', 'maxHeight', 'gridTemplateRows'].includes(k))) bad(label + ': the fold should open with clip-path and transforms only: ' + [...new Set(anim)]);
        await page.waitForTimeout(450);
        const f1 = await page.evaluate(() => ({ hidden: document.getElementById('qz-past-fold').hidden, exp: document.querySelector('[data-qz="pastfold"]').getAttribute('aria-expanded'),
          lbl: document.querySelector('[data-qz="pastfold"]').textContent, yrs: [...document.querySelectorAll('#qz-past-fold .past-yr')].map((x) => x.textContent),
          rows: [...document.querySelectorAll('#qz-past-fold .past-row')].map((a) => ({ href: a.getAttribute('href'), h: Math.round(a.getBoundingClientRect().height), top: [...a.children].map((c) => Math.round(c.getBoundingClientRect().top + c.getBoundingClientRect().height / 2)) })) }));
        const want = ['p25-12', 'p25-13', 'p25-14', 'p25-15', 'p24-07', 'p24-08', 'p24-09', 'p24-10', 'p24-11', 'p24-12'].map((x) => '#/quizzes/' + x);
        if (f1.hidden || f1.exp !== 'true' || !/Show less/.test(f1.lbl) || f1.yrs.join() !== 'AY2025,AY2024' || f1.rows.map((r) => r.href).join() !== want.join()) bad(label + ': the earlier years\' quizzes, opened: ' + JSON.stringify(f1).slice(0, 300));
        if (f1.rows.some((r) => r.h < 44 || r.h > 48 || Math.max(...r.top) - Math.min(...r.top) > 2)) bad(label + ': each earlier quiz should be one line, 44 px tall: ' + JSON.stringify(f1.rows.map((r) => [r.h, r.top])).slice(0, 200));
        await audit(page, label + ' quizzes hub, the earlier years\' quizzes open');
        await page.click('[data-qz="pastfold"]'); await page.waitForTimeout(450);
        if (!(await page.$eval('#qz-past-fold', (b) => b.hidden)) || (await page.$eval('[data-qz="pastfold"]', (b) => b.getAttribute('aria-expanded'))) !== 'false') bad(label + ': Show less should fold them again');
        await page.click('[data-qz="tpl"][data-v="past"]'); await page.waitForTimeout(200);
        const pk = await page.evaluate(() => ({ yrs: [...document.querySelectorAll('#qz-pastpick .past-yr')].map((x) => x.textContent), ids: [...document.querySelectorAll('#qz-pastpick [data-qz="pastpick"]')].map((b) => b.dataset.v),
          tall: [...document.querySelectorAll('#qz-pastpick .opt')].map((b) => Math.round(b.getBoundingClientRect().height)), on: [...document.querySelectorAll('#qz-pastpick [aria-pressed="true"]')].map((b) => b.dataset.v), desc: (document.getElementById('qz-pastdesc') || {}).textContent || '' }));
        if (pk.yrs.join() !== 'AY2025,AY2024' || pk.ids.map((x) => '#/quizzes/' + x).join() !== want.join() || pk.on.length !== 1 || !pk.desc.startsWith(pk.on[0].replace('p25-', 'AY2025 Quiz ').replace('p24-', 'AY2024 Quiz ').replace(/Quiz 0/, 'Quiz ')))
          bad(label + ': "Like which" should list the earlier quizzes by year and quiz number, and describe the chosen one: ' + JSON.stringify(pk).slice(0, 240));
        if (pk.tall.some((h) => h < 44 || h > 48)) bad(label + ': each choice of "Like which" should be one line, 44 px tall: ' + pk.tall.join());
        await audit(page, label + ' quizzes hub, "Like which"');
        await page.click('[data-qz="tpl"][data-v="like:11"]'); await page.waitForTimeout(150);
      }
      await page.goto(BASE + '#/quizzes/11'); await settle(page);
      const secs = await page.$$eval('#main section', (s) => s.length);
      if (secs < 9) bad(label + ' Quiz 11 page: ' + secs + ' sections (sheet and follow-ups)');
      if (RAW ? !(await page.$('#sq-2')) || (await page.$('#qz-unlock')) : !(await page.$('#qz-unlock')) || (await page.$('#sq-0'))) bad(label + ' Quiz 11 page: the sheet should be ' + (RAW ? 'open' : 'locked'));
      if (!(await page.$('#sidebar [data-nav="#/quizzes"][aria-current="page"]'))) bad(label + ': Quizzes not marked on the Quiz 11 page');
      await audit(page, label + ' Quiz 11 page, every answer open');
      await page.goto(BASE + '#/quizzes/12'); await settle(page);
      if (RAW ? !(await page.$('#sq-2')) : !(await page.$('#qz-unlock'))) bad(label + ' Quiz 12 page: the sheet should be ' + (RAW ? 'open' : 'locked'));
      await audit(page, label + ' Quiz 12 page, every answer open');
      // an earlier year's quiz (20 Dec 2026): its sheet open or locked, no follow-ups, its own name and template
      await page.goto(BASE + '#/quizzes/p25-15'); await settle(page);
      if (RAW ? !(await page.$('#sq-2')) || (await page.$('#qz-unlock')) : !(await page.$('#qz-unlock')) || (await page.$('#sq-0'))) bad(label + ' AY2025 Quiz 15 page: the sheet should be ' + (RAW ? 'open' : 'locked'));
      if ((await page.$('#fu-A')) || !/AY2025 Quiz 15/.test(await page.$eval('#main h1', (e) => e.textContent)) || !(await page.$('[data-qz="like"][data-v="like:p25-15"]'))) bad(label + ' AY2025 Quiz 15 page: its name, no follow-ups, and New quiz like it');
      if (!(await page.$('#sidebar [data-nav="#/quizzes"][aria-current="page"]'))) bad(label + ': Quizzes not marked on the AY2025 Quiz 15 page');
      await audit(page, label + ' AY2025 Quiz 15 page, every answer open');
      for (const tpl of ['like:11', 'like:12', 'mixed', 'mistakes', 'tf:det', 'tf']) {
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

    // with reduced motion the earlier years' quizzes open and close at once, with no animation
    {
      const { ctx, page } = await newPage(browser, { width: 390, height: 844 }, { reduce: true });
      await page.goto(BASE + '#/quizzes'); await settle(page);
      await page.click('[data-qz="pastfold"]');
      const an = await page.evaluate(() => ({ n: document.getAnimations().length, hidden: document.getElementById('qz-past-fold').hidden }));
      if (an.hidden || an.n) bad('reduced motion: the earlier years\' quizzes should open at once, with no animation (' + an.n + ' running)');
      await page.click('[data-qz="pastfold"]');
      if (!(await page.$eval('#qz-past-fold', (b) => b.hidden))) bad('reduced motion: and close at once');
      await ctx.close();
    }

    // every template and every real sheet through the boxes, then slips, the timer, storage (phone 390)
    const { ctx, page } = await newPage(browser, { width: 390, height: 844 }, { unlockKey: RAW });
    if (page.clock) await page.clock.install();
    const TPLS = ['like:11', 'like:12', 'like:12', 'like:17', 'like:17', 'mistakes', 'mistakes', 'mixed', 'mixed', 'mixed', 'mixed', 'tf:mat', 'tf:det', 'tf:sys', 'tf', 'past:p25-14', 'past:p24-10', 'past:p25-15', 'past:p24-11',
      'past:p24-07', 'past:p25-12', 'past:p24-08', 'past:p25-13', 'past:p24-09', 'past:p24-12'];
    for (const tpl of TPLS) {
      await start(page, tpl, 'test', 0);
      if (!/so far/.test(await page.$eval('#qz-bar', (e) => e.textContent))) bad(tpl + ': with the timer off the clock should count up');
      await finishAndCheck(page, 'phone 390', await answerAll(page));
    }
    const REAL = (RAW ? ['sheet:11', 'sheet:12', 'sheet:p25-14', 'sheet:p24-10', 'sheet:p25-15', 'sheet:p24-11', 'sheet:p24-07', 'sheet:p25-12', 'sheet:p24-08', 'sheet:p25-13', 'sheet:p24-09', 'sheet:p24-12', 'sheet:17'] : []).concat(['fu:11:A', 'fu:11:B', 'fu:12:A', 'fu:12:B', 'fu:17:A', 'fu:17:B']);
    for (const v of REAL) {
      await page.goto(BASE + '#/quizzes/' + v.split(':')[1]); await settle(page);
      await page.click('[data-qz="take"][data-v="' + v + '"]'); await page.waitForFunction(() => document.getElementById('qz-bar')); await settle(page);
      await finishAndCheck(page, 'phone 390 ' + v, await answerAll(page));
    }
    // slips are named, empty answers need a second Finish, answers survive leaving the page
    await page.goto(BASE + '#/quizzes/11'); await settle(page);
    await page.click('[data-qz="take"][data-v="fu:11:B"]'); await page.waitForFunction(() => document.getElementById('qz-bar')); await settle(page);
    await page.fill('[data-q="0"][data-k="0"][data-f="0"]', '2'); await page.fill('[data-q="0"][data-k="0"][data-f="1"]', '3');
    await page.fill('[data-q="1"][data-k="0"][data-f="v"]', '−3');
    await page.goto(BASE + '#/m1'); await settle(page); await page.goto(BASE + '#/quizzes/run'); await settle(page);
    if ((await page.$eval('[data-q="1"][data-k="0"][data-f="v"]', (e) => e.value)) !== '−3') bad('a typed answer was lost after leaving the page');
    await page.click('#qz-bar [data-qz="finish"]'); await done(page);
    if (!/still empty/.test(await page.$eval('#qz-msg', (e) => e.textContent))) bad('no warning about empty answers');
    if ((await qstate(page)).finished) bad('marked although answers were empty and Finish was pressed once');
    await page.click('#qz-bar [data-qz="finish"]'); await done(page);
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
    const nh = await page.evaluate(() => LA.UI.store.quiz.hist.length), shown = () => page.$$eval('#qz-hist li', (l) => l.filter((x) => x.getClientRects().length).length), rows = await shown();
    if (nh < TPLS.length + REAL.length + 2) bad('scores not kept after a reload: ' + nh);
    if (rows !== 8) bad('the Scores list should show the newest 8 at first, shows ' + rows);
    const lab = () => page.$eval('[data-qz="showall"]', (b) => b.textContent + ' ' + b.getAttribute('aria-expanded'));
    if ((await lab()) !== 'Show all ' + nh + ' false') bad('the button for the older scores: ' + (await lab()));
    await page.click('[data-qz="showall"]'); await done(page); if ((await shown()) !== nh || (await lab()) !== 'Show fewer true') bad('Show all does not list every score: ' + (await shown()) + ', ' + (await lab()));
    await page.click('[data-qz="showall"]'); await done(page); if ((await shown()) !== 8) bad('Show fewer should leave the newest 8: ' + (await shown())); await page.click('[data-qz="showall"]'); await done(page);
    if (page.clock && !/time ran out/.test(await page.$eval('#qz-hist li', (e) => e.textContent))) bad('the newest score should say the time ran out');
    const first = await page.$eval('#qz-hist li', (e) => e.textContent);
    await page.click('#qz-hist [data-qz="retake"]'); await page.waitForFunction(() => document.getElementById('qz-bar'));
    const z = await qstate(page);
    if (!z.running || !first.startsWith(z.title)) bad('Retake did not start "' + first.slice(0, 30) + '" (got ' + z.title + ')');
    await page.goto(BASE + '#/quizzes'); await settle(page);
    await page.click('[data-qz="clear"]'); await done(page); if ((await page.$$('#qz-hist li')).length === 0 || !/Press again/.test(await page.$eval('[data-qz="clear"]', (b) => b.textContent))) bad('scores cleared on the first press, or it does not ask again');
    await page.click('[data-qz="clear"]'); await done(page); if ((await page.$$('#qz-hist li')).length !== 0) bad('scores not cleared on the second press');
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

    // True or false: its topics (kept with the other choices), a quiz of one topic with a verdict for every claim and a steps box only
    // where there is working, one True/False choice per claim, marked when the test is finished
    for (const [label, vp, dark] of [['phone 390', { width: 390, height: 844 }, false], ['phone 360 dark', { width: 360, height: 760 }, true], ['desktop', { width: 1280, height: 900 }, false]]) {
      const { ctx, page } = await newPage(browser, vp, { dark });
      await page.goto(BASE + '#/quizzes'); await settle(page);
      if (await page.$('#qz-tf')) bad(label + ': the true-or-false topics show before True or false is chosen');
      await page.click('[data-qz="tpl"][data-v="tf"]');
      const tps = await page.$$eval('#qz-tf [data-qz="tftopic"]', (b) => b.map((x) => x.dataset.v + ':' + x.getAttribute('aria-pressed')));
      if (tps.join() !== 'mat:false,det:false,sys:false,all:true') bad(label + ': the topics and the default (all topics): ' + tps.join());
      await page.click('[data-qz="tftopic"][data-v="det"]');
      if ((await page.$eval('#qz-tf [aria-pressed="true"]', (b) => b.dataset.v)) !== 'det') bad(label + ': choosing Determinants');
      if ((await page.evaluate(() => document.activeElement && document.activeElement.dataset.v)) !== 'det') bad(label + ': the focus should stay on the topic chosen');
      await audit(page, label + ' true or false, its topics');
      await page.reload(); await settle(page);
      if ((await page.$eval('[data-qz="tpl"][aria-pressed="true"]', (b) => b.dataset.v)) !== 'tf' || (await page.$eval('#qz-tf [aria-pressed="true"]', (b) => b.dataset.v)) !== 'det') bad(label + ': True or false and its topic not kept after a reload');
      await page.click('[data-qz="tpl"][data-v="mixed"]'); await done(page);
      if (await page.$('#qz-tf')) bad(label + ': the topics stay after another template is chosen');
      await page.click('[data-qz="tpl"][data-v="tf"]');
      await page.click('[data-qz="mode"][data-v="practice"]'); await page.click('[data-qz="new"]'); await page.waitForFunction(() => document.getElementById('qz-bar')); await settle(page);
      const pz = await page.evaluate(() => {
        const z = LA.QUIZUI.state().quiz, det = new Set(LA.TF.families('det').map((f) => 'True or false · ' + f.title));
        return { title: z.title, n: z.questions.length, tags: z.questions.every((q) => det.has(q.tag)), withSteps: z.questions.filter((q) => q.steps.length).length, verdicts: z.questions.every((q) => /^<p><strong>(True|False)\.<\/strong>/.test(q.answer)) };
      });
      const dom = await page.evaluate(() => ({ answers: document.querySelectorAll('#qz-run details.tint').length, steps: [...document.querySelectorAll('#qz-run summary')].filter((x) => /Step-by-step/.test(x.textContent)).length }));
      if (pz.title !== 'True or false: determinants' || pz.n !== 10 || !pz.tags || !pz.verdicts) bad(label + ': a true-or-false quiz about determinants: ' + JSON.stringify(pz));
      if (dom.answers !== 10 || dom.steps !== pz.withSteps) bad(label + ': an answer for every claim and a steps box only where there is working: ' + JSON.stringify(dom) + ', ' + pz.withSteps + ' with steps');
      await audit(page, label + ' true or false practice, every answer open');
      await start(page, 'tf:mat', 'test', 0);
      const keys = await page.evaluate(() => LA.QUIZUI.state().quiz.questions.map((q) => q.keys.map((k) => k.type + ':' + (k.options || []).join('/')).join()));
      if (keys.length !== 10 || keys.some((k) => k !== 'choice:True/False')) bad(label + ': each claim should have one True/False choice: ' + keys.join(' '));
      const plan = await answerAll(page), w = 1 - plan[0].want;
      await page.click('[data-q="0"][data-k="0"][data-qz="choice"][data-v="' + w + '"]');
      if ((await page.$eval('[data-q="0"][data-k="0"][data-qz="choice"][data-v="' + w + '"]', (b) => b.getAttribute('aria-pressed'))) !== 'true') bad(label + ': the tapped choice is not shown pressed');
      await page.click('#qz-bar [data-qz="finish"]'); await done(page);
      const st = await page.$eval('#qz-state', (e) => e.textContent);
      if (st !== 'Marked: 9 of 10 right') bad(label + ': one wrong claim of ten: "' + st + '"');
      const k0 = await page.$eval('#kw-0-0', (e) => e.textContent);
      if (!/Not right/.test(k0) || !k0.includes('Answer: ' + (plan[0].want === 0 ? 'True' : 'False'))) bad(label + ': the wrong claim should say so and give the answer: ' + k0);
      await audit(page, label + ' true or false test, marked');
      await ctx.close();
    }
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

  console.log('The home screen: its title on every kind of day (Japan\'s calendar, the study site\'s dates), its cards at six sizes without an overlap or a wrapped heading, the counts, a product to touch, New numbers, the search over the cards, Carry on after real visits, the whole card as a link, the keyboard, the motion and the small map that opens into the large one');
  {
    const DAYS = [['2026-12-23T03:00:00Z', '2 days to the Christmas exam', 'あと2日', '#/exam/xmas'], ['2026-12-24T14:59:00Z', 'The Christmas exam is tomorrow', 'あと1日', '#/exam/xmas'], ['2026-12-24T15:01:00Z', 'The Christmas exam is today', '本番', '#/exam/xmas'],
      ['2026-12-26T03:00:00Z', 'Next: the final exam', '期末試験', '#/exam/final'], ['2026-11-30T03:00:00Z', '25 days to the Christmas exam', 'あと25日', '#/exam/xmas']];
    const HEAD = () => { const h = document.querySelector('.hm-title'), j = h.querySelector('.jn'), t = h.firstChild.data, r = document.createRange(); r.selectNodeContents(h); const q = document.querySelector('.ov-search').getBoundingClientRect(), hit = (a, b) => a.left < b.right - 0.5 && a.right > b.left + 0.5 && a.top < b.bottom - 0.5 && a.bottom > b.top + 0.5;
      return { title: t, ja: j ? [...j.childNodes].map((n) => (n.nodeType === 1 ? n.firstChild.data : n.data)).join('') : '', go: document.querySelector('.hm-acts a').getAttribute('href'), over: [...r.getClientRects(), ...document.querySelector('.hm-about').getClientRects(), ...document.querySelector('.hm-acts').getClientRects()].some((x) => hit(x, q)), sky: (() => { const y = document.querySelector('.yk'); if (getComputedStyle(y).display === 'none') return ''; const b = y.querySelector('.jn').getBoundingClientRect(), w = ['.hm-k', '.hm-title', '.hm-about'].flatMap((s) => { const g = document.createRange(); g.selectNodeContents(document.querySelector(s)); return [...g.getClientRects()]; }).concat([...document.querySelectorAll('.hm-acts > *, .ov-search, .hs-s, .hs-l')].map((e) => e.getBoundingClientRect())); return b.height < 40 || b.width > 30 || b.right > innerWidth || w.some((x) => hit(b, { left: x.left - 4, right: x.right + 4, top: x.top, bottom: x.bottom })) ? 'in the way' : 'there'; })(), lines: Math.round(h.getBoundingClientRect().height / parseFloat(getComputedStyle(h).lineHeight)), wide: document.documentElement.scrollWidth - innerWidth }; };
    const CARDS = () => { const box = (id) => { const r = document.getElementById(id).getBoundingClientRect(); return { l: Math.round(r.left), t: Math.round(r.top + scrollY), r: Math.round(r.right), b: Math.round(r.bottom + scrollY) }; }, ids = ['hm-next', 'hm-last', 'hm-asked', 'hm-touch', 'hm-days', 'hm-map'], b = Object.fromEntries(ids.map((i) => [i, box(i)])), out = [];
      for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) { const p = b[ids[i]], q = b[ids[j]]; if (p.l < q.r && p.r > q.l && p.t < q.b && p.b > q.t) out.push(ids[i] + ' and ' + ids[j] + ' overlap'); }
      document.querySelectorAll('.hm-tile').forEach((t) => { if (t.scrollWidth > t.clientWidth + 1 || t.scrollHeight > t.clientHeight + 1) out.push(t.id + ' holds more than it shows'); const h = t.querySelector('.hm-h'); if (h.getBoundingClientRect().height > 24) out.push('the heading of ' + t.id + ' wraps'); const n = t.querySelector('.hm-note'); if (n && n.offsetWidth && n.getBoundingClientRect().left < h.getBoundingClientRect().right + 6) out.push('the heading of ' + t.id + ' meets its note'); });
      const mx = document.querySelector('.hm-mx'), inner = mx.getBoundingClientRect(), P = document.querySelector('.mx-P').getBoundingClientRect(), A = document.querySelector('.mx-A').getBoundingClientRect(), br = parseFloat(getComputedStyle(document.querySelector('.mx-A'), '::before').fontSize) * 0.56; if (A.left - br < inner.left - 6 || P.right + br > inner.right + 6) out.push('the product is wider than its card ' + JSON.stringify([A.left - br, inner.left, P.right + br, inner.right].map(Math.round)));
      return { b, out }; };
    const SUMS = () => { // the line under the product against the entries drawn, and the highlights against the cells they stand on
      const c = (k) => [...document.querySelectorAll('.mx-' + k + ' .mx-c')], n = (e) => +e.textContent.replace('−', '-'), A = c('A').map(n), B = c('B').map(n), P = c('P').map(n), on = c('P').findIndex((e) => e.getAttribute('aria-pressed') === 'true'), i = on >> 1, j = on & 1, out = [];
      [0, 1, 2, 3].forEach((k) => { const r = k >> 1, q = k & 1; if (A[2 * r] * B[q] + A[2 * r + 1] * B[2 + q] !== P[k]) out.push('entry ' + k + ' is wrong'); });
      const s = document.querySelector('#hm-working').textContent, m = /^row (\d) × column (\d): \(?(−?\d+)\)?·\(?(−?\d+)\)? \+ \(?(−?\d+)\)?·\(?(−?\d+)\)? = (−?\d+)$/.exec(s), v = m && m.slice(1).map((x) => +x.replace('−', '-')); if (!v || v[0] !== i + 1 || v[1] !== j + 1 || v[2] * v[3] + v[4] * v[5] !== v[6] || v[6] !== P[on]) out.push('the line says ' + s);
      const at = (e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }, near = (a, b) => a.every((x, k) => Math.abs(x - b[k]) < 1.5), join = (x, y) => { const p = at(x), q = at(y); return [Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[2], q[2]), Math.max(p[3], q[3])]; }, hl = (k) => at(document.querySelector('.mx-' + k + ' .mx-hl'));
      if (!near(hl('A'), join(c('A')[2 * i], c('A')[2 * i + 1])) || !near(hl('B'), join(c('B')[j], c('B')[2 + j])) || !near(hl('P'), at(c('P')[on]))) out.push('the highlights do not stand on row ' + (i + 1) + ', column ' + (j + 1)); return { out, on, all: [...A, ...B].join() }; };
    const rest = (page) => page.waitForFunction(() => !document.getAnimations().some((a) => a.playState === 'running'));
    const errs = (page, tag) => { for (const e of page.errors.splice(0)) bad(tag + ': ' + e); };
    await Promise.all([[1536, 736, true, false], [1280, 800, false, false], [1024, 768, true, false], [820, 1180, false, false], [390, 844, true, false], [360, 740, false, true]].map(async ([w, h, dark, reduce]) => {
      const { ctx, page } = await newPage(browser, { width: w, height: h }, { dark, reduce, mobile: w < 1000 }), tag = 'home ' + w + (dark ? ' dark' : '') + (reduce ? ', reduced motion' : ''), home = async () => { await page.goto('about:blank'); await page.goto(BASE + '#/'); await settle(page); await page.evaluate(() => document.fonts.ready); await rest(page); };
      for (const [t, title, ja, go] of DAYS) { // the title on every kind of day, clear of the search box
        await page.clock.setFixedTime(new Date(t)); await home(); const s = await page.evaluate(HEAD);
        if (s.title !== title || s.ja !== ja || s.go !== go) bad(tag + ' at ' + t + ': ' + JSON.stringify(s)); if (s.sky !== (dark ? 'there' : '')) bad(tag + ' at ' + t + ': the sky\'s name is ' + (s.sky || 'not there')); if (s.over || s.wide > 0 || s.lines > (w < 720 ? 3 : 2)) bad(tag + ' at ' + t + ': the title and the search get in each other\'s way ' + JSON.stringify(s));
        const c = await page.evaluate(CARDS); for (const x of c.out) bad(tag + ' at ' + t + ': ' + x);
        if (t === DAYS[0][0]) { const { b } = c, same = (...l) => new Set(l.map((x) => b[x].t)).size === 1; // where the cards stand
          const ok = w >= 1400 ? same('hm-next', 'hm-asked', 'hm-touch') && same('hm-last', 'hm-days', 'hm-map') && b['hm-last'].t > b['hm-next'].b : w >= 720 ? same('hm-next', 'hm-asked') && same('hm-last', 'hm-days') && same('hm-touch', 'hm-map') && b['hm-last'].t > b['hm-next'].b && b['hm-map'].t > b['hm-last'].b : ['hm-next', 'hm-last', 'hm-asked', 'hm-touch', 'hm-days', 'hm-map'].every((id, k, l) => !k || b[id].t >= b[l[k - 1]].b);
          if (!ok) bad(tag + ': the cards do not stand in their places ' + JSON.stringify(b)); if (w === 1536 && b['hm-map'].b > h) bad(tag + ': the cards should all fit on a laptop\'s screen, not end at ' + b['hm-map'].b); }
      }
      await page.clock.setFixedTime(new Date(DAYS[0][0])); await home();
      // what the tests ask: the numbers, the widths, and the line below, which follows the pointer or the focus
      const ask = await page.evaluate(() => { const a = LA.HOME.asked(), l = [...document.querySelectorAll('.hm-col')].map((c) => ({ m: c.getAttribute('href').slice(2), n: +c.querySelector('b').textContent, w: c.getBoundingClientRect().width, label: c.getAttribute('aria-label') })), k = l.map((c) => c.w / c.n);
        return { n: l.length, ok: l.every((c) => a.by[c.m] === c.n && c.label.endsWith('in ' + c.n + ' of ' + a.total + ' tests')), spread: Math.max(...k) / Math.min(...k), say: document.querySelector('#hm-asked .hm-say').textContent, next: [...document.querySelectorAll('.hm-row')].map((r) => r.dataset.v).join() === LA.PRAC.nextUp({ done: {} }, LA.HOME.today()).map((x) => LA.QUIZ.setOf([x])).join() }; });
      if (ask.n !== 7 || !ask.ok || ask.spread > 1.06 || !/^Determinants come up most: in \d+ of \d+ tests$/.test(ask.say) || !ask.next) bad(tag + ': what the tests ask, and Up next: ' + JSON.stringify(ask));
      await page.focus('.hm-col[href="#/m3"]'); if (!/^Module 3, Inverses: in \d+ of \d+ tests$/.test(await page.$eval('#hm-asked .hm-say', (e) => e.textContent))) bad(tag + ': the line does not follow the focus'); await page.evaluate(() => document.activeElement.blur());
      if ((await page.$eval('#hm-asked .hm-say', (e) => e.textContent)) !== ask.say) bad(tag + ': the line should go back to what it said');
      // every entry of the product, by finger, mouse or key; New numbers
      for (const k of ['00', '11', '10', '01']) { if (w < 1000) await page.tap('[data-mx="' + k + '"]'); else if (k === '10') await page.focus('[data-mx="10"]'); else await page.hover('[data-mx="' + k + '"]'); await rest(page); const s = await page.evaluate(SUMS); for (const x of s.out) bad(tag + ', entry ' + k + ': ' + x); if (s.on !== 2 * +k[0] + +k[1]) bad(tag + ': entry ' + k + ' is not the one chosen'); }
      let was = (await page.evaluate(SUMS)).all; for (let k = 0; k < 4; k++) { await page.click('[data-mx="new"]'); const f = await page.evaluate(() => document.activeElement.dataset.mx); await rest(page); const s = await page.evaluate(SUMS); for (const x of s.out) bad(tag + ', new numbers: ' + x); if (s.all === was || f !== 'new') bad(tag + ': New numbers should change the numbers and keep the focus (' + f + ')'); was = s.all; for (const x of (await page.evaluate(CARDS)).out) bad(tag + ', new numbers: ' + x); }
      if (w < 1000) { const small = await page.evaluate(() => [...document.querySelectorAll('.mx-P .mx-c, .hm-new, .hm-row, .hm-acts > *, .ov-search')].map((b) => { b.scrollIntoView({ block: 'center', behavior: 'instant' }); const r = b.getBoundingClientRect(), x = (r.left + r.right) / 2, y = (r.top + r.bottom) / 2, far = (i, j) => { let k = 0; for (; k < 60; k++) { const e = document.elementFromPoint(x + i * k, y + j * k); if (!e || !(e === b || b.contains(e))) break; } return k; }, W = far(-1, 0) + far(1, 0), H = far(0, -1) + far(0, 1); return W < 41 || H < 43 ? (b.getAttribute('aria-label') || b.className) + ' ' + W + ' × ' + H : ''; }).filter(Boolean)); if (small.length) bad(tag + ': too little to press: ' + small.join(', ')); await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' })); }
      // the search opens over the cards; a result opens its page
      await page.keyboard.press('Control+k'); await page.keyboard.type('Hermitian'); await rest(page); const list = await page.evaluate(() => { const l = document.querySelector('#ov-results'), r = l.getBoundingClientRect(), top = [0.1, 0.5, 0.9].every((k) => { const e = document.elementFromPoint(r.left + r.width / 2, Math.min(innerHeight - 2, r.top + r.height * k)); return e && l.contains(e); }); return { top, n: l.querySelectorAll('.ov-opt').length, in: r.left >= 0 && r.right <= innerWidth }; }); if (!list.top || list.n < 3 || !list.in) bad(tag + ': the search list over the cards ' + JSON.stringify(list));
      await contrast(page, tag + ', the search open'); await page.keyboard.press('Escape'); if (await page.evaluate(() => !document.querySelector('#ov-results').hidden || document.querySelector('#ov-q').value)) bad(tag + ': Esc should empty the search'); await page.evaluate(() => document.activeElement.blur());
      // Carry on: nothing read yet, then after real visits; the whole card opens the place, its Japanese name doesn't
      const card = () => page.$eval('#hm-last', (e) => ({ h: e.querySelector('.sec-t').textContent, note: e.querySelector('.hm-note').textContent, title: e.querySelector('.hm-lt').textContent, sub: e.querySelector('.hm-ls').textContent, href: e.querySelector('.hm-go').getAttribute('href'), bar: e.querySelector('.hm-bar i') ? +getComputedStyle(e.querySelector('.hm-bar i')).getPropertyValue('--p') : null }));
      const first = await card(); if (first.h !== 'Begin here' || first.href !== '#/m5' || first.bar !== null) bad(tag + ': nothing read yet: ' + JSON.stringify(first));
      const visit = async (hash, act) => { await page.evaluate((h) => { location.hash = h; }, hash); await settle(page); if (act) await act(); await page.evaluate(() => { location.hash = '#/'; }); await settle(page); await rest(page); return card(); };
      const landed = (sec) => async () => { await page.waitForFunction((s) => { const a = document.querySelector('.secnav a[aria-current]'); return a && a.dataset.sec === s; }, sec); await stillScroll(page); };
      const SEEN = [['#/m2', null, '#/m2', 'Complex matrices', /^From the top · read just now$/], ['#/m5', async () => { await page.click('.secnav a[data-sec="rules"]'); await page.waitForFunction(() => Math.abs(document.querySelector('#rules').getBoundingClientRect().top - document.querySelector('.secnav').getBoundingClientRect().bottom) < 40); await stillScroll(page); await page.waitForTimeout(250); }, '#/m5/rules', 'Rules', /^Section \d of 8 · read just now$/], ['#/m5/m5-check-2', landed('checks'), '#/m5/m5-check-2', null, /^Fast checks · card 2 of \d+ · read just now$/],
        ['#/m6/m6-type-3', landed('types'), '#/m6/m6-type-3', null, /^Question types · 3 of \d+ · read just now$/], ['#/lab/det', null, '#/lab/det', 'Determinant & inverse stepper', /^read just now$/], ['#/quizzes/14', null, '#/quizzes/14', 'Quiz 14', /· read just now$/], ['#/exam', null, '#/quizzes/14', 'Quiz 14', /· read just now$/]];
      for (const [go, act, href, title, sub] of SEEN) { const c = await visit(go, act); if (c.h !== 'Carry on' || c.href !== href || (title && c.title !== title) || !sub.test(c.sub) || (href.startsWith('#/m') && !(c.bar > 0 && c.bar <= 1))) bad(tag + ': after ' + go + ' Carry on says ' + JSON.stringify(c)); }
      await page.click('#hm-last .jn'); if ((await page.evaluate(() => location.hash)) !== '#/' || (await page.$eval('#hm-last .jn', (b) => b.getAttribute('aria-pressed'))) !== 'true') bad(tag + ': the card\'s Japanese name should show its reading, not open the page');
      const spot = await page.$eval('#hm-last', (e) => { e.scrollIntoView({ block: 'center', behavior: 'instant' }); const r = e.getBoundingClientRect(); return [r.right - 40, r.bottom - 40]; }); await page.mouse.click(...spot); await settle(page); if ((await page.evaluate(() => location.hash)) !== '#/quizzes/14') bad(tag + ': a press anywhere on Carry on should open it');
      await page.reload(); await settle(page); await home(); if ((await card()).href !== '#/quizzes/14') bad(tag + ': the place should be kept after a reload');
      // the keyboard: the ring stands round a card whose link has the focus; Enter opens the map
      await page.focus('#hm-map .jn'); await page.keyboard.press('Tab'); const ring = await page.$eval('#hm-map', (e) => ({ on: e.contains(document.activeElement) && document.activeElement.classList.contains('hm-go'), w: parseFloat(getComputedStyle(document.activeElement, '::after').outlineWidth), s: getComputedStyle(document.activeElement, '::after').outlineStyle, covers: Math.abs(parseFloat(getComputedStyle(document.activeElement, '::after').width) - e.clientWidth) < 2 })); if (!ring.on || ring.w < 2 || ring.s !== 'solid' || !ring.covers) bad(tag + ': the focus ring round the map\'s card ' + JSON.stringify(ring));
      await page.evaluate(() => { window.__vt = new Set(); const t = () => { document.getAnimations().forEach((a) => { const p = a.effect.pseudoElement || ''; if (/view-transition/.test(p)) window.__vt.add(p); }); if (window.__vt.on !== false) requestAnimationFrame(t); }; t(); }); // every part of the page's fade, frame by frame
      await page.keyboard.press('Enter'); await page.waitForFunction(() => location.hash === '#/map'); await settle(page); const vt = await page.evaluate(() => { window.__vt.on = false; return [...window.__vt].join(' '); });
      if (reduce ? vt : w >= 1024 ? !/group\(course-map\)/.test(vt) : /course-map/.test(vt)) bad(tag + ': from the home screen to the map: ' + (vt || 'no transition')); await settle(page); if (await page.evaluate(() => document.documentElement.classList.contains('vt-map'))) bad(tag + ': the map\'s name in the transition is left behind'); if (!(await page.$('#ov-canvas'))) bad(tag + ': the map did not open');
      // the cards come in one after another, by transform and opacity alone; with reduced motion they are simply there
      await page.evaluate(() => { location.hash = '#/'; }); await page.waitForFunction(() => document.querySelector('.hm-tile')); const come = await page.evaluate(() => { const l = document.getAnimations().filter((a) => a.effect.target && a.effect.target.closest && a.effect.target.closest('.hm-tile') && !a.effect.pseudoElement); return { n: l.filter((a) => a.effect.target.matches('.hm-tile')).length, props: [...new Set(l.flatMap((a) => a.effect.getKeyframes().flatMap((k) => Object.keys(k))))].filter((k) => !['offset', 'easing', 'composite', 'computedOffset'].includes(k)).sort().join(), end: Math.max(0, ...l.filter((a) => a.effect.target.matches('.hm-tile')).map((a) => a.effect.getComputedTiming().endTime)) }; });
      if (reduce ? come.n : come.n !== 6 || come.props !== 'opacity,transform' || come.end > 540) bad(tag + ': how the cards come in ' + JSON.stringify(come)); await settle(page); await rest(page); await contrast(page, tag); await audit(page, tag);
      for (const p of ['#/', '#/map', '#/m5']) { await page.evaluate((h) => { location.hash = h; }, p); await settle(page); await page.evaluate(() => { LA.UI.flush(); window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }); }); await page.waitForTimeout(450); // at the end of a page the back-to-top button stands clear of the footer's words
        const f = await page.evaluate(() => { const b = document.querySelector('.totop'), r = b.getBoundingClientRect(), g = document.createRange(); g.selectNodeContents(document.querySelector('footer')); const on = getComputedStyle(b).visibility === 'visible'; return { on, hit: on && [...g.getClientRects()].some((t) => t.left < r.right && t.right > r.left && t.top < r.bottom && t.bottom > r.top) }; }); if (f.hit) bad(tag + ' ' + p + ': the back-to-top button covers the footer\'s words'); }
      errs(page, tag); await ctx.close();
    }));
    { // the dates of the study site's list: the final's days once it is known, kept for the next visit; a list that can't be reached or is damaged changes nothing; past midnight the page is a new day
      const { ctx, page } = await newPage(browser, { width: 1280, height: 800 }, {}); let list = { exams: [{ name: 'Linear Algebra final', date: '2027-01-26' }] }; await ctx.route('**/site.json', (r) => (list ? r.fulfill({ json: list }) : r.fulfill({ status: 200, body: 'not a list' }))); const title = () => page.$eval('.hm-title', (e) => e.firstChild.data);
      await page.clock.setFixedTime(new Date('2027-01-09T03:00:00Z')); await page.goto(BASE + '#/'); await settle(page); await page.waitForFunction(() => /17 days to the final exam/.test(document.querySelector('.hm-title').textContent)); list = null; await page.reload(); await settle(page); if ((await title()) !== '17 days to the final exam') bad('the final\'s date should be kept: ' + (await title())); await page.waitForTimeout(200); if ((await title()) !== '17 days to the final exam') bad('a damaged list should change nothing');
      await page.clock.setFixedTime(new Date('2027-01-24T14:58:00Z')); await page.reload(); await settle(page); const before = await title(); await page.clock.setFixedTime(new Date('2027-01-24T15:02:00Z')); await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await settle(page); if (before !== '2 days to the final exam' || (await title()) !== 'The final exam is tomorrow') bad('past midnight in Japan: ' + before + ', then ' + (await title()));
      await page.clock.setFixedTime(new Date('2027-02-01T03:00:00Z')); await page.reload(); await settle(page); const end = await page.evaluate(HEAD); if (end.title !== 'Linear Algebra' || end.ja !== '線形代数' || end.go !== '#/exam') bad('after the last exam: ' + JSON.stringify(end)); errs(page, 'the exams\' dates');
      { // an old tab left in the background writes only the place it was at, over nothing another tab has saved since
        await page.goto(BASE + '#/m3'); await settle(page); await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('cla1-la-app')); s.done = { m1: true }; s.quiz = Object.assign({}, s.quiz, { hist: [{ id: 'x', at: '2027-02-01T00:00:00Z', title: 'Quiz 17', got: 9, total: 10 }] }); localStorage.setItem('cla1-la-app', JSON.stringify(s)); });
        await page.evaluate(() => { location.hash = '#/m4'; }); await settle(page); const s = await page.evaluate(() => JSON.parse(localStorage.getItem('cla1-la-app'))); if (!s.done.m1 || s.quiz.hist.length !== 1 || s.last.href !== '#/m3') bad('an old tab overwrote what another one saved: ' + JSON.stringify({ done: s.done, hist: (s.quiz.hist || []).length, last: s.last }));
        await page.goto(BASE + '#/'); await settle(page);
      }
      { // should the home screen ever fail, the app still opens, on the course map; and if only its buttons fail, it still shows
        const was = page.errors.splice(0); for (const e of was) bad('before the fallback: ' + e);
        await page.evaluate(() => { const H = LA.HOME, f = H.headline; H.headline = () => { throw new Error('on purpose'); }; LA.UI.render(); H.headline = f; }); const map = await page.evaluate(() => !!document.querySelector('#ov-canvas') && document.querySelectorAll('.mnode').length); await page.evaluate(() => { const F = LA.FINDUI, f = F.init; F.init = () => { throw new Error('on purpose'); }; LA.UI.render(); F.init = f; }); const home = await page.evaluate(() => document.querySelectorAll('.hm-tile').length + ' ' + document.querySelector('#sidebar [aria-current]').textContent);
        const said = page.errors.splice(0).filter((e) => !/on purpose/.test(e)); if (map !== 16 || home !== '6 Home' || said.length) bad('a failing home screen should fall back to the map: ' + JSON.stringify({ map, home, said })); await page.evaluate(() => LA.UI.render());
        for (const [h, t] of [['#/', 'CLA1 Linear Algebra · Study app'], ['#/map', 'Course map · CLA1 Linear Algebra'], ['#/nowhere', 'CLA1 Linear Algebra · Study app'], ['#/m5', '5. Determinants · CLA1 Linear Algebra'], ['#/', 'CLA1 Linear Algebra · Study app']]) { await page.evaluate((x) => { location.hash = x; }, h); await settle(page); if ((await page.title()) !== t) bad(h + ' is titled "' + (await page.title()) + '", not "' + t + '"'); }
      }
      await page.evaluate(() => localStorage.setItem('cla1-la-app', JSON.stringify({ done: { m5: true }, last: { href: '#/m99/x', at: 'nonsense' }, dates: { final: 'soon' }, log: [['a'], null, ['b', 'never', 'm5.det3', 1, 1], ['c', '2027-01-30', 'm5.det3', 9, 1], 7], days: ['x', { a: 1 }], papers: [{}, null, { at: 'never', got: 3, total: 4 }], quiz: { hist: [{ id: 1, got: 5, total: 0 }, { id: 2, got: 1, total: 2, at: 'x', tpl: 'mixed' }, null] } }))); await page.reload(); await settle(page); const odd = await page.evaluate(() => [document.querySelector('#hm-last .sec-t').textContent, document.querySelector('.hm-title').textContent.slice(0, 40), document.querySelectorAll('.hm-row').length].join(' | ')); if (!/^Begin here/.test(odd) || !/3$/.test(odd)) bad('damaged storage should not break the home screen: ' + odd); errs(page, 'damaged storage'); await ctx.close();
    }
  }

  console.log('The home screen\'s living data: how ready each topic is, the tests taken as stars, the days practised and what comes next, against the record; today\'s set from its button to the home screen again, on paper and as a test; problems and papers marked by hand; a 花丸 for what is all right, and 夜光雲 in the sky; two tabs of the app; the tests taken before answers were kept');
  {
    const NOW = '2026-12-23T03:00:00Z', KEY0 = 'cla1-la-app', errs = (page, tag) => { for (const e of page.errors.splice(0)) bad(tag + ': ' + e); }, rest = (page) => page.waitForFunction(() => !document.getAnimations().some((a) => a.playState === 'running'));
    const kept = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || '{}'), KEY0), home = async (page) => { await page.mouse.move(1, 1); await page.evaluate(() => { location.hash = '#/'; }); await settle(page); await rest(page); };
    // some weeks of practice, made with the app's own functions: strong in some modules, weak in others, seven tests
    const LIVE = (kind) => { const P = LA.PRAC, day = LA.HOME.today(), R = LA.rng(41), s = { done: { m1: true, m2: true }, quiz: { hist: [], prefs: {} } }, tops = Object.keys(LA.GEN).filter((k) => /^m[1-7]\./.test(k)), skill = { m1: 0.95, m2: 0.7, m3: 0.7, m4: 0.5, m5: 0.85, m6: 0.4, m7: 0.15 };
      if (kind !== 'old') for (let d = 75; d >= 0; d--) { if (d && R.chance(0.45)) continue; for (let i = 0; i < R.int(1, 12); i++) { const t = R.pick(tops), m = t.split('.')[0]; P.record(s, 'x' + d + '-' + i, P.plusDays(day, -d), [[t, R.chance(skill[m]) ? 2 : R.chance(0.5) ? 1 : 0, 2]]); } }
      [['like:11', 'Quiz 11', 3, 8], ['like:12', 'Quiz 12', 8, 8], ['mixed', 'Mixed quiz', 6, 9], ['tf:sys', 'True or false: simultaneous equations', 8, 10], ['like:15', 'Like Quiz 15', 7, 8], ['like:16', 'Quiz 16', 2, 8], ['sheet:17', 'Quiz 17', 19, 20]].forEach(([tpl, title, got, total], i) => { const at = new Date(Date.now() - (7 - i) * 2.6 * 864e5); s.quiz.hist.unshift(Object.assign({ id: +at, at: at.toISOString(), tpl, seed: 7, title, got, total, secs: 600, timer: 20, timeUp: false }, kind === 'old' ? {} : { k: 1 })); });
      localStorage.setItem('cla1-la-app', JSON.stringify(s)); };
    const SHOWN = () => { // what the screen shows against what the record says
      const S = LA.UI.store, P = LA.PRAC, day = LA.HOME.today(), r = P.ready(S, day), a = LA.HOME.asked(), T = P.tests(S), h = P.history(S, day), rows = P.nextUp(S, day), out = [], box = (e) => e.getBoundingClientRect(), pc = (v) => Math.round(100 * v), hit = (p, q) => p.left < q.right - 1 && p.right > q.left + 1 && p.top < q.bottom - 1 && p.bottom > q.top + 1;
      const cols = [...document.querySelectorAll('.hm-col')], wide = cols.map((c) => box(c).width / a.by[c.getAttribute('href').slice(2)]); if (cols.length !== 7 || Math.max(...wide) / Math.min(...wide) > 1.06) out.push('the columns\' widths: ' + wide.map((x) => x.toFixed(1)));
      { const f = cols.map((c) => { const g = document.createRange(); g.selectNodeContents(c.querySelector('.hm-cp')); return g.getBoundingClientRect(); }); if (f.some((q, i) => i && q.left < f[i - 1].right + 1.5)) out.push('two columns\' figures touch'); }
      cols.forEach((c) => { const m = c.getAttribute('href').slice(2), v = r.by[m], w = box(c.querySelector('.hm-well')), f = box(c.querySelector('.hm-fill')), got = Math.max(0, w.bottom - Math.max(w.top, f.top)) / w.height; if (Math.abs(got - v) > 0.015 || c.querySelector('.hm-cp').textContent !== pc(v) + '%' || c.classList.contains('is-low') !== pc(v) < 50 || !c.getAttribute('aria-label').includes(pc(v) + '% ready, in ' + a.by[m] + ' of ' + a.total)) out.push(m + ' is ' + v.toFixed(3) + ' ready, and shows ' + got.toFixed(3) + ', "' + c.querySelector('.hm-cp').textContent + '", ' + c.getAttribute('aria-label')); });
      const st = [...document.querySelectorAll('.hs-s')], x = st.map((e) => parseFloat(e.style.left)), y = st.map((e) => parseFloat(e.style.top)), sky = document.querySelector('.hs'), up = (v) => Math.min(1, Math.max(0, (v - 0.3) / 0.7)); if (st.length !== T.length || x.some((v, i) => i && v <= x[i - 1]) || T.some((t, i) => Math.abs(y[i] - 100 * (1 - up(t.part))) > 0.1)) out.push('the stars: ' + JSON.stringify([T.map((t) => t.pct), x, y]));
      if (sky && getComputedStyle(sky).display !== 'none') { const l = document.querySelector('.hs-l'), b = box(l), t = T[T.length - 1]; if (l.textContent !== t.title + ' ' + t.pct + '%') out.push('the last test reads ' + l.textContent); const words = ['.hm-k', '.hm-title', '.hm-about', '.hm-acts > *', '.ov-search'].flatMap((q) => [...document.querySelectorAll(q)].flatMap((e) => { if (e.matches('.ov-search, .hm-acts > *')) return [box(e)]; const g = document.createRange(); g.selectNodeContents(e); return [...g.getClientRects()]; })), way = words.filter((r) => hit(b, r) || st.some((e) => hit(box(e), r))); if (b.left < 0 || b.right > innerWidth || way.length) out.push('the stars or their words get in the way of the title or the search ' + JSON.stringify([b, way[0]])); if (!T.every((q) => sky.getAttribute('aria-label').includes(q.title + ' ' + q.pct + '%'))) out.push('the stars\' label leaves out a test'); }
      const c = [...document.querySelectorAll('.hm-heat i')], w = h.weeks.flat(); if (c.length !== 84 || w.some((d, i) => (d ? c[i].dataset.l !== String(d.level) || c[i].classList.contains('is-today') !== (d.day === day) : !c[i].classList.contains('is-next')))) out.push('the days'); const say = document.querySelector('#hm-days .hm-say').textContent; if (h.today ? !say.startsWith(h.today + ' answer') : !/^None yet today|^Each day/.test(say)) out.push('the days\' line: ' + say);
      const l = [...document.querySelectorAll('.hm-row')], n = rows.reduce((t, q) => t + q.count, 0); if (l.length !== 3 || l.some((b, i) => b.dataset.v !== LA.QUIZ.setOf([rows[i]]) || b.querySelector('.hm-rs').textContent !== rows[i].why || !b.querySelector('.hm-rn').textContent.startsWith(rows[i].count + ' problem'))) out.push('Up next: ' + l.map((b) => b.textContent).join(' | ')); if (document.querySelector('#hm-next .hm-note').textContent !== n + ' problems' || document.querySelector('.hm-acts [data-hm="set"]').dataset.v !== LA.QUIZ.setOf(rows)) out.push('today\'s set isn\'t the three rows');
      if (document.querySelector('.hm-about').textContent !== P.readyLine(S, day) || !document.querySelector('.hm-about').textContent.startsWith(pc(r.all) + '% ready')) out.push('under the title: ' + document.querySelector('.hm-about').textContent);
      document.querySelectorAll('.hm-tile').forEach((t) => { if (t.scrollWidth > t.clientWidth + 1 || t.scrollHeight > t.clientHeight + 1) out.push(t.id + ' holds more than it shows'); if (box(t.querySelector('.hm-h')).height > 24) out.push('the heading of ' + t.id + ' wraps'); const k = t.querySelector('.hm-note'); if (k && k.offsetWidth && box(k).left < box(t.querySelector('.hm-h')).right + 6) out.push('the heading of ' + t.id + ' meets its note'); });
      return { out, end: Math.max(...[...document.querySelectorAll('.hm-tile')].map((t) => box(t).bottom + scrollY)), low: cols.filter((q) => q.classList.contains('is-low')).length }; };
    const flower = async (page, sel, say, tag, reduce) => { const w = await page.evaluate(([q, r]) => { const h = document.querySelector(q + ' .hana'); if (!h) return null; const t = h.classList.contains('is-waiting'), anim = h.getAnimations({ subtree: true }).length; if (!r) h.scrollIntoView({ block: 'center', behavior: 'instant' }); return { t, anim }; }, [sel, reduce]); if (!w) { bad(tag + ': no 花丸 in ' + sel); return; }
      if (reduce ? w.t || w.anim : !w.t && !w.anim) bad(tag + ': the 花丸 should ' + (reduce ? 'simply be there' : 'wait until it is seen, or be drawn as it is')); /* on a phone it may be on the screen already */ if (!reduce) { await page.waitForFunction((q) => { const p = document.querySelector(q + ' .hana path'), a = p.getAnimations()[0]; return !p.parentElement.classList.contains('is-waiting') && a && a.effect.getKeyframes().every((k) => 'strokeDashoffset' in k); }, sel); await rest(page); }
      const e = await page.evaluate((q) => { const b = document.querySelector(q + ' .hanam'), p = document.querySelector(q + ' .hana path'), r = b && b.getBoundingClientRect(), c = getComputedStyle(p.parentElement); return { t: b ? b.textContent : '', off: parseFloat(getComputedStyle(p).strokeDashoffset), in: !b || (r.left >= 0 && r.right <= innerWidth), stroke: c.stroke, accent: (() => { const i = document.createElement('i'); i.style.color = 'var(--accent)'; document.body.append(i); const v = getComputedStyle(i).color; i.remove(); return v; })() }; }, sel); if (say && !e.t.includes(say)) bad(tag + ': the 花丸 says ' + e.t); if (e.off !== 0 || !e.in || e.stroke !== e.accent) bad(tag + ': the 花丸 at the end ' + JSON.stringify(e)); };
    await Promise.all([[1536, 736, true, false, 'new'], [1280, 800, false, false, 'new'], [1024, 768, true, false, 'old'], [820, 1180, false, false, 'new'], [390, 844, true, false, 'new'], [360, 740, false, true, 'old']].map(async ([w, h, dark, reduce, kind]) => {
      const { ctx, page } = await newPage(browser, { width: w, height: h }, { dark, reduce, mobile: w < 1000 }), tag = 'living home ' + w + (dark ? ' dark' : '') + (reduce ? ', reduced motion' : '') + (kind === 'old' ? ', tests from before' : ''); await page.clock.setFixedTime(new Date(NOW)); await page.goto(BASE + '#/map'); await settle(page); await page.evaluate(LIVE, kind); await page.reload(); await settle(page); await page.evaluate(() => document.fonts.ready);
      await page.evaluate(() => { location.hash = '#/'; }); await page.waitForFunction(() => document.querySelector('.hm-fill')); const moves = await page.evaluate(() => { const l = document.getAnimations().filter((a) => a.effect.target && a.effect.target.closest && a.effect.target.closest('.hs, .hm-cols')); return { n: l.length, props: [...new Set(l.flatMap((a) => a.effect.getKeyframes().flatMap((k) => Object.keys(k))))].filter((k) => !['offset', 'easing', 'composite', 'computedOffset'].includes(k)).sort().join() }; });
      if (reduce ? moves.n : moves.n < 8 || !/^clipPath,opacity,transform$/.test(moves.props)) bad(tag + ': how the columns and the stars come in ' + JSON.stringify(moves)); await settle(page); await rest(page);
      const s = await page.evaluate(SHOWN); for (const x of s.out) bad(tag + ': ' + x); if (w === 1536 && s.end > h) bad(tag + ': the cards should all fit on a laptop\'s screen, not end at ' + Math.round(s.end)); if (kind === 'new' && !s.low) bad(tag + ': the example has no low column');
      // pointing: a column, a day, a star; then back to what was said before
      const say = (q) => page.$eval(q, (e) => e.textContent), before = [await say('#hm-asked .hm-say'), await say('#hm-days .hm-say')]; if (before[0] !== 'Higher: more right lately. Wider: asked more.') bad(tag + ': the columns are explained by "' + before[0] + '"');
      await page.focus('.hm-col[href="#/m6"]'); if (!/^Module 6, Simultaneous linear equations: \d+% ready, in \d+ of \d+ tests$/.test(await say('#hm-asked .hm-say'))) bad(tag + ': the line does not follow the focus: ' + (await say('#hm-asked .hm-say'))); await page.evaluate(() => document.activeElement.blur()); if ((await say('#hm-asked .hm-say')) !== before[0]) bad(tag + ': the line should go back');
      const day = await page.evaluate(() => { const c = [...document.querySelectorAll('.hm-heat i')].find((e) => +e.dataset.l > 0); c.scrollIntoView({ block: 'center', behavior: 'instant' }); const r = c.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); if (w < 1000) await page.touchscreen.tap(...day); else await page.mouse.move(...day); if (!/^\w{3} \d+ \w+: \d+ answers?$/.test(await say('#hm-days .hm-say'))) bad(tag + ': a day pointed at says ' + (await say('#hm-days .hm-say')));
      const star = await page.evaluate(() => { const e = document.querySelectorAll('.hs-s')[1]; e.scrollIntoView({ block: 'center', behavior: 'instant' }); const r = e.getBoundingClientRect(); return [r.left + 7, r.top + 14]; }); if (w < 1000) await page.touchscreen.tap(...star); else await page.mouse.move(...star); await page.waitForTimeout(60); const l1 = await page.evaluate(() => { const l = document.querySelector('.hs-l'), r = l.getBoundingClientRect(); return [l.textContent, r.left >= 0 && r.right <= innerWidth, document.querySelectorAll('.hs-s.is-on').length]; }); if (l1[0] !== 'Quiz 12 100%' || !l1[1] || l1[2] !== 1) bad(tag + ': the second star says ' + JSON.stringify(l1));
      if (w >= 1000) { await page.mouse.move(700, 5); await page.waitForTimeout(60); if ((await say('.hs-l')) !== 'Quiz 17 95%' || (await say('#hm-days .hm-say')) !== before[1]) bad(tag + ': the words should go back once the pointer has left'); }
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' })); await rest(page); await contrast(page, tag); await audit(page, tag); errs(page, tag); await ctx.close();
    }));
    // Today's set, from its button to the home screen again: worked on paper and marked by hand, then as a test
    await Promise.all([[1280, 800, true, false], [390, 844, false, false], [390, 844, true, true]].map(async ([w, h, dark, reduce]) => {
      const { ctx, page } = await newPage(browser, { width: w, height: h }, { dark, reduce, mobile: w < 1000 }), tag = 'a set at ' + w + (dark ? ' dark' : '') + (reduce ? ', reduced motion' : ''); await page.goto(BASE + '#/'); await settle(page);
      const start = await page.$eval('.hm-acts [data-hm="set"]', (b) => b.textContent), rows = await page.$$eval('.hm-row', (l) => l.map((b) => b.dataset.v)); if (start !== 'Start today’s set') bad(tag + ': the button says ' + start);
      await page.click('.hm-acts [data-hm="set"]'); await page.waitForFunction(() => location.hash === '#/quizzes/run'); await settle(page);
      const run = await page.evaluate(() => { const z = LA.QUIZUI.state().quiz; return { n: z.questions.length, shown: document.querySelectorAll('#qz-run > section').length, topics: z.questions.map((q) => q.topic), h1: document.querySelector('h1 .t, h1').firstChild.textContent, same: new Set(z.questions.map((q) => q.prompt)).size, method: [...document.querySelectorAll('#qz-run > section')].filter((e) => e.querySelector('.qz-method a')).length }; });
      if (run.n !== 9 || run.shown !== 9 || run.same !== 9 || run.method !== 9 || rows.some((v, i) => run.topics[i] !== v.slice(4).split('*')[0])) bad(tag + ': 9 problems of the three rows, taking turns, each with its method: ' + JSON.stringify(run));
      for (const [i, v] of [[0, 1], [1, 0], [2, 0.5], [3, 1], [4, 1], [5, 1]]) { await page.click('#qq-' + i + ' details summary'); await done(page); await page.click('#qq-' + i + ' [data-mark="' + v + '"]'); }
      const p = await page.evaluate(() => ({ bar: document.querySelector('#qz-hand').textContent, track: getComputedStyle(document.querySelector('.qz-track > i')).getPropertyValue('--p'), on: document.querySelectorAll('.selfmark [aria-pressed="true"]').length, stick: getComputedStyle(document.querySelector('#qz-bar')).position })); if (p.bar !== '6 of 9 marked, 4 right' || Math.abs(+p.track - 6 / 9) > 0.001 || p.on !== 6 || p.stick !== 'sticky') bad(tag + ': the bar after six marks: ' + JSON.stringify(p));
      await page.click('#qq-1 [data-mark="1"]'); await page.click('#qq-1 [data-mark="0"]'); const s1 = await kept(page), ids = new Set(s1.log.map((e) => e[0])); if (ids.size !== 6 || Object.values(s1.days).reduce((a, b) => a + b, 0) !== s1.log.reduce((a, e) => a + e[4], 0)) bad(tag + ': marked again, a problem still counts once: ' + JSON.stringify([ids.size, s1.days]));
      await contrast(page, tag + ', marked by hand'); if (w < 1000) { const small = await page.$$eval('#qq-0 .selfmark button', (l) => l.map((b) => { const r = b.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height), Math.round(r.top)]; })); if (new Set(small.map((r) => r[2])).size !== 1) bad(tag + ': the three marks should stand on one line ' + JSON.stringify(small)); }
      await home(page); const n1 = await page.evaluate(() => ({ line: document.querySelector('.hm-about').textContent, go: document.querySelector('.hm-acts [data-hm="set"]').textContent, first: document.querySelector('.hm-row .hm-rs').textContent, v: document.querySelector('.hm-row').dataset.v })); for (const x of (await page.evaluate(SHOWN)).out) bad(tag + ', after a set: ' + x);
      if (!/^\d+% ready\. The next set: /.test(n1.line) || n1.go !== 'Start the next set' || !/^(Missed|Partly right) today$/.test(n1.first)) bad(tag + ': the home screen after a set: ' + JSON.stringify(n1));
      await page.click('.hm-row'); await page.waitForFunction(() => location.hash === '#/quizzes/run'); await settle(page); if ((await page.evaluate(() => LA.QUIZUI.state().quiz.tpl)) !== n1.v || (await page.$$eval('#qz-run > section', (l) => l.length)) !== 3) bad(tag + ': a row should start its own problems'); if ((await page.$eval('[data-qz="again"]', (b) => b.textContent)) !== 'More of these') bad(tag + ': the button under a row\'s problems');
      for (const i of [0, 1, 2]) { if (await page.$('#qz-end .hana')) bad(tag + ': a 花丸 before all three are marked'); await page.evaluate((x) => { const d = document.querySelector('#qq-' + x + ' details'); d.open = true; }, i); await done(page); await page.click('#qq-' + i + ' [data-mark="1"]'); await done(page); } await flower(page, '#qz-end', 'Every one right', tag, reduce); await page.click('#qq-2 [data-mark="0.5"]'); await done(page); if (await page.$('#qz-end .hana')) bad(tag + ': the 花丸 should go when one isn\'t right after all'); await page.evaluate(() => document.querySelectorAll('#qz-run details').forEach((d) => { d.open = false; })); await done(page);
      { const m = await page.$eval('.qz-method a', (a) => a.getAttribute('href')); await page.click('#qq-0 details summary'); await done(page); await page.click('#qq-0 .qz-method a'); await settle(page); await stillScroll(page); if (!(await page.evaluate((x) => location.hash === x && !document.getElementById(x.split('/')[2]).hidden, m))) bad(tag + ': the method\'s link should open its card ' + m); }
      // as a test: the way of working chosen on the Quizzes page is kept; right answers fill the columns, and the test becomes a star
      await page.evaluate(() => { location.hash = '#/quizzes'; }); await settle(page); await page.click('[data-qz="mode"][data-v="test"]'); await done(page); await home(page); const r0 = await page.evaluate(() => LA.PRAC.ready(LA.UI.store, LA.HOME.today()).all);
      await page.click('.hm-acts [data-hm="set"]'); await page.waitForFunction(() => location.hash === '#/quizzes/run' && LA.QUIZUI.state().running); await settle(page); await home(page); const back = await page.$eval('.hm-acts', (e) => e.firstElementChild.textContent + ' ' + e.firstElementChild.getAttribute('href')); if (back !== 'Back to the test #/quizzes/run') bad(tag + ': with a test running the button says ' + back);
      const seed = await page.evaluate(() => LA.QUIZUI.state().quiz.seed); await page.click('.hm-row'); await page.waitForFunction(() => location.hash === '#/quizzes/run'); await settle(page); if ((await page.evaluate(() => LA.QUIZUI.state().quiz.seed)) !== seed || !/still running/.test(await page.$eval('#toast', (e) => e.textContent))) bad(tag + ': a row must not replace a running test');
      await page.evaluate(() => { const s = LA.QUIZUI.state(); s.quiz.questions.forEach((q, i) => q.keys.forEach((k, j) => { if (k.type !== 'self') s.inputs[i][j] = LA.QUIZ.solved(k); })); }); await page.click('#qz-end [data-qz="finish"]'); await page.waitForFunction(() => { const s = LA.QUIZUI.state(); return s.armed || s.finished; }); if (await page.evaluate(() => LA.QUIZUI.state().armed)) await page.click('#qz-end [data-qz="finish"]'); await page.waitForFunction(() => LA.QUIZUI.state().finished); await done(page);
      const self = await page.$$eval('[data-qz="self"][data-v="1"]', (l) => l.length), s2 = await kept(page); if (s2.log.filter((e) => e[0][0] === 't').some((e) => e[3] !== e[4])) bad(tag + ': right answers, but the record has a miss'); if (self && (await page.$('.hana'))) bad(tag + ': a 花丸 before every part is marked'); for (let i = 0; i < self; i++) { await page.evaluate((x) => document.querySelectorAll('[data-qz="self"][data-v="1"]')[x].click(), i); await done(page); }
      await flower(page, '#qz-score', 'Every answer right', tag, reduce); if (!(await page.$('#qz-bar .hana-i'))) bad(tag + ': no small 花丸 in the bar'); await contrast(page, tag + ', all right', '#qz-end');
      await home(page); const n2 = await page.evaluate(() => ({ all: LA.PRAC.ready(LA.UI.store, LA.HOME.today()).all, star: (document.querySelector('.hs') || { getAttribute: () => '' }).getAttribute('aria-label') })); for (const x of (await page.evaluate(SHOWN)).out) bad(tag + ', after a test: ' + x); if (!(n2.all > r0) || n2.star !== 'The last test: Today’s set 100%') bad(tag + ': after a test all right: ' + JSON.stringify([r0, n2])); if ((await page.$$eval('.hs-s:last-of-type svg path', (l) => l.length)) !== 2) bad(tag + ': a perfect score\'s star has eight points');
      errs(page, tag); await ctx.close();
    }));
    { // a module's own practice, a question of the bank and a whole paper, marked by hand
      const { ctx, page } = await newPage(browser, { width: 1280, height: 800 }, {}), tag = 'marked by hand'; await page.goto(BASE + '#/m5/practice'); await settle(page);
      await page.click('#prob-m5 details summary'); await done(page); await page.click('#prob-m5 [data-mark="0.5"]'); await page.click('#prob-m5 [data-mark="1"]'); const a = await kept(page); if (a.log.length !== 1 || !/^m5\./.test(a.log[0][2]) || a.log[0][3] !== a.log[0][4]) bad(tag + ': a module\'s problem: ' + JSON.stringify(a.log)); await page.evaluate(() => { location.hash = '#/m4'; }); await settle(page); await page.evaluate(() => { location.hash = '#/m5'; }); await settle(page); if ((await page.$$eval('#prob-m5 [aria-pressed="true"]', (l) => l.map((b) => b.textContent).join())) !== 'I got it') bad(tag + ': the same problem should keep its mark'); await page.click('[data-action="new-problem"]'); await page.waitForTimeout(500); await done(page); if (await page.$('#prob-m5 [aria-pressed="true"]')) bad(tag + ': a new problem has no mark yet');
      await page.evaluate(() => { location.hash = '#/exam/xmas'; }); await settle(page); await page.click('[data-ex="bank"][data-t="ldu"]'); await done(page); await page.click('#ex-bank details summary'); await done(page); await page.click('#ex-bank [data-mark="0"]'); if (!(await kept(page)).log.some((e) => e[2] === 'm7.sym' && e[3] === 0 && e[4] === 2)) bad(tag + ': a question of the bank');
      await page.click('[data-ex="new"]'); await page.waitForFunction(() => document.querySelectorAll('[id^="exq-"]').length === 4); await done(page); for (const [i, v] of [[0, 1], [1, 0.5], [2, 1], [3, 0]]) { if (i === 3 && (await kept(page)).papers.length) bad(tag + ': a paper counts once every question is marked'); await page.click('#exq-' + i + ' [data-v="' + v + '"]'); }
      const b = await kept(page), e = b.log.filter((x) => x[0][0] === 'e'); if (b.papers.length !== 1 || b.papers[0].got !== 37 + 12 + 20 || b.papers[0].total !== 100 || e.length !== 9 || !/Kept with the tests/.test(await page.$eval('#ex-score', (x) => x.textContent))) bad(tag + ': a paper: ' + JSON.stringify([b.papers, e.length])); await page.click('#exq-3 [data-v="0"]'); const c = await kept(page); if (c.papers.length || c.log.filter((x) => x[0][0] === 'e').length !== 7) bad(tag + ': a mark taken back: ' + JSON.stringify([c.papers, c.log.length])); await page.click('#exq-3 [data-v="1"]'); if (await page.$('#ex-score .hana')) bad(tag + ': a 花丸 for a paper without full marks');
      await home(page); for (const x of (await page.evaluate(SHOWN)).out) bad(tag + ': ' + x); if ((await page.$eval('.hs', (x) => x.getAttribute('aria-label'))) !== 'The last test: Christmas exam paper 88%') bad(tag + ': the paper as a star: ' + (await page.$eval('.hs', (x) => x.getAttribute('aria-label')))); await page.evaluate(() => { location.hash = '#/exam/xmas'; }); await settle(page); await page.click('#exq-1 [data-v="1"]'); await done(page); await flower(page, '#ex-score', 'Full marks', tag, false); errs(page, tag); await ctx.close();
    }
    await Promise.all([[1536, 736, true], [820, 1180, true], [390, 844, true], [390, 844, false]].map(async ([w, h, dark]) => { // 夜光雲: in dark mode's sky only; a press shows the reading beside it, on the page and clear of the rest
      const { ctx, page } = await newPage(browser, { width: w, height: h }, { dark, mobile: w < 1000 }), tag = '夜光雲 at ' + w + (dark ? ' dark' : ''); await page.goto(BASE + '#/map'); await settle(page); await page.evaluate(LIVE, 'new'); await page.reload(); await settle(page); await home(page); const at = () => page.evaluate(() => { const y = document.querySelector('.yk'), t = y.querySelector('.jt'), c = getComputedStyle(t), k = y.querySelector('.jr').getBoundingClientRect(), r = t.getBoundingClientRect(), hit = (p, q) => p.left < q.right && p.right > q.left && p.top < q.bottom && p.bottom > q.top; return { on: getComputedStyle(y).display, v: c.visibility, cut: c.clipPath, side: r.left - k.right, top: r.top - k.top, bottom: r.bottom - k.bottom, in: r.right <= innerWidth, way: [...document.querySelectorAll('.hm-title .jn, .hm-acts > *, .ov-search, .hs-s, .hs-l')].some((e) => hit(r, e.getBoundingClientRect())), text: y.textContent.trim() }; });
      const a = await at(); if (a.on !== (dark ? 'block' : 'none') || a.text !== '夜光雲やこううん') bad(tag + ': ' + JSON.stringify(a)); if (dark) { if (a.v !== 'hidden') bad(tag + ': the reading shows before a press'); await page.click('.yk .jn'); await rest(page); const b = await at(); if (b.v !== 'visible' || b.cut !== 'inset(0px)' || b.side < 0 || b.side > 4 || b.top < 0 || b.bottom > 2 || !b.in || b.way) bad(tag + ': pressed ' + JSON.stringify(b)); await contrast(page, tag, '.yk'); await page.click('.yk .jn'); await rest(page); if ((await at()).v !== 'hidden') bad(tag + ': pressed again the reading should go'); } errs(page, tag); await ctx.close();
    }));
    { // two tabs: what one saves the other takes over, so nothing is written back over it; the home screen left open shows it once it is looked at again
      const { ctx, page } = await newPage(browser, { width: 1280, height: 800 }, {}), two = await ctx.newPage(), tag = 'two tabs'; await page.goto(BASE + '#/'); await settle(page); await two.goto(BASE + '#/m5/practice'); await settle(two); const mark = async (p, v) => { await p.click('#prob-m5 details summary'); await done(p); await p.click('#prob-m5 [data-mark="' + v + '"]'); };
      await mark(two, 1); await page.waitForFunction(() => (LA.UI.store.log || []).length === 1); await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await settle(page); await rest(page); if (!/% ready/.test(await page.$eval('.hm-about', (e) => e.textContent))) bad(tag + ': the home screen should show the other tab\'s practice'); await page.evaluate(() => { location.hash = '#/m5'; }); await settle(page); await mark(page, 0); await two.waitForFunction(() => (LA.UI.store.log || []).length === 2); await two.click('[data-action="toggle-done"]'); const s = await kept(two); if (s.log.length !== 2 || !s.done.m5) bad(tag + ': ' + JSON.stringify([s.log, s.done])); errs(page, tag); await ctx.close();
    }
  }
  console.log('The course map: at 1024, 1280×800, 1440×900 and 1536×736, a low, wide window (in the layout that shows it larger), search, shortcuts, zoom and pan, deep links, phones, reduced motion');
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
    for (const [w, h, dark] of [[1024, 768, false], [1280, 800, true], [1440, 900, false], [1280, 800, false], [1024, 768, true], [1536, 736, true]]) {
      const tag = w + '×' + h + (dark ? ' dark' : '');
      const { ctx, page } = await newPage(browser, { width: w, height: h }, { dark });
      await page.goto(BASE + '#/map'); await settle(page); await page.waitForTimeout(150);
      const nodes = await nodesOf(page);
      if (nodes.length !== 16) bad(tag + ': ' + nodes.length + ' nodes on the map');
      for (const n of nodes) if (n.tag !== 'A' || WANT[n.id] !== n.href) bad(tag + ': node ' + n.id + ' is <' + n.tag + '> to ' + n.href);
      const lay = await page.evaluate(() => { const c = document.querySelector('#ov-canvas'), over = [...document.querySelectorAll('.mnode')].filter((n) => n.querySelector('.mnode-tx').getBoundingClientRect().bottom > n.getBoundingClientRect().bottom - 3).map((n) => n.dataset.node); return { layout: c.dataset.layout, scale: +c.dataset.scale, over }; });
      const size = await page.evaluate(() => { const c = document.querySelector('#ov-canvas'), t = document.querySelector('.ov-top'), top = t.offsetTop + t.offsetHeight + 14, f = (L, foot) => Math.min((c.clientWidth - 32) / L.W, (c.clientHeight - top - foot) / L.H); return { tall: f(LA.MAP.layout(), 60), wide: f(LA.MAP.layout('wide'), 16) }; }); // how large each layout could be drawn
      if (lay.layout !== (size.wide > size.tall ? 'wide' : 'tall') || Math.abs(lay.scale - Math.min(1.1, Math.max(size.wide, size.tall))) > 0.005 || lay.scale < { 1024: 0.62, 1280: 0.77, 1440: 0.95, 1536: 0.85 }[w] || (h === 736 && lay.layout !== 'wide')) bad(tag + ': the map should be drawn in the layout that shows it larger ' + JSON.stringify(lay)); if (lay.over.length) bad(tag + ': the words run over the edge of ' + lay.over);
      const out = await notInView(page); if (out.length) bad(tag + ': not in view on first load: ' + out.join(', '));
      const st = await page.evaluate(() => ({ wide: document.querySelector('#main').classList.contains('is-wide'), zoom: getComputedStyle(document.querySelector('.ov-zoom')).display,
        names: [...document.querySelectorAll('.ov-zoom button')].map((b) => b.getAttribute('aria-label')).join('|'), ph: document.querySelector('#ov-q').placeholder, kbd: document.querySelector('.ov-kbd').textContent,
        bg: getComputedStyle(document.body).backgroundColor, node: getComputedStyle(document.querySelector('.mnode')).backgroundColor, ink: getComputedStyle(document.querySelector('.mnode-t')).color, prog: document.querySelector('#ov-progress').textContent }));
      if (!st.wide || st.zoom !== 'flex' || st.names !== 'Zoom in|Zoom out|Fit map to view') bad(tag + ': layout or zoom buttons ' + JSON.stringify(st));
      if (st.ph !== 'Type a keyword, theorem, or module (e.g., LDU, Cramer, Eigenvalues)...' || !/K \/ \//.test(st.kbd)) bad(tag + ': search box ' + st.ph + ' / ' + st.kbd);
      if (st.prog !== '0/9 modules done') bad(tag + ': progress pill says ' + st.prog);
      const look = dark ? ['rgb(9, 13, 22)', 'rgb(18, 23, 34)', 'rgb(244, 244, 245)'] : ['rgb(248, 249, 253)', 'rgb(255, 255, 255)', 'rgb(24, 24, 27)']; // the page's colour, the nodes', the titles'
      if ([st.bg, st.node, st.ink].join() !== look.join()) bad(tag + ': theme colours ' + [st.bg, st.node, st.ink].join(' / '));
      // each column's heading (its block, dates, name and what it covers) ends above the nodes of its column
      const heads = await page.evaluate(() => [...document.querySelectorAll('.ov-stage-h')].filter((h) => getComputedStyle(h).display !== 'none').map((h) => {
        const b = h.getBoundingClientRect(), below = [...document.querySelectorAll('#ov-world .mnode')].map((n) => n.getBoundingClientRect()).filter((r) => r.right > b.left && r.left < b.right && r.top >= b.top);
        return { id: h.closest('.ov-stage').dataset.stage, gap: Math.min(...below.map((r) => r.top)) - b.bottom, what: (h.querySelector('.ov-col-d') || {}).textContent || '' };
      }));
      for (const x of heads) if (!(x.gap >= 2)) bad(tag + ': the heading of ' + x.id + ' runs into its nodes (' + x.gap + ' px)');
      if (heads.filter((x) => x.what).length !== 4) bad(tag + ': ' + heads.filter((x) => x.what).length + ' block headings say what the block covers, not 4');
      await audit(page, tag + ' course map');
      await ctx.close();
    }

    const { ctx, page } = await newPage(browser, { width: 1280, height: 800 });
    await page.goto(BASE + '#/map'); await settle(page); await page.waitForTimeout(150);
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
    if (!(await prevented('/', false)) || !(await prevented('k', true))) bad('the map\'s page does not handle / and Ctrl+K');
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
    if ((await page.evaluate(() => location.hash)) !== '#/map' || s.value !== '' || s.dim.length) bad('Back from a result does not return to a clear map');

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
    if (!(await page.$('#ov-canvas'))) bad('Back from a deep link does not return to the map');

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
      if (Math.abs(v1.tx - v0.tx + 120) > 2 || Math.abs(v1.ty - v0.ty + 40) > 2 || v1.s !== v0.s || (await page.evaluate(() => location.hash)) !== '#/map') bad('pan: ' + JSON.stringify([v0, v1]));
      if (await page.evaluate(() => getSelection().toString())) bad('panning selected text');
    }
    await page.click('[data-zoom="fit"]'); await page.waitForTimeout(600);
    v0 = await view(page);
    const nb = await page.$eval('.mnode[data-node="m9"]', (e) => { const b = e.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; });
    await page.mouse.move(nb.x, nb.y); await page.mouse.down(); await page.mouse.move(nb.x - 60, nb.y - 30, { steps: 6 }); await page.mouse.up();
    v1 = await view(page);
    if (v1.tx !== v0.tx || v1.ty !== v0.ty) bad('a drag that starts on a node panned the map');
    await page.evaluate(() => { if (location.hash !== '#/map') location.hash = '#/map'; }); await settle(page); await page.waitForTimeout(200);
    await page.click('.mnode[data-node="m6"]'); await settle(page);
    if ((await page.evaluate(() => location.hash)) !== '#/m6') bad('a click on a node does not open its page');
    // the shortcuts belong to the pages with a search only
    if ((await prevented('/', false)) || (await prevented('k', true))) bad('/ or Ctrl+K are still taken on a module page');

    // Completion: a check badge and ", done" on the node, kept after a reload; exams and tools are never marked
    await page.goto(BASE + '#/m5'); await settle(page);
    await page.click('[data-action="toggle-done"][data-mod="m5"]');
    await page.goto(BASE + '#/map'); await settle(page);
    for (const round of ['after marking', 'after a reload']) {
      const ns = await nodesOf(page), m5 = ns.find((x) => x.id === 'm5');
      if (!m5.badge || !m5.done || m5.label !== 'Module 5, Determinants, done') bad('Module 5 ' + round + ': ' + JSON.stringify(m5));
      if (ns.filter((x) => x.badge || x.done).length !== 1) bad('other nodes marked ' + round);
      if ((await page.$eval('#ov-progress', (e) => e.textContent)) !== '1/9 modules done') bad('progress pill ' + round);
      if (round === 'after marking') { await page.reload(); await settle(page); }
    }
    const look5 = await page.$eval('.mnode[data-node="m5"] .mnode-badge', (b) => { const r = b.getBoundingClientRect(), s = getComputedStyle(b); return { w: r.width / +document.querySelector('#ov-canvas').dataset.scale, bg: s.backgroundColor }; });
    if (Math.abs(look5.w - 14) > 0.5 || look5.bg !== 'rgb(46, 74, 209)') bad('the check badge: ' + JSON.stringify(look5));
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
    d = await page.evaluate(LANDED, 'm5-rule-3');
    if (!d.ok || !d.pulse || d.top < 0 || d.top > 200 || (await current(page)) !== '#/m5') bad('#/m5/m5-rule-3: ' + JSON.stringify(d));
    await audit(page, 'course map interactions');
    await ctx.close();

    // Phones: the stages stacked, two columns, an exam a full row; no wires, zoom or transform; no sideways scroll; 44 px targets
    for (const [w, h, dark] of [[390, 844, false], [390, 844, true], [360, 760, false]]) {
      const tag = 'phone ' + w + (dark ? ' dark' : '');
      const p = await newPage(browser, { width: w, height: h }, { dark });
      await p.page.goto(BASE + '#/map'); await settle(p.page); await p.page.waitForTimeout(150);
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
      await audit(p.page, tag + ' course map');
      await p.ctx.close();
    }

    // Reduced motion: no lifts, no animated zoom, no pulse (a still highlighted border), no smooth scroll
    {
      const p = await newPage(browser, { width: 1280, height: 800 }, { reduce: true });
      await p.page.goto(BASE + '#/map'); await settle(p.page); await p.page.waitForTimeout(100);
      await p.page.hover('.mnode[data-node="m2"]'); await p.page.waitForTimeout(80);
      const rm = await p.page.evaluate(() => ({ lift: getComputedStyle(document.querySelector('.mnode[data-node="m2"]')).transform, world: getComputedStyle(document.querySelector('#ov-world')).transitionDuration }));
      await p.page.click('[data-zoom="in"]');
      const rz = await p.page.evaluate(() => ({ cls: document.querySelector('#ov-world').classList.contains('is-anim'), dur: getComputedStyle(document.querySelector('#ov-world')).transitionDuration }));
      if (rm.lift !== 'none' || rz.dur !== '0s') bad('reduced motion: nodes lift or the zoom glides ' + JSON.stringify([rm, rz]));
      await p.page.goto(BASE + '#/m5/m5-type-3'); await settle(p.page);
      const rp = await p.page.$eval('#m5-type-3', (el) => { const s = getComputedStyle(el), b = el.getBoundingClientRect(); return { anim: s.animationName, border: s.borderTopColor, top: Math.round(b.top), open: el.classList.contains('is-cur') && !!el.offsetParent }; });
      if (rp.anim !== 'none' || rp.border !== 'rgba(46, 74, 209, 0.55)' || rp.top < 0 || rp.top > 200 || !rp.open) bad('reduced motion deep link: ' + JSON.stringify(rp));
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
        const y0 = await page.evaluate(() => scrollY);
        await page.click('.secnav a[data-sec="' + sec + '"]'); await still(page); await page.waitForTimeout(400);
        const down = (await page.evaluate(() => scrollY)) > y0;
        n = await navState(page);
        const t = await topOf(page, sec), hash = await page.evaluate(() => location.hash);
        if (n.cur !== sec || !n.inView) bad(tag + ': after clicking ' + sec + ' the nav marks "' + n.cur + '"' + (n.inView ? '' : ' (its link is scrolled out of the strip)'));
        if (t < n.bottom - 2 || t > n.bottom + 40) bad(tag + ': ' + sec + ' lands at ' + t + ', the nav ends at ' + n.bottom);
        if (n.top !== (w < 1024 && !down ? 56 : 0)) bad(tag + ': the nav sits at ' + n.top + ' after a glide ' + (down ? 'down (the title bar slides away)' : 'up (the title bar comes back)'));
        if (hash !== '#/' + L.id) bad(tag + ': a nav click changed the address to ' + hash);
      }
      // scrolling marks the section on screen; the end of the page marks the last one. Each jump is made twice: on a phone the first may send
      // the title bar away or bring it back, and the nav with it
      const placeAt = async (id, off) => { for (let k = 0; k < 2; k++) { await page.evaluate(([i, o]) => { const el = document.getElementById(i), nb = document.querySelector('.secnav').getBoundingClientRect().bottom; window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - nb - o); }, [id, off]); await page.waitForTimeout(400); } };
      await placeAt('rules', 8);
      if ((await navState(page)).cur !== 'rules') bad(tag + ': scrolling the rules up to the nav marks "' + (await navState(page)).cur + '"');
      await placeAt('rules', 200);
      if ((await navState(page)).cur !== 'checks') bad(tag + ': above the rules (the big idea) the nav should still mark Checks, marks "' + (await navState(page)).cur + '"');
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); await page.waitForTimeout(250);
      n = await navState(page);
      if (n.cur !== 'practice' || !n.inView) bad(tag + ': the end of the page marks "' + n.cur + '"');
      await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(250);
      if (!['', L.core ? 'core' : L.shortcuts ? 'shortcuts' : 'checks'].includes((await navState(page)).cur)) bad(tag + ': the top of the page marks "' + (await navState(page)).cur + '"');
      // a Core item's link opens its target in place: no new page, a question type shows in the one-box view (another one showed before), a rule
      // in its big view, with the pulse. A link the cap hides under the fade is reached through the card's own big view
      if (L.core) {
      const goto = await page.$eval('#' + L.id + '-core-1 .core-go', (a) => a.dataset.goto);
      await page.evaluate((g) => { const d = document.getElementById(g); if (d && d.classList.contains('type-box')) { const t = [...d.closest('[data-tview]').querySelectorAll('[data-ttab]')].find((x) => x.getAttribute('aria-controls') !== g); if (t) t.click(); } }, goto);
      const hist = await page.evaluate(() => history.length);
      await page.$eval('#' + L.id + '-core-1', (el) => el.scrollIntoView({ block: 'center' })); await page.waitForTimeout(400);
      const hidden = await page.$eval('#' + L.id + '-core-1', (c) => c.querySelector('.core-go').getBoundingClientRect().bottom > c.getBoundingClientRect().bottom - 90);
      if (hidden) { await page.click('#' + L.id + '-core-1 .ccard-btn'); await page.waitForTimeout(500); await page.click('#core .bv-box .core-go'); }
      else await page.click('#' + L.id + '-core-1 .core-go');
      await page.waitForTimeout(100); await still(page); await page.waitForTimeout(150);
      const g = await page.evaluate(LANDED, goto);
      if (!g.ok || !g.pulse || g.top < 0 || g.top > 220 || !g.below || g.hash !== '#/' + L.id || g.hist !== hist) bad(tag + ': the Core link to ' + goto + (hidden ? ' (through the big view)' : '') + ': ' + JSON.stringify(g));
      await page.keyboard.press('Escape'); await page.waitForTimeout(450);
      }
      // Expand all lists every question type open (its label turns to Collapse all, the tabs and < > go); Collapse all goes back to one box
      const ea = () => page.evaluate(() => { const b = document.querySelector('#types [data-action="expand-all"]'), boxes = [...document.querySelectorAll('#types .type-box')], shown = (e) => e.getClientRects().length > 0;
        return { label: b.textContent.trim(), pressed: b.getAttribute('aria-pressed'), shown: boxes.filter(shown).length, n: boxes.length, tabs: shown(document.querySelector('#types .tview-tabs')),
          nav: [...document.querySelectorAll('#types .tview-nav')].filter(shown).length, panels: boxes.filter((x) => x.getAttribute('role') === 'tabpanel').length }; });
      let e0 = await ea();
      if (e0.label !== 'Expand all' || e0.pressed !== 'false' || e0.shown !== 1 || !e0.tabs || e0.panels !== e0.n) bad(tag + ': the question types before Expand all ' + JSON.stringify(e0));
      await page.click('#types [data-action="expand-all"]'); await done(page);
      e0 = await ea();
      if (e0.label !== 'Collapse all' || e0.pressed !== 'true' || e0.shown !== e0.n || e0.tabs || e0.nav || e0.panels) bad(tag + ': Expand all ' + JSON.stringify(e0));
      await page.click('#types [data-action="expand-all"]'); await done(page);
      e0 = await ea();
      if (e0.label !== 'Expand all' || e0.pressed !== 'false' || e0.shown !== 1 || !e0.tabs || e0.panels !== e0.n) bad(tag + ': Collapse all ' + JSON.stringify(e0));
      await audit(page, tag);
      await ctx.close();
    }
    // deep links straight to the new anchors (and to the last question type, a rule) land on them with the pulse: a card in its section's big view
    for (const L of LAYERS) for (const [w, h] of [[1280, 800], [390, 844]]) {
      const { ctx, page } = await newPage(browser, { width: w, height: h });
      for (const a of [L.core && L.id + '-core-2', L.shortcuts && L.id + '-short-' + L.shortcuts, L.id + '-check-1', L.id + '-type-' + L.types, L.id + '-rule-2', 'checks'].filter(Boolean)) {
        await page.goto(BASE + '#/' + L.id + '/' + a); await settle(page); await page.waitForTimeout(100); await still(page); await page.waitForTimeout(350);
        const d = await page.evaluate(LANDED, a);
        if (!d.ok || !d.pulse || !d.focus || d.top > 220 || !d.below) bad('#/' + L.id + '/' + a + ' at ' + w + ': ' + JSON.stringify(d));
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
        const d = await page.evaluate(LANDED, 'm5-short-1');
        if (d.hash !== '#/m5/m5-short-1' || !d.ok || !d.pulse || d.top < 0 || d.top > 220 || !d.below) bad('the Sarrus search result: ' + JSON.stringify(d));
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
    { // a section link while a card is open above: the card closes first, and the glide lands on the section (it stopped short of it by the card's change of height)
      await Promise.all([[1440, 900, false], [390, 844, true]].map(async ([w, h, mobile]) => {
        const { ctx, page } = await newPage(browser, { width: w, height: h }, { mobile });
        for (const [card, sec] of [['m3-core-1', 'rules'], ['m5-short-3', 'types'], ['m5-check-1', 'worked'], ['m5-rule-2', 'core']]) {
          await page.goto('about:blank'); await page.goto(BASE + '#/' + card.slice(0, 2) + '/' + card); await settle(page); await stillScroll(page); await page.waitForTimeout(300);
          await page.$eval('.secnav a[data-sec="' + sec + '"]', (a) => a.click()); await page.waitForTimeout(400); await stillScroll(page); await page.waitForTimeout(200);
          const r = await page.evaluate((s) => ({ gap: Math.round(document.getElementById(s).getBoundingClientRect().top - document.querySelector('.secnav').getBoundingClientRect().bottom), cur: (document.querySelector('.secnav a[aria-current]') || { dataset: {} }).dataset.sec || '', big: !!document.querySelector('.is-big') }), sec);
          if (r.gap < 0 || r.gap > 30 || r.big || r.cur !== sec) bad(w + ': from the open card ' + card + ' the link to ' + sec + ' lands in the wrong place ' + JSON.stringify(r));
        }
        for (const e of page.errors.splice(0)) bad(w + ' section links: ' + e); await ctx.close();
      }));
    }
    { // on phones the title of a Core item stands beside its number, however long it is
      for (const w of [360, 390]) { const { ctx, page } = await newPage(browser, { width: w, height: 800 }, { mobile: true }); for (const m of LAYERS.filter((l) => l.core).map((l) => l.id)) { await page.goto(BASE + '#/' + m); await settle(page); const l = await page.$$eval('#core .core-item', (c) => c.map((e) => { const n = e.querySelector('.core-n').getBoundingClientRect(), t = e.querySelector('.core-t').getBoundingClientRect(); return t.left < n.right + 4 || t.top > n.top + 12 ? e.id : ''; }).filter(Boolean)); if (l.length) bad(w + ': the title drops below its number in ' + l.join(', ')); } await ctx.close(); }
    }
  }

  console.log('Card grids and the big view: equal cards with a cap and Show more, the big view in place (its tabs, < >, the keys, Esc, outside, X, the focus, one section at a time, Core links, deep links), the motion, the question types\' arrows, the title bar that hides, back to top, the scrollbars, the hover rule, the column rule, the Home Screen app, print');
  {
    // Each card grid: every card as tall as the tallest, up to the cap; the cards cut off there (and only those) show the fade and Show more
    const GRIDS = () => [...document.querySelectorAll('#main [data-cards]')].filter((g) => g.offsetParent).map((g) => {
      const cards = [...g.querySelectorAll(':scope > [data-card]')], cap = parseFloat(getComputedStyle(cards[0]).maxHeight), bit = (b) => (b ? '1' : '0');
      const shown = (el) => !!el && getComputedStyle(el).display !== 'none' && getComputedStyle(el).visibility === 'visible';
      const h = cards.map((c) => c.getBoundingClientRect().height);
      const s = { sec: g.closest('section').id, n: cards.length, cap, h: h.map(Math.round), cut: cards.map((c) => bit(c.scrollHeight > c.clientHeight + 1)).join(''),
        marked: cards.map((c) => bit(c.classList.contains('is-cut'))).join(''), more: cards.map((c) => bit(shown(c.querySelector('.cg-more')))).join(''),
        fade: cards.map((c) => bit(getComputedStyle(c, '::after').visibility === 'visible')).join(''), buttons: cards.filter((c) => c.querySelector('.cg-more[data-more]')).length };
      // what each card would take without the cap and the shared rows
      g.style.gridAutoRows = 'auto'; g.style.alignItems = 'start'; cards.forEach((c) => { c.style.maxHeight = 'none'; });
      const nat = cards.map((c) => c.getBoundingClientRect().height);
      g.style.gridAutoRows = ''; g.style.alignItems = ''; cards.forEach((c) => { c.style.maxHeight = ''; });
      const want = Math.min(cap, Math.max(...nat));
      // fitGrids measures whole pixels with 1 px of slack, so a card is cut when it is over the cap by 1.5 px or more (less loses only part
      // of its bottom padding)
      return { ...s, want: Math.round(want), even: h.every((x) => Math.abs(x - want) <= 1.5), natCut: nat.map((x) => bit(x >= want + 1.5)).join('') };
    });
    const gridOK = (g) => g.even && g.cut === g.natCut && g.marked === g.cut && g.more === g.cut && g.fade === g.cut && g.buttons === g.n && g.h.every((x) => x <= g.cap + 0.5);
    for (const [w, h, dark] of [[390, 844, true], [360, 760, false], [820, 1180, false], [1280, 800, false], [1920, 1080, true]]) {
      const { ctx, page } = await newPage(browser, { width: w, height: h }, { dark, reduce: true });
      let cut = 0, all = 0;
      for (let m = 1; m <= 9; m++) {
        await page.goto(BASE + '#/m' + m); await settle(page); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(60);
        for (const g of await page.evaluate(GRIDS)) {
          all += g.n; cut += g.cut.split('1').length - 1;
          if (!gridOK(g)) bad(w + 'px m' + m + ' #' + g.sec + ': the cards ' + JSON.stringify(g));
        }
      }
      if (!cut || cut === all) bad(w + 'px: ' + cut + ' of ' + all + ' cards cut off; the cap should cut the tallest only');
      for (const e of page.errors.splice(0)) bad(w + 'px card grids: ' + e);
      await ctx.close();
    }

    // The big view's state: which section is open, its tabs and box, where the focus is; and that nothing lies over the page
    const BV = () => {
      const root = document.documentElement, open = [...document.querySelectorAll('#main section.is-big')], ae = document.activeElement;
      const name = (e) => (e.id ? '#' + e.id : e.tagName.toLowerCase() + '.' + [...e.classList].slice(0, 1).join('.'));
      const fixed = [...document.querySelectorAll('body *')].filter((e) => { const cs = getComputedStyle(e), r = e.getBoundingClientRect(); // a layer behind the page (z-index under 0: the sky's haze and grain) isn't over it
        return cs.position === 'fixed' && !(+cs.zIndex < 0) && cs.display !== 'none' && cs.visibility === 'visible' && +cs.opacity > 0 && r.width > 0 && r.height > 0 && r.right > 0 && r.left < innerWidth && r.bottom > 0 && r.top < innerHeight; }).map(name);
      const s = { n: open.length, fixed, overlay: !!document.querySelector('#la-reader, .reader-box, .reader-scrim') || root.classList.contains('reader-open'),
        lock: [root, document.body].some((e) => getComputedStyle(e).overflowY === 'hidden'), inert: [...document.querySelectorAll('[inert]')].filter((e) => !e.closest('.cg-ghosts')).map(name),
        drawer: !document.getElementById('sidebar').classList.contains('-translate-x-full') && innerWidth < 1024, hash: location.hash, hist: history.length, esc: window.__esc || 0,
        focus: !ae || ae === document.body ? 'body' : ae.matches('.ccard-btn') && ae.closest('[data-card]') ? 'card:' + ae.closest('[data-card]').id : ae.matches('.bv-box') ? 'box' : ae.dataset && ae.dataset.bvtab != null ? 'tab' + ae.dataset.bvtab : name(ae) };
      if (open.length !== 1) return { open: false, ...s };
      const sec = open[0], bv = sec.querySelector('.bigview'), box = bv.querySelector('.bv-box'), doc = box.querySelector('.bv-doc'), row = bv.querySelector('.bv-tabs');
      const tabs = [...row.querySelectorAll('[data-bvtab]')], cards = [...sec.querySelectorAll('[data-cards] > [data-card]')], sel = tabs.findIndex((t) => t.getAttribute('aria-selected') === 'true');
      const vis = (e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility === 'visible';
      const plain = (el) => { const c = el.cloneNode(true); c.querySelectorAll('.katex').forEach((k) => k.replaceWith('§')); c.querySelectorAll('.cg-more').forEach((k) => k.remove()); return c.textContent.replace(/\s+/g, ' ').trim(); };
      const b = box.getBoundingClientRect(), d = doc.getBoundingClientRect(), a = tabs[sel] && tabs[sel].getBoundingClientRect(), rr = row.getBoundingClientRect(), nav = document.querySelector('.secnav');
      const last = Math.max(...[...doc.querySelectorAll('.bv-card > *')].map((e) => e.getBoundingClientRect().bottom));
      return { open: true, ...s, sec: sec.id, sel, ntabs: tabs.length, ncards: cards.length, grid: getComputedStyle(sec.querySelector('[data-cards]')).display, inPlace: !!bv.closest('.cg-stage') && sec.contains(bv),
        role: row.getAttribute('role'), label: row.getAttribute('aria-label') === (sec.querySelector('.sec-t') || {}).textContent, panel: box.getAttribute('role') === 'tabpanel' && !!tabs[sel] && box.getAttribute('aria-labelledby') === tabs[sel].id,
        ids: tabs.every((t, k) => t.id === sec.id + '-bv-tab-' + (k + 1) && t.getAttribute('role') === 'tab' && t.getAttribute('aria-controls') === box.id), stops: tabs.filter((t) => t.tabIndex === 0).length,
        prev: vis(bv.querySelector('.bv-prev')), next: vis(bv.querySelector('.bv-next')), x: vis(bv.querySelector('.bv-x')),
        same: !!cards[sel] && plain(doc) === plain(cards[sel]), title: !!tabs[sel] && tabs[sel].querySelector('.chiptab-t').textContent.trim() === cards[sel].querySelector('.ccard-btn').textContent.trim(),
        zoom: +getComputedStyle(doc).zoom, fit: Math.round(b.bottom - parseFloat(getComputedStyle(box).paddingBottom) - last), over: box.scrollHeight > box.clientHeight + 1, docH: Math.round(d.height),
        width: Math.round(b.width), secW: Math.round(sec.getBoundingClientRect().width), secTop: Math.round(sec.getBoundingClientRect().top), barTop: Math.round(bv.getBoundingClientRect().top),
        floor: nav ? Math.round(nav.getBoundingClientRect().bottom) : 0, inView: !!a && a.left >= rr.left - 1 && (a.right <= rr.right + 1 || a.width > rr.width - 2), scrolls: row.scrollWidth > row.clientWidth + 1, wide: root.scrollWidth > innerWidth + 1,
        targets: Math.round(Math.min(...[...bv.querySelectorAll('.tab-nav, .bv-x')].filter(vis).map((e) => Math.min(e.getBoundingClientRect().width, e.getBoundingClientRect().height)), ...tabs.map((t) => t.getBoundingClientRect().height))),
        boxes: [...sec.querySelectorAll('.glass, .ccard')].filter((e) => e.getClientRects().length && e.getBoundingClientRect().height > 0).length };
    };
    const CHROME = ['div.sb-edge', 'div.sb-cap', '#sidebar', 'button.totop'];
    const noOverlay = (s) => !s.overlay && !s.lock && !s.inert.length && s.fixed.every((x) => CHROME.includes(x));
    // every running animation that ends, to its end (a switch fades out first, then starts the rest)
    const settled = (page) => page.evaluate(async () => {
      for (let k = 0; k < 12; k++) {
        const run = document.getAnimations().filter((a) => a.playState === 'running' && a.effect && isFinite(a.effect.getComputedTiming().endTime));
        if (!run.length) break;
        await Promise.all(run.map((a) => a.finished.catch(() => {}))); await new Promise((r) => requestAnimationFrame(r));
      }
      // and the page and the tab rows still (their glides are scrolls, not animations)
      const pos = () => [scrollY, ...[...document.querySelectorAll('.tab-row')].map((r) => r.scrollLeft)].join();
      let last = '', same = 0; const t0 = performance.now();
      while (same < 6 && performance.now() - t0 < 2000) { await new Promise((r) => requestAnimationFrame(r)); const p = pos(); if (p === last) same++; else { same = 0; last = p; } }
    }).then(() => page.waitForTimeout(40));
    for (const [vp, dark] of [[{ width: 1280, height: 800 }, false], [{ width: 390, height: 844 }, true], [{ width: 820, height: 1180 }, false]]) {
      const tag = 'm5 at ' + vp.width + (dark ? ' dark' : ''), phone = vp.width < 640;
      const { ctx, page } = await newPage(browser, vp, { dark });
      await page.goto(BASE + '#/m5'); await settle(page); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(100);
      // a mark on the page (a new render would drop it), and a count of the Escapes that reach the document (where the drawer listens)
      await page.evaluate(() => { document.querySelector('#main > *').dataset.keep = '1'; window.__esc = 0; document.addEventListener('keydown', (e) => { if (e.key === 'Escape') window.__esc++; }); });
      const kept = () => page.evaluate(() => document.querySelector('#main > *').dataset.keep === '1');
      const nShort = await page.evaluate(() => document.querySelectorAll('#shortcuts [data-card]').length);
      let s = await page.evaluate(BV);
      if (s.open || !noOverlay(s)) bad(tag + ': before any card opens ' + JSON.stringify(s));
      // Show more on a card the cap cuts off opens it in place: the section's grid gives way to the tab row and one big box, with the card's whole content, larger
      const cutId = await page.evaluate(() => { const c = [...document.querySelectorAll('#shortcuts [data-card]')].find((x) => x.classList.contains('is-cut') && x !== document.querySelector('#shortcuts [data-card]')); return c ? c.id : null; });
      if (!cutId) bad(tag + ': no shortcut card past the first is cut off: Show more is not tested');
      else {
        const k = +cutId.split('-').pop() - 1;
        await page.$eval('#' + cutId, (el) => el.scrollIntoView({ block: 'center' })); await page.waitForTimeout(450);
        const b0 = await page.evaluate(() => ({ top: Math.round(document.getElementById('shortcuts').getBoundingClientRect().top), hist: history.length }));
        await page.click('#' + cutId + ' .cg-more'); await settled(page);
        s = await page.evaluate(BV);
        if (!s.open || s.sec !== 'shortcuts' || s.sel !== k || s.ntabs !== nShort || s.ncards !== nShort || s.grid !== 'none' || !s.inPlace || s.role !== 'tablist' || !s.label || !s.panel || !s.ids || s.stops !== 1 || !s.x || s.prev !== (k > 0) || s.next !== (k < nShort - 1))
          bad(tag + ': Show more on ' + cutId + ' opens ' + JSON.stringify(s));
        if (!s.same || !s.title || !(s.zoom >= (phone ? 1.03 : 1.1))) bad(tag + ': the big view does not show the card\'s own content, larger ' + JSON.stringify({ same: s.same, title: s.title, zoom: s.zoom }));
        if (s.fit < -2 || s.fit > 14 || s.over || Math.abs(s.width - s.secW) > 2 || s.boxes !== 1) bad(tag + ': the big box fits its content, the full width, the only card ' + JSON.stringify({ fit: s.fit, over: s.over, width: s.width, secW: s.secW, boxes: s.boxes }));
        if (s.focus !== 'box' || !noOverlay(s) || s.hash !== '#/m5' || s.hist !== b0.hist || !(await kept())) bad(tag + ': the big view in place: its focus, nothing over the page, no new page or history entry ' + JSON.stringify(s));
        if (Math.abs(s.secTop - b0.top) > 2 && Math.abs(s.barTop - (s.floor + 8)) > 2) bad(tag + ': the section moved from ' + b0.top + ' to ' + s.secTop + ' (its tab row at ' + s.barTop + ', the nav ends at ' + s.floor + ')');
        if (s.barTop < s.floor - 1) bad(tag + ': the tab row opened under the bars (' + s.barTop + ' < ' + s.floor + ')');
        if (s.wide || !s.inView || (phone && (!s.scrolls || s.targets < 44))) bad(tag + ': the tab row: the chosen tab in view' + (phone ? ', scrolling sideways, 44 px targets ' : ' ') + JSON.stringify({ wide: s.wide, inView: s.inView, scrolls: s.scrolls, targets: s.targets }));
      }
      // a tab, < and > switch the card (< hides on the first, > on the last); so do ← and → while the focus is inside the section (on a tab the focus follows)
      await page.click('#shortcuts-bv-tab-2'); await settled(page); s = await page.evaluate(BV);
      if (s.sel !== 1 || !s.same || !s.title || !s.inView || !s.panel || !s.prev || !s.next) bad(tag + ': a tab does not switch the card ' + JSON.stringify(s));
      await page.click('#shortcuts .bv-next'); await settled(page); s = await page.evaluate(BV);
      if (s.sel !== 2 || !s.same) bad(tag + ': > ' + JSON.stringify([s.sel, s.same]));
      await page.click('#shortcuts .bv-prev'); await page.click('#shortcuts .bv-prev'); await settled(page); s = await page.evaluate(BV);
      if (s.sel !== 0 || s.prev || s.focus !== 'tab0' || !s.same) bad(tag + ': < back to the first card (it hides itself; the focus goes to the first tab) ' + JSON.stringify([s.sel, s.prev, s.focus, s.same]));
      await page.keyboard.press('ArrowRight'); await settled(page); s = await page.evaluate(BV);
      if (s.sel !== 1 || s.focus !== 'tab1') bad(tag + ': → on a tab ' + JSON.stringify([s.sel, s.focus]));
      await page.focus('#shortcuts-bv-box'); await page.keyboard.press('ArrowRight'); await settled(page); s = await page.evaluate(BV);
      if (s.sel !== 2 || s.focus !== 'box') bad(tag + ': → in the box ' + JSON.stringify([s.sel, s.focus]));
      await page.click('#shortcuts-bv-tab-' + nShort); await page.keyboard.press('ArrowRight'); await settled(page); s = await page.evaluate(BV);
      if (s.sel !== nShort - 1 || s.next || !s.inView || !s.same) bad(tag + ': the last card (> hidden, → stays) ' + JSON.stringify([s.sel, s.next, s.inView, s.same]));
      await page.click('#shortcuts-bv-tab-1'); await page.keyboard.press('ArrowLeft'); await settled(page); s = await page.evaluate(BV);
      if (s.sel !== 0 || s.prev || !s.inView) bad(tag + ': the first card (< hidden, ← stays) ' + JSON.stringify([s.sel, s.prev, s.inView]));
      // the arrow keys from outside the section do nothing to it
      await page.focus('#m5-rule-1 .ccard-btn'); await page.keyboard.press('ArrowRight'); await page.waitForTimeout(200); s = await page.evaluate(BV);
      if (s.sec !== 'shortcuts' || s.sel !== 0) bad(tag + ': an arrow key outside the section switched it ' + JSON.stringify([s.sec, s.sel]));
      // a long formula that scrolls sideways keeps the arrow keys
      const kd = await page.evaluate(() => [...document.querySelectorAll('#shortcuts [data-cards] > [data-card]')].findIndex((c) => c.querySelector('.katex-display')));
      if (kd >= 0) {
        await page.click('#shortcuts-bv-tab-' + (kd + 1)); await settled(page);
        const narrow = await page.addStyleTag({ content: '#shortcuts .bv-doc .katex-display { max-width: 3rem; }' });
        const sx = await page.evaluate(() => { const d = document.querySelector('#shortcuts .bv-doc .katex-display'); d.tabIndex = 0; d.focus(); return d.scrollWidth > d.clientWidth; });
        await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight'); await page.waitForTimeout(250);
        const fx = await page.evaluate(() => ({ sel: [...document.querySelectorAll('#shortcuts [data-bvtab]')].findIndex((t) => t.getAttribute('aria-selected') === 'true'), x: document.querySelector('#shortcuts .bv-doc .katex-display').scrollLeft }));
        if (!sx || fx.sel !== kd || !(fx.x > 0)) bad(tag + ': the arrow keys in a formula that scrolls sideways ' + JSON.stringify({ sx, ...fx }));
        await narrow.evaluate((e) => e.remove());
      }
      // Esc closes it and stops there: the drawer's Esc never sees it; the focus goes back to the card that was open; the page stays put
      await page.click('#shortcuts-bv-tab-2'); await settled(page);
      let top0 = await page.evaluate(() => Math.round(document.getElementById('shortcuts').getBoundingClientRect().top));
      await page.keyboard.press('Escape'); await settled(page); s = await page.evaluate(BV);
      let t1 = await page.evaluate(() => Math.round(document.getElementById('shortcuts').getBoundingClientRect().top));
      if (s.open || s.esc || s.drawer || s.focus !== 'card:m5-short-2' || s.hash !== '#/m5' || Math.abs(t1 - top0) > 2 || !noOverlay(s) || !(await kept())) bad(tag + ': Esc ' + JSON.stringify({ s, top0, t1 }));
      const g5 = (await page.evaluate(GRIDS)).find((g) => g.sec === 'shortcuts');
      if (!g5 || !gridOK(g5)) bad(tag + ': the grid after closing ' + JSON.stringify(g5));
      if (phone) { // the menu button is outside the section: opening the drawer closes the big view, and Esc then closes the drawer
        await page.click('#m5-short-3 .ccard-btn'); await settled(page);
        await page.evaluate(() => document.getElementById('menu-btn').click()); await page.waitForTimeout(350); s = await page.evaluate(BV);
        if (s.open || !s.drawer) bad(tag + ': opening the drawer should close the big view ' + JSON.stringify([s.open, s.drawer]));
        await page.keyboard.press('Escape'); await page.waitForTimeout(350); s = await page.evaluate(BV);
        if (s.open || s.drawer || s.esc !== 1) bad(tag + ': Esc should then close the drawer ' + JSON.stringify(s));
        await page.evaluate(() => { window.__esc = 0; document.activeElement.blur(); });
      }
      // Enter on a card's title opens it; one section at a time: a card of another section opens there and closes this one
      await page.focus('#m5-rule-4 .ccard-btn'); await page.keyboard.press('Enter'); await settled(page); s = await page.evaluate(BV);
      if (!s.open || s.sec !== 'rules' || s.sel !== 3 || s.focus !== 'box') bad(tag + ': Enter on a card\'s title ' + JSON.stringify([s.open, s.sec, s.sel, s.focus]));
      await page.$eval('#m5-check-2', (el) => el.scrollIntoView({ block: 'center' })); await page.waitForTimeout(300);
      await page.click('#m5-check-2 .ccard-btn'); await settled(page); s = await page.evaluate(BV);
      if (!s.open || s.n !== 1 || s.sec !== 'checks' || s.sel !== 1) bad(tag + ': one section at a time ' + JSON.stringify([s.n, s.sec, s.sel]));
      // a click inside the box keeps it open; a click outside the section closes it (the focus back on the card, unless the click took it); so does X
      const pb = await page.evaluate(() => { const b = document.querySelector('#checks .bv-box').getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + 24 }; });
      await page.mouse.click(pb.x, pb.y); await page.waitForTimeout(120);
      if (!(await page.evaluate(BV)).open) bad(tag + ': a click inside the box closes it');
      top0 = await page.evaluate(() => Math.round(document.getElementById('checks').getBoundingClientRect().top));
      await page.evaluate(() => { const r = document.querySelector('#checks').getBoundingClientRect(); window.scrollBy(0, r.top - 140); }); await page.waitForTimeout(300);
      const outPt = await page.evaluate(() => { const r = document.querySelector('#checks').getBoundingClientRect(); return { x: Math.round(r.left + 6), y: Math.round(r.top - 6) }; });
      await page.mouse.click(outPt.x, outPt.y); await settled(page); s = await page.evaluate(BV);
      if (s.open || s.focus !== 'card:m5-check-2') bad(tag + ': a click outside the section ' + JSON.stringify({ s, outPt }));
      await page.click('#m5-check-1 .ccard-btn'); await settled(page);
      await page.click('#checks .bv-x'); await settled(page); s = await page.evaluate(BV);
      if (s.open || s.focus !== 'card:m5-check-1' || s.esc) bad(tag + ': X ' + JSON.stringify(s));
      await page.click('#m5-check-1 .ccard-btn'); await settled(page);
      await page.click('#types [data-action="expand-all"]'); await settled(page); s = await page.evaluate(BV);
      if (s.open || !(await page.evaluate(() => document.activeElement === document.querySelector('#types [data-action="expand-all"]')))) bad(tag + ': a click on a button outside should close the big view and keep the focus there ' + JSON.stringify([s.open, s.focus]));
      await page.click('#types [data-action="expand-all"]'); await page.waitForTimeout(100);
      // a Core item's link inside the big box goes to its target in place (a question type becomes the one shown; a rule opens in its own big view)
      const goto = await page.$eval('#m5-core-1 .core-go', (a) => a.dataset.goto);
      await page.evaluate((g) => { const d = document.getElementById(g); if (d && d.classList.contains('type-box')) { const t = [...d.closest('[data-tview]').querySelectorAll('[data-ttab]')].find((x) => x.getAttribute('aria-controls') !== g); if (t) t.click(); } }, goto);
      await page.$eval('#m5-core-1', (el) => el.scrollIntoView({ block: 'center' })); await page.waitForTimeout(300);
      await page.click('#m5-core-1 .ccard-btn'); await settled(page);
      const hist = await page.evaluate(() => history.length);
      await page.click('#core .bv-box .core-go'); await page.waitForTimeout(150); await stillScroll(page); await page.waitForTimeout(150);
      const cg = await page.evaluate(LANDED, goto);
      if (!cg.ok || !cg.pulse || cg.top < 0 || cg.top > 220 || !cg.below || cg.hash !== '#/m5' || cg.hist !== hist) bad(tag + ': the Core link inside the big box to ' + goto + ': ' + JSON.stringify(cg));
      if (!noOverlay(await page.evaluate(BV))) bad(tag + ': something lies over the page after the Core link');
      await page.keyboard.press('Escape'); await settled(page);
      // every card grid of the page: each card in the big view, with its own content and nothing that scrolls the page sideways
      for (const id of await page.evaluate(() => [...document.querySelectorAll('#main [data-cards]')].map((g) => g.closest('section').id))) {
        await page.$eval('#' + id, (el) => el.scrollIntoView({ block: 'start' })); await page.waitForTimeout(250);
        await page.click('#' + id + ' [data-card] .ccard-btn'); await settled(page);
        const n = await page.evaluate((i) => document.querySelectorAll('#' + i + ' [data-cards] > [data-card]').length, id);
        for (let k = 0; k < n; k++) {
          if (k) { await page.keyboard.press('ArrowRight'); await settled(page); }
          const a = await page.evaluate(BV);
          if (!a.open || a.sec !== id || a.sel !== k || a.ntabs !== n || a.wide || !a.same || !a.title || a.fit < -2 || a.fit > 14 || a.over || !a.inView) bad(tag + ' #' + id + ' card ' + (k + 1) + ' in the big view: ' + JSON.stringify({ sel: a.sel, n: a.ntabs, wide: a.wide, same: a.same, title: a.title, fit: a.fit, over: a.over, inView: a.inView }));
        }
        await page.keyboard.press('Escape'); await settled(page);
      }
      await audit(page, tag + ' after the big view');
      await ctx.close();
    }
    // Every module, phone and desktop: the first and the last card of each grid in the big view, with no sideways scroll
    for (const [vp, dark] of [[{ width: 390, height: 844 }, true], [{ width: 1280, height: 800 }, false]]) {
      const { ctx, page } = await newPage(browser, vp, { dark, reduce: true });
      for (let m = 1; m <= 9; m++) {
        await page.goto(BASE + '#/m' + m); await settle(page);
        for (const id of await page.evaluate(() => [...document.querySelectorAll('#main [data-cards]')].map((g) => g.closest('section').id))) {
          const n = await page.evaluate((i) => document.querySelectorAll('#' + i + ' [data-cards] > [data-card]').length, id);
          await page.click('#' + id + ' [data-card] .ccard-btn'); await page.waitForTimeout(40);
          for (const k of [0, n - 1]) {
            if (k) { await page.click('#' + id + '-bv-tab-' + (k + 1)); await page.waitForTimeout(40); }
            const a = await page.evaluate(BV);
            if (!a.open || a.sel !== k || a.wide || !a.same || a.fit < -2 || a.fit > 14 || a.over || a.boxes !== 1) bad(vp.width + 'px m' + m + ' #' + id + ' card ' + (k + 1) + ' in the big view: ' + JSON.stringify({ open: a.open, sel: a.sel, wide: a.wide, same: a.same, fit: a.fit, boxes: a.boxes }));
          }
          await page.keyboard.press('Escape'); await page.waitForTimeout(60);
        }
      }
      for (const e of page.errors.splice(0)) bad(vp.width + 'px big views: ' + e);
      await ctx.close();
    }
    // Deep links to a question type that isn't the first, a rule, a check and a shortcut: the type shows in the one-box view; a card opens in its section's big view, its tab chosen
    for (const [w, h] of [[1280, 800], [360, 760]]) {
      const { ctx, page } = await newPage(browser, { width: w, height: h });
      await page.goto(BASE + '#/'); await settle(page);
      for (const a of ['m5-type-3', 'm6-type-4', 'm5-rule-4', 'm5-check-2', 'm7-short-3']) {
        const mid = a.split('-')[0];
        await page.goto(BASE + '#/' + mid + '/' + a); await settle(page); await page.waitForTimeout(100); await stillScroll(page);
        const d = await page.evaluate(LANDED, a), o = await page.evaluate(BV);
        if (!d.ok || !d.pulse || !d.focus || d.top < 0 || d.top > 220 || !d.below || !noOverlay(o) || o.wide) bad('#/' + mid + '/' + a + ' at ' + w + ': ' + JSON.stringify({ d, o: { fixed: o.fixed, wide: o.wide } }));
      }
      await ctx.close();
    }

    // The motion (not with reduced motion): the tapped card grows into the box while the others shrink into their tabs, in about 340 ms, and the
    // section's top stays where it was on screen all along; closing plays it back. A switch fades the old card out, then the new one in as its title rises 8 px
    const OPENING = (sel) => new Promise((done) => {
      const card = document.querySelector(sel), sec = card.closest('section'), y0 = sec.getBoundingClientRect().top, frames = [];
      const close = !!sec.classList.contains('is-big');
      (close ? sec.querySelector('.bv-x') : card.querySelector('.ccard-btn')).click();
      const anims = document.getAnimations().filter((a) => a.playState === 'running' && a.effect && a.effect.target && sec.contains(a.effect.target));
      const t0 = performance.now();
      const tick = () => {
        frames.push({ t: Math.round(performance.now() - t0), dy: Math.round((sec.getBoundingClientRect().top - y0) * 10) / 10, ghosts: sec.querySelectorAll('.cg-ghosts > *').length });
        if (performance.now() - t0 < 700) requestAnimationFrame(tick);
        else done({ n: anims.length, longest: Math.max(0, ...anims.map((a) => a.effect.getComputedTiming().endTime)), easing: [...new Set(anims.map((a) => a.effect.getComputedTiming().easing))],
          shift: Math.max(...frames.map((f) => Math.abs(f.dy))), mid: (frames.find((f) => f.t >= 120) || {}).ghosts, end: frames[frames.length - 1].ghosts, frames: frames.length,
          left: document.getAnimations().filter((a) => a.playState === 'running' && a.effect && a.effect.target && sec.contains(a.effect.target)).length, big: sec.classList.contains('is-big') });
      };
      requestAnimationFrame(tick);
    });
    const SWITCHING = ([secId, k]) => new Promise((done) => {
      const sec = document.getElementById(secId), tv = sec.querySelector('[data-tview]'), bv = sec.querySelector('.bigview');
      const cur = () => (tv ? tv.querySelector('.type-box.is-cur') : bv.querySelector('.bv-doc'));
      const titleOf = (el) => { const t = el && el.querySelector('[data-card-title], .type-h'); return t ? t.textContent.trim() : ''; };
      const tabs = tv ? tv.querySelectorAll('[data-ttab]') : bv.querySelectorAll('[data-bvtab]'), want = titleOf(tv ? tv.querySelectorAll('.type-box')[k] : sec.querySelectorAll('[data-cards] > [data-card]')[k]);
      const old = titleOf(cur()), frames = [], row = tabs[0].parentElement;
      tabs[k].click();
      const t0 = performance.now();
      const tick = () => {
        const el = cur(), t = el && el.querySelector('[data-card-title], .type-h');
        frames.push({ t: Math.round(performance.now() - t0), title: titleOf(el), op: el ? +getComputedStyle(el).opacity : 1, rise: t ? getComputedStyle(t).transform : 'none', h: Math.round((tv ? tv.querySelector('.types-list') : bv.querySelector('.bv-box')).getBoundingClientRect().height), x: Math.round(row.scrollLeft) });
        if (performance.now() - t0 < 750) requestAnimationFrame(tick);
        else { const i = frames.findIndex((f) => f.title === want);
          done({ old, want, swap: i < 0 ? -1 : frames[i].t, out: frames.slice(0, Math.max(i, 0)).some((f) => f.op < 0.9 && f.title === old), in: i >= 0 && frames.slice(i).some((f) => f.op < 0.9),
            rose: i >= 0 && frames.slice(i).some((f) => /^matrix\(1, 0, 0, 1, 0, [1-8]/.test(f.rise)), end: frames[frames.length - 1], heights: new Set(frames.map((f) => f.h)).size, xs: new Set(frames.map((f) => f.x)).size }); }
      };
      requestAnimationFrame(tick);
    });
    for (const [vp, dark] of [[{ width: 1280, height: 800 }, false], [{ width: 390, height: 844 }, true]]) {
      const tag = 'motion at ' + vp.width;
      const { ctx, page } = await newPage(browser, vp, { dark });
      await page.goto(BASE + '#/m5'); await settle(page); await page.evaluate(() => document.fonts.ready);
      await page.evaluate(() => { const el = document.getElementById('rules'), nb = document.querySelector('.secnav').getBoundingClientRect().bottom; scrollTo(0, el.getBoundingClientRect().top + scrollY - nb - 40); }); await page.waitForTimeout(450);
      let m = await page.evaluate(OPENING, '#m5-rule-3');
      if (!m.big || m.n < 4 || m.longest < 300 || m.longest > 400 || m.shift > 1 || !m.mid || m.end || m.left || m.frames < 10) bad(tag + ': opening ' + JSON.stringify(m));
      if (!m.easing.includes('cubic-bezier(0.16, 1, 0.3, 1)')) bad(tag + ': the opening does not use the app\'s --ease ' + JSON.stringify(m.easing));
      let w = await page.evaluate(SWITCHING, ['rules', 5]);
      if (w.end.title !== w.want || w.swap < 60 || w.swap > 260 || !w.out || !w.in || !w.rose || w.end.op !== 1 || w.end.rise !== 'none') bad(tag + ': switching the big view ' + JSON.stringify(w));
      if (vp.width < 640 && w.xs < 3) bad(tag + ': the tab row should glide to the chosen tab ' + JSON.stringify(w));
      m = await page.evaluate(OPENING, '#m5-rule-6');
      if (m.big || m.n < 4 || m.longest < 300 || m.longest > 400 || m.shift > 1 || !m.mid || m.end || m.left) bad(tag + ': closing ' + JSON.stringify(m));
      w = await page.evaluate(SWITCHING, ['types', 3]);
      if (w.end.title !== w.want || w.swap < 60 || w.swap > 260 || !w.out || !w.in || !w.rose || w.end.op !== 1) bad(tag + ': switching the question types ' + JSON.stringify(w));
      for (const e of page.errors.splice(0)) bad(tag + ': ' + e);
      await ctx.close();
    }
    { // with reduced motion: everything at once
      const { ctx, page } = await newPage(browser, { width: 390, height: 844 }, { reduce: true });
      await page.goto(BASE + '#/m5'); await settle(page);
      const r = await page.evaluate(() => { const card = document.getElementById('m5-rule-2'), sec = card.closest('section'), running = () => document.getAnimations().filter((a) => a.playState === 'running').length;
        card.querySelector('.ccard-btn').click(); const a = running(), open = sec.classList.contains('is-big');
        sec.querySelector('[data-bvtab="4"]').click(); const b = running(), title = sec.querySelector('.bv-doc [data-card-title]').textContent.trim() === document.querySelector('#m5-rule-5 .ccard-btn').textContent.trim();
        const tv = document.getElementById('m5-tview'); tv.querySelector('[data-ttab="2"]').click(); const c = running(), type = tv.querySelector('.type-box.is-cur') === document.getElementById('m5-type-3');
        sec.querySelector('.bv-x').click(); const d = running();
        return { a, b, c, d, open, title, type, closed: !sec.classList.contains('is-big'), row: getComputedStyle(sec.querySelector('.tab-row')).scrollBehavior, card: getComputedStyle(card).transitionDuration }; });
      if (r.a || r.b || r.c || r.d || !r.open || !r.title || !r.type || !r.closed || r.row !== 'auto' || r.card !== '0s') bad('reduced motion: the big view and the question types should switch at once ' + JSON.stringify(r));
      await ctx.close();
    }

    // The question types: one box at a time, a tab per type, < and > at the two ends of the tab row (never sticky: they move with the page);
    // < hidden on the first, > on the last; the arrow keys inside the section only; Expand all and Collapse all
    const TV = (id) => {
      const tv = document.getElementById(id), boxes = [...tv.querySelectorAll('.type-box')], tabs = [...tv.querySelectorAll('[data-ttab]')], ae = document.activeElement;
      const cur = boxes.findIndex((b) => b.classList.contains('is-cur')), row = tv.querySelector('.tview-tabs'), s = row.getBoundingClientRect(), a = tabs[cur] ? tabs[cur].getBoundingClientRect() : null;
      const pv = tv.querySelector('.tview-prev'), nx = tv.querySelector('.tview-next'), p = pv.getBoundingClientRect(), n = nx.getBoundingClientRect(), mid = (r) => (r.top + r.bottom) / 2;
      const vis = (e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility === 'visible';
      return { cur, n: boxes.length, shown: boxes.filter((b) => b.getClientRects().length).length, sel: tabs.findIndex((t) => t.getAttribute('aria-selected') === 'true'), stops: tabs.filter((t) => t.tabIndex === 0).length,
        prev: vis(pv), next: vis(nx), list: !!tv.querySelector('[role="tablist"]'),
        aria: tabs.every((t, k) => t.getAttribute('role') === 'tab' && t.getAttribute('aria-controls') === boxes[k].id && boxes[k].getAttribute('aria-labelledby') === t.id && boxes[k].getAttribute('role') === 'tabpanel'),
        inView: !!a && a.left >= s.left - 1 && (a.right <= s.right + 1 || a.width > s.width - 2), wide: document.documentElement.scrollWidth > innerWidth + 1,
        focus: !ae ? '' : ae.dataset.ttab != null ? 'tab' + ae.dataset.ttab : ae.classList.contains('type-box') ? 'box' + boxes.indexOf(ae) : ae.tagName.toLowerCase(),
        targets: Math.round(Math.min(...tabs.map((t) => t.getBoundingClientRect().height), ...[pv, nx].map((b) => Math.min(b.getBoundingClientRect().width, b.getBoundingClientRect().height)))),
        pos: getComputedStyle(pv).position + ',' + getComputedStyle(nx).position, ends: p.right <= s.left + 1 && n.left >= s.right - 1 && Math.abs(mid(p) - mid(s)) <= 3 && Math.abs(mid(n) - mid(s)) <= 3,
        rel: [p.top - s.top, n.top - s.top, p.left - s.left, n.left - s.right].map(Math.round).join(), top: Math.round(p.top) };
    };
    for (const [vp, dark] of [[{ width: 1280, height: 800 }, false], [{ width: 390, height: 844 }, true], [{ width: 360, height: 760 }, false]]) {
      const tag = 'm5 at ' + vp.width + (dark ? ' dark' : ''), phone = vp.width < 640;
      const { ctx, page } = await newPage(browser, vp, { dark, reduce: true });
      await page.goto(BASE + '#/m5'); await settle(page);
      await page.evaluate(() => { const el = document.getElementById('types'), nb = document.querySelector('.secnav').getBoundingClientRect().bottom; scrollTo(0, el.getBoundingClientRect().top + scrollY - nb - 8); }); await page.waitForTimeout(150);
      let t = await page.evaluate(TV, 'm5-tview');
      if (t.cur !== 0 || t.shown !== 1 || t.sel !== 0 || t.stops !== 1 || t.prev || !t.next || !t.list || !t.aria || !t.inView || t.wide) bad(tag + ': the question types at first ' + JSON.stringify(t));
      if (/sticky|fixed|absolute/.test(t.pos) || !t.ends) bad(tag + ': < and > should sit at the two ends of the tab row, not sticky ' + JSON.stringify(t));
      if (phone && t.targets < 44) bad(tag + ': the question types\' tabs and buttons are under 44 px (' + t.targets + ')');
      // scrolling: the arrows keep their place by the tab row and move with the page
      const rel0 = t.rel, top0 = t.top;
      for (const dy of [120, 300]) {
        await page.evaluate((d) => scrollBy(0, d), dy); await page.waitForTimeout(120);
        const u = await page.evaluate(TV, 'm5-tview');
        if (u.rel !== rel0 || /sticky|fixed|absolute/.test(u.pos)) bad(tag + ': scrolled ' + dy + ' px, the arrows moved against the tab row: ' + u.rel + ' (was ' + rel0 + ')');
        if (Math.abs(u.top - (top0 - dy)) > 1) bad(tag + ': scrolled ' + dy + ' px, an arrow moved ' + (top0 - u.top) + ' px: it should move with the page');
        await page.evaluate((d) => scrollBy(0, -d), dy); await page.waitForTimeout(120);
      }
      await page.click('#m5-tview .tview-next'); t = await page.evaluate(TV, 'm5-tview');
      if (t.cur !== 1 || t.sel !== 1 || !t.prev || !t.next || t.shown !== 1) bad(tag + ': > ' + JSON.stringify(t));
      await page.click('#m5-tview .tview-prev'); t = await page.evaluate(TV, 'm5-tview');
      if (t.cur !== 0 || t.prev || t.focus !== 'tab0') bad(tag + ': < back to the first box (it hides itself; the focus goes to the first tab) ' + JSON.stringify(t));
      await page.click('#m5-tview [data-ttab="' + (t.n - 1) + '"]'); t = await page.evaluate(TV, 'm5-tview');
      if (t.cur !== t.n - 1 || t.next || !t.prev || !t.inView || t.wide || t.shown !== 1 || !t.ends) bad(tag + ': the last tab ' + JSON.stringify(t));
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
      if ((await page.evaluate(BV)).open) bad(tag + ': an arrow key opened a big view');
      await page.click('#types [data-action="expand-all"]'); await done(page);
      await page.focus('#m5-type-2'); await page.keyboard.press('ArrowRight'); t = await page.evaluate(TV, 'm5-tview');
      if (t.shown !== t.n || t.cur !== t.n - 2) bad(tag + ': with every box open the arrow keys should do nothing ' + JSON.stringify(t));
      await page.click('#types [data-action="expand-all"]'); await done(page); t = await page.evaluate(TV, 'm5-tview');
      if (t.shown !== 1 || t.cur !== t.n - 2) bad(tag + ': Collapse all should show the box that was shown ' + JSON.stringify(t));
      await audit(page, tag + ' after the question types');
      await ctx.close();
    }

    // The title bar (phones and tablets, below 1024 px): after 24 px of scrolling down, past the first 80 px, it slides up and the section nav
    // moves up with it; 24 px back up brings both back; near the top, while the drawer is open and while the focus is in it, it stays
    const BAR = () => { const tb = document.getElementById('topbar').getBoundingClientRect(), nav = document.querySelector('.secnav'), root = document.documentElement;
      return { y: Math.round(scrollY), away: root.classList.contains('bar-away'), fab: root.classList.contains('fab-away'), top: Math.round(tb.top), bottom: Math.round(tb.bottom), nav: nav ? Math.round(nav.getBoundingClientRect().top) : null,
        cap: (() => { const c = document.querySelector('.sb-cap'), r = c.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.height), getComputedStyle(c).transform]; })(), tr: getComputedStyle(document.getElementById('topbar')).transitionDuration }; };
    const scrollSteps = async (page, to, step = 20) => { await page.evaluate(async ([to, step]) => { const d = Math.sign(to - scrollY); while (Math.abs(to - scrollY) > 0.5) { scrollTo(0, Math.abs(to - scrollY) < step ? to : scrollY + d * step); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); } }, [to, step]); await page.waitForTimeout(380); };
    for (const [vp, dark, reduce] of [[{ width: 390, height: 844 }, false, false], [{ width: 360, height: 760 }, true, false], [{ width: 820, height: 1180 }, false, false], [{ width: 390, height: 844 }, false, true]]) {
      const tag = 'the title bar at ' + vp.width + (reduce ? ', reduced motion' : '');
      const { ctx, page } = await newPage(browser, vp, { dark, reduce });
      await page.goto(BASE + '#/m5'); await settle(page);
      let b = await page.evaluate(BAR);
      if (b.away || b.top !== 0) bad(tag + ': at the top of the page ' + JSON.stringify(b));
      await scrollSteps(page, 70); b = await page.evaluate(BAR);
      if (b.away) bad(tag + ': it went within the first 80 px ' + JSON.stringify(b));
      await scrollSteps(page, 900); b = await page.evaluate(BAR);
      if (!b.away || !b.fab || b.bottom > 0 || b.nav !== 0 || b.cap.join() !== '0,0,none') bad(tag + ': scrolling down ' + JSON.stringify(b));
      await scrollSteps(page, 885, 5); b = await page.evaluate(BAR);
      if (!b.away) bad(tag + ': a nudge of 15 px up brought it back ' + JSON.stringify(b));
      await scrollSteps(page, 850, 5); b = await page.evaluate(BAR);
      if (b.away || b.fab || b.top !== 0 || b.nav !== 56) bad(tag + ': 35 px up should bring it back ' + JSON.stringify(b));
      await scrollSteps(page, 1500); b = await page.evaluate(BAR);
      if (!b.away) bad(tag + ': down again ' + JSON.stringify(b));
      if (reduce ? b.tr !== '0s' : b.tr !== '0.3s') bad(tag + ': the slide should take ' + (reduce ? 'no time' : '0.3 s') + ', takes ' + b.tr);
      // the focus in the title bar brings it back, and the page stays where it is (the browser would scroll to reveal the bar); the drawer keeps it while open
      await page.evaluate(() => document.getElementById('menu-btn').focus()); await page.waitForTimeout(380); b = await page.evaluate(BAR);
      if (b.away || b.top !== 0 || b.y !== 1500) bad(tag + ': the focus on the menu button should bring it back and leave the page where it was (1500) ' + JSON.stringify(b));
      await page.keyboard.press('Enter'); await page.waitForTimeout(380); b = await page.evaluate(BAR);
      if (b.away) bad(tag + ': it should stay while the drawer is open ' + JSON.stringify(b));
      await page.keyboard.press('Escape'); await page.waitForTimeout(380);
      await page.evaluate(() => document.activeElement.blur()); await page.waitForTimeout(380); b = await page.evaluate(BAR);
      if (!b.away) bad(tag + ': with the focus gone and the page scrolled down it should go again ' + JSON.stringify(b));
      await scrollSteps(page, 30, 200); b = await page.evaluate(BAR);
      if (b.away || b.top !== 0) bad(tag + ': near the top ' + JSON.stringify(b));
      await audit(page, tag);
      await ctx.close();
    }
    { // a wide screen has no title bar: the section nav stays at the top
      const { ctx, page } = await newPage(browser, { width: 1280, height: 800 });
      await page.goto(BASE + '#/m5'); await settle(page);
      await scrollSteps(page, 1500); const b = await page.evaluate(BAR);
      if (b.nav !== 0 || b.cap[1] !== 0) bad('1280: the section nav should stay at the top ' + JSON.stringify(b));
      await ctx.close();
    }
    // The Home Screen app: the title bar slides up under the cap over the top inset, which never moves; the section nav stops below the cap.
    // 24 px where the system reports no inset; 56 px as iPadOS 26 reports under its 24 px status bar
    for (const [vp, sat, dark] of [[{ width: 390, height: 844 }, 0, false], [{ width: 820, height: 1180 }, 56, true], [{ width: 1180, height: 820 }, 0, false]]) {
      const room = sat || 24, tag = vp.width + 'px in the Home Screen app (inset ' + room + ')', wide = vp.width >= 1024;
      const { ctx, page } = await newPage(browser, vp, { dark, reduce: true, initScript: () => { Object.defineProperty(navigator, 'standalone', { get: () => true }); } });
      await page.goto(BASE + '#/m5'); await settle(page);
      if (sat) await page.addStyleTag({ content: 'html.is-app { --sat: ' + sat + 'px !important; }' });
      const seenBand = () => page.evaluate((room) => { const seen = new Set();
        for (let y = 1; y < room; y += 4) for (const x of [12, innerWidth / 2, innerWidth - 12]) { const e = document.elementFromPoint(x, y); seen.add(!e ? 'none' : e.closest('.sb-cap') ? 'cap' : e.closest('#sidebar') ? 'sidebar' : 'page: ' + e.tagName.toLowerCase() + '.' + String(e.className).split(' ')[0]); }
        return [...seen]; }, room);
      await scrollSteps(page, 1500, 40); let b = await page.evaluate(BAR), band = await seenBand();
      if (b.cap.join() !== '0,' + room + ',none' || b.nav !== room || band.some((x) => x !== 'cap' && x !== 'sidebar') || (!wide && (!b.away || b.bottom > room))) bad(tag + ': scrolled down ' + JSON.stringify({ b, band }));
      await scrollSteps(page, 1440, 10); b = await page.evaluate(BAR); band = await seenBand();
      if (b.cap.join() !== '0,' + room + ',none' || band.some((x) => x !== 'cap' && x !== 'sidebar') || (!wide && (b.away || b.top !== 0 || b.nav !== 56 + room))) bad(tag + ': scrolled back up ' + JSON.stringify({ b, band }));
      await ctx.close();
    }

    // Back to top: hidden near the top, shown after max(300 px, half a screen); tucked into the right edge while the page scrolls down, back on the
    // way up and at the end; a round 44 px button in the bottom-right corner; a tap glides to the top (at once with reduced motion) and puts the focus there
    const TT = () => { const b = document.querySelector('.totop'), r = b.getBoundingClientRect(), cs = getComputedStyle(b);
      return { n: document.querySelectorAll('.totop').length, show: b.classList.contains('show'), seen: cs.visibility === 'visible' && +cs.opacity > 0.99 && r.right <= innerWidth + 0.5, w: Math.round(r.width), h: Math.round(r.height),
        right: Math.round(innerWidth - r.right), bottom: Math.round(innerHeight - r.bottom), round: cs.borderRadius, pos: cs.position, bg: cs.backgroundColor, label: b.getAttribute('aria-label'), y: Math.round(scrollY),
        focus: document.activeElement && document.activeElement.closest('#topbar, #sidebar') && document.activeElement.getAttribute('href') === '#/' ? document.activeElement.closest('#topbar, #sidebar').id : '' }; };
    for (const [vp, dark, reduce] of [[{ width: 390, height: 844 }, false, false], [{ width: 1280, height: 800 }, true, false], [{ width: 820, height: 1180 }, false, false], [{ width: 390, height: 844 }, true, true]]) {
      const tag = 'back to top at ' + vp.width + (dark ? ' dark' : '') + (reduce ? ', reduced motion' : '');
      const { ctx, page } = await newPage(browser, vp, { dark, reduce });
      await page.goto(BASE + '#/m5'); await settle(page);
      let t = await page.evaluate(TT);
      const btn1 = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--btn1-bg').trim());
      if (t.n !== 1 || t.show || t.seen || t.label !== 'Back to top' || t.pos !== 'fixed' || t.round !== '50%') bad(tag + ': at the top ' + JSON.stringify(t));
      const at = Math.max(300, vp.height / 2);
      await scrollSteps(page, at - 40, 40); t = await page.evaluate(TT);
      if (t.show) bad(tag + ': shown before ' + at + ' px ' + JSON.stringify(t));
      await scrollSteps(page, at + 400, 40); t = await page.evaluate(TT);
      if (!t.show || t.seen) bad(tag + ': scrolling down it should be tucked into the edge ' + JSON.stringify(t));
      await scrollSteps(page, at + 360, 5); t = await page.evaluate(TT);
      if (!t.show || !t.seen) bad(tag + ': on the way up it should come back ' + JSON.stringify(t));
      if (t.w !== 44 || t.h !== 44 || t.right !== (vp.width >= 860 ? 24 : 14) || t.bottom !== t.right) bad(tag + ': a 44 px button ' + (vp.width >= 860 ? 24 : 14) + ' px from the bottom-right corner ' + JSON.stringify(t));
      await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight)); await page.waitForTimeout(380); t = await page.evaluate(TT);
      if (!t.seen) bad(tag + ': at the end of the page it should show ' + JSON.stringify(t));
      await page.click('.totop'); if (reduce) await page.waitForTimeout(60); else { await page.waitForTimeout(100); await stillScroll(page); } await page.waitForTimeout(380);
      t = await page.evaluate(TT);
      if (t.y !== 0 || t.focus !== (vp.width >= 1024 ? 'sidebar' : 'topbar') || t.show) bad(tag + ': a tap should glide to the top and put the focus there ' + JSON.stringify(t));
      if (!reduce) { // the glide takes a while; with reduced motion it is at once
        await page.evaluate(() => scrollTo(0, 3000)); await page.waitForTimeout(80); await page.evaluate(() => scrollBy(0, -40)); await page.waitForTimeout(380);
        const y = await page.evaluate(() => { document.querySelector('.totop').click(); return new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(scrollY)))); });
        if (y < 100) bad(tag + ': the tap should glide, not jump (at ' + y + ' after two frames)');
        await stillScroll(page);
      } else {
        await page.evaluate(() => scrollTo(0, 3000)); await page.waitForTimeout(80); await page.evaluate(() => scrollBy(0, -40)); await page.waitForTimeout(80);
        const y = await page.evaluate(() => { document.querySelector('.totop').click(); return scrollY; });
        if (y !== 0) bad(tag + ': with reduced motion the tap should jump to the top (at ' + y + ')');
      }
      await page.emulateMedia({ media: 'print' });
      if ((await page.$eval('.totop', (e) => getComputedStyle(e).display)) !== 'none') bad(tag + ': the button is printed');
      await page.emulateMedia({ media: 'screen' }); await page.mouse.move(5, 5); await page.waitForTimeout(250);
      if (!btn1 || (await page.$eval('.totop', (e) => getComputedStyle(e).backgroundColor)) !== (await page.evaluate((c) => { const d = document.createElement('div'); d.style.color = c; document.body.append(d); const v = getComputedStyle(d).color; d.remove(); return v; }, btn1))) bad(tag + ': the button should wear the main button\'s colour (' + btn1 + ')');
      await ctx.close();
    }

    // The scrollbars (a browser that shows them, unlike the default headless one): the page and the sidebar 10 px, a chip tab row 6 px along its bottom;
    // a thin rounded thumb in the app's grey on a clear track (the page's colour shows through), no arrows; the section nav still hides its own
    {
      const sb = await chromium.launch({ ignoreDefaultArgs: ['--hide-scrollbars'] });
      try {
        for (const dark of [false, true]) {
          const tag = 'scrollbars, ' + (dark ? 'dark' : 'light');
          for (const vp of [{ width: 1280, height: 800 }, { width: 1100, height: 480 }, { width: 390, height: 844 }]) {
            const { ctx, page } = await newPage(sb, vp, { dark, reduce: true });
            await page.goto(BASE + '#/m5'); await settle(page);
            await page.evaluate(() => scrollTo(0, 2000)); await page.waitForTimeout(100);
            const r = await page.evaluate(() => { const nav = document.querySelector('#sidebar nav'), row = document.querySelector('#m5-tview .tview-tabs'), sn = document.querySelector('.secnav-in');
              return { page: innerWidth - document.documentElement.clientWidth, side: nav ? nav.offsetWidth - nav.clientWidth : -1, sideScroll: nav ? nav.scrollHeight > nav.clientHeight : false,
                row: row.offsetHeight - row.clientHeight, rowScroll: row.scrollWidth > row.clientWidth, nav: sn ? sn.offsetHeight - sn.clientHeight : -1, navScroll: sn ? sn.scrollWidth > sn.clientWidth : false, bg: getComputedStyle(document.body).backgroundColor }; });
            if (r.page !== 10) bad(tag + ' ' + vp.width + ': the page\'s scrollbar is ' + r.page + ' px, not 10');
            if (vp.width >= 1024 && r.sideScroll && r.side !== 10) bad(tag + ': the sidebar\'s scrollbar is ' + r.side + ' px, not 10');
            if (vp.height < 600 && !r.sideScroll) bad(tag + ': the sidebar does not scroll at ' + vp.height + ' px tall, so its bar is not tested');
            if (r.rowScroll && r.row !== 6) bad(tag + ' ' + vp.width + ': the question types\' tab row shows a ' + r.row + ' px bar, not 6');
            if (r.navScroll && r.nav !== 0) bad(tag + ' ' + vp.width + ': the section nav shows a scrollbar');
            if (vp.width < 640 && !r.rowScroll) bad(tag + ': the tab row does not scroll at 390 px, so its bar is not tested');
            // its colours: the track is the page's own colour; the thumb the app's grey (rgba over the page), no arrows at the ends
            if (vp.width >= 1024 && vp.height >= 600) {
              const png = await page.screenshot({ clip: { x: vp.width - 10, y: 0, width: 10, height: vp.height } });
              const px = await page.evaluate(async (b64) => { const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode(); const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
                const g = c.getContext('2d'); g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data, col = (y) => { const i = (y * c.width + 5) * 4; return [d[i], d[i + 1], d[i + 2]].join(); };
                const seen = {}; for (let y = 0; y < c.height; y++) seen[col(y)] = (seen[col(y)] || 0) + 1; return { top: col(2), bottom: col(c.height - 3), seen }; }, png.toString('base64'));
              const bg = r.bg.match(/\d+/g).slice(0, 3).map(Number), thumb = bg.map((v) => Math.round(dark ? v + 0.18 * (255 - v) : v * 0.8));
              const near = (s, c, tol = 4) => { const v = s.split(',').map(Number); return v.every((x, i) => Math.abs(x - c[i]) <= tol); };
              const keys = Object.keys(px.seen);
              if (!near(px.top, bg) || !near(px.bottom, bg)) bad(tag + ': the scrollbar\'s ends should show the page (no arrows): ' + px.top + ' / ' + px.bottom + ', the page ' + bg);
              if (!keys.some((k) => near(k, thumb, 6))) bad(tag + ': no thumb in the app\'s grey (' + thumb + '): ' + JSON.stringify(px.seen));
              if (keys.some((k) => !near(k, bg, 6) && !near(k, thumb, 8) && px.seen[k] > 3)) bad(tag + ': colours in the scrollbar that are neither the page nor the thumb: ' + JSON.stringify(px.seen));
            }
            if (vp.height >= 600) { // whatever scrolls sideways in a page (long code, a wide formula) has the thin bar too, not the system's 15 px one with arrows
              await page.goto(BASE + '#/m9'); await settle(page); const c = await page.evaluate(() => { document.querySelectorAll('#main details').forEach((d) => { d.open = true; }); LA.UI.flush(); return [...document.querySelectorAll('#main *')].filter((e) => e.getClientRects().length && /auto|scroll/.test(getComputedStyle(e).overflowX) && e.scrollWidth > e.clientWidth + 1).map((e) => [String(e.className).split(' ')[0], Math.round(e.offsetHeight - e.clientHeight - parseFloat(getComputedStyle(e).borderTopWidth) - parseFloat(getComputedStyle(e).borderBottomWidth))]); });
              if (c.filter((x) => x[0] === 'mcode').length < 3) bad(tag + ' ' + vp.width + ': too few long code cells to test ' + JSON.stringify(c)); if (c.some((x) => x[1] > 6)) bad(tag + ' ' + vp.width + ': a thick scrollbar in the MATLAB corner ' + JSON.stringify(c.filter((x) => x[1] > 6).slice(0, 5)));
            }
            await ctx.close();
          }
        }
      } finally { await sb.close(); }
    }

    // The hover rule for clickable cards: with a mouse a card lifts 1 px with the deeper shadow, its surface and edge brighten (tokens), and its text keeps 4.5:1.
    // In light mode the card is already white (#FFFFFF), so there only its edge and shadow deepen
    const RGB = (hex) => { const h = hex.replace('#', ''); return 'rgb(' + [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)).join(', ') + ')'; };
    const LUM = (rgb) => { const c = rgb.match(/\d+(\.\d+)?/g).slice(0, 3).map(Number).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
    // (under the pointer a card's surface is its plate's, which leans: see the tilt's own check)
    const STYLE = (sel) => { const el = document.querySelector(sel), cs = getComputedStyle(el), sf = el.matches('.is-held') ? getComputedStyle(document.querySelector('.tilt-plate.is-on')) : cs, root = getComputedStyle(document.documentElement);
      return { tf: cs.transform, sh: sf.boxShadow, bg: sf.backgroundColor, bd: sf.borderTopColor, cursor: cs.cursor, tokBg: root.getPropertyValue('--card-hover').trim(), tokCard: root.getPropertyValue('--card').trim() }; };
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
        await page.addStyleTag({ content: '.is-held { background: ' + s1.bg + ' !important; }' }); // the plate's colour, which lies behind the card's text
        await contrast(page, tag + ' ' + sel + ' hovered', sel);
      }
      await ctx.close();
    }
    // a touch screen: no hover (a card stays put under a finger) and a tap opens the card in its big view
    {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
      await routeAssets(ctx); const page = await ctx.newPage();
      await page.goto(BASE + '#/m5'); await settle(page);
      const mq = await page.evaluate(() => matchMedia('(hover: hover) and (pointer: fine)').matches);
      await page.$eval('#m5-rule-2', (el) => el.scrollIntoView({ block: 'center' })); await page.waitForTimeout(300);
      await page.hover('#m5-rule-2'); await page.waitForTimeout(400);
      const tf = await page.$eval('#m5-rule-2', (el) => getComputedStyle(el).transform);
      if (mq || tf !== 'none') bad('touch screen: a card should have no hover ' + JSON.stringify({ mq, tf }));
      await page.tap('#m5-rule-2'); await page.waitForTimeout(600);
      const r = await page.evaluate(BV);
      if (!r.open || r.sec !== 'rules' || r.sel !== 1 || r.wide || !noOverlay(r)) bad('touch screen: a tap should open the card in its big view ' + JSON.stringify(r));
      const more = await page.evaluate(() => { const c = [...document.querySelectorAll('#shortcuts [data-card]')].find((x) => x.classList.contains('is-cut')); return c ? c.id : ''; });
      if (more) {
        await page.$eval('#' + more, (el) => el.scrollIntoView({ block: 'center' })); await page.waitForTimeout(300);
        await page.tap('#' + more + ' .cg-more'); await page.waitForTimeout(600);
        const q = await page.evaluate(BV);
        if (!q.open || q.sec !== 'shortcuts' || q.sel !== +more.split('-').pop() - 1 || q.n !== 1) bad('touch screen: a tap on Show more ' + JSON.stringify(q));
      }
      await ctx.close();
    }
    {
      const { ctx, page } = await newPage(browser, { width: 1280, height: 800 }, { reduce: true });
      await page.goto(BASE + '#/m5'); await settle(page);
      await page.$eval('#m5-rule-2', (el) => el.scrollIntoView({ block: 'center' })); await page.hover('#m5-rule-2'); await page.waitForTimeout(100);
      const tf = await page.$eval('#m5-rule-2', (el) => getComputedStyle(el).transform);
      if (tf !== 'none') bad('reduced motion: a card lifts ' + tf);
      await ctx.close();
    }
    // The column rule from 1280 px: the count from 2 to 4 that fills the last row (3 → 3, 4 → 2, 6 → 3, 8 → 2, 9 → 3), else 2 with a shorter last row, left-aligned;
    // row by row (the reading order), every card stretched to the shared height. Below 1280 px Core, Shortcuts and Checks take one column, and the rules two from 768 px; phones one
    const COLS = (n) => (n % 3 === 0 ? 3 : 2);
    for (let n = 1; n <= 12; n++) if ([2, 3, 4].some((c) => n % c === 0) !== (n % COLS(n) === 0)) bad('the column rule for ' + n + ' cards: ' + COLS(n) + ' columns');
    for (const w of [1280, 1440, 1920, 1024, 390]) {
      const { ctx, page } = await newPage(browser, { width: w, height: 900 });
      for (let m = 1; m <= 9; m++) {
        await page.goto(BASE + '#/m' + m); await settle(page);
        const g = await page.evaluate(() => [...document.querySelectorAll('#main [data-cards]')].map((l) => {
          const cs = getComputedStyle(l), it = [...l.children].map((c) => c.getBoundingClientRect());
          const order = it.every((r, k) => !k || r.top > it[k - 1].top + 1 || (Math.abs(r.top - it[k - 1].top) <= 1 && r.left > it[k - 1].left));
          const lastTop = it[it.length - 1].top, row = it.filter((r) => Math.abs(r.top - lastTop) <= 1);
          return { sec: l.closest('section').id, n: it.length, cols: cs.gridTemplateColumns.split(' ').length, order, align: cs.alignItems, rows: cs.gridAutoRows, self: [...l.children].every((c) => ['auto', 'normal', 'stretch'].includes(getComputedStyle(c).alignSelf)),
            left: Math.abs(row[0].left - Math.min(...it.map((r) => r.left))) <= 1, attr: +l.dataset.cols, even: Math.max(...it.map((r) => r.height)) - Math.min(...it.map((r) => r.height)) <= 1 };
        }));
        for (const x of g) {
          const want = w >= 1280 ? COLS(x.n) : w >= 768 && x.sec === 'rules' ? 2 : 1;
          if (x.cols !== want || x.attr !== COLS(x.n) || !x.order || !['normal', 'stretch'].includes(x.align) || !x.self || !x.left || !x.even) bad(w + 'px m' + m + ' #' + x.sec + ': ' + x.n + ' cards in ' + x.cols + ' column(s), want ' + want + ' ' + JSON.stringify(x));
        }
      }
      await ctx.close();
    }
    // Print: every card whole (no cap, no fade, no Show more), every rule, check and question type; no big view, tabs, < and > or back-to-top button,
    // even with a big view open. beforeprint shows every question type, afterprint one again
    for (const dark of [false, true]) {
      const { ctx, page } = await newPage(browser, { width: 1280, height: 900 }, { dark, reduce: true });
      await page.goto(BASE + '#/m5'); await settle(page);
      await page.click('#m5-short-2 .ccard-btn'); await page.waitForTimeout(120);
      await page.evaluate(() => scrollTo(0, 2000)); await page.waitForTimeout(120);
      await page.emulateMedia({ media: 'print' });
      const p = await page.evaluate(() => { const d = (s) => [...document.querySelectorAll(s)].map((e) => getComputedStyle(e).display), cards = [...document.querySelectorAll('#main [data-card]')];
        return { bigview: d('.bigview').filter((x) => x !== 'none').length, bars: d('.tab-bar').filter((x) => x !== 'none').length, types: d('#types .type-box').filter((x) => x === 'none').length,
          grids: d('#main [data-cards]').filter((x) => x !== 'grid').length, hidden: cards.filter((c) => getComputedStyle(c).display === 'none').length, capped: cards.filter((c) => getComputedStyle(c).maxHeight !== 'none').length,
          cut: cards.filter((c) => c.scrollHeight > c.clientHeight + 1).length, fade: cards.filter((c) => getComputedStyle(c, '::after').display !== 'none').length, more: d('.cg-more').filter((x) => x !== 'none').length,
          totop: d('.totop')[0], root: getComputedStyle(document.documentElement).overflowY, n: cards.length }; });
      if (p.bigview || p.bars || p.types || p.grids || p.hidden || p.capped || p.cut || p.fade || p.more || p.totop !== 'none' || p.root !== 'visible' || !p.n) bad((dark ? 'dark' : 'light') + ' print with a big view open: ' + JSON.stringify(p));
      await page.emulateMedia({ media: 'screen' });
      await page.keyboard.press('Escape'); await page.waitForTimeout(150);
      const bp = await page.evaluate(() => { const n = () => [...document.querySelectorAll('#types .type-box')].filter((b) => getComputedStyle(b).display !== 'none').length;
        window.dispatchEvent(new Event('beforeprint')); const during = n(); window.dispatchEvent(new Event('afterprint')); return [during, n(), document.querySelectorAll('#types .type-box').length]; });
      if (bp[0] !== bp[2] || bp[1] !== 1) bad((dark ? 'dark' : 'light') + ': beforeprint should show every question type and afterprint one again: ' + bp);
      await ctx.close();
    }
  }

  console.log('Opening a card in another section: the page keeps what is on screen, glides to the new big view only when it is out of view (after the motion), rings it, and tells the title bar; reduced motion jumps');
  {
    // Click card 1 of section B while section A is open; follow the page for 2.6 s: scrollY, B's tab row and box, the ring, the bars
    const FOLLOW = ([b]) => new Promise((done) => {
      const sec = document.getElementById(b), floor0 = document.querySelector('.secnav').getBoundingClientRect().bottom;
      const y0 = scrollY, top0 = sec.getBoundingClientRect().top;
      sec.querySelector('[data-card] .ccard-btn').click();
      const yAfter = scrollY, topAfter = sec.getBoundingClientRect().top, frames = [], t0 = performance.now();
      const tick = () => {
        const bv = sec.querySelector('.bigview'), box = sec.querySelector('.bv-box');
        frames.push({ t: Math.round(performance.now() - t0), y: Math.round(scrollY), tab: bv ? Math.round(bv.getBoundingClientRect().top) : null, box: box ? Math.round(box.getBoundingClientRect().top) : null,
          ring: !!box && box.classList.contains('la-ring'), floor: Math.round(document.querySelector('.secnav').getBoundingClientRect().bottom) });
        if (performance.now() - t0 < 2600) requestAnimationFrame(tick);
        else done({ y0, yAfter: Math.round(yAfter), top0: Math.round(top0), topAfter: Math.round(topAfter), floor0: Math.round(floor0), frames, vh: innerHeight,
          open: [...document.querySelectorAll('#main section.is-big')].map((x) => x.id), bar: document.documentElement.classList.contains('bar-away'),
          ringStyle: (() => { const bx = sec.querySelector('.bv-box'); bx.classList.add('la-ring'); const a = getComputedStyle(bx).animationName; bx.classList.remove('la-ring'); return a; })() });
      };
      requestAnimationFrame(tick);
    });
    const place = (page, id, at) => page.evaluate(([i, a]) => { const el = document.getElementById(i), nb = document.querySelector('.secnav').getBoundingClientRect().bottom; scrollTo(0, el.getBoundingClientRect().top + scrollY - (a === 'off' ? nb + 10 : innerHeight * 0.45)); }, [id, at]);
    const PAIRS = [['core', 'shortcuts'], ['shortcuts', 'checks'], ['checks', 'rules'], ['shortcuts', 'core'], ['checks', 'shortcuts'], ['rules', 'checks']];
    let glided = 0, stayed = 0;
    for (const [vp, dark] of [[{ width: 1440, height: 900 }, false], [{ width: 1440, height: 900 }, true], [{ width: 390, height: 844 }, false], [{ width: 390, height: 844 }, true]]) {
      const { ctx, page } = await newPage(browser, vp, { dark });
      for (const [a, b] of PAIRS) for (const at of ['off', 'seen']) {
        const tag = vp.width + (dark ? ' dark' : '') + ' ' + a + ' → ' + b + ' (' + (at === 'off' ? 'the open view off screen' : 'the open view in sight') + ')';
        await page.goto(BASE + '#/m5'); await page.reload(); await settle(page); await page.evaluate(() => document.fonts.ready);
        await page.click('#' + a + ' [data-card] .ccard-btn'); await page.waitForTimeout(450);
        for (let k = 0; k < 2; k++) { await place(page, b, at); await page.waitForTimeout(420); } // twice: a jump down sends the title bar away
        const f = await page.evaluate(FOLLOW, [b]), end = f.frames[f.frames.length - 1];
        const above = PAIRS.findIndex((x) => x[0] === a && x[1] === b) < 3; // the open view is above the new one
        if (f.open.join() !== b) { bad(tag + ': one section at a time ' + f.open.join()); continue; }
        // in view at the end: the tab row below the bars, the box's top on screen
        if (end.tab < end.floor - 1 || end.box + 48 > f.vh) bad(tag + ': the big view ends out of view ' + JSON.stringify({ tab: end.tab, box: end.box, floor: end.floor, vh: f.vh }));
        const moved = f.frames.some((x) => Math.abs(x.y - f.yAfter) > 2), first = f.frames.find((x) => Math.abs(x.y - f.yAfter) > 2);
        if (moved) { // a glide: after the motion, smooth, to the tab row just below the bars, then the ring; the bar state it ends in
          glided++;
          const ys = new Set(f.frames.map((x) => x.y)).size, ring = f.frames.find((x) => x.ring);
          if (first.t < 330) bad(tag + ': the glide started during the motion, at ' + first.t + ' ms');
          if (ys < 4) bad(tag + ': the page jumped instead of gliding (' + ys + ' positions)');
          if (Math.abs(end.tab - (end.floor + 8)) > 2) bad(tag + ': the glide ends with the tab row at ' + end.tab + ', the bars end at ' + end.floor);
          if (!ring || ring.t < first.t) bad(tag + ': no ring on the box after the glide ' + JSON.stringify(ring || null));
          else if (f.frames.some((x) => x.ring && x.t > ring.t + 1500)) bad(tag + ': the ring lasts over 1.5 s');
          if (vp.width < 1024 && end.y > f.yAfter && !f.bar) bad(tag + ': a glide down should send the title bar away');
        } else { // no glide: nothing on screen moved, no ring
          stayed++;
          if (f.frames.some((x) => x.ring)) bad(tag + ': a ring without a glide');
          if (at === 'off' && above && Math.abs(f.topAfter - f.top0) > 1) bad(tag + ': the open view closed off screen and the new section moved from ' + f.top0 + ' to ' + f.topAfter);
          if (!above && f.yAfter !== Math.round(f.y0)) bad(tag + ': the page moved though the open view is below (' + f.y0 + ' → ' + f.yAfter + ')');
        }
        if (f.ringStyle !== 'la-ring') bad(tag + ': the ring is not the la-ring animation (' + f.ringStyle + ')');
      }
      for (const e of page.errors.splice(0)) bad(vp.width + ' glide: ' + e);
      await ctx.close();
    }
    if (!glided || !stayed) bad('the glide checks should see both cases: ' + glided + ' glides, ' + stayed + ' without');
    console.log('  ' + glided + ' opens glided, ' + stayed + ' stayed put');
    // with reduced motion: no glide, a jump straight there, and a still ring for a short while
    for (const vp of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
      const { ctx, page } = await newPage(browser, vp, { reduce: true });
      await page.goto(BASE + '#/m5'); await settle(page);
      await page.click('#shortcuts [data-card] .ccard-btn'); await page.waitForTimeout(150);
      for (let k = 0; k < 2; k++) { await place(page, 'checks', 'seen'); await page.waitForTimeout(150); }
      const f = await page.evaluate(FOLLOW, ['checks']), end = f.frames[f.frames.length - 1];
      const r0 = f.frames[0], ringed = f.frames.filter((x) => x.ring);
      const anim = await page.evaluate(() => { const bx = document.querySelector('#checks .bv-box'); bx.classList.add('la-ring'); const a = getComputedStyle(bx); const v = [a.animationName, a.boxShadow]; bx.classList.remove('la-ring'); return v; });
      if (end.tab < end.floor - 1 || end.box + 48 > f.vh) bad(vp.width + ' reduced motion: the big view ends out of view ' + JSON.stringify(end));
      if (f.frames.some((x) => Math.abs(x.y - r0.y) > 2)) bad(vp.width + ' reduced motion: the page should jump at once, not glide');
      if (Math.abs(f.yAfter - f.y0) > 2 && (!r0.ring || Math.abs(r0.tab - (r0.floor + 8)) > 2)) bad(vp.width + ' reduced motion: the jump lands the tab row at ' + r0.tab + ' (bars ' + r0.floor + '), ring ' + r0.ring);
      if (Math.abs(f.yAfter - f.y0) > 2 && (!ringed.length || ringed[ringed.length - 1].t > 1500 || end.ring)) bad(vp.width + ' reduced motion: the still ring should show and go within 1.5 s ' + JSON.stringify([ringed.length, end.ring]));
      if (anim[0] !== 'none' || !/rgb/.test(anim[1])) bad(vp.width + ' reduced motion: the ring should be still ' + JSON.stringify(anim));
      await ctx.close();
    }
  }

  console.log('Phone transitions: with a phone CPU (4x slower) no page switch, new paper or big view holds the page for long; a page is typeset in steps (its first screen at once, the rest hidden until typeset, everything before a jump), a closed answer when it opens; the motions animate transform, opacity and clip-path, never height; a page change cross-fades (not with reduced motion)');
  {
    // Long tasks (PerformanceObserver) from a moment on, and the animations that ran, with the CPU slowed 4x through the DevTools protocol
    const LT = () => { window.__lt = []; try { new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__lt.push([e.startTime, e.duration]))).observe({ type: 'longtask' }); } catch (e) { /* none */ } };
    const since = (page, t0) => page.evaluate((t) => { const d = window.__lt.filter(([s]) => s >= t - 5).map(([, x]) => Math.round(x)); return { n: d.length, max: Math.max(0, ...d), all: d }; }, t0);
    const { ctx, page } = await newPage(browser, { width: 390, height: 844 }, { mobile: true, dsf: 3, initScript: LT });
    const cdp = await ctx.newCDPSession(page);
    const slow = (on) => cdp.send('Emulation.setCPUThrottlingRate', { rate: on ? 4 : 1 });
    const now = () => page.evaluate(() => performance.now());
    const steps = [];
    // the home screen -> Module 5, Module 1 and the map (whose first screen has no maths), the map -> Module 5, and Module 5 -> Module 6: the switch never holds the page for a second (it held it 1.8-2.6 s)
    for (const [from, to] of [['#/', '#/m5'], ['#/', '#/m1'], ['#/m5', '#/m6'], ['#/', '#/map'], ['#/map', '#/m5']]) {
      await page.goto(BASE + from); await settle(page); await page.evaluate(() => document.fonts.ready);
      await slow(true); const t0 = await now();
      await page.evaluate((h) => { location.hash = h; }, to);
      await page.waitForTimeout(120);
      const first = await page.evaluate(() => {
        const wait = Array.from(document.querySelectorAll('#main .tex-wait')), vh = window.innerHeight;
        return { onScreen: wait.filter((e) => { const r = e.getBoundingClientRect(); return r.bottom > 0 && r.top < vh; }).length,
          firstTypeset: !document.querySelector('.mhead .tex-wait, #core .tex-wait') && !!document.querySelector('#core .katex'),
          waiting: document.querySelectorAll('#main .sec-wait').length, skipped: Array.from(document.querySelectorAll('#main .sec-wait')).every((e) => getComputedStyle(e).contentVisibility === 'auto'),
          hidden: wait.every((e) => (e.matches('.sk-box') ? [...e.children] : [e]).every((x) => getComputedStyle(x).visibility === 'hidden')), ready: document.querySelector('#main').dataset.ready };
      });
      await settle(page);
      const lt = await since(page, t0); await slow(false);
      steps.push(from + ' -> ' + to + ': longest ' + lt.max + ' ms');
      if (lt.max > 1200) bad('phone: ' + from + ' -> ' + to + ' held the page ' + lt.max + ' ms (long tasks ' + lt.all.join(', ') + ')');
      if ((to !== '#/map' && !first.firstTypeset) || first.onScreen) bad('phone: ' + from + ' -> ' + to + ': the first screen should be typeset before it shows ' + JSON.stringify(first));
      if (first.ready === '0' && (!first.waiting || !first.skipped || !first.hidden)) bad('phone: ' + from + ' -> ' + to + ': the sections waiting for their maths should be hidden and skipped ' + JSON.stringify(first));
      const done = await page.evaluate(() => ({ left: document.querySelectorAll('.tex-wait, .sec-wait').length, ready: document.querySelector('#main').dataset.ready }));
      if (done.left || done.ready !== '1') bad('phone: ' + to + ' never finished its maths ' + JSON.stringify(done));
      await audit(page, 'phone ' + to);
    }
    // The section nav right after a switch, before the page is typeset: everything above the section is typeset first, so the glide lands it below the nav
    await page.goto(BASE + '#/'); await settle(page);
    await page.evaluate(() => { location.hash = '#/m5'; }); await page.waitForTimeout(60);
    const early = await page.evaluate(() => document.querySelector('#main').dataset.ready);
    await page.click('.secnav a[data-sec="practice"]'); await stillScroll(page);
    const land = await page.evaluate(() => { const nav = document.querySelector('.secnav').getBoundingClientRect().bottom, t = document.getElementById('practice').getBoundingClientRect().top; return { nav: Math.round(nav), top: Math.round(t), wait: document.querySelectorAll('#practice .tex-wait').length }; });
    if (land.top < land.nav - 2 || land.wait) bad('phone: the section nav glide right after a switch (ready ' + early + ') should land Practice just below the nav ' + JSON.stringify(land));
    // A closed answer is typeset when it opens
    await page.goto(BASE + '#/m1'); await settle(page);
    const lazy = await page.evaluate(() => new Promise((res) => {
      const d = document.querySelector('#prob-m1 details'), before = { later: d.querySelectorAll(':scope > .tex-later').length, katex: d.querySelectorAll(':scope > :not(summary) .katex').length };
      d.open = true;
      setTimeout(() => res({ before, after: { later: d.querySelectorAll('.tex-later').length, katex: d.querySelectorAll(':scope > :not(summary) .katex').length } }), 60);
    }));
    if (!lazy.before.later || lazy.before.katex || lazy.after.later || !lazy.after.katex) bad('phone: a closed answer should be typeset when it opens, not before ' + JSON.stringify(lazy));
    // Print typesets everything first
    await page.goto(BASE + '#/'); await settle(page); await page.evaluate(() => { location.hash = '#/m6'; }); await page.waitForTimeout(30);
    const pr = await page.evaluate(() => { window.dispatchEvent(new Event('beforeprint')); const r = document.querySelectorAll('.tex-wait, .sec-wait, .tex-later').length; window.dispatchEvent(new Event('afterprint')); return r; });
    if (pr) bad('phone: printing should typeset every part first, ' + pr + ' left');
    // A new exam paper: never holds the page for a second (it held it 1.6-1.7 s)
    await page.goto(BASE + '#/exam'); await settle(page); await page.evaluate(() => document.fonts.ready);
    await slow(true); let t0 = await now();
    await page.click('[data-ex="new"]'); await settle(page);
    let lt = await since(page, t0); await slow(false);
    steps.push('new exam paper: longest ' + lt.max + ' ms');
    if (lt.max > 1200) bad('phone: a new exam paper held the page ' + lt.max + ' ms (long tasks ' + lt.all.join(', ') + ')');
    await audit(page, 'phone exam paper');
    // The big view opening and closing, a switch, and a question type: no long task over 250 ms, and no animation of height, top or width
    // A long task's length swings by half on a busy machine, so a step over its limit is tried again, up to three times: a real one is over every time
    for (let go = 1, held = ['']; held.length && go <= 3; go++) {
    held = [];
    await page.goto('about:blank'); await page.goto(BASE + '#/m5'); await settle(page); await page.evaluate(() => document.fonts.ready);
    await page.evaluate(() => { const el = document.getElementById('core'), nb = document.querySelector('.secnav').getBoundingClientRect().bottom; scrollTo(0, el.getBoundingClientRect().top + scrollY - nb - 10); }); await page.waitForTimeout(500);
    for (const [name, act] of [['big view opens', () => page.click('#m5-core-2 .ccard-btn')], ['big view switches', () => page.click('#core .bv-next')], ['big view closes', () => page.click('#core .bv-x')],
      ['a question type', async () => { await page.evaluate(() => { const el = document.getElementById('types'), nb = document.querySelector('.secnav').getBoundingClientRect().bottom; scrollTo(0, el.getBoundingClientRect().top + scrollY - nb - 10); }); await page.waitForTimeout(400); await page.click('#m5-tview .tview-next'); }]]) {
      await slow(true); t0 = await now();
      await act();
      const mo = await page.evaluate(() => new Promise((res) => { const seen = new Set(); let k = 0, wide = 0; const tick = () => { (() => document.getAnimations().filter((a) => a.effect && a.effect.getKeyframes().some((kf) => 'height' in kf || 'top' in kf || 'width' in kf)).map((a) => (a.effect.target.id || a.effect.target.className || '').toString().slice(0, 40)))().forEach((x) => seen.add(x)); wide = Math.max(wide, document.documentElement.scrollWidth - innerWidth); if (++k < 20) requestAnimationFrame(tick); else res({ hs: [...seen], wide }); }; requestAnimationFrame(tick); }));
      const hs = mo.hs;
      await page.waitForTimeout(500);
      lt = await since(page, t0); await slow(false);
      steps.push(name + ': longest ' + lt.max + ' ms, ' + lt.n + ' long tasks');
      // the old motion laid the page out again in every frame (five to seven long tasks); now the start and the end at most, and one between
      if (name === 'a question type' ? lt.max > 250 : (lt.n > 4 || lt.max > 450)) held.push('phone: ' + name + ' held the page ' + lt.max + ' ms (long tasks ' + lt.all.join(', ') + ')');
      if (hs.length) bad('phone: ' + name + ' animates height, top or width: ' + hs.join(', '));
      if (mo.wide > 0) bad('phone: during ' + name + ' the page scrolls sideways by ' + mo.wide + ' px');
    }
    if (go === 3) held.forEach((m) => bad(m + ', three times over'));
    }
    console.log('  ' + steps.join(' · '));
    for (const e of page.errors.splice(0)) bad('phone transitions: ' + e);
    await ctx.close();
    // A page change fades (a view transition): the old page and the new one cross-fade in 0.32 s, html.vt marks it while it runs, and the
    // new page is the one asked for; with reduced motion there is no fade
    const FADE = (h) => new Promise((res) => {
      const seen = new Set(); let vt = false, k = 0;
      location.hash = h;
      const tick = () => {
        if (document.documentElement.classList.contains('vt')) vt = true;
        document.getAnimations().forEach((a) => { const pe = a.effect && a.effect.pseudoElement; if (pe && /view-transition-(old|new)\(root\)/.test(pe)) seen.add(pe + ' ' + Math.round(a.effect.getComputedTiming().duration)); });
        if (++k < 40) requestAnimationFrame(tick); else res({ vt, seen: [...seen].sort(), route: document.querySelector('#main').dataset.route, left: document.documentElement.classList.contains('vt') });
      };
      requestAnimationFrame(tick);
    });
    for (const [vp, reduce] of [[{ width: 390, height: 844 }, false], [{ width: 1280, height: 800 }, false], [{ width: 390, height: 844 }, true]]) {
      const f = await newPage(browser, vp, { mobile: vp.width < 800, reduce });
      await f.page.goto(BASE + '#/'); await settle(f.page);
      const r = await f.page.evaluate(FADE, '#/m6');
      const tag = 'the page fade at ' + vp.width + (reduce ? ' with reduced motion' : '');
      if (!reduce && (!r.vt || r.seen.join() !== '::view-transition-new(root) 320,::view-transition-old(root) 320')) bad(tag + ': no cross-fade of 0.32 s ' + JSON.stringify(r));
      if (reduce && (r.vt || r.seen.length)) bad(tag + ': it should not fade ' + JSON.stringify(r));
      if (r.route !== '#/m6' || r.left) bad(tag + ': the new page is not the one asked for, or the fade never ended ' + JSON.stringify(r));
      // a second page change during the fade skips the first fade: the second page shows, and nothing is reported as an error
      await f.page.evaluate(() => { location.hash = '#/m5'; setTimeout(() => { location.hash = '#/quizzes'; }, 60); }); await f.page.waitForTimeout(150); await settle(f.page);
      const twice = await f.page.evaluate(() => document.querySelector('#main').dataset.route);
      if (twice !== '#/quizzes') bad(tag + ': after two quick page changes the page is ' + twice);
      for (const e of f.page.errors.splice(0)) bad(tag + ': ' + e);
      await f.ctx.close();
    }
  }

  console.log('Loading and labels: skeleton lines where a part waits for its maths (a very slow phone), taking no room of their own, then its text fades in; labels that change cross-fade in 200 ms with the button\'s size changed at once; the theme and Mark complete icons swap with a blur in 150 ms; at once with reduced motion');
  {
    // A page whose stepwise typesetting is held after its first screen, as on a very slow phone; __hold = false and the held steps go on
    const HOLD = () => { const st = window.setTimeout.bind(window); window.__held = []; window.setTimeout = (f, ms, ...a) => (window.__hold !== false && f && f.name === 'laterStep' ? window.__held.push(f) : st(f, ms, ...a)); window.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} }; };
    for (const [w, h, dark, reduce] of [[390, 844, true, false], [1280, 800, false, false], [390, 844, false, true]]) {
      const { ctx, page } = await newPage(browser, { width: w, height: h }, { dark, reduce, mobile: w < 800, initScript: HOLD }), tag = 'skeletons at ' + w + (dark ? ' dark' : '') + (reduce ? ', reduced motion' : '');
      for (const route of ['#/m5', '#/m1']) {
        await page.goto('about:blank'); await page.goto(BASE + route); await page.waitForFunction(() => { const m = document.querySelector('#main'); return m && m.dataset.ready === '0' && !document.documentElement.classList.contains('vt'); }); await page.waitForTimeout(400);
        const s = await page.evaluate(() => {
          const vis = (e) => getComputedStyle(e).visibility === 'visible', wait = [...document.querySelectorAll('#main .tex-wait')], hosts = [...document.querySelectorAll('#main .sk, #main .sk-box')].filter((e) => e.getClientRects().length || e.closest('.sec-wait'));
          const lines = hosts.map((e) => { const b = e.matches('.sk-box'), p = getComputedStyle(e, b ? '::before' : '::after'); return { ok: p.content !== 'none' && p.visibility === 'visible' && /svg/.test(p.backgroundImage) && p.position === 'absolute' && p.pointerEvents === 'none', shows: b === vis(e) }; });
          // no raw TeX to read: every text with a $ is hidden or see-through
          const raw = []; const walk = document.createTreeWalker(document.querySelector('#main'), NodeFilter.SHOW_TEXT); for (let t = walk.nextNode(); t; t = walk.nextNode()) { const e = t.parentElement; if (/\$/.test(t.nodeValue) && !e.closest('.tex-later, script') && vis(e) && !/, 0\)$/.test(getComputedStyle(e).color)) raw.push(t.nodeValue.trim().slice(0, 40)); }
          // the lines take no room: the page is as tall, and every waiting part where it was, without them
          const at = () => [document.documentElement.scrollHeight, ...wait.map((e) => { const r = e.getBoundingClientRect(); return [r.top, r.height].map((v) => Math.round(v * 10)).join(); })].join(' ');
          const a = at(), had = hosts.map((e) => [e, e.className]); had.forEach(([e]) => e.classList.remove('sk', 'sk-box')); const b = at(); had.forEach(([e, c]) => { e.className = c; });
          const first = document.querySelector('#core'), heads = [...document.querySelectorAll('.tex-wait .sec-h')];
          return { wait: wait.length, hosts: hosts.length, bare: wait.filter((e) => !e.matches('.sk, .sk-box') && !e.querySelector('.sk, .sk-box')).length, bad: lines.filter((x) => !x.ok || !x.shows).length, raw: raw.slice(0, 3), same: a === b, first: !!first && !first.querySelector('.tex-wait, .sk, .sk-box') && !!first.querySelector('.katex'), heads: heads.length, headsOk: heads.every(vis) };
        });
        if (s.wait < 10 || s.hosts < 10 || s.bare || s.bad) bad(tag + ' ' + route + ': lines should stand for every waiting part ' + JSON.stringify(s));
        if (s.raw.length) bad(tag + ' ' + route + ': raw TeX shows: ' + s.raw.join(' | '));
        if (!s.same) bad(tag + ' ' + route + ': the lines should take no room of their own');
        if (!s.first) bad(tag + ' ' + route + ': the first screen should be typeset before it shows');
        if (!s.headsOk) bad(tag + ' ' + route + ': a waiting section\'s heading should show');
        // scrolled to a waiting card, then the steps go on: its text fades in over 0.25 s (only what is on the screen), and nothing of the lines is left
        await page.evaluate(() => { const c = [...document.querySelectorAll('#main .sk-box')].find((e) => e.closest('[data-cards]')); window.scrollTo({ top: c.getBoundingClientRect().top + scrollY - 200, behavior: 'instant' }); }); await page.waitForTimeout(250);
        const f = await page.evaluate(() => new Promise((res) => {
          const seen = [], first = [...document.querySelectorAll('#main .sk-box')].find((e) => { const r = e.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; }), top0 = Math.round(first.getBoundingClientRect().top); window.__hold = false; window.__held.splice(0).forEach((g) => g());
          const t0 = performance.now(), tick = () => {
            document.getAnimations().forEach((a) => { const k = a.effect.getKeyframes ? a.effect.getKeyframes() : []; if (a._seen || a instanceof CSSAnimation || k.length !== 2 || k[0].opacity !== '0' || !a.effect.target || !a.effect.target.closest('#main')) return; a._seen = 1; const r = a.effect.target.getBoundingClientRect(); seen.push([a.effect.getTiming().duration, Object.keys(k[0]).filter((p) => !/offset|easing|composite/i.test(p)).join(), r.bottom > -60 && r.top < innerHeight + 60]); });
            if (document.querySelector('#main').dataset.ready === '1' && performance.now() - t0 > 600) { const m = document.querySelector('#main'); res({ n: seen.length, kinds: [...new Set(seen.map((x) => x.join(' ')))], left: m.querySelectorAll('.tex-wait, .sk, .sk-box, .sk-show').length, faint: [...m.querySelectorAll('.ccard > *, .katex')].filter((e) => e.getClientRects().length && getComputedStyle(e).opacity !== '1').length, moved: Math.round(first.getBoundingClientRect().top) - top0 }); } else requestAnimationFrame(tick);
          }; tick();
        }));
        if (reduce ? f.n : !f.n || f.kinds.join() !== '250 opacity true') bad(tag + ' ' + route + ': what is on the screen should fade in ' + (reduce ? 'at once' : 'over 0.25 s, and only that') + ' ' + JSON.stringify(f));
        if (f.left || f.faint) bad(tag + ' ' + route + ': lines or faint text left over ' + JSON.stringify(f));
        if (Math.abs(f.moved) > 1) bad(tag + ' ' + route + ': the card being looked at moved by ' + f.moved + ' px when its maths came');
      }
      for (const e of page.errors.splice(0)) bad(tag + ': ' + e);
      await ctx.close();
    }

    // Labels and icons. Right after the click the new text is in and the button has its final size; the old text is only a ::after
    const PRESS = (sel) => new Promise((res) => {
      const b = document.querySelector(sel); b.click(); const now = document.querySelector(sel), l = now.querySelector('.lbl'), i = now.querySelector('.ico');
      const an = document.getAnimations().filter((a) => now.contains(a.effect.target) && a.effect.getKeyframes && !(a instanceof CSSTransition)).map((a) => ({ on: a.effect.pseudoElement || a.effect.target.tagName.toLowerCase(), ms: a.effect.getTiming().duration, keys: Object.keys(a.effect.getKeyframes()[0]).filter((p) => !/offset|easing|composite/i.test(p)).sort().join() }));
      const size = () => { const r = now.getBoundingClientRect(); return [r.width, r.height].map((v) => Math.round(v * 10) / 10).join('×'); }, s0 = size(), text = l.textContent, old = l.dataset.old || '', svgs = i ? i.children.length : 0;
      const t0 = performance.now(), end = () => { if ((l.dataset.old || (i && i.children.length > 1)) && performance.now() - t0 < 1500) setTimeout(end, 30); else res({ text, old, an, svgs, s0, s1: size(), left: !!l.dataset.old, svgs1: i ? i.children.length : 0, op: getComputedStyle(l.firstElementChild).opacity }); }; setTimeout(end, 230);
    });
    const LBL = ['span 200 opacity,transform', '::after 200 opacity,transform'], ICO = ['svg 150 filter,opacity,transform', 'svg 150 filter,opacity,transform'];
    for (const [w, h, reduce] of [[1280, 800, false], [390, 844, false], [1280, 800, true]]) {
      const { ctx, page } = await newPage(browser, { width: w, height: h }, { dark: true, reduce, mobile: w < 800 }), tag = 'labels at ' + w + (reduce ? ', reduced motion' : '');
      const press = async (sel, from, to, icon) => {
        const r = await page.evaluate(PRESS, sel), got = r.an.map((a) => a.on + ' ' + a.ms + ' ' + a.keys).sort().join(' | '), want = reduce ? '' : [...LBL, ...(icon ? ICO : [])].sort().join(' | ');
        if (r.text !== to || r.old !== (reduce ? '' : from) || got !== want || r.svgs !== (icon ? (reduce ? 1 : 2) : 0)) bad(tag + ': "' + from + '" to "' + to + '" ' + JSON.stringify(r) + ' wanted ' + want);
        if (r.s0 !== r.s1) bad(tag + ': the button should have its new size at once: ' + r.s0 + ' then ' + r.s1);
        if (r.left || r.op !== '1' || (icon && r.svgs1 !== 1)) bad(tag + ': something of the change is left ' + JSON.stringify(r));
      };
      await page.goto(BASE + '#/m5'); await settle(page); await page.evaluate(() => document.fonts.ready);
      await press('#types [data-action="expand-all"]', 'Expand all', 'Collapse all'); await press('#types [data-action="expand-all"]', 'Collapse all', 'Expand all');
      await press('[data-action="toggle-done"]', 'Mark module complete', 'Completed', true); await press('[data-action="toggle-done"]', 'Completed', 'Mark module complete', true);
      // the theme's words and icon, and on a phone the intro's More, change with what they change (the page's cross-fade; the text, which fades over): the press shows at once, and old and new words never stand over each other
      const over = async (sel, from, to, icon) => {
        const r = await page.evaluate(([q, f]) => new Promise((res) => { const b = document.querySelector(q), l = b.querySelector('.lbl'), t0 = performance.now(); b.click(); const shows = b.classList.contains('is-busy') || !!b.closest('.mintro-wrap') && b.closest('.mintro-wrap').getAnimations().length > 0, both = []; const tick = () => { if (l.dataset.old || l.childElementCount > 1) both.push(l.dataset.old); if ((l.textContent === f || document.getAnimations().some((a) => a.effect.target && a.effect.target.contains && a.effect.target.contains(b)) || b.classList.contains('is-busy')) && performance.now() - t0 < 4000) requestAnimationFrame(tick); else res({ shows, both: both.length, text: l.textContent, op: +getComputedStyle(b).opacity, svgs: b.querySelectorAll('.ico > svg').length }); }; tick(); }), [sel, from]);
        if (r.text !== to || r.both || r.op !== 1 || (!reduce && !r.shows) || (icon && r.svgs !== 1)) bad(tag + ': "' + from + '" to "' + to + '" with what it changes ' + JSON.stringify(r)); await done(page); await settle(page);
      };
      await over('#sidebar [data-action="theme"]', 'Light mode', 'Dark mode', true); await over('#sidebar [data-action="theme"]', 'Dark mode', 'Light mode', true);
      if (w < 640) { await over('#main .mmore', 'More', 'Less'); await over('#main .mmore', 'Less', 'More'); }
      await page.goto(BASE + '#/quizzes'); await settle(page);
      await press('[data-qz="pastfold"]', 'Show more', 'Show less'); await press('[data-qz="pastfold"]', 'Show less', 'Show more');
      // two quick presses: the second change goes on from the first, and nothing is left of either
      const quick = await page.evaluate(() => new Promise((res) => { const b = document.querySelector('[data-qz="pastfold"]'); b.click(); setTimeout(() => { b.click(); const t0 = performance.now(), end = () => { if (b.querySelector('.lbl').dataset.old && performance.now() - t0 < 1500) setTimeout(end, 30); else res({ text: b.querySelector('.lbl').textContent, old: b.querySelector('.lbl').dataset.old || '', n: b.querySelectorAll('.lbl > *').length }); }; setTimeout(end, 230); }, 60); }));
      if (quick.text !== 'Show more' || quick.old || quick.n !== 1) bad(tag + ': two quick presses ' + JSON.stringify(quick));
      for (const e of page.errors.splice(0)) bad(tag + ': ' + e);
      await ctx.close();
    }
  }

  console.log('Copy buttons and the toast: Copy on every MATLAB cell and Copy link in a big view\'s bar (what they copy, the tick, the card that stays shut), the toast (in 250 ms, out 150 ms, gone after about 2 s, no focus, no taps), "Saved" at Finish only when the score is kept, the old way of copying, and the search list growing out of its box');
  {
    const clip = (page) => page.evaluate(() => navigator.clipboard.readText());
    // Watch the toast from now on: what it said, its animations, and when it came and went
    const WATCH = () => { const t0 = performance.now(), log = window.__toast = { said: [], ms: [], from: 0, to: 0, most: 0 }, box = document.getElementById('toast'); let last = ''; clearInterval(window.__tw);
      window.__tw = setInterval(() => { const b = box.firstElementChild, t = b ? b.textContent : '', now = performance.now() - t0; log.most = Math.max(log.most, box.children.length); if (b) { b.getAnimations().forEach((a) => { const d = a.effect.getTiming().duration; if (!log.ms.includes(d)) log.ms.push(d); }); log.to = now; if (!log.from) log.from = now; } if (t && t !== last) log.said.push(t); last = t; }, 8); };
    const gone = async (page) => { await page.waitForFunction(() => window.__toast.from && !document.getElementById('toast').firstElementChild, null, { timeout: 6000 }).catch(() => {}); return page.evaluate(() => { clearInterval(window.__tw); const l = window.__toast; return { said: l.said, ms: l.ms, most: l.most, life: Math.round(l.to - l.from) }; }); };
    for (const [w, h, dark, reduce] of [[390, 844, true, false], [1280, 800, false, false], [360, 760, false, true]]) {
      const { ctx, page } = await newPage(browser, { width: w, height: h }, { dark, reduce, mobile: w < 800 }), tag = w + (dark ? ' dark' : '') + (reduce ? ', reduced motion' : '');
      await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: BASE.slice(0, -1) });
      await page.goto(BASE + '#/m9'); await settle(page);
      const cells = await page.evaluate(() => { document.querySelectorAll('#main details').forEach((d) => { d.open = true; }); LA.UI.flush();
        return [...document.querySelectorAll('#main .mcode')].map((p) => { const c = p.parentElement, b = c.querySelectorAll('.mcopy'), r = b[0] && b[0].getBoundingClientRect(), k = c.getBoundingClientRect(), hit = b[0] ? parseFloat(getComputedStyle(b[0], '::before').width) : 0; return { ok: c.className === 'mcell' && b.length === 1 && b[0].type === 'button' && !!b[0].getAttribute('aria-label'), shown: !!r.width, in: !r.width || (r.right <= k.right && r.top >= k.top && r.bottom <= k.bottom + 1), hit: !r.width || hit >= 44 }; }); });
      if (cells.length < 15 || cells.some((c) => !c.ok || !c.in || !c.hit)) bad(tag + ': every code cell should have its Copy button, inside the cell, with a 44 px target ' + JSON.stringify([cells.length, cells.find((c) => !c.ok || !c.in || !c.hit)]));
      // a cell in a card of a grid: its code is copied, the card stays shut, the icon turns into a tick and back
      const code = await page.$eval('#rules .mcode', (e) => e.textContent); await page.evaluate(WATCH);
      await page.evaluate(() => { const t0 = performance.now(), read = () => { const b = document.querySelector('#rules .mcopy'), an = [...b.querySelectorAll('svg')].flatMap((e) => e.getAnimations()).map((a) => a.effect.getTiming().duration + (a.effect.getKeyframes().some((k) => /blur/.test(k.filter || '')) ? ' blur' : '')); return { an: an.join(), on: b.classList.contains('is-copied'), tick: /12\.5l4\.2/.test(b.querySelector('svg').innerHTML), open: LA.UI.big.state().sec, focus: document.activeElement === b, toast: document.getElementById('toast').textContent, live: document.getElementById('toast').getAttribute('role') }; };
        window.__first = new Promise((res) => { const tick = () => (document.querySelector('#rules .mcopy.is-copied') || performance.now() - t0 > 3000 ? res(read()) : requestAnimationFrame(tick)); tick(); }); }); // the first frame after the copy is made
      await page.click('#rules .mcopy'); const during = await page.evaluate(() => window.__first);
      if ((await clip(page)) !== code || code.length < 20) bad(tag + ': Copy should copy the cell\'s code');
      if (!during.on || !during.tick || during.open || !during.focus || during.toast !== 'Copied' || during.live !== 'status' || during.an !== (reduce ? '' : '150 blur,150 blur')) bad(tag + ': after Copy ' + JSON.stringify(during));
      await page.waitForFunction(() => { const b = document.querySelector('.toast-b'); return !b || !b.getAnimations().length; }); // once it is in
      const under = await page.evaluate(() => { const r = document.querySelector('.toast-b').getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { hit: !!e && !!e.closest('#toast'), w: Math.round(r.width), mid: Math.round((r.left + r.right) / 2), low: Math.round(innerHeight - r.bottom), wide: document.documentElement.scrollWidth - innerWidth }; });
      if (under.hit || under.w > 200 || under.low < 12 || under.low > 60 || under.wide > 0) bad(tag + ': the toast should be small, near the bottom, and take no taps ' + JSON.stringify(under));
      const t = await gone(page);
      if (t.said.join() !== 'Copied' || t.most !== 1 || t.ms.slice().sort((a, b) => b - a).join() !== (reduce ? '' : '250,150') || t.life < 1500 || t.life > 2900) bad(tag + ': the toast ' + JSON.stringify(t));
      const back = await page.evaluate(() => { const b = document.querySelector('#rules .mcopy'); return { on: b.classList.contains('is-copied'), copy: /<rect/.test(b.querySelector('svg').innerHTML), n: b.querySelectorAll('svg').length }; });
      if (back.on || !back.copy || back.n !== 1) bad(tag + ': the Copy icon should come back ' + JSON.stringify(back));
      // two copies in a row: one toast, there for its time from the second
      await page.evaluate(WATCH); await page.click('#rules .mcopy'); await page.waitForTimeout(900); await page.evaluate(() => document.querySelectorAll('#rules .mcopy')[1].click()); const two = await gone(page);
      if (two.most !== 1 || two.life < 2400 || two.life > 4000) bad(tag + ': a second copy should keep one toast, for its time again ' + JSON.stringify(two));
      // Copy link in a big view's bar: the card it shows; the link opens that card
      await page.goto(BASE + '#/m5'); await settle(page); await page.click('#m5-rule-4 .ccard-btn'); await page.waitForTimeout(500);
      const bar = await page.evaluate(() => { const b = document.querySelector('.sec.is-big .tab-bar'), r = [...b.querySelectorAll('button')].filter((e) => !e.closest('.tab-row') && e.getClientRects().length).map((e) => e.getBoundingClientRect()); return { small: Math.round(Math.min(...r.map((x) => Math.min(x.width, x.height)))), out: Math.round(Math.max(...r.map((x) => x.right)) - innerWidth), row: Math.round(b.querySelector('.tab-row').getBoundingClientRect().width), n: b.querySelectorAll('[data-copy="link"]').length }; });
      if (bar.n !== 1 || bar.small < 44 || bar.out > 0 || bar.row < 100) bad(tag + ': the big view\'s bar with Copy link ' + JSON.stringify(bar));
      await page.click('.sec.is-big [data-copy="link"]'); await page.waitForTimeout(60); const link = await clip(page);
      if (link !== BASE + '#/m5/m5-rule-4' || (await page.evaluate(() => LA.UI.big.state().sec)) !== 'rules') bad(tag + ': Copy link should copy the card\'s link and leave it open: ' + link);
      await page.click('.sec.is-big .bv-next'); await page.waitForTimeout(500); await page.click('.sec.is-big [data-copy="link"]'); await page.waitForTimeout(60);
      if ((await clip(page)) !== BASE + '#/m5/m5-rule-5') bad(tag + ': Copy link after > should copy the next card\'s link: ' + (await clip(page)));
      await page.goto('about:blank'); await page.goto(link); await settle(page); await stillScroll(page); const l = await page.evaluate(LANDED, 'm5-rule-4'); if (!l.ok) bad(tag + ': the copied link should open its card ' + JSON.stringify(l));
      await page.emulateMedia({ media: 'print' }); await page.goto(BASE + '#/m9'); await settle(page); if (await page.evaluate(() => [...document.querySelectorAll('.mcopy, #toast')].some((e) => getComputedStyle(e).display !== 'none'))) bad(tag + ': neither the Copy buttons nor the toast should print'); await page.emulateMedia({ media: 'screen' });
      // "Saved" when a test's score is kept, at Finish: not before, and not in Practice
      const start = async (mode) => { await page.goto(BASE + '#/quizzes'); await settle(page); await page.click('[data-qz="tpl"][data-v="like:12"]'); await page.click('[data-qz="mode"][data-v="' + mode + '"]'); await page.evaluate(WATCH); await page.click('[data-qz="new"]'); await page.waitForFunction(() => document.getElementById('qz-bar')); await settle(page); };
      await start('practice'); await page.waitForTimeout(200); if ((await page.evaluate(() => window.__toast.said.length))) bad(tag + ': Practice saves no score and says nothing');
      await start('test'); await page.click('#qz-bar [data-qz="finish"]'); await page.waitForTimeout(120); if (await page.evaluate(() => window.__toast.said.length)) bad(tag + ': nothing is saved while Finish warns about empty boxes');
      await page.click('#qz-bar [data-qz="finish"]'); const sv = await gone(page), hist = await page.evaluate(() => (JSON.parse(localStorage.getItem('cla1-la-app')).quiz || {}).hist.length);
      if (sv.said.join() !== 'Saved' || hist !== 1) bad(tag + ': Finish should save the score and say so ' + JSON.stringify([sv, hist]));
      for (const e of page.errors.splice(0)) bad(tag + ' copy: ' + e);
      await ctx.close();
    }
    { // storage blocked: no "Saved". No clipboard: the old way copies; nothing works: it says so, without a tick
      const { ctx, page } = await newPage(browser, { width: 1280, height: 800 }, { initScript: () => { Storage.prototype.setItem = () => { throw new Error('blocked'); }; Object.defineProperty(navigator, 'clipboard', { value: undefined }); const run = document.execCommand.bind(document); document.execCommand = (c) => { if (window.__deny) return false; window.__old = c === 'copy' && document.activeElement.tagName === 'TEXTAREA' ? document.activeElement.value : ''; return run(c); }; } });
      await page.goto(BASE + '#/m9'); await settle(page); await page.evaluate(WATCH); await page.click('#rules .mcopy'); await page.waitForTimeout(80);
      const o = await page.evaluate(() => ({ same: window.__old === document.querySelector('#rules .mcode').textContent, said: window.__toast.said.join(), left: document.querySelectorAll('textarea').length, focus: document.activeElement === document.querySelector('#rules .mcopy') })); if (!o.same || o.said !== 'Copied' || o.left || !o.focus) bad('without the clipboard, the old way should copy ' + JSON.stringify(o));
      await page.evaluate(() => { window.__deny = true; }); await page.waitForTimeout(2300); await page.evaluate(WATCH); await page.click('#rules .mcopy'); await page.waitForTimeout(80);
      const n = await page.evaluate(() => ({ said: window.__toast.said.join(), on: document.querySelector('#rules .mcopy').classList.contains('is-copied') })); if (n.said !== 'Could not copy' || n.on) bad('a copy that fails should say so ' + JSON.stringify(n));
      await page.goto(BASE + '#/quizzes'); await settle(page); await page.click('[data-qz="mode"][data-v="test"]'); await page.click('[data-qz="new"]'); await page.waitForFunction(() => document.getElementById('qz-bar')); await page.waitForTimeout(2300); await page.evaluate(WATCH); await page.click('#qz-bar [data-qz="finish"]'); await page.click('#qz-bar [data-qz="finish"]'); await page.waitForTimeout(300);
      const q = await page.evaluate(() => ({ said: window.__toast.said.join(), done: LA.QUIZUI.state().finished })); if (q.said || !q.done) bad('with storage blocked, Finish should mark without saying Saved ' + JSON.stringify(q));
      await ctx.close();
    }
    for (const [w, reduce] of [[1280, false], [390, false], [1280, true]]) { // the search list: it grows out of the box when it shows, not while typing goes on
      const { ctx, page } = await newPage(browser, { width: w, height: 800 }, { dark: true, reduce, mobile: w < 800 }), tag = 'search list at ' + w + (reduce ? ', reduced motion' : '');
      await page.goto(BASE + '#/'); await settle(page); await page.click('#ov-q');
      const type = async (k) => { await page.keyboard.press(k); return page.evaluate(() => { const l = document.getElementById('ov-results'); return { shown: !l.hidden, an: l.getAnimations().map((a) => a.effect.getTiming().duration + ' ' + (a.effect.getKeyframes().some((k) => /inset/.test(k.clipPath || '')) ? 'clip' : '')).join() }; }); };
      const a = await type('l'), done = async () => { await page.waitForFunction(() => !document.getElementById('ov-results').getAnimations().length); }; await done(); const b = await type('d'); await done(); await page.keyboard.press('Escape'); const c = await type('c');
      if (!a.shown || !b.shown || !c.shown || a.an !== (reduce ? '' : '260 clip') || b.an || c.an !== a.an) bad(tag + ': ' + JSON.stringify([a, b, c]));
      for (const e of page.errors.splice(0)) bad(tag + ': ' + e);
      await ctx.close();
    }
  }

  console.log('Answers and tilt: a test\'s progress (a question counts once all its boxes are filled; nothing says right or wrong before Finish), the ticks that draw in one after another and one gentle shake for a wrong box, "I got it" and "I missed it" the same; and on a computer only, the surface of a card leaning 2 to 3 degrees toward the pointer behind text that never changes by a pixel');
  {
    const PROG = () => { const e = document.getElementById('qz-prog'), i = document.querySelector('.qz-track > i'), t = i && i.getBoundingClientRect(), b = i && i.parentElement.getBoundingClientRect(); return e ? { text: e.textContent, now: e.getAttribute('aria-valuenow'), max: e.getAttribute('aria-valuemax'), role: e.getAttribute('role'), part: b.width ? +(t.width / b.width).toFixed(3) : -1, thin: b.height, pop: e.querySelector('.qz-n').getAnimations().map((a) => a.effect.getTiming().duration).join(), marks: document.querySelectorAll('#main .kw-res, #main .kw-ok, #main .kw-bad, #main .cell-ok, #main .cell-bad').length } : null; };
    const start = async (page, tpl) => { await page.goto(BASE + '#/quizzes'); await settle(page); await page.click('[data-qz="tpl"][data-v="' + tpl + '"]'); await page.click('[data-qz="mode"][data-v="test"]'); await page.click('[data-qz="new"]'); await page.waitForFunction(() => document.getElementById('qz-bar')); await settle(page); };
    // Fill one box after another and keep, by hand, which questions are complete: the page's count must follow, popping only as it goes up
    const fillAll = async (page, tag, reduce, wrong) => {
      const plan = await page.evaluate(() => LA.QUIZUI.state().quiz.questions.map((q, i) => q.keys.map((k, j) => ({ i, j, type: k.type, fixed: !!k.fixed, want: LA.QUIZ.solved(k) }))).flat());
      const of = new Set(plan.filter((p) => p.type !== 'self').map((p) => p.i)).size; let last = 0, seen = 0;
      const p0 = await page.evaluate(PROG);
      if (!p0 || p0.text !== '0 of ' + of + ' answered' || p0.now !== '0' || p0.max !== String(of) || p0.role !== 'progressbar' || p0.part !== 0 || !(p0.thin > 0 && p0.thin <= 4)) bad(tag + ': a test starts at 0 answered ' + JSON.stringify(p0));
      const look = async () => { const want = await page.evaluate(() => { const st = LA.QUIZUI.state(), full = (v) => v != null && String(v).trim() !== ''; let n = 0;
          st.quiz.questions.forEach((q, i) => { let boxes = 0, open = 0; q.keys.forEach((k, j) => { if (k.type === 'self') return; boxes++; const w = document.getElementById('kw-' + i + '-' + j), ins = [...w.querySelectorAll('input')], btn = [...w.querySelectorAll('[data-qz="choice"], [data-qz="def"]')]; if (ins.some((e) => !full(e.value)) || (btn.length && !btn.some((b) => b.getAttribute('aria-pressed') === 'true'))) open++; }); if (boxes && !open) n++; }); return n; });
        const p = await page.evaluate(PROG); seen++;
        if (p.text !== want + ' of ' + of + ' answered' || p.now !== String(want)) bad(tag + ': the count says "' + p.text + '", ' + want + ' question(s) have every box filled');
        if (p.pop !== (want > last && !reduce ? '300' : '')) bad(tag + ': the number should pop only as it goes up (from ' + last + ' to ' + want + ': "' + p.pop + '")');
        if (p.marks) bad(tag + ': something says right or wrong before Finish'); last = want; if (p.pop) await page.waitForFunction(() => !document.querySelector('#qz-prog .qz-n').getAnimations().length); return want; };
      let n = 0;
      for (const { i, j, type, fixed, want } of plan) {
        const sel = (x) => '[data-q="' + i + '"][data-k="' + j + '"]' + x, bent = wrong && wrong(n++, type), put = async (f, v) => { await page.fill(sel('[data-f="' + f + '"]'), bent ? '97' : String(v)); await look(); };
        const cells = async (m) => { for (let g = 0; g < 10; g++) { const z = await page.evaluate(([i, j]) => { const s = LA.QUIZUI.state().inputs[i][j], m = s.mat || s; return { r: m.r, c: m.c }; }, [i, j]); if (fixed || (z.r === m.r && z.c === m.c)) break; await page.click(sel('[data-d="' + (z.r !== m.r ? 'r' : 'c') + ((z.r !== m.r ? z.r < m.r : z.c < m.c) ? '+' : '-') + '"]')); }
          for (let r = 0; r < m.r; r++) for (let c = 0; c < m.c; c++) await put('m' + r + '_' + c, m.cells[r][c]); };
        if (type === 'num') await put('v', want); else if (type === 'nums' || type === 'vec' || type === 'size') { for (let t = 0; t < want.length; t++) await put(t, want[t]); }
        else if (type === 'mat') await cells(want); else if (type === 'choice') { await page.click(sel('[data-qz="choice"][data-v="' + want + '"]')); await look(); }
        else if (type === 'prod' || type === 'psize') { await page.click(sel('[data-qz="def"][data-v="' + (want.def ? 1 : 0) + '"]')); await look(); if (want.def && type === 'prod') await cells(want.mat); if (want.def && type === 'psize') { await put('s0', want.size[0]); await put('s1', want.size[1]); } }
      }
      if (last !== of) bad(tag + ': every box is filled, but ' + last + ' of ' + of + ' count as answered');
      await page.waitForTimeout(400); const p1 = await page.evaluate(PROG); if (p1.part !== 1) bad(tag + ': the track should be full: ' + p1.part);
      return { plan, seen, of };
    };
    // What the marks do: per box, its animation (the tick's or the box's), its time and its delay
    const MARKS = () => [...document.querySelectorAll('#main .kw')].map((r) => { const t = r.querySelector('.kw-tick path'), own = (t ? t.getAnimations() : []).concat(r.getAnimations().filter((x) => x.effect.getKeyframes().length === 6)), a = own[0], g = a && a.effect.getTiming(); /* the mark's own animation, not the box's as it opens */ return { id: r.id, low: Math.round(r.getBoundingClientRect().bottom), kind: t ? 'tick' : r.querySelector('.kw-no') ? 'cross' : 'none', an: a ? Object.keys(a.effect.getKeyframes()[0]).filter((p) => !/offset$|easing|composite|computed/i.test(p) || p === 'strokeDashoffset').join() + ' ' + g.duration : '', delay: g ? g.delay : -1, n: own.length, far: a && !t ? Math.max(...a.effect.getKeyframes().map((k) => Math.abs(parseFloat((k.transform || '').replace(/[^\d.-]/g, '')) || 0))) : 0 }; });
    await Promise.all([[390, 844, true, false, 'like:13'], [1280, 800, false, false, 'like:12'], [390, 844, false, true, 'like:11'], [1280, 800, true, false, 'xmas']].map(async ([w, h, dark, reduce, tpl]) => {
      const { ctx, page } = await newPage(browser, { width: w, height: h }, { dark, reduce, mobile: w < 800 }), tag = tpl + ' at ' + w + (reduce ? ', reduced motion' : '');
      await start(page, tpl);
      const { plan } = await fillAll(page, tag, reduce, (n, type) => n === 1 && type !== 'choice');
      const m = await page.evaluate((f) => { document.querySelector('#qz-bar [data-qz="finish"]').click(); LA.UI.flush(); return (0, eval)('(' + f + ')')(); }, String(MARKS)), z = await page.evaluate(() => ({ done: LA.QUIZUI.state().finished, prog: !!document.getElementById('qz-prog'), track: !!document.querySelector('.qz-track') }));
      if (!z.done || z.prog || z.track) bad(tag + ': Finish should mark the test, and its progress goes ' + JSON.stringify(z));
      const at = Math.max(0, m.findIndex((r) => r.low > 0)), // the first box on the screen starts
         want = m.map((r, n) => (reduce || r.kind === 'none' ? '' : (r.kind === 'tick' ? 'strokeDashoffset 260' : 'transform 340') + ' ' + (200 + Math.min(1400, Math.max(0, n - at) * 70)))); // 0.2 s: until its box has opened
      const off = m.map((r, n) => [r, want[n]]).filter(([r, x], n) => (r.an ? r.an + ' ' + r.delay : '') !== x && Math.abs(n - at) > 1);
      if (m.length !== plan.length || off.length || m.some((r) => r.n > 1 || r.far > 6)) bad(tag + ': each right box\'s tick should draw in and each wrong box shake once, one after another ' + JSON.stringify(off.slice(0, 3).concat(m.slice(0, 3))));
      const self = plan.filter((p) => p.type === 'self').length; if (m.filter((r) => r.kind === 'none').length !== self || (!m.some((r) => r.kind === 'cross') && plan.length > 1 && plan[1].type !== 'choice' && plan[1].type !== 'self')) bad(tag + ': a box ticked by hand has no mark yet, the wrong one a cross ' + JSON.stringify(m.map((r) => r.kind)));
      await page.waitForFunction(() => ![...document.querySelectorAll('#main .kw')].some((r) => r.getAnimations({ subtree: true }).length), null, { timeout: 5000 }).catch(() => bad(tag + ': the marks should come to rest'));
      const rest = await page.evaluate(() => { const t = document.querySelector('.kw-tick path'); return { off: t ? getComputedStyle(t).strokeDashoffset : '0px', box: t ? Math.round(t.getBoundingClientRect().width) : 9, moved: [...document.querySelectorAll('#main .kw')].some((r) => getComputedStyle(r).transform !== 'none'), text: [...document.querySelectorAll('.kw-res')].map((e) => e.textContent.trim()).filter((x) => !/^(Right|Not right|Marked as missed)$/.test(x)).join() }; });
      if (parseFloat(rest.off) !== 0 || rest.box < 6 || rest.moved || rest.text) bad(tag + ': at rest every tick is whole, no box is moved, and each mark says so in words ' + JSON.stringify(rest));
      // ticked by hand: the same tick, the same shake, for that box only
      const s = plan.find((p) => p.type === 'self');
      if (s) for (const [v, kind] of [[1, 'tick'], [0, 'cross']]) { await page.$eval('#kw-' + s.i + '-' + s.j, (e) => e.scrollIntoView({ block: 'center', behavior: 'instant' })); await page.click('[data-q="' + s.i + '"][data-k="' + s.j + '"][data-qz="self"][data-v="' + v + '"]'); const h1 = (await page.evaluate(MARKS)).filter((r) => r.n || r.id === 'kw-' + s.i + '-' + s.j); if (h1.length !== 1 || h1[0].kind !== kind || h1[0].an !== (reduce ? '' : kind === 'tick' ? 'strokeDashoffset 260' : 'transform 340') || h1[0].delay > 0) bad(tag + ': "' + (v ? 'I got it' : 'I missed it') + '" ' + JSON.stringify(h1)); await page.waitForTimeout(400); }
      await contrast(page, tag + ' marked', '#main'); await audit(page, tag + ' marked');
      for (const e of page.errors.splice(0)) bad(tag + ' answers: ' + e);
      await ctx.close();
    }));

    // The tilt, at 1×. Against the same card with the pointer at its middle, not one pixel of its text may change
    const PLATE = (sel) => { const el = document.querySelector(sel), p = document.querySelector('.tilt-plate'); if (!p) return { n: 0 }; const m = new DOMMatrixReadOnly(getComputedStyle(p).transform), d = 180 / Math.PI, n = Math.hypot(m.m31, m.m32, m.m33), r = p.getBoundingClientRect(), b = el.getBoundingClientRect(), cs = getComputedStyle(p); return { n: document.querySelectorAll('.tilt-plate').length, x: Math.asin(m.m31 / n) * d, y: Math.asin(m.m32 / n) * d, total: Math.acos(Math.min(1, m.m33 / n)) * d, out: Math.max(Math.abs(r.left - b.left), Math.abs(r.right - b.right), Math.abs(r.top - b.top), Math.abs(r.bottom - b.bottom)), z: cs.zIndex, pe: cs.pointerEvents, hid: p.getAttribute('aria-hidden'), flat: getComputedStyle(el).transform, held: getComputedStyle(el).backgroundColor }; };
    const shot2 = await browser.newPage(); // compares two pictures
    const diff = (a, b, m) => shot2.evaluate(async ([l, m]) => { const px = []; for (const s of l) { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0); px.push(g.getImageData(m, m, i.width - 2 * m, i.height - 2 * m).data); } let n = 0; for (let k = 0; k < px[0].length; k += 4) if (Math.max(...[0, 1, 2].map((c) => Math.abs(px[0][k + c] - px[1][k + c]))) > 3) n++; return n; }, [[a, b].map((x) => x.toString('base64')), m]);
    for (const dark of [true, false]) {
      const { ctx, page } = await newPage(browser, { width: 1440, height: 900 }, { dark }), tag0 = 'tilt, ' + (dark ? 'dark' : 'light'); let most = 0;
      for (const [route, sel] of [['#/m5', '#m5-check-1'], ['#/m1', '#m1-rule-2'], ['#/quizzes', 'a[href="#/quizzes/12"]'], ['#/exam', '[data-ex="mode"][data-m="final"]'], ['#/exam', '[data-ex="mode"][data-m="xmas"]']]) {
        await page.goto(BASE + route); await settle(page); await page.evaluate(() => document.fonts.ready); await page.mouse.move(3, 3); await page.$eval(sel, (el) => el.scrollIntoView({ block: 'center', behavior: 'instant' })); await page.waitForTimeout(350);
        const tag = tag0 + ' ' + sel, r = await page.$eval(sel, (el) => { const b = el.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height }; }), clip = { x: Math.floor(r.x) - 8, y: Math.floor(r.y) - 8, width: Math.ceil(r.w) + 16, height: Math.ceil(r.h) + 16 };
        const flat = await page.screenshot({ clip }), go = async (fx, fy) => { await page.mouse.move(r.x + 10 + (r.w - 20) * fx, r.y + 10 + (r.h - 20) * fy, { steps: 4 }); await page.waitForTimeout(420); return { p: await page.evaluate(PLATE, sel), s: await page.screenshot({ clip }) }; };
        const mid = await go(.5, .5); if (mid.p.n !== 1 || mid.p.total > 0.15 || mid.p.z !== '-1' || mid.p.pe !== 'none' || mid.p.hid !== 'true' || mid.p.flat !== 'matrix(1, 0, 0, 1, 0, -1)' || !/, 0\)$/.test(mid.p.held)) bad(tag + ': with the pointer at its middle the card lies flat, lifted 1 px, over one plate ' + JSON.stringify(mid.p));
        for (const [name, fx, fy] of [['left', 0, .5], ['right', 1, .5], ['top left', .02, .06], ['bottom right', .98, .94]]) {
          const t = await go(fx, fy); most = Math.max(most, t.p.total || 0);
          if (t.p.n !== 1 || !(t.p.total >= 1.6 && t.p.total <= 3.05) || Math.sign(Math.round(t.p.x)) !== Math.sign(fx - .5) || (fy !== .5 && Math.sign(Math.round(t.p.y)) !== Math.sign(fy - .5)) || t.p.out > 6 || t.p.flat !== mid.p.flat) bad(tag + ': the plate should lean 2 to 3 degrees toward the pointer at the ' + name + ' ' + JSON.stringify(t.p));
          const d = await diff(mid.s, t.s, 8 + 13); if (d) bad(tag + ': ' + d + ' pixels of the text changed with the pointer at the ' + name);
        }
        await page.mouse.move(3, 3); await page.waitForTimeout(620); const left = await page.evaluate((s) => ({ n: document.querySelectorAll('.tilt-plate, .is-held').length, style: document.querySelector(s).getAttribute('style') || '' }), sel);
        if (left.n || left.style || (await diff(flat, await page.screenshot({ clip }), 0)) > 40) bad(tag + ': when the pointer has left, the card should be as it was ' + JSON.stringify(left));
      }
      if (most < 2) bad(tag0 + ': the lean never reaches 2 degrees: ' + most.toFixed(2));
      // a click on a leaning card opens it, and every plate goes at once; choosing an option redraws the options and leaves none behind
      await page.goto(BASE + '#/m5'); await settle(page); await page.$eval('#m5-rule-2', (el) => el.scrollIntoView({ block: 'center', behavior: 'instant' })); await page.hover('#m5-rule-2', { position: { x: 20, y: 40 } }); await page.waitForTimeout(300); const up = (await page.evaluate(PLATE, '#m5-rule-2')).n; await page.mouse.down(); await page.mouse.up();
      const op = await page.evaluate(() => ({ n: document.querySelectorAll('.tilt-plate, .is-held').length, sec: LA.UI.big.state().sec })); if (up !== 1 || op.n || op.sec !== 'rules') bad(tag0 + ': a click should open the card and take its plate away ' + JSON.stringify([up, op]));
      await page.goto(BASE + '#/quizzes'); await settle(page); await page.hover('[data-qz="tpl"][data-v="like:12"]', { position: { x: 20, y: 30 } }); await page.waitForTimeout(300); await page.mouse.down(); await page.mouse.up(); await page.waitForTimeout(80); await page.mouse.move(3, 3); await page.waitForTimeout(500); const redrawn = await page.evaluate(() => document.querySelectorAll('.tilt-plate, .is-held').length); if (redrawn) bad(tag0 + ': ' + redrawn + ' plates left after the options were drawn again');
      // a click on a card that stays (Copy on a MATLAB cell): its surface keeps its colour when the pointer moves on (it flashed darker once)
      await page.goto(BASE + '#/m9'); await settle(page); await page.$eval('#rules .mcopy', (e) => e.scrollIntoView({ block: 'center', behavior: 'instant' })); await page.waitForTimeout(150);
      const cp = await page.$eval('#rules .mcopy', (e) => { const b = e.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; });
      await page.mouse.move(cp.x - 60, cp.y + 20, { steps: 4 }); await page.waitForTimeout(450); await page.mouse.move(cp.x, cp.y); await page.mouse.down(); await page.mouse.up();
      await page.evaluate(() => { window.__bg = new Set(); const t0 = performance.now(), tick = () => { window.__bg.add(getComputedStyle(document.querySelector('.tilt-plate') || document.querySelector('#rules .ccard')).backgroundColor); if (performance.now() - t0 < 500) requestAnimationFrame(tick); }; tick(); });
      await page.mouse.move(cp.x - 8, cp.y + 8, { steps: 2 }); await page.waitForTimeout(650); const bgs = await page.evaluate(() => [...window.__bg]); if (bgs.length !== 1 || !(await page.$('.tilt-plate'))) bad(tag0 + ': after a click the card\'s surface should keep its colour ' + JSON.stringify(bgs));
      // the page moves under the pointer (a glide, then something above growing): the surface stays under its card
      const off = () => page.evaluate(() => { const c = document.querySelector('.is-held'), p = document.querySelector('.tilt-plate'); if (!c || !p) return 99; const a = c.getBoundingClientRect(), o = p.offsetParent.getBoundingClientRect(), v = (k) => parseFloat(p.style[k]); return Math.round(10 * Math.max(Math.abs(v('left') + o.left - a.left), Math.abs(v('top') + o.top - 1 - a.top), Math.abs(v('width') - a.width), Math.abs(v('height') - a.height))) / 10; });
      await page.goto(BASE + '#/m5'); await settle(page); await page.$eval('#m5-check-1', (e) => e.scrollIntoView({ block: 'center', behavior: 'instant' })); await page.hover('#m5-check-1'); await page.waitForTimeout(400); const o0 = await off();
      await page.evaluate(() => { document.getElementById('checks').animate([{ transform: 'translateY(50px)' }, { transform: 'none' }], { duration: 340 }); }); const at = await page.$eval('#m5-check-1', (e) => { const b = e.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; }); await page.mouse.move(at.x + 3, at.y); await page.waitForTimeout(650); const o1 = await off();
      await page.evaluate(() => { document.getElementById('shortcuts').style.paddingBottom = '37px'; }); await page.waitForTimeout(250); const o2 = await off(); if (Math.max(o0, o1, o2) > 1) bad(tag0 + ': the surface should stay under its card while the page moves (off by ' + [o0, o1, o2].join(', ') + ' px)');
      await page.goto(BASE + '#/map'); await settle(page); await page.hover('.mnode[data-node="m5"]'); await page.waitForTimeout(250); if (await page.$('.tilt-plate')) bad(tag0 + ': the map\'s nodes should not tilt');
      for (const e of page.errors.splice(0)) bad(tag0 + ': ' + e);
      await ctx.close();
    }
    await shot2.close();
    for (const [name, opt] of [['reduced motion', { reduce: true }], ['a touch screen', { mobile: true }]]) {
      const { ctx, page } = await newPage(browser, { width: name === 'a touch screen' ? 390 : 1280, height: 800 }, opt);
      await page.goto(BASE + '#/m5'); await settle(page); await page.$eval('#m5-rule-2', (el) => el.scrollIntoView({ block: 'center', behavior: 'instant' })); await page.hover('#m5-rule-2', { position: { x: 20, y: 30 } }); await page.waitForTimeout(300);
      if (await page.$('.tilt-plate, .is-held')) bad(name + ': no card should tilt');
      await ctx.close();
    }
  }

  console.log('Rows of tabs (a big view\'s, the question types\', the section nav): no tab is cut in half; a row fades out at an end with more beyond it and only there, the open tab stays whole between the fades, the last one too when > takes the reader there, and the scrollbar isn\'t faded');
  {
    // A row once it is still: how much is hidden at each end, the fades that follow (the custom properties and the widths they give), and where the open tab lies
    const ROW = (sel) => new Promise((res) => { const r = document.querySelector(sel); let last = NaN, same = 0; const tick = () => { same = r.scrollLeft === last ? same + 1 : 0; last = r.scrollLeft; if (same < 6) { requestAnimationFrame(tick); return; }
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize), F = parseFloat(getComputedStyle(r).getPropertyValue('--fade')) * rem, v = (k) => parseFloat(r.style.getPropertyValue(k)) || 0, L = r.scrollLeft, M = r.scrollWidth - r.clientWidth - L, cut = (x) => (x > 1.5 ? Math.min(64, x) : 0);
      const t = r.querySelector('[aria-selected="true"], [aria-current="true"]'), a = t && t.getBoundingClientRect(), b = r.getBoundingClientRect(), fl = Math.min(F, v('--sl')), fr = Math.min(F, v('--sr'));
      res({ L: Math.round(L), M: Math.round(M), fade: F, fl, fr, ok: Math.abs(v('--sl') - cut(L)) <= 1 && Math.abs(v('--sr') - cut(M)) <= 1, tab: t ? t.textContent.trim().slice(0, 24) : '', whole: !!t && a.left - b.left >= fl - 0.6 && b.right - a.right >= fr - 0.6, gap: t ? [Math.round(a.left - b.left), Math.round(b.right - a.right)] : [], mask: /gradient/.test(getComputedStyle(r).webkitMaskImage || getComputedStyle(r).maskImage) }); }; tick(); });
    const see = async (page, tag, sel, o = {}) => { const s = await page.evaluate(ROW, sel); if (!s.mask || !s.ok || !s.whole || (o.first && s.fl) || (o.last && s.fr) || (o.fade && s.fade !== o.fade)) bad(tag + ': the row should fade only where it goes on, with the open tab whole between the fades ' + JSON.stringify(s)); return s; };
    // How strongly the row's tabs show in each column (0 to 255): the picture with them against the one without
    const COLS = async (page, sel) => { const b = await page.$eval(sel, (e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: e.clientHeight }; }), on = await page.screenshot({ clip: b }); await page.$eval(sel, (e) => { e.dataset.v = e.style.visibility; [...e.children].forEach((c) => { c.style.visibility = 'hidden'; }); }); await page.waitForTimeout(350); const off = await page.screenshot({ clip: b }); await page.$eval(sel, (e) => [...e.children].forEach((c) => { c.style.visibility = ''; }));
      return page.evaluate(async (l) => { const px = []; for (const s of l) { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0); px.push(g.getImageData(0, 0, i.width, i.height)); } const out = new Array(px[0].width).fill(0); px[0].data.forEach((v, k) => { if (k % 4 === 3) return; const x = Math.floor(k / 4) % px[0].width; out[x] = Math.max(out[x], Math.abs(v - px[1].data[k])); }); return out; }, [on, off].map((x) => x.toString('base64'))); };
    await Promise.all([[1280, 900, true, false], [820, 1180, false, false], [390, 844, true, false], [360, 760, false, true]].map(async ([w, h, dark, reduce]) => {
      const { ctx, page } = await newPage(browser, { width: w, height: h }, { dark, reduce, mobile: w < 800 }), tag = w + (dark ? ' dark' : '') + (reduce ? ', reduced motion' : ''), fade = w < 640 ? 16 : 40; let hid = 0;
      for (const [mod, sec, first] of [['m5', 'shortcuts', '#m5-short-1'], ['m1', 'rules', '#m1-rule-1']]) {
        await page.goto(BASE + '#/' + mod); await settle(page); await page.evaluate(() => document.fonts.ready); await page.$eval(first, (e) => e.scrollIntoView({ block: 'center', behavior: 'instant' })); await page.click(first + ' .ccard-btn'); await page.waitForTimeout(450);
        const row = '#' + sec + ' .tab-row', n = await page.$$eval(row + ' [data-bvtab]', (t) => t.length), at = mod + ' ' + sec + ' at ' + tag;
        await see(page, at + ', card 1', row, { first: true, fade });
        for (let k = 2; k <= n; k++) { await page.click('#' + sec + ' .bv-next'); const s = await see(page, at + ', card ' + k + ' of ' + n + ' with >', row, { last: k === n }); if (s.fl && s.fr) hid++; }
        for (let k = n - 1; k >= 1; k--) { await page.keyboard.press('ArrowLeft'); await see(page, at + ', card ' + k + ' of ' + n + ' with ←', row, { first: k === 1 }); }
        for (let k = 0; k < n - 1; k++) await page.keyboard.press('ArrowRight'); await see(page, at + ', a quick run of → to the last card', row, { last: true });
      }
      if (!hid) bad(tag + ': no row was in its middle');
      await page.goto(BASE + '#/m5'); await settle(page); const types = '#types .tab-row', nt = await page.$$eval(types + ' [data-ttab]', (t) => t.length);
      await see(page, 'the question types at ' + tag, types, { first: true, fade });
      for (let k = 2; k <= nt; k++) { await page.click('#types .tview-next'); await see(page, 'the question types at ' + tag + ', ' + k + ' of ' + nt, types, { last: k === nt }); }
      const prev = Math.ceil(nt / 2); for (let k = 0; k < prev - 1; k++) await page.click('#types .tview-prev'); await page.mouse.move(2, 2); const mid = await see(page, 'the question types at ' + tag + ', back in the middle', types);
      if (mid.fl && mid.fr) { const c = await COLS(page, types), f = Math.round(fade), max = (a, b) => Math.max(...c.slice(a, b)); // the first columns show almost nothing of a tab, those past the fade all of it
        const e = { l0: max(0, 2), l1: max(f, f + 60), r0: max(c.length - 2, c.length), r1: max(c.length - f - 60, c.length - f) }; if (e.l0 > e.l1 * 0.2 || e.r0 > e.r1 * 0.2 || e.l1 < 20 || e.r1 < 20) bad('the question types at ' + tag + ': the tabs should fade to nothing at both ends ' + JSON.stringify(e)); }
      // the section nav: every link pressed in turn stays whole; where all of it fits, nothing fades
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' })); await page.waitForTimeout(200);
      for (const s of await page.$$eval('.secnav a[data-sec]', (a) => a.map((x) => x.dataset.sec))) { await page.click('.secnav a[data-sec="' + s + '"]'); await stillScroll(page); const r = await see(page, 'the section nav at ' + tag + ', ' + s, '.secnav-in', { fade: 20 }); if (w === 1280 && (r.fl || r.fr)) bad('the section nav at 1280: all of it fits, so nothing should fade ' + JSON.stringify(r)); if (w < 640 && s === 'core' && !r.fr) bad('the section nav at ' + w + ' should fade out at its end ' + JSON.stringify(r)); }
      for (const e of page.errors.splice(0)) bad(tag + ' rows: ' + e);
      await ctx.close();
    }));
    { // a browser that shows scrollbars: the thumb under the tabs has one colour all along, also under a fade
      const sb = await chromium.launch({ ignoreDefaultArgs: ['--hide-scrollbars'] });
      try {
        const { ctx, page } = await newPage(sb, { width: 1280, height: 900 }, { dark: true }); await page.goto(BASE + '#/m5'); await settle(page); await page.$eval('#types .tab-row', (e) => { e.closest('section').scrollIntoView({ behavior: 'instant' }); e.scrollTo({ left: 30, behavior: 'instant' }); }); await page.mouse.move(2, 2); await page.waitForTimeout(400);
        const r = await page.$eval('#types .tab-row', (e) => { const b = e.getBoundingClientRect(), bar = e.offsetHeight - e.clientHeight, u = e.clientWidth / e.scrollWidth; return { bar, set: e.style.getPropertyValue('--sbh'), sl: e.style.getPropertyValue('--sl'), y: Math.round(b.bottom - bar / 2), x: b.x, from: e.scrollLeft * u, to: (e.scrollLeft + e.clientWidth) * u }; });
        const im = await page.screenshot({ clip: { x: r.x, y: r.y, width: 400, height: 1 } }), px = await page.evaluate(async (s) => { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = 1; const g = c.getContext('2d'); g.drawImage(i, 0, 0); const d = g.getImageData(0, 0, i.width, 1).data; return Array.from({ length: i.width }, (_, x) => d[4 * x] + d[4 * x + 1] + d[4 * x + 2]); }, im.toString('base64'));
        const a = px.slice(Math.ceil(r.from) + 4, Math.ceil(r.from) + 14), b = px.slice(200, 300), mean = (l) => l.reduce((x, y) => x + y, 0) / l.length; if (r.bar !== 6 || r.set !== '6px' || r.sl !== '30px' || Math.abs(mean(a) - mean(b)) > 14) bad('the scrollbar under a tab row should not fade ' + JSON.stringify({ ...r, a: mean(a), b: mean(b) }));
        await ctx.close();
      } finally { await sb.close(); }
    }
  }

  console.log('As on Windows: with its tall font (Segoe UI reaches further above and below its line than the test font) no box cuts off a g, p or y, on any page, in any big view, a quiz, a paper, the search list or the drawer; at its display scalings of 125 and 150% the band ends without a line and nothing shows below the fade of a card cut off');
  {
    // The test font with Segoe UI's heights (1.079 above the baseline, .251 below), in the first place of the app's font list
    const FACES = [[400, 'Regular'], [500, 'Medium'], [600, 'SemiBold'], [700, 'Bold']].map(([w, n]) => '@font-face{font-family:"ui-sans-serif";font-weight:' + w + ';src:' + ['Inter ' + n, 'Inter-' + n, 'Inter', w > 500 ? 'DejaVu Sans Bold' : 'DejaVu Sans', w > 500 ? 'Liberation Sans Bold' : 'Liberation Sans', 'Arial'].map((x) => 'local("' + x + '")').join(',') + ';ascent-override:107.91%;descent-override:25.1%;line-gap-override:0%}').join('');
    const TALL = 'document.addEventListener("DOMContentLoaded",()=>{const s=document.createElement("style");s.textContent=' + JSON.stringify(FACES) + ';document.head.append(s);},{once:true});';
    // Every line of text against the boxes that clip it: how far its ink (not its line) goes over their top or bottom. Left out: a card of a grid cut off on purpose (it fades out) and what a box scrolls up and down
    const SLICED = () => { const cv = document.createElement('canvas').getContext('2d'), out = {}, clips = new Map(), clip = (e) => { if (!clips.has(e)) { const c = getComputedStyle(e); clips.set(e, c.overflowY !== 'visible' ? c : null); } return clips.get(e); }; let n = 0;
      const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let t; (t = w.nextNode());) { const s = t.data.trim(), p = t.parentElement; if (!s || !p || p.closest('script, style, .katex-mathml, .sr-only, [hidden], details:not([open]) > :not(summary)')) continue; const cs = getComputedStyle(p); if (cs.visibility === 'hidden' || +cs.opacity === 0) continue;
        const r = document.createRange(); r.selectNodeContents(t); const rects = [...r.getClientRects()].filter((q) => q.width > 0.5); if (!rects.length) continue; cv.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily; const m = cv.measureText(s); n++;
        for (let e = p; e && e !== document.body; e = e.parentElement) { const c = clip(e); if (!c) continue; if (e.classList.contains('is-cut') || (e.scrollHeight > e.clientHeight + 24 && /auto|scroll/.test(c.overflowY))) break; const b = e.getBoundingClientRect(), top = b.top + parseFloat(c.borderTopWidth), bot = b.bottom - parseFloat(c.borderBottomWidth);
          for (const q of rects) { if (q.top >= bot - 2 || q.bottom <= top + 2) continue; const z = q.height / ((m.fontBoundingBoxAscent + m.fontBoundingBoxDescent) || 1), base = q.bottom - m.fontBoundingBoxDescent * z, over = Math.max(base + m.actualBoundingBoxDescent * z - bot, top - (base - m.actualBoundingBoxAscent * z)); if (over > 0.3) { const k = String(e.className || e.tagName).slice(0, 40); out[k] = out[k] || [0, 0, '']; out[k][0]++; if (over > out[k][1]) { out[k][1] = +over.toFixed(1); out[k][2] = s.slice(0, 30); } } } } }
      return { n, out }; };
    const PAGES = [['#/m1', '#/m5', '#/m9', '#/exam', 'exam', '#/lab/det', '#/map'], ['#/m2', '#/m6', '#/m8', '#/', 'search', '#/lab/rref'], ['#/m3', '#/m7', '#/quizzes', 'fold', 'quiz'], ['#/m4', '#/quizzes/14', '#/lab/transform', 'drawer']];
    let read = 0;
    // The display's own scaling, which lays the page out on the screen's pixels (a 1 px border is 0.8 px at 125%); deviceScaleFactor only scales the drawing, and shows lines there that no Windows screen has
    const EDGES = async (png, a) => { const i = new Image(); i.src = 'data:image/png;base64,' + png; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0); const out = { line: 0, cards: [] };
      if (a.band) { const y0 = Math.round(a.band * a.dsf) - 5, x0 = Math.ceil(300 * a.dsf), w = i.width - x0 - 24, d = g.getImageData(x0, y0, w, 12).data, m = []; for (let y = 0; y < 12; y++) { let s = 0; for (let x = 0; x < w; x++) s += d[(y * w + x) * 4 + 2]; m.push(s / w); } for (let y = 2; y < 10; y++) out.line = Math.max(out.line, Math.abs(m[y] - (m[y - 2] + m[y + 2]) / 2)); }
      for (const b of a.boxes) { const x = Math.ceil((b.x + 34) * a.dsf), w = Math.floor((b.r - 34) * a.dsf) - x, d = g.getImageData(x, Math.round(b.b * a.dsf) - 6, w, 6).data; let most = 0; for (let y = 0; y < 6; y++) for (let k = 0; k < 3; k++) { let lo = 255, hi = 0; for (let q = 0; q < w; q++) { const v = d[(y * w + q) * 4 + k]; if (v < lo) lo = v; if (v > hi) hi = v; } most = Math.max(most, hi - lo); } out.cards.push([b.t, most]); } return out; };
    const native = async ([dsf, dark]) => {
      const br = await chromium.launch({ args: ['--force-device-scale-factor=' + dsf, '--window-size=' + Math.round(1920 / dsf) + ',' + Math.round(1000 / dsf)], ignoreDefaultArgs: ['--hide-scrollbars'] }), tag = ' on a display at ' + dsf * 100 + '%' + (dark ? ', dark' : ', light'); let n = 0;
      try {
        const { page } = await newPage(br, null, { dark, reduce: true, initScript: TALL }), look = async (a) => page.evaluate(([f, png, a]) => (0, eval)('(' + f + ')')(png, a), [String(EDGES), (await page.screenshot()).toString('base64'), { dsf, boxes: [], ...a }]);
        for (const m of ['m1', 'm4', 'm5', 'm7', 'm9']) {
          await page.goto(BASE + '#/' + m); await settle(page); await page.evaluate(() => { LA.UI.flush(); return document.fonts.ready; }); await page.mouse.move(2, 2); await page.waitForTimeout(120);
          const own = await page.evaluate(() => ({ dpr: devicePixelRatio, line: parseFloat(getComputedStyle(document.querySelector('.ccard')).borderBottomWidth), band: document.querySelector('#main .sky').getBoundingClientRect().bottom, wide: document.documentElement.scrollWidth - document.documentElement.clientWidth }));
          if (own.dpr !== dsf || Math.abs(own.line * dsf - 1) > 0.02 || own.wide > 0) bad('#/' + m + tag + ': not laid out on the screen\'s pixels, or wider than the window ' + JSON.stringify(own));
          if (dark) { const e = await look({ band: own.band }); if (e.line > 7) bad('#/' + m + tag + ': a line runs along the end of the band (' + e.line.toFixed(1) + ' of 255 from the rows beside it)'); }
          const r = await page.evaluate(SLICED); read += r.n; for (const [k, v] of Object.entries(r.out)) bad('#/' + m + tag + ': .' + k + ' cuts off ' + v[0] + ' lines of letters, by up to ' + v[1] + ' px ("' + v[2] + '")');
          const seen = new Set(); for (let guard = 0; guard < 30; guard++) { // from cut card to cut card down the page; a picture of the screen shows every one whose edge is in view
            const boxes = await page.evaluate((seen) => { const all = [...document.querySelectorAll('#main .ccard.is-cut')].filter((e) => e.getClientRects().length), i = all.findIndex((e, k) => !seen.includes(k)); if (i < 0) return []; window.scrollTo({ top: scrollY + all[i].getBoundingClientRect().bottom - innerHeight * 0.45, behavior: 'instant' });
              return all.map((e, k) => { const r = e.getBoundingClientRect(); return { k, x: r.left, r: r.right, b: r.bottom, t: e.querySelector('.ccard-btn').textContent.trim().slice(0, 30) }; }).filter((b) => b.b > 90 && b.b < innerHeight - 70); }, [...seen]);
            if (!boxes.length) break; boxes.forEach((b) => seen.add(b.k)); await page.waitForTimeout(60); for (const [t, most] of (await look({ boxes })).cards) if (most > 5) bad('#/' + m + tag + ': something shows below the fade of "' + t + '" (' + most + ' of 255 apart along its edge)');
          }
          n += seen.size;
        }
        if (n < 40) bad('too few cards cut off' + tag + ' (' + n + ')'); console.log('  ' + tag.trim() + ': ' + n + ' cards cut off, nothing below their fades');
        for (const e of page.errors.splice(0)) bad('as on Windows' + tag + ': ' + e);
      } finally { await br.close(); }
    };
    await Promise.all([native([1.25, true]), native([1.5, false]), ...PAGES.map(async (list) => { for (const [w, h, dark] of [[1280, 900, true], [390, 844, false]]) {
      const { ctx, page } = await newPage(browser, { width: w, height: h }, { dark, reduce: true, mobile: w < 800, initScript: TALL }), tag = ' at ' + w; // reduced motion: every box is in its place at once
      const see = async (what) => { const r = await page.evaluate(SLICED); read += r.n; for (const [k, v] of Object.entries(r.out)) bad(what + tag + ': .' + k + ' cuts off ' + v[0] + ' lines of letters, by up to ' + v[1] + ' px ("' + v[2] + '")'); };
      const go = async (r) => { await page.goto(BASE + r); await settle(page); await page.evaluate(() => { document.querySelectorAll('#main details').forEach((d) => { d.open = true; }); window.LA.UI.flush(); }); await page.waitForTimeout(80); };
      for (const p of list) {
        if (p === 'search') { if (w > 800) { await go('#/'); await page.fill('#ov-q', 'inverse'); await page.waitForTimeout(150); await see('the search list'); } }
        else if (p === 'drawer') { if (w < 800) { await go('#/m5'); await page.click('#menu-btn'); await page.waitForTimeout(150); await see('the drawer'); } }
        else if (p === 'fold') { await go('#/quizzes'); await page.click('[data-qz="pastfold"]'); await page.waitForTimeout(150); await see('the earlier quizzes'); }
        else if (p === 'quiz') { await go('#/quizzes'); await page.click('[data-qz="mode"][data-v="test"]'); await page.click('[data-qz="new"]'); await page.waitForSelector('#qz-bar'); await see('a test'); for (let k = 0; k < 2; k++) { const f = await page.$('[data-qz="finish"]'); if (f) await f.click(); } await page.waitForTimeout(200); await page.evaluate(() => { document.querySelectorAll('#main details').forEach((d) => { d.open = true; }); window.LA.UI.flush(); }); await see('a marked test'); }
        else if (p === 'exam') { await go('#/exam'); await page.click('[data-ex="new"]'); await page.waitForTimeout(300); await page.evaluate(() => { document.querySelectorAll('#main details').forEach((d) => { d.open = true; }); window.LA.UI.flush(); }); await see('an exam paper'); }
        else { await go(p); const f = await page.evaluate(() => { const c = document.createElement('canvas').getContext('2d'); c.font = '100px ui-sans-serif'; const m = c.measureText('g'); return [m.fontBoundingBoxAscent, m.fontBoundingBoxDescent]; }); if (Math.abs(f[0] - 108) > 1 || Math.abs(f[1] - 25) > 1) { bad('the tall font is not in use ' + JSON.stringify(f)); break; } await see(p);
          if (/^#\/m\d/.test(p)) for (const sec of ['core', 'shortcuts', 'checks', 'rules']) { if (!(await page.$('#' + sec + ' .ccard-btn'))) continue; await page.evaluate((s) => document.querySelector('#' + s + ' .ccard-btn').click(), sec); await page.waitForTimeout(60); await see(p + ' ' + sec + ' in the big view'); } }
      }
      for (const e of page.errors.splice(0)) bad('tall font' + tag + ': ' + e);
      await ctx.close();
    } })]);
    if (read < 20000) bad('too few lines of text were read with the tall font: ' + read);
  }

  console.log('Smooth papers and answers: a press is answered at once, also at a phone\'s speed; one edge glides from the paper chosen before to the new one; a new paper arrives after the old one has gone; every answer opens and closes in place, the page below beside its edge, with transforms, opacity and clip-path only; a press half way turns it round; nothing is left behind');
  {
    const KEYS = () => [...new Set(document.getAnimations().filter((a) => a.effect && a.effect.getKeyframes && !(a instanceof CSSTransition)).flatMap((a) => a.effect.getKeyframes().flatMap((k) => Object.keys(k))).filter((k) => !/offset|easing|composite/i.test(k)))];
    const LEFT = () => ({ edges: document.querySelectorAll('.opt-edge').length, arriving: document.querySelectorAll('.is-arriving').length, copies: document.querySelectorAll('.is-copy').length, shut: document.querySelectorAll('.is-shutting, .is-opening').length, will: [...document.querySelectorAll('#main *')].filter((e) => e.style.willChange).length, run: document.getAnimations().filter((a) => a.playState === 'running' && a.effect.getTiming().iterations !== Infinity).length });
    const clean = async (page, what) => { if (!(await page.waitForFunction((f) => Object.values((0, eval)('(' + f + ')')()).every((v) => !v), String(LEFT), { timeout: 6000, polling: 50 }).then(() => true, () => false))) bad(what + ': something is left behind ' + JSON.stringify(await page.evaluate(LEFT))); }; // the motion has ended: waited for, not timed, as a busy machine starts it late
    const only = (k, what) => { const x = k.filter((p) => !['transform', 'opacity', 'clipPath'].includes(p)); if (x.length) bad(what + ' animates ' + x.join(', ')); };
    const EDGE = () => { const all = [...document.querySelectorAll('.opts .opt')], ac = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim(), probe = document.createElement('i'); probe.style.color = ac; document.body.append(probe); const acc = getComputedStyle(probe).color; probe.remove(); const e = document.querySelector('.opt-edge'), r = (x) => { const b = x.getBoundingClientRect(); return [b.left, b.top, b.width, b.height].map((v) => Math.round(v)); };
      return { on: all.map((b) => b.getAttribute('aria-pressed') === 'true'), own: all.map((b) => getComputedStyle(b).borderTopColor === acc), focus: all.indexOf(document.activeElement), edge: e && r(e), cards: all.map(r), titles: all.map((b) => Math.round(b.querySelector('span').getBoundingClientRect().top - b.getBoundingClientRect().top)), count: !!document.querySelector('#ex-opts [data-ex="count"]') }; };
    // An answer on its way: at each of a few moments, how far the next card lies from the visible bottom edge of the card around the answer (it must stay beside it), and how far down the answer is uncovered
    const HALF = ([sel, ms]) => { const d = document.querySelector(sel), card = d.closest('.glass'), next = card.nextElementSibling, cut = (e) => { const m = /^inset\(([^r)]*)/.exec(getComputedStyle(e).clipPath), v = m ? m[1].trim().split(/\s+/).map(parseFloat) : [0]; return v.length > 2 ? v[2] : v[0]; }; const an = document.getAnimations().filter((a) => !(a instanceof CSSTransition) && !(a instanceof CSSAnimation)); an.forEach((a) => a.pause());
      const out = ms.map((t) => { an.forEach((a) => { a.currentTime = t; }); const c = card.getBoundingClientRect(), b = d.getBoundingClientRect(), r1 = (v) => Math.round(v * 10) / 10, sib = d.nextElementSibling; return { edge: r1(c.bottom - cut(card)), next: next ? r1(next.getBoundingClientRect().top) : null, box: r1(b.bottom - cut(d)), after: sib ? r1(sib.getBoundingClientRect().top) : null, shown: Math.round(b.height - cut(d)) }; }); an.forEach((a) => a.play()); return { out, n: an.length }; };
    await Promise.all([[1280, 800, true, false], [390, 844, false, false], [390, 844, true, true]].map(async ([w, h, dark, reduce]) => {
      const mobile = w < 800, { ctx, page } = await newPage(browser, { width: w, height: h }, { dark, reduce, mobile }), tag = w + (dark ? ' dark' : '') + (reduce ? ', reduced motion' : ''), press = (sel) => page.evaluate((s) => document.querySelector(s).click(), sel);
      await page.goto(BASE + '#/exam'); await settle(page); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(350);
      // one paper to the other
      let e = await page.evaluate(EDGE); if (e.titles[0] !== e.titles[1]) bad(tag + ': the two papers\' titles are not on one line in their cards ' + e.titles);
      await page.focus('[data-m="final"]'); const mid = await page.evaluate(([f, k]) => { document.querySelector('[data-m="final"]').click(); return [(0, eval)('(' + f + ')')(), (0, eval)('(' + k + ')')()]; }, [String(EDGE), String(KEYS)]);
      if (mid[0].on.join() !== 'false,true' || mid[0].focus !== 1) bad(tag + ': Final should be chosen at once, and keep the focus ' + JSON.stringify(mid[0]));
      if (reduce ? mid[0].edge : !mid[0].edge || mid[0].own.some(Boolean) || mid[0].edge.some((v, i) => Math.abs(v - e.cards[0][i]) > 2)) bad(tag + (reduce ? ': no gliding edge with reduced motion' : ': one edge should start on the paper chosen before, and the cards have none of their own meanwhile ') + JSON.stringify(mid[0]));
      only(mid[1], tag + ': choosing a paper'); await page.waitForTimeout(150); await clean(page, tag + ', one paper to the other'); e = await page.evaluate(EDGE);
      if (e.own.join() !== 'false,true' || !e.count) bad(tag + ': Final has its edge and its Questions menu at the end ' + JSON.stringify(e));
      await press('[data-m="xmas"]'); await page.waitForTimeout(70); await press('[data-m="final"]'); await page.waitForTimeout(60); await press('[data-m="xmas"]'); await page.waitForTimeout(150); await clean(page, tag + ', quick presses'); e = await page.evaluate(EDGE);
      if (e.on.join() !== 'true,false' || e.own.join() !== 'true,false' || e.count) bad(tag + ': three quick presses should end on the last one ' + JSON.stringify(e));
      // a new paper: answered at once, then made; two quick presses make one
      const cdp = await ctx.newCDPSession(page); if (mobile) await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
      const np = await page.evaluate(async () => { const b = document.querySelector('[data-ex="new"]'), t = performance.now(); b.click(); const took = performance.now() - t; await new Promise((f) => requestAnimationFrame(() => requestAnimationFrame(f))); const p = document.querySelector('#ex-paper'); return { took, fades: p.getAnimations().length, op: +getComputedStyle(p).opacity, icon: b.querySelector('svg').getAnimations().length }; });
      if (!reduce && (np.took > 60 || !np.fades || !np.icon)) bad(tag + ': New paper should answer in the next frame (the old one starts to go, the icon turns), then make the paper ' + JSON.stringify(np));
      await page.waitForSelector('#exq-3'); await page.waitForTimeout(200); await clean(page, tag + ', a new paper'); await stillScroll(page); if (mobile) await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
      const paper = () => page.evaluate(() => ({ bars: document.querySelectorAll('#ex-bar').length, qs: [...document.querySelectorAll('#ex-paper > section')].map((s) => +getComputedStyle(s).opacity), delays: [...document.querySelectorAll('#ex-paper > .arrive')].map((s) => parseFloat(getComputedStyle(s).animationDelay) || 0), top: Math.round(document.querySelector('#ex-paper').getBoundingClientRect().top) }));
      let p = await paper(); if (p.bars !== 1 || p.qs.length !== 4 || p.qs.some((o) => o < 1) || (!reduce && p.delays.some((d, i) => i && d < p.delays[i - 1]))) bad(tag + ': a paper of 4 questions, arrived from the top down ' + JSON.stringify(p)); if (p.top < -4 || p.top > h * 0.35) bad(tag + ': the page should glide to the new paper, it is at ' + p.top);
      await page.evaluate(() => window.scrollTo(0, 0)); await press('[data-ex="new"]'); await page.waitForTimeout(40); await press('[data-ex="new"]'); await page.waitForTimeout(250); await clean(page, tag + ', two quick presses'); await stillScroll(page); p = await paper(); if (p.bars !== 1 || p.qs.length !== 4) bad(tag + ': two quick presses should make one paper ' + JSON.stringify(p));
      // an answer in place: opening, half way, turned round, closing
      const A = '#exq-1 details:nth-of-type(1)', B = '#exq-1 details:nth-of-type(2)', open = (sel) => page.evaluate((s) => document.querySelector(s).open, sel), size = (sel) => page.evaluate((s) => Math.round(document.querySelector(s).getBoundingClientRect().height), sel);
      await page.evaluate(() => window.scrollTo({ top: scrollY + document.querySelector('#exq-1').getBoundingClientRect().top - 90, behavior: 'instant' })); await stillScroll(page);
      const shut = await size(A); for (const [sel, what] of [[A, 'the answer'], [B, 'the steps']]) {
        const first = await page.evaluate((s) => { const d = document.querySelector(s), later = !!d.querySelector(':scope > .tex-later'); d.querySelector('summary').click(); return { later, arrow: d.classList.contains('is-opening') || d.open }; }, sel); if (!first.arrow) bad(tag + ': the arrow of ' + what + ' should turn at once'); await page.waitForFunction((s) => document.querySelector(s).open, sel);
        if (reduce) { const k = await page.evaluate(() => document.getAnimations().length); if (k) bad(tag + ': ' + what + ' should open at once'); continue; }
        const m = await page.evaluate(HALF, [sel, [0, 60, 130, 220, 320]]), keys = await page.evaluate(KEYS), end = m.out[4], beside = (o, a, b) => { const g = end[b] - end[a]; return o[a] + g > h - 2 || Math.abs(o[b] - o[a] - g) < 1.6; }; only(keys, tag + ': opening ' + what); // what is below the screen isn't moved at all
        if (!m.n || end.next == null || m.out.some((o) => !beside(o, 'edge', 'next') || !beside(o, 'box', 'after')) || m.out.some((o, i) => i && o.shown <= m.out[i - 1].shown) || Math.abs(m.out[0].shown - shut) > 14) bad(tag + ': ' + what + ' should be uncovered from its shut size, the page below beside its edge ' + JSON.stringify(m.out));
        await clean(page, tag + ', ' + what + ' open');
      }
      if (!reduce) {
        const y0 = await page.evaluate(() => scrollY); await press(A + ' > summary'); await page.waitForTimeout(90); const turning = await page.evaluate((s) => document.querySelector(s).classList.contains('is-shutting'), A); await press(A + ' > summary'); await clean(page, tag + ', turned round');
        if (!turning || !(await open(A))) bad(tag + ': pressed again half way, a closing answer should open again');
        await press(A + ' > summary'); await page.waitForTimeout(60); await press(B + ' > summary'); await clean(page, tag + ', two boxes'); if ((await open(A)) || (await open(B)) || Math.abs((await size(A)) - shut) > 1) bad(tag + ': two boxes closed one after the other should both be shut'); if (Math.abs((await page.evaluate(() => scrollY)) - y0) > 1) bad(tag + ': the page moved while answers opened and closed');
        await page.focus(A + ' > summary'); await page.keyboard.press('Enter'); await clean(page, tag + ', by the keyboard'); if (!(await open(A)) || !(await page.evaluate((s) => document.activeElement === document.querySelector(s), A + ' > summary'))) bad(tag + ': Enter should open an answer and keep the focus');
        // at the very end of the page: closing makes the page shorter than where it is scrolled to; nothing may jump in one frame
        await press('[data-ex="bank"]'); await page.waitForTimeout(100); await clean(page, tag + ', one question type'); let jump;
        for (let k = 0; k < 3; k++) { // one slow frame on a busy machine looks like a jump: measured again, up to three times
          await press('#exb-0 details:nth-of-type(2) > summary'); await page.waitForFunction(() => document.querySelector('#exb-0 details:nth-of-type(2)').open); await clean(page, tag + ', its steps'); await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' })); await page.waitForTimeout(350);
          jump = await page.evaluate(async () => { const s = document.querySelector('#exb-0 details:nth-of-type(2) > summary'), y = []; s.click(); const t = performance.now(); while (performance.now() - t < 900) { y.push(s.getBoundingClientRect().top); await new Promise((f) => requestAnimationFrame(f)); } const st = y.slice(1).map((v, i) => Math.abs(v - y[i])); return { most: Math.round(Math.max(...st)), all: Math.round(Math.abs(y.at(-1) - y[0])), n: y.length }; });
          await clean(page, tag + ', closed at the page\'s end'); if (jump.most <= Math.max(60, jump.all * 0.7)) break;
        }
        if (jump.most > Math.max(60, jump.all * 0.7)) bad(tag + ': closing at the page\'s end makes it jump ' + JSON.stringify(jump)); await clean(page, tag + ', at the page\'s end');
        const old = await page.evaluate(() => document.querySelector('#exb-0').textContent.length); await press('[data-ex="bank"][data-t="' + (await page.evaluate(() => document.querySelectorAll('[data-ex="bank"]')[1].dataset.t)) + '"]'); await page.waitForTimeout(200); await clean(page, tag + ', another type'); if ((await page.$$('#ex-bank > section')).length !== 1 || (await page.evaluate(() => document.querySelector('#exb-0').textContent.length)) === old) bad(tag + ': another question type should take the place of the one before');
      }
      // everywhere else in the app the same box: Practice and a follow-up
      for (const [r, sel] of [['#/m3', '#practice details'], ['#/quizzes/14', '#main details']]) { await page.goto(BASE + r); await settle(page); await page.evaluate((s) => document.querySelector(s).scrollIntoView({ block: 'center', behavior: 'instant' }), sel); await page.waitForTimeout(200); await press(sel + ' > summary'); await page.waitForFunction((s) => document.querySelector(s).open, sel); const n = await page.evaluate(() => document.getAnimations().filter((a) => !(a instanceof CSSTransition) && !(a instanceof CSSAnimation)).length); if (reduce ? n : !n) bad(tag + ' ' + r + ': an answer should ' + (reduce ? 'open at once' : 'unfold here too')); await clean(page, tag + ' ' + r); }
      // leaving the page right after New paper
      await page.goto(BASE + '#/exam'); await settle(page); await press('[data-ex="new"]'); await page.evaluate(() => { location.hash = '#/m2'; }); await settle(page); await page.waitForTimeout(500); if (await page.$('#ex-bar')) bad(tag + ': a paper drawn on another page');
      for (const x of page.errors.splice(0)) bad(tag + ' smooth: ' + x); await ctx.close();
    }));
  }

  console.log('Every action moves: on the quiz, module, exam and lab pages. With every motion held at its first moment nothing has jumped, popped in or gone (what goes fades first, or a copy of it does); only transforms, opacity, clip-path and colours move; nothing is left behind; with reduced motion it is all done at once; Finish keeps the questions where they are; a press during the page\'s cross-fade counts; a press shows at once at a phone\'s speed');
  {
    // The app's own animations are held at their first moment (window.__hold) until the check lets the held ones end; their properties are kept
    const HOLD = () => { const own = Element.prototype.animate; window.__held = []; window.__keys = new Set(); Element.prototype.animate = function (k, o) { const a = own.call(this, k, o); a.effect.getKeyframes().forEach((f) => Object.keys(f).forEach((x) => { if (!/offset|easing|composite/i.test(x)) window.__keys.add(x); })); if (window.__hold) { a.pause(); a.currentTime = 0; window.__held.push(a); } return a; }; };
    // What is on the screen: how far down each thing is, where its visible lower edge is (clip-path counted, its own and those around it) and how strongly it shows
    const LOOK = () => {
      const ids = window.__ids = window.__ids || new WeakMap(), out = {}, fading = new Set((window.__held || []).filter((a) => { const k = a.effect.getKeyframes(); return a.playState === 'paused' && +k[0].opacity > 0.5 && +k[k.length - 1].opacity === 0; }).map((a) => a.effect.target));
      const cutOf = (e) => { const m = /^inset\(([^r)]*)/.exec(getComputedStyle(e).clipPath), v = m ? m[1].trim().split(/\s+/).map(parseFloat) : null; return v ? (v.length > 2 ? v[2] : v[0]) : null; };
      document.querySelectorAll('#main :is(.glass, .kw, h1, h2, p, button, select, label, summary, details, li, .matwrap, #qz-bar, #ex-bar, .hz)').forEach((e) => {
        const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2 || r.bottom < 0 || r.top > innerHeight || e.closest('.opt-edge, .tilt-plate, .sr-only') || !e.checkVisibility()) return; // (what a shut answer holds has a size, but doesn't show)
        let o = 1, bottom = r.bottom, fade = false; for (let p = e; p && p.id !== 'main'; p = p.parentElement) { o *= +getComputedStyle(p).opacity; if (fading.has(p)) fade = true; const c = cutOf(p); if (c != null) bottom = Math.min(bottom, p.getBoundingClientRect().bottom - c); }
        const own = e.id || (ids.has(e) ? ids.get(e) : (ids.set(e, '~' + (window.__n = (window.__n || 0) + 1)), ids.get(e)));
        out[(e.closest('.is-copy') ? 'copy ' : '') + own] = { t: r.top, b: Math.max(bottom, r.top), o, fade, copy: !!e.closest('.is-copy'), face: e.matches('.glass, .kw, #qz-bar, #ex-bar, .inset, .tint'), what: e.tagName.toLowerCase() + '.' + String(e.className).split(' ')[0] + ' "' + e.textContent.trim().slice(0, 24) + '"' };
      });
      return out;
    };
    const LEFT = () => ({ parts: document.querySelectorAll('.opt-edge, .is-arriving, .is-copy, .is-opening, .is-shutting, .is-busy').length, styles: [...document.querySelectorAll('#main :not(.katex *)')].filter((e) => e.style.willChange || e.style.minHeight || e.style.marginBottom || e.style.alignContent).length, late: document.querySelectorAll('.type-box[hidden]').length, run: document.getAnimations().filter((a) => a.playState === 'running' && a.effect.getTiming().iterations !== Infinity && !(a instanceof CSSTransition)).length });
    const frames = (page, n = 3) => page.evaluate((k) => new Promise((res) => { const f = () => (k-- > 0 ? requestAnimationFrame(f) : setTimeout(res)); f(); }), n);
    const OK = ['transform', 'opacity', 'clipPath', 'color', 'backgroundColor', 'filter', 'strokeDashoffset'];
    // Held at its first moment, a motion leaves everything as it was (a), or shows what goes as a copy and what comes not yet (b). but: what a press may change at once
    const same = (a, b, but) => {
      const out = [], hasCopy = Object.values(b).filter((x) => x.copy);
      for (const [k, x] of Object.entries(a)) { const y = b[k]; if (x.o < 0.1 || x.b - x.t < 3) continue; // gone to nothing first, or covered: it may come back anywhere
        if (!y) { if (!x.fade && !hasCopy.some((c) => Math.abs(c.t - x.t) < 1.5) && !but.test(x.what + ' ' + k)) out.push('gone at once: ' + x.what); continue; }
        if (Math.abs(y.t - x.t) > 1.5) out.push(x.what + ' jumps ' + Math.round(y.t - x.t) + ' px'); else if (x.face && Math.abs(Math.min(y.b, 900) - Math.min(x.b, 900)) > 2) out.push(x.what + ': its lower edge jumps ' + Math.round(y.b - x.b) + ' px');
        else if (y.o < x.o - 0.08 && !x.fade) out.push(x.what + ' dims at once to ' + y.o.toFixed(2)); }
      for (const [k, y] of Object.entries(b)) { const x = a[k]; if ((!x || x.o < 0.02 || x.b - x.t < 3) && !y.copy && y.o > 0.08 && y.b - y.t > 3 && !but.test(y.what + ' ' + k)) out.push('pops in: ' + y.what); } // it wasn't there, or was faded or covered
      return out;
    };
    const q = (act, v) => '[data-qz="' + act + '"]' + (v == null ? '' : '[data-v="' + v + '"]'), on = (act, v) => '!!$(`' + q(act, v) + '[aria-pressed="true"]`)', row = (n) => '[data-q="0"][data-k="' + n + '"]';
    const toQuiz = (tpl) => async (page) => { await page.click(q('tpl', tpl)); await page.click(q('mode', 'test')); await done(page); await page.click(q('new')); await page.waitForFunction(() => document.getElementById('qz-bar')); await settle(page); };
    // the page, what to do first, and each press: what it is called, what is pressed (or chosen in a menu), what must be true once it is done, and what may change at once (its own words)
    const PAGES = [
      ['#/quizzes', null, [['a template', q('tpl', 'mixed'), on('tpl', 'mixed')], ['True or false', q('tpl', 'tf'), '!!$("#qz-tf")'], ['its claims', q('tftopic', 'mat'), on('tftopic', 'mat')], ['like an earlier year\'s quiz', q('tpl', 'past'), '!!$("#qz-pastpick") && !$("#qz-tf")'],
        ['one of the other year', q('pastpick', 'p24-08'), on('pastpick', 'p24-08') + ' && /AY2024 Quiz 8/.test($("#qz-pastdesc").textContent)'], ['the Christmas exam', q('tpl', 'xmas'), '!$("#qz-pastpick")'], ['Test', q('mode', 'test'), '$(`[data-qz="timer"]`).value === "60"'], ['Practice', q('mode', 'practice'), '!$(`[data-qz="timer"]`)'],
        ['the earlier years\' quizzes', q('pastfold'), '!$("#qz-past-fold").hidden'], ['folded again', q('pastfold'), '$("#qz-past-fold").hidden'], ['every score', q('showall'), '!$("#qz-older").hidden'], ['the newest scores', q('showall'), '$("#qz-older").hidden'],
        ['Clear scores, once', q('clear'), '$(`[data-qz="clear"]`).classList.contains("is-asking")'], ['Clear scores, twice', q('clear'), '!$("#qz-hist li")']]],
      ['#/quizzes', toQuiz('xmas'), [['True', row(0) + q('choice', 0), '!!$(`' + row(0) + q('choice', 0) + '[aria-pressed="true"]`)'], ['Exists', row(3) + q('def', 1), '$$(`' + row(3) + '.qz-in`).length === 4'], ['a row more', row(3) + '[data-d="r+"]', '$$(`' + row(3) + '.qz-in`).length === 6'], ['a column more', row(3) + '[data-d="c+"]', '$$(`' + row(3) + '.qz-in`).length === 9'],
        ['a row fewer', row(3) + '[data-d="r-"]', '$$(`' + row(3) + '.qz-in`).length === 6'], ['a column fewer', row(3) + '[data-d="c-"]', '$$(`' + row(3) + '.qz-in`).length === 4'], ['Not defined', row(3) + q('def', 0), '!$(`' + row(3) + '.qz-in`)'],
        ['Finish with boxes empty', '#qz-bar ' + q('finish'), '/still empty/.test($("#qz-msg").textContent) && /anyway/.test($(`#qz-bar [data-qz="finish"]`).textContent)'], ['Finish', '#qz-bar ' + q('finish'), '!!$("#qz-state") && !!$(".kw-res") && !!$("#qz-score")', /button|Finish|kw-|qz-|"(?:Not right|No answer|Answer)/]]],
      ['#/quizzes', async (page) => { await toQuiz('like:16')(page); for (let k = 0; k < 2; k++) await page.click('#qz-bar ' + q('finish')); await done(page); }, [['I got it', q('self', 1), on('self', 1) + ' && !!$(".kw-ok")', /Right|Not marked|Marked|button|p\.m|p\.kw|Finish|Score|Time|glass|All quizzes/], ['I missed it', q('self', 0), on('self', 0), /Right|Not marked|Marked|button|p\.m|p\.kw|Finish|Score|Time|glass|All quizzes/]]],
      ['#/m5', null, [['Expand all', '[data-action="expand-all"]', '$$(".type-box").filter((b) => b.getClientRects().length).length > 1'], ['Collapse all', '[data-action="expand-all"]', '$$(".type-box").filter((b) => b.getClientRects().length).length === 1'], ['a new problem', '[data-action="new-problem"]', 'window.__p !== (window.__p = $("#prob-m5").textContent)'], ['a question type', ['[data-action="ptype"]', 2], 'window.__p !== (window.__p = $("#prob-m5").textContent)'],
        ['More', '[data-action="intro-more"]', '$(".mintro-wrap").classList.contains("is-open")'], ['Less', '[data-action="intro-more"]', '!$(".mintro-wrap").classList.contains("is-open")']]],
      ['#/exam', async (page) => { await page.selectOption('[data-ex="timer"]', '60'); await page.click('[data-ex="new"]'); await page.waitForSelector('#ex-clock'); await done(page); await stillScroll(page); }, [['a locked answer', '#exq-0 summary', '/Finish/.test($("#ex-msg").textContent)'], ['Finish a paper', '[data-ex="finish"]', '/answers are open/.test($("#ex-stat").textContent)']]],
      ['#/lab/transform', null, [['Rotation', '[data-p="rotation"]', '!$("#tf-rot").hidden'], ['Shear', '[data-p="shear"]', '$("#tf-rot").hidden && $$(".cell").map((c) => c.value).join() === "1,1,0,1"']]],
      ['#/lab/rref', null, [['Random', '[data-rr="rand"]', 'window.__r !== (window.__r = $("#rr-out").textContent)'], ['four rows', ['[data-rr="m"]', 3], '$$("#rr-grid .cell").length === 16'], ['a matrix, not a system', '[data-rr="aug"]', '$$("#rr-grid .cell").length === 12 && /matrix/.test($("#lab-rr .sec-h").textContent) && document.activeElement === $(`[data-rr="aug"]`)', /button|label|h2|Random|Clear/], ['Clear', '[data-rr="clear"]', '$$("#rr-grid .cell").every((c) => !c.value)']]],
      ['#/lab/det', null, [['Random invertible', '[data-dt="rand"]', 'window.__r !== (window.__r = $("#dt-det").textContent)'], ['four by four', ['[data-dt="n"]', 3], '$$("#dt-grid .cell").length === 16'], ['by row reduction', ['[data-dt="method"]', 1], '$("#dt-line-box").hidden'], ['by cofactors', ['[data-dt="method"]', 0], '!$("#dt-line-box").hidden'], ['along row 2', ['[data-dt="line"]', 2], 'window.__r !== (window.__r = $("#dt-det").textContent)']]]
    ];
    const HIST = { theme: 'dark', quiz: { hist: Array.from({ length: 12 }, (_, i) => ({ id: 1000 + i, at: new Date(Date.UTC(2026, 11, 20 - i, 3)).toISOString(), tpl: 'like:11', seed: 77 + i, title: 'Like Quiz 11', got: 5, total: 10, secs: 500, timer: 20, timeUp: false })), prefs: { tpl: 'like:11', mode: 'practice', timer: 20 } } };
    const fresh = async (page, r, prep) => { await page.goto(BASE + '#/m9'); await settle(page); await page.evaluate((h) => { localStorage.setItem('cla1-la-app', JSON.stringify(h)); }, HIST); await page.goto(BASE + r); await page.reload(); await settle(page); if (prep) await prep(page); await page.evaluate(() => { window.$ = (s) => document.querySelector(s); window.$$ = (s) => [...document.querySelectorAll(s)]; const p = $('#prob-m5'), r = $('#rr-out') || $('#dt-det'); window.__p = p && p.textContent; window.__r = r && r.textContent; }); };
    const PRESS = ([sel, i]) => { const e = document.querySelector(sel); if (i == null) e.click(); else { e.selectedIndex = i; e.dispatchEvent(new Event('change', { bubbles: true })); } };
    let pressed = 0;
    const runs = [[1280, 800, true, false], [390, 844, false, false], [390, 844, true, true]].flatMap((v) => (v[3] ? [PAGES] : [PAGES.slice(0, 2), PAGES.slice(2)]).map((pages) => [...v, pages]));
    await Promise.all(runs.map(async ([w, h, dark, reduce, pages]) => {
      const mobile = w < 800, { ctx, page } = await newPage(browser, { width: w, height: h }, { dark, reduce, mobile }), tag = w + (dark ? ' dark' : '') + (reduce ? ', reduced motion' : ''); await page.addInitScript(HOLD); await page.reload().catch(() => {});
      for (const [r, prep, acts] of pages) {
        await fresh(page, r, prep);
        for (const [name, how, then, but = /button|\.lbl/] of acts) {
          const at = Array.isArray(how) ? how : [how, null], where = tag + ', ' + name; if (/^(More|Less)$/.test(name) && !mobile) continue;
          if (!(await page.$(at[0]))) { bad(where + ': nothing to press (' + at[0] + ')'); continue; }
          await page.evaluate((s) => { const e = document.querySelector(s), b = e.getBoundingClientRect(); if (b.top < 150 || b.bottom > innerHeight * 0.6) window.scrollTo({ top: scrollY + b.top - innerHeight * 0.35, behavior: 'instant' }); document.activeElement.blur(); e.focus({ preventScroll: true }); }, at[0]); await stillScroll(page); await frames(page); pressed++;
          if (reduce) { // all of it at once, in the same moment
            const x = await page.evaluate(([f, a, t]) => { (0, eval)('(' + f + ')')(a); return { ok: !!(0, eval)(t), n: document.getAnimations().length }; }, [String(PRESS), at, then]); if (!x.ok || x.n) bad(where + ': should be done at once, without a motion ' + JSON.stringify(x)); await done(page); continue;
          }
          const a = await page.evaluate(LOOK); await page.evaluate(() => { window.__keys.clear(); window.__held = []; window.__hold = true; }); await page.evaluate(PRESS, at); await frames(page, 1); const soft = await page.evaluate(() => document.getAnimations().some((y) => y instanceof CSSTransition && y.effect.target.closest('#main button'))); /* a pressed pill takes its colours by a transition */ await frames(page, 2);
          // Held at its first moment it all stands as before the press. Then each part of the motion (a fade out, then the change of height; two of them side by side) goes to its last moment
          // and ends: what stands there stays, and what starts next starts from it
          let ran = 0, wrong = same(a, await page.evaluate(LOOK), but), part = ''; const say = () => { if (wrong.length) bad(where + part + ': ' + wrong.slice(0, 4).join('; ') + (wrong.length > 4 ? ' and ' + (wrong.length - 4) + ' more' : '')); }; say();
          for (let k = 0; k < 6; k++) {
            const held = await page.evaluate(() => { const l = window.__held.filter((y) => y.playState === 'paused'); l.forEach((y) => { y.currentTime = y.effect.getComputedTiming().endTime - 0.01; }); return l.length; }); if (!held) break; ran += held; await frames(page, 2);
            const last = await page.evaluate(LOOK); await page.evaluate(() => { const l = window.__held; window.__held = []; l.forEach((y) => { if (y.playState === 'paused') y.finish(); }); }); await frames(page);
            wrong = same(last, await page.evaluate(LOOK), but); part = ', as part ' + (k + 1) + ' of its motion ends'; say();
          }
          await page.evaluate(() => { window.__hold = false; window.__held.forEach((y) => { if (y.playState === 'paused') y.finish(); }); window.__held = []; }); await done(page); await frames(page, 2);
          if (!ran && !soft) bad(where + ': nothing moves'); const e = await page.evaluate((t) => ({ ok: !!(0, eval)(t), keys: [...window.__keys] }), then); if (!e.ok) bad(where + ': not done at the end (' + then + ')'); const odd = e.keys.filter((k) => !OK.includes(k)); if (odd.length) bad(where + ' animates ' + odd.join(', '));
          if (!(await page.waitForFunction((f) => Object.values((0, eval)('(' + f + ')')()).every((v) => !v), String(LEFT), { timeout: 6000, polling: 50 }).then(() => true, () => false))) bad(where + ': something is left behind ' + JSON.stringify(await page.evaluate(LEFT)));
        }
        for (const e of page.errors.splice(0)) bad(tag + ' ' + r + ': ' + e);
      }
      await ctx.close();
    }));
    if (pressed < 95) bad('only ' + pressed + ' actions were looked at'); console.log('  ' + pressed + ' presses looked at');

    // Finish keeps the questions: the same cards, words and labels, each where it was (the one under the bar, once that is at the top), nothing waiting for its maths on the screen; on a phone and a wide screen
    await Promise.all([[1280, 800, true], [390, 844, false]].map(async ([w, h, dark]) => {
      const { ctx, page } = await newPage(browser, { width: w, height: h }, { dark, mobile: w < 800 }), tag = 'Finish at ' + w; await page.goto(BASE + '#/quizzes'); await settle(page); await toQuiz('tf')(page);
      for (const deep of [false, true]) {
        if (deep) { await page.click(q('retry')); await settle(page); await page.evaluate(() => window.scrollTo({ top: scrollY + document.querySelector('#qq-5').getBoundingClientRect().top - 60, behavior: 'instant' })); await stillScroll(page); }
        await page.click('#qz-bar ' + q('finish')); await done(page); await frames(page);
        const r = await page.evaluate(async (d) => { const S = (s) => [...document.querySelectorAll(s)], keep = { cards: S('#qz-run > section'), words: S('#qz-run > section > .prose-la'), labels: S('#qz-run .kw > p:first-child'), head: S('#main .hd') }, bar = document.getElementById('qz-bar').getBoundingClientRect().bottom, one = keep.cards.find((c) => c.getBoundingClientRect().bottom > bar + 40), y = one.getBoundingClientRect().top, y0 = scrollY;
          document.querySelector('#qz-bar [data-qz="finish"]').click(); await new Promise((f) => requestAnimationFrame(() => setTimeout(() => setTimeout(f)))); while (!document.getElementById('qz-state')) await new Promise((f) => setTimeout(f, 5)); const wait = S('#qz-run .tex-wait').filter((e) => { const b = e.getBoundingClientRect(); return b.height && b.top < innerHeight && b.bottom > 0; }).length; await new Promise((f) => setTimeout(f, 700));
          return { kept: Object.entries(keep).filter(([, l]) => !l.length || !l.every((e) => e.isConnected)).map(([k]) => k), wait, dy: Math.round(one.getBoundingClientRect().top - y), sc: scrollY - y0, open: S('#qz-run details:not([open])').length, marks: S('#qz-run .kw-res').length, id: one.id }; }, deep);
        if (r.kept.length || r.wait || r.open || r.marks < 12) bad(tag + ': the questions should stay, with their marks and answers in them ' + JSON.stringify(r)); if (deep ? Math.abs(r.dy) > 1.5 : r.sc) bad(tag + (deep ? ': the question being read should stay where it is ' : ': at the top the page should not scroll ') + JSON.stringify(r)); await settle(page);
      }
      for (const e of page.errors.splice(0)) bad(tag + ': ' + e); await ctx.close();
    }));

    // A press during the page's cross-fade (held for 3 s here): it ends the fade and counts, on a link, a button and an answer; and without one the fade goes on
    {
      const { ctx, page } = await newPage(browser, { width: 1280, height: 800 }, { dark: true }); await page.goto(BASE + '#/quizzes'); await settle(page); await page.addStyleTag({ content: '::view-transition-old(root), ::view-transition-new(root) { animation-duration: 3s !important; }' });
      const to = async (h) => { await page.evaluate((x) => { location.hash = x; }, h); await page.waitForFunction((x) => document.querySelector('#main').dataset.route === x, h); await page.waitForTimeout(250); return page.evaluate(() => document.documentElement.classList.contains('vt')); }, over = () => page.evaluate(() => document.documentElement.classList.contains('vt')), hit = async (sel) => { const b = await page.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, sel); await page.mouse.click(...b); await page.waitForTimeout(250); };
      const f1 = await to('#/m5'); await hit('#main [data-action="toggle-done"]'); const b1 = { fading: f1, over: !(await over()), did: await page.$eval('#main [data-action="toggle-done"]', (b) => b.getAttribute('aria-pressed')) }; if (!b1.fading || !b1.over || b1.did !== 'true') bad('a press on a button during the page\'s fade should end it and count ' + JSON.stringify(b1));
      const f2 = await to('#/quizzes'); await hit('#sidebar a[href="#/m3"]'); await page.waitForFunction(() => document.querySelector('#main').dataset.route === '#/m3', null, { timeout: 5000 }).catch(() => bad('a press on a link during the page\'s fade should lead there')); if (!f2) bad('the page change should fade');
      await page.waitForFunction(() => !document.documentElement.classList.contains('vt'), null, { timeout: 8000 }); const f3 = await to('#/quizzes/14'); await page.evaluate(() => document.querySelector('#main details > summary').scrollIntoView({ block: 'center', behavior: 'instant' })); await hit('#main details > summary'); if (!f3 || !(await page.$eval('#main details', (d) => d.open))) bad('a press on an answer during the page\'s fade should open it');
      for (const e of page.errors.splice(0)) bad('a press during the fade: ' + e); await ctx.close();
    }

    // The lab's picture turns from the matrix it shows to the next one (many pictures on the way), t glides; typed entries show at once; with reduced motion each is one step
    for (const reduce of [false, true]) {
      const { ctx, page } = await newPage(browser, { width: 1280, height: 800 }, { dark: true, reduce }); await page.goto(BASE + '#/lab/transform'); await settle(page);
      const film = (f) => page.evaluate(async (g) => { const cv = document.querySelector('#tf-canvas'), seen = [], pic = () => { const s = cv.toDataURL(); if (seen.at(-1) !== s) seen.push(s); }; pic(); (0, eval)('(' + g + ')')(); const t = performance.now(); while (performance.now() - t < 750) { await new Promise((r) => requestAnimationFrame(r)); pic(); } return seen.length - 1; }, String(f));
      const n = [await film(() => document.querySelector('[data-p="rotation"]').click()), await film(() => document.querySelector('[data-p="singular"]').click()), await film(() => document.querySelector('[data-tf="t0"]').click())], typed = await film(() => { const c = document.querySelector('.cell'); document.querySelector('[data-tf="t1"]').click; c.value = '3'; c.dispatchEvent(new Event('input', { bubbles: true })); });
      if (reduce ? n.some((v) => v !== 1) : n.some((v) => v < 6) || typed > 1) bad('the lab\'s picture' + (reduce ? ' with reduced motion' : '') + ': pictures drawn on the way ' + n.join(', ') + ', after a typed entry ' + typed); await ctx.close();
    }

    // At a phone's speed (4 times slower) a press shows within two frames, before the work it asks for
    {
      const { ctx, page } = await newPage(browser, { width: 390, height: 844 }, { dark: true, mobile: true }), cdp = await ctx.newCDPSession(page), slow = (rate) => cdp.send('Emulation.setCPUThrottlingRate', { rate });
      const quick = async (what, r, prep, sel) => { await slow(1); await page.goto(BASE + r); await settle(page); if (prep) await prep(page); await page.evaluate((s) => document.querySelector(s).scrollIntoView({ block: 'center', behavior: 'instant' }), sel); await stillScroll(page); await slow(4);
        const x = await page.evaluate(async (s) => { const b = document.querySelector(s), old = new Set(document.getAnimations()), was = b.outerHTML, t = performance.now(); b.click(); const took = performance.now() - t; await new Promise((f) => requestAnimationFrame(f)); return { took: Math.round(took), at: Math.round(performance.now() - t), shows: b.classList.contains('is-busy') || b.outerHTML !== was || document.getAnimations().some((a) => !old.has(a)) }; }, sel); if (!x.shows || x.took > 70) bad('at a phone\'s speed, ' + what + ' should show in the next frame ' + JSON.stringify(x)); await slow(1); await settle(page).catch(() => {}); await page.waitForTimeout(500); };
      await quick('New quiz', '#/quizzes', (p) => p.click(q('tpl', 'review')), q('new')); await quick('Finish', '#/quizzes', async (p) => { await toQuiz('like:12')(p); await p.click('#qz-bar ' + q('finish')); await done(p); }, '#qz-bar ' + q('finish')); await quick('a new problem', '#/m5', null, '[data-action="new-problem"]'); await quick('Expand all', '#/m5', null, '[data-action="expand-all"]'); await quick('a template', '#/quizzes', null, q('tpl', 'tf')); await quick('the theme', '#/m5', async (p) => { await p.click('#menu-btn'); await p.waitForTimeout(400); }, '#sidebar [data-action="theme"]');
      for (const e of page.errors.splice(0)) bad('at a phone\'s speed: ' + e); await ctx.close();
    }
  }

  console.log('Japanese names beside the titles: every page and section has its own (LA.JA), whole, beside the title or at the edge of a line of its own; a tap (a 44 px target on a phone; Enter or Space on a keyboard) shows each reading by its kanji, clear of everything around it, and moves nothing; a second press takes it away; a turned screen, a page change, reduced motion, print; the search by name and by reading, and typing with Japanese input');
  {
    // Every title on the page with its name, against LA.JA: the words, the readings (hidden or shown), where the name stands, and where each reading does
    const NAMES = (shown) => { const R = LA.ROUTE.parse(location.hash), kept = LA.UI.store.last, h1Key = { home: LA.HOME.headline(LA.HOME.today(), LA.UI.store.dates).ja, map: 'map', module: R.id, lab: 'lab-' + R.id, exam: 'exam', missing: 'missing', quizzes: R.sub === 'run' ? (/^Christmas exam/.test(document.querySelector('#main h1').textContent) ? 'exam' : 'quizzes') : 'quizzes' }[R.page];
      const out = { keys: [], bad: [], n: 0, alone: 0, low: 0 }, say = (k, w, d) => out.bad.push(k + ' ' + w + (d ? ' ' + JSON.stringify(d) : '')), r1 = (r) => [r.left, r.top, r.right, r.bottom].map((v) => Math.round(v * 10) / 10);
      for (const h of document.querySelectorAll('#main h1, #main .sec-h, #main .hm-h')) {
        const sec = h.closest('section'), key = h.tagName === 'H1' ? h1Key : sec && sec.id === 'hm-last' && !(kept && LA.HOME.place(kept.href)) ? 'hm-first' : sec && sec.id === 'hm-asked' && sec.querySelector('.hm-fill') ? 'hm-ready' : sec ? sec.id : '', want = LA.JA.parts(key), all = h.querySelectorAll('.jn'), b = all[0];
        if (all.length !== (want.length ? 1 : 0)) { say(key, 'has ' + all.length + ' names'); continue; } if (!b) continue;
        out.keys.push(key); out.n++;
        const rts = [...b.querySelectorAll('.jt')], text = [...b.childNodes].map((n) => (n.nodeType === 1 ? n.firstChild.data : n.data)).join(''), cs = getComputedStyle(b), r = b.getBoundingClientRect(), size = parseFloat(cs.fontSize);
        if (text !== LA.JA.name(key) || rts.map((e) => e.textContent).join() !== want.filter((p) => p[1]).map((p) => p[1]).join() || b.lang !== 'ja' || b.type !== 'button' || b.getAttribute('aria-pressed') !== String(shown)) say(key, 'reads ' + b.textContent);
        // the title's last letter: the name beside it, or at the left edge of the next line
        const tx = h.querySelector('.sec-t') || h, w = document.createTreeWalker(tx, NodeFilter.SHOW_TEXT, (n) => (n.parentElement.closest('.jn, .jn-gap') ? 2 : 1)); let last = null; for (let t; (t = w.nextNode());) if (t.data.trim()) last = t;
        const rg = document.createRange(); rg.setStart(last, last.data.trimEnd().length - 1); rg.setEnd(last, last.data.trimEnd().length); const q = rg.getBoundingClientRect(), box = b.parentElement.getBoundingClientRect(), inline = r.top > q.top - 2 && r.bottom < q.bottom + 2 && r.left - q.right > 4 && r.left - q.right < 14, own = r.top > q.bottom - 6 && Math.abs(r.left - box.left) < 1;
        if (!inline && !own) say(key, 'stands neither beside its title nor at the edge of a line of its own', { name: r1(r), letter: r1(q), box: r1(box) }); if (own) out.alone++;
        if (Math.abs(r.height - size) > 1.5 || r.right > innerWidth - 8 || r.left < 8) say(key, 'does not stand whole on one line of the page', { name: r1(r), size }); if (size < 13) say(key, 'is only ' + size + ' px');
        let prev = null; if (b.classList.contains('is-low')) out.low++;
        rts.forEach((e) => { const c = getComputedStyle(e), t = e.getBoundingClientRect(), k = e.parentElement.getBoundingClientRect(), vis = c.visibility === 'visible' && +c.opacity === 1 && c.clipPath === 'inset(0px)';
          if (shown ? !vis : c.visibility !== 'hidden' || +c.opacity !== 0) say(key, e.textContent + ' is ' + c.visibility + ', opacity ' + c.opacity + ', ' + c.clipPath); if (!shown) return;
          if (parseFloat(c.fontSize) < 10) say(key, e.textContent + ' is only ' + c.fontSize);
          const mid = Math.abs((t.left + t.right - k.left - k.right) / 2) < 1, start = Math.abs(t.left - k.left) < 1, above = t.bottom <= k.top + 0.5 && k.top - t.bottom < 4, below = t.top >= k.bottom - 0.5 && t.top - k.bottom < 4;
          if (!(mid || start) || !(above || (below && b.classList.contains('is-low'))) || t.left < 4 || t.right > innerWidth - 4) say(key, e.textContent + ' stands away from its kanji or off the page', { reading: r1(t), kanji: r1(k) });
          if (prev && t.left - prev.right < 2) say(key, 'its readings touch', { before: r1(prev), after: r1(t) }); prev = t; });
      }
      return out; };
    // Every other box on the page, to see that a reading moves nothing
    const BOXES = () => [document.documentElement.scrollHeight, ...[...document.querySelectorAll('#main *, #topbar, #sidebar')].filter((e) => !e.closest('.jt, .katex')).flatMap((e) => { const r = e.getBoundingClientRect(); return [r.left, r.top + scrollY, r.width, r.height]; })];
    // The picture with the readings against the one without: each reading is drawn, and where it is drawn (1 px more all round) there is nothing but the page's own colour
    const FLAT = '#mod-glow, #sky, .sky, .hz { display: none !important; } .no-jt .jt { visibility: hidden !important; }';
    const CLEAR = async ([off, on]) => { const px = async (s) => { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0); return g; };
      const a = await px(off), b = await px(on), z = a.canvas.width / innerWidth, t = document.createElement('i'), out = []; t.style.background = 'var(--page)'; document.body.append(t); const page = getComputedStyle(t).backgroundColor.match(/\d+/g).map(Number); t.remove();
      document.querySelectorAll('#main .jt').forEach((e) => { if (!e.parentElement.offsetWidth) return; /* 夜光雲, in light mode */ const r = e.getBoundingClientRect(), x = Math.floor((r.left - 2) * z), y = Math.floor((r.top + scrollY - 2) * z), w = Math.ceil((r.width + 4) * z), h = Math.ceil((r.height + 4) * z), p = a.getImageData(x, y, w, h).data, q = b.getImageData(x, y, w, h).data; let ink = 0, hit = 0;
        const is = (X, Y) => { if (X < 0 || Y < 0 || X >= w || Y >= h) return false; const i = (Y * w + X) * 4; return Math.abs(p[i] - q[i]) + Math.abs(p[i + 1] - q[i + 1]) + Math.abs(p[i + 2] - q[i + 2]) > 60; };
        for (let Y = 0; Y < h; Y++) for (let X = 0; X < w; X++) { if (is(X, Y)) ink++; const i = (Y * w + X) * 4; if (Math.abs(p[i] - page[0]) + Math.abs(p[i + 1] - page[1]) + Math.abs(p[i + 2] - page[2]) > 40 && (is(X, Y) || is(X - 1, Y) || is(X + 1, Y) || is(X, Y - 1) || is(X, Y + 1))) hit++; }
        if (ink < 25 || hit) out.push(e.textContent + ' over ' + e.parentElement.firstChild.data + ': ' + ink + ' px of ink, ' + hit + ' on something else'); });
      return out; };
    const rested = (page) => page.waitForFunction(() => !document.getAnimations().some((a) => a.playState === 'running')); // the page has faded in, the bars and the names are where they go
    const press = (page, on) => page.evaluate((on) => document.querySelectorAll('#main .jn').forEach((b) => { if ((b.getAttribute('aria-pressed') === 'true') !== on) b.click(); }), on);
    const pair = async (page) => { await page.evaluate(() => { document.activeElement.blur(); document.documentElement.classList.add('no-jt'); }); const off = (await page.screenshot({ fullPage: true })).toString('base64'); await page.evaluate(() => document.documentElement.classList.remove('no-jt')); const on = (await page.screenshot({ fullPage: true })).toString('base64'); return page.evaluate(CLEAR, [off, on]); };
    const clear = async (page, at) => { let l = await pair(page); if (l.length) { await page.waitForTimeout(300); l = await pair(page); } for (const x of l.slice(0, 6)) bad(at + ': ' + x); }; // twice: on a busy machine a part of a long picture may not be drawn yet
    const PAGES = ['#/', '#/map', '#/m1', '#/m2', '#/m3', '#/m4', '#/m5', '#/m6', '#/m7', '#/m8', '#/m9', '#/lab/transform', '#/lab/rref', '#/lab/det', '#/exam', '#/quizzes', '#/quizzes/17', '#/nowhere', '#/'], seen = new Set(), count = { names: 0, alone: 0, low: 0 };
    await Promise.all([[1280, 800, true, false], [820, 1180, false, false], [390, 844, true, false], [360, 780, false, true]].map(async ([w, h, dark, reduce]) => {
      const { ctx, page } = await newPage(browser, { width: w, height: h }, { dark, reduce, mobile: w < 800 }), tag = w + (dark ? ' dark' : '') + (reduce ? ', reduced motion' : '');
      for (const [pi, p] of PAGES.entries()) {
        const at = p + ' names at ' + tag; if (pi === PAGES.length - 1) await page.evaluate(() => LA.UI.log('names', [['m5.det3', 1, 1]])); // the home screen again, with some practice behind it
        await page.goto(BASE + p); await settle(page); await done(page); await page.evaluate(() => document.fonts.ready); await rested(page);
        const rest = await page.evaluate(NAMES, false); for (const x of rest.bad) bad(at + ': ' + x); if (!rest.n) bad(at + ': no name at all'); rest.keys.forEach((k) => seen.add(k)); count.names += rest.n; count.alone += rest.alone;
        if (w < 800) for (const x of await page.evaluate(() => [...document.querySelectorAll('#main .jn')].filter((b) => b.offsetWidth).map((b) => { b.scrollIntoView({ block: 'center', behavior: 'instant' }); const r = b.getBoundingClientRect(), x = (r.left + r.right) / 2, y = (r.top + r.bottom) / 2, far = (i, j) => { let k = 0; for (; k < 60; k++) { const e = document.elementFromPoint(x + i * k, y + j * k); if (!e || e.closest('.jn') !== b) break; } return k; }, wide = far(-1, 0) + far(1, 0), high = far(0, -1) + far(0, 1); return wide < 43 || high < 43 ? b.textContent + ' ' + wide + ' × ' + high : ''; }).filter(Boolean))) bad(at + ': a finger has too little to press: ' + x);
        await contrast(page, at, '#main'); await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' })); await page.waitForFunction(() => scrollY === 0 && !document.documentElement.classList.contains('bar-away')); await rested(page);
        const was = await page.evaluate(BOXES); await press(page, true);
        if (reduce) { const now = await page.evaluate(NAMES, true); for (const x of now.bad.slice(0, 4)) bad(at + ': not there at once: ' + x); if (await page.evaluate(() => document.getAnimations().some((a) => a.effect.target.closest('.jn')))) bad(at + ': something moves'); }
        await rested(page); const s = await page.evaluate(NAMES, true); for (const x of s.bad) bad(at + ', pressed: ' + x); count.low += s.low;
        const now = await page.evaluate(BOXES), off = now.findIndex((v, i) => Math.abs(v - was[i]) > 0.01); if (now.length !== was.length || off >= 0) bad(at + ': a reading moved something (' + (off < 0 ? was.length + ' boxes, then ' + now.length : 'box ' + Math.floor((off - 1) / 4) + ': ' + was[off] + ' then ' + now[off]) + ')');
        await contrast(page, at + ', pressed', '#main'); const flat = await page.addStyleTag({ content: FLAT }); await clear(page, at); await flat.evaluate((e) => e.remove());
        await press(page, false); await rested(page); const back = await page.evaluate(NAMES, false); for (const x of back.bad.slice(0, 4)) bad(at + ', pressed again: ' + x);
        await audit(page, at);
      }
      { // the keyboard, the motion, a turned phone, a page change, print
        await page.goto(BASE + '#/m6'); await settle(page); await page.focus('h1 .jn'); await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Tab'); const on = () => page.$eval('h1 .jn', (b) => [document.activeElement === b, b.getAttribute('aria-pressed'), parseFloat(getComputedStyle(b).outlineWidth), getComputedStyle(b).outlineStyle].join());
        const k = [await on()]; await page.keyboard.press('Enter'); k.push(await on()); await page.keyboard.press('Space'); k.push(await on()); if (k.join(' ') !== 'true,false,2,solid true,true,2,solid true,false,2,solid') bad(tag + ': Tab, Enter and Space on a name: ' + k.join(' '));
        await page.waitForTimeout(250); const mid = await page.evaluate(() => new Promise((res) => { const b = document.querySelector('h1 .jn'), rt = b.querySelector('.jt'); b.click(); requestAnimationFrame(() => { const l = document.getAnimations().filter((a) => a.effect.target.closest('.jn')); l.forEach((a) => { a.pause(); a.currentTime = 120; }); const c = getComputedStyle(rt), cut = c.clipPath;
          res({ n: l.length, props: [...new Set(l.map((a) => a.transitionProperty))].sort().join(), ms: Math.max(0, ...l.map((a) => a.effect.getComputedTiming().endTime)), cut, vis: c.visibility }); l.forEach((a) => a.play()); }); }));
        if (reduce ? mid.n : !/^(clip-path|color|opacity|visibility|,)+$/.test(mid.props) || !/clip-path/.test(mid.props) || mid.ms > 350 || !/^inset\(0px [\d.]+% 0px 0px\)$/.test(mid.cut) || mid.vis !== 'visible') bad(tag + ': the reading should come in from left to right within 0.35 s ' + JSON.stringify(mid));
        await page.waitForTimeout(80); await page.evaluate(() => document.querySelector('h1 .jn').click()); await rested(page); const gone = await page.evaluate(NAMES, false); if (gone.bad.length) bad(tag + ': pressed again half way, the reading should go: ' + gone.bad[0]);
        if (w === 390) for (const p of ['#/m6', '#/lab/det', '#/quizzes/17']) { await page.goto(BASE + p); await settle(page); await done(page); await press(page, true); await page.setViewportSize({ width: 844, height: 390 }); await page.waitForTimeout(900); let t = await page.evaluate(NAMES, true); for (const x of t.bad) bad(p + ' turned to 844 with the readings shown: ' + x); await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(900); t = await page.evaluate(NAMES, true); for (const x of t.bad) bad(p + ' turned back to 390: ' + x); }
        await page.goto(BASE + '#/m5'); await settle(page); await press(page, true); await page.evaluate(() => { location.hash = '#/m3'; }); await settle(page); await page.evaluate(() => { location.hash = '#/m5'; }); await settle(page); const next = await page.evaluate(NAMES, false); if (next.bad.length) bad(tag + ': a new page starts with its readings hidden: ' + next.bad[0]);
        await page.emulateMedia({ media: 'print' }); const pr = await page.evaluate(() => { const b = document.querySelector('h1 .jn'), c = getComputedStyle(b); return { c: c.color, v: c.visibility, dots: getComputedStyle(b, '::before').display, w: b.offsetWidth }; }); if (pr.c !== 'rgb(63, 63, 70)' || pr.v !== 'visible' || pr.dots !== 'none' || pr.w < 40) bad(tag + ': on paper the name is dark, without its dotted line ' + JSON.stringify(pr));
        await page.emulateMedia({ media: null });
      }
      if (w === 1280) { // a quiz of its own, and the search: by the name, by its reading, and while a word is still being typed with Japanese input
        for (const [t, want] of [['xmas', '模擬試験'], ['mixed', '小テスト']]) { await page.goto(BASE + '#/quizzes'); await settle(page); await page.click('[data-qz="tpl"][data-v="' + t + '"]'); await done(page); await page.click('[data-qz="new"]'); await page.waitForFunction(() => location.hash === '#/quizzes/run'); await settle(page); const r = await page.evaluate(NAMES, false), got = await page.$eval('h1 .jn', (b) => [...b.childNodes].map((n) => (n.nodeType === 1 ? n.firstChild.data : n.data)).join('')); if (r.bad.length || got !== want) bad('a new quiz (' + t + ') is called ' + got + ' ' + r.bad.join('; ')); }
        await page.goto(BASE + '#/'); await settle(page); const cdp = await ctx.newCDPSession(page), list = () => page.evaluate(() => ({ q: (document.querySelector('#ov-q') || {}).value, at: location.hash, open: !!document.querySelector('#ov-results:not([hidden])'), first: (document.querySelector('.ov-opt-t') || {}).innerHTML || '', n: document.querySelectorAll('.ov-opt').length }));
        await page.focus('#ov-q'); const compose = async (t) => { await cdp.send('Input.imeSetComposition', { text: t, selectionStart: t.length, selectionEnd: t.length }); await page.waitForTimeout(60); return list(); };
        const half = await compose('ぎょうれt'), whole = await compose('ぎょうれつしき'); if (!half.n || !/Determinants <span class="ov-opt-j" lang="ja">行列式<\/span>/.test(whole.first)) bad('the search while a word is being typed: ' + JSON.stringify([half, whole]));
        for (const key of ['Enter', 'ArrowDown', 'Escape']) for (const how of [{ isComposing: true }, { keyCode: 229 }]) await page.evaluate(([key, how]) => { const q = document.querySelector('#ov-q'); if (q) q.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...how })); }, [key, how]);
        const still = await list(); if (still.at !== '#/' || !still.open || still.q !== 'ぎょうれつしき') { bad('the keys that choose a word in Japanese input should not open, move or clear the results ' + JSON.stringify(still)); await page.goto(BASE + '#/'); await settle(page); await page.focus('#ov-q'); }
        await cdp.send('Input.insertText', { text: '行列式' }); await page.waitForTimeout(60); const name = await list(); if (name.q !== '行列式' || !/^Determinants <span class="ov-opt-j" lang="ja"><mark>行列式<\/mark><\/span>$/.test(name.first)) bad('the search by a Japanese name: ' + JSON.stringify(name));
        await contrast(page, 'the search results with Japanese names', '.ov-top'); await page.keyboard.press('Enter'); await settle(page); if ((await page.evaluate(() => location.hash)) !== '#/m5') bad('Enter on 行列式 should open Module 5');
      }
      for (const e of page.errors.splice(0)) bad(tag + ' names: ' + e);
      await ctx.close();
    }));
    const inApp = await (async () => { const { ctx, page } = await newPage(browser, { width: 1280, height: 800 }); await page.goto(BASE + '#/'); await settle(page); const k = await page.evaluate(() => Object.keys(LA.JA.names)); await ctx.close(); return k; })();
    for (const k of inApp) if (!seen.has(k) && !['xmas', 'final', 'home'].includes(k)) bad('the Japanese name of ' + k + ' is on no page');
    console.log('  ' + count.names + ' names looked at, ' + count.alone + ' on a line of their own, ' + count.low + ' with the reading below'); if (count.alone < 8 || count.low < 3) bad('the names should have been seen on lines of their own, and with the reading below');
  }

  console.log('One colour on every page: ultramarine in light mode, a light blue in dark (the number badges, the open tabs, the section icons, links, the focus ring), the page\'s colour and light mode\'s faint glow behind the title; the dark bars in the page\'s colour; dark mode\'s blue never the ink of light mode; AA contrast in light and dark; a change of page keeps the colours; print without tint or glow');
  {
    const MODIDS = ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8', 'm9'];
    const ROUTES18 = ['#/', '#/map', ...MODIDS.map((m) => '#/' + m), '#/quizzes', '#/exam', '#/lab/det', '#/lab/transform', '#/nope'];
    const WANT = { light: { ac: [46, 74, 209, 1], page: [248, 249, 253, 1], glow: [46, 74, 209] }, dark: { ac: [126, 183, 255, 1], page: [9, 13, 22, 1], glow: [46, 74, 209] } };
    // the old accents (indigo, until 22 Dec 2026, and aqua, that morning) are gone from the page: its classes and its values
    { const old = /indigo|violet|aqua|8CEAEF|140, ?234, ?239|140 234 239|#(4F46E5|4338CA|818CF8|A5B4FC|6366F1|3730A3)|79, ?70, ?229|129, ?140, ?248|67 56 202|165 180 252|99 102 241/i.exec(readFileSync(join(ROOT, 'index.html'), 'utf8')); if (old) bad('the old accent is still in the page: ' + old[0]); }
    // What a page shows, read in it: the colours of the accent's places, the page, the glow and the bars, and the contrast of every pairing
    // against the backgrounds as they are drawn (the chip tab's pill, a ::before, included; the heading's texts over the glow at its strongest)
    const COLOURS = () => {
      const parse = (s) => {
        s = String(s || '').trim();
        const h = /^#([0-9a-f]{6})$/i.exec(s); if (h) return [0, 2, 4].map((i) => parseInt(h[1].slice(i, i + 2), 16)).concat(1);
        const m = /rgba?\(([^)]+)\)/.exec(s); if (!m) return null; const p = m[1].split(/[\s,\/]+/).filter(Boolean).map(Number); return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1];
      };
      const over = (top, bot) => { const a = top[3]; return [0, 1, 2].map((i) => top[i] * a + bot[i] * (1 - a)).concat(1); };
      const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
      const ratio = (a, b) => { const x = lum(a), y = lum(b); return +((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)).toFixed(2); };
      const chain = (el, stop) => { const c = []; for (let e = el; e && e.nodeType === 1 && e !== stop; e = e.parentElement) c.unshift(e); return c; };
      const bgOf = (el, base, stop) => { let bg = base || [255, 255, 255, 1]; for (const e of chain(el, stop)) { const c = parse(getComputedStyle(e).backgroundColor); if (c && c[3] > 0) bg = over(c, bg); } return bg; };
      const html = getComputedStyle(document.documentElement), q = (s) => document.querySelector(s), col = (el, p = 'color') => parse(getComputedStyle(el)[p]);
      const page = parse(getComputedStyle(document.body).backgroundColor), glowEl = q('#mod-glow'), glow = col(glowEl);
      const r = { ac: parse(html.getPropertyValue('--ac')), page, bg: parse(html.getPropertyValue('--bg')), glow,
        fgStrong: parse(html.getPropertyValue('--fg-strong')), inset: parse(html.getPropertyValue('--inset-bg')), line: parse(html.getPropertyValue('--line')), accentInk: parse(html.getPropertyValue('--accent-ink')),
        card: parse(html.getPropertyValue('--card')), bar: parse('rgb(' + html.getPropertyValue('--bar-rgb').trim().replace(/\s+/g, ' ').split(/[ ,]+/).join(', ') + ')'), pairs: {}, places: {} };
      const ic = q('#main .sec-h .icon-chip');
      if (ic) r.places.icon = { color: col(ic), bg: col(ic, 'backgroundColor'), edge: col(ic, 'borderTopColor'), ratio: ratio(col(ic), bgOf(ic)) };
      for (const sel of ['.core-n', '.num-chip']) { const b = q('#main ' + sel); if (b) r.places[sel] = { color: col(b), ratio: ratio(col(b), bgOf(b)) }; }
      for (const tab of document.querySelectorAll('#main .chiptab[aria-selected="true"]')) {
        if (!tab.getClientRects().length) continue;
        const pill = parse(getComputedStyle(tab, '::before').backgroundColor), n = tab.querySelector('.chiptab-n');
        const where = tab.closest('.bigview') ? 'big view tab' : 'question type tab';
        r.places[where] = { color: col(tab), pill, ratio: ratio(col(tab), over(pill, bgOf(tab))), n: col(n, 'backgroundColor'), nRatio: ratio(col(n), bgOf(n)) };
      }
      r.hasCore = !!q('#main #core'); r.hasTypes = !!q('#main [data-tview]');
      const go = q('#main .core-go'); if (go) r.places.link = { color: col(go) };
      const card = [...document.querySelectorAll('#main .glass')].find((e) => e.getClientRects().length); if (card) r.places.card = { bg: col(card, 'backgroundColor'), want: parse(getComputedStyle(document.documentElement).getPropertyValue(card.matches('.bv-box') ? '--raised' : '--card')) }; // the big view's box is a level up
      const sn = q('.secnav'); if (sn) r.places.secnav = { bg: col(sn, 'backgroundColor') };
      r.sidebar = col(q('#sidebar'), 'backgroundColor');
      // dark mode's blue can't be read on white: in light mode no text, icon or edge that shows is in it (a soft fill may be)
      const isPale = (c) => !!c && c[3] > 0 && Math.abs(c[0] - 126) + Math.abs(c[1] - 183) + Math.abs(c[2] - 255) < 12;
      r.pale = document.documentElement.classList.contains('dark') ? [] : [...document.querySelectorAll('body *')].filter((e) => { if (!e.getClientRects().length) return false; const cs = getComputedStyle(e);
        return isPale(parse(cs.color)) || (parseFloat(cs.borderTopWidth) > 0 && isPale(parse(cs.borderTopColor))) || (cs.outlineStyle !== 'none' && isPale(parse(cs.outlineColor))); }).map((e) => e.tagName + '.' + String(e.className.baseVal ?? e.className).slice(0, 40));
      { const b = [...document.querySelectorAll('#main button, #main a')].find((e) => e.offsetWidth) || q('#sidebar a'), o = document.activeElement; b.focus({ focusVisible: true, preventScroll: true }); r.ring = parse(getComputedStyle(b).outlineColor); if (o && o.focus) o.focus({ preventScroll: true }); else b.blur(); }
      const tb = q('#topbar'); if (tb && tb.getClientRects().length) r.places.topbar = { bg: col(tb, 'backgroundColor') };
      // the glow: from the top of the page to before the section nav (the first thing after the title), behind the title
      const g = glowEl.getBoundingClientRect(), h1 = q('#main h1'), head = q('#main .mhead') || (h1 && h1.closest('header'));
      r.glowBox = { top: Math.round(g.top + scrollY), bottom: Math.round(g.bottom + scrollY), h1Top: h1 ? Math.round(h1.getBoundingClientRect().top + scrollY) : null,
        navTop: sn ? Math.round(sn.getBoundingClientRect().top + scrollY) : null, firstCard: card ? Math.round(card.getBoundingClientRect().top + scrollY) : null };
      // every text of the title's header against the glow at its strongest, over the page's tint
      if (head && glow) {
        const low = [], peak = over(glow, page);
        const walk = document.createTreeWalker(head, NodeFilter.SHOW_TEXT);
        for (let t = walk.nextNode(); t; t = walk.nextNode()) {
          const el = t.parentElement; if (!t.nodeValue.trim() || !el.getClientRects().length || el.closest('.katex-mathml')) continue;
          const cs = getComputedStyle(el), size = parseFloat(cs.fontSize), need = size >= 24 || (size >= 18.66 && +cs.fontWeight >= 700) ? 3 : 4.5;
          const got = ratio(parse(cs.color), bgOf(el, peak, head.parentElement));
          if (got < need) low.push(got + ':1 "' + t.nodeValue.trim().slice(0, 30) + '"');
        }
        r.headLow = low;
      }
      return r;
    };
    const key = (c) => (c ? c.slice(0, 3).map(Math.round).join(',') + (c[3] < 1 ? '/' + c[3].toFixed(2) : '') : 'none');
    const same = (a, b, tol = 1) => !!a && !!b && a.every((v, i) => Math.abs(v - b[i]) <= (i === 3 ? 0.01 : tol));
    const dist = (a, b) => Math.max(...[0, 1, 2].map((i) => Math.abs(a[i] - b[i])));
    for (const [w, h] of [[1440, 900], [390, 844]]) for (const dark of [false, true]) {
      const tag = w + (dark ? ' dark' : ' light'), want = WANT[dark ? 'dark' : 'light'], seen = new Set();
      const { ctx, page } = await newPage(browser, { width: w, height: h }, { dark, mobile: w < 800 });
      for (const route of ROUTES18) {
        await page.goto(BASE + route); await settle(page);
        const isMod = /^#\/m\d$/.test(route);
        // on a module page the big view open too (its open tab), on the first card of the first grid
        if (isMod) { await page.evaluate(() => { const b = document.querySelector('#main [data-cards] .ccard-btn'); if (b) b.click(); }); await page.waitForTimeout(450); }
        const c = await page.evaluate(COLOURS), t = tag + ' ' + route;
        seen.add(key(c.ac) + ' ' + key(c.page) + ' ' + key(c.glow));
        if (!same(c.ac, want.ac)) bad(t + ': the accent should be ' + key(want.ac) + ', not ' + key(c.ac));
        if (!same(c.page, want.page)) bad(t + ': the page should be ' + key(want.page) + ', not ' + key(c.page));
        if (!dark && (!c.glow || !same(c.glow.slice(0, 3), want.glow) || c.glow[3] < 0.05 || c.glow[3] > 0.2)) bad(t + ': the glow should be a faint wash of ultramarine, it is ' + key(c.glow));
        // the accent on the section icons, and on a module page the number badges and the open tabs (and their number)
        const places = (c.places.icon ? ['icon'] : []).concat(isMod ? ['big view tab'] : [], c.hasCore ? ['.core-n'] : [], c.hasTypes ? ['.num-chip', 'question type tab'] : []);
        if (isMod && !c.places.icon) bad(t + ': no section icon to check');
        for (const k of places) {
          const pl = c.places[k];
          if (!pl) { bad(t + ': no ' + k + ' to check'); continue; }
          if (!same(pl.color, c.ac)) bad(t + ': the ' + k + ' should be in the accent ' + key(c.ac) + ', not ' + key(pl.color));
          if (pl.ratio < 4.5) bad(t + ': the ' + k + ' reads at ' + pl.ratio + ':1 (4.5 needed)');
          if (pl.n && (!same(pl.n, c.ac) || pl.nRatio < 4.5)) bad(t + ': the open tab\'s number should be on the accent at 4.5:1 or more ' + JSON.stringify(pl));
        }
        // light: a faint tint, not a coloured page. Dark: the page is the background itself, and every bar takes the same colour
        const d = dist(c.page, c.bg);
        if (dark ? d !== 0 || !same(c.bar, c.page) || !same(c.sidebar, c.page) : !(d >= 2 && d <= 12)) bad(t + ': the page is ' + key(c.page) + ', the background ' + key(c.bg) + ', the bars ' + key(c.bar) + ', the sidebar ' + key(c.sidebar));
        if (c.pale.length) bad(t + ': dark mode\'s blue is a text, an icon, an edge or an outline in light mode: ' + c.pale.slice(0, 3).join(', '));
        if (!same(c.ring, want.ac)) bad(t + ': the focus ring should be in the accent, it is ' + key(c.ring));
        if (c.places.card && !same(c.places.card.bg, c.places.card.want)) bad(t + ': a card should stay ' + key(c.places.card.want) + ', it is ' + key(c.places.card.bg));
        if (c.places.secnav && !same(c.places.secnav.bg, c.bar)) bad(t + ': the section nav should stay in the bars\' colour ' + key(c.bar) + ', it is ' + key(c.places.secnav.bg));
        if (c.places.topbar && !same(c.places.topbar.bg.slice(0, 3).concat(1), c.bar)) bad(t + ': the title bar should stay in the bars\' colour, it is ' + key(c.places.topbar.bg));
        if (c.places.link && !same(c.places.link.color, c.accentInk)) bad(t + ': links should be in the accent ' + key(c.accentInk) + ', not ' + key(c.places.link.color));
        if (!same(c.accentInk, want.ac)) bad(t + ': the accent\'s ink should be ' + key(want.ac) + ', not ' + key(c.accentInk));
        // light mode's glow behind the title; on a module page gone before the section nav and the first card; the heading reads over it (dark mode's band: the sky, below)
        if (dark) continue;
        const g = c.glowBox;
        if (g.h1Top != null && !(g.h1Top < g.bottom && g.top <= g.h1Top)) bad(t + ': the glow should sit behind the title ' + JSON.stringify(g));
        if (isMod && (g.bottom > g.navTop || g.bottom > g.firstCard)) bad(t + ': the glow should end before the section nav and the first card ' + JSON.stringify(g));
        if (c.headLow && c.headLow.length) bad(t + ': text over the glow below 4.5:1: ' + c.headLow.slice(0, 4).join(', '));
      }
      if (seen.size !== 1) bad(tag + ': every page should have the same colours, found ' + [...seen].join(' | '));
      // the title bar (phones) looks the same with the glow and the tint under it
      if (w < 1024 && !dark) {
        await page.goto(BASE + '#/m5'); await settle(page);
        await page.evaluate(() => window.scrollTo(0, 60)); await page.waitForTimeout(400);
        const clip = await page.evaluate(() => { const b = document.querySelector('#topbar').getBoundingClientRect(); return { x: 0, y: 0, width: Math.round(b.width), height: Math.round(b.bottom) }; });
        const withGlow = await page.screenshot({ clip });
        await page.evaluate(() => { const st = document.documentElement.style; st.setProperty('--glow', 'transparent'); st.setProperty('--page', 'var(--bg)'); }); await page.waitForTimeout(100);
        const without = await page.screenshot({ clip });
        await page.evaluate(() => { const st = document.documentElement.style; st.removeProperty('--glow'); st.removeProperty('--page'); });
        const diff = await page.evaluate(async ([a, b]) => {
          const img = async (s) => { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode(); const cv = document.createElement('canvas'); cv.width = i.width; cv.height = i.height; const x = cv.getContext('2d'); x.drawImage(i, 0, 0); return x.getImageData(0, 0, i.width, i.height).data; };
          const p = await img(a), q = await img(b); let m = 0; for (let i = 0; i < p.length; i++) if (i % 4 !== 3) m = Math.max(m, Math.abs(p[i] - q[i])); return m;
        }, [withGlow.toString('base64'), without.toString('base64')]);
        if (diff > 1) bad(tag + ': the title bar looks different over the glow and the tint (' + diff + '/255 apart)');
        console.log('  ' + tag + ': the title bar over the glow differs by ' + diff + '/255 at most');
      }
      // a change of page keeps the colours: no glide, no transition of the page's colour, the same values all the way
      await page.goto(BASE + '#/m5'); await settle(page);
      const keep = await page.evaluate(() => new Promise((res) => {
        const out = [], t0 = performance.now(); location.hash = '#/quizzes';
        const tick = () => {
          out.push({ page: getComputedStyle(document.body).backgroundColor, glow: getComputedStyle(document.getElementById('mod-glow')).color, glide: document.documentElement.classList.contains('mod-glide'),
            trans: document.getAnimations().filter((x) => x.transitionProperty === 'background-color' && x.effect.target === document.body).length });
          if (performance.now() - t0 < 900) requestAnimationFrame(tick); else res(out);
        };
        requestAnimationFrame(tick);
      }));
      if (new Set(keep.map((x) => x.page + x.glow)).size !== 1 || keep.some((x) => x.glide || x.trans)) bad(tag + ': a change of page should keep the colours, without a glide ' + JSON.stringify(keep.slice(0, 3)));
      for (const e of page.errors.splice(0)) bad(tag + ' colours: ' + e);
      await ctx.close();
    }
    for (const [w, h] of [[360, 760], [820, 1180], [1024, 768], [1280, 800], [1920, 1080]]) {
      const { ctx, page } = await newPage(browser, { width: w, height: h }, { mobile: w < 800 });
      const room = [];
      for (const id of MODIDS) {
        await page.goto(BASE + '#/' + id); await settle(page);
        const g = (await page.evaluate(COLOURS)).glowBox;
        room.push(g.navTop - g.bottom);
        if (g.bottom > g.navTop || g.bottom > g.firstCard || !(g.h1Top < g.bottom)) bad(w + ' #/' + id + ': the glow should sit behind the title and end before the section nav ' + JSON.stringify(g));
      }
      console.log('  ' + w + ' px: the glow ends ' + Math.min(...room) + ' to ' + Math.max(...room) + ' px above the section nav');
      await ctx.close();
    }
    // a theme switch: the button shows the press at once, then the page cross-fades (once) to its other colours, which change together, the button's words with them, with no transition of their own
    {
      const { ctx, page } = await newPage(browser, { width: 1280, height: 800 }, {});
      await page.goto(BASE + '#/m5'); await settle(page);
      const th = await page.evaluate(async () => {
        const root = document.documentElement, own = document.startViewTransition, b = document.querySelector('#sidebar [data-action="theme"]'), t = performance.now(); let fades = 0; document.startViewTransition = function (f) { fades++; return own.call(document, f); };
        b.click(); const busy = b.classList.contains('is-busy'); while (!root.classList.contains('dark') && performance.now() - t < 4000) await new Promise((r) => setTimeout(r, 4));
        return { busy, words: b.querySelector('.lbl > span').textContent, fades, page: getComputedStyle(document.body).backgroundColor, trans: document.getAnimations().filter((a) => a.transitionProperty === 'background-color' && a.effect.target === document.body).length };
      });
      if (!th.busy || th.words !== 'Light mode' || th.fades !== 1 || th.trans || th.page !== 'rgb(9, 13, 22)') bad('a theme switch should show the press at once and cross-fade the page to its other colours, its own words with them ' + JSON.stringify(th));
      await settle(page);
      await ctx.close();
    }
    // Print: no tint and no glow, the accent in its light ink (dark mode or not)
    for (const dark of [false, true]) {
      const { ctx, page } = await newPage(browser, { width: 1280, height: 900 }, { dark });
      await page.goto(BASE + '#/m3'); await settle(page);
      await page.emulateMedia({ media: 'print' });
      const pr = await page.evaluate(() => ({ page: getComputedStyle(document.body).backgroundColor, glow: getComputedStyle(document.getElementById('mod-glow')).display, ac: getComputedStyle(document.querySelector('#main .core-n')).color }));
      if (pr.page !== 'rgb(255, 255, 255)' || pr.glow !== 'none' || pr.ac !== 'rgb(46, 74, 209)') bad('print' + (dark ? ' (dark)' : '') + ': no tint, no glow and the light ink, not ' + JSON.stringify(pr));
      await ctx.close();
    }
  }

  console.log('The sky (dark mode): a glow band with a sharp horizon under every title, the haze along the bottom edge and the grain over the page: text on them at 4.5:1 against its real pixels, none on the cards, the bars or the map, still while the page scrolls or fades; none in light mode (nor its room) or in print; a theme switch keeps the reading place');
  {
    const SKIES = ['#/', '#/map', '#/m1', '#/m2', '#/m3', '#/m4', '#/m5', '#/m6', '#/m7', '#/m8', '#/m9', '#/quizzes', '#/quizzes/17', '#/exam', '#/lab/det', '#/lab/transform', '#/lab/rref', '#/nope'];
    const go = async (page, route) => { await page.evaluate((r) => { location.hash = r; window.scrollTo(0, 0); }, route); await settle(page); };
    // Where the band is. The horizon's top (.hz's own top edge: the arc touches it in the middle) sits below the last line of the heading, and the
    // band ends before what follows the heading (a module's section nav, the Overview's search or canvas) and before the first card
    const GEO = () => {
      const hd = document.querySelector('#main .hd'), sky = hd && hd.querySelector('.sky'), hz = hd && hd.querySelector('.hz'); if (!sky || !hz) return { missing: true };
      const Y = (v) => Math.round((v + scrollY) * 10) / 10, area = { left: Math.max(0, document.querySelector('#sidebar').getBoundingClientRect().right), right: innerWidth }, s = sky.getBoundingClientRect(), h = hz.getBoundingClientRect();
      let text = 0; const cut = (el) => { let m = 1e9; for (let e = el; e && e !== hd; e = e.parentElement) if (getComputedStyle(e).overflowY !== 'visible') m = Math.min(m, e.getBoundingClientRect().bottom); return m; };
      const walk = document.createTreeWalker(hd, NodeFilter.SHOW_TEXT);
      for (let t = walk.nextNode(); t; t = walk.nextNode()) { if (!t.nodeValue.trim() || !t.parentElement.getClientRects().length) continue; const g = document.createRange(); g.selectNodeContents(t); const c = cut(t.parentElement); for (const b of g.getClientRects()) if (b.top + b.height / 2 < c) text = Math.max(text, Math.min(b.bottom, c)); }
      for (const b of hd.querySelectorAll('button')) if (b.getClientRects().length) { const n = b.querySelector('span') || b; text = Math.max(text, n.getBoundingClientRect().bottom); }
      let next = hd.nextElementSibling; while (next && getComputedStyle(next).position === 'absolute') next = next.nextElementSibling; /* the home screen's search stands beside its title */ const card = [...document.querySelectorAll('#main .glass, #main .ccard, #main .ov-canvas')].find((e) => e.getClientRects().length);
      return { text: Y(text), horizon: Y(h.top), low: Y(h.bottom), end: Y(s.bottom), next: Y(next.getBoundingClientRect().top), nextIs: next.id || next.className, card: card ? Y(card.getBoundingClientRect().top) : null,
        left: s.left - area.left, right: area.right - s.right, hzLeft: h.left - area.left, hzRight: area.right - h.right, sideways: document.documentElement.scrollWidth - innerWidth, hd: Math.round(hd.getBoundingClientRect().height * 10) / 10 };
    };
    const place = (tag, g) => {
      if (g.missing) { bad(tag + ': no band behind the title'); return; }
      // the band has its own room (22 Dec 2026, at the user's request): at least 28 px from the heading's last line down to the horizon, and 22 px from its ends to what follows
      if (g.horizon < g.text + 28 || g.next < g.low + 22) bad(tag + ': the band needs its room: the horizon at least 28 px below the heading\'s last line, and 22 px of dark before what follows ' + JSON.stringify(g));
      if (g.end > g.next + 0.5 || (g.card != null && g.end > g.card + 0.5)) bad(tag + ': the band should end before what follows the heading (' + g.nextIs + ') and the first card ' + JSON.stringify(g));
      if (g.left > 0.5 || g.right > 0.5 || g.hzLeft > 0.5 || g.hzRight > 0.5) bad(tag + ': the band and the horizon should run past both edges ' + JSON.stringify(g));
      if (g.sideways > 0) bad(tag + ': the page scrolls sideways by ' + g.sideways + ' px');
    };
    await Promise.all([[360, 760], [390, 844], [820, 1180], [1024, 768], [1280, 800], [1440, 900], [1920, 1080]].map(async ([w, h]) => {
      const { ctx, page } = await newPage(browser, { width: w, height: h }, { dark: true, mobile: w < 800, reduce: true }), gaps = [], room = [];
      await page.goto(BASE + SKIES[0]); await settle(page); await page.evaluate(() => document.fonts.ready);
      for (const route of SKIES) {
        await go(page, route);
        const tag = w + ' dark ' + route, g = await page.evaluate(GEO); place(tag, g);
        if (!g.missing) { gaps.push(g.horizon - g.text); room.push(Math.min(g.next, g.card ?? 1e9) - g.end); }
        // light mode has no sky and no room for one; it keeps its faint glow, which dark mode doesn't show
        const light = await page.evaluate(() => { const c = document.documentElement.classList, pad = () => getComputedStyle(document.querySelector('#main .hd')).paddingBottom, glow = () => getComputedStyle(document.getElementById('mod-glow')).display, dark = { pad: pad(), glow: glow() }; c.remove('dark'); const l = { pad: pad(), glow: glow(), shown: [...document.querySelectorAll('.sky, .hz, #sky')].filter((e) => getComputedStyle(e).display !== 'none').length }; c.add('dark'); return { dark, light: l }; });
        if (light.light.shown || light.light.pad !== '0px' || light.light.glow === 'none' || light.dark.glow !== 'none') bad(tag + ': light mode should have its faint glow, no sky and no room for one ' + JSON.stringify(light));
        // the whole intro open (phones): the band goes down with it
        if (w < 640 && (await page.evaluate(() => { const b = document.querySelector('#main .mmore button, #main button.mmore'); if (!b || !b.getClientRects().length) return false; b.click(); return true; }))) { await done(page); if (!(await page.$('#main .mintro-wrap.is-open'))) bad(tag + ': the intro did not open'); place(tag + ' with the whole intro', await page.evaluate(GEO)); }
      }
      console.log('  ' + w + ' px: the horizon runs ' + Math.min(...gaps).toFixed(0) + ' to ' + Math.max(...gaps).toFixed(0) + ' px below the heading\'s text, the band ends ' + Math.min(...room).toFixed(0) + ' to ' + Math.max(...room).toFixed(0) + ' px before what follows');
      // the heading is taller in dark mode: a theme switch part way down keeps what is being read where it is, there and back
      await go(page, '#/m5'); await page.evaluate(() => window.scrollTo(0, 1500)); await page.waitForTimeout(150);
      const spot = await page.evaluate(async () => {
        const root = document.documentElement, el = [...document.querySelectorAll('#main [data-card], #main section')].find((e) => { const t = e.getBoundingClientRect().top; return t > 120 && t < innerHeight; }), top = () => Math.round(el.getBoundingClientRect().top * 10) / 10, out = [top()], went = [];
        const press = async () => { const was = root.classList.contains('dark'), t = performance.now(); document.querySelector('#sidebar [data-action="theme"]').click(); while ((root.classList.contains('dark') === was || root.classList.contains('vt')) && performance.now() - t < 5000) await new Promise((r) => setTimeout(r, 20)); went.push(root.classList.contains('dark') !== was); out.push(top()); };
        await press(); await press(); return { out, went, dark: root.classList.contains('dark') }; });
      if (!spot.dark || spot.went.join() !== 'true,true' || spot.out.some((v) => Math.abs(v - spot.out[0]) > 1)) bad(w + ' dark: a theme switch should keep the reading place ' + JSON.stringify(spot));
      if (w >= 768) { // the map's canvas takes the height the heading leaves, in both modes (900 px at most)
        await go(page, '#/map'); const fits = async () => page.evaluate(() => { const b = document.querySelector('.ov-canvas').getBoundingClientRect(), gap = Math.round(innerHeight - b.bottom); return Math.round(b.height) === 900 && gap > 20 ? 20 : gap; }), d = await fits();
        await page.evaluate(() => document.querySelector('#sidebar [data-action="theme"]').click()); await done(page); await settle(page); const l = await fits();
        if (Math.abs(d - 20) > 1 || Math.abs(l - 20) > 1) bad(w + ' #/: the map should end 20 px above the window\'s bottom in both modes (dark ' + d + ', light ' + l + ')');
      }
      for (const e of page.errors.splice(0)) bad(w + ' sky: ' + e);
      await ctx.close();
    }));

    // The rest is read from the screen's own pixels. SEE: decode a screenshot in the page, and run fn(data, width, height, arg) on it
    const see = (page, png, fn, arg) => page.evaluate(async ([png, fn, arg]) => {
      const read = async (s) => { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0); return { d: g.getImageData(0, 0, i.width, i.height).data, w: i.width, h: i.height }; };
      const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }, lum = (r, g, b) => 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
      const im = []; for (const p of [].concat(png)) im.push(await read(p));
      return (0, eval)('(' + fn + ')')(im, arg, lum);
    }, [Array.isArray(png) ? png.map((p) => p.toString('base64')) : png.toString('base64'), String(fn), arg]);
    const style = (page, css) => page.evaluate((css) => { let s = document.getElementById('check-css'); if (!s) { s = document.createElement('style'); s.id = 'check-css'; document.head.appendChild(s); } s.textContent = css; }, css);
    const NOTEXT = '.pagewrap *, .pagewrap *::before, .pagewrap *::after { color: transparent !important; } .pagewrap svg:not(.hz):not(.sky svg) { visibility: hidden; }', NOSKY = '.sky, .hz, #sky { visibility: hidden !important; }';
    await Promise.all([[1440, 900, 1, SKIES], [820, 1180, 2, ['#/', '#/m5', '#/quizzes']], [390, 844, 3, SKIES], [360, 760, 3, ['#/', '#/m1', '#/m9', '#/quizzes', '#/exam']]].map(async ([w, h, dsf, PAGES]) => {
      const { ctx, page } = await newPage(browser, { width: w, height: h }, { dark: true, mobile: w < 800, reduce: true, dsf }), t0 = w + ' dark at ' + dsf + '×';
      await page.goto(BASE + SKIES[0]); await settle(page); await page.evaluate(() => document.fonts.ready);
      // the grain is one tile drawn at the screen's own pixels; the two still layers lie behind everything and cover the screen beside the sidebar
      const sky = await page.evaluate(() => { const e = document.getElementById('sky'), cs = getComputedStyle(e), b = e.getBoundingClientRect(), side = document.querySelector('#sidebar').getBoundingClientRect(); return { size: getComputedStyle(e, '::after').backgroundSize, pos: cs.position, z: cs.zIndex, pe: cs.pointerEvents, hidden: e.getAttribute('aria-hidden'), left: b.left, right: innerWidth - b.right, top: b.top, below: b.bottom - innerHeight, side: Math.max(0, side.right) }; });
      if (Math.abs(parseFloat(sky.size) * dsf - 192) > 0.6) bad(t0 + ': the grain\'s tile should be 192 pixels of the screen, not ' + sky.size);
      if (sky.pos !== 'fixed' || sky.z !== '-1' || sky.pe !== 'none' || sky.hidden !== 'true' || sky.left > sky.side || sky.right > 0 || sky.top > 0 || sky.below < 0) bad(t0 + ': the haze and the grain should lie fixed behind everything ' + JSON.stringify(sky));
      // the sky alone: its brightest pixel is the worst any text on the page can meet, wherever the page is scrolled
      await style(page, 'body > *:not(#sky) { visibility: hidden !important; } .sky, .hz { visibility: hidden !important; }'); await page.waitForTimeout(80);
      const bare = await see(page, await page.screenshot(), (im, a, lum) => {
        const { d, w, h } = im[0], x0 = Math.ceil(a.x * a.dsf) + 2; let best = -1, px = null; const row = (y0, y1) => { let s = [0, 0, 0], n = 0, q = 0, m = 0; for (let y = y0; y < y1; y++) for (let x = x0; x < w; x++) { const i = (y * w + x) * 4, L = d[i] + d[i + 1] + d[i + 2]; s[0] += d[i]; s[1] += d[i + 1]; s[2] += d[i + 2]; m += L; q += L * L; n++; } return { mean: s.map((v) => +(v / n).toFixed(1)), dev: +Math.sqrt(q / n - (m / n) ** 2).toFixed(1) }; };
        for (let y = 0; y < h; y++) for (let x = x0; x < w; x++) { const i = (y * w + x) * 4, L = lum(d[i], d[i + 1], d[i + 2]); if (L > best) { best = L; px = [d[i], d[i + 1], d[i + 2]]; } }
        return { best, px, top: row(0, Math.round(h * 0.2)), bottom: row(Math.round(h * 0.95), h) };
      }, { x: sky.side, dsf });
      await style(page, '');
      if (!(bare.bottom.mean[2] >= bare.top.mean[2] + 10 && bare.bottom.mean[2] <= 70 && bare.bottom.mean[2] > 1.6 * bare.bottom.mean[0])) bad(t0 + ': the haze should be a faint ultramarine along the bottom edge ' + JSON.stringify(bare));
      if (bare.top.dev < 4) bad(t0 + ': there is hardly any grain ' + JSON.stringify(bare.top));
      let worst = null, low = 99, lowAt = '';
      for (const route of PAGES) {
        await go(page, route); const t = t0 + ' ' + route;
        // every text on the page itself (no solid box behind it), outside the heading, against that brightest pixel
        const texts = await page.evaluate(() => {
          document.querySelectorAll('#main details').forEach((d) => { d.open = true; }); LA.UI.flush();
          const parse = (s) => { const m = String(s).match(/[\d.]+/g).map(Number); return m.length < 4 ? m.concat(1) : m; }, out = new Map(), walk = document.createTreeWalker(document.querySelector('.pagewrap'), NodeFilter.SHOW_TEXT);
          for (let t = walk.nextNode(); t; t = walk.nextNode()) {
            const el = t.parentElement; if (!t.nodeValue.trim() || !el.getClientRects().length || el.closest('.hd, .katex-mathml, .sr-only, .is-dim, button:disabled') || getComputedStyle(el).visibility === 'hidden') continue;
            const layers = []; let solid = false; for (let e = el; e && e !== document.body; e = e.parentElement) { const c = parse(getComputedStyle(e).backgroundColor); if (c[3] >= 0.99) { solid = true; break; } if (c[3] > 0) layers.unshift(c); const b = getComputedStyle(e, '::before'); if (e.matches('.chiptab, .secnav a') && b.content !== 'none') { const q = parse(b.backgroundColor); if (q[3] >= 0.99) { solid = true; break; } if (q[3] > 0) layers.unshift(q); } }
            if (solid) continue; const cs = getComputedStyle(el), k = cs.color + '|' + layers.join(';'); if (!out.has(k)) out.set(k, { t: t.nodeValue.trim().slice(0, 30), c: parse(cs.color), layers });
          }
          return [...out.values()];
        });
        const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }, L = (c) => 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
        for (const x of texts) { let b = bare.px; for (const c of x.layers) b = [0, 1, 2].map((i) => c[i] * c[3] + b[i] * (1 - c[3])); const r = (L(x.c) + 0.05) / (L(b) + 0.05); if (!worst || r < worst.r) worst = { r, t: x.t, route }; if (r < 4.5) bad(t + ': "' + x.t + '" reads at ' + r.toFixed(2) + ':1 over the haze and the grain at their brightest'); }
        // the heading, each line against the brightest pixel really behind it; and the band itself
        const lines = await page.evaluate(() => {
          const hd = document.querySelector('#main .hd'), out = [], walk = document.createTreeWalker(hd, NodeFilter.SHOW_TEXT);
          for (let t = walk.nextNode(); t; t = walk.nextNode()) {
            const el = t.parentElement; if (!t.nodeValue.trim() || !el.getClientRects().length || el.closest('.sr-only')) continue; let cut = 1e9; for (let e = el; e && e !== hd; e = e.parentElement) if (getComputedStyle(e).overflowY !== 'visible') cut = Math.min(cut, e.getBoundingClientRect().bottom);
            const g = document.createRange(); g.selectNodeContents(t); for (const b of g.getClientRects()) if (b.width > 2 && b.height > 4 && b.top + b.height / 2 < cut) out.push({ t: t.nodeValue.trim().slice(0, 30), own: !!el.closest('.btn-1'), c: getComputedStyle(el).color.match(/[\d.]+/g).map(Number), x: b.left, y: b.top, w: b.width, h: Math.min(b.bottom, cut) - b.top });
          }
          const z = hd.querySelector('.hz').getBoundingClientRect(), s = hd.querySelector('.sky').getBoundingClientRect(); return { out, z: { x: z.left, y: z.top, w: z.width, h: z.height }, s: { y: s.top, b: s.bottom } };
        });
        await style(page, NOTEXT); await page.waitForTimeout(40);
        const band = await see(page, await page.screenshot({ clip: { x: 0, y: 0, width: w, height: Math.min(h, Math.ceil(lines.s.b) + 2) } }), (im, a, lum) => {
          const { d, w, h } = im[0], k = a.dsf, box = (x, y, bw, bh) => { const X = Math.max(0, Math.floor(x * k)), Y = Math.max(0, Math.floor(y * k)), X1 = Math.min(w, Math.ceil((x + bw) * k)), Y1 = Math.min(h, Math.ceil((y + bh) * k)); let best = -1, px = null, s = [0, 0, 0], n = 0; for (let j = Y; j < Y1; j++) for (let i = X; i < X1; i++) { const o = (j * w + i) * 4, L = lum(d[o], d[o + 1], d[o + 2]); s[0] += d[o]; s[1] += d[o + 1]; s[2] += d[o + 2]; n++; if (L > best) { best = L; px = [d[o], d[o + 1], d[o + 2]]; } } return { best, px, mean: s.map((v) => Math.round(v / n)) }; };
          const arc = (t) => a.z.y + a.z.h * (1 - 4 * t * (1 - t)), X = (t) => a.z.x + a.z.w * t; // the horizon's height at t (0 to 1) of its width
          return { lines: a.out.map((l) => { const b = box(l.x, l.y, l.w, l.h); return { t: l.t, own: l.own, r: (lum(...l.c) + 0.05) / (b.best + 0.05), px: b.px }; }), glow: box(X(0.6) - 20, arc(0.6) - 7, 40, 3).mean, line: box(X(0.5) - 3, arc(0.5) - 1, 6, 3).best, under: box(X(0.5) - 60, a.s.b - 3, 120, 3).mean };
        }, { ...lines, dsf });
        await style(page, '');
        for (const l of band.lines) { if (l.own) continue; /* a button with a fill of its own (the Contrast block reads it) */ if (l.r < low) { low = l.r; lowAt = route + ' "' + l.t + '"'; } if (l.r < 4.5) bad(t + ': the heading\'s "' + l.t + '" reads at ' + l.r.toFixed(2) + ':1 over the band (' + l.px + ')'); }
        if (!(band.glow[2] >= 150 && band.glow[2] > 1.7 * band.glow[0])) bad(t + ': the band should be a bright ultramarine just above the horizon, it is ' + band.glow);
        if (band.line < 0.55) bad(t + ': the horizon should be a bright aqua line (its brightest pixel has a luminance of ' + band.line.toFixed(2) + ')');
        if (Math.max(...band.under) > 60) bad(t + ': it should be dark under the horizon, it is ' + band.under);
      }
      console.log('  ' + t0 + ': the lowest contrast on the page itself ' + worst.r.toFixed(2) + ':1 ("' + worst.t + '", ' + worst.route + '), in the headings ' + low.toFixed(2) + ':1 (' + lowAt + ')');

      // solid boxes: with the sky taken away, not a pixel changes inside a card, a bar, the sidebar or the map; around them it does
      for (const [route, y] of [['#/', 0], ['#/m5', 60], ['#/m5', 900], ['#/quizzes', 300]]) {
        await go(page, route); await page.evaluate((y) => window.scrollTo(0, y), y); await page.waitForTimeout(400);
        const boxes = await page.evaluate(() => [...document.querySelectorAll('#topbar, .secnav, #sidebar, .ov-canvas, #main .glass, #main .ccard, #main a.node, #main .ov-node')].filter((e) => { const c = getComputedStyle(e).backgroundColor.match(/[\d.]+/g).map(Number); return e.getClientRects().length && (c.length < 4 || c[3] >= 0.99); }).map((e) => { const b = e.getBoundingClientRect(); return { n: e.id || String(e.className).slice(0, 24), x: b.left + 11, y: b.top + 11, r: b.right - 11, b: b.bottom - 11 }; /* 11 px in: inside a 32 px corner */ }).filter((b) => b.r > b.x && b.b > b.y && b.b > 0 && b.y < innerHeight && b.r > 0 && b.x < innerWidth));
        const on = await page.screenshot(); await style(page, NOSKY); await page.waitForTimeout(60); const off = await page.screenshot(); await style(page, '');
        const r = await see(page, [on, off], (im, a) => {
          const [p, q] = im, w = p.w, h = p.h, diff = (x, y) => { const i = (y * w + x) * 4; return Math.max(Math.abs(p.d[i] - q.d[i]), Math.abs(p.d[i + 1] - q.d[i + 1]), Math.abs(p.d[i + 2] - q.d[i + 2])); };
          const hit = []; const cover = new Uint8Array(w * h);
          for (const b of a.boxes) { let n = 0, m = 0; for (let y = Math.max(0, Math.ceil(b.y * a.dsf)); y < Math.min(h, b.b * a.dsf); y++) for (let x = Math.max(0, Math.ceil(b.x * a.dsf)); x < Math.min(w, b.r * a.dsf); x++) { cover[y * w + x] = 1; const e = diff(x, y); if (e > 1) { n++; m = Math.max(m, e); } } if (n) hit.push(b.n + ' ' + n + ' px, up to ' + m); }
          let out = 0, ch = 0; for (let i = 0; i < w * h; i++) if (!cover[i]) { out++; const o = i * 4; if (p.d[o] !== q.d[o] || p.d[o + 1] !== q.d[o + 1] || p.d[o + 2] !== q.d[o + 2]) ch++; } return { hit, around: ch / out, n: a.boxes.length };
        }, { boxes, dsf });
        if (!r.n || r.hit.length) bad(t0 + ' ' + route + ' at ' + y + ': the sky shows through a solid box: ' + (r.hit.slice(0, 4).join('; ') || 'no boxes found'));
        if (r.around < 0.3) bad(t0 + ' ' + route + ' at ' + y + ': the sky hardly shows around the boxes (' + Math.round(r.around * 100) + '% of the pixels)');
      }

      // the band scrolls away with the title; the haze and the grain stay where they are, pixel for pixel, while the page moves
      await go(page, '#/m5'); await style(page, '.totop { display: none !important; } #main * { box-shadow: none !important; }'); // the cards' soft shadows reach into the margin
     
      const strip = async () => { const png = await page.screenshot(); return png; }, first = await page.evaluate(() => ({ band: document.querySelector('.sky').getBoundingClientRect().bottom, sky: document.getElementById('sky').getBoundingClientRect().top }));
      await page.evaluate(() => window.scrollTo(0, 1400)); await page.waitForTimeout(400); const a = await strip(), moved = await page.evaluate(() => ({ band: document.querySelector('.sky').getBoundingClientRect().bottom, sky: document.getElementById('sky').getBoundingClientRect().top, x: innerWidth - Math.max(...[...document.querySelectorAll('#main section')].map((e) => e.getBoundingClientRect().right)) }));
      if (Math.abs(first.band - moved.band - 1400) > 1 || moved.sky !== first.sky) bad(t0 + ': the band should scroll away with the title, the haze and the grain stay ' + JSON.stringify({ first, moved }));
      await page.evaluate(() => window.scrollTo(0, 2100)); await page.waitForTimeout(400); const b = await strip();
      if (moved.x > 6) { const d = await see(page, [a, b], (im, a) => { const [p, q] = im, w = p.w; let m = 0; for (let y = 0; y < p.h; y++) for (let x = Math.ceil(w - (a.x - 3) * a.dsf); x < w; x++) for (let k = 0; k < 3; k++) m = Math.max(m, Math.abs(p.d[(y * w + x) * 4 + k] - q.d[(y * w + x) * 4 + k])); return m; }, { x: moved.x, dsf }); if (d > 0) bad(t0 + ': the haze and the grain should not move with the page (' + d + '/255 apart beside the cards)'); }
      else bad(t0 + ': no room beside the cards to look at the grain (' + moved.x + ' px)');
      for (const e of page.errors.splice(0)) bad(t0 + ' sky: ' + e);
      await ctx.close();
    }));

    // On a page zoomed with two fingers (a drawing scaled in between whole pixels, as deviceScaleFactor does it here), nothing of the glow is left along the band's end: every row of the screen there is as dark as the ones around it
    await Promise.all([[1396, 664, 1.1], [1536, 730, 1.25], [1280, 610, 1.5], [1097, 523, 1.75]].map(async ([w, h, dsf]) => {
      const { ctx, page } = await newPage(browser, { width: w, height: h }, { dark: true, reduce: true, dsf }), t0 = w + ' dark zoomed ' + dsf + '×'; let rows = 0, most = 0;
      await page.goto(BASE + SKIES[0]); await settle(page); await page.evaluate(() => document.fonts.ready);
      for (const route of SKIES) {
        await go(page, route); const at = await page.evaluate(() => { const s = document.querySelector('#main .sky').getBoundingClientRect(), side = document.querySelector('#sidebar').getBoundingClientRect(); return { b: s.bottom, x: Math.max(0, side.right) + 2 }; }), y0 = Math.floor(at.b - 3), clip = { x: Math.ceil(at.x), y: y0, width: Math.floor(w - at.x - 20), height: 14 };
        const line = await see(page, await page.screenshot({ clip }), (im, dsf) => { const { d, w, h } = im[0], mean = []; for (let y = 0; y < h; y++) { const s = [0, 0, 0]; for (let x = 0; x < w; x++) for (let k = 0; k < 3; k++) s[k] += d[(y * w + x) * 4 + k]; mean.push(s.map((v) => v / w)); }
          let m = 0, row = -1; for (let y = 2; y < h - 2; y++) for (let k = 0; k < 3; k++) { const v = Math.abs(mean[y][k] - (mean[y - 2][k] + mean[y + 2][k]) / 2); if (v > m) { m = v; row = y; } } return { m: +m.toFixed(1), row, n: h, px: row < 0 ? [] : mean[row].map(Math.round), by: row < 2 ? [] : mean[row - 2].map(Math.round) }; }, dsf);
        rows += line.n; most = Math.max(most, line.m); if (line.m > 7) bad(t0 + ' ' + route + ': a line runs along the end of the band ' + JSON.stringify(line));
      }
      console.log('  ' + t0 + ': no line along the band\'s end (' + rows + ' rows of pixels read, at most ' + most + ' of 255 from the rows beside them)');
      for (const e of page.errors.splice(0)) bad(t0 + ' sky: ' + e);
      await ctx.close();
    }));

    // The haze never hides the band. On a short screen (an iPhone in Safari with its bars showing, or a phone held sideways) the heading reaches down to where the haze is, the more so on the
    // home screen once tests stand in its sky. It is a veil: no colour of it is opaque, and with it the band looks as without it (30 of 255 at most). It was opaque until 23 Dec 2026, and cut
    // the glow straight across there; phones 844 px high never showed it
    const TESTS = () => { try { localStorage.setItem('cla1-la-app', JSON.stringify({ quiz: { hist: Array.from({ length: 8 }, (_, i) => ({ id: 1000 + i, at: new Date(Date.now() - i * 864e5).toISOString(), tpl: 'like:11', seed: 7 + i, title: 'Like Quiz 11', got: 5 + (i % 4), total: 10 })), prefs: {} } })); } catch (e) { /* ignore */ } };
    await Promise.all([[390, 664], [375, 553], [360, 640], [844, 390]].map(async ([w, h]) => {
      const { ctx, page } = await newPage(browser, { width: w, height: h }, { dark: true, mobile: true, reduce: true, initScript: TESTS }), t0 = w + '×' + h + ' dark'; let low = 0, most = 0;
      await page.goto(BASE + '#/'); await settle(page); await page.evaluate(() => document.fonts.ready); if (!(await page.$('.hs-s'))) bad(t0 + ': no tests in the home screen\'s sky');
      const haze = await page.evaluate(() => getComputedStyle(document.getElementById('sky'), '::before').backgroundImage), strong = [...haze.matchAll(/(rgba?|oklch|oklab|color)\(([^()]*)\)/g)].filter((m) => { const n = /[/,]\s*([\d.]+)\s*$/.exec(m[2]); return m[1] === 'rgb' || (m[1] !== 'rgba' && !m[2].includes('/')) || +n[1] > 0.3; });
      if (!/gradient/.test(haze) || strong.length) bad(t0 + ': the haze should be a veil, never opaque: ' + haze.slice(0, 160));
      for (const route of ['#/', '#/m1', '#/m5', '#/quizzes', '#/exam', '#/map']) {
        await go(page, route); await page.evaluate(() => { const b = document.querySelector('#main .mmore button, #main button.mmore'); if (b && b.getClientRects().length) b.click(); }); await done(page); await page.evaluate(() => window.scrollTo(0, 0));
        const tag = t0 + ' ' + route, g = await page.evaluate(GEO); place(tag, g); if (g.missing) continue; const clip = { x: 0, y: 0, width: w, height: Math.min(h, Math.ceil(g.end)) }, a = await page.screenshot({ clip }), off = await page.addStyleTag({ content: '#sky::before { display: none !important; }' }), b = await page.screenshot({ clip }); await off.evaluate((e) => e.remove());
        const d = await see(page, [a, b], (im) => { let m = 0, at = 0; for (let i = 0; i < im[0].d.length; i++) { const v = Math.abs(im[0].d[i] - im[1].d[i]); if (v > m) { m = v; at = Math.floor(i / 4 / im[0].w); } } return { m, at }; }); low = Math.max(low, g.end / h); most = Math.max(most, d.m); if (d.m > 30) bad(tag + ': the haze hides the band (' + d.m + ' of 255 at ' + d.at + ' px; the band ends at ' + g.end + ')');
      }
      if (low < 0.6) bad(t0 + ': no heading reached the haze, so nothing was checked'); console.log('  ' + t0 + ': the headings reach ' + Math.round(low * 100) + '% down the screen, and the haze changes the band by at most ' + most + ' of 255');
      for (const e of page.errors.splice(0)) bad(t0 + ' sky: ' + e); await ctx.close();
    }));
    // During a page's fade the haze and the grain stay still: half way through it, the screen beside the content is what it was before (4/255 of rounding, as two pictures are mixed)
    for (const [w, h] of [[1440, 900], [390, 844]]) {
      const { ctx, page } = await newPage(browser, { width: w, height: h }, { dark: true, mobile: w < 800 });
      await page.goto(BASE + '#/m5'); await settle(page); await page.waitForTimeout(400); const before = await page.screenshot();
      const half = await page.evaluate(() => new Promise((res) => { location.hash = '#/m6'; const t0 = performance.now(), tick = () => { const an = document.getAnimations().filter((x) => /view-transition/.test((x.effect && x.effect.pseudoElement) || '')); if (an.length) { an.forEach((x) => { x.pause(); x.currentTime = 160; }); window.__held = an; requestAnimationFrame(() => requestAnimationFrame(() => res(an.length))); } else if (performance.now() - t0 > 4000) res(0); else requestAnimationFrame(tick); }; tick(); }));
      if (!half) bad(w + ' dark: no page fade to stop half way');
      else {
        const mid = await page.screenshot(); await page.evaluate(() => { window.__held.forEach((x) => x.finish()); }); await settle(page);
        const d = await see(page, [before, mid], (im) => { const [p, q] = im, w = p.w, x0 = w - 8; let m = 0; for (let y = Math.round(p.h * 0.45); y < p.h; y++) for (let x = x0; x < w; x++) for (let k = 0; k < 3; k++) m = Math.max(m, Math.abs(p.d[(y * w + x) * 4 + k] - q.d[(y * w + x) * 4 + k])); return m; });
        if (d > 4) bad(w + ' dark: the haze and the grain move during a page\'s fade (' + d + '/255 apart half way)');
      }
      for (const e of page.errors.splice(0)) bad(w + ' sky, fade: ' + e);
      await page.emulateMedia({ media: 'print' });
      const pr = await page.evaluate(() => [...document.querySelectorAll('.sky, .hz, #sky, #mod-glow')].filter((e) => getComputedStyle(e).display !== 'none').map((e) => e.id || e.className.baseVal || e.className));
      if (pr.length) bad(w + ' dark: the sky should not print: ' + pr.join(', '));
      await ctx.close();
    }
  }

  console.log('Surfaces: in dark mode each level up is a little lighter (the page, a card, what sits on a card: the big view\'s box, the search list) with soft, see-through edges, and a well shows the level below; concentric corners: an inner box\'s radius is its card\'s minus the gap between them, at least 4 px');
  {
    // Colours read as OKLab lightness; a box's fill, and its edge's opacity
    const LEVELS = () => {
      const px = (s) => { const m = String(s).match(/[\d.]+/g).map(Number); return m.length < 4 ? m.concat(1) : m; }, lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
      const L = (c) => { const [r, g, b] = c.slice(0, 3).map(lin); return 0.2104542553 * Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b) + 0.793617785 * Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b) - 0.0040720468 * Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b); };
      const see = (e) => { if (!e || !e.getClientRects().length) return null; const cs = getComputedStyle(e), f = px(cs.backgroundColor), b = px(cs.borderTopColor); return { bg: f.slice(0, 3).join(), l: +L(f).toFixed(3), solid: f[3] === 1, edge: b[3], edgeW: parseFloat(cs.borderTopWidth) }; };
      return { page: see(document.body), card: see(document.querySelector('#main .ccard')), box: see(document.querySelector('.sec.is-big .bv-box')), wellCard: see([...document.querySelectorAll('.ccard .sc-ex')].find((e) => e.getClientRects().length)), wellBox: see(document.querySelector('.bv-doc .sc-ex')), list: see(document.querySelector('#ov-results')), node: see(document.querySelector('.mnode')) };
    };
    for (const dark of [true, false]) {
      const { ctx, page } = await newPage(browser, { width: 1280, height: 800 }, { dark, reduce: true }), tag = dark ? 'dark' : 'light';
      await page.goto(BASE + '#/m5'); await settle(page); await page.click('#m5-short-3 .ccard-btn'); await page.waitForTimeout(200);
      const m = await page.evaluate(LEVELS);
      await page.evaluate(() => { location.hash = '#/map'; }); await settle(page); await page.click('#ov-q'); await page.keyboard.type('Cramer'); await page.waitForTimeout(200);
      const o = await page.evaluate(LEVELS), t = JSON.stringify({ ...m, list: o.list, node: o.node });
      if (!m.card || !m.box || !m.wellCard || !m.wellBox || !o.list || !o.node) bad(tag + ': surfaces missing ' + t);
      else if (dark) {
        if (!(m.card.l >= m.page.l + 0.03 && m.box.l >= m.card.l + 0.03 && m.box.l <= m.card.l + 0.08)) bad('dark: each level up should be a little lighter ' + t);
        if (m.box.bg !== o.list.bg || m.card.bg !== o.node.bg) bad('dark: the big view\'s box and the search list are one level, a card and a map node another ' + t);
        if (!(m.wellCard.l < m.card.l && m.wellCard.l > m.page.l && m.wellBox.l < m.box.l && m.wellBox.l >= m.card.l - 0.005)) bad('dark: a well should show the level below ' + t);
        for (const [k, x] of Object.entries({ card: m.card, box: m.box, list: o.list, node: o.node })) if (!x.solid || x.edgeW !== 1 || !(x.edge >= 0.04 && x.edge <= 0.25)) bad('dark: the ' + k + ' should have a solid fill and a soft, see-through edge ' + JSON.stringify(x));
      } else if ([m.card, m.box, o.list, o.node].some((x) => x.bg !== '255,255,255')) bad('light: cards and what sits on them stay white ' + t);
      for (const e of page.errors.splice(0)) bad(tag + ' surfaces: ' + e);
      await ctx.close();
    }
    // Every box inside a card, against what holds it (the card, or a box inside it): its radius is the holder's minus the gap at its sides, at
    // least 4 px. One that stands further in (a code cell in a numbered step, a chip in a row) has the radius of the card's other boxes
    const CORNERS = () => {
      const INNER = '.inset, .tint, .warn, .bad, .sc-ex, .mcode, .mout, .kw, .hm-well', out = []; let n = 0;
      const vis = (e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden', zoom = (e) => { let z = 1; for (let p = e; p && p.nodeType === 1; p = p.parentElement) z *= parseFloat(getComputedStyle(p).zoom) || 1; return z; };
      const rad = (e) => parseFloat(getComputedStyle(e).borderTopLeftRadius) * zoom(e);
      for (const box of document.querySelectorAll('#main :is(' + INNER + ')')) {
        if (!vis(box) || box.matches('select, input, button, textarea, .rounded-full, .past-row')) continue;
        const holder = box.parentElement.closest('#main :is(.glass, ' + INNER + ')'); if (!holder) continue; // a note on the page itself
        const h = holder.getBoundingClientRect(), b = box.getBoundingClientRect(), side = Math.min(b.left - h.left, h.right - b.right), cs = getComputedStyle(holder), pad = (parseFloat(cs.paddingLeft) + parseFloat(cs.borderLeftWidth)) * zoom(holder);
        const gap = side >= 5 && side <= 27 ? side : holder.matches('.glass') ? pad : 99, want = Math.max(4, rad(holder) - gap), got = rad(box); n++; // under 5 px: a wide box in a step that scrolls sideways
        if (Math.abs(want - got) > 0.6) out.push(String(box.className).slice(0, 34) + ' in ' + String(holder.className).slice(0, 24) + ': ' + got.toFixed(1) + ' px, not ' + want.toFixed(1) + ' (its holder ' + rad(holder).toFixed(1) + ', the gap ' + gap.toFixed(1) + ')');
      }
      return { n, out: [...new Set(out)], cards: [...new Set([...document.querySelectorAll('#main .glass')].filter(vis).map((e) => rad(e)))] };
    };
    await Promise.all([[390, 844], [820, 1180], [1440, 900]].map(async ([w, h]) => {
      const { ctx, page } = await newPage(browser, { width: w, height: h }, { dark: true, mobile: w < 800, reduce: true }), sizes = new Set(); let total = 0;
      const look = async (t) => { await page.evaluate(() => { document.querySelectorAll('#main details').forEach((d) => { d.open = true; }); LA.UI.flush(); }); const r = await page.evaluate(CORNERS); total += r.n; r.cards.forEach((c) => sizes.add(c)); for (const x of r.out.slice(0, 5)) bad(w + ' ' + t + ': a corner off its card\'s: ' + x); return r.n; };
      for (const route of ['#/', '#/map', '#/m1', '#/m5', '#/m8', '#/m9', '#/quizzes', '#/quizzes/17', '#/lab/transform', '#/lab/det', '#/lab/rref']) { await page.goto(BASE + route); await settle(page); await look(route); }
      for (const id of ['m5-short-1', 'm5-check-1', 'm9-core-1', 'm1-rule-3']) { await page.goto('about:blank'); await page.goto(BASE + '#/' + id.slice(0, 2) + '/' + id); await settle(page); await page.waitForTimeout(150); await look('#/' + id + ' in its big view'); }
      await page.goto(BASE + '#/exam'); await settle(page); await page.click('[data-ex="new"]'); await page.waitForTimeout(900); await settle(page); if (!(await look('an exam paper'))) bad(w + ': no box to check in the exam paper');
      await page.goto(BASE + '#/quizzes'); await settle(page); await page.click('[data-qz="tpl"][data-v="like:12"]'); await page.click('[data-qz="mode"][data-v="test"]'); await page.click('[data-qz="new"]'); await page.waitForFunction(() => document.getElementById('qz-bar')); await settle(page);
      if ((await look('a quiz as a test')) < 3) bad(w + ': no answer boxes to check in a test');
      for (let k = 0; k < 2; k++) await page.click('#qz-bar [data-qz="finish"]'); // empty boxes: Finish asks twice
      await done(page); await look('a marked test');
      if (w >= 768) { // the map: the canvas, and at its corners the search box and the zoom buttons; on the list, its options and their badges
        await page.goto(BASE + '#/map'); await settle(page); await page.click('#ov-q'); await page.keyboard.type('LDU'); await page.waitForTimeout(200);
        const o = await page.evaluate(() => { const q = (s) => document.querySelector(s), r = (e) => parseFloat(getComputedStyle(e).borderTopLeftRadius), b = (e) => e.getBoundingClientRect(), cv = q('.ov-canvas'), z = q('.ov-zbtn'), s = q('.ov-search'), l = q('#ov-results'), op = q('.ov-opt'), bd = q('.ov-opt-b'), k = q('.ov-kbd');
          return { zoom: [r(z), r(cv) - (b(z).left - b(cv).left)], search: [r(s), r(cv) - (b(s).top - b(cv).top)], option: [r(op), r(l) - (b(op).left - b(l).left)], badge: [r(bd), Math.max(4, r(op) - (b(op).right - b(bd).right))], key: [r(k), Math.max(4, r(s) - (b(s).right - b(k).right))] }; });
        for (const [k, [got, want]] of Object.entries(o)) if (Math.abs(got - want) > 0.6) bad(w + ' the map: the ' + k + '\'s corners are ' + got + ' px, not ' + want.toFixed(1));
      }
      if (total < 60) bad(w + ': only ' + total + ' boxes were checked');
      console.log('  ' + w + ' px: ' + total + ' boxes inside cards follow their card\'s corners (cards of ' + [...sizes].sort((a, b) => a - b).map((v) => +v.toFixed(1)).join(', ') + ' px)');
      for (const e of page.errors.splice(0)) bad(w + ' corners: ' + e);
      await ctx.close();
    }));
  }

  console.log('The compact pass: one level of cards (the big view too), soft shadows (and none in print), the height budgets, the phone header, the plural');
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
      await page.goto(BASE + '#/map'); await settle(page); await nested(page, tag + ' the map page\'s cards', '.ov-after'); await page.goto(BASE + '#/'); await settle(page); await nested(page, tag + ' the home screen');
      // the big box is the only card of its section: what it shows sits in wells, its tabs are chips
      await page.goto(BASE + '#/m5'); await settle(page);
      for (const c of ['#m5-short-1', '#m5-core-2', '#m5-check-1', '#m5-rule-5']) {
        await page.click(c + ' .ccard-btn'); await page.waitForTimeout(80);
        await nested(page, tag + ' the big view of ' + c, '#' + (await page.$eval(c, (e) => e.closest('section').id)));
        await page.keyboard.press('Escape'); await page.waitForTimeout(150);
      }
      // a quiz marked after a test, and the exam page with a paper, its score and a bank question
      await page.goto(BASE + '#/quizzes'); await settle(page);
      await page.click('[data-qz="tpl"][data-v="mixed"]'); await page.click('[data-qz="mode"][data-v="test"]'); await page.selectOption('[data-qz="timer"]', '0');
      await page.click('[data-qz="new"]'); await page.waitForFunction(() => document.getElementById('qz-bar'));
      await page.click('#qz-bar [data-qz="finish"]'); await page.click('#qz-bar [data-qz="finish"]'); await done(page);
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
      const s1 = await page.$eval(card, (a) => ({ sh: getComputedStyle(document.querySelector('.tilt-plate.is-on') || a).boxShadow, tf: getComputedStyle(a).transform }));
      if (s1.sh === s0 || s1.tf === 'none') bad(tag + ': a quiz card does not lift with a deeper shadow on hover ' + JSON.stringify(s1));
      await page.goto(BASE + '#/map'); await settle(page); await page.waitForTimeout(150);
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
    const BUDGET = { // measured 11 Dec 2026 (m1 7656 / 13237 px …), plus 4%; Module 3 at 390 px and the Quizzes page measured again on
      // 18 Dec 2026, after the class posts' rules (10469 px) and the Christmas exam template (1686 / 2457 px), plus 4%; the Quizzes page
      // again that evening at 390 px, with the review template beside the new Christmas exam (2563 px), plus 4%
      1440: { m1: 8000, m2: 6250, m3: 6750, m4: 6300, m5: 8300, m6: 6750, m7: 6150, m8: 3900, m9: 5600, quizzes: 1760, exam: 950 },
      390: { m1: 13800, m2: 10350, m3: 10890, m4: 10600, m5: 13600, m6: 10600, m7: 9500, m8: 6150, m9: 8050, quizzes: 2670, exam: 1500 }
    };
    const seen = {};
    for (const [w, h] of [[1440, 900], [390, 844]]) {
      const { ctx, page } = await newPage(browser, { width: w, height: h }, { reduce: true, initScript: SEEDED });
      for (const k of Object.keys(BUDGET[w])) {
        await page.goto(BASE + '#/' + k); await page.reload(); await settle(page); // a reload seeds Math.random again
        await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(300);
        // The Quizzes page grows with every quiz (its sheet's card and its "Like Quiz N" template): it is measured as it was with the
        // Quizzes 11-14 that main and the budgets had, so a new quiz never counts against them; the same for a template added after
        // the budget (True or false, 19 Dec 2026), and for the earlier years' quizzes and their template (20 Dec 2026)
        if (k === 'quizzes') await page.evaluate(() => {
          document.querySelectorAll('#main a[href^="#/quizzes/"]').forEach((a) => { const m = /^#\/quizzes\/(\d+)$/.exec(a.getAttribute('href')); if (m && +m[1] > 14) a.remove(); });
          document.querySelectorAll('#main [data-qz="tpl"]').forEach((b) => { const m = /^like:(\d+)$/.exec(b.dataset.v || ''); if ((m && +m[1] > 14) || b.dataset.v === 'tf' || b.dataset.v === 'past') b.remove(); });
          const past = document.getElementById('qz-past'); if (past) past.remove(); // the earlier years' quizzes (20 Dec 2026), like a later quiz
        });
        if (k === 'exam') await page.evaluate(() => { const g = document.getElementById('ex-past'); if (g) g.remove(); }); // the past papers (20 Dec 2026), added after the budget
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
      await page.keyboard.press('Enter'); await done(page);
      i = await intro();
      if (i.cut || i.exp !== 'true' || i.lines < 3 || i.text !== 'Less') bad('phone: Enter on More does not open the whole intro ' + JSON.stringify(i));
      await page.keyboard.press('Space'); await done(page);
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
      await page.selectOption('[data-ex="timer"]', '0'); await page.click('[data-ex="new"]'); await page.waitForTimeout(300); // the Christmas paper: four problems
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
    const COLOUR = { false: ['rgb(250, 250, 250)', '#FAFAFA'], true: ['rgb(9, 13, 22)', '#090D16'] };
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
      await page.evaluate(() => document.querySelector('#sidebar [data-action="theme"]').click()); await done(page); await settle(page);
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
      await page.evaluate(() => scrollTo(0, 3000)); await page.waitForTimeout(400); // on a phone the jump down sends the title bar away: the nav stops below the status bar
      let r = await ROOM(page);
      if (r.app !== app || r.topbar !== room || r.side !== 20 + room || r.nav !== room) bad(tag + ': room for the status bar ' + JSON.stringify(r));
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
      await page.click('[data-qz="tpl"][data-v="mixed"]'); await page.click('[data-qz="mode"][data-v="practice"]'); await page.click('[data-qz="new"]'); await page.waitForFunction(() => document.getElementById('qz-bar')); await settle(page);
      await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight)); await page.waitForTimeout(450); // the bars' slides take 0.3 s
      r = await ROOM(page);
      if (r.qz !== (wide ? 12 : 68) + room) bad(tag + ': the quiz bar sticks at ' + r.qz + ', not ' + ((wide ? 12 : 68) + room));
      await audit(page, tag + ' quiz with room for the status bar');
      await ctx.close();
    }
  }

  console.log('Contrast of the text (every page, light and dark, desktop and phone) and the focus ring');
  {
    const PAGES = ['#/', '#/map', '#/m1', '#/m2', '#/m3', '#/m4', '#/m5', '#/m6', '#/m7', '#/m8', '#/m9', '#/lab/transform', '#/lab/rref', '#/lab/det', '#/exam', '#/quizzes', '#/quizzes/12'];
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
          await page.click('#types [data-action="expand-all"]'); await done(page);
          n += await contrast(page, tag + ' ' + h + ' every question type', '#types');
        }
      }
      // the big view: a shortcut (with its example well) and a rule, the chosen tab; and Show more on a card cut off
      await page.goto(BASE + '#/m5'); await settle(page);
      n += await contrast(page, tag + ' the shortcuts with Show more', '#shortcuts');
      for (const c of ['#m5-short-1', '#m5-rule-3']) {
        await page.click(c + ' .ccard-btn'); await page.waitForTimeout(80);
        n += await contrast(page, tag + ' the big view of ' + c, '#' + (await page.$eval(c, (e) => e.closest('section').id)));
        await page.keyboard.press('Escape'); await page.waitForTimeout(150);
      }
      // the search list, with its highlights and the chosen option
      await page.goto(BASE + '#/map'); await settle(page);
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
      await page.goto(BASE + '#/map'); await settle(page);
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

  console.log('From the study site to the app and back: the two pages cross-fade (not with reduced motion), nothing half made shows while the app opens, and a page change during the fade is no error');
  {
    const { site, url: URL0, close } = await wholeSite(), URL1 = URL0 + 'linear-algebra-app/';
    // what each page tells: whether it came with a view transition, and, frame by frame until the app has drawn, whether its footer stood alone on an empty page
    const TELL = () => { const T = window.__tell = { vt: null, ended: false, empty: 0, alone: 0 };
      window.addEventListener('pagereveal', (e) => { T.vt = !!e.viewTransition; if (e.viewTransition) e.viewTransition.finished.then(() => { T.ended = true; }, () => { T.ended = true; }); });
      const look = () => { const m = document.querySelector('#main'), f = document.querySelector('.pagewrap > footer'); if (m && m.firstChild) return; if (m && f) { T.empty++; if (getComputedStyle(f).visibility !== 'hidden') T.alone++; } requestAnimationFrame(look); }; requestAnimationFrame(look); };
    for (const [w, h, dark, reduce] of [[1280, 800, false, false], [390, 844, true, false], [390, 844, false, true]]) {
      const tag = 'from the study site, ' + w + ' px' + (reduce ? ', reduced motion' : ''), { ctx, page } = await newPage(browser, { width: w, height: h }, { dark, reduce, mobile: w < 1000, initScript: TELL });
      await ctx.route(/^https:\/\/fonts\.(googleapis|gstatic)\.com\//, (r) => r.fulfill({ status: 200, contentType: 'text/css', body: '' })); // the study site's own font
      const fade = async (what) => { await page.waitForFunction(() => window.__tell && window.__tell.vt !== null); const t = await page.evaluate(() => window.__tell); if (t.vt !== !reduce) bad(tag + ': ' + what + (t.vt ? ' moves' : ' is a hard cut')); if (t.vt) await page.waitForFunction(() => window.__tell.ended); };
      site.pause = 700; await page.goto(URL0); await page.click('#la-app-link'); await page.waitForURL(URL1); await fade('the way into the app'); await settle(page); site.pause = 0;
      const s = await page.evaluate(() => { const f = document.querySelector('.pagewrap > footer'); return { ...window.__tell, shown: getComputedStyle(f).visibility, under: f.getBoundingClientRect().top >= document.querySelector('#main').getBoundingClientRect().bottom - 1, h1: document.querySelectorAll('#main h1').length }; });
      if (s.empty < 5) bad(tag + ': the unfinished page was hardly seen: ' + s.empty + ' frames'); if (s.alone) bad(tag + ': the footer stood alone on an empty page for ' + s.alone + ' of ' + s.empty + ' frames'); if (s.shown !== 'visible' || !s.under || s.h1 !== 1) bad(tag + ': the page once drawn: ' + JSON.stringify(s));
      if ((await page.getAttribute('#home-link', 'href')) !== '../') bad(tag + ': the sidebar has no link back to the study site'); if (w < 1000) { await page.click('#menu-btn'); await page.waitForTimeout(400); }
      if (!(await page.isVisible('#home-link'))) bad(tag + ': the link back does not show'); await page.click('#home-link'); await page.waitForURL(URL0); await fade('the way back'); await page.waitForSelector('#la-app-link');
      await page.goBack(); await page.waitForURL(URL1); await settle(page); await page.waitForTimeout(100); for (const e of page.errors.splice(0)) bad(tag + ': ' + e); await ctx.close();
    }
    { // a page change while the way in still fades (held for 4 s): the new page shows, and nothing is reported as an error
      const { ctx, page } = await newPage(browser, { width: 1280, height: 800 }, { initScript: () => { document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '::view-transition-old(root), ::view-transition-new(root) { animation-duration: 4s !important; }'; document.head.append(s); }); } });
      await ctx.route(/^https:\/\/fonts\.(googleapis|gstatic)\.com\//, (r) => r.fulfill({ status: 200, contentType: 'text/css', body: '' })); await page.goto(URL0); await page.click('#la-app-link'); await page.waitForURL(URL1); await page.waitForFunction(() => document.querySelector('#main').dataset.ready === '1');
      const held = await page.evaluate(() => document.getAnimations().some((a) => /view-transition/.test(a.effect.pseudoElement || ''))); if (!held) bad('from the study site: the way in was not fading any more when the page changed'); await page.evaluate(() => { location.hash = '#/m5'; document.head.lastElementChild.remove(); }); await settle(page);
      if (!/Determinants/.test(await page.textContent('#main h1'))) bad('from the study site: a page change during the fade shows ' + (await page.textContent('#main h1'))); await page.waitForTimeout(200); for (const e of page.errors.splice(0)) bad('from the study site, a page change during the fade: ' + e); await ctx.close();
    }
    close();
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
    await page.click('#sidebar [data-action="theme"]'); await done(page); await settle(page);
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

  console.log('Without a connection: nothing of the app is saved unless it is asked for; saved, it opens and works with no network at all, renews itself, stands in for a slow network, and goes away on request; the study site\'s own worker leaves it alone');
  {
    const { site, url: URL0, close } = await wholeSite(), URL1 = URL0 + 'linear-algebra-app/', wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const until = async (page, fn, what) => { for (let i = 0; i < 100; i++) { if (await page.evaluate(fn)) return; await wait(200); } bad('offline: waited in vain for ' + what); }; // for what the page only tells later
    const held = (page) => page.evaluate(async () => { const out = {}; for (const k of await caches.keys()) out[k] = (await (await caches.open(k)).keys()).map((r) => r.url); return { caches: out, workers: (await navigator.serviceWorker.getRegistrations()).map((r) => r.scope).sort() }; }), row = (page) => page.$eval('.hm-offt .sec-t', (e) => e.textContent), says = (page, t) => page.waitForFunction((x) => { const b = document.querySelector('.hm-offt .sec-t'); return b && b.textContent === x; }, t, { timeout: 20000 });
    const works = async (page, tag) => { for (const h of ['#/m5', '#/m9', '#/lab/vis', '#/quizzes', '#/exam', '#/map', '#/']) { await page.evaluate((x) => { location.hash = x; }, h); await settle(page); await audit(page, tag + ' ' + h); } const f = await page.evaluate(async () => { await document.fonts.ready; return { bad: [...document.fonts].filter((x) => x.status === 'error').map((x) => x.family), main: [...document.fonts].some((x) => x.family.replace(/"/g, '') === 'KaTeX_Main' && x.status === 'loaded') }; }); if (f.bad.length || !f.main) bad(tag + ': the maths fonts ' + JSON.stringify(f)); for (const e of page.errors.splice(0)) bad(tag + ': ' + e); };
    { // nothing before the button is pressed; then all of it, and the size it says
      const { ctx, page } = await newPage(browser, { width: 390, height: 844 }, { dark: true, mobile: true }), tag = 'offline'; await page.goto(URL1 + '#/m5'); await settle(page); await page.evaluate(() => { location.hash = '#/'; }); await settle(page); await page.waitForTimeout(300);
      const none = await held(page); if (Object.keys(none.caches).length || none.workers.length || (await row(page)) !== 'Use it without internet') bad(tag + ': something was saved without being asked for: ' + JSON.stringify(none));
      const b = await page.$eval('#hm-off [data-hm="off"]', (e) => { e.scrollIntoView({ block: 'center', behavior: 'instant' }); const r = e.getBoundingClientRect(), l = document.querySelector('.hm-offt').getBoundingClientRect(); return { h: r.height, in: r.left >= 0 && r.right <= innerWidth, apart: r.top >= l.bottom - 1 || r.left >= l.right - 1 }; }); if (!b.in || !b.apart) bad(tag + ': the row\'s button ' + JSON.stringify(b));
      site.miss = 'katex/fonts/KaTeX_Size4'; await page.click('#hm-off [data-hm="off"]'); await says(page, 'It could not be saved'); await page.waitForTimeout(300); const part = await held(page); if (Object.keys(part.caches).length || part.workers.length) bad(tag + ': after a save that failed something is left: ' + JSON.stringify(part)); page.errors.length = 0; site.miss = '';
      await page.click('#hm-off [data-hm="off"]'); await says(page, 'Saved on this device'); const all = await held(page), l = all.caches['la-app-v1'] || []; if (Object.keys(all.caches).join() !== 'la-app-v1' || all.workers.join() !== URL1 || l.length !== 17 || !l.includes(URL1)) bad(tag + ': what is saved: ' + JSON.stringify(all));
      const mb = await page.evaluate(async () => { const c = await caches.open('la-app-v1'); let n = 0; for (const r of await c.keys()) n += (await (await c.match(r)).blob()).size; return n / 1e6; }); if (Math.abs(mb - 2) > 0.4) bad(tag + ': the row says about 2 MB, and it is ' + mb.toFixed(2)); await page.waitForFunction(() => !document.getAnimations().some((a) => a.playState === 'running')); await contrast(page, tag + ', saved', '#hm-off');
      // no network at all: this page again, and a new tab
      await ctx.setOffline(true); await page.reload(); await settle(page); await works(page, 'offline, reloaded'); if ((await row(page)) !== 'Saved on this device') bad(tag + ': the row after a reload says ' + (await row(page)));
      const two = await ctx.newPage(); two.errors = []; two.on('pageerror', (e) => two.errors.push(e.message)); await two.goto(URL1 + '#/m5/m5-rule-4'); await settle(two); if (!(await two.evaluate(() => document.querySelectorAll('.katex').length > 50 && LA.UI.big.state().sec === 'rules'))) bad(tag + ': a link into a module, in a new tab'); await two.close();
      // online again, a newer page: it shows at once, and is what opens offline next time; a slow network: the copy stands in
      const html = readFileSync(join(ROOT, 'index.html'), 'utf8'); site.page = html.replace('<title>', '<meta name="x-version" content="2"><title>'); await ctx.setOffline(false); await page.reload(); await settle(page); const v = () => page.evaluate(() => (document.querySelector('meta[name="x-version"]') || { content: '1' }).content); if ((await v()) !== '2') bad(tag + ': online, the newer page should show'); await until(page, async () => /x-version/.test(await (await (await caches.open('la-app-v1')).match(location.href.split('#')[0])).text()), 'the copy to be renewed');
      site.page = html; site.delay = 9000; const t0 = Date.now(); await page.reload(); await settle(page); const took = Date.now() - t0; if ((await v()) !== '2' || took > 8000 || took < 3000) bad(tag + ': with a slow network the copy should stand in after 3.5 s: ' + took + ' ms, version ' + (await v())); site.delay = 0; await ctx.setOffline(true); await page.reload(); await settle(page); if ((await v()) !== '2') bad(tag + ': the renewed copy should open offline'); await ctx.setOffline(false); page.errors.length = 0;
      // the study site's own worker: it neither saves the app nor removes the app's copy; removed on request, the app says what it needs
      await page.goto(URL0); await until(page, async () => { const r = (await navigator.serviceWorker.getRegistrations()).find((x) => x.scope === location.href); return !!(r && r.active && r.active.state === 'activated'); }, 'the study site\'s worker'); await page.goto(URL1 + '#/'); await settle(page); await page.waitForTimeout(400); const both = await held(page), site0 = Object.entries(both.caches).filter(([k]) => k.startsWith('study-notes-')); if (!both.caches['la-app-v1'] || site0.length !== 1 || site0[0][1].some((u) => u.includes('linear-algebra-app')) || both.workers.length !== 2) bad(tag + ': beside the study site\'s worker: ' + JSON.stringify([Object.keys(both.caches), both.workers, site0.flatMap((x) => x[1]).filter((u) => u.includes('linear-algebra-app'))]));
      await page.click('#hm-off [data-hm="off"]'); await says(page, 'Use it without internet'); const gone = await held(page); if (gone.caches['la-app-v1'] || gone.workers.join() !== URL0) bad(tag + ': after Remove: ' + JSON.stringify([Object.keys(gone.caches), gone.workers])); await page.goto(URL0); await page.waitForTimeout(300); await ctx.setOffline(true); await page.goto(URL1); if (!/needs a connection here/.test(await page.textContent('body'))) bad(tag + ': removed and offline, the note should say so: ' + (await page.textContent('body')).slice(0, 120)); await page.click('a'); await page.waitForFunction(() => document.querySelector('#la-app-link')); await ctx.setOffline(false);
      // a copy the browser has cleared by itself: the row notices
      await page.goto(URL1 + '#/'); await settle(page); await page.click('#hm-off [data-hm="off"]'); await says(page, 'Saved on this device'); await page.evaluate(() => caches.delete('la-app-v1')); await page.reload(); await settle(page); await says(page, 'Use it without internet'); await ctx.close();
    }
    close();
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
    await page.click('#qz-bar [data-qz="finish"]'); await page.click('#qz-bar [data-qz="finish"]'); await done(page);
    await page.goto(BASE + '#/quizzes'); await settle(page);
    if ((await page.$$('#qz-hist li')).length !== 1) bad('without storage, the score should still be listed for this visit');
    for (const e of page.errors.splice(0)) bad('blocked storage: ' + e);
    await ctx.close();
    if (!CDN) {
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
    const shots = [['desktop-home-dark.png', { width: 1536, height: 736 }, true, '#/', false], ['desktop-home-light.png', { width: 1536, height: 736 }, false, '#/', false], ['desktop-map-dark.png', { width: 1536, height: 736 }, true, '#/map', false], ['desktop-map-light.png', { width: 1280, height: 800 }, false, '#/map', false],
      ['desktop-search-dark.png', { width: 1280, height: 800 }, true, '#/', 'search'], ['desktop-search-light.png', { width: 1280, height: 800 }, false, '#/', 'search'],
      ['phone-home-light.png', { width: 390, height: 844 }, false, '#/', false], ['phone-home-dark.png', { width: 390, height: 844 }, true, '#/', false], ['phone-map-light.png', { width: 390, height: 844 }, false, '#/map', false],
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
      shots.push(['compact-home-' + t + '.png', { width: w, height: h }, dark, '#/', false], ['compact-m5-top-' + t + '.png', { width: w, height: h }, dark, '#/m5', false],
        ['compact-m5-scrolled-' + t + '.png', { width: w, height: h }, dark, '#/m5', 'shortcuts'], ['compact-quizzes-' + t + '.png', { width: w, height: h }, dark, '#/quizzes', false],
        ['compact-exam-' + t + '.png', { width: w, height: h }, dark, '#/exam', false]);
    }
    // the card grids (equal cards, the fade and Show more), a card in the big view and the question types at 390 (an iPhone), 820 (an iPad), 1280 and 1920,
    // light and dark; a hovered card; the 3-column grids at 1440
    for (const [w, h] of [[390, 844], [820, 1180], [1280, 800], [1920, 1080]]) for (const dark of [false, true]) {
      const t = w + '-' + (dark ? 'dark' : 'light');
      shots.push(['cards-' + t + '.png', { width: w, height: h }, dark, '#/m5', 'grid:shortcuts'], ['bigview-' + t + '.png', { width: w, height: h }, dark, '#/m5', 'big:#m5-rule-3'],
        ['types-' + t + '.png', { width: w, height: h }, dark, '#/m5', 'grid:types']);
    }
    // the module colours: three modules and the Overview at 390×844 and 1440×900, light and dark
    for (const [w, h] of [[390, 844], [1440, 900]]) for (const dark of [false, true]) for (const r of ['#/', '#/m2', '#/m5', '#/m7']) {
      shots.push(['colours-' + (r === '#/' ? 'home' : r.slice(2)) + '-' + w + '-' + (dark ? 'dark' : 'light') + '.png', { width: w, height: h }, dark, r, false]);
    }
    shots.push(['hover-desktop-dark.png', { width: 1280, height: 800 }, true, '#/m5', 'hover:#m5-short-2'], ['hover-desktop-light.png', { width: 1280, height: 800 }, false, '#/m5', 'hover:#m5-short-2'],
      ['grid-1440-m4-rules-light.png', { width: 1440, height: 900 }, false, '#/m4', 'grid:rules'], ['grid-1440-m7-core-dark.png', { width: 1440, height: 900 }, true, '#/m7', 'grid:core'],
      ['grid-1440-m5-rules-dark.png', { width: 1440, height: 900 }, true, '#/m5', 'grid:rules']);
    for (const [file, vp, dark, h, jump] of shots) {
      const { ctx, page } = await newPage(browser, vp, { dark, dsf: 2, reduce: h === '#/m5' });
      await page.goto(BASE + h); await settle(page); await page.waitForTimeout(400);
      if (jump === 'search') { await page.click('#ov-q'); await page.keyboard.type('Cramer'); await page.waitForTimeout(250); }
      else if (jump && /^(big|hover|grid):/.test(jump)) {
        const [kind, sel] = [jump.split(':')[0], jump.slice(jump.indexOf(':') + 1)];
        const toNav = (id) => page.evaluate((i) => { const el = document.getElementById(i), nb = document.querySelector('.secnav').getBoundingClientRect().bottom; window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - nb - 8); }, id);
        if (kind !== 'hover') { // twice: on a phone the first jump sends the title bar away, and the nav with it
          const id = kind === 'grid' ? sel : await page.$eval(sel, (e) => e.closest('section').id);
          await toNav(id); await page.waitForTimeout(350); await toNav(id); await page.waitForTimeout(350);
          if (kind === 'big') await page.click(sel + ' .ccard-btn');
        } else { await page.$eval(sel, (el) => el.scrollIntoView({ block: 'center' })); await page.hover(sel); }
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
    // the Home Screen app (navigator.standalone): the cap over the top inset; scrolling down the title bar slides away under it and the section nav stops
    // below it; a little back up and the title bar returns with back to top. A status bar is drawn where the system draws its own (24 px), over the cap:
    // on a phone, the 24 px the app keeps where the system reports no inset; on the iPad, the 56 px inset iPadOS 26 reports
    for (const [w, h, sat, dark] of [[390, 844, 0, false], [390, 844, 0, true], [820, 1180, 56, false], [820, 1180, 56, true]]) {
      const t = w + '-' + (dark ? 'dark' : 'light');
      const { ctx, page } = await newPage(browser, { width: w, height: h }, { dark, dsf: 2, reduce: true, initScript: () => { Object.defineProperty(navigator, 'standalone', { get: () => true }); } });
      await page.goto(BASE + '#/m5'); await settle(page); await page.waitForTimeout(300);
      if (sat) await page.addStyleTag({ content: 'html.is-app { --sat: ' + sat + 'px !important; }' });
      await page.evaluate(() => { const s = document.createElement('div'); s.innerHTML = '<span>9:41</span><span>100%</span>';
        Object.assign(s.style, { position: 'fixed', top: '0', left: '0', right: '0', height: '24px', zIndex: '2147483647', display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 20px', font: '600 12px system-ui, sans-serif', color: 'var(--fg-strong)', pointerEvents: 'none' });
        document.body.append(s); });
      await page.evaluate(() => { const el = document.getElementById('shortcuts'); scrollTo(0, el.getBoundingClientRect().top + scrollY - 260); }); await page.waitForTimeout(300);
      await page.evaluate(() => scrollBy(0, 200)); await page.waitForTimeout(400);
      await page.screenshot({ path: join(SHOTS, 'app-down-' + t + '.png') });
      await page.evaluate(() => scrollBy(0, -60)); await page.waitForTimeout(400);
      await page.screenshot({ path: join(SHOTS, 'app-up-' + t + '.png') });
      await ctx.close();
    }
    // the scrollbars, in a browser that shows them: the page, the sidebar, a chip tab row
    {
      const sb = await chromium.launch({ ignoreDefaultArgs: ['--hide-scrollbars'] });
      for (const [w, h, dark, sec] of [[1280, 800, false, 'rules'], [1280, 800, true, 'rules'], [390, 844, false, 'types'], [390, 844, true, 'types']]) {
        const { ctx, page } = await newPage(sb, { width: w, height: h }, { dark, dsf: 2, reduce: true });
        await page.goto(BASE + '#/m5'); await settle(page); await page.waitForTimeout(300);
        await page.evaluate((i) => { const el = document.getElementById(i); scrollTo(0, el.getBoundingClientRect().top + scrollY - 120); }, sec); await page.waitForTimeout(300);
        await page.evaluate(() => scrollBy(0, -30)); await page.waitForTimeout(300);
        await page.screenshot({ path: join(SHOTS, 'scrollbars-' + w + '-' + (dark ? 'dark' : 'light') + '.png') });
        await ctx.close();
      }
      await sb.close();
    }
    // frames of the motion, slowed ten times: a card opening, a switch to the next card, closing (390 dark, 1280 light)
    for (const [w, h, dark] of [[390, 844, true], [1280, 800, false]]) {
      const t = w + '-' + (dark ? 'dark' : 'light');
      const { ctx, page } = await newPage(browser, { width: w, height: h }, { dark, dsf: 2 });
      await page.goto(BASE + '#/m5'); await settle(page); await page.evaluate(() => document.fonts.ready);
      for (let k = 0; k < 2; k++) { await page.evaluate(() => { const el = document.getElementById('rules'), nb = document.querySelector('.secnav').getBoundingClientRect().bottom; scrollTo(0, el.getBoundingClientRect().top + scrollY - nb - 12); }); await page.waitForTimeout(500); }
      const cdp = await ctx.newCDPSession(page); await cdp.send('Animation.enable'); await cdp.send('Animation.setPlaybackRate', { playbackRate: 0.1 });
      const film = async (name, act, at) => { const t0 = Date.now(); await act();
        for (const [k, ms] of at.entries()) { const wait = ms - (Date.now() - t0); if (wait > 0) await page.waitForTimeout(wait); await page.screenshot({ path: join(SHOTS, 'motion-' + t + '-' + name + '-' + (k + 1) + '.png') }); } };
      await film('open', () => page.evaluate(() => document.querySelector('#m5-rule-3 .ccard-btn').click()), [150, 1000, 1800, 2600, 4000]);
      await film('switch', () => page.evaluate(() => document.querySelector('#rules .bv-next').click()), [600, 1600, 2600, 4600]);
      await film('close', () => page.evaluate(() => document.querySelector('#rules .bv-x').click()), [150, 1000, 1800, 2600, 4000]);
      await ctx.close();
    }
  }
} finally {
  await browser.close();
  server.close();
}
console.log(problems ? problems + ' problem(s) found.' : 'All page checks passed.');
process.exit(problems ? 1 : 0);
