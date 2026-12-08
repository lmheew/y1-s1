// Browser check for index.html: KaTeX render errors, console errors, sideways scroll,
// the drawer, the theme, progress storage, every practice generator, the labs, the exam page and the quizzes.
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
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1, colorScheme: opts.dark ? 'dark' : 'light' });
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

// The sealed sheets: with SITE_PASSWORD, the key a device remembers after an unlock (the same as the study site's)
const PW = process.env.SITE_PASSWORD || '';
const BOX = JSON.parse(/Q\.box = (\{.*\});\n\/\* SEALED:END/.exec(readFileSync(join(ROOT, 'index.html'), 'utf8'))[1]);
let RAW = '';
if (PW) {
  const c = globalThis.crypto.subtle, base = await c.importKey('raw', new TextEncoder().encode(PW.toLowerCase().replace(/[\s-]+/g, '')), 'PBKDF2', false, ['deriveBits']);
  RAW = Buffer.from(await c.deriveBits({ name: 'PBKDF2', salt: Buffer.from(BOX.salt, 'base64'), iterations: BOX.iter, hash: 'SHA-256' }, base, 256)).toString('base64');
}
const opened = (page) => page.waitForFunction(() => window.LA && LA.QUIZ && !LA.QUIZ.lockedNos().length, null, { timeout: 20000 });

const ROUTES = ['#/', '#/m1', '#/m2', '#/m3', '#/m4', '#/m5', '#/m6', '#/m7', '#/m8', '#/m9', '#/lab/transform', '#/lab/rref', '#/lab/det', '#/exam', '#/quizzes', '#/quizzes/11', '#/quizzes/12', '#/quizzes/run', '#/quizzes/99', '#/nope'];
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
