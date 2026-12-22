// Tests for the maths in index.html. Run: node linear-algebra-app/tests.mjs
// It runs every <script id="la-…"> block except la-app (the UI) in a Node sandbox,
// then checks the library, every practice generator, the worked examples and the quizzes.
// If the repository's vendored KaTeX is present, every formula is also parsed by KaTeX.
// With SITE_PASSWORD set it also opens the sealed in-class sheets and checks every retyped answer.
import { readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import vm from 'node:vm';

const here = new URL('.', import.meta.url);
const html = readFileSync(new URL('index.html', here), 'utf8');
const blocks = [...html.matchAll(/<script id="(la-[\w-]+)">([\s\S]*?)<\/script>/g)].filter((m) => !m[1].startsWith('la-app'));
const ctx = vm.createContext({ console, crypto: globalThis.crypto, TextEncoder, Response, Blob, DecompressionStream, atob, btoa }); // what opening the sealed sheets needs
for (const [, id, code] of blocks) vm.runInContext(code, ctx, { filename: id + '.js' });
const LA = ctx.LA;
const { F, F0, F1, Frac, Cx, mat, mul, add, sub, scale, T, H, eqM, det, detCofactor, inv, invAdj, inv2, eye, zeros, rowReduce, applyOps,
  rank, solve, ldu, trace, cross, dot, triple, norm2, tex, texMat, isIdentity, isSymmetric, isUpper, isLower, isDiagonal, simp, minor } = LA;

let katex = null;
const katexPath = new URL('../src/vendor/katex/katex.min.js', here);
if (existsSync(katexPath)) { try { katex = createRequire(import.meta.url)(katexPath.pathname); } catch (e) { katex = null; } }

/* ---------- tiny harness ---------- */
let pass = 0, fail = 0;
const failures = [];
function test(name, fn) {
  try { fn(); pass++; } catch (e) { fail++; failures.push(name + ': ' + (e && e.message ? e.message : e)); }
}
function ok(c, msg) { if (!c) throw new Error(msg || 'assertion failed'); }
const str = (A) => '[' + A.map((r) => '[' + r.map((x) => x.toString()).join(', ') + ']').join(', ') + ']';
function eqMat(A, B, msg) { ok(eqM(A, B), (msg || 'matrices differ') + ': ' + str(A) + ' vs ' + str(B)); }
function throws(fn, kind, msg) {
  let threw = false;
  try { fn(); } catch (e) { threw = true; if (kind && e.name !== kind) throw new Error((msg || 'wrong error') + ': got ' + e.name + ' ' + e.message); }
  ok(threw, msg || 'expected an error');
}
const R0 = LA.rng(20261203);
const rf = (R) => F(R.int(-6, 6), R.int(1, 4));
const ri = (R) => F(R.int(-5, 5));
const rc = (R) => simp(new Cx(F(R.int(-3, 3), R.pick([1, 1, 2])), F(R.int(-3, 3))));
const rmat = (R, m, n, gen = ri) => Array.from({ length: m }, () => Array.from({ length: n }, () => gen(R)));

/* ---------- Fractions ---------- */
test('Fraction: arithmetic and normal form', () => {
  ok(F(1, 3).add(F(1, 6)).eq(F(1, 2)));
  ok(F(2, 4).n === 1n && F(2, 4).d === 2n);
  ok(F(3, -6).eq(F(-1, 2)) && F(3, -6).d === 2n);
  ok(F(0, 5).n === 0n && F(0, 5).d === 1n);
  ok(F(2, 3).mul(F(9, 4)).eq(F(3, 2)));
  ok(F(2, 3).div(F(4, 9)).eq(F(3, 2)));
  ok(F(2, 3).pow(-2).eq(F(9, 4)) && F(-2).pow(3).eq(F(-8)));
  ok(F(1, 3).lt(F(1, 2)) && F(-1, 2).lt(F0) && F(7, 7).isOne());
  ok(F(9, 4).sqrtExact().eq(F(3, 2)) && F(2).sqrtExact() === null && F(-4).sqrtExact() === null);
});
test('Fraction: parsing and errors', () => {
  ok(Frac.parse('−3/6').eq(F(-1, 2)), 'unicode minus');
  ok(Frac.parse(' 0.25 ').eq(F(1, 4)) && Frac.parse('1e-2').eq(F(1, 100)) && Frac.parse('-1.5').eq(F(-3, 2)));
  ok(Frac.parse('2.5/0.5').eq(F(5)) && Frac.parse('+7').eq(F(7)) && Frac.parse('.5').eq(F(1, 2)));
  for (const bad of ['', 'abc', '1/2/3', '.', '1..2', '--1', '1/']) throws(() => Frac.parse(bad), null, 'should reject "' + bad + '"');
  throws(() => Frac.parse('1/0'), 'RangeError');
  throws(() => F(1).div(F0), 'RangeError');
  throws(() => F0.inv(), 'RangeError');
  throws(() => new Frac(1n, 0n), 'RangeError');
  ok(F(0.1).eq(F(1, 10)), 'decimal number literal is exact');
});
test('Fraction: TeX', () => {
  ok(F(-1, 3).toTeX() === '-\\frac{1}{3}' && F(5).toTeX() === '5' && F(-7).toTeX() === '-7' && F(3, 4).toString() === '3/4');
});
test('Fraction: field laws on random values (and agreement with floating point)', () => {
  for (let k = 0; k < 600; k++) {
    const a = rf(R0), b = rf(R0), c = rf(R0);
    ok(a.add(b).add(c).eq(a.add(b.add(c))));
    ok(a.mul(b.add(c)).eq(a.mul(b).add(a.mul(c))));
    ok(a.sub(a).isZero() && a.add(a.neg()).isZero());
    if (!b.isZero()) ok(a.div(b).mul(b).eq(a));
    ok(Math.abs(a.add(b).toNumber() - (a.toNumber() + b.toNumber())) < 1e-12);
    ok(Math.abs(a.mul(b).toNumber() - a.toNumber() * b.toNumber()) < 1e-12);
  }
});

/* ---------- Complex numbers ---------- */
test('Complex: arithmetic, conjugate, parsing, TeX', () => {
  const z = Cx.parse('1+2i'), w = Cx.parse('3-i');
  ok(z.mul(w).eq(Cx.parse('5+5i')), '(1+2i)(3-i)');
  ok(Cx.parse('5+5i').div(w).eq(z), 'division');
  ok(z.conj().eq(Cx.parse('1-2i')) && z.abs2().eq(F(5)));
  ok(Cx.parse('i').mul(Cx.parse('i')).eq(F(-1)), 'i^2 = -1');
  ok(Cx.parse('-i').im.eq(F(-1)) && Cx.parse('3i').im.eq(F(3)) && Cx.parse('(1+i)').eq(Cx.parse('1+i')));
  ok(Cx.parse('1/2+3/4i').re.eq(F(1, 2)) && Cx.parse('1/2+3/4i').im.eq(F(3, 4)));
  ok(Cx.parse('2 - 3j').eq(Cx.parse('2-3i')) && Cx.parse('4').eq(F(4)));
  ok(Cx.parse('2-3i').toTeX() === '2-3i' && Cx.parse('i').toTeX() === 'i' && Cx.parse('-1/2i').toTeX() === '-\\frac{1}{2}i');
  ok(Cx.parse('-1+i').toString() === '-1+i');
  ok(simp(new Cx(F(3), F0)) instanceof Frac);
  ok(F(2).add(Cx.parse('i')).eq(Cx.parse('2+i')), 'real + complex promotes');
  throws(() => z.div(new Cx(F0, F0)), 'RangeError');
  for (const bad of ['', '1+2i+3i', 'i+i', 'x']) throws(() => Cx.parse(bad), null, 'should reject "' + bad + '"');
  for (let k = 0; k < 300; k++) { const a = rc(R0), b = rc(R0); if (!b.isZero()) ok(a.mul(b).div(b).eq(a)); ok(a.mul(b).conj().eq(a.conj().mul(b.conj()))); }
});

/* ---------- Products and transposes ---------- */
test('Products: known values and the size rule', () => {
  eqMat(mul(mat([[1, 2], [3, 4]]), mat([[5, 6], [7, 8]])), mat([[19, 22], [43, 50]]));
  eqMat(mul(mat([[5, 6], [7, 8]]), mat([[1, 2], [3, 4]])), mat([[23, 34], [31, 46]]), 'BA');
  throws(() => mul(mat([[1, 2, 3]]), mat([[1, 2, 3]])), 'SizeError');
  throws(() => add(mat([[1, 2]]), mat([[1], [2]])), 'SizeError');
  eqMat(mul(mat([[1, 2, 3]]), mat([[1], [2], [3]])), mat([[14]]));
  eqMat(mul(mat([[1], [2]]), mat([[3, 4]])), mat([[3, 4], [6, 8]]));
});
test('Products: associativity, distributivity, (AB)^T = B^T A^T, (AB)* = B*A*, tr(AB) = tr(BA)', () => {
  for (let k = 0; k < 200; k++) {
    const [m, n, p, q] = [1, 2, 3, 4].map(() => R0.int(1, 4));
    const g = k % 3 === 0 ? rc : k % 3 === 1 ? rf : ri;
    const A = rmat(R0, m, n, g), B = rmat(R0, n, p, g), B2 = rmat(R0, n, p, g), C = rmat(R0, p, q, g);
    eqMat(mul(A, mul(B, C)), mul(mul(A, B), C), 'associativity');
    eqMat(mul(A, add(B, B2)), add(mul(A, B), mul(A, B2)), 'distributivity');
    eqMat(T(mul(A, B)), mul(T(B), T(A)), '(AB)^T');
    eqMat(H(mul(A, B)), mul(H(B), H(A)), '(AB)*');
    const Bt = rmat(R0, n, m, g);
    ok(trace(mul(A, Bt)).eq(trace(mul(Bt, A))), 'tr(AB) = tr(BA)');
  }
});

/* ---------- Determinants ---------- */
test('Determinants: known values', () => {
  ok(det(mat([[1, 2], [3, 4]])).eq(F(-2)));
  ok(det(mat([[1, 2, 0], [0, 1, 3], [2, 0, 1]])).eq(F(13)));
  ok(det(mat([[1, 2, 3], [4, 5, 6], [7, 8, 9]])).isZero());
  ok(det(mat([[0, 1], [1, 0]])).eq(F(-1)), 'needs a row swap');
  ok(det(mat([['i', 0], [0, 'i']])).eq(F(-1)));
  throws(() => det(mat([[1, 2, 3]])), 'SizeError');
});
test('Determinants: cofactor expansion and row reduction agree (n = 1…5, integer, fraction, complex)', () => {
  for (let k = 0; k < 400; k++) {
    const n = R0.int(1, k % 4 === 0 ? 5 : 4);
    const g = k % 3 === 0 ? rc : k % 3 === 1 ? rf : ri;
    const A = rmat(R0, n, n, g);
    if (k % 5 === 0 && n > 1) A[n - 1] = A[0].map((x, j) => x.mul(F(2)).sub(A[1 % n][j])); // sometimes singular
    ok(det(A).eq(detCofactor(A)), 'det vs cofactor for ' + str(A));
  }
});
test('Determinants: |AB| = |A||B|, |A^T| = |A|, |cA| = c^n|A|, |A*| = conj|A|, row operations, triangular', () => {
  for (let k = 0; k < 200; k++) {
    const n = R0.int(1, 4), g = k % 2 ? rc : rf;
    const A = rmat(R0, n, n, g), B = rmat(R0, n, n, g), c = rf(R0);
    ok(det(mul(A, B)).eq(det(A).mul(det(B))), '|AB|');
    ok(det(T(A)).eq(det(A)), '|A^T|');
    ok(det(scale(c, A)).eq(c.pow(n).mul(det(A))), '|cA|');
    ok(det(H(A)).eq(det(A).conj()), '|A*|');
    if (n > 1) {
      const S = A.slice(); [S[0], S[1]] = [S[1], S[0]];
      ok(det(S).eq(det(A).neg()), 'swap changes the sign');
      const Ad = A.map((r, i) => (i === 1 ? r.map((x, j) => x.add(c.mul(A[0][j]))) : r));
      ok(det(Ad).eq(det(A)), 'adding a multiple of a row keeps |A|');
    }
    const U = A.map((r, i) => r.map((x, j) => (j < i ? F0 : x)));
    ok(det(U).eq(U.reduce((p, r, i) => p.mul(r[i]), F1)), 'triangular: product of the diagonal');
  }
});

/* ---------- Inverses ---------- */
test('Inverses: A·A⁻¹ = A⁻¹·A = I; Gauss–Jordan, adjugate and the 2×2 formula agree', () => {
  let tested = 0;
  for (let k = 0; k < 300; k++) {
    const n = R0.int(1, 4), g = k % 3 === 0 ? rc : k % 3 === 1 ? rf : ri;
    const A = rmat(R0, n, n, g);
    if (det(A).isZero()) { ok(inv(A) === null && invAdj(A) === null, 'singular must give null'); continue; }
    const Ai = inv(A); tested++;
    ok(isIdentity(mul(A, Ai)) && isIdentity(mul(Ai, A)), 'A A^-1 = I for ' + str(A));
    eqMat(invAdj(A), Ai, 'adjugate method');
    if (n === 2) eqMat(inv2(A), Ai, '2x2 formula');
  }
  ok(tested > 200, 'enough invertible samples');
});
test('Inverses: singular, non-square, (AB)⁻¹ = B⁻¹A⁻¹, unimodular builder', () => {
  ok(inv(mat([[1, 2], [2, 4]])) === null && inv2(mat([[1, 2], [2, 4]])) === null && invAdj(mat([[1, 2], [2, 4]])) === null);
  throws(() => inv(mat([[1, 2, 3], [4, 5, 6]])), 'SizeError');
  for (let k = 0; k < 100; k++) {
    const A = LA.randUnimodular(R0, 3), B = LA.randUnimodular(R0, 3);
    ok(det(A).abs().isOne(), 'unimodular det ±1');
    ok(inv(A).flat().every((x) => x.isInt()), 'integer inverse');
    eqMat(inv(mul(A, B)), mul(inv(B), inv(A)), '(AB)^-1');
  }
});

/* ---------- Row reduction, rank, systems ---------- */
function isRREF(R) {
  let lastLead = -1, seenZero = false;
  for (let i = 0; i < R.length; i++) {
    const lead = R[i].findIndex((x) => !x.isZero());
    if (lead < 0) { seenZero = true; continue; }
    if (seenZero || lead <= lastLead || !R[i][lead].isOne()) return false;
    for (let r = 0; r < R.length; r++) if (r !== i && !R[r][lead].isZero()) return false;
    lastLead = lead;
  }
  return true;
}
function isREF(R) {
  let lastLead = -1, seenZero = false;
  for (const row of R) {
    const lead = row.findIndex((x) => !x.isZero());
    if (lead < 0) { seenZero = true; continue; }
    if (seenZero || lead <= lastLead) return false;
    lastLead = lead;
  }
  return true;
}
function randRankMatrix(R, m, n, g) { // random m×n, sometimes with dependent rows
  const A = rmat(R, m, n, g);
  if (m > 1 && R.chance(0.5)) A[m - 1] = A[0].map((x, j) => x.mul(F(R.int(-2, 2))).add(A[1 % m][j].mul(F(R.int(-2, 2)))));
  if (R.chance(0.2)) for (const r of A) r[R.int(0, n - 1)] = F0;
  return A;
}
test('RREF: known example', () => {
  const r = rowReduce(mat([[1, 2, 3], [4, 5, 6], [7, 8, 9]]));
  eqMat(r.R, mat([[1, 0, -1], [0, 1, 2], [0, 0, 0]]));
  ok(r.rank === 2 && r.pivots.join() === '0,1');
  ok(r.steps.length > 0 && r.steps[0].ops[0].includes('\\leftarrow'));
});
test('RREF: form, replayed steps, uniqueness, rank(A) = rank(Aᵀ), REF form', () => {
  for (let k = 0; k < 400; k++) {
    const m = R0.int(1, 4), n = R0.int(1, 5), g = k % 4 === 0 ? rc : k % 2 ? rf : ri;
    const A = randRankMatrix(R0, m, n, g);
    const r = rowReduce(A);
    ok(isRREF(r.R), 'RREF form: ' + str(r.R));
    eqMat(applyOps(A, r.ops), r.R, 'replaying the recorded row operations');
    if (r.steps.length) eqMat(r.steps[r.steps.length - 1].M, r.R, 'last snapshot');
    ok(r.rank === rank(T(A)), 'rank(A) = rank(A^T)');
    const E = LA.randUnimodular(R0, m, 6);
    eqMat(rowReduce(mul(E, A)).R, r.R, 'row-equivalent matrices share their RREF');
    if (m === n) ok((r.rank === n) === !det(A).isZero(), 'full rank <=> |A| != 0');
    const f = rowReduce(A, { mode: 'ref', unit: false });
    ok(isREF(f.R) && f.rank === r.rank, 'REF form and rank');
  }
});
test('Systems: unique, indeterminate (parameters) and no roots', () => {
  let seen = { unique: 0, indeterminate: 0, none: 0 };
  for (let k = 0; k < 400; k++) {
    const m = R0.int(1, 4), n = R0.int(1, 4), g = k % 3 ? ri : rf;
    const A = randRankMatrix(R0, m, n, g);
    const x0 = Array.from({ length: n }, () => ri(R0));
    let b = mul(A, x0.map((x) => [x])).map((r) => r[0]);
    const wantNone = R0.chance(0.3);
    if (wantNone) b = b.map((x, i) => (i === m - 1 ? x.add(F(R0.nz(-3, 3))) : x));
    const s = solve(A, b);
    seen[s.type]++;
    const Ab = A.map((r, i) => r.concat([b[i]]));
    ok(s.rankA === rank(A) && s.rankAb === rank(Ab), 'ranks');
    if (s.type === 'none') { ok(s.rankA < s.rankAb, 'none <=> rank(A) < rank(A|b)'); continue; }
    ok(s.rankA === s.rankAb, 'consistent');
    const Ax = mul(A, s.x.map((x) => [x])).map((r) => r[0]);
    ok(Ax.every((x, i) => x.eq(b[i])), 'particular root satisfies Ax = b');
    ok(s.basis.length === n - s.rankA, 'number of parameters = n - rank');
    for (const v of s.basis) ok(mul(A, v.map((x) => [x])).every((r) => r[0].isZero()), 'A·(direction) = 0');
    if (s.type === 'unique') ok(s.x.every((x, i) => x.eq(x0[i])) || wantNone, 'unique root is the chosen one');
  }
  ok(seen.unique > 20 && seen.indeterminate > 20 && seen.none > 20, 'all three kinds occurred: ' + JSON.stringify(seen));
});

/* ---------- LDU ---------- */
test('LDU: L·D·U = A, shapes, symmetric ⇒ U = Lᵀ, zero pivots', () => {
  for (let k = 0; k < 200; k++) {
    const n = R0.int(1, 4);
    const L = eye(n), U = eye(n), D = zeros(n, n);
    for (let i = 0; i < n; i++) { D[i][i] = F(R0.nz(-4, 4), R0.int(1, 2)); for (let j = 0; j < i; j++) { L[i][j] = rf(R0); U[j][i] = rf(R0); } }
    const A = mul(mul(L, D), U), r = ldu(A);
    ok(r.ok, 'decomposable');
    eqMat(r.L, L, 'L'); eqMat(r.D, D, 'D'); eqMat(r.U, U, 'U');
    eqMat(mul(mul(r.L, r.D), r.U), A, 'LDU = A');
    const S = mul(mul(L, D), T(L)), rs = ldu(S);
    ok(isSymmetric(S) && rs.ok, 'symmetric case');
    eqMat(rs.U, T(rs.L), 'U = L^T');
    ok(isLower(rs.L) && isUpper(rs.U) && isDiagonal(rs.D) && rs.L.every((r, i) => r[i].isOne()) && rs.U.every((r, i) => r[i].isOne()), 'unit triangular L, U; diagonal D');
  }
  for (let k = 0; k < 200; k++) { // random integer matrices: whenever it exists, it multiplies back
    const n = R0.int(2, 4), A = rmat(R0, n, n, ri), r = ldu(A);
    if (r.ok) eqMat(mul(mul(r.L, r.D), r.U), A, 'random LDU');
  }
  ok(!ldu(mat([[0, 1], [1, 0]])).ok, 'zero first pivot');
  const s = ldu(mat([[1, 2], [2, 4]]));
  ok(s.ok && s.singular && s.D[1][1].isZero(), 'zero last pivot allowed');
  eqMat(mul(mul(s.L, s.D), s.U), mat([[1, 2], [2, 4]]));
});

/* ---------- Vectors ---------- */
test('Vectors: cross and triple products', () => {
  eqMat([cross(LA.vec([1, 0, 0]), LA.vec([0, 1, 0]))], [LA.vec([0, 0, 1])]);
  eqMat([cross(LA.vec([0, 1, 3]), LA.vec([2, 0, 1]))], [LA.vec([1, 6, -2])]);
  for (let k = 0; k < 300; k++) {
    const u = [1, 2, 3].map(() => rf(R0)), v = [1, 2, 3].map(() => rf(R0)), w = [1, 2, 3].map(() => rf(R0)), c = cross(u, v);
    ok(dot(c, u).isZero() && dot(c, v).isZero(), 'orthogonal');
    ok(norm2(c).eq(norm2(u).mul(norm2(v)).sub(dot(u, v).mul(dot(u, v)))), 'Lagrange identity');
    ok(triple(u, v, w).eq(det([u, v, w])) && triple(u, v, w).eq(dot(cross(u, v), w)), 'triple product = det = (u×v)·w');
    ok(cross(v, u).every((x, i) => x.eq(c[i].neg())), 'anticommutative');
  }
});

/* ---------- Surds, affine forms, polynomials ---------- */
test('Surds a + b√d: arithmetic, sign, TeX, exact trig', () => {
  const { Sq, sq, trigExact } = LA;
  const r3 = sq(0, 1, 3), h = F(1, 2);
  ok(r3.mul(r3).eq(F(3)), '√3·√3 = 3');
  ok(sq(1, 1, 2).mul(sq(1, -1, 2)).eq(F(-1)), '(1+√2)(1−√2) = −1');
  ok(sq(1, 1, 2).div(sq(1, -1, 2)).eq(sq(-3, -2, 2)), 'division');
  ok(F(2).mul(r3).eq(sq(0, 2, 3)) && F(1).add(r3).eq(sq(1, 1, 3)), 'Frac with Sq');
  ok(sq(1, -1, 2).sign() < 0 && sq(-1, 1, 2).sign() > 0 && sq(3, -2, 2).sign() > 0 && sq(2, -2, 3).sign() < 0, 'signs');
  ok(sq(0, h, 3).toTeX() === '\\frac{\\sqrt{3}}{2}' && sq(1, h, 3).toTeX() === '\\frac{2 + \\sqrt{3}}{2}' && sq(-1, -1, 2).toTeX() === '-1 - \\sqrt{2}', sq(1, h, 3).toTeX());
  ok(LA.simp(sq(2, 0, 3)) instanceof Frac, 'simp');
  throws(() => sq(0, 1, 2).add(sq(0, 1, 3)), 'RangeError');
  for (let deg = 0; deg < 360; deg += 15) {
    if (deg % 30 && deg % 45) continue;
    const { cos, sin } = trigExact(deg), rad = deg * Math.PI / 180;
    ok(Math.abs(cos.toNumber() - Math.cos(rad)) < 1e-12 && Math.abs(sin.toNumber() - Math.sin(rad)) < 1e-12, 'trig ' + deg);
    ok(cos.mul(cos).add(sin.mul(sin)).eq(F1), 'cos² + sin² = 1 at ' + deg);
    const Rm = [[cos, sin.neg()], [sin, cos]];
    ok(isIdentity(mul(T(Rm), Rm)) && det(Rm).eq(F1), 'rotation is orthogonal, det 1');
  }
  const R30 = (() => { const { cos, sin } = trigExact(30); return [[cos, sin.neg()], [sin, cos]]; })();
  const R60 = (() => { const { cos, sin } = trigExact(60); return [[cos, sin.neg()], [sin, cos]]; })();
  const R90 = (() => { const { cos, sin } = trigExact(90); return [[cos, sin.neg()], [sin, cos]]; })();
  eqMat(mul(R30, R60), R90, 'R30·R60 = R90');
  eqMat(inv(R30), T(R30), 'inverse of a rotation is its transpose');
});
test('Affine forms', () => {
  const { Lin } = LA;
  const e = Lin.v('a', 2).add(F(-3)).sub(Lin.v('k'));
  ok(e.toTeX() === '2a - k - 3', e.toTeX());
  ok(e.eval({ a: 2, k: 1 }).eq(F0) && e.scale(F(-1, 2)).eval({ a: 0, k: 0 }).eq(F(3, 2)));
  ok(Lin.of(F(5)).isConst() && e.sub(e).isZero() && e.coef('a').eq(F(2)));
});
test('Polynomials: arithmetic, division, gcd, interpolation, rational roots, factorised TeX', () => {
  const { Poly, polyOf } = LA;
  const p = Poly.fromRoots([1, 1, -2]);
  ok(p.toTeX('k') === 'k^{3} - 3k + 2', p.toTeX('k'));
  ok(p.factorTeX('k') === '(k + 2)(k - 1)^{2}', p.factorTeX('k'));
  ok(Poly.fromRoots([F(1, 2), 3], 4).factorTeX('x') === '2(2x - 1)(x - 3)', Poly.fromRoots([F(1, 2), 3], 4).factorTeX('x'));
  ok(Poly.fromRoots([0, 0, 2], -1).factorTeX('a') === '-a^{2}(a - 2)', Poly.fromRoots([0, 0, 2], -1).factorTeX('a'));
  ok(new Poly([1, 0, 1]).mul(Poly.fromRoots([3])).factorTeX('x') === '(x - 3)(x^{2} + 1)', new Poly([1, 0, 1]).mul(Poly.fromRoots([3])).factorTeX('x'));
  ok(Poly.fromRoots([4]).factorTeX('k') === 'k - 4' && Poly.fromRoots([4], -1).factorTeX('k') === '-(k - 4)', 'single factor: ' + Poly.fromRoots([4]).factorTeX('k'));
  const { q, r } = p.divmod(Poly.fromRoots([1])); ok(r.isZero() && q.eq(Poly.fromRoots([1, -2])));
  ok(p.gcd(Poly.fromRoots([1, 5])).eq(Poly.fromRoots([1])), 'gcd');
  for (let k = 0; k < 100; k++) {
    const roots = Array.from({ length: R0.int(1, 4) }, () => F(R0.int(-5, 5), R0.pick([1, 1, 2, 3])));
    const P = Poly.fromRoots(roots, F(R0.nz(-3, 3)));
    const found = P.rationalRoots();
    ok(found.rest.deg() === 0 && found.roots.reduce((s, x) => s + x.m, 0) === roots.length, 'all rational roots found');
    for (const x of [F(7, 3), F(-2), F0]) ok(P.eval(x).eq(roots.reduce((v, rr) => v.mul(x.sub(rr)), P.lead())), 'factor form');
  }
  const D = polyOf((k) => det(mat([[k, 1, 1], [1, k, 1], [1, 1, k]].map((r) => r.map((x) => (typeof x === 'number' ? x : 0))).map((r, i) => r.map((x, j) => (i === j ? k : F(x)))))), 3);
  ok(D.factorTeX('k') === '(k + 2)(k - 1)^{2}', 'det of the k-pattern: ' + D.factorTeX('k'));
  throws(() => polyOf((x) => x.pow(3), 2), null, 'degree bound too small is caught');
});

/* ---------- TeX helpers ---------- */
test('TeX helpers: surds, linear expressions, row operations, matrices', () => {
  const s = LA.surd(F(12)); ok(s.c.eq(F(2)) && s.m === 3n);
  ok(LA.texSqrt(F(12)) === '2\\sqrt{3}', LA.texSqrt(F(12)));
  ok(LA.texSqrt(F(1, 2)) === '\\frac{\\sqrt{2}}{2}', LA.texSqrt(F(1, 2)));
  ok(LA.texSqrt(F(9, 4)) === '\\frac{3}{2}' && LA.texSqrt(F(50)) === '5\\sqrt{2}' && LA.texSqrt(F(7)) === '\\sqrt{7}');
  ok(LA.texOverSqrt(3, F(28)) === '\\frac{3\\sqrt{7}}{14}', LA.texOverSqrt(3, F(28)));
  ok(LA.texOverSqrt(-2, F(8)) === '-\\frac{\\sqrt{2}}{2}', LA.texOverSqrt(-2, F(8)));
  ok(LA.texOverSqrt(5, F(25)) === '1');
  for (let q = 1; q < 400; q++) { const t = LA.surd(F(q)); ok(t.c.mul(t.c).mul(F(t.m)).eq(F(q)), 'surd ' + q); }
  ok(LA.texLin([[F(2), 'x'], [F(-1), 'y'], [F0, 'z']], F(-3)) === '2x - y - 3', LA.texLin([[F(2), 'x'], [F(-1), 'y'], [F0, 'z']], F(-3)));
  ok(LA.texLin([], F0) === '0' && LA.texLin([[F(-1), 'x']], null) === '-x' && LA.texTerm(F(1, 2), 't', true) === '\\frac{1}{2}t');
  ok(LA.addTeX(1, 0, F(-3)) === 'R_{2} \\leftarrow R_{2} - 3R_{1}' && LA.addTeX(2, 0, F1) === 'R_{3} \\leftarrow R_{3} + R_{1}');
  ok(LA.scaleTeX(0, F(3)) === 'R_{1} \\leftarrow \\frac{1}{3}R_{1}' && LA.scaleTeX(0, F(-1)) === 'R_{1} \\leftarrow -R_{1}' && LA.scaleTeX(1, F(2, 3)) === 'R_{2} \\leftarrow \\frac{3}{2}R_{2}');
  ok(texMat(mat([[1, 2], [3, 4]]), { aug: 1 }) === '\\left(\\begin{array}{c|c} 1 & 2 \\\\ 3 & 4 \\end{array}\\right)');
  ok(texMat(mat([[1, '-1/2']])) === '\\begin{pmatrix} 1 & -\\frac{1}{2} \\end{pmatrix}');
  ok(LA.texTerm(LA.sq(0, -1, 3), '\\lambda', false) === ' - \\sqrt{3}\\lambda' && LA.num(LA.sq(0, 1, 2)) instanceof LA.Sq, 'surd coefficients: ' + LA.texTerm(LA.sq(0, -1, 3), '\\lambda', false));
  ok(LA.texP(F(-2)) === '(-2)' && LA.texP(Cx.parse('1+i')) === '(1+i)' && LA.texP(Cx.parse('2i')) === '2i');
});

/* ---------- Generators ---------- */
// Split text the way KaTeX's auto-render does: "$$" first, then "$", each closing delimiter found outside braces.
function findEnd(delim, text, start) {
  let i = start, depth = 0;
  while (i < text.length) {
    const ch = text[i];
    if (depth <= 0 && text.slice(i, i + delim.length) === delim) return i;
    if (ch === '\\') i++; else if (ch === '{') depth++; else if (ch === '}') depth--;
    i++;
  }
  return -1;
}
function splitMath(text) {
  let parts = [{ math: false, data: text }];
  for (const [d, display] of [['$$', true], ['$', false]]) {
    const out = [];
    for (const p of parts) {
      if (p.math) { out.push(p); continue; }
      let t = p.data, i;
      while ((i = t.indexOf(d)) !== -1) {
        const e = findEnd(d, t, i + d.length);
        if (e === -1) break;
        if (i > 0) out.push({ math: false, data: t.slice(0, i) });
        out.push({ math: true, display, data: t.slice(i + d.length, e) });
        t = t.slice(e + d.length);
      }
      if (t) out.push({ math: false, data: t });
    }
    parts = out;
  }
  return parts;
}
function checkMarkup(s, where) {
  ok(typeof s === 'string' && s.length > 0, where + ': empty');
  ok(!/undefined|NaN|\[object|Infinity/.test(s), where + ': bad text in ' + s.slice(0, 200));
  const TAGS = new Set(['p', 'ul', 'ol', 'li', 'strong', 'em', 'div', 'span', 'code', 'br', 'table', 'thead', 'tbody', 'tr', 'td', 'th', 'details', 'summary', 'a', 'b', 'i', 'sup', 'sub', 'script', 'svg', 'path', 'pre']);
  for (const m of s.matchAll(/<\/?([A-Za-z][A-Za-z0-9]*)/g)) ok(TAGS.has(m[1].toLowerCase()), where + ': "<' + m[1] + '" would start an HTML tag; write \\lt in maths');
  const chunks = s.replace(/<script[\s\S]*?<\/script>/g, ' ').split(/<\/?[A-Za-z][^>]*>/); // math never spans a tag ("< " is plain text)
  for (const chunk of chunks) for (const part of splitMath(chunk)) {
    if (!part.math) { ok(!part.data.includes('$'), where + ': a $ is left over in the text near "' + part.data.slice(0, 80) + '"'); continue; }
    const m = part.data;
    let depth = 0; for (const ch of m.replace(/\\[{}]/g, '')) { if (ch === '{') depth++; if (ch === '}') depth--; ok(depth >= 0, where + ': brace order'); }
    ok(depth === 0, where + ': unbalanced braces in ' + m.slice(0, 160));
    if (katex) {
      try { katex.renderToString(m, { displayMode: part.display, throwOnError: true, strict: 'ignore', macros: { '\\R': '\\mathbb{R}', '\\C': '\\mathbb{C}' } }); }
      catch (e) { throw new Error(where + ': KaTeX cannot parse "' + m.slice(0, 200) + '": ' + e.message); }
    }
  }
}
const genKeys = Object.keys(LA.GEN);
test('Generators exist for Module 1', () => ok(genKeys.filter((k) => LA.GEN[k].module === 'm1').length >= 7, 'm1 generators: ' + genKeys.join(', ')));
for (const key of genKeys) {
  test('Generator ' + key + ': 300 draws self-check, render and parse', () => {
    let made = 0, nulls = 0;
    for (let seed = 1; seed <= 300; seed++) {
      let p;
      try { p = LA.GEN[key].make(LA.rng(seed * 7919)); } catch (e) { throw new Error('seed ' + seed * 7919 + ' threw ' + e.stack); }
      if (!p) { nulls++; continue; }
      made++;
      ok(p.check && p.check.ok, 'seed ' + seed * 7919 + ' failed its self-check: ' + (p.check && p.check.failed).join('; '));
      ok(Array.isArray(p.steps) && p.steps.length >= 2, 'needs steps');
      checkMarkup(p.prompt, key + ' prompt'); checkMarkup(p.answer, key + ' answer');
      p.steps.forEach((s, i) => checkMarkup(s, key + ' step ' + (i + 1)));
      if (LA.GEN[key].quiz) { // answer boxes for the quizzes: each key is what the answer shows, and typing it marks it right
        ok(Array.isArray(p.keys) && p.keys.length > 0, 'seed ' + seed * 7919 + ': no answer keys');
        ok(LA.QUIZ.consistent(p), 'seed ' + seed * 7919 + ': a key is not what the answer shows');
        for (const k of p.keys) { checkMarkup(k.label, key + ' key label'); ok(LA.QUIZ.mark(k, LA.QUIZ.solved(k)).ok, 'seed ' + seed * 7919 + ': typing the key of ' + k.label + ' is not marked right'); }
      }
    }
    ok(made >= 200, key + ': too many degenerate draws (' + nulls + ' of 300)');
  });
}

/* ---------- Labs ---------- */
test('Labs: reading typed entries', () => {
  const P = LA.LABS.parseEntry, sq = LA.sq;
  ok(P('').ok && P('').exact.isZero() && P('  ').empty);
  ok(P('3/4').exact.eq(F(3, 4)) && P('-0.5').exact.eq(F(-1, 2)) && P('−2').exact.eq(F(-2)));
  ok(P('√3/2').exact.eq(sq(0, F(1, 2), 3)) && P('-√2/2').exact.eq(sq(0, F(-1, 2), 2)) && P('2√3').exact.eq(sq(0, 2, 3)), 'surds');
  ok(P('sqrt(2)').exact.eq(sq(0, 1, 2)) && P('√4').exact.eq(F(2)) && P('√12').exact.eq(sq(0, 2, 3)) && P('3/2√5').exact.eq(LA.sq(0, F(3, 2), 5)) && P('2√3/5').exact.eq(sq(0, F(2, 5), 3)), 'more surds');
  ok(P('cos 60').exact.eq(F(1, 2)) && P('-sin(30°)').exact.eq(F(-1, 2)) && P('cos 30').exact.eq(sq(0, F(1, 2), 3)) && P('sin(-45)').exact.eq(sq(0, F(-1, 2), 2)), 'exact trig');
  const c37 = P('cos 37'); ok(c37.ok && c37.exact === null && Math.abs(c37.num - Math.cos(37 * Math.PI / 180)) < 1e-12, 'other angles are floats');
  ok(!P('abc').ok && !P('1/0').ok && /zero/.test(P('1/0').err) && !P('√2/0').ok && !P('1//2').ok, 'rejects');
  ok(P('2-i', { complex: true }).complex && !P('2-i').ok, 'complex only when allowed');
  const g = LA.LABS.parseGrid([['1', 'x'], ['', '1/0']]);
  ok(!g.ok && g.errors.length === 2 && g.errors[0].r === 0 && g.errors[0].c === 1, 'grid errors point at their cells');
});
test('Labs: floats shown exactly when they are simple', () => {
  const S = (x) => LA.LABS.snapTeX(x).tex;
  ok(S(0.1 + 0.2) === '\\frac{3}{10}' && S(Math.cos(Math.PI / 3)) === '\\frac{1}{2}' && S(Math.sqrt(3) / 2) === '\\frac{\\sqrt{3}}{2}' && S(-Math.SQRT2) === '-\\sqrt{2}', S(0.1 + 0.2));
  ok(S(1 - 1e-15) === '1' && S(1e-14) === '0' && S(Math.cos(37 * Math.PI / 180)).startsWith('\\approx'), 'noise and approximations');
});
test('Labs: eigen analysis of 2×2 matrices', () => {
  const A2 = (rows) => { const g = LA.LABS.parseGrid(rows); return LA.LABS.analyse2(g.M, g.N); };
  ok(A2([['0', '-1'], ['1', '0']]).kind === 'complex' && A2([['0', '-1'], ['1', '0']]).lamTeX[0] === '\\pm i', 'rotation by 90°: ' + A2([['0', '-1'], ['1', '0']]).lamTeX[0]);
  ok(A2([['2', '0'], ['0', '2']]).kind === 'scalar', 'scalar');
  const sh = A2([['1', '1'], ['0', '1']]); ok(sh.kind === 'repeated' && sh.vecs.length === 1 && Math.abs(sh.vecs[0][1]) < 1e-12, 'shear: one line, the x-axis');
  const sy = A2([['2', '1'], ['1', '2']]); ok(sy.kind === 'two' && sy.lamTeX.join() === '3,1' && Math.abs(Math.abs(sy.vecs[0][0]) - Math.SQRT1_2) < 1e-12, 'symmetric');
  const pr = A2([['1/2', '1/2'], ['1/2', '1/2']]); ok(pr.kind === 'two' && pr.lamTeX.join() === '1,0' && pr.invertible === false, 'projection');
  const fib = A2([['1', '1'], ['1', '0']]); ok(fib.lamTeX[0] === '\\frac{1 + \\sqrt{5}}{2}' && fib.lamTeX[1] === '\\frac{1 - \\sqrt{5}}{2}', fib.lamTeX.join(' | '));
  const r30 = A2([['√3/2', '-1/2'], ['1/2', '√3/2']]); ok(r30.kind === 'complex' && r30.exact && r30.det.eq(F1), 'rotation by 30°, exactly');
  const r37 = A2([['cos 37', '-sin 37'], ['sin 37', 'cos 37']]); ok(r37.kind === 'complex' && !r37.exact && Math.abs(r37.detN - 1) < 1e-12, 'rotation by 37°');
  const dg = A2([['3', '0'], ['0', '-1']]); ok(dg.kind === 'two' && dg.vecs.some((v) => Math.abs(v[1]) < 1e-12) && dg.vecs.some((v) => Math.abs(v[0]) < 1e-12), 'diagonal: the axes');
  for (let k = 0; k < 300; k++) {
    const N = [[R0.int(-4, 4), R0.int(-4, 4)], [R0.int(-4, 4), R0.int(-4, 4)]], an = A2(N.map((r) => r.map(String)));
    const disc = (N[0][0] + N[1][1]) ** 2 - 4 * (N[0][0] * N[1][1] - N[0][1] * N[1][0]);
    ok((disc < 0) === (an.kind === 'complex') && (disc === 0) === (an.kind === 'repeated' || an.kind === 'scalar'), 'kind');
    an.vecs.forEach((v, i) => { const l = an.lamsN[i]; ok(Math.hypot(N[0][0] * v[0] + N[0][1] * v[1] - l * v[0], N[1][0] * v[0] + N[1][1] * v[1] - l * v[1]) < 1e-9, 'Av = λv'); });
  }
});
test('Labs: RREF reports match elimination and render', () => {
  let seen = { unique: 0, indeterminate: 0, none: 0 };
  for (let k = 0; k < 150; k++) {
    const m = R0.int(1, 4), aug = R0.chance(0.7), n = R0.int(1, aug ? 4 : 5), g = k % 5 === 0 ? rc : k % 3 ? ri : rf;
    let Mx = aug && k % 4 ? LA.LABS.randomSystem(R0, m, n, R0.pick(['unique', 'indeterminate', 'none'])) : null;
    if (!Mx) Mx = rmat(R0, m, n + (aug ? 1 : 0), g);
    const rep = LA.LABS.rrefReport(Mx, aug);
    checkMarkup(rep.html, 'rref ' + m + '×' + Mx[0].length);
    if (aug) { const s = solve(Mx.map((r) => r.slice(0, n)), Mx.map((r) => r[n])); ok(rep.type === s.type, 'type'); seen[s.type]++; }
    else ok(rep.rank === rank(Mx), 'rank');
  }
  ok(seen.unique && seen.indeterminate && seen.none, JSON.stringify(seen));
});
test('Labs: determinant and inverse reports', () => {
  for (let k = 0; k < 160; k++) {
    const n = (k % 4) + 1, g = k % 7 === 0 ? rc : ri;
    const A = k % 5 === 0 ? LA.LABS.randomSquare(R0, n, true) : k % 3 === 0 ? LA.LABS.randomSquare(R0, n, false) : rmat(R0, n, n, g);
    for (const opt of [{ method: 'cofactor', line: 'best' }, { method: 'rows' }, { method: 'cofactor', line: (R0.chance(0.5) ? 'r' : 'c') + R0.int(1, n) }]) {
      const d = LA.LABS.detReport(A, opt); checkMarkup(d.html, 'det ' + n + ' ' + JSON.stringify(opt)); ok(d.det.eq(detCofactor(A)), 'det');
    }
    const iv = LA.LABS.invReport(A); checkMarkup(iv.html, 'inv ' + n);
    ok((iv.inv === null) === det(A).isZero(), 'singular exactly when |A| = 0');
    if (iv.inv) ok(isIdentity(mul(A, iv.inv)), 'A·A⁻¹ = I');
  }
  for (let k = 0; k < 40; k++) { const n = R0.int(2, 4); ok(det(LA.LABS.randomSquare(R0, n, true)).isZero(), 'random singular is singular'); ok(!det(LA.LABS.randomSquare(R0, n, false)).isZero(), 'random invertible is invertible'); }
  for (let k = 0; k < 60; k++) {
    const m = R0.int(2, 4), n = R0.int(2, 4), kind = R0.pick(['unique', 'indeterminate', 'none']), Mx = LA.LABS.randomSystem(R0, m, n, kind);
    if (!Mx) continue;
    const s = solve(Mx.map((r) => r.slice(0, n)), Mx.map((r) => r[n]));
    ok(s.type === kind || (kind === 'unique' && m < n), 'random ' + kind + ' (' + m + '×' + n + ') gave ' + s.type);
  }
});

/* ---------- Exam papers ---------- */
test('Exam: the Christmas paper is the four problems of the last two Christmas exams; Final uses everything', () => {
  const EX = LA.EXAM, xm = EX.pool('xmas'), fi = EX.pool('final');
  ok(xm.map((t) => t.id).join() === 'products,lintrans,system4,det4n' && xm.every((t) => t.modules.every((m) => m <= 6)), 'christmas pool: ' + xm.map((t) => t.id));
  for (const count of [4, 6, 99]) {
    const P = EX.paper('xmas', count, 4242 + count);
    ok(P.questions.map((x) => x.label + ':' + x.pts).join(' ') === '[1]:37 [2]:24 [3]:20 [4]:19', 'the Christmas paper, whatever the count: ' + P.questions.map((x) => x.label + ':' + x.pts).join(' '));
  }
  ok(fi.length === EX.types.length && ['ldu', 'eig', 'lsq', 'matlab'].every((id) => fi.some((t) => t.id === id)), 'final pool');
  ok(['products', 'lintrans', 'system4', 'det4n', 'ak', 'hermtf', 'block', 'ldu'].every((id) => EX.types.some((t) => t.id === id)), 'the eight exam types of the spec');
});
test('Exam: true/false statements are each verified', () => {
  for (const s of LA.EXAM.TF) for (let k = 0; k < 20; k++) ok(s.v(LA.rng(1000 + k)), 'statement "' + s.s.slice(0, 50) + '"');
  for (const s of LA.EXAM.TF) checkMarkup(s.s + ' ' + s.why, 'tf');
});
test('Exam: papers in both modes, every length', () => {
  for (const mode of ['xmas', 'final']) for (const count of [4, 6, 99]) for (let seed = 1; seed <= 6; seed++) {
    const P = LA.EXAM.paper(mode, count, seed * 104729), want = Math.min(count, LA.EXAM.pool(mode).length);
    ok(P.questions.length === want, mode + ' ' + count + ': ' + P.questions.length + ' questions');
    ok(P.questions.reduce((s, x) => s + x.pts, 0) === 100 && P.questions.every((x) => x.pts > 0), 'points add to 100');
    ok(P.questions.every((x) => LA.EXAM.pool(mode).some((tp) => tp.id === x.type)), 'question from the pool');
    for (const x of P.questions) { ok(x.q.check.ok, x.type + ' self-check'); checkMarkup(x.q.prompt, x.type + ' prompt'); checkMarkup(x.q.answer, x.type + ' answer'); x.q.steps.forEach((s, i) => checkMarkup(s, x.type + ' step ' + i)); }
  }
});
for (const tp of LA.EXAM.types) {
  test('Exam type ' + tp.id + ': 60 questions', () => {
    for (let k = 1; k <= 60; k++) { const q = LA.EXAM.question(tp, LA.rng(k * 7907)); ok(q && q.check.ok, 'seed ' + k); checkMarkup(q.prompt, tp.id); checkMarkup(q.answer, tp.id); q.steps.forEach((s) => checkMarkup(s, tp.id)); }
  });
}
test('MATLAB helpers: format short, double LU, Hilbert facts', () => {
  const ML = LA.ML;
  ok(ML.short(1 / 3) === '0.3333' && ML.short(-2) === '-2' && ML.short(1.6534e-7) === '1.6534e-07' && ML.short(28375) === '28375' && ML.short(123456.7) === '1.2346e+05', ML.short(1.6534e-7));
  ok(Math.abs(ML.luDet([[1, 2], [3, 4]]) + 2) < 1e-12 && ML.luSolve([[2, 1], [1, 3]], [3, 5]).every((x, i) => Math.abs(x - [0.8, 1.4][i]) < 1e-12), 'LU');
  for (let n = 1; n <= 9; n++) ok(det(ML.hilb(n)).eq(ML.hilbDetFormula(n)) && inv(ML.hilb(n)).flat().every((x) => x.isInt()), 'hilb ' + n);
  ok(ML.sym('ans', mat([[-2, 1], ['3/2', '-1/2']])) === 'ans =\n\n[ -2,    1]\n[3/2, -1/2]', JSON.stringify(ML.sym('ans', mat([[-2, 1], ['3/2', '-1/2']]))));
});

/* ---------- Worked example and written content ---------- */
test('Module 1 worked example: hand-written answers', () => {
  const W = LA.WORKED.m1, E = W.expect;
  for (const [name, size] of Object.entries(E.defined)) {
    const X = W[name[0]], Y = W[name[1]];
    let got = null; try { const P = mul(X, Y); got = [P.length, P[0].length]; } catch (e) { got = null; }
    ok(JSON.stringify(got) === JSON.stringify(size), name + ' size ' + JSON.stringify(got));
  }
  eqMat(mul(W.A, W.B), mat(E.AB), 'AB'); eqMat(mul(W.B, W.A), mat(E.BA), 'BA');
  ok(trace(mul(W.A, W.B)).eq(F(E.trace)) && trace(mul(W.B, W.A)).eq(F(E.trace)), 'traces');
  ok(E.AB[0][0] + E.AB[1][1] === 10 && E.BA[0][0] + E.BA[1][1] + E.BA[2][2] === 10, 'the sums written out in the text');
  eqMat(T(mul(W.A, W.B)), mat(E.ABT)); eqMat(mul(T(W.B), T(W.A)), mat(E.ABT), 'B^T A^T');
  eqMat(mul(W.C, W.C), mat(E.C2)); eqMat(mul(mul(W.C, W.C), W.C), mat(E.C3));
  let P = eye(2); for (let n = 1; n <= 12; n++) { P = mul(P, W.C); eqMat(P, mat(E.Cn(n)), 'C^' + n); }
  eqMat([cross(W.v, W.w)], [LA.vec(E.vxw)]);
  ok(triple(W.u, W.v, W.w).eq(F(E.triple)) && det([W.u, W.v, W.w]).eq(F(E.triple)) && E.volume === Math.abs(E.triple));
  ok(1 * 1 + 2 * 6 + 0 * -2 === E.triple, 'u·(v×w) as written');
});
test('Written content parses (rules, question types, worked example)', () => {
  const C = LA.CONTENT;
  for (const id of Object.keys(C).filter((k) => /^m\d$/.test(k))) {
    const c = C[id];
    checkMarkup(c.bigIdea, id + ' big idea'); checkMarkup(c.intro, id + ' intro');
    c.rules.forEach(([t, b]) => { checkMarkup(t + ' ' + b, id + ' rule ' + t); });
    c.types.forEach((ty) => [ty.looks, ...ty.steps, ...ty.tricks, ...ty.mistakes].forEach((s) => checkMarkup(s, id + ' type ' + ty.name)));
    const w = c.worked();
    checkMarkup(w.question, id + ' worked question'); checkMarkup(w.answer, id + ' worked answer'); w.steps.forEach((s, i) => checkMarkup(s, id + ' worked step ' + (i + 1)));
    const all = w.question + w.steps.join('') + w.answer;
    if (id === 'm1') ok(all.includes(texMat(mat(LA.WORKED.m1.expect.AB))) && all.includes(texMat(mat(LA.WORKED.m1.expect.BA))), 'worked example shows the checked AB and BA');
  }
});
for (const id of Object.keys(LA.WORKED).filter((k) => typeof LA.WORKED[k].verify === 'function')) {
  test('Worked example ' + id + ': hand-written answers', () => {
    const res = LA.WORKED[id].verify();
    const bad = res.filter((r) => !r[1]).map((r) => r[0]);
    ok(res.length > 0 && !bad.length, 'failed: ' + bad.join('; '));
  });
}

/* ---------- Quizzes ---------- */
const QZ = LA.QUIZ;
// The sealed sheets open only with the password; without it, the checks that need them are skipped (and said so).
const PW = process.env.SITE_PASSWORD || '';
let opened = false, openErr = '';
if (PW) { try { await QZ.openWith(await QZ.keyFromPassword(PW)); opened = true; } catch (e) { openErr = e.message || String(e); } }
test('Quizzes: the sealed sheets' + (PW ? ' open with SITE_PASSWORD' : ' (SITE_PASSWORD not set: not opened)'), () => {
  const b = QZ.box;
  ok(b && b.v === 1 && b.kdf === 'PBKDF2-SHA256' && b.iter >= 100000 && b.salt && b.iv && b.zip === 'gzip' && b.ct, 'the sealed box is missing or malformed');
  ok(QZ.sheets.concat(QZ.past).every((s) => PW ? !!s.qs : !s.qs), PW ? 'a sheet did not open' : 'a sheet is readable without the password');
  ok(QZ.papers.every((s) => PW ? !!s.qs && s.qs.length > 0 : !s.qs), PW ? 'a past paper did not open' : 'a past paper is readable without the password');
  if (PW) ok(opened, 'SITE_PASSWORD does not open the sealed sheets: ' + openErr);
  const site = JSON.parse(readFileSync(new URL('../math/linear-algebra/locked.json', here), 'utf8'));
  ok(b.salt === site.salt && b.iter === site.iter, "sealed with another salt than the study site's: a key the site remembered would not open it (run seal-quizzes.mjs)");
  ok(QZ.normalize(' AB-cd ef ') === 'abcdef', 'case, spaces and hyphens are ignored, as on the site');
});
if (opened) test('Quizzes: nothing of a sealed sheet is readable in index.html', () => {
  const open = html.replace(/\/\* SEALED:BEGIN \*\/[\s\S]*?\/\* SEALED:END \*\//, '').replace(/\s+/g, '');
  for (const s of QZ.sheets.concat(QZ.past, QZ.papers)) for (const q of s.qs) {
    const text = [q.stem, ...(q.parts || []), ...q.answer, q.sol].join(' ');
    const big = (m) => (m.match(/&|\\\\/g) || []).length >= 3 && /\d/.test(m), nums = (v) => { const f = [v].flat(Infinity); return f.length >= 4 && f.every((x) => typeof x === 'number'); };
    const bits = [...(/\$/.test(q.stem) ? [q.stem] : []), q.sol, ...[...text.matchAll(/\\begin\{[pv]matrix\}[\s\S]*?\\end\{[pv]matrix\}/g)].map((m) => m[0]).filter(big),
      ...Object.entries(q.params || {}).flatMap(([k, v]) => (k === 'mats' ? v.map((x) => [k, x]) : [[k, v]])).filter(([k, v]) => k !== 'parts' && k !== 'hide' && Array.isArray(v) && nums(v)).map(([, v]) => JSON.stringify(v))];
    for (const bit of bits) ok(!open.includes(bit.replace(/\s+/g, '')), (s.title || QZ.nameOf(s)) + ' ' + q.label + ' is readable outside the sealed box: ' + bit.slice(0, 60));
  }
});
test('Quizzes: each sheet\'s public entry (when, what, shapes, follow-ups)', () => {
  ok(QZ.past.length === 10 && new Set(QZ.past.map((s) => s.id)).size === 10 && QZ.past.every((s) => /^p\d\d-\d\d$/.test(s.id) && s.name === s.year + ' Quiz ' + s.no && s.date && s.covers && s.topics && !s.followups),
    'the earlier years\' quizzes: ten, each with an id, a name from its year and number, when, what, and no follow-ups');
  ok(QZ.past.map((s) => s.id).join() === 'p24-07,p25-12,p24-08,p25-13,p24-09,p25-14,p24-10,p25-15,p24-11,p24-12', 'the earlier years\' quizzes in class order, each span newest year first');
  ok(QZ.sheet('p25-14') === QZ.past.find((s) => s.id === 'p25-14') && QZ.sheet('14') === QZ.sheets.find((s) => s.no === '14'), 'QZ.sheet finds a number or an earlier id');
  for (const s of QZ.sheets.concat(QZ.past)) {
    ok(Array.isArray(s.shape) && s.shape.length && s.shape.every((x) => typeof x.label === 'string' && (x.label || s.shape.length === 1) && QZ.kinds[x.kind] && x.like && typeof x.like === 'object'), QZ.nameOf(s) + ': shapes');
    if (opened) s.shape.forEach((x, i) => ok(x.label === s.qs[i].label && x.kind === s.qs[i].kind && JSON.stringify(x.like) === JSON.stringify(QZ.shapeOf(s.qs[i].kind, s.qs[i].params)), QZ.nameOf(s) + ' ' + x.label + ': the public shape is not the sheet\'s'));
  }
});
test('Past papers: the public list, and with SITE_PASSWORD each paper as the exam page shows it', () => {
  ok(QZ.papers.map((s) => s.id).join() === 'p2025,p2024,p2022,p2023,p2023r' && QZ.papers.every((s) => s.title && s.sub && [60, 90].includes(s.minutes) && s.points === 100 && ['xmas', 'final'].includes(s.group)),
    'five past papers, each with a title, a line, its minutes, its points and its group');
  ok(QZ.papers.every((s) => !s.qs || (s.qs.length && s.qs.every((q) => q.stem && q.answer.length && q.sol))), 'every question of an opened paper has a stem, an answer and a solution');
  if (!opened) return;
  for (const s of QZ.papers) {
    ok(s.qs.reduce((t, q) => t + q.pts.reduce((a, b) => a + b, 0), 0) === s.points, s.title + ': the points add up to ' + s.points);
    for (const q of s.qs) {
      const v = QZ.paperQuestion(q), html = v.prompt + v.answer + v.steps.join('');
      ok(v.prompt && v.answer && v.steps.length && !/\*\*|undefined/.test(html), s.title + ' ' + q.label + ': it renders');
      for (const m of html.matchAll(/\$\$([\s\S]+?)\$\$|\$([^$]+)\$/g)) {
        try { katex.renderToString(m[1] || m[2], { throwOnError: true, displayMode: !!m[1], strict: 'ignore' }); } catch (e) { ok(false, s.title + ' ' + q.label + ': KaTeX ' + e.message.slice(0, 80)); }
      }
    }
  }
});
const asTyped = (k, v) => QZ.solved(Object.assign({}, k, { value: v })); // what typing the value v into k's boxes gives
test('Quizzes: reading typed numbers', () => {
  const v = (s) => QZ.parseNum(s).v;
  ok(v('-3/2').eq(F(-3, 2)) && v('−3/2').eq(F(-3, 2)) && v(' 4 ').eq(F(4)) && v('1.5').eq(F(3, 2)) && v('6/4').eq(F(3, 2)) && v('+2').eq(F(2)), 'plain forms');
  ok(v('(-3)/2').eq(F(-3, 2)) && v('-(3/2)').eq(F(-3, 2)) && v('3/(-2)').eq(F(-3, 2)) && v('３／２').eq(F(3, 2)) && v('- 3 / 2').eq(F(-3, 2)), 'brackets, full-width, spaces');
  ok(String(v('ー5')) === '-5' && String(v('－１／２')) === '-1/2' && String(v('２ー３ｉ')) === String(v('2-3i')), 'typed on a Japanese keyboard: full-width characters, and ー for its minus key');
  ok(QZ.parseNum('').empty && QZ.parseNum('   ').empty, 'empty');
  for (const bad of ['x', '1/0', '1/2/3', '--1', '2a', '/3', '3/', 'pi', '√', 'sqrt()', '√2/0', '2i3']) ok(QZ.parseNum(bad).bad, 'should not read "' + bad + '"');
  const S29 = new LA.Sq(F0, F1, 29n);
  ok(['√29', 'sqrt(29)', 'sqrt29', ' √ 29 ', '√116/2'].every((t) => v(t).eq(S29)), 'roots, simplified');
  ok(v('2√3').eq(new LA.Sq(F0, F(2), 3n)) && v('-3√5/2').eq(new LA.Sq(F0, F(-3, 2), 5n)) && v('√4').eq(F(2)) && v('√(1/1)') === undefined, 'coefficients and perfect squares');
  ok(v('2-3i').eq(LA.Cx.parse('2-3i')) && v('-i').eq(LA.Cx.parse('-i')) && v('3i').eq(LA.Cx.parse('3i')) && v('5+0i').eq(F(5)), 'complex numbers');
  // a rotated point: a + b√d, as a sum or over one denominator (the Christmas exam's rotation, 18 Dec 2026)
  const S7 = new LA.Sq(F(7, 2), F(-7, 2), 3n), S1 = new LA.Sq(F(1, 2), F(-1, 2), 3n);
  ok(['7/2-7√3/2', '(7-7√3)/2', '-7√3/2+7/2', '7/2 - 7 sqrt(3)/2', '7/2-7sqrt3/2'].every((t) => v(t) && v(t).eq(S7)), 'a + b√d');
  ok(['1/2-√3/2', '-√3/2+1/2', '1/2-sqrt(3)/2', '(1-√3)/2'].every((t) => v(t) && v(t).eq(S1)) && v('3+√12').eq(new LA.Sq(F(3), F(2), 3n)) && v('√3-√3+2').eq(F(2)), 'a + b√d, more forms');
  for (const bad of ['1/2-√3-√2', '(1+√2)/0', '√3+', '1+-√2', '(√2', '2+√2/0']) ok(QZ.parseNum(bad).bad, 'should not read "' + bad + '"');
  const rot = { type: 'vec', value: [S7, new LA.Sq(F(7, 2), F(7, 2), 3n)] };
  ok(QZ.mark(rot, QZ.solved(rot)).ok && QZ.mark(rot, ['(7-7√3)/2', '7/2+7√3/2']).ok && !QZ.mark(rot, ['7/2+7√3/2', '(7-7√3)/2']).ok, 'a rotated point, typed both ways');
});
test('Quizzes: marking answer boxes, slips and hints', () => {
  const n = { type: 'num', value: F(4), traps: [{ value: F(-4), msg: 'TRAP' }] };
  ok(QZ.mark(n, '4').ok && QZ.mark(n, '8/2').ok && QZ.mark(n, '4.0').ok, 'num right');
  ok(QZ.mark(n, '-4').msg === 'TRAP' && QZ.mark(n, '').msg === 'No answer.' && /Couldn/.test(QZ.mark(n, 'abc').msg) && !QZ.mark(n, '5').ok, 'num wrong');
  ok(/Check the sign/.test(QZ.mark({ type: 'num', value: F(3) }, '-3').msg), 'sign hint');
  const sz = { type: 'size', value: [2, 3] };
  ok(QZ.mark(sz, ['2', '3']).ok && /Rows come first/.test(QZ.mark(sz, ['3', '2']).msg) && !QZ.mark(sz, ['2', '2']).ok, 'size');
  const V = mat([[1, 2], [3, 4]]), mk = { type: 'mat', value: V, traps: [{ value: mat([[4, 3], [2, 1]]), msg: 'TRAP' }] };
  ok(QZ.mark(mk, QZ.solved(mk)).ok, 'mat right');
  ok(QZ.mark(mk, asTyped(mk, mat([[4, 3], [2, 1]]))).msg === 'TRAP', 'mat trap');
  ok(/flipped/.test(QZ.mark(mk, asTyped(mk, mat([[-1, -2], [-3, -4]]))).msg), 'mat sign');
  ok(/swapped/.test(QZ.mark(mk, asTyped(mk, mat([[1, 3], [2, 4]]))).msg), 'mat transpose');
  const one = QZ.mark(mk, asTyped(mk, mat([[1, 2], [3, 5]])));
  ok(!one.ok && /1 of 4 entries is wrong/.test(one.msg) && one.cells[1][1] === false && one.cells[0][0] === true, 'one entry wrong: ' + one.msg);
  ok(/answer is/.test(QZ.mark(mk, asTyped(mk, mat([[1, 2, 3], [3, 4, 5]]))).msg), 'wrong size');
  const half = asTyped(mk, V); half.cells[1][1] = ''; ok(/every entry/.test(QZ.mark(mk, half).msg), 'an empty entry');
  const resized = asTyped(mk, mat([[1, 2, 9], [3, 4, 9]])); resized.c = 2; ok(QZ.mark(mk, resized).ok, 'boxes outside the chosen size are ignored');
  const pn = { type: 'prod', value: null, why: 'WHY' }, pv = { type: 'prod', value: V, why: 'WHY' };
  ok(QZ.mark(pn, { def: false }).ok && QZ.mark(pn, { def: true, mat: QZ.solved(mk) }).msg === 'WHY' && QZ.mark(pn, { def: null }).msg === 'No answer.', 'prod not defined');
  ok(QZ.mark(pv, QZ.solved(pv)).ok && QZ.mark(pv, { def: false }).msg === 'WHY', 'prod defined');
  const ps = { type: 'psize', value: [2, 1], why: 'WHY' };
  ok(QZ.mark(ps, { def: true, size: ['2', '1'] }).ok && !QZ.mark(ps, { def: true, size: ['1', '2'] }).ok && QZ.mark(ps, { def: false }).msg === 'WHY', 'psize');
  const ch = { type: 'choice', options: ['a', 'b'], value: 1, why: 'WHY' };
  ok(QZ.mark(ch, 1).ok && QZ.mark(ch, 0).msg === 'WHY' && !QZ.mark(ch, null).ok, 'choice');
  ok(QZ.mark({ type: 'self' }, true).ok && !QZ.mark({ type: 'self' }, false).ok && !QZ.mark({ type: 'self' }, undefined).ok, 'self');
  const vk = { type: 'vec', value: [F(1), F(-2)], traps: [{ value: [F(-1), F(2)], msg: 'TRAP' }] };
  ok(QZ.mark(vk, ['1', '-2']).ok && QZ.mark(vk, ['-1', '2']).msg === 'TRAP' && /every box/.test(QZ.mark(vk, ['1', '']).msg), 'vec');
});
test('Quizzes: the markup of the retyped sheets', () => {
  ok(QZ.md('**(1)** a $x<y$ and b\n\n- one\n- two\ncontinued') === '<p><strong>(1)</strong> a $x\\lt y$ and b</p><ul><li>one</li><li>two continued</li></ul>', QZ.md('**(1)** a $x<y$ and b\n\n- one\n- two\ncontinued'));
  const st = QZ.mdSteps('**(1)** first\n\nmore of it\n\n**(2)** second');
  ok(st.length === 2 && st[0] === '<p>first</p><p>more of it</p>' && st[1] === '<p>second</p>', JSON.stringify(st));
});
test('Quizzes: every retyped ' + (opened ? 'in-class sheet and ' : '') + 'follow-up is right', () => {
  ok(QZ.sheets.length >= 1, 'no sheets');
  const nos = QZ.sheets.map((s) => +s.no);
  ok(nos.every((x, i) => i === 0 || x > nos[i - 1]), 'sheets in order: ' + nos);
  for (const s of QZ.sheets) {
    ok(s.no && s.date && s.set && s.covers && s.coversWhen && s.topics && s.shape.length, 'Quiz ' + s.no + ': its details');
    ok(s.followups && s.followups.A && s.followups.B, 'Quiz ' + s.no + ': follow-ups A and B');
    for (const [nm, src] of [['sheet', s.qs ? s : null], ['follow-up A', s.followups.A], ['follow-up B', s.followups.B]]) for (const q of src ? src.qs : []) {
      const where = 'Quiz ' + s.no + ' ' + nm + ' ' + q.label;
      ok(QZ.kinds[q.kind], where + ': unknown kind ' + q.kind);
      const bad = QZ.verifyReal(q).filter((r) => !r[1]).map((r) => r[0]);
      ok(!bad.length, where + ': ' + bad.join('; '));
      const rq = QZ.realQuestion(q);
      checkMarkup(rq.prompt, where + ' prompt'); checkMarkup(rq.answer, where + ' answer'); rq.steps.forEach((x, i) => checkMarkup(x, where + ' step ' + (i + 1)));
      ok(rq.steps.length >= 2, where + ': steps');
      for (const k of rq.keys) { checkMarkup(k.label, where + ' key'); ok(QZ.mark(k, QZ.solved(k)).ok, where + ': its own answer is not marked right'); }
    }
  }
  for (const s of opened ? QZ.past : []) for (const q of s.qs) { // the earlier years' sheets: no follow-ups
    const where = s.name + ' ' + q.label;
    ok(QZ.kinds[q.kind], where + ': unknown kind ' + q.kind);
    const bad = QZ.verifyReal(q).filter((r) => !r[1]).map((r) => r[0]);
    ok(!bad.length, where + ': ' + bad.join('; '));
    const rq = QZ.realQuestion(q);
    checkMarkup(rq.prompt, where + ' prompt'); checkMarkup(rq.answer, where + ' answer'); rq.steps.forEach((x, i) => checkMarkup(x, where + ' step ' + (i + 1)));
    ok(rq.steps.length >= 2, where + ': steps');
    for (const k of rq.keys) { checkMarkup(k.label, where + ' key'); ok(QZ.mark(k, QZ.solved(k)).ok, where + ': its own answer is not marked right'); }
  }
});
test('Quizzes: a wrong retyped answer or a wrong number in a stem is caught', () => {
  const q = QZ.sheets[0].followups.A.qs[0];
  const t1 = Object.assign({}, q, { answer: q.answer.map((a) => a.replace('-15&-4&6', '-15&-4&7')) });
  ok(QZ.verifyReal(t1).some((r) => !r[1]), 'a changed answer entry');
  const t2 = Object.assign({}, q, { params: Object.assign({}, q.params, { A: q.params.A.map((r, i) => r.map((x, j) => (i === 0 && j === 0 ? x + 1 : x))) }) });
  ok(QZ.verifyReal(t2).some((r) => !r[1]), 'numbers that differ from the stem');
  const v = QZ.sheets[0].followups.B.qs[1], t3 = Object.assign({}, v, { answer: ['$-3$ (the volume)'] });
  ok(QZ.verifyReal(t3).some((r) => !r[1]), 'a negative volume');
});
const realTpls = QZ.sheets.flatMap((s) => (s.qs ? ['sheet:' + s.no] : []).concat(Object.keys(s.followups || {}).map((w) => 'fu:' + s.no + ':' + w)))
  .concat(QZ.past.flatMap((s) => (s.qs ? ['sheet:' + s.id] : [])));
for (const tpl of QZ.templates().map((t) => t.id).concat(realTpls)) {
  const real = /^(sheet|fu):/.test(tpl);
  test('Quiz template ' + tpl + ': ' + (real ? 'its questions' : '300 quizzes') + ' check themselves, render, and mark typed answers', () => {
    for (let seed = 1; seed <= (real ? 1 : 300); seed++) {
      const z = QZ.make(tpl, seed * 104723);
      ok(z && z.questions.length, 'seed ' + seed * 104723 + ': no quiz');
      const want = tpl.startsWith('like:') ? QZ.sheet(tpl.slice(5)).shape.length : tpl === 'mixed' ? 3 : tpl === 'mistakes' ? 5 : z.questions.length;
      ok(z.questions.length === want, 'seed ' + seed + ': ' + z.questions.length + ' questions');
      z.questions.forEach((q, i) => {
        const where = tpl + ' seed ' + seed * 104723 + ' ' + (q.src || '') + ' ' + q.label;
        ok(q.label === '[' + (i + 1) + ']' || (real && q.label === '' && z.questions.length === 1), where + ': label'); // a sheet of one unnumbered question (Quiz 14)
        ok(q.check && q.check.ok, where + ': self-check failed: ' + (q.check && q.check.failed.join('; ')));
        checkMarkup(q.prompt, where + ' prompt'); checkMarkup(q.answer, where + ' answer'); q.steps.forEach((x, j) => checkMarkup(x, where + ' step ' + (j + 1)));
        ok(q.keys.length > 0, where + ': no answer boxes');
        if (!real) ok(QZ.consistent(q), where + ': a key is not what the answer shows');
        for (const k of q.keys) {
          checkMarkup(k.label, where + ' key label'); checkMarkup(QZ.keyHTML(k), where + ' key');
          ok(QZ.mark(k, QZ.solved(k)).ok, where + ': typing ' + k.label + ' right is not marked right');
          ok(!QZ.mark(k, QZ.blank(k)).ok, where + ': an empty box is marked right');
          // a matrix's last entry is marked too (a 6 × 6 inverse was once compared only in its top-left 4 × 4)
          const M0 = k.type === 'mat' ? QZ.solved(k) : k.type === 'prod' && k.value ? QZ.solved(k).mat : null;
          if (M0) {
            ok(M0.r <= QZ.MAXDIM && M0.c <= QZ.MAXDIM && M0.cells.length >= M0.r && M0.cells.every((row) => row.length >= M0.c), where + ': ' + M0.r + ' × ' + M0.c + ' is beyond the box grid');
            const S = QZ.solved(k), G = k.type === 'mat' ? S : S.mat;
            G.cells[G.r - 1][G.c - 1] = String(G.cells[G.r - 1][G.c - 1]) + '+1';
            ok(!QZ.mark(k, S).ok, where + ': a wrong last entry of ' + k.label + ' is marked right');
          }
          if (k.why) checkMarkup(k.why, where + ' why');
          for (const t of k.traps || []) {
            checkMarkup(t.msg, where + ' slip note');
            const r = QZ.mark(k, asTyped(k, t.value));
            ok(!r.ok && r.msg === t.msg, where + ': the slip of ' + k.label + ' is not named (' + r.msg + ')');
          }
        }
      });
    }
  });
}
test('Quizzes: "Like Quiz N" keeps the kinds, matrix sizes and parts of the sheet, sealed or not', () => {
  for (const s of QZ.sheets.concat(QZ.past)) for (let seed = 1; seed <= 60; seed++) {
    const z = QZ.make('like:' + (s.id || s.no), seed);
    s.shape.forEach((x, i) => {
      const g = z.questions[i], got = QZ.shapeOf(g.src, g.params);
      ok(g.src === x.kind, 'kind');
      if (x.kind === 'q.allprod') { const key = (a) => a.map((d) => d.join('x')).sort().join(); ok(key(got.sizes) === key(x.like.sizes) && got.names.join() === x.like.names.join(), 'sizes ' + key(got.sizes)); }
      else ok(JSON.stringify(got) === JSON.stringify(x.like), 'shape ' + JSON.stringify(got));
    });
  }
  ok(QZ.sheets.every((s) => !!QZ.make('sheet:' + s.no, 0) === !!s.qs) && QZ.past.every((s) => !!QZ.make('sheet:' + s.id, 0) === !!s.qs), 'a sheet can be taken as a test exactly when it is open');
});
test('Quizzes: the earlier years\' quizzes: "Like an earlier year\'s quiz" draws each of them, and never a sheet\'s own pattern or proof', () => {
  const titles = new Set();
  for (let seed = 1; seed <= 120; seed++) {
    const z = QZ.make('past', seed);
    ok(z && z.questions.length, 'past seed ' + seed + ': no quiz');
    titles.add(z.title);
    for (const q of z.questions) {
      if (q.src === 'q.detsx') ok(!(q.params.pat.pos === 'last' && q.params.pat.v === 'x' && q.params.pat.c === 'a'), 'an earlier sheet\'s own (n + 1) × (n + 1) pattern was drawn');
      if (q.src === 'q.prove') ok(!QZ.proofs[q.params.id].sheet, 'an earlier sheet\'s own proof was drawn');
      if (opened) for (const s of QZ.sheets.concat(QZ.past)) for (const r of s.qs) if (r.kind === q.src) { const js = (v) => JSON.stringify(v, (k, x) => (typeof x === 'bigint' ? String(x) : x)); ok(js(r.params) !== js(q.params), 'a new quiz repeats ' + QZ.nameOf(s) + ' ' + r.label); }
    }
  }
  ok(QZ.past.every((s) => titles.has('Like ' + s.name)), 'not every earlier quiz was drawn: ' + [...titles].join(', '));
  ok(QZ.templates().some((t) => t.id === 'past') && QZ.make('like:p25-14', 5).title === 'Like AY2025 Quiz 14', 'the template is listed, and a new quiz is named after its sheet');
  // the kinds' slips: Cramer upside down; the cofactors not transposed, the adjugate not divided
  const c = QZ.kinds['q.cramer'].build({ A: [[1, 2, 0], [0, 1, 3], [2, 0, 1]], b: [5, 11, 5] }), ck = c.keys[0];
  ok(ck.traps.length === 1 && QZ.mark(ck, QZ.solved(Object.assign({}, ck, { value: ck.traps[0].value }))).msg === ck.traps[0].msg, 'Cramer upside down is named');
  const iv = QZ.kinds['q.inv'].build({ kinds: ['cof3', 'tri4'], mats: [[[1, 2, 0], [0, 1, 3], [2, 0, 1]], [[1, 2, 0, 1], [0, -1, 3, 2], [0, 0, 2, 5], [0, 0, 0, 1]]] });
  ok(iv.keys[0].traps.length === 2 && iv.keys[0].shown && iv.check.ok, 'inverse by cofactors: two slips named, the answer as a fraction times the adjugate');
});
test('Quizzes: Mixed uses only the modules taught so far; Common mistakes mixes its slips', () => {
  const modOf = (q) => (QZ.kinds[q.src] ? QZ.kinds[q.src].module : LA.GEN[q.src].module);
  const seenMixed = new Set(), seenMk = new Set();
  for (let seed = 1; seed <= 150; seed++) {
    const z = QZ.make('mixed', seed);
    ok(z.questions.every((q) => QZ.covered.includes(modOf(q))), 'mixed module');
    ok(new Set(z.questions.map((q) => q.src)).size === 3, 'mixed: three different kinds');
    ok(new Set(z.questions.map(modOf)).size === Math.min(3, QZ.covered.length), 'mixed: one per module');
    z.questions.forEach((q) => seenMixed.add(q.src));
    const m = QZ.make('mistakes', seed), kinds = m.questions.map((q) => QZ.kinds[q.src]);
    ok(kinds.every((k) => k && k.mistake) && new Set(m.questions.map((q) => q.src)).size === 5, 'mistakes: five different slips');
    ok(kinds.filter((k) => k.mistake === 'main').length === 3, 'mistakes: three of the main slips');
    m.questions.forEach((q) => seenMk.add(q.src));
  }
  const pool = Object.values(QZ.mixedPool()).flat().map((x) => x.kind || x.gen);
  ok(pool.length >= 12 && pool.every((x) => seenMixed.has(x)), 'every Mixed source is used: missing ' + pool.filter((x) => !seenMixed.has(x)));
  ok(Object.keys(QZ.kinds).filter((k) => QZ.kinds[k].mistake).every((k) => seenMk.has(k)), 'every slip is used');
  ok(['mk.order', 'mk.transpose', 'mk.defined', 'mk.cofactor', 'mk.scalar'].every((k) => QZ.kinds[k] && QZ.kinds[k].mistake === 'main'), 'the five slips asked for');
  // Cramer's rule (asked for before Quiz 16): Mixed draws it, with an answer box per unknown that marks the right roots right
  ok(pool.includes('m5.cramer') && seenMixed.has('m5.cramer'), "Mixed draws Cramer's rule");
  const cr = [...Array(150).keys()].map((s) => QZ.make('mixed', s + 1)).flatMap((z) => z.questions).filter((q) => q.src === 'm5.cramer');
  ok(cr.length > 0 && cr.every((q) => q.keys.length >= 2 && q.keys.every((k) => k.type === 'num' && QZ.mark(k, QZ.solved(k)).ok)), "Cramer's answer boxes: one per unknown, the roots marked right");
});

test('Quizzes: Quiz 17\'s kinds: Mixed reaches Module 7; |A| and A⁻¹ from a given A = LU; one inverse without parts; the earlier quizzes by year', () => {
  ok(QZ.covered.join() === 'm1,m2,m3,m4,m5,m6,m7' && /^Modules 1–7, taught in Classes 35–49/.test(QZ.coveredText), 'Mixed covers Modules 1–7');
  ok((QZ.mixedPool().m7 || []).some((x) => x.kind === 'q.luinv'), 'Mixed draws |A| and A⁻¹ from A = LU for Module 7');
  const lu = [...Array(150).keys()].map((s) => QZ.make('mixed', s + 1)).flatMap((z) => z.questions).filter((q) => q.src === 'q.luinv');
  ok(lu.length > 0 && lu.every((q) => q.check.ok && q.keys.every((k) => QZ.mark(k, QZ.solved(k)).ok)), 'its answer boxes mark the right answers right');
  // both shapes: the sheet's (4 × 4, symmetric, every pivot 1) and a 3 × 3 with other pivots, as Follow-up 17-B has
  const K = QZ.kinds['q.luinv'];
  for (const like of [{ n: 4, sym: true }, { n: 3, sym: false }]) for (let seed = 1; seed <= 120; seed++) {
    const P = K.make(LA.rng(seed * 31 + like.n), like); ok(P, 'q.luinv ' + JSON.stringify(like) + ' seed ' + seed + ': no draw');
    const b = K.build(P), L = mat(P.L), U = mat(P.U), A = mul(L, U);
    ok(b.check.ok && A.length === like.n && isSymmetric(A) === like.sym, 'q.luinv ' + JSON.stringify(like) + ' seed ' + seed + ': its shape and its self-check');
    ok(LA.maxAbs(L) <= 3, 'q.luinv: L has entries from -3 to 3, so it is never the sheet\'s own (which has 6 and -7)');
    const [kd, ki] = b.keys;
    ok(QZ.mark(kd, QZ.solved(kd)).ok && QZ.mark(ki, QZ.solved(ki)).ok, 'q.luinv: its own answers are marked right');
    if (!det(A).eq(F1)) ok(kd.traps.length === 1 && QZ.mark(kd, '1').msg === kd.traps[0].msg, 'q.luinv: |A| = 1 (from |L| = 1) is named as a slip');
    ok(ki.traps.length === 1 && QZ.mark(ki, asTyped(ki, ki.traps[0].value)).msg === ki.traps[0].msg && eqM(ki.traps[0].value, mul(inv(L), inv(U))), 'q.luinv: L⁻¹U⁻¹ is named as a slip');
    checkMarkup(b.prompt, 'q.luinv prompt'); checkMarkup(b.answer, 'q.luinv answer'); b.steps.forEach((x, i) => checkMarkup(x, 'q.luinv step ' + (i + 1)));
  }
  const one = QZ.kinds['q.inv'].build({ kinds: ['cof3'], mats: [[[2, 0, -1], [-3, -1, 1], [3, 1, -2]]] });
  ok(one.check.ok && one.keys.length === 1 && one.keys[0].label === '$A^{-1}$' && !/\(1\)/.test(one.prompt + one.answer + one.steps.join('')), 'one inverse: no parts and no (1)');
  ok(QZ.pastYears().join() === 'AY2025,AY2024' && QZ.pastYears().every((y) => QZ.pastOf(y).every((s, i, a) => s.year === y && (i === 0 || +s.no > +a[i - 1].no)))
    && QZ.pastOf('AY2025').map((s) => s.no).join() === '12,13,14,15' && QZ.pastOf('AY2024').map((s) => s.no).join() === '7,8,9,10,11,12', 'the earlier quizzes by year, newest first, each by quiz number');
  ok(QZ.pastSpan() === 'Classes 35–58', 'the classes they cover: ' + QZ.pastSpan());
  const tpl = QZ.templates().find((t) => t.id === 'past'), rv = QZ.templates().find((t) => t.id === 'review');
  ok(tpl && tpl.sub.includes('Classes 35–58') && !tpl.sub.includes('45–52'), 'the template says which classes: ' + (tpl && tpl.sub));
  const r = QZ.make('review', 7);
  ok(rv && rv.label === 'Review of Quizzes 11–17' && r && r.questions.length === 11 && r.questions.some((q) => q.src === 'q.cramer') && r.questions.some((q) => ['q.inv', 'q.luinv'].includes(q.src)),
    'the review covers Quizzes 11–17: Quiz 17\'s Cramer\'s rule and its inverse or its LU');
});

test('Quizzes: Quiz 16\'s kinds: Mixed reaches Module 6 (the sweeping-out method); a general formula is ticked by hand; a √ answer is typed as a surd', () => {
  ok(QZ.covered.includes('m6') && (QZ.mixedPool().m6 || []).some((x) => x.kind === 'q.sweep'), 'Mixed draws the sweeping-out method for Module 6');
  const sw = [...Array(150).keys()].map((s) => QZ.make('mixed', s + 1)).flatMap((z) => z.questions).filter((q) => q.src === 'q.sweep');
  ok(sw.length > 0 && sw.every((q) => q.keys.every((k) => QZ.mark(k, QZ.solved(k)).ok)), 'its answer boxes mark the right roots right');
  const pat = QZ.kinds['q.npattern'].build({ s: 2, n: null, x: null });
  ok(pat.keys.length === 1 && pat.keys[0].type === 'self' && /\(x-3\)\(x-4\)\\cdots\(x-n-1\)/.test(pat.keys[0].shown) && pat.check.ok, 'the formula for column j holding j + 2: (x-3)(x-4)…(x-n-1), ticked by hand');
  const num = QZ.kinds['q.npattern'].build({ s: 1, n: 5, x: 0 });
  ok(num.keys[0].value.eq(LA.F(120)) && QZ.mark(num.keys[0], '-120').msg.includes('changes the sign'), 'n = 5, x = 0 gives 120, and -120 is named as the sign of the switch');
  const al = QZ.kinds['q.detalg'].build({ n: 3, dA: 2, dB: -5, exprs: [{ c: [1, 3], fs: [['A', 1, 'T'], ['B', 1, 'inv']] }, { c: [3, 1], fs: [['A', 1, '']] }] });
  ok(QZ.mark(al.keys[0], '-6√3/5').ok && QZ.mark(al.keys[0], '-6sqrt(3)/5').ok && !QZ.mark(al.keys[0], '-6/5').ok, '|√3 AᵀB⁻¹| = -6√3/5 typed with √ or sqrt');
  ok(QZ.mark(al.keys[1], '6').msg.includes('each of the 3 rows'), '|3A| typed as 3|A| is named');
});

/* ---------- True or false (la-tf): the bank, and the Quizzes template that draws from it ---------- */
const TFB = LA.TF;
// every claim of the class's two true–false exercise sheets, as the family and variant of the bank that ask it (with new numbers)
const SHEETS_TF = {
  matrices: ['size.swapped', 'commute.any', 'transpose.tt', 'trace.prod', 'transpose.abT', 'trace.tT', 'sizes.bRight', 'trace.scalar', 'cancel.add', 'cancel.right',
    'sizes.abba', 'inverse.zeroDef', 'binomial.sqWrong', 'binomial.diffWrong', 'inverse.prodWrong', 'reg2.iff', 'transpose.lin', 'diagonal.diagT', 'diagonal.upT',
    'diagonal.invLoUp', 'diagonal.diagPos', 'diagonal.diagPlusLo', 'symmetric.symUp', 'symmetric.sqSym', 'symmetric.kSym'],
  determinants: ['det2.plus', 'samedet.size', 'cofactor.sym', 'expansion.indep', 'expansion.allMinors', 'triangular.sum', 'scalar.general', 'sum.sum', 'product.pow',
    'swaps.switch', 'scaling.two', 'addrow.twoWrong', 'scaling.rownumGenWrong', 'dependent.eqcols', 'dependent.sumrow', 'scalar.numWrong', 'sum.eqdet', 'product.conj',
    'regular.eq0', 'sum.idPlus', 'product.abc', 'product.abba', 'product.negAny', 'block.adbc', 'block.detdet'],
  // the third sheet (Simultaneous linear equations, 20 Dec 2026): 24 claims, the last one a transpose rule the matrices list already has
  equations: ['pair.never', 'single.inf', 'shape.moreEq', 'echelon.opKeeps', 'echelon.refUnique', 'zerorow.zeroInf', 'shape.moreUnk', 'elemprod.prodElem', 'elem.regular',
    'elem.swapSelf', 'singular.homInf', 'singular.swapSing', 'regops.addReg', 'elemprod.unique', 'howmany.two', 'unique.uniqueC', 'oneside.square', 'unique.eig',
    'adjugate.cofIsAdj', 'singular.multDet', 'elem.trivial', 'adjugate.adjReg', 'adjugate.adjZeroRow', 'inverse.tInv']
};
const SHEET_SIZE = { matrices: 25, determinants: 25, equations: 24 };
test('True or false: families in four topics, each with true and false variants, covering every claim of the three sheets', () => {
  ok(new Set(TFB.fams.map((f) => f.id)).size === TFB.fams.length, 'family ids are unique');
  ok(TFB.families('mat').length === 11 && TFB.families('det').length === 14 && TFB.families('sys').length === 13 && TFB.families('cx').length === 3, 'families: ' + ['mat', 'det', 'sys', 'cx'].map((t) => TFB.families(t).length).join(', '));
  for (const f of TFB.fams) {
    ok(f.variants.some((v) => v.t === true) && f.variants.some((v) => v.t === false), f.id + ': a true and a false variant');
    ok(new Set(f.variants.map((v) => v.k)).size === f.variants.length, f.id + ': variant keys are unique');
  }
  for (const [sheet, keys] of Object.entries(SHEETS_TF)) {
    ok(keys.length === SHEET_SIZE[sheet] && new Set(keys).size === keys.length, sheet + ': ' + SHEET_SIZE[sheet] + ' claims');
    for (const key of keys) { const [fid, vk] = key.split('.'), f = TFB.byId[fid]; ok(f && f.variants.some((v) => v.k === vk), sheet + ': ' + key + ' is in the bank'); }
  }
});
for (const f of TFB.fams) {
  test('True or false · ' + f.topic + '/' + f.id + ': every variant, 80 draws, checks itself (a true claim on random matrices, a false one on its counterexample), renders and parses', () => {
    for (const v of f.variants) {
      let made = 0;
      for (let seed = 1; seed <= 80; seed++) {
        let c;
        try { c = v.make(LA.rng(seed * 7919 + 101)); } catch (e) { throw new Error(v.k + ' seed ' + seed + ' threw ' + e.message); }
        if (!c) continue;
        made++;
        const ch = LA.H_.check(c.checks), where = f.id + '.' + v.k + ' seed ' + seed;
        ok(ch.ok, where + ': ' + ch.failed.join('; '));
        checkMarkup(c.s, where + ' claim'); checkMarkup(c.why, where + ' reason'); c.steps.forEach((x, i) => checkMarkup(x, where + ' step ' + (i + 1)));
      }
      ok(made >= 64, f.id + '.' + v.k + ': only ' + made + ' of 80 draws made a claim');
    }
  });
}
test('True or false: a quiz takes one claim from each of its families, about half of them true, and marks True and False', () => {
  for (const t of QZ.tfTopics) for (let seed = 1; seed <= 150; seed++) {
    const z = QZ.make('tf:' + t.id, seed * 7907);
    ok(z && z.questions.length === t.count, t.id + ' seed ' + seed + ': ' + (z && z.questions.length) + ' claims');
    const ps = z.questions.map((q) => q.params);
    ok(new Set(ps.map((p) => p.fam)).size === t.count, t.id + ': one claim per family');
    for (const [topic, n] of t.plan) ok(ps.filter((p) => p.topic === topic).length === n, t.id + ': ' + n + ' about ' + topic);
    const nt = ps.filter((p) => p.t).length;
    ok(Math.abs(nt - t.count / 2) <= 1, t.id + ': ' + nt + ' true of ' + t.count);
    z.questions.forEach((q) => {
      ok(q.tag === 'True or false · ' + q.params.title && q.keys.length === 1 && q.keys[0].type === 'choice' && q.keys[0].options.join() === 'True,False', 'one True/False choice, tagged with its family');
      ok(QZ.mark(q.keys[0], q.params.t ? 0 : 1).ok && !QZ.mark(q.keys[0], q.params.t ? 1 : 0).ok, 'True and False are marked');
      ok(q.answer.startsWith('<p><strong>' + (q.params.t ? 'True' : 'False') + '.</strong> '), 'the answer gives the verdict first');
      ok(!q.steps.includes(q.params.why), 'the steps do not repeat the reason');
    });
  }
  ok(QZ.make('tf', 3).questions.length === 12 && QZ.make('tf:nope', 3) === null, '"tf" is all topics; an unknown topic makes nothing');
  ok(QZ.templates().some((x) => x.id === 'tf'), 'the template is listed');
  const seen = new Set();
  for (let seed = 1; seed <= 200; seed++) for (const tpl of ['tf:mat', 'tf:det', 'tf:sys', 'tf:all']) QZ.make(tpl, seed).questions.forEach((q) => seen.add(q.params.fam + '.' + q.params.key));
  const all = TFB.fams.flatMap((f) => f.variants.map((v) => f.id + '.' + v.k));
  ok(all.every((k) => seen.has(k)), 'every variant is drawn: missing ' + all.filter((k) => !seen.has(k)).join(', '));
});

/* ---------- The Overview (la-overview): routes and deep links, the study map, plain text, the search ---------- */
/* ---------- The 80/20 layer on the module pages: Core 20%, Exam shortcuts, Fast checks ---------- */
const LAYER = Object.keys(LA.CONTENT).filter((k) => /^m\d$/.test(k) && (LA.CONTENT[k].core || LA.CONTENT[k].checks));
test('The 80/20 layer: ranked Core items, shortcuts and checks, each complete, with a Check on every question type', () => {
  const C = LA.CONTENT;
  ok(LAYER.includes('m5'), 'Module 5 has its layer');
  for (const id of LAYER) {
    const c = C[id];
    if (c.core) {
      ok(c.core.length >= 3 && c.core.length <= 6, id + ': 3–6 Core items, not ' + c.core.length);
      for (const k of c.core) {
        ok(k.title && k.line && (k.formula || k.code) && k.why && /^(rule|type)-\d+$/.test(k.to || ''), id + ' core "' + k.title + '": every field');
        const [kind, n] = k.to.split('-');
        ok(kind === 'rule' ? !!c.rules[n - 1] : !!c.types[n - 1], id + ' core "' + k.title + '" points at ' + k.to + ', which exists');
        ok(!/WHY\d/.test(k.why), id + ' core "' + k.title + '": its evidence is written');
      }
    }
    if (c.shortcuts) ok(c.shortcuts.length >= 3 && c.shortcuts.every((s) => s.title && s.when && s.ex && s.not && s.saves), id + ': each shortcut has when, an example, when not, and what it saves');
    ok(c.checks && c.checks.length >= 2 && c.checks.every((s) => s.title && s.how), id + ': two or more fast checks, each saying how');
    ok(c.types.every((t) => t.check), id + ': every question type has a Check');
    ok(LA.SHORT[id] && typeof LA.SHORT[id].verify === 'function', id + ': its examples are verified');
    const texts = [...(c.core || []).flatMap((k) => [k.title, k.line, k.formula ? '$$' + k.formula + '$$' : 'code', k.why]), ...(c.shortcuts || []).flatMap((s) => [s.title, s.when, s.ex, s.not, s.saves]),
      ...c.checks.flatMap((s) => [s.title, s.how].concat(s.ex ? [s.ex] : [])), ...c.types.map((t) => t.check)];
    texts.forEach((s, i) => checkMarkup(s, id + ' layer text ' + (i + 1)));
  }
});
for (const id of LAYER) test(id + ': every claim of its Core, shortcut and check examples holds', () => { for (const [label, good] of LA.SHORT[id].verify()) ok(good, label); });
test('Shortcuts and checks hold (Module 5) on random exact matrices, and fail where the cards say they do', () => {
  const R = LA.rng(20261210);
  const rint = (n, lo = -4, hi = 5) => Array.from({ length: n }, () => Array.from({ length: n }, () => F(R.int(lo, hi))));
  const rfr = (n) => Array.from({ length: n }, () => Array.from({ length: n }, () => F(R.int(-6, 6), R.int(1, 3))));
  const other = (n, i) => { let j = R.int(0, n - 2); if (j >= i) j++; return j; };
  const diagProd = (M) => M.reduce((p, r, i) => p.mul(r[i]), F1);
  // Sarrus: right on every 3×3; its pattern pushed to a 4×4 is usually wrong
  const s3 = (A) => { const [[a, b, c], [d, e, f], [g, h, i]] = A; return a.mul(e).mul(i).add(b.mul(f).mul(g)).add(c.mul(d).mul(h)).sub(c.mul(e).mul(g)).sub(a.mul(f).mul(h)).sub(b.mul(d).mul(i)); };
  const s4 = (A) => { let s = F0; for (let k = 0; k < 4; k++) { let d = F1, u = F1; for (let i = 0; i < 4; i++) { d = d.mul(A[i][(i + k) % 4]); u = u.mul(A[i][(k - i + 8) % 4]); } s = s.add(d).sub(u); } return s; };
  let s4wrong = 0;
  for (let t = 0; t < 300; t++) {
    const A = t % 2 ? rint(3) : rfr(3);
    ok(s3(A).eq(det(A)) && s3(A).eq(detCofactor(A)), 'Sarrus = |A|: ' + str(A));
    if (!s4(rint(4)).eq(det(rint(4)))) s4wrong++;
  }
  ok(s4wrong > 250, 'the Sarrus pattern on a 4×4 is usually wrong: ' + s4wrong + ' of 300');
  // triangular: the diagonal; zeros above the other diagonal: (−1)^{n(n−1)/2} times the anti-diagonal, so the plain product is wrong for n = 2, 3, 6, 7
  for (let n = 2; n <= 6; n++) for (let t = 0; t < 25; t++) {
    const U = rint(n), L = rint(n), A = rint(n);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { if (i > j) U[i][j] = F0; if (i < j) L[i][j] = F0; if (i + j < n - 1) A[i][j] = F0; }
    ok(det(U).eq(diagProd(U)) && det(L).eq(diagProd(L)), 'triangular: the product of the diagonal');
    const anti = A.reduce((p, r, i) => p.mul(r[n - 1 - i]), F1), sgn = (n * (n - 1) / 2) % 2 ? -1 : 1;
    ok(det(A).eq(anti.mul(F(sgn))), 'zeros above the anti-diagonal: (−1)^{n(n−1)/2} × its product');
    if (sgn < 0 && !anti.isZero()) ok(!det(A).eq(anti), 'n = ' + n + ': the anti-diagonal product alone has the wrong sign');
  }
  // row operations, a factor of one row, the transpose, |kA| = kⁿ|A| (not k|A|)
  for (let t = 0; t < 200; t++) {
    const n = R.int(2, 5), A = rfr(n), d = det(A), i = R.int(0, n - 1), j = other(n, i);
    const k = F(R.nz(-4, 4), R.int(1, 3)), c = F(R.int(-4, 4), R.int(1, 2)), g = F(R.int(2, 5));
    const rowMap = (f) => A.map((r, q) => (q === i ? r.map((x, p) => f(x, p)) : r));
    const sw = A.map((r, q) => (q === i ? A[j] : q === j ? A[i] : r));
    ok(det(sw).eq(d.neg()), 'a swap changes the sign');
    ok(det(rowMap((x) => x.mul(k))).eq(d.mul(k)), 'scaling a row by k scales |A| by k');
    ok(det(rowMap((x, p) => x.add(c.mul(A[j][p])))).eq(d), 'adding a multiple of another row changes nothing');
    ok(det(rowMap((x, p) => x.mul(F(2)).sub(A[j][p]))).eq(d.mul(F(2))), 'R_i ← 2R_i − R_j doubles |A|');
    ok(det(rowMap((x) => x.mul(g))).eq(g.mul(d)), 'a factor of one row comes out once');
    ok(det(T(A)).eq(d), '|Aᵀ| = |A|');
    ok(det(scale(k, A)).eq(k.pow(n).mul(d)), '|kA| = kⁿ|A|');
    if (!d.isZero() && !k.pow(n).eq(k)) ok(!det(scale(k, A)).eq(k.mul(d)), '|kA| is not k|A|');
  }
  // products split, sums don't; |B| = |AB|/|A|
  let sumWrong = 0;
  for (let t = 0; t < 150; t++) {
    const n = R.int(2, 4), A = rfr(n), B = rint(n), dA = det(A), dB = det(B);
    ok(det(mul(A, B)).eq(dA.mul(dB)), '|AB| = |A||B|');
    if (!dA.isZero()) ok(det(inv(A)).eq(dA.inv()) && dB.eq(det(mul(A, B)).div(dA)), '|A⁻¹| = 1/|A| and |B| = |AB|/|A|');
    if (!det(add(A, B)).eq(dA.add(dB))) sumWrong++;
  }
  ok(sumWrong > 120, '|A + B| is usually not |A| + |B|: ' + sumWrong + ' of 150');
  // proportional lines (also complex multiples) give 0
  for (let t = 0; t < 120; t++) {
    const n = R.int(2, 5), i = R.int(0, n - 1), j = other(n, i), m = t % 2 ? simp(new Cx(F(R.int(-2, 2)), F(R.nz(-2, 2)))) : F(R.int(-3, 3), R.int(1, 2));
    const A = rint(n); A[i] = A[j].map((x) => simp(x.mul(m)));
    const B = rint(n); for (let r = 0; r < n; r++) B[r][i] = simp(B[r][j].mul(m));
    ok(simp(det(A)).isZero() && simp(det(B)).isZero(), 'a row or column that is a multiple of another gives 0');
  }
  // any line expands to |A|; a line with one entry gives entry × sign × minor
  for (let t = 0; t < 120; t++) {
    const n = R.int(2, 5), A = rfr(n), d = det(A), k = R.int(0, n - 1);
    const sgn = (i, j) => F((i + j) % 2 ? -1 : 1);
    let row = F0, col = F0;
    for (let q = 0; q < n; q++) { row = row.add(A[k][q].mul(sgn(k, q)).mul(det(minor(A, k, q)))); col = col.add(A[q][k].mul(sgn(q, k)).mul(det(minor(A, q, k)))); }
    ok(row.eq(d) && col.eq(d), 'cofactor expansion along row and column ' + (k + 1));
    const B = rint(n + 1), i = R.int(0, n), j = R.int(0, n);
    for (let r = 0; r <= n; r++) if (r !== i) B[r][j] = F0;
    ok(det(B).eq(B[i][j].mul(sgn(i, j)).mul(det(minor(B, i, j)))), 'one entry in a column: entry × (−1)^{i+j} × its minor');
  }
  // Cramer's rule, and the roots satisfy every equation
  let cramer = 0;
  for (let t = 0; t < 150 && cramer < 80; t++) {
    const n = R.int(2, 4), A = rint(n), b = Array.from({ length: n }, () => F(R.int(-6, 6))), d = det(A);
    if (d.isZero()) continue;
    cramer++;
    const s = LA.solve(A, b);
    for (let k = 0; k < n; k++) ok(det(A.map((r, q) => r.map((x, p) => (p === k ? b[q] : x)))).div(d).eq(s.x[k]), 'Cramer: x_k = |A_k|/|A|');
    ok(A.every((r, q) => r.reduce((acc, a, p) => acc.add(a.mul(s.x[p])), F0).eq(b[q])), 'the roots satisfy every equation');
  }
  ok(cramer >= 80, 'enough invertible systems: ' + cramer);
  // a on the diagonal and b elsewhere: (a + (n−1)b)(a − b)^{n−1}, for n = 1 to 6 (the small cases the check tests)
  for (let n = 1; n <= 6; n++) for (const [a, b] of [[3, 1], [2, -1], [0, 2], [5, 5], [F(1, 2), 3], [-4, 2]]) {
    const fa = F(a), fb = F(b), Dn = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? fa : fb)));
    ok(det(Dn).eq(fa.add(F(n - 1).mul(fb)).mul(fa.sub(fb).pow(n - 1))), 'D_' + n + ' with a = ' + a + ', b = ' + b);
  }
  // block determinants: a zero block gives |A||D|; |A B; B A| = |A + B||A − B|; |A B; C D| is usually not |A||D| − |B||C|
  let blockWrong = 0;
  const blk = (P, Q, S, U) => [...P.map((r, i) => r.concat(Q[i])), ...S.map((r, i) => r.concat(U[i]))];
  for (let t = 0; t < 60; t++) {
    const k = R.int(2, 3), A = rint(k), B = rint(k), Cm = rint(k), Dm = rint(k), O = zeros(k, k);
    ok(det(blk(A, O, Cm, Dm)).eq(det(A).mul(det(Dm))) && det(blk(A, B, O, Dm)).eq(det(A).mul(det(Dm))), 'a zero block: |A||D|');
    ok(det(blk(A, B, B, A)).eq(det(add(A, B)).mul(det(sub(A, B)))), '|A B; B A| = |A + B||A − B|');
    if (!det(blk(A, B, Cm, Dm)).eq(det(A).mul(det(Dm)).sub(det(B).mul(det(Cm))))) blockWrong++;
  }
  ok(blockWrong > 50, '|A B; C D| is usually not |A||D| − |B||C|: ' + blockWrong + ' of 60');
  // integers in, integers out; a factor of a row divides |A|
  for (let t = 0; t < 120; t++) {
    const n = R.int(2, 5), A = rint(n, -6, 6), g = R.int(2, 6), i = R.int(0, n - 1);
    A[i] = A[i].map((x) => x.mul(F(g)));
    const d = det(A);
    ok(d.d === 1n && d.n % BigInt(g) === 0n, 'an integer matrix has an integer determinant, and a factor of a row divides it');
  }
  // Vandermonde: the product of the differences; two equal values give 0
  for (let t = 0; t < 60; t++) {
    const [a, b, c] = [0, 1, 2].map(() => F(R.int(-5, 5))), V = (x, y, z) => [x, y, z].map((v) => [F1, v, v.mul(v)]);
    ok(det(V(a, b, c)).eq(b.sub(a).mul(c.sub(a)).mul(c.sub(b))) && det(V(a, a, c)).isZero() && det(V(a, b, b)).isZero(), 'Vandermonde, and two equal values give 0');
  }
  // area: never negative; three collinear points give 0
  for (let t = 0; t < 60; t++) {
    const P = [F(R.int(-5, 5)), F(R.int(-5, 5))], Q = [F(R.int(-5, 5)), F(R.int(-5, 5))], s = F(R.int(-3, 3), R.int(1, 2));
    const Rp = [P[0].add(s.mul(Q[0].sub(P[0]))), P[1].add(s.mul(Q[1].sub(P[1])))];
    ok(det([[Q[0].sub(P[0]), Q[1].sub(P[1])], [Rp[0].sub(P[0]), Rp[1].sub(P[1])]]).isZero(), 'three collinear points: area 0');
  }
  // the rules on diag(a, 1, …, 1), the check for rule questions
  for (const n of [2, 3, 4]) for (const a of [F(2), F(-3), F(1, 2)]) for (const k of [F(2), F(-1), F(3)]) {
    const Dg = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i !== j ? F0 : i === 0 ? a : F1)));
    ok(det(Dg).eq(a) && det(scale(k, Dg)).eq(k.pow(n).mul(a)) && det(inv(Dg)).eq(a.inv()) && det(mul(Dg, Dg)).eq(a.mul(a)) && det(T(Dg)).eq(a), 'the rules hold for diag(' + a + ', 1, …)');
  }
});
test('Shortcuts and checks hold (Module 1) on random exact matrices, and fail where the cards say they do', () => {
  const R = LA.rng(20261211);
  const rm = (m, n) => Array.from({ length: m }, () => Array.from({ length: n }, () => F(R.int(-4, 5))));
  let commuteFail = 0, transFail = 0, squareFail = 0;
  for (let t = 0; t < 200; t++) {
    const m = R.int(1, 4), n = R.int(1, 4), p = R.int(1, 4), q = R.int(1, 4), A = rm(m, n), B = rm(n, p), Cq = rm(q, p);
    // the size rule: (m×n)(n×p) is m×p; a mismatch has no product
    const AB = mul(A, B);
    ok(AB.length === m && AB[0].length === p, 'the size of AB is m×p');
    if (q !== n) { let threw = false; try { mul(A, Cq); } catch (e) { threw = true; } ok(threw, 'a product with mismatched inner sizes does not exist'); }
    // one row or one column of a product
    const i = R.int(0, m - 1), j = R.int(0, p - 1);
    ok(eqM([AB[i]], mul([A[i]], B)) && eqM(AB.map((r) => [r[j]]), mul(A, B.map((r) => [r[j]]))), 'row i of AB = (row i of A)B; column j = A(column j of B)');
    // transposes reverse a product
    ok(eqM(T(AB), mul(T(B), T(A))), '(AB)ᵀ = BᵀAᵀ');
    // the trace of AB and BA
    const Bt = rm(n, m);
    ok(trace(mul(A, Bt)).eq(trace(mul(Bt, A))), 'tr(AB) = tr(BA)');
    // square matrices: AB ≠ BA, (AB)ᵀ ≠ AᵀBᵀ and (A + B)² ≠ A² + 2AB + B² in general
    const k = R.int(2, 3), X = rm(k, k), Y = rm(k, k);
    if (!eqM(mul(X, Y), mul(Y, X))) commuteFail++;
    if (!eqM(T(mul(X, Y)), mul(T(X), T(Y)))) transFail++;
    const S = add(X, Y), S2 = mul(S, S);
    ok(eqM(S2, add(add(mul(X, X), mul(X, Y)), add(mul(Y, X), mul(Y, Y)))), '(A + B)² = A² + AB + BA + B²');
    if (!eqM(S2, add(add(mul(X, X), scale(F(2), mul(X, Y))), mul(Y, Y)))) squareFail++;
  }
  ok(commuteFail > 180 && transFail > 180 && squareFail > 180, 'AB ≠ BA, (AB)ᵀ ≠ AᵀBᵀ and (A + B)² ≠ A² + 2AB + B² for most pairs: ' + [commuteFail, transFail, squareFail]);
  // a diagonal factor scales rows (on the left) or columns (on the right)
  for (let t = 0; t < 60; t++) {
    const n = R.int(2, 4), A = rm(n, n), d = Array.from({ length: n }, () => F(R.int(-3, 4))), Dg = A.map((r, i) => r.map((_, j) => (i === j ? d[i] : F0)));
    ok(eqM(mul(Dg, A), A.map((r, i) => r.map((x) => x.mul(d[i])))) && eqM(mul(A, Dg), A.map((r) => r.map((x, j) => x.mul(d[j])))), 'DA scales rows, AD scales columns');
  }
  // (aI + N)ⁿ = aⁿI + n·aⁿ⁻¹N when N² = O
  for (let t = 0; t < 40; t++) {
    const a = F(R.int(-3, 3)), kk = F(R.nz(-4, 4)), N = mat([[0, 1], [0, 0]]).map((r) => r.map((x) => x.mul(kk))), Aa = add(scale(a, eye(2)), N);
    let P = eye(2);
    for (let n = 1; n <= 6; n++) { P = mul(P, Aa); ok(eqM(P, add(scale(a.pow(n), eye(2)), scale(F(n).mul(n > 1 || !a.isZero() ? a.pow(n - 1) : F1), N))), '(aI + N)^' + n); }
  }
  { // B + N with B not a multiple of I: the formula fails, as the card says (BN ≠ NB)
    const B = mat([[1, 0], [0, 2]]), N = mat([[0, 1], [0, 0]]), A2 = mul(add(B, N), add(B, N));
    ok(eqM(mul(N, N), mat([[0, 0], [0, 0]])) && !eqM(A2, add(mul(B, B), scale(F(2), mul(B, N)))), 'B + N: (B + N)² is not B² + 2BN when BN ≠ NB');
  }
  // cross product ⟂ both; the triple product is the determinant of the rows; a swap changes its sign; coplanar ⇔ 0
  for (let t = 0; t < 80; t++) {
    const u = [0, 1, 2].map(() => F(R.int(-5, 5))), v = [0, 1, 2].map(() => F(R.int(-5, 5))), w = [0, 1, 2].map(() => F(R.int(-5, 5)));
    const uv = cross(u, v);
    ok(dot(uv, u).isZero() && dot(uv, v).isZero(), 'u × v ⟂ u, v');
    ok(triple(u, v, w).eq(det([u, v, w])) && triple(v, u, w).eq(triple(u, v, w).neg()), 'a·(b × c) = det of the rows; a swap changes the sign');
    const s = F(R.int(-3, 3)), r = F(R.int(-3, 3)), cop = u.map((x, i) => x.mul(s).add(v[i].mul(r)));
    ok(triple(u, v, cop).isZero(), 'a combination of the other two: volume 0');
  }
});
test('Shortcuts and checks hold (Module 2) on random complex matrices, and fail where the cards say they do', () => {
  const R = LA.rng(20261212), z = (a, b) => simp(new Cx(F(a), F(b)));
  const rz = () => z(R.int(-3, 3), R.int(-3, 3)), rmz = (m, n) => Array.from({ length: m }, () => Array.from({ length: n }, rz));
  const conjOf = (x) => (x instanceof Cx ? x.conj() : x), abs2 = (x) => (x instanceof Cx ? x.abs2() : x.mul(x)), isReal = (x) => !(x instanceof Cx) || x.isReal();
  let atComplex = 0;
  for (let t = 0; t < 150; t++) {
    const m = R.int(1, 3), n = R.int(1, 3), p = R.int(1, 3), A = rmz(m, n), B = rmz(n, p), c = rz();
    ok(eqM(H(mul(A, B)), mul(H(B), H(A))) && eqM(H(H(A)), A) && eqM(H(A.map((r) => r.map((x) => simp(c.mul(x))))), H(A).map((r) => r.map((x) => simp(conjOf(c).mul(x))))), '(AB)* = B*A*, (A*)* = A, (cA)* = c̄A*');
    ok(H(A).every((r, i) => r.every((x, j) => simp(x).eq(simp(conjOf(A[j][i]))))), 'entry (i, j) of A* is the conjugate of entry (j, i)');
    const AA = mul(H(A), A);
    ok(LA.isHermitian(AA) && AA.every((r, j) => isReal(simp(r[j])) && simp(r[j]).eq(simp(A.reduce((s, row) => s.add(abs2(row[j])), F0)))), 'A*A is Hermitian, its diagonal the column sums of |a|²');
    if (A.length >= 1 && mul(T(A), A).some((r, j) => !isReal(simp(r[j])))) atComplex++;
    // determinants with conjugates
    const k = R.int(1, 3), S = rmz(k, k), d = simp(det(S));
    ok(simp(det(H(S))).eq(simp(conjOf(d))) && simp(det(T(S))).eq(d) && simp(det(S.map((r) => r.map((x) => simp(c.mul(x)))))).eq(simp(c.pow(k).mul(d))), '|A*| = conj|A|, |Aᵀ| = |A|, |cA| = cᵏ|A|');
    ok(isReal(simp(det(mul(H(S), S)))) && simp(det(mul(H(S), S))).eq(simp(abs2(d))), '|A*A| = ||A||², real and ≥ 0');
  }
  ok(atComplex > 50, 'AᵀA (unlike A*A) often has a complex diagonal: ' + atComplex);
  // Hermitian matrices: a real diagonal, conjugate pairs, a real determinant; a complex symmetric matrix is not Hermitian
  for (let t = 0; t < 80; t++) {
    const n = R.int(2, 4), Hm = Array.from({ length: n }, () => Array(n).fill(F0));
    for (let i = 0; i < n; i++) { Hm[i][i] = F(R.int(-4, 4)); for (let j = i + 1; j < n; j++) { Hm[i][j] = rz(); Hm[j][i] = simp(conjOf(Hm[i][j])); } }
    ok(LA.isHermitian(Hm) && isReal(simp(det(Hm))), 'a Hermitian matrix has a real determinant');
    const Sy = Hm.map((r, i) => r.map((x, j) => (j < i ? Hm[j][i] : x)));
    if (Sy.some((r) => r.some((x) => !isReal(simp(x))))) ok(!LA.isHermitian(Sy), 'a symmetric matrix with complex entries off the diagonal is not Hermitian');
  }
  // unitary: U*U = I, orthonormal columns, ||U|| = 1; a scalar factor comes out squared
  for (const [a, b, c] of [[3, 4, 5], [5, 12, 13], [8, 15, 17]]) {
    const p = F(a, c), q = F(b, c);
    for (const U of [[[p, simp(new Cx(F0, q.neg()))], [simp(new Cx(F0, q.neg())), p]], [[p, q.neg()], [q, p]], [[simp(new Cx(F0, p)), q], [q.neg(), simp(new Cx(F0, p.neg()))]]]) {
      ok(LA.isIdentity(mul(H(U), U)) && simp(abs2(simp(det(U)))).eq(F1), 'U*U = I and ||U|| = 1');
      ok(simp(U.reduce((s, r) => s.add(conjOf(r[0]).mul(r[1])), F0)).isZero(), 'the columns of a unitary matrix are orthogonal');
    }
  }
  const Mm = [[F1, LA.I], [LA.I, F1]], half = F(1, 2);
  ok(eqM(mul(H(Mm), Mm), [[F(2), F0], [F0, F(2)]]) && LA.isIdentity(mul(H(Mm), Mm).map((r) => r.map((x) => simp(half.mul(x))))), '(M/√2)*(M/√2) = ½M*M = I');
  ok(!LA.isIdentity(mul(H(Mm), Mm)), 'forgetting to square the factor gives 2I, not I');
});
test('Shortcuts and checks hold (Module 3) on random invertible matrices, and fail where the cards say they do', () => {
  const R = LA.rng(20261213);
  const rm = (m, n) => Array.from({ length: m }, () => Array.from({ length: n }, () => F(R.int(-4, 5))));
  let prodWrong = 0, scaleWrong = 0, sideWrong = 0, adjWrong = 0, tries = 0;
  for (let t = 0; t < 400 && tries < 150; t++) {
    const n = R.int(2, 4), A = rm(n, n), B = rm(n, n), dA = det(A), dB = det(B);
    if (dA.isZero() || dB.isZero()) continue;
    tries++;
    const Ai = inv(A), Bi = inv(B), k = F(R.nz(-3, 4));
    ok(isIdentity(mul(A, Ai)) && isIdentity(mul(Ai, A)), 'AA⁻¹ = A⁻¹A = I');
    ok(det(Ai).eq(dA.inv()), '|A⁻¹| = 1/|A|');
    ok(eqM(inv(mul(A, B)), mul(Bi, Ai)) && eqM(inv(T(A)), T(Ai)) && eqM(inv(scale(k, A)), scale(k.inv(), Ai)), '(AB)⁻¹ = B⁻¹A⁻¹, (Aᵀ)⁻¹ = (A⁻¹)ᵀ, (kA)⁻¹ = A⁻¹/k');
    if (!eqM(inv(mul(A, B)), mul(Ai, Bi))) prodWrong++;
    if (!k.eq(F1) && !k.eq(F(-1)) && !eqM(inv(scale(k, A)), scale(k, Ai))) scaleWrong++;
    // the adjugate: entry (i, j) of A⁻¹ is C_ji / |A|; A adj A = |A| I
    const C = A.map((r, i) => r.map((_, j) => F((i + j) % 2 ? -1 : 1).mul(det(minor(A, i, j)))));
    ok(eqM(Ai, T(C).map((r) => r.map((x) => x.div(dA)))) && eqM(mul(A, T(C)), scale(dA, eye(n))), '(A⁻¹)_ij = C_ji/|A|, and A adj A = |A|I');
    if (!eqM(Ai, C.map((r) => r.map((x) => x.div(dA))))) adjWrong++;
    // AX = B and XA = B
    const Bm = rm(n, R.int(1, 3)), X = mul(Ai, Bm), Bt = rm(R.int(1, 3), n), Y = mul(Bt, Ai);
    ok(eqM(mul(A, X), Bm) && eqM(mul(Y, A), Bt), 'AX = B gives X = A⁻¹B; XA = B gives X = BA⁻¹');
    const Bq = rm(n, n);
    if (!eqM(mul(A, mul(Bq, Ai)), Bq)) sideWrong++;
  }
  ok(tries >= 150, 'enough invertible pairs: ' + tries);
  ok(prodWrong > 120 && scaleWrong > 100 && adjWrong > 120 && sideWrong > 120, '(AB)⁻¹ ≠ A⁻¹B⁻¹, (kA)⁻¹ ≠ kA⁻¹, C_ij/|A| and BA⁻¹ for AX = B are usually wrong: ' + [prodWrong, scaleWrong, adjWrong, sideWrong]);
  // the 2×2 formula, Cayley–Hamilton, the inverse and powers from it
  for (let t = 0; t < 150; t++) {
    const [a, b, c, d] = [0, 1, 2, 3].map(() => F(R.int(-6, 6))), A = [[a, b], [c, d]], dA = a.mul(d).sub(b.mul(c)), tr = a.add(d);
    ok(eqM(add(sub(mul(A, A), scale(tr, A)), scale(dA, eye(2))), LA.zeros(2, 2)), 'A² − (tr A)A + |A|I = O');
    if (dA.isZero()) continue;
    ok(eqM(inv(A), [[d, b.neg()], [c.neg(), a]].map((r) => r.map((x) => x.div(dA)))) && eqM(inv(A), scale(dA.inv(), sub(scale(tr, eye(2)), A))), 'the 2×2 formula, and A⁻¹ = ((tr A)I − A)/|A|');
    let P = mul(A, A), p = tr, q = dA.neg(); // A^k = p A + q I
    for (let kk = 3; kk <= 6; kk++) { P = mul(P, A); const np = tr.mul(p).add(q), nq = dA.neg().mul(p); p = np; q = nq; ok(eqM(P, add(scale(p, A), scale(q, eye(2)))), 'A^' + kk + ' from the relation'); }
  }
  // (I − N)⁻¹ = I + N + N² when N³ = O; |A| = ±1 gives an integer inverse
  for (let t = 0; t < 60; t++) {
    const N = mat([[0, R.int(-3, 3), R.int(-3, 3)], [0, 0, R.int(-3, 3)], [0, 0, 0]]);
    ok(eqM(mul(mul(N, N), N), LA.zeros(3, 3)) && eqM(inv(sub(eye(3), N)), add(add(eye(3), N), mul(N, N))), '(I − N)⁻¹ = I + N + N²');
    const U = LA.randUnimodular(R, R.int(2, 4), 3);
    ok(det(U).abs().eq(F1) && inv(U).every((r) => r.every((x) => x.d === 1n)), '|A| = ±1: an integer inverse');
  }
});
test('Shortcuts and checks hold (Module 4) on random linear maps, and fail where the cards say they do', () => {
  const R = LA.rng(20261214), col = (v) => v.map((x) => [x]);
  const rv = (n) => Array.from({ length: n }, () => F(R.int(-5, 5)));
  let sideWrong = 0, tries = 0;
  for (let t = 0; t < 300 && tries < 120; t++) {
    const n = R.int(2, 3), A = Array.from({ length: n }, () => rv(n));
    const p = rv(n), q = rv(n), a = F(R.int(-3, 3)), b = F(R.int(-3, 3));
    const T = (v) => mul(A, col(v)).map((r) => r[0]);
    ok(T(p.map((x, i) => a.mul(x).add(b.mul(q[i])))).every((x, i) => x.eq(a.mul(T(p)[i]).add(b.mul(T(q)[i])))), 'T(αp + βq) = αT(p) + βT(q)');
    ok(T(q.map((x, i) => x.sub(p[i]))).every((x, i) => x.eq(T(q)[i].sub(T(p)[i]))), 'a parallelogram: R′ = Q′ − P′');
    ok([0, 1, 2].slice(0, n).every((j) => T(p.map((_, k) => (k === j ? F1 : F0))).every((x, i) => x.eq(A[i][j]))), 'column j of A is T(e_j)');
    // A from images of points: A = M′M⁻¹, and AM = M′; M⁻¹M′ is usually wrong
    const Mm = Array.from({ length: n }, () => rv(n));
    if (det(Mm).isZero()) continue;
    tries++;
    const Mp = mul(A, Mm), Ab = mul(Mp, inv(Mm));
    ok(eqM(Ab, A) && eqM(mul(Ab, Mm), Mp), 'A = M′M⁻¹ gives back the map, and AM = M′');
    if (!eqM(mul(inv(Mm), Mp), A)) sideWrong++;
    // a preimage solves Ax = w
    if (!det(A).isZero()) { const w = rv(n), x = mul(inv(A), col(w)); ok(eqM(mul(A, x), col(w)), 'the preimage of w solves Ax = w'); }
  }
  ok(tries >= 100 && sideWrong > 90, 'A = M⁻¹M′ is usually wrong: ' + sideWrong + ' of ' + tries);
  // reflections and projections in lines y = mx; quarter turns; orthogonal maps keep lengths and dot products
  for (const m of [F0, F1, F(2), F(-1, 3), F(3, 4)]) {
    const k = F1.div(F1.add(m.mul(m))), Rf = [[F1.sub(m.mul(m)), F(2).mul(m)], [F(2).mul(m), m.mul(m).sub(F1)]].map((r) => r.map((x) => x.mul(k))), P = [[F1, m], [m, m.mul(m)]].map((r) => r.map((x) => x.mul(k)));
    ok(isIdentity(mul(Rf, Rf)) && det(Rf).eq(F(-1)) && isIdentity(mul(T(Rf), Rf)), 'a reflection: A² = I, |A| = −1, orthogonal');
    ok(eqM(mul(P, P), P) && det(P).isZero(), 'a projection: P² = P, |P| = 0');
  }
  const Q = mat([[0, -1], [1, 0]]);
  ok(det(Q).eq(F1) && eqM(mul(Q, Q), scale(F(-1), eye(2))) && eqM(T(Q), mul(mul(Q, Q), Q)), 'R_{π/2}: |R| = 1, R_{π/2}² = R_π = −I, and clockwise R_{−π/2} = Rᵀ');
  for (const [a, b, c] of [[3, 4, 5], [5, 12, 13], [7, 24, 25]]) {
    for (const A of [[[F(a, c), F(-b, c)], [F(b, c), F(a, c)]], [[F(a, c), F(b, c)], [F(b, c), F(-a, c)]]]) {
      ok(isIdentity(mul(T(A), A)) && det(A).abs().eq(F1), 'AᵀA = I and |A| = ±1');
      for (let t = 0; t < 10; t++) { const x = rv(2), y = rv(2), Ax = mul(A, col(x)), Ay = mul(A, col(y)); ok(dot(Ax.map((r) => r[0]), Ay.map((r) => r[0])).eq(dot(x, y)), 'an orthogonal map keeps dot products (and so lengths)'); }
    }
  }
  // linear or not: a constant fails T(0) = 0; a product passes it and still fails T(2u) = 2T(u)
  const S = (x, y) => [x.add(F1), y], U = (x, y) => [x.mul(y), F0], u = [F(2), F(3)];
  ok(!S(F0, F0).every((x) => x.isZero()) && U(F0, F0).every((x) => x.isZero()) && !U(u[0].mul(F(2)), u[1].mul(F(2))).every((x, i) => x.eq(U(u[0], u[1])[i].mul(F(2)))), 'T(0) = 0 rules out a constant, not a product');
});
test('Shortcuts and checks hold (Module 6) on random systems, and fail where the cards say they do', () => {
  const R = LA.rng(20261215), col = (v) => v.map((x) => [x]);
  const seen = { none: 0, unique: 0, indeterminate: 0 };
  for (let t = 0; t < 300; t++) {
    const m = R.int(2, 4), n = R.int(2, 4);
    // build A with a chosen rank so every case turns up
    const r = R.int(1, Math.min(m, n)), Bm = Array.from({ length: m }, () => Array.from({ length: r }, () => F(R.int(-3, 3)))), Cm = Array.from({ length: r }, () => Array.from({ length: n }, () => F(R.int(-3, 3))));
    const A = mul(Bm, Cm), b = R.chance(0.5) ? mul(A, col(Array.from({ length: n }, () => F(R.int(-3, 3))))).map((x) => x[0]) : Array.from({ length: m }, () => F(R.int(-4, 4)));
    const s = solve(A, b), ra = rank(A), rab = rank(A.map((row, i) => row.concat([b[i]]))), want = ra < rab ? 'none' : ra === n ? 'unique' : 'indeterminate';
    ok(s.type === want, 'rank decides the case: ' + [ra, rab, n, s.type]);
    seen[s.type]++;
    if (s.type !== 'none') {
      ok(eqM(mul(A, col(s.x)), col(b)), 'the particular root satisfies Ax = b');
      ok(s.basis.length === n - ra && s.basis.every((v) => mul(A, col(v)).every((x) => x[0].isZero())), 'n − rank directions, each a root of Ax = 0');
    }
  }
  ok(seen.none > 20 && seen.unique > 20 && seen.indeterminate > 20, 'every case turns up: ' + JSON.stringify(seen));
  // homogeneous with more unknowns than equations: a non-trivial root
  for (let t = 0; t < 60; t++) {
    const m = R.int(1, 3), n = m + R.int(1, 2), A = Array.from({ length: m }, () => Array.from({ length: n }, () => F(R.int(-4, 4))));
    const s = solve(A, Array(m).fill(F0));
    ok(s.type === 'indeterminate' && s.basis.length >= 1 && s.basis.every((v) => v.some((x) => !x.isZero()) && mul(A, col(v)).every((x) => x[0].isZero())), 'more unknowns than equations: non-trivial roots');
  }
  // equal row sums: every root satisfies (row sum)·(x₁ + … + xₙ) = b₁ + … + bₙ; k on the diagonal and 1 elsewhere: |A| = (k + n − 1)(k − 1)ⁿ⁻¹
  for (let n = 2; n <= 5; n++) for (const k of [-4, -3, -2, -1, 0, 1, 2, 3]) {
    const A = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => F(i === j ? k : 1))), b = Array(n).fill(F1);
    ok(det(A).eq(F(k + n - 1).mul(F(k - 1).pow(n - 1))), '|A| = (k + n − 1)(k − 1)^{n−1}');
    const s = solve(A, b);
    if (k + n - 1 === 0) ok(s.type === 'none', 'adding the equations gives 0 = n: no roots at k = 1 − n');
    else if (k === 1) ok(s.type === 'indeterminate' && s.basis.length === n - 1, 'k = 1: one equation, n − 1 parameters');
    else ok(s.type === 'unique' && s.x.every((x) => x.eq(F(1, k + n - 1))), 'otherwise unique, each unknown 1/(k + n − 1)');
  }
});
test('Shortcuts and checks hold (Module 7) on random matrices, and fail where the cards say they do', () => {
  const R = LA.rng(20261216);
  let orderWrong = 0, flipWrong = 0, done = 0;
  for (let t = 0; t < 400 && done < 120; t++) {
    const n = R.int(2, 4), Lr = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? F1 : i > j ? F(R.int(-3, 3)) : F0)));
    const dg = Array.from({ length: n }, () => F(R.nz(-4, 4))), sym = R.chance(0.5);
    const Ur = sym ? T(Lr) : Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? F1 : j > i ? F(R.int(-3, 3)) : F0)));
    const A = mul(mul(Lr, dg.map((d, i) => dg.map((_, j) => (i === j ? d : F0)))), Ur), f = ldu(A);
    ok(f.ok && eqM(mul(mul(f.L, f.D), f.U), A) && eqM(f.L, Lr) && eqM(f.U, Ur), 'one elimination gives L, D and U, and LDU = A');
    const minors = Array.from({ length: n }, (_, k) => det(A.slice(0, k + 1).map((r) => r.slice(0, k + 1))));
    ok(f.pivots.every((p, k) => p.eq(minors[k].div(k ? minors[k - 1] : F1))) && det(A).eq(f.pivots.reduce((p, x) => p.mul(x), F1)), 'd_k = Δ_k/Δ_{k−1}, and |A| is the product of the pivots');
    if (sym) {
      const Li = inv(f.L), Dinv = f.D.map((r, i) => r.map((x, j) => (i === j ? F1.div(x) : F0))), Ai = mul(T(Li), mul(Dinv, Li));
      ok(eqM(f.U, T(f.L)) && eqM(Ai, inv(A)) && isSymmetric(Ai), 'symmetric A: U = Lᵀ, A⁻¹ = (L⁻¹)ᵀD⁻¹L⁻¹, symmetric');
      if (!eqM(mul(mul(Li, Dinv), inv(f.U)), inv(A))) orderWrong++;
    }
    done++;
  }
  ok(done >= 120 && orderWrong > 30, 'enough matrices, and L⁻¹D⁻¹U⁻¹ is usually wrong: ' + [done, orderWrong]);
  // the 3×3 formulas for unit triangular inverses; flipping the signs alone is wrong once ac ≠ b·0
  for (let t = 0; t < 150; t++) {
    const [a, b, c] = [0, 1, 2].map(() => F(R.int(-5, 5)));
    const L = [[F1, F0, F0], [a, F1, F0], [b, c, F1]], U = [[F1, a, b], [F0, F1, c], [F0, F0, F1]];
    ok(eqM(inv(L), [[F1, F0, F0], [a.neg(), F1, F0], [a.mul(c).sub(b), c.neg(), F1]]) && eqM(inv(U), [[F1, a.neg(), a.mul(c).sub(b)], [F0, F1, c.neg()], [F0, F0, F1]]), 'the 3×3 formulas for L⁻¹ and U⁻¹');
    if (!a.mul(c).isZero() && !eqM(inv(L), [[F1, F0, F0], [a.neg(), F1, F0], [b.neg(), c.neg(), F1]])) flipWrong++;
  }
  ok(flipWrong > 80, 'flipping the signs below the diagonal is wrong whenever ac ≠ 0: ' + flipWrong);
  // a zero pivot before the last: no LDU without a row swap
  ok(!ldu(mat([[0, 1, 2], [1, 2, 3], [2, 1, 0]])).ok && !ldu(mat([[1, 2, 0], [2, 4, 1], [1, 0, 1]])).ok && ldu(mat([[1, 2, 3], [2, 5, 7], [1, 3, 4]])).ok, 'Δ₁ = 0 or Δ₂ = 0: no LDU; a zero last pivot is allowed');
});
test('Every module has its 80/20 layer; Module 8’s checks hold on random matrices', () => {
  const C = LA.CONTENT;
  for (const id of ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7']) ok(C[id].core && C[id].shortcuts && C[id].checks, id + ': Core, shortcuts and checks');
  ok(!C.m8.core && !C.m8.shortcuts && C.m8.checks && C.m8.checksNote, 'Module 8: checks only, with its note');
  ok(C.m9.core && !C.m9.shortcuts && C.m9.checks && C.m9.core.every((k) => k.code), 'Module 9: a lighter layer of commands and checks');
  const R = LA.rng(20261218);
  for (let t = 0; t < 120; t++) {
    // A = PDP⁻¹ with chosen eigenvalues: Av = λv for each column of P; the eigenvalues add to tr A and multiply to |A|
    const n = R.int(2, 3), P = LA.randUnimodular(R, n, 2), lam = Array.from({ length: n }, () => F(R.int(-4, 5)));
    const A = mul(mul(P, lam.map((l, i) => lam.map((_, j) => (i === j ? l : F0)))), inv(P));
    for (let k = 0; k < n; k++) { const v = P.map((r) => [r[k]]); ok(eqM(mul(A, v), v.map((r) => [r[0].mul(lam[k])])), 'Av = λv'); }
    ok(trace(A).eq(lam.reduce((s, l) => s.add(l), F0)) && det(A).eq(lam.reduce((p, l) => p.mul(l), F1)), 'the eigenvalues add to tr A and multiply to |A|');
  }
});
test('Overview: routes, deep links and the sidebar link each page marks', () => {
  const P = LA.ROUTE.parse, K = LA.ROUTE.navKey, same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  for (const h of ['', '#', '#/', '#//']) ok(same(P(h), { page: 'home' }), 'home: ' + h);
  ok(same(P('#/m5'), { page: 'module', id: 'm5', anchor: '' }), '#/m5');
  ok(same(P('#/m5/m5-rule-3'), { page: 'module', id: 'm5', anchor: 'm5-rule-3' }), 'a deep link');
  ok(P('#/m2/m2-type-1').anchor === 'm2-type-1' && P('#/m5/big').anchor === 'big', 'type and section anchors');
  ok(P('#/m5/3x').anchor === '' && P('#/m5/a%22b').anchor === '' && P('#/m5/<img>').anchor === '', 'an anchor is only ever an id');
  ok(same(P('#/map'), { page: 'map' }) && K('#/map') === '#/map' && K('#/') === '#/', 'the course map has a page of its own');
  ok(same(P('#/lab/det'), { page: 'lab', id: 'det' }) && P('#/lab/nope').page === 'missing', 'labs');
  ok(same(P('#/exam'), { page: 'exam', mode: '' }) && P('#/exam/xmas').mode === 'xmas' && P('#/exam/final').mode === 'final', 'exam modes');
  ok(P('#/exam/other').page === 'exam' && P('#/exam/other').mode === '', 'an unknown exam mode still opens the exam page');
  ok(same(P('#/quizzes/12'), { page: 'quizzes', sub: '12' }) && same(P('#/quizzes'), { page: 'quizzes', sub: '' }), 'quizzes');
  ok(P('#/m10').page === 'missing' && P('#/nope').page === 'missing', 'missing pages');
  ok(K('#/m5/m5-rule-3') === '#/m5' && K('#/m5') === '#/m5' && K('#/exam/xmas') === '#/exam' && K('#/exam') === '#/exam', 'navKey: modules and the exam');
  ok(LA.ROUTE.coreId('m5', 0) === 'm5-core-1' && LA.ROUTE.shortId('m5', 1) === 'm5-short-2' && LA.ROUTE.checkId('m5', 0) === 'm5-check-1', 'the anchors of the 80/20 layer');
  ok(P('#/m5/m5-core-1').anchor === 'm5-core-1' && P('#/m5/m5-short-2').anchor === 'm5-short-2' && P('#/m5/m5-check-1').anchor === 'm5-check-1' && K('#/m5/m5-core-1') === '#/m5', 'they are deep links');
  ok(K('#/quizzes/11') === '#/quizzes' && K('') === '#/' && K('#/lab/rref') === '#/lab/rref' && K('#/nope') === '', 'navKey: the rest');
  ok(LA.ROUTE.ruleId('m5', 2) === 'm5-rule-3' && LA.ROUTE.typeId('m5', 1) === 'm5-type-2', 'ids count from 1');
});
test('Overview: the study map has its 16 nodes, in syllabus order, without overlaps', () => {
  const L = LA.MAP.layout(), C = LA.CONTENT, g = L.GEO;
  const want = { m1: '#/m1', m2: '#/m2', m3: '#/m3', m4: '#/m4', m5: '#/m5', m6: '#/m6', m7: '#/m7', m8: '#/m8', m9: '#/m9', xmas: '#/exam/xmas', final: '#/exam/final',
    'lab-transform': '#/lab/transform', 'lab-rref': '#/lab/rref', 'lab-det': '#/lab/det', quizzes: '#/quizzes', practice: '#/exam' };
  ok(L.nodes.length === 16 && new Set(L.nodes.map((n) => n.id)).size === 16, 'sixteen different nodes');
  for (const n of L.nodes) {
    ok(want[n.id] === n.href, n.id + ' links to ' + n.href);
    ok(LA.ROUTE.parse(n.href).page !== 'missing', n.id + ': its link opens a page');
    ok(n.title && n.sub && !/[<>$\\]/.test(n.title + n.sub), n.id + ': a plain title and subtitle');
  }
  for (const m of C.modules) ok(L.by[m.id].title === m.title && L.by[m.id].sub.startsWith('Module ' + m.n) && L.by[m.id].kind === 'module', m.id + ': title from C.modules');
  for (const l of C.labs) ok(L.by['lab-' + l.id].title === l.title && L.by['lab-' + l.id].kind === 'lab', l.id + ': title from C.labs');
  ok(L.by.xmas.title === 'Christmas exam (midterm)' && L.by.xmas.sub === '25 Dec · 60 min · Classes 35–52', 'the Christmas exam');
  ok(L.by.final.title === 'Final exam' && L.by.final.sub === 'After the wrap-up class · covers everything', 'the final');
  ok(L.W <= 960 && L.H <= 680, 'the map stays small enough to fit a 1024 px screen: ' + L.W + '×' + L.H);
  for (const a of L.nodes) {
    ok(a.x >= 0 && a.y >= g.HEAD && a.x + g.NW <= L.W && a.y + g.NH <= L.H, a.id + ' inside the map');
    for (const b of L.nodes) if (a !== b) ok(a.x + g.NW <= b.x || b.x + g.NW <= a.x || a.y + g.NH <= b.y || b.y + g.NH <= a.y, a.id + ' overlaps ' + b.id);
  }
  const col = (id) => L.by[id].col; // Block 1 → Block 2 → Block 3 → Christmas exam → Block 4 → Final, left to right
  ok(['m1', 'm2', 'm3', 'm4'].every((id) => col(id) === 0) && col('m4') < col('m5') && col('m5') < col('m6') && col('m6') === col('m7') &&
    col('m7') < col('xmas') && col('xmas') < col('m8') && col('m8') <= col('final'), 'syllabus order');
  const joined = (a, b) => L.wires.some((w) => (w.a === a && w.b === b) || (w.a === b && w.b === a));
  ok(['m1-m2', 'm2-m3', 'm3-m4', 'm4-m5', 'm5-m6', 'm6-m7', 'm7-xmas', 'xmas-m8', 'm8-final'].every((e) => joined(...e.split('-'))), 'the spine');
  ok(joined('m4', 'lab-transform') && joined('lab-det', 'm5') && joined('lab-rref', 'm6') && joined('quizzes', 'xmas') && joined('xmas', 'practice') && joined('final', 'm9'), 'the branches');
  const near = (a, b) => Math.abs(a.col - b.col) <= 1 && Math.abs(a.row - b.row) <= 1.5;
  ok(near(L.by['lab-transform'], L.by.m4) && near(L.by['lab-det'], L.by.m5) && near(L.by['lab-rref'], L.by.m6) && near(L.by.quizzes, L.by.xmas) && near(L.by.practice, L.by.xmas), 'labs and practice sit by what they serve');
  const onEdge = (p, n) => (Math.abs(p[1] - n.y) < 1e-9 || Math.abs(p[1] - n.y - g.NH) < 1e-9) && p[0] >= n.x && p[0] <= n.x + g.NW ||
    (Math.abs(p[0] - n.x) < 1e-9 || Math.abs(p[0] - n.x - g.NW) < 1e-9) && p[1] >= n.y && p[1] <= n.y + g.NH;
  for (const w of L.wires) {
    const a = L.by[w.a], b = L.by[w.b];
    ok(a && b && /^M[\d.,]+[LC]/.test(w.d), 'wire ' + w.a + '–' + w.b);
    ok((onEdge(w.p0, a) && onEdge(w.p1, b)) || (onEdge(w.p0, b) && onEdge(w.p1, a)), 'wire ' + w.a + '–' + w.b + ' starts and ends on its nodes');
  }
  const staged = L.stages.flatMap((s) => s.items);
  ok(staged.length === 16 && new Set(staged).size === 16 && L.stages.map((s) => s.id).join() === 'b1,b2,b3,mid,b4,end', 'each node in one phone stage, in order');
  // each block's heading keeps what the old Overview's roadmap said it covers
  const ROAD = { b1: 'Matrices & vectors, complex matrices, inverses, linear transformations', b2: 'Cofactors, row operations, patterned and block determinants, Cramer',
    b3: 'Elimination, rank, roots with parameters, LDU decomposition', b4: 'Eigenvalues & diagonalization, orthogonality & least squares (to be confirmed)' };
  for (const st of L.stages) ok((st.desc || '') === (ROAD[st.id] || ''), 'stage ' + st.id + ' says what it covers: ' + st.desc);
  ok(L.stages.filter((st) => st.col != null).every((st) => /^(Block [1-4] · \d|25 Dec)/.test(st.label) && st.name), 'each column is headed by its block, dates and name');
  ok(L.by.xmas.wide && L.by.final.wide, 'each exam takes a whole row on phones');
});
test('Overview: plain text from TeX and HTML, for search results', () => {
  const P = LA.SEARCH.plain, R = String.raw;
  const cases = [[R`$\det A$`, 'det A'], [R`$A^{T}$`, 'Aᵀ'], [R`$(AB)^{-1} = B^{-1}A^{-1}$`, '(AB)⁻¹ = B⁻¹A⁻¹'], [R`$\frac{1}{2}$`, '1/2'],
    [R`$\operatorname{rank}A$`, 'rank A'], [R`$\mathbb R^{3}$`, 'ℝ³'], ['<b>bold</b> &amp; <i>x</i>', 'bold & x'], [R`$\begin{pmatrix}1&2\\3&4\end{pmatrix}$`, '(1 2; 3 4)'],
    [R`$2\times2$`, '2×2'], [R`$a_{12}$`, 'a₁₂'], [R`$\begin{vmatrix}a&b\\c&d\end{vmatrix} = ad-bc$`, '|a b; c d| = ad-bc'], [R`$A^{*} = \bar A^{T}$`, 'A* = A\u0304ᵀ'],
    [R`$\sqrt{2}$`, '√2'], [R`$x_k = \frac{|A_k|}{|A|}$`, 'xₖ = |Aₖ|/|A|'], [R`find only $y$”.`, 'find only y”.']];
  for (const [src, want] of cases) { const got = P(src); ok(got === want, JSON.stringify(src) + ' → ' + JSON.stringify(got)); }
});
test('Overview: the search index is built from the content, in plain text', () => {
  const S = LA.SEARCH, C = LA.CONTENT, idx = S.index();
  const written = C.modules.filter((m) => C[m.id]);
  const layerLen = (c) => (c.core || []).length + (c.shortcuts || []).length + (c.checks || []).length;
  ok(idx.length === 17 + written.reduce((s, m) => s + (C[m.id].bigIdea ? 1 : 0) + C[m.id].rules.length + C[m.id].types.length + layerLen(C[m.id]), 0), 'one record per node and for the course map itself, big idea, rule, question type, Core item, shortcut and check: ' + idx.length);
  for (const m of written) for (const [list, anchor, kind] of [['core', 'coreId', 'core'], ['shortcuts', 'shortId', 'short'], ['checks', 'checkId', 'check']]) {
    (C[m.id][list] || []).forEach((k, i) => ok(idx.some((x) => x.href === '#/' + m.id + '/' + LA.ROUTE[anchor](m.id, i) && x.kind === kind && x.title === S.plain(k.title)), m.id + ' ' + kind + ' ' + (i + 1) + ' is in the index'));
  }
  for (const m of written) {
    C[m.id].rules.forEach((r, i) => ok(idx.some((x) => x.href === '#/' + m.id + '/' + LA.ROUTE.ruleId(m.id, i) && x.title === S.plain(r[0])), m.id + ' rule ' + (i + 1)));
    C[m.id].types.forEach((t, i) => ok(idx.some((x) => x.href === '#/' + m.id + '/' + LA.ROUTE.typeId(m.id, i) && x.title === S.plain(t.name)), m.id + ' type ' + (i + 1)));
  }
  ok(new Set(idx.map((x) => x.href)).size === idx.length, 'every record has its own link');
  for (const x of idx) {
    const t = x.title + ' ' + x.text + ' ' + (x.show || '');
    ok(LA.ROUTE.parse(x.href).page !== 'missing', x.href + ' opens a page');
    ok(!/\$|<\/?[a-z][^>]*>|&[a-z]+;|[-]/i.test(t), x.href + ': markup left in "' + t.slice(0, 80) + '"');
    ok(!/\\[a-zA-Z]{2,}|\\[(){}[\]]/.test(t), x.href + ': TeX left in "' + (t.match(/.{0,30}\\.{0,20}/) || [''])[0] + '"');
  }
});
test('Overview: search finds LDU, Cramer, Eigenvalues, Hermitian and Cayley–Hamilton where they are written', () => {
  const S = LA.SEARCH, C = LA.CONTENT, hrefs = (q) => S.search(q).flat.map((i) => i.href);
  ok(hrefs('LDU')[0] === '#/m7' && hrefs('LDU').slice(1).every((h) => h.startsWith('#/m7/')), 'LDU: ' + hrefs('LDU'));
  ok(hrefs('Cramer')[0] === '#/m5' && hrefs('Cramer').includes('#/m5/m5-rule-9') && hrefs('Cramer').includes('#/m5/m5-type-7'), 'Cramer: ' + hrefs('Cramer'));
  ok(/Cramer/.test(C.m5.rules[8][0]) && /Cramer/.test(C.m5.types[6].name), 'the Cramer results hold the word');
  ok(hrefs('Eigenvalues')[0] === '#/m8' && hrefs('Eigenvalues').includes('#/m8/m8-rule-1'), 'Eigenvalues: ' + hrefs('Eigenvalues'));
  ok(hrefs('Hermitian')[0] === '#/m2' && hrefs('Hermitian').slice(1).every((h) => h.startsWith('#/m2/')), 'Hermitian: ' + hrefs('Hermitian'));
  for (const q of ['Cayley–Hamilton', 'Cayley-Hamilton', 'cayley hamilton', 'CAYLEY HAMILTON']) ok(hrefs(q).includes('#/m3/m3-rule-8'), q + ': ' + hrefs(q));
  ok(/Cayley–Hamilton/.test(C.m3.rules[7][0] + C.m3.rules[7][1]), 'm3 rule 8 names Cayley–Hamilton');
  ok(hrefs('quizzes')[0] === '#/quizzes' && hrefs('exam-style')[0] === '#/exam' && hrefs('christmas')[0] === '#/exam/xmas' && hrefs('rref solver')[0] === '#/lab/rref', 'pages and labs');
  const ldu = S.search('LDU');
  ok(ldu.nodes.has('m7') && !ldu.nodes.has('m5') && ldu.groups.map((g) => g.id).join() === 'mods,terms', 'LDU lights its node; two groups');
  ok(ldu.groups[0].items.every((i) => ['module', 'lab', 'exam', 'tool'].includes(i.kind)) && ldu.groups[1].items.every((i) => ['core', 'short', 'check', 'big', 'rule', 'type'].includes(i.kind)), 'modules and tools, then rules and terms');
  ok(hrefs('Sarrus').includes('#/m5/m5-short-1') && hrefs('proportional').includes('#/m5/m5-short-4') && hrefs('two ways').includes('#/m5/m5-check-1'), 'shortcuts and checks are found: ' + hrefs('Sarrus'));
  ok(S.search('Sarrus').flat.find((i) => i.href === '#/m5/m5-short-1').label === 'Shortcut', 'a shortcut is labelled as one');
  for (const q of ['zzzz', '   ', '']) { const z = S.search(q); ok(z.total === 0 && !z.flat.length && !z.groups.length && !z.nodes.size, 'no results for "' + q + '"'); }
  ok(S.search('cramer').flat.find((i) => i.href === '#/m5/m5-rule-9').titleHTML === '<mark>Cramer</mark>&#39;s rule', 'the query is marked in the title');
  ok(S.highlight('a <b> & Cramer’s', ['cramer']) === 'a &lt;b&gt; &amp; <mark>Cramer</mark>’s', 'highlight escapes HTML');
  ok(S.highlight('Cayley–Hamilton', S.tokens('cayley-hamilton').toks) === '<mark>Cayley–Hamilton</mark>', 'dashes fold together');
  ok(S.fold('2 × 2') === '2 x 2' && S.fold('Aᵀ').length === 'Aᵀ'.length && S.fold('É') === 'e', 'folding keeps the length');
  for (const q of ['matrix', 'determinant', 'inverse', 'rank']) for (const it of S.search(q).flat) ok(it.snippet.length <= 146 && !/<\/?[a-z]/i.test(it.snippet), q + ': snippet "' + it.snippet + '"');
  const long = 'word '.repeat(80) + 'needle ' + 'word '.repeat(80), sn = S.snippet(long, ['needle']);
  ok(sn.startsWith('… ') && sn.endsWith(' …') && sn.includes('needle') && sn.length <= 146, 'a snippet is a window around the match: ' + sn);
});

/* ---------- Japanese names (la-overview's LA.JA): what a page or a section is called, beside its title, and how it is read ---------- */
// Every reading in the table, as the dictionary gives it (JMdict and UniDic, 22 and 23 Dec 2026): look a new word up before it goes in here
const YOMI = { 線形代数: 'せんけいだいすう', 行列: 'ぎょうれつ', 複素行列: 'ふくそぎょうれつ', 逆行列: 'ぎゃくぎょうれつ', 線形変換: 'せんけいへんかん', 行列式: 'ぎょうれつしき', 連立一次方程式: 'れんりついちじほうていしき',
  分解: 'ぶんかい', 応用: 'おうよう', 演習: 'えんしゅう', 平面: 'へいめん', 掃: 'は', 出: 'だ', 法: 'ほう', 小: 'しょう', 模擬試験: 'もぎしけん', 中間試験: 'ちゅうかんしけん', 期末試験: 'きまつしけん', 見: 'み',
  要点: 'ようてん', 近道: 'ちかみち', 検算: 'けんざん', 本質: 'ほんしつ', 定義: 'ていぎ', 公式: 'こうしき', 頻出問題: 'ひんしゅつもんだい', 例題: 'れいだい', 練習問題: 'れんしゅうもんだい', 記号: 'きごう', 用語: 'ようご', 使: 'つか', 方: 'かた',
  授業内: 'じゅぎょうない', 過去: 'かこ', 新規作成: 'しんきさくせい', 成績: 'せいせき', 類題: 'るいだい', 落: 'お', 穴: 'あな', 問題作成: 'もんだいさくせい', 過去問: 'かこもん', 一問一答: 'いちもんいっとう', 作用: 'さよう',
  学習: 'がくしゅう', 次: 'つぎ', 出題傾向: 'しゅつだいけいこう', 積: 'せき', 仕組: 'しく', 続: 'つづ', 初: 'はじ', 仕上: 'しあ', 学習記録: 'がくしゅうきろく', 保存: 'ほぞん',
  計算結果: 'けいさんけっか', 図: 'ず', 見方: 'みかた', 入力: 'にゅうりょく', 手順: 'てじゅん', 結果: 'けっか' };
test('Japanese names: every page and every section has one, and every kanji its reading', () => {
  const J = LA.JA, C = LA.CONTENT, keys = Object.keys(J.names);
  const pages = ['home', 'map', 'quizzes', 'exam', 'xmas', 'final', 'missing', ...C.modules.map((m) => m.id), ...C.labs.map((l) => 'lab-' + l.id)];
  const drawn = new Set(['hm-off'].concat(Array.from(html.matchAll(/\b(?:card|group|tile)\('([\w-]+)'(?= ?[,+])/g), (m) => m[1]).flatMap((id) => (id === 'fu-' ? ['fu-A', 'fu-B'] : id === 'hm-last' ? ['hm-last', 'hm-first'] : id === 'hm-asked' ? ['hm-asked', 'hm-ready'] : [id]))));
  for (const id of ['core', 'types', 'practice', 'notation', 'qz-new', 'ex-setup', 'lab-rr', 'fu-B']) ok(drawn.has(id), 'the sections are read from the page: ' + id);
  for (const id of [...pages, ...drawn]) if (!['soon', 'qz-lock'].includes(id)) ok(J.name(id), id + ' has a Japanese name');
  for (const k of keys) {
    ok(pages.includes(k) || drawn.has(k), k + ' names a page or a section that is there');
    ok(!/[\u3400-\u9fff々](?![\u3400-\u9fff々]*\[)/.test(J.names[k]), k + ': a reading after every kanji: ' + J.names[k]);
    ok(J.parts(k).map(([t, y]) => (y ? t + '[' + y + ']' : t)).join('') === J.names[k], k + ': its parts are the whole name');
    for (const [t, y] of J.parts(k)) if (y) ok(YOMI[t] === y && /^[ぁ-ゖー]+$/.test(y), k + ': ' + t + ' is read ' + YOMI[t] + ', not ' + y);
    ok(!/[[\]]/.test(J.name(k)) && !/[[\]\u3400-\u9fff]/.test(J.yomi(k)), k + ': ' + J.name(k) + ', ' + J.yomi(k));
  }
  ok(J.name('あと3日[みっか]') === 'あと3日' && J.yomi('あと3日[みっか]') === 'あとみっか' && JSON.stringify(J.parts('あと12日[じゅうににち]')) === '[["あと",""],["12日","じゅうににち"]]', 'a name of its own, its digits read with the kanji');
  ok(J.name('m6') === '連立一次方程式' && J.yomi('lab-rref') === 'はきだしほう' && J.yomi('m1') === 'ぎょうれつとベクトル' && J.name('nope') === '' && !J.parts('soon').length, 'names and readings put together');
  for (const w of Object.keys(YOMI)) ok(keys.some((k) => J.parts(k).some(([t]) => t === w)), w + ' is still used');
});
test('Overview: search finds a page by its Japanese name and by its reading', () => {
  const S = LA.SEARCH, J = LA.JA, C = LA.CONTENT, hrefs = (q) => S.search(q).flat.map((i) => i.href);
  const at = { ...Object.fromEntries(C.modules.map((m) => [m.id, '#/' + m.id])), ...Object.fromEntries(C.labs.map((l) => ['lab-' + l.id, '#/lab/' + l.id])), quizzes: '#/quizzes', exam: '#/exam', xmas: '#/exam/xmas', final: '#/exam/final', map: '#/map' };
  for (const [k, href] of Object.entries(at)) for (const q of [J.name(k), J.yomi(k)]) ok(hrefs(q)[0] === href, q + ' opens ' + href + ': ' + hrefs(q).slice(0, 3));
  const g = hrefs('行列'); for (const h of ['#/m1', '#/m2', '#/m3', '#/m5', '#/lab/det']) ok(g.includes(h), '行列 finds ' + h + ': ' + g);
  ok(hrefs('べくとる')[0] === '#/m1' && hrefs('ﾍﾞｸﾄﾙ')[0] === '#/m1' && hrefs('ぎょうれつし')[0] === '#/m5', 'hiragana, half-width katakana, half a reading');
  const d = S.search('行列式').flat[0]; ok(d.title === 'Determinants' && d.titleHTML === 'Determinants' && d.jaHTML === '<mark>行列式</mark>' && d.badge === 'Module 5', 'the result shows both names, the query marked: ' + d.jaHTML);
  ok(S.search('Sarrus').flat.every((i) => !!i.jaHTML === ['module', 'lab', 'exam', 'tool', 'page'].includes(i.kind)), 'pages show their name, a rule or a shortcut has none');
  ok(hrefs('行列式 determinants')[0] === '#/m5' && hrefs('行列式 sarrus').join() === '#/m5', 'both languages together, and every word must be there: ' + hrefs('行列式 sarrus'));
});

/* ---------- The home screen (la-overview's LA.HOME): what it says, without a page ---------- */
test('Home: the days to the next exam, in Japan, and how they are read', () => {
  const H = LA.HOME, J = LA.JA, C = LA.CONTENT, day = (iso) => H.today(new Date(iso)), said = (d, k) => { const h = H.headline(d, k); return h.title + ' | ' + J.name(h.ja) + ' | ' + J.yomi(h.ja); };
  ok(day('2026-12-24T14:59:00Z') === '2026-12-24' && day('2026-12-24T15:00:00Z') === '2026-12-25' && day('2027-01-01T00:00:00Z') === '2027-01-01', 'the day changes at midnight in Japan');
  ok(H.daysTo('2026-12-23', '2026-12-25') === 2 && H.daysTo('2026-12-31', '2027-01-26') === 26 && H.daysTo('2027-02-27', '2027-03-01') === 2, 'days between two dates');
  ok(said('2026-11-30') === '25 days to the Christmas exam | あと25日 | あとにじゅうごにち' && said('2026-12-23') === '2 days to the Christmas exam | あと2日 | あとふつか', said('2026-12-23'));
  ok(said('2026-12-24') === 'The Christmas exam is tomorrow | あと1日 | あといちにち' && said('2026-12-25') === 'The Christmas exam is today | 本番 | ほんばん', said('2026-12-25'));
  ok(said('2026-12-26') === 'Next: the final exam | 期末試験 | きまつしけん', 'after it, the final, whose date is not known yet: ' + said('2026-12-26'));
  ok(said('2027-01-02', { final: '2027-01-26' }) === '24 days to the final exam | あと24日 | あとにじゅうよっか' && said('2027-01-27', { final: '2027-01-26' }) === 'Linear Algebra | 線形代数 | せんけいだいすう', 'once it is known, its days; after the last exam, the subject');
  // the readings of 1 to 31 days, from a dictionary (JMdict, 23 Dec 2026)
  const READ = 'いちにち ふつか みっか よっか いつか むいか なのか ようか ここのか とおか じゅういちにち じゅうににち じゅうさんにち じゅうよっか じゅうごにち じゅうろくにち じゅうしちにち じゅうはちにち じゅうくにち はつか にじゅういちにち にじゅうににち にじゅうさんにち にじゅうよっか にじゅうごにち にじゅうろくにち にじゅうしちにち にじゅうはちにち にじゅうくにち さんじゅうにち さんじゅういちにち'.split(' ');
  READ.forEach((r, i) => ok(H.dayYomi(i + 1) === r, (i + 1) + '日 is read ' + r + ', not ' + H.dayYomi(i + 1)));
  ok(H.dayYomi(44) === 'よんじゅうよっか' && H.dayYomi(0) === '' && H.dayYomi(100) === '' && !/\[/.test(H.headline('2026-08-01').ja), 'further off: no reading rather than a wrong one');
  // the exams' dates in the study site's own list
  const site = JSON.parse(readFileSync(new URL('../site.json', here), 'utf8')), got = H.dates(site);
  for (const x of C.exams) { const e = site.exams.find((y) => y.name === x.site); ok(e && e.page === 'math/linear-algebra/', x.id + ' is in site.json as ' + x.site); ok(!x.date || !e.date || x.date === e.date, x.id + ': the same date in both places'); }
  ok(got.xmas === '2026-12-25' && JSON.stringify(H.dates(null)) === '{}' && JSON.stringify(H.dates({ exams: [{ name: 'Linear Algebra final', date: 'soon' }] })) === '{}', 'only real dates are taken: ' + JSON.stringify(got));
});
test('Home: what the tests ask is counted from the quizzes and past papers, and each says rightly which modules it asks', () => {
  const H = LA.HOME, Q = LA.QUIZ, C = LA.CONTENT, a = H.asked();
  // the modules a kind of question asks (its parts, where they differ)
  const OF = { 'q.lincomb': ['m1'], 'q.volume': ['m1'], 'q.allprod': ['m1'], 'q.linmap': ['m4'], 'q.hermparams': ['m2'], 'q.detprod': ['m5'], 'q.cayley': ['m3'], 'q.dets': ['m5'], 'q.detsx': ['m5'], 'q.detalg': ['m5'], 'q.npattern': ['m5'], 'q.sweep': ['m6'], 'q.sysab': ['m6'],
    'q.cramer': ['m5'], 'q.inv': ['m3'], 'q.luinv': ['m7'], 'q.blockinv': ['m3', 'm5'], 'q.vander': ['m5'], 'q.lu': ['m7'], 'q.plane': [] };
  const ask = ({ kind, like }) => (kind === 'q.invhermorth' ? like.parts.map((p) => (p === 'inv' ? 'm3' : 'm2')) : kind === 'q.prove' ? (like.pool === 'det' ? ['m2', 'm5'] : ['m3']) : OF[kind]);
  for (const s of [...Q.sheets, ...Q.past]) { for (const q of s.shape) ok(ask(q), s.title + ': the modules of ' + q.kind); const want = [...new Set(s.shape.flatMap(ask))].sort().join(); ok([...s.modules].sort().join() === want, s.title + ' asks ' + want + ', not ' + s.modules); }
  for (const p of Q.papers) ok(p.modules.length >= 6 && p.modules.every((m) => C.modules.some((x) => x.id === m)), p.id + ': its modules');
  const papers = (m) => Q.papers.filter((p) => p.modules.includes(m)).length; // as the Core 20% lines say it: products on 4 of the 5 papers, linear maps on 3, LDU on the 3 finals
  ok(['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm9'].map(papers).join() === '4,5,5,3,5,5,3,2', 'how many papers ask each module: ' + ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm9'].map(papers));
  ok(a.total === Q.papers.length + Q.sheets.length + Q.past.length && a.by.m5 === papers('m5') + [...Q.sheets, ...Q.past].filter((s) => s.modules.includes('m5')).length, 'every test counts once');
  const up = H.upNext(); ok(up.length === 3 && up[0].asked >= up[1].asked && up[1].asked >= up[2].asked && up[0].id === 'm5' && up.every((x) => C[x.id].core && x.href === '#/' + x.id + '/' + x.id + '-core-1' && x.title && !/[$<\\]/.test(x.title)), 'the modules asked most come first: ' + up.map((x) => x.id));
  ok(H.upNext({ [up[0].id]: true }).every((x) => x.id !== up[0].id) && H.upNext(Object.fromEntries(C.modules.map((m) => [m.id, true]))).length === 3 && up.every((x) => x.id !== 'm9'), 'a module marked complete makes room for the next; with all of them marked there are still three');
});
test('Home: the product of the day, the last place read, and how long ago', () => {
  const H = LA.HOME, C = LA.CONTENT, F = (x) => x, at = (h) => H.place(h);
  for (let k = 0; k < 400; k++) {
    const d = new Date(Date.UTC(2026, 11, 1) + k * 864e5).toISOString().slice(0, 10), p = H.product(d), M = LA.mul(p.A.map((r) => r.map((x) => LA.F(x))), p.B.map((r) => r.map((x) => LA.F(x))));
    for (const [i, j] of [[0, 0], [0, 1], [1, 0], [1, 1]]) {
      ok(M[i][j].eq(LA.F(p.P[i][j])), d + ': the product, by the library'); const w = H.working(p, i, j).replace(/−/g, '-').split(' + ').map((t) => t.replace(/[()]/g, '').split('·').map(Number)).reduce((n, [x, y]) => n + x * y, 0); ok(w === p.P[i][j], d + ': ' + H.working(p, i, j) + ' is ' + p.P[i][j]);
      ok(p.P[i][j] > -10 && p.P[i][j] < 30 && p.P[i][j] !== 0, d + ': an entry that fits its cell');
    }
    ok(new Set(p.P.flat()).size === 4 && JSON.stringify(H.product(d)) === JSON.stringify(p), d + ': four different entries, the same all day');
  }
  ok(at('#/m5').title === 'Determinants' && at('#/m5').sub === 'From the top' && at('#/m5/shortcuts').title === 'Exam shortcuts' && at('#/m5/shortcuts').sub === 'Section 2 of 8', 'a module, a section');
  for (const m of C.modules) { const c = C[m.id]; for (const [sec, kind] of [['core', 'core'], ['shortcuts', 'short'], ['checks', 'check'], ['rules', 'rule'], ['types', 'type']]) (c[sec] || []).forEach((x, i) => { const p = at('#/' + m.id + '/' + m.id + '-' + kind + '-' + (i + 1)); ok(p && p.title && !/[$<\\]/.test(p.title) && p.sub.endsWith((i + 1) + ' of ' + c[sec].length) && p.part > 0 && p.part <= 1, m.id + ' ' + kind + ' ' + (i + 1) + ': ' + JSON.stringify(p)); }); }
  ok(at('#/m5/m5-short-99').sub === 'From the top' && at('#/lab/rref').kicker === 'Interactive lab' && at('#/quizzes/17').title === 'Quiz 17' && at('#/quizzes/p25-15').title === 'AY2025 Quiz 15', 'a card that is gone, a lab, the quizzes');
  for (const h of ['#/', '#/map', '#/exam', '#/quizzes', '#/quizzes/run', '#/quizzes/99', '#/nope']) ok(at(h) === null, h + ' is not a place to carry on from');
  const now = new Date('2026-12-23T03:00:00Z'), T = { '2026-12-23T02:59:10Z': 'just now', '2026-12-23T02:40:00Z': '20 minutes ago', '2026-12-23T01:59:00Z': 'an hour ago', '2026-12-22T15:30:00Z': '11 hours ago', '2026-12-22T14:30:00Z': 'yesterday', '2026-12-18T03:00:00Z': '5 days ago', '2026-12-02T03:00:00Z': 'on 2 December', '2026-12-24T03:00:00Z': '', nonsense: '' };
  for (const [t, w] of Object.entries(T)) ok(H.ago(t, now) === w, t + ': "' + H.ago(t, now) + '", want "' + w + '"');
  ok(H.ago('2026-12-22T14:50:00Z', new Date('2026-12-22T15:20:00Z')) === '30 minutes ago', 'just past midnight it is still minutes ago');
});
test('Practice: every kind of question knows what it practises, and each topic is a question type with its card', () => {
  const Q = LA.QUIZ, C = LA.CONTENT, R = LA.rng(20261223), isTopic = (t) => /^m\d$/.test(t) || (!!Q.typeOf(t) && !!LA.GEN[t]);
  for (const m of C.modules.filter((x) => /^m[1-7]$/.test(x.id))) { const g = Object.keys(LA.GEN).filter((k) => LA.GEN[k].module === m.id); ok(g.length === C[m.id].types.length, m.id + ': a generator for each question type (' + g.length + ', ' + C[m.id].types.length + ')'); g.forEach((k, i) => { const t = Q.typeOf(k); ok(t && t.m === m.id && t.i === i && t.name === C[m.id].types[i].name && LA.ROUTE.parse('#/' + m.id + '/' + LA.ROUTE.typeId(m.id, i)).anchor, k + ' has its card'); }); }
  // a generator and the type it stands for share a word or a formula, so the two lists can't have slipped against each other
  for (const k of Object.keys(LA.GEN).filter((x) => /^m[1-7]\./.test(x))) { const w = (s) => new Set(s.toLowerCase().replace(/[^a-z0-9×*⁻ᵀⁿ|]+/g, ' ').split(' ').filter((x) => x.length > 1 && !['of', 'by', 'to', 'an', 'or', 'on', 'and', 'the', 'with', 'for'].includes(x)).map((x) => x.slice(0, 5))), a = w(LA.GEN[k].label), b = w(Q.typeOf(k).name); ok([...a].some((x) => b.has(x)), k + ': "' + LA.GEN[k].label + '" stands for "' + Q.typeOf(k).name + '"'); }
  let n = 0;
  for (const [id, K] of Object.entries(Q.kinds)) {
    if (id !== 'tf') ok(isTopic(K.topic) && (K.topic.split('.')[0] === K.module), id + ' (' + K.module + ') practises ' + K.topic);
    for (let i = 0; i < 12; i++) { let p = null; for (let t = 0; t < 80 && !p; t++) p = K.make(R); const q = Object.assign(K.build(p), { src: id, params: p }); q.keys.forEach((_, j) => { const t = Q.topicOf(q, j); n++; ok(/\.tf$/.test(t) ? /^m[1256]\.tf$/.test(t) : isTopic(t), id + ', answer ' + (j + 1) + ' practises ' + t); }); const all = Q.partsOf(q, () => 1), some = Q.partsOf(q, (j) => (j ? null : 0.5)); ok(all.reduce((s, x) => s + x[2], 0) === q.keys.length && all.every((x) => x[1] === x[2]) && some.length === 1 && some[0][1] === 0.5 && some[0][2] === 1, id + ': its answers add up by topic'); }
  }
  ok(n > 1500, n + ' answers looked at');
  for (const s of [...Q.sheets, ...Q.past]) for (const t of Q.topicsOf(s)) ok(s.modules.includes(t.split('.')[0]) || t === 'm1.commute', Q.nameOf(s) + ' asks ' + t + ', and lists ' + s.modules);
  for (const t of LA.EXAM.types) ok(t.topics.length > 0 && t.topics.every((x) => t.modules.includes(+x.slice(1, 2))) && t.modules.every((m) => t.topics.some((x) => +x.slice(1, 2) === m)) && t.topics.every((x) => /^m[1-9]$/.test(x) || LA.GEN[x]), 'the exam type ' + t.id + ' practises ' + t.topics);
  for (const p of Q.papers) ok(p.asks.every((a) => a.length && a.every((m) => /^m[1-9]$/.test(m))) && p.modules.join() === [...new Set(p.asks.flat())].sort().join(), p.id + ': the modules of its questions');
  if (opened) for (const p of Q.papers) ok(p.qs.length === p.asks.length, p.id + ': a list of modules for each of its ' + p.qs.length + ' questions');
});

test('Practice: a set asks any question type, as many times as asked, with other numbers each time', () => {
  const Q = LA.QUIZ, tops = Object.keys(LA.GEN).filter((k) => /^m[1-7]\./.test(k)); let typed = 0, all = 0;
  ok(tops.length === 41 && Object.keys(Q.ASK).every((k) => tops.includes(k)), tops.length + ' question types in Modules 1–7');
  for (const t of tops) for (let s = 1; s <= 12; s++) {
    const z = Q.make('set:' + t + '*3', s * 104729 + 11); ok(z && z.questions.length === 3 && z.title === 'Practice' && z.sub === Q.typeOf(t).name, t + ' as a set'); if (!z) continue;
    ok(new Set(z.questions.map((q) => q.prompt)).size === 3, t + ', seed ' + s + ': the same numbers twice');
    for (const q of z.questions) { ok(q.check.ok, t + ' (' + q.src + ') fails its own check: ' + q.check.failed); q.keys.forEach((k, j) => { all++; ok(Q.topicOf(q, j) === t, t + ': an answer counts for ' + Q.topicOf(q, j)); if (k.type === 'self') return; typed++; ok(Q.mark(k, Q.solved(k)).ok && !Q.mark(k, Q.blank(k)).ok, t + ' (' + q.src + '): its own answer is marked right, an empty box wrong'); }); }
  }
  ok(typed > 0.6 * all, 'most answers are typed: ' + typed + ' of ' + all);
  const z = Q.make('set:m6.indet*3,m5.cramer*2,m4.geom*1', 99); ok(z.title === 'Today’s set' && z.questions.map((q) => q.topic).join() === 'm6.indet,m5.cramer,m4.geom,m6.indet,m5.cramer,m6.indet', 'the topics take turns: ' + z.questions.map((q) => q.topic)); ok(JSON.stringify(Q.make(z.tpl, 99).questions.map((q) => q.prompt)) === JSON.stringify(z.questions.map((q) => q.prompt)), 'the same template and seed give the same set (Retake)');
  for (const t of ['set:', 'set:m5.nothing*2', 'set:m5.det3*0', 'set:m5.det3', 'set:m5*2']) ok(Q.make(t, 5) === null, t + ' is no set');
});

test('Practice: the record of answers marked: again, taken back, kept short, damaged', () => {
  const P = LA.PRAC, s = {}, total = () => Object.values(s.days).reduce((a, b) => a + b, 0);
  P.record(s, 'a', '2026-12-20', [['m5.det3', 1, 3], ['m3.adj', 1, 1]]); P.record(s, 'b', '2026-12-21', [['m5.det3', 2, 2]]);
  ok(s.log.length === 3 && s.days['2026-12-20'] === 4 && s.days['2026-12-21'] === 2 && P.markOf(s, 'a') === 0.5 && P.markOf(s, 'b') === 1 && P.markOf(s, 'c') === null, 'two questions: ' + JSON.stringify(s));
  P.record(s, 'a', '2026-12-22', [['m5.det3', 3, 3], ['m3.adj', 1, 1]]); ok(s.log.length === 3 && s.days['2026-12-20'] === 4 && !s.days['2026-12-22'] && P.markOf(s, 'a') === 1, 'marked again on another day, it stays on its own day and counts once');
  P.record(s, 'a', '2026-12-22', []); ok(s.log.length === 1 && total() === 2 && !('2026-12-20' in s.days), 'taken back');
  for (let i = 0; i < 700; i++) P.record(s, 'q' + i, P.plusDays('2026-09-01', Math.floor(i / 6)), [['m1.lincomb', 1, 1]]); ok(s.log.length === P.LOG_MAX && s.log[0][0] === 'q' + (700 - P.LOG_MAX), 'the oldest entries go'); ok(Object.keys(s.days).length <= 7 * P.WEEKS + 7, 'the days before the last 12 weeks go: ' + Object.keys(s.days).length);
  ok(JSON.stringify(s).length < 40000, 'a full record is small: ' + JSON.stringify(s).length + ' bytes');
  const odd = { log: [null, 7, ['x'], ['x', 'never', 'm5.det3', 1, 1], ['x', '2026-12-20', 'm5.det3', 2, 1], ['x', '2026-12-20', 'm5.det3', 1, 0], ['y', '2026-12-20', 'm5.det3', 1, 1]], days: { never: 4, '2026-12-20': -2, '2026-12-21': 'x' }, quiz: { hist: [null, {}, { got: 3, total: 2, at: '2026-12-20T00:00:00Z' }, { got: 1, total: 2, at: 'x' }] }, papers: 'x' };
  ok(P.entries(odd).length === 1 && P.tests(odd).length === 0 && P.history(odd, '2026-12-23').practised === 0 && P.ready(odd, '2026-12-23').by.m5 > 0, 'what is damaged is left out');
  for (const bad of [{}, { log: {}, days: [], quiz: [], papers: {} }, { log: 'x', days: 'x', quiz: 'x', papers: 3 }]) ok(P.ready(bad, '2026-12-23').all === 0 && P.nextUp(bad, '2026-12-23').length === 3 && P.history(bad, '2026-12-23').weeks.length === 12 && !P.tests(bad).length, 'an empty or damaged store: ' + JSON.stringify(bad));
});

test('Practice: how ready a topic is: its last 8 answers', () => {
  const P = LA.PRAC, day = '2026-12-23', of = (l) => { const s = {}; l.forEach(([d, t, r, n], i) => P.record(s, 'q' + i, P.plusDays(day, -d), [[t, r, n]])); return P.ready(s, day).by; }, near = (a, b) => Math.abs(a - b) < 1e-9, many = (n, e) => Array.from({ length: n }, () => e);
  ok(near(of(many(8, [0, 'm5.det3', 1, 1])).m5, 1) && near(of(many(4, [0, 'm5.det3', 1, 1])).m5, 0.5) && near(of(many(20, [0, 'm5.det3', 1, 1])).m5, 1) && of([]).m5 === 0, '8 right answers fill it');
  ok(near(of([...many(8, [2, 'm5.det3', 1, 1]), ...many(2, [0, 'm5.rules', 0, 1])]).m5, 6 / 8) && near(of([...many(8, [2, 'm5.det3', 0, 1]), ...many(8, [0, 'm5.rules', 1, 1])]).m5, 1), 'only the last 8 count, whatever their question type');
  ok(near(of([[0, 'm1.defined', 12, 12]]).m1, 3 / 8) && near(of([[0, 'm1.defined', 6, 12]]).m1, 1.5 / 8), 'one question counts for 3 answers at most');
  ok(near(of(many(8, [0, 'm5.tf', 1, 1])).m5, 2 / 8), 'a true-or-false claim counts for a quarter');
  ok(near(of(many(8, [22, 'm5.det3', 1, 1])).m5, 0.5) && near(of(many(8, [21, 'm5.det3', 1, 1])).m5, 1), 'after three weeks an answer counts half');
  ok(near(of([[1, 'm5.det3', 0, 3], ...many(7, [0, 'm5.det3', 1, 1])]).m5, 7 / 8), 'the oldest question that still fits counts in part');
  { const R = LA.rng(5); for (let k = 0; k < 60; k++) { const l = Array.from({ length: R.int(0, 14) }, () => { const n = R.int(1, 5); return [R.int(0, 40), R.pick(['m5.det3', 'm5.tf', 'm3.adj', 'm5']), R.int(0, n), n]; }).sort((a, b) => b[0] - a[0]); // against the same rule written the long way: single answers of an 80th
      let left = 640, got = 0; for (const [d, t, r, n] of l.slice().reverse()) { if (!t.startsWith('m5')) continue; const w = Math.round(80 * Math.min(3, n) * (t === 'm5.tf' ? 0.25 : 1) * (d > 21 ? 0.5 : 1)); for (let i = 0; i < w && left > 0; i++, left--) got += r / n; } ok(Math.abs(of(l).m5 - got / 640) < 1e-6, 'drawn at random: ' + of(l).m5 + ', ' + got / 640); } }
  const a = LA.HOME.asked().by, s = {}; for (let i = 0; i < 8; i++) P.record(s, 'z' + i, day, [['m5.det3', 1, 1]]); const w = ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7'].reduce((t, m) => t + a[m], 0), r = P.ready(s, day); ok(near(r.all, a.m5 / w) && Object.keys(r.by).sort().join() === 'm1,m2,m3,m4,m5,m6,m7', 'over all topics, each as heavy as the tests that ask it');
  // a test taken before answers were kept counts for its modules by its score, and one taken since only by its answers
  const h = { quiz: { hist: [{ id: 1, at: '2026-12-22T03:00:00Z', tpl: 'like:17', got: 6, total: 8 }] } }; const b = P.ready(h, day).by; ok(near(b.m5, 0.75 * (8 / 3) / 8) && near(b.m3, b.m5) && near(b.m7, b.m5) && b.m1 === 0, 'Like Quiz 17, 6 of 8: ' + JSON.stringify(b)); h.quiz.hist[0].k = 1; ok(P.ready(h, day).all === 0, 'its answers are in the record');
  for (const t of LA.QUIZ.templates().map((x) => x.id).concat(['sheet:14', 'fu:13:A', 'tf:mat', 'tf:all', 'like:p25-14'])) ok(t === 'past' || P.modsOf(t).length > 0, 'the modules of ' + t);
});

test('Practice: what comes next: misses, what is due again after 1, 3, 7 and 14 days, then something new', () => {
  const P = LA.PRAC, Q = LA.QUIZ, day = '2026-12-23', put = (s, l) => { l.forEach(([d, t, r]) => P.record(s, 'q' + (s.k = (s.k || 0) + 1), P.plusDays(day, -d), [[t, r, 1]])); return s; }, keys = (s, n) => P.nextUp(s, day, n).map((r) => r.key), last = Q.sheets[Q.sheets.length - 1];
  const n0 = P.nextUp({}, day); ok(n0.length === 3 && n0[0].m === 'm5' && n0.every((r) => r.count === 3) && n0[1].why === 'Asked on Quiz ' + last.no + ', the latest' && Q.topicsOf(last).includes(n0[1].key) && /^Determinants · in \d+ of \d+ tests$/.test(n0[0].why), 'nothing practised yet: ' + JSON.stringify(n0.map((r) => [r.key, r.why])));
  ok(new Set(keys({}, 41)).size === 41, 'every question type has its turn');
  const s = put({}, [[0, 'm6.indet', 0], [5, 'm4.geom', 0], [3, 'm4.geom', 0], [9, 'm2.star', 1], [0, 'm1.triple', 1]]), l = P.nextUp(s, day, 5); ok(l.map((r) => r.key).slice(0, 2).join() === 'm6.indet,m4.geom' && l[0].why === 'Missed today' && l[1].why === 'Missed twice this week', 'misses first, the latest first: ' + JSON.stringify(l.map((r) => [r.key, r.why]))); ok(P.nextUp(s, day).length === 3 && P.nextUp(s, day)[2].at[0] === 2, 'one row of three is for something new');
  ok(keys(s, 41).indexOf('m1.triple') === 40, 'what was right today comes last'); ok(P.nextUp(put({}, [[1, 'm5.det4', 0.5]]), day)[0].why === 'Partly right yesterday', 'partly right is still to do');
  // spaced: a type right n times in a row is due after 1, 3, 7, 14 days, not before; a miss starts again
  [1, 3, 7, 14, 14].forEach((gap, i) => { for (const d of [gap - 1, gap]) { const t = {}; for (let k = i; k >= 0; k--) put(t, [[d + k, 'm7.solve', 1]]); const due = P.nextUp(t, day)[0].key === 'm7.solve'; ok(due === (d === gap), 'right ' + (i + 1) + ' times, last ' + d + ' days ago: ' + (due ? 'due' : 'not due')); } });
  ok(P.nextUp(put({}, [[9, 'm7.solve', 1], [8, 'm7.solve', 1], [7, 'm7.solve', 0], [2, 'm7.solve', 1]]), day)[0].why === 'Last right 2 days ago', 'after a miss the count starts again');
  ok(P.nextUp(put({}, [[1, 'm7.solve', 1]]), day)[0].why === 'Right yesterday' && P.nextUp(put({}, [[1, 'm7.solve', 1]]), day)[0].count === 2, 'the day after');
  const d = P.nextUp({ done: { m5: true, m3: true } }, day, 41); ok(!['m5', 'm3'].includes(d[0].m) && ['m5', 'm3'].includes(d[40].m), 'modules marked complete come last among the new');
  for (const x of [{}, s]) { const rows = P.nextUp(x, day), z = Q.make(Q.setOf(rows), 3); ok(z && z.questions.length === rows.reduce((t, r) => t + r.count, 0) && rows.every((r) => z.questions.filter((q) => q.topic === r.key).length === r.count), 'the set holds as many problems of each row as it says: ' + Q.setOf(rows)); const line = P.readyLine(x, day, rows); ok(line.includes('The next set: ' + z.questions.length + '\u00a0problems') && /^\d+% ready\. /.test(line) && /\.$/.test(line), line); }
  ok(/ on determinants\.$/.test(P.readyLine({}, day, [{ m: 'm5', module: 'Determinants', count: 3 }])) && /, mostly on LDU decomposition\.$/.test(P.readyLine({}, day, [{ module: 'LDU decomposition', count: 6 }, { module: 'Inverses', count: 3 }])) && /9\u00a0problems\.$/.test(P.readyLine({}, day, [{ module: 'A', count: 3 }, { module: 'B', count: 3 }, { module: 'C', count: 3 }])), 'what the set is mostly on');
});

test('Practice: the calendar of 12 weeks and the tests taken', () => {
  const P = LA.PRAC, H = LA.HOME;
  for (const day of ['2026-12-23', '2026-12-21', '2026-12-27', '2027-03-01', '2028-02-29']) { const h = P.history({}, day), f = h.weeks.flat(), real = f.filter(Boolean); ok(h.weeks.length === 12 && f.length === 84 && h.weeks.every((w) => !w[0] || new Date(w[0].day).getUTCDay() === 1), day + ': 12 weeks that begin on Mondays'); ok(real[real.length - 1].day === day && real.every((x, i) => !i || H.daysTo(real[i - 1].day, x.day) === 1) && f.slice(real.length).every((x) => x === null), day + ': every day up to today, none after'); }
  const s = {}; [['2026-12-23', 2], ['2026-12-22', 8], ['2026-12-21', 20], ['2026-12-19', 7]].forEach(([d, n], i) => P.record(s, 'q' + i, d, [['m5.det3', n, n]])); const h = P.history(s, '2026-12-23'), at = (d) => h.weeks.flat().find((x) => x && x.day === d); ok(h.today === 2 && h.streak === 3 && h.practised === 4 && [at('2026-12-23'), at('2026-12-22'), at('2026-12-21'), at('2026-12-20'), at('2026-12-19')].map((x) => x.level).join() === '1,2,3,0,1', JSON.stringify([h.today, h.streak, h.practised]));
  const t = P.history(s, '2026-12-24'); ok(t.today === 0 && t.streak === 3 && P.history(s, '2026-12-25').streak === 0, 'the run of days lasts until a day goes by without any');
  s.quiz = { hist: [{ id: 2, at: '2026-12-22T16:00:00Z', tpl: 'mixed', got: 3, total: 4, title: 'Mixed quiz' }, { id: 1, at: '2026-12-10T03:00:00Z', tpl: 'like:14', got: 5, total: 5, title: 'Like Quiz 14', k: 1 }] }; s.papers = [{ id: 'x', at: '2026-12-15T03:00:00Z', title: 'Christmas exam paper', got: 84, total: 100 }];
  ok(P.history(s, '2026-12-23').today === 6 && P.history(s, '2026-12-23').practised === 4, 'a test from before answers were kept counts on its day in Japan, one taken since is in the record already'); ok(P.tests(s).map((x) => x.title + ' ' + x.pct).join(' | ') === 'Like Quiz 14 100 | Christmas exam paper 84 | Mixed quiz 75' && P.tests(s, 2).length === 2 && P.tests(s, 2)[1].title === 'Mixed quiz', 'the last tests, oldest first');
});

test('Course map: the wide layout holds the same map, three rows high', () => {
  const T = LA.MAP.layout(), L = LA.MAP.layout('wide'), g = L.GEO;
  ok(L.nodes.length === 16 && L.H < T.H * 0.8 && L.W > T.W && L.W / L.H > 2, 'wider and lower: ' + L.W + ' × ' + L.H);
  for (let i = 0; i < L.nodes.length; i++) for (let j = i + 1; j < L.nodes.length; j++) { const a = L.nodes[i], b = L.nodes[j]; ok(Math.abs(a.x - b.x) >= g.NW + g.GX || Math.abs(a.y - b.y) >= g.NH + g.GY, a.id + ' and ' + b.id + ' apart'); }
  ok(L.wires.map((w) => w.a + w.b).join() === T.wires.map((w) => w.a + w.b).join(), 'the same wires');
  for (const w of L.wires) for (const p of [w.p0, w.p1]) ok(L.nodes.some((n) => (p[0] === n.x || p[0] === n.x + g.NW ? p[1] === n.y + g.NH / 2 : p[0] === n.x + g.NW / 2 && (p[1] === n.y || p[1] === n.y + g.NH))), w.a + '–' + w.b + ' ends on a node');
  for (const s of L.stages) if (s.col != null) ok(Math.min(...s.items.map((id) => L.by[id].col)) === s.col, s.id + ' is headed above its first column');
  ok(['m1', 'm3', 'm5', 'm6', 'xmas', 'm8'].map((id) => L.by[id].col).join() === '0,1,2,3,4,5' && !L.nodes.some((n) => n.col === 0 && n.row === 2), 'in the order of the course; the zoom buttons\' corner is empty');
});

/* ---------- The layout rules (la-overview's LA.LAYOUT): the card grids' column rule, and the scroll tracker behind the title bar that hides
   and the back-to-top button ---------- */
test('Layout: the column rule fills the last row wherever a count from 2 to 4 can', () => {
  const { colsFor } = LA.LAYOUT, want = { 2: 2, 3: 3, 4: 2, 5: 2, 6: 3, 7: 2, 8: 2, 9: 3, 10: 2, 11: 2, 12: 3 };
  for (const [n, c] of Object.entries(want)) ok(colsFor(+n) === c, n + ' cards: ' + colsFor(+n) + ' columns, want ' + c);
  for (let n = 1; n <= 24; n++) {
    const c = colsFor(n);
    ok(c >= 2 && c <= 4, n + ' cards: ' + c + ' columns');
    ok([2, 3, 4].some((k) => n % k === 0) === (n % c === 0), n + ' cards: the last row is full exactly when a count from 2 to 4 can fill it');
  }
});
test('Layout: the scroll tracker, as the study site\'s totop.js', () => {
  const run = (ys, max = 5000) => { const t = LA.LAYOUT.tracker({ travel: 24, top: 80, end: 8 }); return ys.map((y) => t.step(y, max)).join(); };
  ok(run([0, 60, 70, 79]) === 'false,false,false,false', 'never away in the first 80 px');
  ok(run([100, 110, 120, 125]) === 'false,false,false,true', 'away after 24 px of travel down: ' + run([100, 110, 120, 125]));
  ok(run([100, 200, 190, 180]) === 'false,true,true,true', 'a nudge up of 20 px keeps it away');
  ok(run([100, 200, 190, 170]) === 'false,true,true,false', '30 px up brings it back');
  ok(run([100, 200, 79]) === 'false,true,false', 'near the top it is back at once');
  ok(run([100, 200, 4995]) === 'false,true,false', 'at the end of the page it is back');
  ok(run([100, 115, 105, 120, 110]) === 'false,false,false,false,false', 'jitter that never travels 24 px one way changes nothing');
  ok(run([100, 3000]) === 'false,true', 'one jump down (a deep link) counts as travel');
  const t = LA.LAYOUT.tracker(); t.step(300, 5000);
  ok(t.set(true) === true && t.away && t.step(320, 5000) === true, 'set(true) decides for a glide down, and the glide keeps it');
  ok(t.set(false) === false && !t.away && t.step(310, 5000) === false, 'set(false) for a glide up, and the glide keeps it shown');
  const j = LA.LAYOUT.tracker(); j.step(300, 5000); j.step(400, 5000);
  ok(j.away && j.jumped(900) === true && j.step(900, 5000) === true && j.step(880, 5000) === true, 'a jump made from code changes nothing: the next steps start from it');
  const u = LA.LAYOUT.tracker(); u.step(300, 5000); u.step(400, 5000);
  ok(u.jumped(150) === true && u.step(150, 5000) === true && u.step(120, 5000) === false, 'a jump up made from code keeps it away until the reader scrolls up');
});

test('Quizzes: a test\'s progress counts a question once all its boxes are filled, right or wrong', () => {
  const Q = LA.QUIZ, copy = (x) => JSON.parse(JSON.stringify(x === undefined ? null : x));
  let withSelf = 0, gone = 0;
  for (const tpl of [...Q.templates().map((t) => t.id).filter((id) => id !== 'past'), 'past']) for (let t = 0; t < 12; t++) {
    const z = Q.make(tpl === 'tf' ? 'tf:all' : tpl, 4100 + 37 * t); ok(z, tpl + ': no quiz');
    const boxes = z.questions.map((q) => q.keys.filter((k) => k.type !== 'self').length), of = boxes.filter(Boolean).length;
    const inp = z.questions.map((q) => q.keys.map(Q.blank)), say = (m) => tpl + ' ' + t + ': ' + m, at = () => Q.progress(z, inp);
    ok(at().done === 0 && at().of === of, say('a blank test: ' + JSON.stringify(at()) + ', ' + of + ' questions with boxes'));
    let done = 0;
    z.questions.forEach((q, i) => {
      q.keys.forEach((k, j) => {
        if (k.type === 'self') { withSelf++; ok(Q.filled(k, inp[i][j]) === null, say('a part worked on paper has no box to fill')); return; }
        ok(Q.filled(k, inp[i][j]) === false, say('a blank ' + k.type + ' counts as filled'));
        const s = Q.solved(k); inp[i][j] = copy(s);
        ok(Q.filled(k, inp[i][j]) === true, say('a solved ' + k.type + ' does not count as filled'));
        // one box emptied, or filled with spaces only: not filled any more
        const m = k.type === 'mat' ? inp[i][j] : k.type === 'prod' && s.def ? inp[i][j].mat : null;
        if (m) { const v = m.cells[m.r - 1][m.c - 1]; m.cells[m.r - 1][m.c - 1] = '  '; ok(Q.filled(k, inp[i][j]) === false, say('a matrix with an empty last box counts')); m.cells[m.r - 1][m.c - 1] = v; m.r++; ok(m.r > Q.MAXDIM || Q.filled(k, inp[i][j]) === false, say('a matrix made bigger has empty boxes')); m.r--; }
        if ((k.type === 'nums' || k.type === 'vec' || k.type === 'size') && s.length > 1) { const v = inp[i][j][1]; inp[i][j][1] = ''; ok(Q.filled(k, inp[i][j]) === false, say('one empty box of ' + k.type)); inp[i][j][1] = v; }
        if (k.type === 'num') ok(Q.filled(k, '97') === true && Q.filled(k, ' ') === false, say('a wrong number is still an answer, a space is not'));
        if ((k.type === 'prod' || k.type === 'psize') && s.def === false) gone++;
      });
      if (boxes[i]) done++;
      ok(at().done === done, say('after question ' + (i + 1) + ': ' + at().done + ', not ' + done));
    });
    ok(at().done === of, say('all filled: ' + at().done + ' of ' + of));
  }
  ok(withSelf > 5 && gone > 5, 'the quizzes drawn should have parts on paper (' + withSelf + ') and undefined products (' + gone + ')');
});

/* ---------- The grain behind the dark pages (grain.mjs) ---------- */
const GRAIN = await import(new URL('grain.mjs', here));
test('The grain: the tile in the page is the one grain.mjs draws, and small', () => {
  const png = GRAIN.tileIn(html);
  ok(GRAIN.isTile(png), 'the tile in index.html is not what grain.mjs draws: run node linear-algebra-app/grain.mjs');
  ok(png.length <= 16384, 'the tile weighs ' + png.length + ' bytes');
  const other = Buffer.from(png); other[png.indexOf('tRNS') + 4] ^= 1; // one alpha changed
  ok(!GRAIN.isTile(other), 'a changed tile passes as the one drawn');
});

console.log((katex ? 'KaTeX parsing on. ' : 'KaTeX not found: skipped the parse checks. ') + pass + ' passed, ' + fail + ' failed.');
if (fail) { for (const f of failures) console.log('  ✗ ' + f); process.exit(1); }
