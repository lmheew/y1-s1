// Safety net for the public site: fails if a formula or sentence that exists only in the private in-class sheets or
// past midterms appears on a public Math page (the exam pages, math/<exam>/index.html, and the picker, math/index.html),
// or in the Linear Algebra study app (linear-algebra-app/index.html, whose maths is raw TeX in its scripts; its sealed box is left out).
// Wording the public follow-ups share on purpose ("Compute the limits of the following") is not counted. Needs the
// private sources: run `node src/math/build.mjs open` first.
//   node src/math/leakcheck.mjs
import fs from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

const SRC = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(SRC, '..', '..');
const inclass = path.join(SRC, 'private', 'inclass.mjs');
if (!fs.existsSync(inclass)) { console.error('error: src/math/private/inclass.mjs is missing; run `node src/math/build.mjs open` first.'); process.exit(1); }
const { quizzes } = await import(pathToFileURL(inclass).href);
// every page's past papers: private/past.mjs (Calculus midterm 1) and private/past-<page>.mjs
const pastFiles = fs.readdirSync(path.join(SRC, 'private')).filter((f) => /^past(-[\w-]+)?\.mjs$/.test(f));
const past = [];
for (const f of pastFiles) past.push(...(await import(pathToFileURL(path.join(SRC, 'private', f)).href)).past);
// the other pages' in-class sheets: private/inclass-<page>.mjs (Calculus midterm 2's, Linear Algebra's)
const inclassFiles = fs.readdirSync(path.join(SRC, 'private')).filter((f) => /^inclass-[\w-]+\.mjs$/.test(f));
const intQuizzes = [];
// (with the earlier years' quizzes some of them keep, `pastQuizzes`)
for (const f of inclassFiles) {
  const m = await import(pathToFileURL(path.join(SRC, 'private', f)).href);
  intQuizzes.push(...m.quizzes, ...(m.pastQuizzes || []));
}
// every private question, in-class (every exam page) or past paper
const privateQs = [...quizzes.flatMap((q) => q.qs), ...intQuizzes.flatMap((q) => q.qs), ...past.flatMap((p) => p.qs)];
const MATH = path.join(ROOT, 'math');
const exams = fs.readdirSync(MATH, { withFileTypes: true }).filter((d) => d.isDirectory() && fs.existsSync(path.join(MATH, d.name, 'index.html')))
  .map((d) => path.join('math', d.name, 'index.html'));
if (!exams.length) { console.error('error: found no exam pages (math/<exam>/index.html); update leakcheck.mjs to match the site'); process.exit(1); }
let pub = '', index = '';
for (const f of [path.join('math', 'index.html'), ...exams]) {
  const page = fs.readFileSync(path.join(ROOT, f), 'utf8');
  // tabs built on first open travel as text (<script id="lazy-…">): include them so they are checked too
  const lazy = [...page.matchAll(/<script type="text\/x-lazy-html" id="lazy-\w+">([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  if (exams.includes(f) && !lazy.length) { console.error(`error: found no lazy tabs in ${f}; update leakcheck.mjs to match the page`); process.exit(1); }
  pub += page.replace(/<script type="application\/json" id="search-index">[\s\S]*?<\/script>/, '') + lazy.join('\n') + '\n';
  index += (page.match(/<script type="application\/json" id="search-index">([\s\S]*?)<\/script>/) || [, '[]'])[1];
}
// the public sources of the exam pages with notes: wording they print on purpose doesn't count
const shared = ['content.mjs', 'followups.mjs', 'extras.mjs', 'integrals/content.mjs', 'integrals/followups.mjs', 'integrals/extras.mjs',
  'linear-algebra/content.mjs', 'linear-algebra/followups.mjs', 'linear-algebra/extras.mjs']
  .map((f) => fs.readFileSync(path.join(SRC, f), 'utf8')).join('\n');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// the study app: its source as written (String.raw TeX) and with the backslashes of ordinary JS strings undone; the sealed box is ciphertext
const appFile = path.join(ROOT, 'linear-algebra-app', 'index.html');
if (!fs.existsSync(appFile)) { console.error('error: linear-algebra-app/index.html is missing; update leakcheck.mjs to match the site'); process.exit(1); }
const appSrc = fs.readFileSync(appFile, 'utf8');
if (!/\/\* SEALED:BEGIN \*\/[\s\S]*?\/\* SEALED:END \*\//.test(appSrc)) { console.error('error: the study app has no sealed box markers; update leakcheck.mjs to match it'); process.exit(1); }
const appRaw = appSrc.replace(/\/\* SEALED:BEGIN \*\/[\s\S]*?\/\* SEALED:END \*\//, '');
const app = appRaw + '\n' + appRaw.replace(/\\\\/g, '\\');
let leaks = 0, checked = 0, appLeaks = 0;
for (const x of privateQs) {
  const src = [x.stem, ...x.parts, ...x.answer, x.sol].join('\n');
  const maths = [...src.matchAll(/\$\$([\s\S]*?)\$\$|\$([^$]*)\$/g)].map((m) => (m[1] || m[2]).trim()).filter((t) => t.length >= 10);
  const words = src.split(/\$\$[\s\S]*?\$\$|\$[^$]*\$/).map((s) => s.replace(/\*\*/g, '').replace(/\s+/g, ' ').replace(/^[\s.,:;]+/, '').trim())
    .filter((s) => s.length >= 30);
  for (const t of maths) {
    if (shared.includes(t)) continue;
    checked++;
    if (pub.includes('encoding="application/x-tex">' + esc(t))) { leaks++; console.log('formula in the public page:', t); }
    if (app.includes(t)) { appLeaks++; console.log('formula in the Linear Algebra study app:', t); }
  }
  for (const t of words) {
    if (shared.includes(t)) continue;
    checked++;
    if (pub.includes(esc(t))) { leaks++; console.log('text in the public page:', t); }
    if (app.includes(t) || app.includes(esc(t))) { appLeaks++; console.log('text in the Linear Algebra study app:', t); }
  }
}
// the in-class sheets' (rq11-q1), the past papers' (p2025-q1), the earlier years' quizzes' (pq-p25-14-q1) and the class
// materials' (pq-c40-q1, pq-d100-q1) question ids
const ids = (pub.match(/id="(rq\d+|p\d{4}\w*|pq-[a-z]+\d*(-\d\d)?)-q\d+"/g) || []).length + (index.match(/"id":"(rq\d+|p\d{4}\w*|pq-[a-z]+\d*(-\d\d)?)-q\d+"/g) || []).length;
console.log(`checked ${checked} private formulas and sentences (${quizzes.length + intQuizzes.length} in-class sheets in inclass.mjs, ${inclassFiles.join(', ')}, and ${past.length} past papers in ${pastFiles.join(', ')}) against ${exams.length + 1} pages: ${leaks} in public; private question ids: ${ids}`);
console.log(`and against the Linear Algebra study app (linear-algebra-app/index.html, its sealed box left out): ${appLeaks} in it`);
process.exit(leaks || ids || appLeaks ? 1 : 0);
