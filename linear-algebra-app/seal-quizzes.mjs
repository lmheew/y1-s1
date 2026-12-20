// Seals the in-class quiz sheets into the app (the Q.box line of la-quiz-data in index.html) with the study site's
// password and salt, so the site's password opens them, and so does a key the site remembered on a device.
//   SITE_PASSWORD='…' node src/math/build.mjs open            (once: decrypts src/math/private/)
//   SITE_PASSWORD='…' node linear-algebra-app/seal-quizzes.mjs
// It joins each sheet retyped in src/math/private/inclass-linear-algebra.mjs (the site's copy: this year's `quizzes`, and
// the earlier years' `pastQuizzes`, by id) with its kinds and numbers from src/math/private/app-quizzes.mjs (by quiz number
// or id, then by question label), and seals nothing if a sheet's answers don't check against its own
// numbers, if the public shapes in la-quiz-data aren't the sheet's, or if any of the sheet is readable elsewhere in
// index.html. The past papers (src/math/private/past-linear-algebra.mjs, the site's pastFile) go in too, each with its
// note and questions, as Q.papers lists them (their titles, minutes and points are public, as on the site), and none of
// them may be readable outside the box either. It leaves index.html as it is when the sealed sheets haven't changed.
// Run it again after a `rekey`.
// Never commit src/math/private/ or the password.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { deriveKey, sealBox, openBox, unb64, normalize, readJSON } from '../src/shared/build-lib.mjs';

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, '..');
const fail = (m) => { console.error('seal-quizzes: ' + m); process.exit(1); };
const PW = process.env.SITE_PASSWORD || '';
if (!normalize(PW)) fail("set SITE_PASSWORD (the study site's password).");

// the key: the site's salt, and a password that opens the site's own locked file (a typo can't seal the sheets away)
const site = readJSON(path.join(root, 'math/linear-algebra/locked.json'));
if (!site) fail('math/linear-algebra/locked.json is missing.');
const ring = { salt: unb64(site.salt), iter: site.iter };
ring.key = await deriveKey(PW, ring.salt, ring.iter);
try { await openBox(ring.key, site); } catch { fail("that password does not open the study site's locked files. Check it for typos."); }

const PRIV = path.join(root, 'src/math/private'), inclassF = path.join(PRIV, 'inclass-linear-algebra.mjs'), appF = path.join(PRIV, 'app-quizzes.mjs');
if (!existsSync(inclassF) || !existsSync(appF)) fail('src/math/private/ is not open (or has no app-quizzes.mjs): run `SITE_PASSWORD=… node src/math/build.mjs open` first.');
const { quizzes, pastQuizzes = [] } = await import(pathToFileURL(inclassF).href);
const { appQuizzes } = await import(pathToFileURL(appF).href);
const pastF = path.join(PRIV, 'past-linear-algebra.mjs');
if (!existsSync(pastF)) fail('src/math/private/past-linear-algebra.mjs is missing: open src/math/private/ first.');
const { past: papers } = await import(pathToFileURL(pastF).href);

const FILE = path.join(here, 'index.html');
let html = readFileSync(FILE, 'utf8');
const ctx = vm.createContext({ console });
for (const [, id, code] of html.matchAll(/<script id="(la-[\w-]+)">([\s\S]*?)<\/script>/g)) if (!id.startsWith('la-app')) vm.runInContext(code, ctx, { filename: id + '.js' });
const Q = ctx.LA.QUIZ;

const data = { quizzes: {}, past: {}, papers: {} }, problems = [];
// this year's sheets by number, then the earlier years' by id (Q.past: their public entries in la-quiz-data)
const all = Q.sheets.map((s) => [s, quizzes.find((x) => x.no === s.no), appQuizzes[s.no], 'Quiz ' + s.no, data.quizzes, s.no])
  .concat((Q.past || []).map((s) => [s, pastQuizzes.find((x) => x.id === s.id), appQuizzes[s.id], s.name, data.past, s.id]));
for (const [s, sq, aq, where, into, key] of all) {
  if (!sq) { problems.push(where + ': not retyped in inclass-linear-algebra.mjs'); continue; }
  if (!aq) { problems.push(where + ': no kinds and numbers in app-quizzes.mjs'); continue; }
  const qs = sq.qs.map((q) => (aq[q.label] ? { label: q.label, kind: aq[q.label].kind, params: aq[q.label].params, stem: q.stem, parts: q.parts || [], answer: q.answer, sol: q.sol } : null));
  if (qs.some((q) => !q)) { problems.push(where + ': a question has no kind and numbers in app-quizzes.mjs'); continue; }
  if (qs.length !== s.shape.length) problems.push(where + ': the sheet has ' + qs.length + ' questions, its public shape ' + s.shape.length);
  qs.forEach((q, i) => {
    const sh = s.shape[i], got = JSON.stringify(Q.shapeOf(q.kind, q.params));
    if (!sh || sh.label !== q.label || sh.kind !== q.kind) problems.push(where + ' ' + q.label + ': its public shape names another question or kind');
    else if (got !== JSON.stringify(sh.like)) problems.push(where + ' ' + q.label + ': the public shape should be ' + got);
    for (const [what, ok] of Q.verifyReal(q)) if (!ok) problems.push(where + ' ' + q.label + ': ' + what);
  });
  into[key] = qs;
}

// the past papers, as Q.papers lists them: the same title, minutes and points as the private file
for (const s of Q.papers || []) {
  const pp = papers.find((x) => x.id === s.id);
  if (!pp) { problems.push('past paper ' + s.id + ': not in past-linear-algebra.mjs'); continue; }
  const pts = pp.qs.reduce((t, q) => t + q.pts.reduce((a, b) => a + b, 0), 0);
  if (pp.title !== s.title || pp.minutes !== s.minutes || pts !== s.points || (pp.group === 'midterm' ? 'xmas' : 'final') !== s.group) problems.push('past paper ' + s.id + ': its public title, minutes, points or group differ from the private file');
  data.papers[s.id] = { focus: pp.focus || '', qs: pp.qs.map((q) => ({ label: q.label, topic: q.topic || '', stem: q.stem, labels: q.labels || null, parts: q.parts || [], pts: q.pts, answer: q.answer, sol: q.sol, params: {} })) };
}
if ((Q.papers || []).length !== papers.length) problems.push('Q.papers lists ' + (Q.papers || []).length + ' past papers, the private file ' + papers.length);

// nothing of a sheet may be readable outside the sealed box: its stems, its solutions, its matrices, its numbers
const SEAL = /(\/\* SEALED:BEGIN \*\/\n)Q\.box = (.*);(\n\/\* SEALED:END \*\/)/;
if (!SEAL.test(html)) fail('index.html has no SEALED:BEGIN … SEALED:END slot in la-quiz-data.');
const squash = (t) => String(t).replace(/\s+/g, '');
const open = squash(html.replace(SEAL, ''));
for (const [no, qs] of [...Object.entries(data.quizzes), ...Object.entries(data.past), ...Object.entries(data.papers).map(([k, v]) => [k, v.qs])]) for (const q of qs) {
  const text = [q.stem, ...(q.parts || []), ...q.answer, q.sol].join(' ');
  // a matrix with at least 4 entries, and a list of at least 4 numbers: smaller ones (a point such as (1,3)) are too common to tell
  // (and with a digit in it: a matrix of letters such as (a b; c d) is the course's notation); a stem with no maths in
  // it is an instruction any sheet may print ("Calculate the following determinants.")
  const big = (m) => (m.match(/&|\\\\/g) || []).length >= 3 && /\d/.test(m);
  const nums = (v) => { const f = [v].flat(Infinity); return f.length >= 4 && f.every((x) => typeof x === 'number'); };
  const bits = [...(/\$/.test(q.stem) ? [['the stem', q.stem]] : []), ['the solution', q.sol], ...[...text.matchAll(/\\begin\{[pv]matrix\}[\s\S]*?\\end\{[pv]matrix\}/g)].filter((m) => big(m[0])).map((m) => ['a matrix', m[0]]),
    ...Object.entries(q.params).flatMap(([k, v]) => (k === 'mats' ? v.map((x) => [k, x]) : [[k, v]])).filter(([k, v]) => k !== 'parts' && k !== 'hide' && Array.isArray(v) && nums(v)).map(([, v]) => ['its numbers', JSON.stringify(v)])];
  for (const [what, b] of bits) if (open.includes(squash(b))) problems.push((/^p\d{4}/.test(no) ? 'Past paper ' : 'Quiz ') + no + ' ' + q.label + ': ' + what + ' is readable in index.html outside the sealed box: ' + b.slice(0, 60));
}
if (problems.length) fail('nothing sealed:\n  ' + problems.join('\n  '));

const cur = SEAL.exec(html)[2];
if (cur !== 'null') {
  try {
    const box = JSON.parse(cur);
    if (box.salt === site.salt && box.iter === site.iter && JSON.stringify(await openBox(ring.key, box)) === JSON.stringify(data)) {
      console.log('The sealed sheets in index.html are up to date (Quiz ' + Object.keys(data.quizzes).join(', ') + ', ' + Object.keys(data.past).join(', ') + ', and the past papers ' + Object.keys(data.papers).join(', ') + ').');
      process.exit(0);
    }
  } catch { /* another key or salt: seal again */ }
}
const box = await sealBox(ring, data);
html = html.replace(SEAL, (m, a, b, c) => a + 'Q.box = ' + JSON.stringify(box) + ';' + c);
writeFileSync(FILE, html);
console.log('Sealed Quiz ' + Object.keys(data.quizzes).join(', ') + ', the earlier years\' ' + Object.keys(data.past).join(', ') + ' and the past papers ' + Object.keys(data.papers).join(', ') + ' into linear-algebra-app/index.html, every answer checked.');
