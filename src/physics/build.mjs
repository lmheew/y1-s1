// Builds the Physics section (Engineering Physics 1) of the study site, the way src/math/build.mjs builds Math. All
// math is pre-rendered with KaTeX (vendored), so the build needs no network and no npm install.
//
//   node src/physics/build.mjs site     writes physics/index.html (the exam picker), each exam page (PAGES: the
//                                       midterm and the final), physics/assets/, and each page's locked.json
//                                       (physics/<page>/locked.json) when SITE_PASSWORD is set
//   node src/physics/build.mjs open     decrypts src/physics/private.sealed.json into src/physics/private/
//   node src/physics/build.mjs seal     encrypts src/physics/private/ into src/physics/private.sealed.json
//   node src/physics/build.mjs rekey    re-encrypts with NEW_SITE_PASSWORD; run it right after Math's `rekey`
//
// The exercise sheets from class are private, like Math's in-class quizzes: their source (src/physics/private/,
// git-ignored) is in the repository only encrypted, and the site gets each page's sheets as physics/<page>/locked.json
// (the midterm's exercise days and past midterms; the final's exercise days), opened in the browser with the password. Physics uses Math's password and Math's salt, so the key a device remembers for one
// subject opens the other too. Without SITE_PASSWORD the build keeps the current locked.json as it is.
//
// The pages run on the shared page script and style (src/math/page.js and page.css, with the calculator and the
// back-to-top button) in Physics colours (physics.css). They use the KaTeX fonts in math/assets/fonts.
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import { fmtDate, esc, tex, inline, items, blocks, plain, entry, solToggle, lazyTab, sessionSetup, practiceButtons, nightTools, nightLink, band, addedAttr, meta, timerHTML, unlockForm, katexCSS, FONT_LINKS,
  indexScript, readAll, KATEX_TWEAK, hash, writeIfChanged, THEME_EARLY, HEAD_COMMON, ogTags, unb64, normalize, readJSON, deriveKey,
  sealBox, openBox, PICKER_CSS, PICKER_JS, SB_EDGE, SB_FOOT, ring, MARU } from '../shared/build-lib.mjs';
import { TAB_ICONS, UI_ICONS, subjectSwitch } from '../shared/icons.mjs';
import { chapters, EXAMS, BADGE, CH_ICONS, EXAM_ICONS } from './content.mjs';
import { sets } from './quizzes.mjs';
import { summary, habits, SUMMARY_ADDED } from './summary.mjs';
import { fgroups, constants, trig, FORMULAS_ADDED } from './formulas.mjs';
import { practice, TIERS, PRACTICE_ADDED } from './practice.mjs';
import { mocks, MOCKS_ADDED } from './mocks.mjs';
import { figHTML } from './figures.mjs';
import * as FIN from './final/content.mjs';
import * as FIN_SUMMARY from './final/summary.mjs';
import * as FIN_FORMULAS from './final/formulas.mjs';
import * as FIN_PRACTICE from './final/practice.mjs';
import * as FIN_QUIZZES from './final/quizzes.mjs';

const SRC = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(SRC, '..', '..');
const PHYS = path.join(ROOT, 'physics');
const ASSETS = path.join(PHYS, 'assets');
const lockedOf = (P) => path.join(PHYS, P.dir, 'locked.json'); // a page's locked sheets
const SEALED = path.join(SRC, 'private.sealed.json');
const PRIVATE = path.join(SRC, 'private');
const MATH_LOCKED = path.join(ROOT, 'math', 'derivatives', 'locked.json'); // the salt both subjects use
const MATH_FONTS = path.join(ROOT, 'math', 'assets', 'fonts');
const rel = (p) => path.relative(ROOT, p);
const fail = (msg) => { console.error('error: ' + msg); process.exit(1); };
const SITE = JSON.parse(fs.readFileSync(path.join(ROOT, 'site.json'), 'utf8'));

// ---------- the exam pages ----------
// Each page has its own chapters, Summary, Formulas and Practice, its band texts and its settings for page.js (`conf`,
// see the top of src/math/page.js: `store` keeps its practice marks and open tab, `seen` its key in study-seen).
// Both have the quiz sheets: the practice sets (`sets`) and the exercise days from class, locked (`exFile`, the private
// module that holds them). The midterm also has the mocks and the past midterms (`pastFile`, locked); the final has no
// mocks yet, so its Exams say what is coming (`soon`).
const MIDTERM = {
  id: 'midterm', dir: 'midterm', exam: 'Physics midterm', span: 'Chapters 1–8', spanHTML: '<span class="nw">Chapters 1–8</span>',
  chapters, summary, habits, SUMMARY_ADDED, fgroups, constants, trig, FORMULAS_ADDED, practice, TIERS, PRACTICE_ADDED, sets, mocks, MOCKS_ADDED,
  added: [...sets.map((s) => s.added), SUMMARY_ADDED, FORMULAS_ADDED, PRACTICE_ADDED, MOCKS_ADDED],
  exFile: 'exercises.mjs', pastFile: 'past.mjs',
  conf: { name: 'Physics midterm', store: 'ep1-midterm-review', seen: 'physics', home: 'summary', scores: 'ep1-mock-scores',
    suggest: ['projectile', 'friction', 'cross product', 'work', 'potential energy', 'mock'], tryWords: '"friction" or "vector"' },
  brand: 'Midterm · Chapters 1–8', brandLabel: 'EP1 Review, Physics midterm, go to Summary', title: 'EP1 Midterm Review',
  description: 'Review for the Engineering Physics 1 midterm (Chapters 1–8): a summary of every module with worked examples, practice problems in three tiers, the formulas, the exercise-day sheets and practice sets with worked answers, mock midterms and past midterms.',
  og: {
    title: 'EP1 Review · Physics midterm (Chapters 1–8)',
    description: 'Unofficial review notes for the Engineering Physics 1 midterm: module summaries with worked examples, practice problems, formulas, quiz sheets and mock midterms.',
    image: 'og-physics-midterm.png',
    alt: 'EP1 Review, Engineering Physics 1 midterm, Chapters 1 to 8: summary, practice, formulas, quizzes and exams',
  },
  practiceLede: (n) => `${n} problems, chapter by chapter, in three tiers: Foundation, Application and Advanced, the exam-style ones in the manner of the exercise days. Try each on paper, open the worked answer, then mark how it went.`,
  nightLede: 'One page for the night before the midterm: the exam-day habits, then each chapter’s core formulas (★★★) and common mistakes, and the values to know without a calculator. Read it once more, or print it.',
};
const FINAL = {
  id: 'final', dir: 'final', exam: 'Physics final', span: 'Chapters 15–20', spanHTML: '<span class="nw">Chapters 15–20</span>',
  chapters: FIN.chapters, summary: FIN_SUMMARY.summary, habits: FIN_SUMMARY.habits, SUMMARY_ADDED: FIN_SUMMARY.SUMMARY_ADDED,
  fgroups: FIN_FORMULAS.fgroups, constants: FIN_FORMULAS.constants, trig: FIN_FORMULAS.trig, FORMULAS_ADDED: FIN_FORMULAS.FORMULAS_ADDED,
  practice: FIN_PRACTICE.practice, TIERS: FIN_PRACTICE.TIERS, PRACTICE_ADDED: FIN_PRACTICE.PRACTICE_ADDED, sets: FIN_QUIZZES.sets, mocks: [], MOCKS_ADDED: '',
  added: [...FIN_QUIZZES.sets.map((s) => s.added), FIN_SUMMARY.SUMMARY_ADDED, FIN_FORMULAS.FORMULAS_ADDED, FIN_PRACTICE.PRACTICE_ADDED],
  exFile: 'exercises-final.mjs', mockTitle: 'Mock finals',
  conf: { name: 'Physics final', store: 'ep1-final-review', seen: 'physics-final', home: 'summary', scores: 'ep1-final-mock-scores',
    suggest: ['simple harmonic motion', 'standing wave', 'Doppler', 'decibel', 'first law', 'entropy'], tryWords: '"pendulum" or "entropy"' },
  brand: 'Final · Chapters 15–20', brandLabel: 'EP1 Review, Physics final, go to Summary', title: 'EP1 Final Review',
  description: 'Review for the Engineering Physics 1 final (Chapters 15–20): a summary of every module with worked examples and the date of its class, practice problems in three tiers, the formulas, and the exercise-day sheets and practice sets with worked answers.',
  og: {
    title: 'EP1 Review · Physics final (Chapters 15–20)',
    description: 'Unofficial review notes for the Engineering Physics 1 final: module summaries with worked examples, practice problems, formulas and quiz sheets.',
    image: 'og-physics-final.png',
    alt: 'EP1 Review, Engineering Physics 1 final, Chapters 15 to 20: summary, practice, formulas and quizzes',
  },
  summaryLede: 'Every module of <span class="nw">Chapters 15–20</span> in a few short points, each with a worked example that opens one step at a time and the date of its class, and the common mistakes of each chapter. The modules the class schedule leaves out are marked.',
  practiceLede: (n) => `${n} problems, chapter by chapter, in three tiers: Foundation, Application and Advanced, the Advanced ones closest to an exam. Try each on paper, open the worked answer, then mark how it went.`,
  nightLede: 'One page for the night before the final: the exam-day habits, then each chapter’s core formulas (★★★) and common mistakes, and the values to know without a calculator. Read it once more, or print it.',
  examsLede: 'Upcoming exams with a countdown, and the night-before sheet. Mock finals follow once the exam’s format is known.',
  soon: {
    // the exercise days on the schedule whose sheets aren't here yet (see buildSite: the sheets list their lectures)
    exercises: (have) => {
      const next = FIN.EX_DAYS.filter(([n]) => !have.some((x) => x.sub.startsWith(`Lecture ${n} `)));
      return next.length ? `The class schedule has ${next.length === 1 ? 'one more exercise day' : 'more exercise days'}: ${next.map(([n, d]) => `Class ${n}, ${new Date(d + 'T12:00:00+09:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Asia/Tokyo' })}`).join(' and ')}. ${next.length === 1 ? 'Its sheet comes' : 'Their sheets come'} here after class.` : '';
    },
    mocks: 'Mock finals come here once the exam’s format is known.',
  },
};
const PAGES = [MIDTERM, FINAL];
// "Last updated": the newest of the page's `added` dates and the Physics (or all) What's new dates, except entries that
// link to another Physics page (the midterm, the first page, takes the entries that link nowhere in particular)
const OTHER_PAGES = (P) => PAGES.filter((Q) => Q !== P).map((Q) => `physics/${Q.dir}/`);
for (const P of PAGES) {
  P.updated = [...SITE.news.filter((n) => (n.subject === 'physics' || n.subject === 'all') && !OTHER_PAGES(P).some((o) => (n.link || '').startsWith(o))
    && (P === MIDTERM || (n.link || '').startsWith(`physics/${P.dir}/`))).map((n) => n.date), ...P.added]
    .filter(Boolean).sort().pop() || '2026-11-01';
}
const LAST_UPDATED = PAGES.map((P) => P.updated).sort().pop(); // the picker's

// ---------- markup ----------
// plain text for search (the shared texPlain knows Greek letters, unit vectors and vector arrows)
const plainP = plain;
// The blocks of a stem or a solution. A paragraph followed by "- " lines in the same block is split there, so the
// lines become a list under it (and, in a solution, one step each); a block that is only [[fig:id]] is that figure.
const splitLists = (src) => src.trim().split(/\n\s*\n/).flatMap((b) => {
  const out = [];
  let cur = [];
  for (const ln of b.split('\n')) {
    if (ln.trimStart().startsWith('- ') && cur.length && !cur[0].trimStart().startsWith('- ')) { out.push(cur.join('\n')); cur = []; }
    cur.push(ln);
  }
  if (cur.length) out.push(cur.join('\n'));
  return out;
});
const blocksF = (src) => splitLists(src).map((b) => {
  const m = b.trim().match(/^\[\[fig:([\w-]+)\]\]$/);
  return m ? figHTML(m[1]) : blocks(b);
}).join('');
const figsHTML = (fig) => {
  const ids = fig ? [].concat(fig) : [];
  return ids.length > 1 ? `<div class="pfig-row">${ids.map(figHTML).join('')}</div>` : ids.map(figHTML).join('');
};
const printTools = `<div class="sheet-tools"><button type="button" class="linkbtn print-btn" data-print="paper">${UI_ICONS.print}<span>Print paper</span></button><button type="button" class="linkbtn print-btn" data-print="key">${UI_ICONS.print}<span>Print with answers</span></button></div>`;

// One problem of a sheet: "Problem 3" with its topic, the stem and figures, the parts labelled like the sheet (3-1,
// 3-2; `labels` overrides them), and the answer box with the worked steps (one step per block of `sol`).
function problemHTML(sh, p, index, searchExtra) {
  const no = p.no;
  const id = `${sh.id}-p${no.replace('.', '-')}`;
  const labels = p.labels || p.parts.map((_, i) => `${no}-${i + 1}`);
  if (labels.length !== p.parts.length) throw new Error(`${id}: ${labels.length} labels for ${p.parts.length} parts`);
  if (p.answer.length !== Math.max(1, p.parts.length)) throw new Error(`${id}: ${p.answer.length} answers for ${p.parts.length} parts`);
  index.push(entry('Quizzes', 'quizzes', id, `${sh.title} · Problem ${no} — ${p.topic}`, plainP([p.stem || '', ...p.parts].join(' ')),
    plainP(p.answer.join(' ')) + ' ' + searchExtra));
  const long = labels.some((l) => l.length > 4);
  const parts = p.parts.length
    ? `<ol class="parts${long ? ' long' : ''}">${p.parts.map((t, i) => `<li><span class="pn">${esc(labels[i])}</span><span class="pt">${inline(t)}</span></li>`).join('')}</ol>` : '';
  const ans = `<div class="answer"><span class="lbl">Answer</span><ul>${p.answer.map((a, i) => (p.parts.length
    ? `<li><b class="al">${esc(labels[i])}</b><span>${inline(a)}</span></li>` : `<li class="solo">${inline(a)}</li>`)).join('')}</ul></div>`;
  return `
    <div class="rq prq" id="${id}">
      <div class="rq-head"><b class="ql">Problem ${esc(no)}</b><span class="qtopic-wrap"><span class="qtopic">${esc(p.topic)}</span></span></div>
      ${p.stem ? `<div class="stem">${blocksF(p.stem)}</div>` : ''}${figsHTML(p.fig)}${parts}
      <div class="reveal">${solToggle('Show answer', 'Hide answer', ans + `<div class="steps">${blocksF(p.sol)}</div>`)}</div>
    </div>`;
}
function sheetHTML(sh, seg, visible, index, searchExtra) {
  return `
  <article class="sheet psheet" id="${sh.id}" data-seg="${seg}"${visible ? '' : ' hidden'}${addedAttr(sh)}>
    <header class="sheet-head">
      <div><h3 class="sheet-title">${esc(sh.title)}</h3><p class="sheet-sub">${meta([...sh.sub.split(' · '), `${sh.problems.length} problems`])}</p></div>
      ${timerHTML(0)}
    </header>
    ${sh.focus ? `<p class="focus">${inline(sh.focus)}</p>` : ''}
    ${printTools}
    ${sh.problems.map((p) => problemHTML(sh, p, index, searchExtra)).join('')}
  </article>`;
}
// ---------- Summary: each module's key ideas and its worked example ----------
// A worked example: the problem, its parts (a), (b) …, and the answer with the worked steps (one step per block).
function exampleHTML(c, no, title, ex, index) {
  const id = `su-${c.id}-x${no.replace('-', '')}`;
  const labels = ex.parts.map((_, i) => `(${String.fromCharCode(97 + i)})`);
  if (ex.answer.length !== Math.max(1, ex.parts.length)) throw new Error(`${id}: ${ex.answer.length} answers for ${ex.parts.length} parts`);
  index.push(entry('Summary', 'summary', id, `Worked example ${no} — ${title}`, plainP([ex.stem || '', ...ex.parts].join(' ')),
    'example worked ' + plainP(ex.answer.join(' ')) + ' ' + c.keys));
  const parts = ex.parts.length
    ? `<ol class="parts">${ex.parts.map((t, i) => `<li><span class="pn">${labels[i]}</span><span class="pt">${inline(t)}</span></li>`).join('')}</ol>` : '';
  const ans = `<div class="answer"><span class="lbl">Answer</span><ul>${ex.answer.map((a, i) => (ex.parts.length
    ? `<li><b class="al">${labels[i]}</b><span>${inline(a)}</span></li>` : `<li class="solo">${inline(a)}</li>`)).join('')}</ul></div>`;
  return `
    <article class="wex prq" id="${id}">
      <div class="rq-head"><b class="ql">Worked example</b><span class="qtopic-wrap"><span class="qtopic">${esc(no)}</span></span></div>
      ${ex.stem ? `<div class="stem">${blocksF(ex.stem)}</div>` : ''}${figsHTML(ex.fig)}${parts}
      <div class="reveal">${solToggle('Show solution', 'Hide solution', ans + `<div class="steps">${blocksF(ex.sol)}</div>`)}</div>
    </article>`;
}
// a bold label at the start of a point, as plain text for search
const pointLabel = (it) => (it.match(/^\*\*(.+?)\*\*/) || [, ''])[1].replace(/[:.]$/, '').replace(/\$[^$]*\$/g, (m) => plainP(m));
// A module's class on the schedule (the final's chapters): [class number, date] (and a note, such as 'online, on demand',
// shown after the date), or null when the schedule leaves the
// module out, which also leaves it off the exam (the professor, 17 Nov 2026); the midterm's modules have no third entry
// and show no line.
const classDay = ([n, d, note]) => `Class ${n} · ` + new Date(`${d}T12:00:00+09:00`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Asia/Tokyo' })
  + (note ? ` · ${note}` : '');
const OFF_EXAM = 'Not on the exam';
function moduleHTML(S, c, [no, title, when], index) {
  const m = S[c.id].mods.find((x) => x.no === no);
  if (!m) throw new Error(`summary.mjs has no module ${no}`);
  const keys = when === null ? `${c.keys} not on the exam not on the class schedule` : when ? `${c.keys} ${classDay(when)}` : c.keys;
  const ideas = items(m.ideas).map((it, i) => {
    const id = `su-${c.id}-${no.replace('-', '')}-k${i + 1}`;
    index.push(entry('Summary', 'summary', id, `${pointLabel(it) || 'Key idea'} — ${no} ${title}`, plainP(it.replace(/^\*\*.+?\*\*\s*/, '')), keys));
    return `<li id="${id}">${inline(it, false)}</li>`;
  }).join('');
  const whenHTML = when === undefined ? '' : `
    <p class="smod-when${when ? '' : ' off'}">${when ? `${UI_ICONS.calendar}<span>${esc(classDay(when))}</span>` : `<span class="xtag">${OFF_EXAM}</span><span>The class schedule leaves it out, and it isn’t on the final.</span>`}</p>`;
  return `
  <div class="smod${when === null ? ' unlisted' : ''}" id="su-${c.id}-m${no.replace('-', '')}">
    <h3 class="smod-h"><span class="mod-no">${esc(no)}</span>${esc(title)}</h3>${whenHTML}
    <ul class="ideas">${ideas}</ul>
    ${exampleHTML(c, no, title, m.ex, index)}
  </div>`;
}

// ---------- Formulas: one row per formula, with its importance or an Extra tag ----------
const STARS = { 3: ['★★★', 'Core, used all the time'], 2: ['★★', 'Key result'], 1: ['★', 'Supporting'] };
function formulaRow(id, [name, t, s, note], where, keys, index) {
  if (s !== 'x' && !STARS[s]) throw new Error(`${id}: importance must be 1, 2, 3 or 'x', not ${s}`);
  index.push(entry('Formulas', 'formulas', id, `${name} — ${where}`, plainP('$' + t + '$') + (note ? ' · ' + plainP(note) : ''),
    'formula ' + (s === 'x' ? 'extra ' : '') + keys));
  const tag = s === 'x' ? '<span class="xtag">Extra</span>'
    : `<span class="stars" title="${STARS[s][1]}"><span class="sr">${STARS[s][1]}</span><span aria-hidden="true">${STARS[s][0]}</span></span>`;
  return `<div class="frow${s === 'x' ? ' fx' : ''}" id="${id}"><span class="fname">${esc(name)} ${tag}</span><div class="fmath">${tex('\\displaystyle ' + t, false)}</div>${note ? `<p class="fnote">${inline(note, false)}</p>` : ''}</div>`;
}

// ---------- Exams: a mock midterm, timed and marked by the parts you tick (page.js), like Math's ----------
const MOCK_FOCUS = 'Work on paper, without notes or a calculator. When the time is up, open each answer and tick the parts you got right. The real paper doesn’t give points; here every problem counts 10.';
const sumPts = (q) => q.pts.reduce((a, b) => a + b, 0);
const word = (n) => ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][n] || String(n);
// A problem of a mock or a past paper. Parts are labelled 1-1, 1-2 … unless `labels` gives the paper's own ((a), 1-1a);
// an empty label is a problem that is one question.
function mockQuestion(m, q, qi, index, keys = 'mock midterm exam practice test') {
  const id = `${m.id}-p${q.no}`;
  const labels = q.labels || q.parts.map((_, i) => `${q.no}-${i + 1}`);
  if (q.answer.length !== q.parts.length || q.pts.length !== q.parts.length || labels.length !== q.parts.length) throw new Error(`${id}: parts, labels, points and answers don't match`);
  index.push(entry('Exams', 'exams', id, `${m.title} · Problem ${q.no} — ${q.topic}`, plainP([q.stem || '', ...q.parts].join(' ')),
    plainP(q.answer.join(' ')) + ' ' + keys));
  const long = labels.some((l) => l.length > 4);
  const parts = `<ol class="parts${long ? ' long' : ''}">${q.parts.map((t, i) => (labels[i] ? `<li><span class="pn">${esc(labels[i])}</span>` : '<li class="solo">') + `<span class="pt">${inline(`${t} (${q.pts[i]}pt)`)}</span></li>`).join('')}</ol>`;
  const ans = `<div class="answer"><span class="lbl">Answer</span><ul>${q.answer.map((a, i) => (labels[i] ? `<li><b class="al">${esc(labels[i])}</b>` : '<li class="solo">') + `<span>${inline(a)}</span></li>`).join('')}</ul></div>`;
  const marks = q.pts.map((p, pi) => `<button type="button" class="mk" data-k="${qi + 1}.${pi + 1}" data-pts="${p}" aria-pressed="false">${labels[pi] ? esc(labels[pi]) + ' · ' : ''}${p} pt</button>`).join('');
  return `
    <div class="rq prq" id="${id}">
      <div class="rq-head"><b class="ql">Problem ${esc(q.no)}</b><span class="qtopic-wrap"><span class="qtopic">${esc(q.topic)}</span></span><span class="pts">${sumPts(q)} pt</span></div>
      ${q.stem ? `<div class="stem">${blocksF(q.stem)}</div>` : ''}${figsHTML(q.fig)}${parts}
      <div class="reveal">${solToggle('Show answer', 'Hide answer', ans + `<div class="steps">${blocksF(q.sol)}</div>`, `
      <div class="mkrow"><span>Tick what you got right:</span>${marks}</div>`)}</div>
    </div>`;
}
function mockSheet(m, mi, index) {
  const points = m.qs.reduce((t, q) => t + sumPts(q), 0);
  return `
  <article class="sheet mock" id="${m.id}" data-seg="${mi}" data-mock="${m.id}" data-total="${points}"${mi === 0 ? '' : ' hidden'} data-added="${MOCKS_ADDED}">
    <header class="sheet-head">
      <div><h3 class="sheet-title">${esc(m.title)}</h3><p class="sheet-sub">${meta(['Chapters 1–8', `${m.qs.length} problems`, `${m.minutes} min`, `${points} pt`])}</p></div>
      ${timerHTML(m.minutes * 60)}
    </header>
    <p class="print-only print-score">Score: <span class="blank"></span> / ${points} pt</p>
    <p class="focus">${MOCK_FOCUS}</p>
    ${printTools}
    ${m.qs.map((q, qi) => mockQuestion(m, q, qi, index)).join('')}
    <div class="scorebar"><span class="score"><b class="score-val">0</b> / ${points} pt</span><span class="score-note">from the parts you ticked</span><button type="button" class="linkbtn mk-clear">Clear ticks</button></div>
  </article>`;
}

// A past midterm paper (private/past.mjs): timed, printed and marked like a mock, locked like the exercise days.
const PAST_FOCUS = 'A real midterm paper, retyped, with worked answers added. The paper gives no time limit or points, so the timer and the points here are estimates: every problem counts 10. Work on paper, without notes or a calculator, then open each answer and tick the parts you got right.';
const PAST_KEYS = 'past midterm exam previous year real paper';
const pastPoints = (p) => p.qs.reduce((t, q) => t + sumPts(q), 0);
function pastSheet(p, seg, visible, index) {
  const points = pastPoints(p);
  return `
  <article class="sheet mock" id="${p.id}" data-seg="${seg}" data-mock="${p.id}" data-total="${points}"${visible ? '' : ' hidden'}${addedAttr(p)}>
    <header class="sheet-head">
      <div><h3 class="sheet-title">${esc(p.title)}</h3><p class="sheet-sub">${meta([...p.sub.split(' · '), `${p.qs.length} problems`, `${p.minutes} min`, `${points} pt`])}</p></div>
      ${timerHTML(p.minutes * 60)}
    </header>
    <p class="print-only print-score">Score: <span class="blank"></span> / ${points} pt</p>
    <p class="focus">${p.focus ? inline(p.focus) : PAST_FOCUS}</p>
    ${printTools}
    ${p.qs.map((q, qi) => mockQuestion(p, q, qi, index, PAST_KEYS)).join('')}
    <div class="scorebar"><span class="score"><b class="score-val">0</b> / ${points} pt</span><span class="score-note">from the parts you ticked</span><button type="button" class="linkbtn mk-clear">Clear ticks</button></div>
  </article>`;
}
const pastMeta = (p) => ({ id: p.id, seg: p.seg, title: p.title, sub: p.sub, n: p.qs.length, minutes: p.minutes, points: pastPoints(p), added: p.added || '' });
const pastLockPanel = (x, seg, visible) => `
  <article class="sheet lock" id="${x.id}" data-seg="${seg}"${visible ? '' : ' hidden'}${addedAttr(x)}>
    <header class="sheet-head"><div><h3 class="sheet-title">${esc(x.title)}</h3><p class="sheet-sub">${meta([...x.sub.split(' · '), `${x.n} problems`, `${x.minutes} min`, `${x.points} pt`])}</p></div></header>
    ${unlockForm(x.id, 'The past midterms are locked, with the same password as the exercise sheets. The mock midterms above are open to everyone.')}
  </article>`;

// what the page shows of a locked sheet: its title and a password panel (also kept readable in locked.json)
const sheetMeta = (sh) => ({ id: sh.id, seg: sh.seg, title: sh.title, sub: sh.sub, n: sh.problems.length, added: sh.added || '' });
const lockPanel = (x, seg, visible) => `
  <article class="sheet lock" id="${x.id}" data-seg="${seg}"${visible ? '' : ' hidden'}${addedAttr(x)}>
    <header class="sheet-head"><div><h3 class="sheet-title">${esc(x.title)}</h3><p class="sheet-sub">${meta([...x.sub.split(' · '), `${x.n} problems`])}</p></div></header>
    ${unlockForm(x.id, 'The exercise sheets from class are locked, with the same password as Math’s in-class sheets. The practice sets are open to everyone.')}
  </article>`;

// ---------- an exam page ----------
// exercises: the page's exercise days (src/physics/private/<P.exFile>), or null when they aren't available, in which case
// exList (from locked.json) says what to draw password panels for; past and pastLocked the same for the past midterms
// (src/physics/private/past.mjs). locked: true for the site.
function render(P, { exercises = null, past = null, locked = false, exList = [], pastLocked = [] } = {}) {
  const { chapters, summary, habits, SUMMARY_ADDED, fgroups, constants, trig, FORMULAS_ADDED, practice, TIERS, PRACTICE_ADDED, sets, mocks, MOCKS_ADDED } = P;
  const INDEX = [], PRIV = [], sheets = {};

  // Summary: a tile per chapter; for each chapter, every module's key ideas and worked example, then "Watch out"
  const tilesHTML = chapters.map((c) => `<button type="button" class="tile" data-goto="summary" data-target="su-${c.id}">${CH_ICONS[c.id]}<span class="tile-k">Chapter ${c.no}</span><span class="tile-t">${esc(c.title)}</span></button>`).join('')
    + `<button type="button" class="tile" data-goto="summary" data-target="su-habits">${CH_ICONS.habits}<span class="tile-k">Before the exam</span><span class="tile-t">Exam-day habits</span></button>`;
  const summaryHTML = chapters.map((c) => {
    const s = summary[c.id];
    if (!s) throw new Error(`summary.mjs has no chapter ${c.id}`);
    const stray = s.mods.filter((m) => !c.modules.some(([no]) => no === m.no));
    if (stray.length) throw new Error(`summary.mjs: ${stray.map((m) => m.no).join(', ')} not among the modules of chapter ${c.no} (content.mjs)`);
    const watch = items(s.watch).map((it, i) => {
      const id = `su-${c.id}-w${i + 1}`;
      INDEX.push(entry('Summary', 'summary', id, `Watch out — Chapter ${c.no}, ${c.title}`, plainP(it), 'mistake slip ' + c.keys));
      return `<li id="${id}">${inline(it, false)}</li>`;
    }).join('');
    return `
<section class="unit" id="su-${c.id}" data-added="${SUMMARY_ADDED}">
  <header class="unit-head">${CH_ICONS[c.id]}<div><p class="kicker">${meta([`Chapter ${c.no}`, c.mods, c.dates].filter(Boolean))}</p><h2>${esc(c.title)}</h2></div></header>
  ${c.modules.map((mod) => moduleHTML(summary, c, mod, INDEX)).join('')}
  <div class="watch"><h3>Watch out</h3><ul>${watch}</ul></div>
</section>`;
  }).join('') + `
<section class="habits" id="su-habits"><h2 class="deco">Exam-day habits</h2><ul>${items(habits).map((it, i) => {
    const id = `su-habits-${i + 1}`;
    INDEX.push(entry('Summary', 'summary', id, 'Exam-day habit', plainP(it), 'exam habit tip'));
    return `<li id="${id}">${inline(it, false)}</li>`;
  }).join('')}</ul></section>`;

  // Practice: each chapter's problems in three tiers, with marks and progress rings (page.js), as on the Math page.
  // A problem's id, the key for its saved mark, is "<chapter>.<position>" (practice.mjs).
  let nPractice = 0;
  const TIER = Object.fromEntries(TIERS.map(([t, name]) => [t, name]));
  const practiceHTML = chapters.map((c) => {
    const probs = practice[c.id];
    if (!probs) throw new Error(`practice.mjs has no chapter ${c.id}`);
    const stray = probs.filter((p) => !TIER[p.tier]);
    if (stray.length) throw new Error(`practice.mjs, chapter ${c.no}: unknown tier ${stray[0].tier}`);
    const card = (p, pi) => {
      nPractice++;
      const id = `${c.no}.${pi + 1}`, elId = `prob-${c.no}-${pi + 1}`;
      const labels = p.parts.map((_, i) => `(${String.fromCharCode(97 + i)})`);
      if (p.answer.length !== Math.max(1, p.parts.length)) throw new Error(`practice ${id}: ${p.answer.length} answers for ${p.parts.length} parts`);
      INDEX.push(entry('Practice', 'practice', elId, `Practice · Chapter ${c.no} · Q.${pi + 1} — ${p.topic}`, plainP([p.stem || '', ...p.parts].join(' ')),
        `${TIER[p.tier]} ${plainP(p.answer.join(' '))} ${c.keys}`));
      const parts = p.parts.length
        ? `<ol class="parts">${p.parts.map((t, i) => `<li><span class="pn">${labels[i]}</span><span class="pt">${inline(t)}</span></li>`).join('')}</ol>` : '';
      const ans = `<div class="answer"><span class="lbl">Answer</span><ul>${p.answer.map((a, i) => (p.parts.length
        ? `<li><b class="al">${labels[i]}</b><span>${inline(a)}</span></li>` : `<li class="solo">${inline(a)}</li>`)).join('')}</ul></div>`;
      const sol = solToggle('Show answer', 'Hide answer', ans + `<div class="steps">${blocksF(p.sol)}</div>`, `
      <div class="markrow"><span>How did it go?</span>
        <button type="button" class="mbtn" data-mark="got" aria-pressed="false"><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="5.5"/></svg>Got it</button>
        <button type="button" class="mbtn" data-mark="review" aria-pressed="false"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2v12M4 3h8l-2 3 2 3H4"/></svg>Review again</button>
      </div>`);
      return `
  <article class="prob prq" id="${elId}" data-id="${id}" data-state="none">
    <header class="prob-head"><span class="qno">${MARU}Q.${pi + 1}</span><span class="src">${esc(p.topic)}</span><span class="state-tag" aria-live="polite"></span></header>
    ${p.stem ? `<div class="stem">${blocksF(p.stem)}</div>` : ''}${figsHTML(p.fig)}${parts}
    <div class="reveal">${sol}</div>
  </article>`;
    };
    const tiers = TIERS.map(([t, name, note]) => {
      const list = probs.map((p, pi) => [p, pi]).filter(([p]) => p.tier === t);
      return list.length ? `
  <div class="ptier ptier-${t}"><h3 class="ptier-h"><span class="tier-tag">${esc(name)}</span><span class="tier-note">${esc(note)} · ${list.length} problems</span></h3>
  <div class="probs">${list.map(([p, pi]) => card(p, pi)).join('')}</div></div>` : '';
    }).join('');
    return `
<section class="punit" id="p${c.id}" data-added="${PRACTICE_ADDED}">
  <header class="punit-head"><div><p class="kicker">${meta([`Chapter ${c.no}`, c.mods])}</p><h2>${esc(c.title)}</h2></div><span class="ucount">0/${probs.length}</span></header>
  ${tiers}
</section>`;
  }).join('');
  const unitRings = chapters.map((c) => `<button type="button" class="uring" data-goto="practice" data-target="p${c.id}" data-unit="p${c.id}" aria-label="Practice for Chapter ${c.no}: ${esc(c.title)}">${ring(17, '', 'ring-sm')}<span class="uring-no">${c.no}</span><span class="uring-count">0/${practice[c.id].length}</span></button>`).join('');
  const practiceTab = `
<div class="overview">
  <div class="ov-main">
    <div class="ring-big-wrap">${ring(38, 'ring-all', 'ring-lg')}<span class="ring-center"><b id="ring-all-text">0/${nPractice}</b><small>got it</small></span></div>
    <div class="ov-side">
      <ul class="legend"><li><i class="k-got"></i><b id="ov-got">0</b> got it</li><li><i class="k-rev"></i><b id="ov-rev">0</b> to review</li><li><i class="k-un"></i><b id="ov-un">${nPractice}</b> not marked</li></ul>
      ${practiceButtons}
    </div>
  </div>
  <div class="urings" aria-label="Jump to a chapter">${unitRings}</div>
</div>
${sessionSetup(chapters.map((c) => [`p${c.id}`, String(c.no), `Chapter ${c.no}: ${c.title}`]), 'Chapters', TIERS.map(([t, name]) => [t, name]))}
<p class="tier-legend">${TIERS.map(([t, name, note]) => `<span class="nw"><span class="tier-tag tier-${t}">${esc(name)}</span> ${esc(note.toLowerCase())}</span>`).join(' · ')}</p>
<div class="filters" role="group" aria-label="Show">
  <button type="button" class="chip" data-filter="all" aria-pressed="true">All</button>
  <button type="button" class="chip" data-filter="review" aria-pressed="false">To review</button>
  <button type="button" class="chip" data-filter="unmarked" aria-pressed="false">Not marked</button>
</div>
<p class="empty-note" id="empty-note" hidden></p>
${practiceHTML}
<div class="reset-row"><button type="button" class="linkbtn" id="reset">Clear all marks</button><span>Marks are saved in this browser only.</span></div>`;

  // Formulas: the values to know (special angles, constants), then each chapter by module, then its extras
  const evCell = (v) => (v === null ? '<td class="na"><span class="sr">undefined</span></td>' : `<td>${tex('\\displaystyle ' + v, false)}</td>`);
  const evAngle = ([t, d]) => `${tex(t, false)}<span class="deg">${esc(d)}</span>`;
  const trigWide = `<table class="exact exact-wide"><thead><tr><th scope="col"><span class="sr">Function</span></th>${trig.angles.map((a) => `<th scope="col">${evAngle(a)}</th>`).join('')}</tr></thead>
  <tbody>${trig.rows.map(([f, vals]) => `<tr><th scope="row">${tex(f, false)}</th>${vals.map(evCell).join('')}</tr>`).join('')}</tbody></table>`;
  const trigTall = `<table class="exact exact-tall"><thead><tr><th scope="col">${tex('\\theta', false)}</th>${trig.rows.map(([f]) => `<th scope="col">${tex(f + '\\theta', false)}</th>`).join('')}</tr></thead>
  <tbody>${trig.angles.map((a, i) => `<tr><th scope="row">${evAngle(a)}</th>${trig.rows.map(([, vals]) => evCell(vals[i])).join('')}</tr>`).join('')}</tbody></table>`;
  INDEX.push(entry('Formulas', 'formulas', 'fg-values', 'Special angles — sin, cos, tan', 'sin, cos and tan of 0°, 30°, 37°, 45°, 53°, 60° and 90°; 37° and 53° from the 3-4-5 triangle',
    'trig table no calculator exact values 3-4-5 triangle sin37 cos37'));
  let nFormulas = 0;
  const valuesHTML = `
<section class="fgroup" id="fg-values" data-added="${FORMULAS_ADDED}">
  <h2><span class="kicker">No calculator</span>Values to know</h2>
  <h3 class="fmod"><span class="mod-no">Angles</span>Special angles</h3>
  <div class="table-wrap">${trigWide}${trigTall}</div>
  <p class="exact-note">${inline(String.raw`$37^\circ$ and $53^\circ$ are the angles of the 3-4-5 right triangle: $\sin37^\circ\approx\frac{3}{5}$ and $\cos37^\circ\approx\frac{4}{5}$, to within half a percent. A slash means undefined: $\tan90^\circ$ doesn't exist.`, false)}</p>
  <h3 class="fmod"><span class="mod-no">Constants</span>Constants and units</h3>
  <div class="frows">${constants.map((r, i) => { nFormulas++; return formulaRow(`f-v-${i + 1}`, r, 'Values to know', 'constant unit', INDEX); }).join('')}</div>
</section>`;
  const formulasHTML = valuesHTML + chapters.map((c) => {
    const g = fgroups.find((x) => x.id === c.id);
    if (!g) throw new Error(`formulas.mjs has no chapter ${c.id}`);
    const stray = g.mods.filter((m) => !c.modules.some(([no]) => no === m.no));
    if (stray.length) throw new Error(`formulas.mjs: ${stray.map((m) => m.no).join(', ')} not among the modules of chapter ${c.no} (content.mjs)`);
    let n = 0;
    const row = (r, where) => { nFormulas++; return formulaRow(`f-${c.id}-${++n}`, r, where, c.keys, INDEX); };
    const mods = c.modules.map(([no, title, when]) => {
      const m = g.mods.find((x) => x.no === no);
      if (!m) throw new Error(`formulas.mjs has no module ${no}`);
      const off = when === null ? ` <span class="xtag">${OFF_EXAM}</span>` : '';
      return `<h3 class="fmod"><span class="mod-no">${esc(no)}</span>${esc(title)}${off}</h3><div class="frows">${m.rows.map((r) => row(r, `${no} ${title}`)).join('')}</div>`;
    }).join('');
    const extra = g.extra.length ? `<h3 class="fmod fmod-x"><span class="mod-no">Extra</span>Helpful results not printed in the book</h3><div class="frows">${g.extra.map(([name, t, note]) => row([name, t, 'x', note], `Chapter ${c.no}, extra`)).join('')}</div>` : '';
    return `
<section class="fgroup" id="fg-${c.id}" data-added="${FORMULAS_ADDED}">
  <h2><span class="kicker">${meta([`Chapter ${c.no}`, c.mods])}</span>${esc(c.title)}</h2>
  ${mods}${extra}
</section>`;
  }).join('');

  // Quizzes: the exercise days from class (locked on the site) and the practice sets, each group behind a switcher
  const list = exercises ? exercises.map(sheetMeta) : exList;
  let exSheets = '';
  list.forEach((x, i) => {
    const full = exercises && exercises.find((e) => e.id === x.id);
    if (full) {
      const html = sheetHTML(full, String(i), i === 0, locked ? PRIV : INDEX, 'exercise day in-class class sheet real');
      if (locked) { sheets[x.id] = html.trim(); exSheets += lockPanel(x, String(i), i === 0); } else exSheets += html;
    } else exSheets += lockPanel(x, String(i), i === 0);
  });
  const lockMark = locked && list.length ? `<span class="seg-lock">${UI_ICONS.lock}</span>` : '';
  const soonBox = (text) => `<p class="soon-box">${UI_ICONS.calendar}<span>${esc(text)}</span></p>`;
  const segBtns = (items, mark) => items.map((x, i) => `<button type="button" class="seg-btn" role="tab" data-seg="${i}" aria-controls="${x.id}" aria-selected="${i === 0}">${esc(x.seg)}${mark}</button>`).join('');
  const setSheets = sets.map((sh, i) => sheetHTML(sh, String(i), i === 0, INDEX, 'practice set new problems')).join('');
  const nextEx = P.soon && P.soon.exercises ? P.soon.exercises(list) : '';
  const quizzesHTML = `
<nav class="qjump" aria-label="Jump to a group"><button type="button" class="chip" data-goto="quizzes" data-target="ex">Exercise days</button><button type="button" class="chip" data-goto="quizzes" data-target="sets">Practice sets</button></nav>
<section class="qgroup mockgroup" id="ex">
  <header class="qg-head"><p class="kicker">From class, retyped with worked answers</p><h2>Exercise days</h2></header>
  <div class="seg" role="tablist" aria-label="Exercise days">${segBtns(list, lockMark)}</div>
  ${exSheets}${nextEx ? `
  ${soonBox(nextEx)}` : ''}
</section>
<section class="qgroup mockgroup" id="sets">
  <header class="qg-head"><p class="kicker">The same format, new problems</p><h2>Practice sets</h2></header>
  <div class="seg" role="tablist" aria-label="Practice sets">${segBtns(sets, '')}</div>
  ${setSheets}
</section>
${locked && list.length ? '<div class="reset-row lockrow" id="lockrow" hidden><button type="button" class="linkbtn" id="lock-again">Lock again</button><span>The exercise sheets are open in this browser.</span></div>' : ''}`;

  // Exams: upcoming exams (site.json; page.js counts down) and the mock midterms, timed and marked like Math's, then the
  // past midterms, locked like the exercise days
  const mockSheets = mocks.map((m, mi) => mockSheet(m, mi, INDEX)).join('');
  const pList = past ? past.map(pastMeta) : pastLocked;
  let pastSheets = '';
  pList.forEach((x, i) => {
    const full = past && past.find((p) => p.id === x.id);
    if (full) {
      const html = pastSheet(full, String(i), i === 0, locked ? PRIV : INDEX);
      if (locked) { sheets[x.id] = html.trim(); pastSheets += pastLockPanel(x, String(i), i === 0); } else pastSheets += html;
    } else pastSheets += pastLockPanel(x, String(i), i === 0);
  });
  const pastMark = locked && pList.length ? `<span class="seg-lock">${UI_ICONS.lock}</span>` : '';
  const pastHTML = pList.length ? `
    <section class="qgroup mockgroup" id="past">
      <header class="qg-head"><p class="kicker">Real papers, retyped with worked answers</p><h2>Past midterms</h2></header>
      <div class="seg" role="tablist" aria-label="Past midterms">${pList.map((x, i) =>
    `<button type="button" class="seg-btn" role="tab" data-seg="${i}" aria-controls="${x.id}" aria-selected="${i === 0}">${esc(x.seg)}${pastMark}<span class="seg-score"></span></button>`).join('')}</div>
      ${pastSheets}
    </section>` : '';
  const upcomingHTML = SITE.exams.filter((x) => x.subject === 'physics').map((x) => `
      <li class="up-item" data-date="${esc(x.date || '')}" data-time="${esc(x.time || '')}">
        <span class="up-cal" aria-hidden="true">${UI_ICONS.calendar}</span>
        <span class="up-main"><b class="up-name">${esc(x.name)}</b><span class="up-when">${x.date ? '' : 'Date to be announced'}</span></span>
        <span class="up-left" aria-live="off"></span>
      </li>`).join('');
  const mocksInner = mocks.length ? `<div class="seg" role="tablist" aria-label="Mock midterms">${mocks.map((m, mi) =>
    `<button type="button" class="seg-btn" role="tab" data-seg="${mi}" aria-controls="${m.id}" aria-selected="${mi === 0}">${esc(m.seg)}<span class="seg-score"></span></button>`).join('')}</div>
      ${mockSheets}` : soonBox(P.soon.mocks);
  const examsHTML = `
    <section class="exam-up" id="ex-upcoming">
      <h2 class="sec-title">Upcoming exams</h2>
      <ul class="up-list">${upcomingHTML}</ul>
      ${nightLink('The core formulas, the common mistakes and the exam-day habits on one page')}
    </section>
    <section class="qgroup mockgroup" id="mocks">
      <header class="qg-head"><p class="kicker">Practice under exam conditions</p><h2>${P.mockTitle || 'Mock midterms'}</h2></header>
      ${mocksInner}
    </section>${pastHTML}`;

  const TABS = [['summary', 'Summary'], ['practice', 'Practice'], ['formulas', 'Formulas'], ['quizzes', 'Quizzes'], ['exams', 'Exams']];
  const newest = (dates) => dates.filter(Boolean).sort().pop() || '';
  const NEWEST = { summary: SUMMARY_ADDED, practice: PRACTICE_ADDED, formulas: FORMULAS_ADDED,
    quizzes: newest([...sets.map((s) => s.added), ...list.map((x) => x.added)]), exams: newest([MOCKS_ADDED, ...pList.map((x) => x.added)]) };
  const formulasTab = `
<div class="testbar">
  <button type="button" class="pill" id="test-btn" aria-pressed="false">${UI_ICONS.eye}<span>Test me</span></button>
  <p class="test-hint">Hides every formula and value. Say it to yourself, then tap to check.</p>
  <button type="button" class="linkbtn" id="test-reset" hidden>Hide all again</button>
</div>
${nightLink('Only the ★★★ formulas, with each chapter’s common mistakes, to read the night before')}
<p class="flegend"><span class="nw"><span class="stars" aria-hidden="true">★★★</span> core, used all the time</span> · <span class="nw"><span class="stars" aria-hidden="true">★★</span> key result</span> · <span class="nw"><span class="stars" aria-hidden="true">★</span> supporting</span> · <span class="nw"><span class="xtag">Extra</span> not printed in the book</span></p>
${formulasHTML}`;
  // The night before: the exam-day habits, then for each chapter its core (★★★) formulas and its "Watch out" list,
  // then the values to know. A view without a tab (#night); it prints as it is. No search entries: it repeats
  // what Summary and Formulas hold.
  const nrow = ([name, t]) => `<div class="nrow"><span class="nname">${esc(name)}</span><div class="nmath">${tex('\\displaystyle ' + t, false)}</div></div>`;
  const nlist = (src) => items(src).map((it) => `<li>${inline(it, false)}</li>`).join('');
  const nightHTML = `
${nightTools}
<section class="nsec" id="nt-habits"><h2><span class="kicker">On the day</span>Exam-day habits</h2><ul class="nhabits">${nlist(habits)}</ul></section>
${chapters.map((c) => {
    const g = fgroups.find((x) => x.id === c.id);
    const mods = c.modules.filter(([, , when]) => when !== null) // what the schedule leaves out isn't on the exam
      .map(([no, title]) => [no, title, g.mods.find((m) => m.no === no).rows.filter((r) => r[2] === 3)]).filter(([, , rows]) => rows.length);
    return `<section class="nsec" id="nt-${c.id}"><h2><span class="kicker">Chapter ${c.no}</span>${esc(c.title)}</h2>
  ${mods.map(([no, title, rows]) => `<h3 class="fmod"><span class="mod-no">${esc(no)}</span>${esc(title)}</h3><div class="nrows">${rows.map(nrow).join('')}</div>`).join('')}
  <div class="watch"><h3>Watch out</h3><ul>${nlist(summary[c.id].watch)}</ul></div></section>`;
  }).join('\n')}
<section class="nsec" id="nt-values"><h2><span class="kicker">No calculator</span>Values to know</h2>
  <div class="table-wrap">${trigWide}${trigTall}</div>
  <div class="nrows">${constants.filter((r) => r[2] === 3).map(nrow).join('')}</div></section>`;
  const LAZY = { practice: practiceTab, formulas: formulasTab, quizzes: quizzesHTML, exams: examsHTML, night: nightHTML };
  const lazyBox = (v) => `<div class="wrap content" data-lazy="${v}"><p class="lazy-wait">Loading…</p></div>`;
  const lazyScripts = Object.entries(LAZY).map(([v, html]) => lazyTab(v, html)).join('\n');
  const nSets = sets.length, nEx = list.length;
  const body = `
<header class="appbar"><div class="wrap appbar-row">
  <a class="brand" href="#summary" aria-label="${esc(P.brandLabel)}">${BADGE}<span class="brand-text"><b>EP1 Review</b><small>${esc(P.brand)}</small></span></a>
  <div class="appbar-actions">
    ${subjectSwitch('math', '../../math/')}
    <button type="button" class="icon-btn" id="theme-btn" data-mode="system" aria-label="Theme: system. Tap to change."><span class="t-system">${UI_ICONS.system}</span><span class="t-light">${UI_ICONS.light}</span><span class="t-dark">${UI_ICONS.dark}</span></button>
    <button type="button" class="icon-btn" id="search-btn" aria-label="Search everything">${UI_ICONS.search}</button>
  </div>
</div></header>

${SB_FOOT}
<nav class="tabbar" aria-label="Sections" data-updated="${P.updated}"><div class="tabbar-row" role="tablist">
  ${TABS.map(([v, l]) => `<button type="button" class="tab" role="tab" id="tab-${v}" data-view="${v}" aria-controls="view-${v}" aria-selected="${v === P.conf.home}"${NEWEST[v] ? ` data-newest="${NEWEST[v]}"` : ''}>${TAB_ICONS[v]}<span>${l}</span></button>`).join('')}
</div></nav>

<main%MAIN_ATTRS%>
  <section id="view-summary" class="view" role="tabpanel" aria-labelledby="tab-summary">
    ${band('Summary', 'まとめ', P.summaryLede || `Every module of ${P.spanHTML} in a few short points, each with a worked example that opens one step at a time, and the common mistakes of each chapter.`)}
    <div class="wrap content">
      <nav class="tiles" aria-label="Chapters">${tilesHTML}</nav>
      ${summaryHTML}
    </div>
  </section>

  <section id="view-practice" class="view" role="tabpanel" aria-labelledby="tab-practice" hidden>
    ${band('Practice', '練習問題', P.practiceLede(nPractice))}
    ${lazyBox('practice')}
  </section>

  <section id="view-formulas" class="view" role="tabpanel" aria-labelledby="tab-formulas" hidden>
    ${band('Formulas', '公式集', `The formulas of ${P.spanHTML}, module by module and marked by importance, with helpful extras the book doesn’t print and the values to know without a calculator.`)}
    ${lazyBox('formulas')}
  </section>

  <section id="view-quizzes" class="view" role="tabpanel" aria-labelledby="tab-quizzes" hidden>
    ${band('Quizzes', '小テスト', P.quizzesLede || `${nEx === 1 ? 'The exercise-day sheet' : `The ${word(nEx)} exercise-day sheets`} from class${locked && nEx ? ' <span class="nw">(password needed)</span>' : ''} and ${word(nSets)} practice sets in the same format, each with worked answers that open one step at a time. Start the timer and work on paper, without notes or a calculator.`)}
    ${lazyBox('quizzes')}
  </section>

  <section id="view-exams" class="view" role="tabpanel" aria-labelledby="tab-exams" hidden>
    ${band('Exams', '試験', P.examsLede || `Upcoming exams with a countdown, ${pList.length ? '' : 'and '}${word(mocks.length)} mock midterms in the exam’s format (<span class="nw">six problems</span> in <span class="nw">60 minutes</span>)${pList.length ? `, and ${word(pList.length)} past midterms${locked ? ' <span class="nw">(password needed)</span>' : ''}` : ''}. Start the timer, work on paper, then open the answers and mark your paper.`)}
    ${lazyBox('exams')}
  </section>

  <section id="view-night" class="view night" aria-label="Night-before sheet" hidden>
    ${band('Night before', '直前チェック', P.nightLede)}
    ${lazyBox('night')}
  </section>
</main>
${lazyScripts}
`;
  return { body, INDEX, PRIV, sheets, exList: list, pastList: pList, hasLocks: locked && (list.length > 0 || pList.length > 0), nSets, nEx, nPast: pList.length, nFormulas, nPractice, nMocks: mocks.length };
}

function foot(P) {
  return `
<footer class="site-foot"><div class="wrap">
  <p class="deco cheer">Good luck in your studies!</p>
  <p class="foot-links"><a href="../">← All exams</a> <a href="../../">All subjects</a></p>
  <p class="fine">Study notes for Engineering Physics 1. Not an official Kyoto University of Advanced Science page. Every answer was checked numerically before publishing.</p>
  <p class="fine">Last updated <time datetime="${P.updated}">${fmtDate(P.updated)}</time>.</p>
  <p class="fine">Math typeset with KaTeX (<a href="../../src/vendor/katex/LICENSE.txt">MIT License</a>).</p>
</div></footer>

<div class="search-sheet" id="search" role="dialog" aria-modal="true" aria-label="Search" hidden>
  <div class="search-bar"><div class="wrap search-row">
    <label class="search-field">${UI_ICONS.search}<input id="search-input" type="search" placeholder="Search problems, topics, chapters" autocomplete="off" enterkeyhint="search"></label>
    <button type="button" class="icon-btn" id="search-close" aria-label="Close search">${UI_ICONS.close}</button>
  </div></div>
  <div class="wrap search-results" id="search-results"></div>
</div>`;
}

// ---------- shared files: one stylesheet and one script for every Physics page, named with ?v=<hash> ----------
const MATH_SRC = path.join(ROOT, 'src', 'math'), SHARED = path.join(ROOT, 'src', 'shared');
const CSS_FILES = [path.join(MATH_SRC, 'page.css'), path.join(SHARED, 'calculator.css'), path.join(SHARED, 'totop.css'), path.join(SRC, 'physics.css'), path.join(SHARED, 'looks.css')];
const JS_FILES = [path.join(MATH_SRC, 'page.js'), path.join(SHARED, 'totop.js'), path.join(SHARED, 'calculator.js')];
function writeAssets() {
  const fonts = [];
  // the KaTeX fonts are Math's shared copies, so a device that has visited Math already has them
  const kcss = katexCSS((name) => { fonts.push(name); return `../../math/assets/fonts/${name}.woff2`; });
  for (const f of fonts) if (!fs.existsSync(path.join(MATH_FONTS, f + '.woff2'))) fail(`math/assets/fonts/${f}.woff2 is missing: build Math first (node src/math/build.mjs site).`);
  const note = (from) => `/* Built by src/physics/build.mjs from ${from}. Don't edit it here: change the sources and build again. */\n`;
  const css = note('src/math/page.css, src/shared/calculator.css, src/shared/totop.css, src/physics/physics.css, src/shared/looks.css and KaTeX') + readAll(CSS_FILES) + '\n' + kcss + '\n' + KATEX_TWEAK + '\n';
  const js = note('src/math/page.js, src/shared/totop.js and src/shared/calculator.js') + readAll(JS_FILES) + '\n';
  writeIfChanged(path.join(ASSETS, 'physics.css'), css);
  writeIfChanged(path.join(ASSETS, 'physics.js'), js);
  return { css: `physics.css?v=${hash(css)}`, js: `physics.js?v=${hash(js)}`, fonts };
}

// ---------- encryption: Math's password and salt ----------
// The key for SITE_PASSWORD, from the salt of Math's locked file. It must open Math's files (one password for the whole
// site) and, unless checkPhysics is false, the current Physics files (each with the salt it was made with).
async function keyring(pw, { checkPhysics = true } = {}) {
  if (!pw || !normalize(pw)) fail('set SITE_PASSWORD (the password for the locked sheets; Math and Physics share it).');
  const ref = readJSON(MATH_LOCKED);
  if (!ref) fail(`${rel(MATH_LOCKED)} is missing: Physics takes its salt from Math's locked file.`);
  const ring = { salt: unb64(ref.salt), iter: ref.iter, saltB64: ref.salt };
  ring.key = await deriveKey(pw, ring.salt, ring.iter);
  for (const f of checkPhysics ? [MATH_LOCKED, ...PAGES.map(lockedOf), SEALED] : [MATH_LOCKED]) {
    const box = readJSON(f);
    if (!box) continue;
    const key = box.salt === ref.salt && box.iter === ref.iter ? ring.key : await deriveKey(pw, unb64(box.salt), box.iter);
    try { await openBox(key, box); } catch { fail(`that password does not open ${rel(f)}. Check it for typos (to change the password, see CLAUDE.md).`); }
  }
  return ring;
}
const sameSalt = (box, ring) => box && box.salt === ring.saltB64 && box.iter === ring.iter;
function readPrivateDir() {
  if (!fs.existsSync(PRIVATE)) return null;
  const files = {};
  for (const f of fs.readdirSync(PRIVATE).sort()) {
    const p = path.join(PRIVATE, f);
    if (fs.statSync(p).isFile()) files[f] = fs.readFileSync(p, 'utf8');
  }
  return Object.keys(files).length ? files : null;
}
async function sealedFiles(pw) {
  const box = readJSON(SEALED);
  return box ? (await openBox(await deriveKey(pw, unb64(box.salt), box.iter), box)).files : null;
}
async function syncSeal(ring, pw) {
  const local = readPrivateDir();
  if (!local) return false;
  const box = readJSON(SEALED);
  if (sameSalt(box, ring) && JSON.stringify(await sealedFiles(pw)) === JSON.stringify(local)) return false;
  fs.writeFileSync(SEALED, JSON.stringify(await sealBox(ring, { files: local })) + '\n');
  console.log('sealed src/physics/private/ into', rel(SEALED));
  return true;
}
// a private module: from src/physics/private/ when it's open, else from the sealed copy (needs the password)
async function loadPrivate(pw, file, name) {
  const local = path.join(PRIVATE, file);
  if (fs.existsSync(local)) return (await import(pathToFileURL(local).href + '?t=' + Date.now()))[name];
  if (!pw) return null;
  const files = await sealedFiles(pw);
  if (!files || !files[file]) return null;
  return (await import('data:text/javascript;base64,' + Buffer.from(files[file]).toString('base64')))[name];
}

// ---------- commands ----------
const PASSWORD = process.env.SITE_PASSWORD || '';

async function buildSite(pw = PASSWORD) {
  const ring = pw ? await keyring(pw) : null;
  if (ring) await syncSeal(ring, pw);
  else if (readPrivateDir()) console.warn('note: src/physics/private/ exists but SITE_PASSWORD is not set, so the locked exercise sheets were not rebuilt.');
  const a = writeAssets();
  const pages = {};
  // each page with locked sheets (`exFile`, and the midterm's `pastFile`) gets its own physics/<page>/locked.json;
  // `ex` and `past` (titles and sizes) stay readable in it, so a build without the password can still draw the panels
  for (const P of PAGES) {
    const LOCKED = lockedOf(P);
    let box = readJSON(LOCKED);
    const exercises = ring && P.exFile ? await loadPrivate(pw, P.exFile, 'exercises') : null;
    if (ring && P.exFile && !exercises) fail(`the exercise sheets are missing: src/physics/private/${P.exFile} (or the sealed copy).`);
    const past = ring && P.pastFile ? await loadPrivate(pw, P.pastFile, 'past') : null;
    const r = render(P, { exercises, past, locked: true, exList: box ? box.ex : [], pastLocked: (box && box.past) || [] });
    if (exercises) {
      const payload = { sheets: r.sheets, index: r.PRIV };
      let same = false;
      if (sameSalt(box, ring)) {
        try {
          same = JSON.stringify(await openBox(ring.key, box)) === JSON.stringify(payload) && JSON.stringify(box.ex) === JSON.stringify(r.exList)
            && JSON.stringify(box.past || []) === JSON.stringify(r.pastList);
        } catch { same = false; }
      }
      if (!same) {
        box = await sealBox(ring, payload, { ex: r.exList, ...(r.pastList.length ? { past: r.pastList } : {}) });
        fs.mkdirSync(path.dirname(LOCKED), { recursive: true });
        fs.writeFileSync(LOCKED, JSON.stringify(box) + '\n');
        console.log('wrote', rel(LOCKED), (fs.statSync(LOCKED).size / 1024).toFixed(0) + ' KB · private search entries:', r.PRIV.length);
      }
    }
    if (r.hasLocks && !box) fail(`exercise sheets are listed but ${rel(LOCKED)} is missing; build with SITE_PASSWORD.`);
    const lockedSrc = r.hasLocks ? 'locked.json?v=' + hash(fs.readFileSync(LOCKED)) : '';
    pages[P.id] = r;
    writePage(P, a, r, lockedSrc);
    console.log(`   · ${P.id}: exercise days:`, r.nEx, '· past midterms:', r.nPast, r.hasLocks ? '(locked)' : '', '· practice sets:', r.nSets);
  }
  const picker = pickerHTML(a, pages);
  writeIfChanged(path.join(PHYS, 'index.html'), picker);
  console.log('wrote', rel(path.join(PHYS, 'index.html')), (picker.length / 1024).toFixed(0) + ' KB · exams:', EXAMS.map((x) => x.id + (x.page ? '' : ' (soon)')).join(', '),
    '· shared files:', a.css, a.js);
}

// one exam page: physics/<dir>/index.html
const PRELOAD = ['KaTeX_Main-Regular', 'KaTeX_Math-Italic'];
function writePage(P, a, r, lockedSrc) {
  if (!PRELOAD.every((f) => a.fonts.includes(f))) fail('a preloaded KaTeX font is not among the fonts');
  const html = `<!doctype html>
<html lang="en" data-subject="physics">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(P.title)}</title>
<meta name="description" content="${esc(P.description)}">
${ogTags({ ...P.og, url: `physics/${P.dir}/` })}
${HEAD_COMMON('../../', 'physics')}
${THEME_EARLY}
${FONT_LINKS}
${PRELOAD.map((f) => `<link rel="preload" href="../../math/assets/fonts/${f}.woff2" as="font" type="font/woff2" crossorigin>`).join('\n')}
<link rel="preload" href="../assets/${a.js}" as="script">
<link rel="stylesheet" href="../assets/${a.css}">
</head>
<body data-page="${esc(JSON.stringify(P.conf))}">
${SB_EDGE}
${r.body.replace('%MAIN_ATTRS%', lockedSrc ? ` data-locked="${lockedSrc}"` : '')}
${foot(P)}
${indexScript(r.INDEX)}
<script src="../assets/${a.js}"></script>
</body>
</html>
`;
  const dir = path.join(PHYS, P.dir);
  fs.mkdirSync(dir, { recursive: true });
  writeIfChanged(path.join(dir, 'index.html'), html);
  console.log('wrote', rel(path.join(dir, 'index.html')), (html.length / 1024).toFixed(0) + ' KB · public index entries:', r.INDEX.length,
    '· practice:', r.nPractice, '· formulas:', r.nFormulas);
}

// ---------- the exam picker (physics/index.html), like Math's ----------
function pickerHTML(a, pages) {
  const cards = EXAMS.map((x) => {
    const ex = SITE.exams.find((e) => e.name === x.exam);
    if (!ex) fail(`site.json has no exam named "${x.exam}" (the picker's ${x.id} card)`);
    const page = x.page ? `physics/${x.page}/` : null;
    if ((ex.page || null) !== page) fail(`site.json: "${x.exam}" needs "page": ${JSON.stringify(page)}, like the picker's card`);
    const day = ex.date ? new Date(`${ex.date}T12:00:00+09:00`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Asia/Tokyo' }) + (ex.time ? ' · ' + ex.time : '') : 'Date to be announced';
    const when = `<span class="e-when"${ex.date ? ` data-date="${esc(ex.date)}"` : ''}>${UI_ICONS.calendar}<span class="nw">${esc(day)}</span><span class="e-left" aria-live="off"></span></span>`;
    const P = PAGES.find((Q) => Q.dir === x.page), r = x.page && pages[P.id];
    if (x.page && !r) fail(`the picker's ${x.id} card names page "${x.page}", which isn't in PAGES`);
    const n = (k, one, many) => (k ? `${k} ${k === 1 ? one : many}` : '');
    const stats = x.page ? `<p class="e-stats">${meta([`${P.chapters.length} chapters`, `${r.nPractice} practice problems`, `${r.nFormulas} formulas`, n(r.nEx, 'exercise day', 'exercise days'), n(r.nSets, 'practice set', 'practice sets'), n(r.nMocks, 'mock', 'mocks'), n(r.nPast, 'past midterm', 'past midterms')].filter(Boolean))}</p>` : '';
    const inner = `${EXAM_ICONS[x.id]}<span class="e-head"><span class="kicker">${esc(x.kicker)}</span><span class="e-title">${esc(x.title)}</span></span>
      <p class="e-text">${esc(x.text)}</p>${stats}
      <span class="e-foot">${when}${x.page ? `<span class="pill">Open${UI_ICONS.arrow}</span>` : '<span class="e-soon">Coming soon</span>'}</span>`;
    return x.page
      ? `<a class="exam" id="exam-${x.id}" href="${x.page}/" data-updated="${P.updated}" data-seen="${P.conf.seen}">${inner}</a>`
      : `<div class="exam soon" id="exam-${x.id}">${inner}</div>`;
  }).join('\n    ');
  return `<!doctype html>
<html lang="en" data-subject="physics">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>EP1 Review</title>
<meta name="description" content="Review notes for each exam of Engineering Physics 1: module summaries with worked examples, practice problems, formulas, quiz sheets and mock midterms.">
${ogTags({
    title: 'EP1 Review · Engineering Physics 1',
    description: 'Unofficial review notes for each exam: module summaries with worked examples, practice problems, formulas, quiz sheets and mock midterms.',
    url: 'physics/', image: 'og-physics.png',
    alt: 'EP1 Review, Engineering Physics 1: the midterm (Chapters 1 to 8) and the final (Chapters 15 to 20)',
  })}
${HEAD_COMMON('../', 'physics')}
${THEME_EARLY}
${FONT_LINKS}
<link rel="stylesheet" href="assets/${a.css}">
<style>${PICKER_CSS}
</style>
<script src="../src/shared/totop.js" defer></script>
</head>
<body class="picker">
${SB_EDGE}
<header class="appbar"><div class="wrap appbar-row">
  <a class="brand" href="./" aria-label="EP1 Review, all exams">${BADGE}<span class="brand-text"><b>EP1 Review</b><small>Engineering Physics 1</small></span></a>
  <div class="appbar-actions">${subjectSwitch('math', '../math/')}</div>
</div></header>
<main>
  ${band('Exams', '試験', 'One page of notes for each exam: a summary of every module with worked examples, practice problems in three tiers, the formulas, and the exercise-day sheets and practice sets with worked answers. The midterm page also has mock and past midterms.')}
  <div class="wrap content">
    <nav class="exams" aria-label="Exams">
    ${cards}
    </nav>
  </div>
</main>
<footer class="site-foot"><div class="wrap">
  <p class="foot-links"><a href="../">← All subjects</a></p>
  <p class="fine">Study notes for Engineering Physics 1. Not an official Kyoto University of Advanced Science page.</p>
  <p class="fine">Last updated <time datetime="${LAST_UPDATED}">${fmtDate(LAST_UPDATED)}</time>.</p>
</div></footer>
<script>${PICKER_JS}</script>
</body>
</html>
`;
}

async function openPrivate() {
  await keyring(PASSWORD);
  const files = await sealedFiles(PASSWORD);
  if (!files) fail(`nothing to open: ${rel(SEALED)} is missing.`);
  fs.mkdirSync(PRIVATE, { recursive: true });
  for (const [f, text] of Object.entries(files)) {
    const p = path.join(PRIVATE, f);
    if (fs.existsSync(p) && fs.readFileSync(p, 'utf8') !== text) fail(`src/physics/private/${f} has changes that are not sealed yet; run \`seal\` or move the file away first.`);
    fs.writeFileSync(p, text);
  }
  console.log('opened', Object.keys(files).join(', '), 'into src/physics/private/ (git-ignored; never commit it)');
}
async function sealPrivate() {
  if (!readPrivateDir()) fail('nothing to seal: src/physics/private/ is empty or missing (run `open` first).');
  const ring = await keyring(PASSWORD);
  if (!(await syncSeal(ring, PASSWORD))) console.log('src/physics/private/ already matches', rel(SEALED));
}
// after Math's `rekey`: SITE_PASSWORD (old) opens the Physics files; NEW_SITE_PASSWORD (new) already opens Math's
async function rekey() {
  const next = process.env.NEW_SITE_PASSWORD || '';
  if (!normalize(next)) fail('set NEW_SITE_PASSWORD as well.');
  if (!normalize(PASSWORD)) fail('set SITE_PASSWORD (the old password) as well.');
  const ring = await keyring(next, { checkPhysics: false });
  for (const f of [...PAGES.map(lockedOf), SEALED]) {
    const box = readJSON(f);
    if (!box) continue;
    let data;
    try { data = await openBox(await deriveKey(PASSWORD, unb64(box.salt), box.iter), box); } catch { fail(`the old password does not open ${rel(f)}.`); }
    const extra = f !== SEALED ? { ex: box.ex, ...(box.past ? { past: box.past } : {}) } : {};
    fs.writeFileSync(f, JSON.stringify(await sealBox(ring, data, extra)) + '\n');
  }
  console.log('re-encrypted the Physics files with the new password.');
  await buildSite('');
}

const [cmd] = process.argv.slice(2);
const COMMANDS = { site: () => buildSite(), open: openPrivate, seal: sealPrivate, rekey };
if (!COMMANDS[cmd]) fail('usage: node src/physics/build.mjs site | open | seal | rekey');
await COMMANDS[cmd]();
