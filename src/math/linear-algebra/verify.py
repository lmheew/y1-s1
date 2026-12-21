"""Numeric checks for the Linear Algebra page (src/math/linear-algebra): every practice answer, the class examples and
claims in the Summary, every formula row and the follow-up quizzes, computed exactly with fractions. Each matrix the
page prints is written out here in TeX from the computed values and must appear in the page's own text (content.mjs,
followups.mjs), so the page and these checks can't drift apart. The script fails on a practice problem, a follow-up
question or a formula row without a check, and on a practice problem without search tags.
Each check prints PASS/FAIL; the script exits non-zero if anything fails.

    python3 src/math/linear-algebra/verify.py"""
import itertools, json, math, os, random, subprocess, sys
from fractions import Fraction as Fr

HERE = os.path.dirname(os.path.abspath(__file__))
DUMP = r"""
import { pathToFileURL } from 'url';
const dir = process.argv[1];
const c = await import(pathToFileURL(dir + '/content.mjs').href);
const x = await import(pathToFileURL(dir + '/extras.mjs').href);
const f = await import(pathToFileURL(dir + '/followups.mjs').href);
const e = await import(pathToFileURL(dir + '/exams.mjs').href);
console.log(JSON.stringify({ units: c.units, habits: c.habits, practice: c.practice, formulas: x.formulas, tags: x.tags, followups: f.followups, mocks: e.mocks }));
"""
PAGE = json.loads(subprocess.run(['node', '--input-type=module', '-e', DUMP, HERE], capture_output=True, text=True, check=True).stdout)

fails = []
checked = set()      # practice ids, follow-up questions and formula rows with a check

def check(name, cond, detail=''):
    print(f"{'PASS' if cond else 'FAIL'}  {name} {detail}".rstrip())
    if not cond:
        fails.append(name)

# ---------- exact matrices ----------
def M(rows):
    return [[Fr(v) for v in row] for row in rows]
def shape(A):
    return (len(A), len(A[0]))
def add(A, B):
    assert shape(A) == shape(B)
    return [[a + b for a, b in zip(ra, rb)] for ra, rb in zip(A, B)]
def scale(r, A):
    return [[Fr(r) * a for a in row] for row in A]
def sub(A, B):
    return add(A, scale(-1, B))
def mul(A, B):
    """the product row by column, or None when the inner sizes differ"""
    if len(A[0]) != len(B):
        return None
    return [[sum(A[i][k] * B[k][j] for k in range(len(B))) for j in range(len(B[0]))] for i in range(len(A))]
def T(A):
    return [list(c) for c in zip(*A)]
def eye(n):
    return [[Fr(int(i == j)) for j in range(n)] for i in range(n)]
def cross(b, c):
    return (b[1] * c[2] - b[2] * c[1], b[2] * c[0] - b[0] * c[2], b[0] * c[1] - b[1] * c[0])
def dot(u, v):
    return sum(Fr(x) * y for x, y in zip(u, v))
def det2(A):
    return A[0][0] * A[1][1] - A[0][1] * A[1][0]
def det_leibniz(A):
    """the determinant from its definition, a signed sum over permutations (independent of the cofactor formula)"""
    n, total = len(A), Fr(0)
    for p in itertools.permutations(range(n)):
        sign = (-1) ** sum(1 for i in range(n) for j in range(i + 1, n) if p[i] > p[j])
        total += sign * math.prod(Fr(A[i][p[i]]) for i in range(n))
    return total
def inv(A):
    """the inverse by Gauss-Jordan elimination, exactly, or None for a singular matrix (independent of the 2x2 formula)"""
    n = len(A)
    W = [[Fr(v) for v in row] + eye(n)[i] for i, row in enumerate(A)]
    for c in range(n):
        p = next((r for r in range(c, n) if W[r][c] != 0), None)
        if p is None:
            return None
        W[c], W[p] = W[p], W[c]
        W[c] = [v / W[c][c] for v in W[c]]
        for r in range(n):
            if r != c and W[r][c] != 0:
                W[r] = [a - W[r][c] * b for a, b in zip(W[r], W[c])]
    return [row[n:] for row in W]
def mpow(A, k):
    """A^k for any integer k (k < 0 through the inverse)"""
    if k < 0:
        return mpow(inv(A), -k)
    R = eye(len(A))
    for _ in range(k):
        R = mul(R, A)
    return R
def zeros(m, n):
    return [[Fr(0)] * n for _ in range(m)]
def diag(*d):
    return [[Fr(d[i]) if i == j else Fr(0) for j in range(len(d))] for i in range(len(d))]
def col(*v):
    return [[Fr(x)] for x in v]

# ---------- the page's TeX, written out from the values ----------
def fmt(v):
    v = Fr(v)
    return str(v.numerator) if v.denominator == 1 else ('-' if v < 0 else '') + r'\frac{%d}{%d}' % (abs(v.numerator), v.denominator)
def tex(A):
    return r'\begin{pmatrix}' + r'\\'.join('&'.join(fmt(v) for v in row) for row in A) + r'\end{pmatrix}'
def working(P, Q, op):
    """the entry-by-entry working of P + Q or P - Q as the page writes it ("2+3", "4-9", "6-0")"""
    def term(p, q):
        s = q if op == '+' else -q
        return f"{fmt(p)}{'+' if (s > 0 or (s == 0 and op == '+')) else '-'}{fmt(abs(q))}"
    return r'\begin{pmatrix}' + r'\\'.join('&'.join(term(p, q) for p, q in zip(rp, rq)) for rp, rq in zip(P, Q)) + r'\end{pmatrix}'
def defined_products(mats):
    """every product of two of the named matrices (squares included) that is defined, as names: AB, BB …"""
    return sorted(x + y for x in mats for y in mats if mul(mats[x], mats[y]) is not None)

PROBS = {}
for uid, probs in PAGE['practice'].items():
    for i, p in enumerate(probs):
        PROBS[p.get('id') or f"{uid[1:]}.{i + 1}"] = p
def text(p, *fields):
    return '\n'.join(s for f in fields for s in ([p[f]] if isinstance(p[f], str) else p[f]))
def on_page(pid, what, s, fields=('stem', 'parts', 'answer', 'sol')):
    check(f"P{pid}: {what} is on the page", s in text(PROBS[pid], *fields), s)

# ================= SUMMARY (eight parts since 14 Dec 2026: the checks read every part) =================
IDEAS = '\n'.join(u.get('ideas', '') for u in PAGE['units'])
WATCH = '\n'.join(u.get('watch', '') for u in PAGE['units'])
# Class 35: the class example, 2A - 3B, with A and B read off the slide's working
A = M([[1, 2, 3], [-2, 1, 0]]); B = M([[-1, 3, 0], [1, -4, 2]])
R = sub(scale(2, A), scale(3, B))
check("class example: 2A - 3B", R == M([[5, -5, 6], [-7, 14, -6]]), tex(R))
check("class example: the slide's working is 2a_ij - 3b_ij, entry by entry",
      working(scale(2, A), scale(3, B), '-') == r'\begin{pmatrix}2+3&4-9&6-0\\-4-3&2+12&0-6\end{pmatrix}')
for what, s in (('A', tex(A)), ('B', tex(B)), ('the working', working(scale(2, A), scale(3, B), '-')), ('2A - 3B', tex(R))):
    check(f"class example: {what} is in the Summary", s in IDEAS, s)
check("watch: 2*1 - 3*(-1) = 2 + 3, the top-left entry of the class example", 2 * 1 - 3 * (-1) == 2 + 3 == R[0][0])
check("watch: the sign slip is in the Watch out list", r'2\cdot1-3\cdot(-1)=2+3' in WATCH)
check("equality: an equation between two 2x3 matrices is 6 equations", len([v for row in A for v in row]) == 2 * 3)
# Class 36: the transpose, the product example, sizes, powers and the first determinants
A = M([[1, 2, 3], [4, 5, 6]])
check("summary: the transpose example", T(A) == M([[1, 4], [2, 5], [3, 6]]) and tex(A) in IDEAS and tex(T(A)) in IDEAS)
A, B = M([[1, 2], [3, 4]]), M([[5, 6], [7, 8]])
check("summary: the product example and its top-left entry 1*5 + 2*7", mul(A, B) == M([[19, 22], [43, 50]]) and 1 * 5 + 2 * 7 == 19
      and tex(A) + tex(B) + '=' + tex(mul(A, B)) in IDEAS)
check("summary: the other way round", mul(B, A) == M([[23, 34], [31, 46]]) and mul(B, A) != mul(A, B) and tex(B) + tex(A) + '=' + tex(mul(B, A)) in IDEAS)
rng = random.Random(26)
def rmat(m, n):
    return [[Fr(rng.randint(-9, 9), rng.choice((1, 1, 2, 3))) for _ in range(n)] for _ in range(m)]
X, Y = rmat(2, 3), rmat(3, 2)
check("summary: (2x3)(3x2) is 2x2, and the other way round 3x3", shape(mul(X, Y)) == (2, 2) and shape(mul(Y, X)) == (3, 3))
check("summary: A^2 needs a square matrix (a 1x3 row times itself is not defined)", mul(rmat(1, 3), rmat(1, 3)) is None and mul(rmat(2, 3), rmat(2, 3)) is None)
check("summary: the triple-product expansion is in the Summary",
      r'\mathbf a\cdot(\mathbf b\times\mathbf c)&=a_1(b_2c_3-b_3c_2)\\&\quad-a_2(b_1c_3-b_3c_1)\\&\quad+a_3(b_1c_2-b_2c_1)' in IDEAS)
ok_exp, ok_plane = True, True
for _ in range(100):
    a, b, c = [tuple(Fr(rng.randint(-6, 6)) for _ in range(3)) for _ in range(3)]
    expansion = a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])
    ok_exp &= expansion == dot(a, cross(b, c)) == det_leibniz([a, b, c])
    s, t = Fr(rng.randint(-4, 4)), Fr(rng.randint(-4, 4))
    ok_plane &= dot(a, cross(b, tuple(s * x + t * y for x, y in zip(a, b)))) == 0
check("summary: the expansion along the first row is a.(b x c) and the 3x3 determinant (100 random triples)", ok_exp)
check("summary: three vectors in one plane give 0", ok_plane)
# Class 38 (30 Nov): the zero matrix, inverses and their rules, diagonal, triangular and symmetric matrices
A = M([[4, 3], [2, 2]])
check("summary: the 2x2 inverse example, with ad - bc = 4*2 - 3*2 = 2", det2(A) == 4 * 2 - 3 * 2 == 2
      and inv(A) == scale(Fr(1, 2), M([[2, -3], [-2, 4]])) == M([[1, Fr(-3, 2)], [-1, 2]]) and r'4\cdot2-3\cdot2=2' in IDEAS)
check("summary: the example's working is in the Summary", tex(A) + r'^{-1}&=\frac{1}{2}' + tex(M([[2, -3], [-2, 4]])) + r'\\[4pt]&=' + tex(inv(A)) in IDEAS)
A = M([[4, 1], [2, 3]])
check("summary: Cayley–Hamilton example A^2 - 7A + 10I = O", add(sub(mul(A, A), scale(7, A)), scale(10, eye(2))) == zeros(2, 2) and tex(A) in IDEAS and 'A^2-7A+10I=O' in IDEAS)
check("summary: the triangular example is -6", det_leibniz(M([[3, 1, 5], [0, -2, 4], [0, 0, 1]])) == -6 and r'\begin{vmatrix}3&1&5\\0&-2&4\\0&0&1\end{vmatrix}=3\cdot(-2)\cdot1=-6' in IDEAS)
check("summary: the 2x2 inverse formula is in the Summary", r'A^{-1}=\frac{1}{ad-bc}\begin{pmatrix}d&-b\\-c&a\end{pmatrix}' in IDEAS)
ok_zero_line, ok_chain = True, True
for _ in range(50):
    X = rmat(3, 3)
    i = rng.randrange(3)
    Zr = [row[:] for row in X]; Zr[i] = [Fr(0)] * 3            # a row of zeros
    Zc = [[Fr(0) if j == i else v for j, v in enumerate(row)] for row in X]   # a column of zeros
    ok_zero_line &= inv(Zr) is None and inv(Zc) is None
    G, H = rmat(3, 3), rmat(3, 3)
    if inv(G) and inv(H):
        ok_chain &= mul(mul(G, H), mul(inv(H), inv(G))) == mul(mul(G, mul(H, inv(H))), inv(G)) == eye(3)
check("summary: a matrix with a row or a column of zeros is singular", ok_zero_line)
check("summary: (AB)(B^-1 A^-1) = A(BB^-1)A^-1 = I", ok_chain and r'(AB)(B^{-1}A^{-1})&=A(BB^{-1})A^{-1}\\&=AA^{-1}=I' in IDEAS)
ok_tri = {k: True for k in ('transpose', 'product', 'invertible', 'inverse')}
ok_sym = {k: True for k in ('sum', 'product', 'commuting', 'inverse', 'aat')}
for _ in range(100):
    n = rng.randint(2, 4)
    U1 = [[rmat(1, 1)[0][0] if j >= i else Fr(0) for j in range(n)] for i in range(n)]
    U2 = [[rmat(1, 1)[0][0] if j >= i else Fr(0) for j in range(n)] for i in range(n)]
    upper = lambda X: all(X[i][j] == 0 for i in range(n) for j in range(i))
    ok_tri['transpose'] &= upper(U1) and all(T(U1)[i][j] == 0 for i in range(n) for j in range(i + 1, n))
    P = mul(U1, U2)
    ok_tri['product'] &= upper(P) and all(P[i][i] == U1[i][i] * U2[i][i] for i in range(n))
    ok_tri['invertible'] &= (inv(U1) is None) == any(U1[i][i] == 0 for i in range(n))
    if inv(U1) is not None:       # the inverse of an upper triangular matrix is upper, of a lower one lower
        ok_tri['inverse'] &= upper(inv(U1)) and all(inv(T(U1))[i][j] == 0 for i in range(n) for j in range(i + 1, n))
    X, Y = rmat(n, n), rmat(n, n)
    SA, SB = add(X, T(X)), add(Y, T(Y))
    k = Fr(rng.randint(-9, 9), 2)
    ok_sym['sum'] &= all(T(Z) == Z for Z in (T(SA), add(SA, SB), sub(SA, SB), scale(k, SA)))
    ok_sym['product'] &= (T(mul(SA, SB)) == mul(SA, SB)) == (mul(SA, SB) == mul(SB, SA))
    C = add(mul(SA, SA), scale(3, SA))                        # a polynomial in SA: symmetric, and commutes with SA
    ok_sym['commuting'] &= T(C) == C and mul(SA, C) == mul(C, SA) and T(mul(SA, C)) == mul(SA, C)
    if inv(SA) is not None:
        ok_sym['inverse'] &= T(inv(SA)) == inv(SA)
    R2 = rmat(n, rng.randint(1, 4))
    ok_sym['aat'] &= T(mul(R2, T(R2))) == mul(R2, T(R2)) and T(mul(T(R2), R2)) == mul(T(R2), R2)
ok_tri['invertible'] &= inv(M([[1, 5], [0, 0]])) is None and inv(M([[2, 5], [0, -1]])) is not None
for k, v in ok_tri.items():
    check(f"summary: triangular matrices ({k}), 100 random ones", v)
for k, v in ok_sym.items():
    check(f"summary: symmetric matrices ({k}), 100 random ones", v)
for law in (r'(AB)^{-1}&=B^{-1}A^{-1}', r'(A^{-1})^{-1}&=A', r'(kA)^{-1}&=\frac{1}{k}A^{-1}', r'(A^T)^{-1}&=(A^{-1})^T',
            r'(A\pm B)^T&=A^T\pm B^T', r'(kA)^T&=kA^T', r'(AB)^T&=B^TA^T',
            r'p(A)=a_0I+a_1A+\dots+a_mA^m', r'p(A)=A^2-2A+3I', r'AA^{-1}=A^{-1}A=I'):
    check(f"summary: {law.replace('&', '')} is stated", law in IDEAS)
# Part 6 (Class 39, 1 Dec): linearity, the standard matrix, rotations
OPS = {'refl_x': (lambda x, y: (x, -y), M([[1, 0], [0, -1]])), 'refl_y': (lambda x, y: (-x, y), M([[-1, 0], [0, 1]])),
       'refl_yx': (lambda x, y: (y, x), M([[0, 1], [1, 0]])), 'proj_x': (lambda x, y: (x, 0), M([[1, 0], [0, 0]])),
       'proj_y': (lambda x, y: (0, y), M([[0, 0], [0, 1]]))}
pts = [(Fr(rng.randint(-9, 9)), Fr(rng.randint(-9, 9))) for _ in range(30)]
ok_rot = True
for _ in range(50):
    th, x, y = rng.uniform(-7, 7), rng.uniform(-5, 5), rng.uniform(-5, 5)
    w = complex(x, y) * complex(math.cos(th), math.sin(th))           # turning by th about the origin
    ok_rot &= math.isclose(math.cos(th) * x - math.sin(th) * y, w.real, abs_tol=1e-9) and math.isclose(math.sin(th) * x + math.cos(th) * y, w.imag, abs_tol=1e-9)
check("summary: R_theta turns every point by theta (50 random ones), and a quarter turn sends (x,y) to (-y,x)", ok_rot
      and all(math.isclose(a, b, abs_tol=1e-12) for a, b in zip((math.cos(math.pi / 2) * 3 - math.sin(math.pi / 2) * 5, math.sin(math.pi / 2) * 3 + math.cos(math.pi / 2) * 5), (-5, 3)))
      and r'R_\theta=\begin{pmatrix}\cos\theta&-\sin\theta\\\sin\theta&\cos\theta\end{pmatrix}' in IDEAS and r'sends $(x,y)$ to $(-y,x)$' in IDEAS)
for law in (r'f(\mathbf u+\mathbf v)&=f(\mathbf u)+f(\mathbf v)\\f(k\mathbf u)&=kf(\mathbf u)', r'A=\big(\,f(\mathbf e_1)\mid f(\mathbf e_2)\,\big)',
            r'f(k_1\mathbf u+k_2\mathbf v)=k_1f(\mathbf u)+k_2f(\mathbf v)'):
    check(f"summary: {law.replace('&', '')[:50]} is stated", law in IDEAS)

# ================= FORMULAS (random exact matrices and vectors) =================
ok = {k: True for k in ('entry', 'eq', 'sum', 'scal', 'diff', 'comm', 'assoc', 'dist1', 'dist2',
                        'transpose', 'defined', 'product', 'passoc', 'pdist_l', 'pdist_r', 'pscal', 'identity', 'noncomm', 'square',
                        'det2', 'triple', 'volume')}
for _ in range(200):
    m, n, p, q = (rng.randint(1, 4) for _ in range(4))
    X, Y, Z = rmat(m, n), rmat(m, n), rmat(m, n)
    r, s = Fr(rng.randint(-9, 9), rng.choice((1, 2, 5))), Fr(rng.randint(-9, 9), rng.choice((1, 3)))
    i, j = rng.randrange(m), rng.randrange(n)
    ok['entry'] &= shape(X) == (m, n) and X[i][j] == [row[j] for row in X][i]
    ok['eq'] &= (X == [row[:] for row in X]) and ((X == Y) == all(X[a][b] == Y[a][b] for a in range(m) for b in range(n)))
    ok['sum'] &= add(X, Y)[i][j] == X[i][j] + Y[i][j] and sub(X, Y)[i][j] == X[i][j] - Y[i][j]
    ok['scal'] &= scale(r, X)[i][j] == r * X[i][j]
    ok['diff'] &= sub(X, Y) == add(X, scale(-1, Y))
    ok['comm'] &= add(X, Y) == add(Y, X)
    ok['assoc'] &= add(add(X, Y), Z) == add(X, add(Y, Z))
    ok['dist1'] &= scale(r, add(X, Y)) == add(scale(r, X), scale(r, Y))
    ok['dist2'] &= scale(r + s, X) == add(scale(r, X), scale(s, X))
    ok['transpose'] &= T(X)[j][i] == X[i][j] and T(T(X)) == X and shape(T(X)) == (n, m)
    P, Q, S = rmat(m, n), rmat(n, p), rmat(p, q)
    ok['defined'] &= shape(mul(P, Q)) == (m, p) and (mul(P, rmat(n + 1, p)) is None)
    # the entry formula, against the product as a composition of maps: (PQ)v = P(Qv) for a column v
    v = rmat(p, 1)
    ok['product'] &= mul(mul(P, Q), v) == mul(P, mul(Q, v)) and mul(P, Q)[0][0] == sum(P[0][k] * Q[k][0] for k in range(n))
    ok['passoc'] &= mul(mul(P, Q), S) == mul(P, mul(Q, S))
    Q2 = rmat(n, p)
    ok['pdist_l'] &= mul(P, add(Q, Q2)) == add(mul(P, Q), mul(P, Q2))
    P2 = rmat(m, n)
    ok['pdist_r'] &= mul(add(P, P2), Q) == add(mul(P, Q), mul(P2, Q))
    ok['pscal'] &= scale(r, mul(P, Q)) == mul(scale(r, P), Q) == mul(P, scale(r, Q))
    K = rmat(n, n)
    ok['identity'] &= mul(K, eye(n)) == mul(eye(n), K) == K
    K2 = rmat(n, n)
    ok['square'] &= mul(add(K, K2), add(K, K2)) == add(add(mul(K, K), mul(K, K2)), add(mul(K2, K), mul(K2, K2)))
    D, E = rmat(2, 2), rmat(2, 2)
    ok['det2'] &= det2(D) == det_leibniz(D) and det2(mul(D, E)) == det2(D) * det2(E)
    a, b, c = [tuple(Fr(rng.randint(-6, 6)) for _ in range(3)) for _ in range(3)]
    ok['triple'] &= dot(a, cross(b, c)) == det_leibniz([a, b, c]) == det_leibniz(T([list(a), list(b), list(c)]))
    gram = [[dot(u, w) for w in (a, b, c)] for u in (a, b, c)]
    ok['volume'] &= abs(dot(a, cross(b, c))) ** 2 == det_leibniz(gram)     # the volume squared is the Gram determinant
# AB != BA in general: one pair is enough to show it, and most random pairs don't commute
pairs = [(rmat(2, 2), rmat(2, 2)) for _ in range(50)]
ok['noncomm'] = mul(*pairs[0]) != mul(*reversed(pairs[0])) and sum(mul(x, y) != mul(y, x) for x, y in pairs) >= 45
ok['square'] &= any(mul(add(x, y), add(x, y)) != add(add(mul(x, x), scale(2, mul(x, y))), mul(y, y)) for x, y in pairs)
# Class 38 and 39 rows
NEW = ('zero', 'nocancel', 'inverse', 'inv2', 'solve', 'invprod', 'invinv', 'powers', 'exps', 'poly', 'tsum', 'tprod', 'tinv',
       'diag', 'tri', 'sym', 'aat', 'mt', 'lin_add', 'lin_mul', 'lin_zero', 'stdmat', 'rot', 'scale') + tuple(OPS)
ok.update({k: True for k in NEW})
def rinv(n):
    """a random invertible n x n matrix"""
    while True:
        X = rmat(n, n)
        if inv(X) is not None:
            return X
nonzero = lambda: Fr(rng.choice([v for v in range(-9, 10) if v]), rng.choice((1, 2, 3)))
reverse_differs = 0
for _ in range(150):
    m, n, p = rng.randint(1, 4), rng.randint(1, 4), rng.randint(1, 4)
    X, Y = rmat(m, n), rmat(m, n)
    k = nonzero()
    ok['zero'] &= add(X, zeros(m, n)) == X and sub(X, X) == zeros(m, n) and mul(X, zeros(n, p)) == zeros(m, p)
    # no cancellation: a singular A (its second row t times the first) and C = B + N, N's columns in A's null space
    a_, b_, t = Fr(rng.randint(1, 6)), Fr(rng.randint(-6, 6)), Fr(rng.randint(-4, 4))
    S, Bm = M([[a_, b_], [t * a_, t * b_]]), rmat(2, 2)
    N = mul(M([[-b_], [a_]]), M([[nonzero(), nonzero()]]))
    ok['nocancel'] &= det2(S) == 0 and inv(S) is None and N != zeros(2, 2) and mul(S, Bm) == mul(S, add(Bm, N)) and add(Bm, N) != Bm
    G, H = rinv(n), rinv(n)
    Bn, Cn = rmat(n, 2), rmat(n, 2)
    ok['nocancel'] &= mul(inv(G), mul(G, Bn)) == Bn and (mul(G, Bn) == mul(G, Cn)) == (Bn == Cn)     # an invertible A can be cancelled
    Gi = inv(G)
    ok['inverse'] &= mul(G, Gi) == eye(n) == mul(Gi, G)
    X2 = rmat(2, 2)
    if det2(X2) != 0:
        (a, b), (c, d) = X2
        ok['inv2'] &= inv(X2) == scale(1 / det2(X2), M([[d, -b], [-c, a]]))
    ok['inv2'] &= inv(M([[a_, b_], [t * a_, t * b_]])) is None                  # ad - bc = 0: no inverse
    bv, y = rmat(n, 1), rmat(n, 1)
    ok['solve'] &= mul(G, mul(Gi, bv)) == bv and mul(Gi, mul(G, y)) == y           # x = A^-1 b solves it, and any solution is A^-1 b
    ok['invprod'] &= inv(mul(G, H)) == mul(inv(H), Gi)
    reverse_differs += n >= 2 and mul(Gi, inv(H)) != inv(mul(G, H))
    ok['invinv'] &= inv(Gi) == G and inv(scale(k, G)) == scale(1 / k, Gi)
    ok['powers'] &= mpow(G, 0) == eye(n) and all(mul(mpow(G, e), mpow(G, -e)) == eye(n) and mpow(G, -e) == mpow(Gi, e) for e in (1, 2, 3))
    r, s = rng.randint(-3, 3), rng.randint(-3, 3)
    K = rmat(n, n)
    r0, s0 = abs(r), abs(s)
    ok['exps'] &= (mul(mpow(G, r), mpow(G, s)) == mpow(G, r + s) and mpow(mpow(G, r), s) == mpow(G, r * s)
                   and mul(mpow(K, r0), mpow(K, s0)) == mpow(K, r0 + s0) and mpow(mpow(K, r0), s0) == mpow(K, r0 * s0))
    coef = [Fr(rng.randint(-5, 5)) for _ in range(rng.randint(1, 4))]
    horner = zeros(n, n)
    for cf in reversed(coef):
        horner = add(mul(horner, K), scale(cf, eye(n)))
    ok['poly'] &= horner == [[sum(cf * mpow(K, e)[i][j] for e, cf in enumerate(coef)) for j in range(n)] for i in range(n)]
    ok['poly'] &= add(sub(mpow(K, 2), scale(2, K)), scale(3, eye(n))) == [[mpow(K, 2)[i][j] - 2 * K[i][j] + 3 * (i == j) for j in range(n)] for i in range(n)]
    ok['tsum'] &= T(add(X, Y)) == add(T(X), T(Y)) and T(sub(X, Y)) == sub(T(X), T(Y)) and T(scale(k, X)) == scale(k, T(X))
    P, Q = rmat(m, n), rmat(n, p)
    ok['tprod'] &= T(mul(P, Q)) == mul(T(Q), T(P))
    ok['tinv'] &= inv(T(G)) == T(Gi)
    dd = [nonzero() for _ in range(n)]
    ok['diag'] &= all(mpow(diag(*dd), e) == diag(*(v ** e for v in dd)) for e in range(-3, 5))
    U = [[rmat(1, 1)[0][0] if j >= i else Fr(0) for j in range(n)] for i in range(n)]
    ok['tri'] &= (inv(U) is not None) == all(U[i][i] != 0 for i in range(n)) and (inv(T(U)) is not None) == all(U[i][i] != 0 for i in range(n))
    Ssym = add(K, T(K))
    ok['sym'] &= T(Ssym) == Ssym and all(Ssym[i][j] == Ssym[j][i] for i in range(n) for j in range(n))
    ok['aat'] &= T(mul(X, T(X))) == mul(X, T(X)) and T(mul(T(X), X)) == mul(T(X), X)
    # linear transformations: T_A for a random m x n matrix A
    A_, u, v = rmat(m, n), rmat(n, 1), rmat(n, 1)
    ok['mt'] &= shape(mul(A_, u)) == (m, 1) and mul(A_, rmat(n + 1, 1)) is None
    ok['lin_add'] &= mul(A_, add(u, v)) == add(mul(A_, u), mul(A_, v))
    ok['lin_mul'] &= mul(A_, scale(k, u)) == scale(k, mul(A_, u))
    ok['lin_zero'] &= mul(A_, zeros(n, 1)) == zeros(m, 1)
    # the standard matrix: built from the images of e_1, ..., e_n as columns, it is A again, and [T]x = T(x)
    built = T([[row[0] for row in mul(A_, [[Fr(int(i == j))] for i in range(n)])] for j in range(n)])
    ok['stdmat'] &= built == A_ and mul(built, u) == mul(A_, u)
    ok['scale'] &= mul(scale(k, eye(2)), col(u[0][0], v[0][0])) == scale(k, col(u[0][0], v[0][0]))
    x, y = Fr(rng.randint(-9, 9)), Fr(rng.randint(-9, 9))
    for key, (f, Mx) in OPS.items():
        ok[key] &= mul(Mx, col(x, y)) == col(*f(x, y))
ok['invprod'] &= reverse_differs >= 50          # and A^-1 B^-1 is usually a different matrix
ok['tri'] &= inv(M([[3, 0, 0], [1, 0, 0], [4, 2, 5]])) is None
for key in ('refl_x', 'refl_y', 'refl_yx'):     # a reflection undone by itself, the line fixed
    ok[key] &= mul(OPS[key][1], OPS[key][1]) == eye(2)
ok['refl_yx'] &= mul(OPS['refl_yx'][1], col(3, 3)) == col(3, 3)
for key in ('proj_x', 'proj_y'):                # a projection repeated changes nothing, and what it drops is perpendicular to the axis
    Px = OPS[key][1]
    ok[key] &= mul(Px, Px) == Px and all(dot([a - b for a, b in zip((x, y), [r[0] for r in mul(Px, col(x, y))])], [r[0] for r in mul(Px, col(1, 1))]) == 0
                                         for x, y in pts)
ok['rot'] = ok_rot

# the Cayley–Hamilton theorem and determinants (g1e, g2, g2b): cofactor expansion against the definition, on random exact matrices
def minor(A, i, j):
    return det_leibniz([row[:j] + row[j + 1:] for k, row in enumerate(A) if k != i])
def cofac(A, i, j):
    return (-1) ** (i + j) * minor(A, i, j)
for key in ('ch', 'chinv', 'chrem', 'cof', 'signs', 'exprow', 'expcol', 'exp3', 'trid', 'dswap', 'drowk', 'dadd', 'dzero',
            'dprod', 'dT', 'dk', 'dinv', 'dinvert'):
    ok[key] = True
sum_differs = 0
for _ in range(120):
    A2 = rmat(2, 2); a_, b_, c_, d_ = A2[0][0], A2[0][1], A2[1][0], A2[1][1]
    phi = add(sub(mul(A2, A2), scale(a_ + d_, A2)), scale(a_ * d_ - b_ * c_, eye(2)))
    ok['ch'] &= phi == zeros(2, 2)
    if a_ * d_ - b_ * c_ != 0:
        ok['chinv'] &= scale(Fr(1) / (a_ * d_ - b_ * c_), sub(scale(a_ + d_, eye(2)), A2)) == inv(A2)
    # p(A) = r(A): p = q * phi + r for random q and r (r of degree < 2), so p(A) = r(A)
    q = [Fr(rng.randint(-4, 4)) for _ in range(rng.randint(1, 4))]; r0, r1 = Fr(rng.randint(-5, 5)), Fr(rng.randint(-5, 5))
    phic = [Fr(1), -(a_ + d_), a_ * d_ - b_ * c_]
    pc = [Fr(0)] * (len(q) + 2)
    for i_, qi in enumerate(q):
        for j_, fj in enumerate(phic):
            pc[i_ + j_] += qi * fj
    pc[-2] += r1; pc[-1] += r0
    pA = zeros(2, 2)
    for e, c in enumerate(reversed(pc)):
        pA = add(pA, scale(c, mpow(A2, e)))
    ok['chrem'] &= pA == add(scale(r1, A2), scale(r0, eye(2)))
    n = rng.randint(2, 5)
    A = rmat(n, n); B = rmat(n, n); d = det_leibniz(A)
    ok['cof'] &= all(cofac(A, i, j) == (-1) ** (i + j) * minor(A, i, j) for i in range(n) for j in range(n))
    ok['signs'] &= [['+' if (i + j) % 2 == 0 else '-' for j in range(3)] for i in range(3)] == [['+', '-', '+'], ['-', '+', '-'], ['+', '-', '+']]
    ok['exprow'] &= all(sum(A[i][j] * cofac(A, i, j) for j in range(n)) == d for i in range(n))
    ok['expcol'] &= all(sum(A[i][j] * cofac(A, i, j) for i in range(n)) == d for j in range(n))
    A3 = rmat(3, 3)
    ok['exp3'] &= sum(A3[0][j] * cofac(A3, 0, j) for j in range(3)) == det_leibniz(A3)
    U = [[A[i][j] if j >= i else Fr(0) for j in range(n)] for i in range(n)]
    ok['trid'] &= det_leibniz(U) == math.prod(U[i][i] for i in range(n)) == det_leibniz(T(U))
    i, j = rng.sample(range(n), 2); k = Fr(rng.randint(-9, 9), rng.choice((1, 2)))
    S = [row[:] for row in A]; S[i], S[j] = S[j], S[i]
    ok['dswap'] &= det_leibniz(S) == -d
    K = [row[:] for row in A]; K[i] = [k * v for v in K[i]]
    ok['drowk'] &= det_leibniz(K) == k * d
    Ad = [row[:] for row in A]; Ad[i] = [a + k * b for a, b in zip(Ad[i], Ad[j])]
    ok['dadd'] &= det_leibniz(Ad) == d and det_leibniz(T(Ad)) == d
    Z = [row[:] for row in A]; Z[i] = [k * v for v in Z[j]]
    Zc = T(Z); Zr = [row[:] for row in A]; Zr[i] = [Fr(0)] * n
    ok['dzero'] &= det_leibniz(Z) == 0 and det_leibniz(Zc) == 0 and det_leibniz(Zr) == 0
    ok['dprod'] &= det_leibniz(mul(A, B)) == d * det_leibniz(B)
    ok['dT'] &= det_leibniz(T(A)) == d
    ok['dk'] &= det_leibniz(scale(k, A)) == k ** n * d
    if d != 0:
        ok['dinv'] &= det_leibniz(inv(A)) == 1 / d
    ok['dinvert'] &= (inv(A) is None) == (d == 0) and inv(Zr) is None
    sum_differs += det_leibniz(add(A, B)) != d + det_leibniz(B)
ok['dsum'] = sum_differs >= 100
ok['dinvert'] &= inv(M([[1, 2], [2, 4]])) is None and det_leibniz(M([[1, 2], [2, 4]])) == 0
ROWS = {  # formula row (by its TeX) -> the check that covers it
    r'A=(a_{ij}),\quad i\text{: row},\ j\text{: column}': 'entry',
    r'A=B\iff a_{ij}=b_{ij}\ \text{for all }i,j': 'eq',
    r'(A\pm B)_{ij}=a_{ij}\pm b_{ij}': 'sum',
    r'(rA)_{ij}=r\,a_{ij}': 'scal',
    r'A-B=A+(-1)B': 'diff',
    r'A+B=B+A': 'comm',
    r'(A+B)+C=A+(B+C)': 'assoc',
    r'r(A+B)=rA+rB': 'dist1',
    r'(r+s)A=rA+sA': 'dist2',
    r'(A^T)_{ij}=a_{ji},\quad (A^T)^T=A': 'transpose',
    r'(m\times n)(n\times p)\to m\times p': 'defined',
    r'(AB)_{ij}=\sum_{k=1}^{n}a_{ik}b_{kj}': 'product',
    r'(AB)C=A(BC)': 'passoc',
    r'A(B+C)=AB+AC': 'pdist_l',
    r'(A+B)C=AC+BC': 'pdist_r',
    r'r(AB)=(rA)B=A(rB)': 'pscal',
    r'AI=IA=A': 'identity',
    r'AB\ne BA\ \text{in general}': 'noncomm',
    r'(A+B)^2=A^2+AB+BA+B^2': 'square',
    r'\begin{vmatrix}a&b\\c&d\end{vmatrix}=ad-bc': 'det2',
    r'\mathbf a\cdot(\mathbf b\times\mathbf c)=\begin{vmatrix}a_1&a_2&a_3\\b_1&b_2&b_3\\c_1&c_2&c_3\end{vmatrix}': 'triple',
    r'V=|\mathbf a\cdot(\mathbf b\times\mathbf c)|': 'volume',
    r'A+O=A,\quad A-A=O,\quad AO=O': 'zero',
    r'AB=AC\ \text{does not give}\ B=C': 'nocancel',
    r'AA^{-1}=A^{-1}A=I': 'inverse',
    r'\begin{pmatrix}a&b\\c&d\end{pmatrix}^{-1}=\frac{1}{ad-bc}\begin{pmatrix}d&-b\\-c&a\end{pmatrix}': 'inv2',
    r'A\mathbf x=\mathbf b\iff\mathbf x=A^{-1}\mathbf b': 'solve',
    r'(AB)^{-1}=B^{-1}A^{-1}': 'invprod',
    r'(A^{-1})^{-1}=A,\quad (kA)^{-1}=\frac{1}{k}A^{-1}': 'invinv',
    r'A^0=I,\quad A^{-n}=(A^{-1})^n': 'powers',
    r'A^rA^s=A^{r+s},\quad (A^r)^s=A^{rs}': 'exps',
    r'p(A)=a_0I+a_1A+\dots+a_mA^m': 'poly',
    r'(A\pm B)^T=A^T\pm B^T,\quad (kA)^T=kA^T': 'tsum',
    r'(AB)^T=B^TA^T': 'tprod',
    r'(A^T)^{-1}=(A^{-1})^T': 'tinv',
    r'D^k=\operatorname{diag}(d_1^k,\dots,d_n^k)': 'diag',
    r'\text{invertible}\iff\text{no }0\text{ on the diagonal}': 'tri',
    r'A^T=A,\quad a_{ij}=a_{ji}': 'sym',
    r'(AA^T)^T=AA^T,\quad (A^TA)^T=A^TA': 'aat',
    r'T_A(\mathbf x)=A\mathbf x,\quad T_A:\mathbb{R}^n\to\mathbb{R}^m': 'mt',
    r'T(\mathbf u+\mathbf v)=T(\mathbf u)+T(\mathbf v)': 'lin_add',
    r'T(k\mathbf u)=kT(\mathbf u)': 'lin_mul',
    r'T(\mathbf 0)=\mathbf 0': 'lin_zero',
    r'[T]=\big(\,T(\mathbf e_1)\mid\cdots\mid T(\mathbf e_n)\,\big)': 'stdmat',
    r'R_\theta=\begin{pmatrix}\cos\theta&-\sin\theta\\\sin\theta&\cos\theta\end{pmatrix}': 'rot',
    r'kI=\begin{pmatrix}k&0\\0&k\end{pmatrix}': 'scale',
}
ROWS.update({tex(Mx): key for key, (f, Mx) in OPS.items()})
ROWS.update({
    r'A^2-(a+d)A+(ad-bc)I=O': 'ch',
    r'A^{-1}=\frac{1}{ad-bc}\big((a+d)I-A\big)': 'chinv',
    r'p(x)=q(x)\varphi(x)+r(x)\ \Rightarrow\ p(A)=r(A)': 'chrem',
    r'C_{ij}=(-1)^{i+j}M_{ij}': 'cof',
    r'\begin{pmatrix}+&-&+\\-&+&-\\+&-&+\end{pmatrix}': 'signs',
    r'|A|=\sum_{j=1}^{n}a_{ij}C_{ij}': 'exprow',
    r'|A|=\sum_{i=1}^{n}a_{ij}C_{ij}': 'expcol',
    r'|A|=a_{11}C_{11}+a_{12}C_{12}+a_{13}C_{13}': 'exp3',
    r'|A|=a_{11}a_{22}\cdots a_{nn}': 'trid',
    r"|A'|=-|A|": 'dswap',
    r"|A'|=k|A|": 'drowk',
    r"|A'|=|A|": 'dadd',
    r'|A|=0': 'dzero',
    r'|AB|=|A||B|': 'dprod',
    r'|A^T|=|A|': 'dT',
    r'|kA|=k^n|A|': 'dk',
    r'|A^{-1}|=\frac{1}{|A|}': 'dinv',
    r'A^{-1}\ \text{exists}\iff|A|\ne0': 'dinvert',
    r'|A+B|\ne|A|+|B|\ \text{in general}': 'dsum',
})
# ================= FORMULAS of Parts 2, 3, 4, 6, 7 and 8 (14 Dec 2026), on random exact matrices =================
class Z:
    """an exact complex number with rational parts"""
    __slots__ = ('re', 'im')
    def __init__(self, re=0, im=0):
        self.re, self.im = Fr(re), Fr(im)
    def __add__(a, b):
        b = zc(b); return Z(a.re + b.re, a.im + b.im)
    __radd__ = __add__
    def __sub__(a, b):
        b = zc(b); return Z(a.re - b.re, a.im - b.im)
    def __rsub__(a, b):
        return zc(b) - a
    def __mul__(a, b):
        b = zc(b); return Z(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re)
    __rmul__ = __mul__
    def __neg__(a):
        return Z(-a.re, -a.im)
    def __truediv__(a, b):
        b = zc(b); d = b.re * b.re + b.im * b.im
        return a * Z(b.re / d, -b.im / d)
    def conj(a):
        return Z(a.re, -a.im)
    def abs2(a):
        return a.re * a.re + a.im * a.im
    def __eq__(a, b):
        b = zc(b); return a.re == b.re and a.im == b.im
    def __ne__(a, b):
        return not a == b
    def __hash__(a):
        return hash((a.re, a.im))
def zc(x):
    if isinstance(x, Z):
        return x
    if isinstance(x, complex):
        return Z(Fr(x.real), Fr(x.imag))
    return Z(x, 0)
def zH(A):
    return [[zc(A[i][j]).conj() for i in range(len(A))] for j in range(len(A[0]))]
def zmul(A, B):
    if len(A[0]) != len(B):
        return None
    return [[sum((zc(A[i][k]) * zc(B[k][j]) for k in range(len(B))), Z()) for j in range(len(B[0]))] for i in range(len(A))]
def zeye(n):
    return [[Z(int(i == j)) for j in range(n)] for i in range(n)]
def zadd(A, B):
    return [[zc(a) + zc(b) for a, b in zip(ra, rb)] for ra, rb in zip(A, B)]
def zscale(k, A):
    return [[zc(k) * zc(a) for a in row] for row in A]
def zeq(A, B):
    return shape(A) == shape(B) and all(zc(a) == zc(b) for ra, rb in zip(A, B) for a, b in zip(ra, rb))
def zdet(A):
    n, total = len(A), Z()
    for p in itertools.permutations(range(n)):
        term = Z((-1) ** sum(1 for i in range(n) for j in range(i + 1, n) if p[i] > p[j]))
        for i in range(n):
            term = term * zc(A[i][p[i]])
        total = total + term
    return total
def zinv(A):
    n = len(A)
    W = [[zc(v) for v in row] + [Z(int(i == j)) for j in range(n)] for i, row in enumerate(A)]
    for c in range(n):
        p = next((r for r in range(c, n) if W[r][c] != 0), None)
        if p is None:
            return None
        W[c], W[p] = W[p], W[c]
        piv = W[c][c]
        W[c] = [v / piv for v in W[c]]
        for r in range(n):
            if r != c and W[r][c] != 0:
                f = W[r][c]
                W[r] = [a - f * b for a, b in zip(W[r], W[c])]
    return [row[n:] for row in W]
def zrnd():
    return Z(Fr(rng.randint(-6, 6), rng.choice((1, 1, 2))), Fr(rng.randint(-6, 6), rng.choice((1, 1, 3))))
def zrmat(m, n):
    return [[zrnd() for _ in range(n)] for _ in range(m)]
def cof(A, i, j):
    """the cofactor (-1)^(i+j) M_ij, from the definition of the determinant (0-based i, j)"""
    return (-1) ** (i + j) * det_leibniz([[A[r][c] for c in range(len(A)) if c != j] for r in range(len(A)) if r != i])
def adj(A):
    """the adjugate: the cofactors, transposed"""
    return [[cof(A, j, i) for j in range(len(A))] for i in range(len(A))]
def gauss_jordan(A):
    """(A | I) row reduced to (I | X), or None when no pivot is left in a column (a zero row on the left)"""
    n = len(A)
    W = [[Fr(v) for v in row] + eye(n)[i] for i, row in enumerate(A)]
    for c in range(n):
        p = next((r for r in range(c, n) if W[r][c] != 0), None)
        if p is None:
            return None
        W[c], W[p] = W[p], W[c]
        W[c] = [v / W[c][c] for v in W[c]]
        for r in range(n):
            if r != c:
                W[r] = [a - W[r][c] * b for a, b in zip(W[r], W[c])]
    return [row[n:] for row in W]
def blocks(TL, TR, BL, BR):
    return [a + b for a, b in zip(TL, TR)] + [a + b for a, b in zip(BL, BR)]
def rref(Mx):
    """the reduced row echelon form by the three row operations, and its pivot columns"""
    W = [[Fr(v) for v in row] for row in Mx]
    m, n = len(W), len(W[0])
    piv, r = [], 0
    for c in range(n):
        p = next((i for i in range(r, m) if W[i][c] != 0), None)
        if p is None:
            continue
        W[r], W[p] = W[p], W[r]
        W[r] = [v / W[r][c] for v in W[r]]
        for i in range(m):
            if i != r and W[i][c] != 0:
                W[i] = [a - W[i][c] * b for a, b in zip(W[i], W[r])]
        piv.append(c)
        r += 1
        if r == m:
            break
    return W, piv
def rank(Mx):
    return len(rref(Mx)[1])
def solve_sys(A, b):
    """the roots of Ax = b from the reduced row echelon form: (a root, the directions of the free unknowns), or None"""
    n = len(A[0])
    W, piv = rref([list(row) + [bb] for row, bb in zip(A, b)])
    if n in piv:                     # a row (0 … 0 | 1)
        return None
    x0 = [Fr(0)] * n
    for r, c in enumerate(piv):
        x0[c] = W[r][n]
    dirs = []
    for f in (c for c in range(n) if c not in piv):
        d = [Fr(0)] * n
        d[f] = Fr(1)
        for r, c in enumerate(piv):
            d[c] = -W[r][f]
        dirs.append(d)
    return x0, dirs
def Av(A, x):
    return [sum(Fr(A[i][j]) * x[j] for j in range(len(x))) for i in range(len(A))]
def ldu(A):
    """Gaussian elimination without row swaps: (L, D, U) with 1s on the diagonals of L and U, or None for a 0 pivot"""
    n = len(A)
    W = [[Fr(v) for v in row] for row in A]
    L = eye(n)
    for c in range(n):
        if W[c][c] == 0:
            return None
        for r in range(c + 1, n):
            l = W[r][c] / W[c][c]
            L[r][c] = l
            W[r] = [a - l * b for a, b in zip(W[r], W[c])]
    return L, diag(*[W[i][i] for i in range(n)]), [[W[i][j] / W[i][i] for j in range(n)] for i in range(n)]
okN = {k: True for k in ('conj', 'hconj', 'hrules', 'hmult', 'herm', 'alwaysherm', 'orth', 'unitary', 'hdets', 'keeplen',
                         'alien', 'blocktri', 'blocktrick', 'vander3', 'adj', 'invadj', 'aadj', 'gj', 'mateq',
                         'lincomb', 'twopoint', 'preimage', 'rot120', 'rotinv', 'compose',
                         'sysform', 'rankuniq', 'rankindet', 'ranknone', 'sqsys', 'diaginv', 'ldu', 'ldudet', 'ldl', 'lduinv', 'linv3', 'uinv3')}
for _ in range(100):
    z = zrnd()
    okN['conj'] &= z.conj() == Z(z.re, -z.im) and z * z.conj() == Z(z.abs2(), 0)
for _ in range(60):
    m, n, q = rng.randint(1, 3), rng.randint(1, 3), rng.randint(1, 3)
    A, B, C, k = zrmat(m, n), zrmat(m, n), zrmat(n, q), zrnd()
    As = zH(A)
    okN['hconj'] &= shape(As) == (n, m) and all(As[i][j] == A[j][i].conj() for i in range(n) for j in range(m))
    okN['hrules'] &= zeq(zH(As), A) and zeq(zH(zadd(A, B)), zadd(As, zH(B)))
    okN['hmult'] &= zeq(zH(zscale(k, A)), zscale(k.conj(), As)) and zeq(zH(zmul(A, C)), zmul(zH(C), As))
    G = zmul(As, A)
    okN['alwaysherm'] &= zeq(zH(G), G) and all(G[i][i].im == 0 and G[i][i].re >= 0 for i in range(n))
    S = zrmat(n, n)
    okN['hdets'] &= zdet(zH(S)) == zdet(S).conj()
    H = zadd(S, zH(S))
    okN['herm'] &= zeq(zH(H), H) and all(H[i][i].im == 0 for i in range(n)) and all(H[j][i] == H[i][j].conj() for i in range(n) for j in range(n)) \
        and zdet(H).im == 0
# rational orthogonal matrices, from skew-symmetric S: Q = (I - S)(I + S)^-1 (the Cayley transform)
for _ in range(40):
    n = rng.randint(2, 4)
    S = zeros(n, n)
    for i in range(n):
        for j in range(i + 1, n):
            v = Fr(rng.randint(-5, 5), rng.choice((1, 2, 3)))
            S[i][j], S[j][i] = v, -v
    Q = mul(sub(eye(n), S), inv(add(eye(n), S)))
    x = rmat(n, 1)
    okN['orth'] &= mul(T(Q), Q) == eye(n) == mul(Q, T(Q)) and inv(Q) == T(Q)
    okN['keeplen'] &= sum(v[0] ** 2 for v in mul(Q, x)) == sum(v[0] ** 2 for v in x)
    okN['hdets'] &= det_leibniz(Q) in (1, -1) and det_leibniz(mul(Q, diag(*([-1] + [1] * (n - 1))))) == -det_leibniz(Q)
okN['orth'] &= mul(T(M([[1, 1], [0, 1]])), M([[1, 1], [0, 1]])) != eye(2)
# unitary matrices, from skew-Hermitian S, the same way
for _ in range(30):
    n = rng.randint(2, 3)
    S = [[Z() for _ in range(n)] for _ in range(n)]
    for i in range(n):
        S[i][i] = Z(0, Fr(rng.randint(-4, 4), rng.choice((1, 2))))
        for j in range(i + 1, n):
            v = zrnd()
            S[i][j], S[j][i] = v, -v.conj()
    U = zmul(zadd(zeye(n), zscale(-1, S)), zinv(zadd(zeye(n), S)))
    okN['unitary'] &= zeq(zmul(zH(U), U), zeye(n)) and zeq(zinv(U), zH(U))
    okN['hdets'] &= zdet(U).abs2() == 1
okN['unitary'] &= not zeq(zmul(zH([[1, 1], [0, 1]]), [[1, 1], [0, 1]]), zeye(2)) and zdet([[1, 1], [0, 1]]) == 1
for _ in range(60):
    n = rng.randint(2, 4)
    A = rmat(n, n)
    d, Ad = det_leibniz(A), adj(A)
    okN['alien'] &= all(sum(A[k][j] * cof(A, i, j) for j in range(n)) == (d if k == i else 0) for i in range(n) for k in range(n))
    okN['adj'] &= all(Ad[i][j] == cof(A, j, i) for i in range(n) for j in range(n))
    okN['aadj'] &= mul(A, Ad) == scale(d, eye(n)) == mul(Ad, A)
    if d != 0:
        okN['invadj'] &= inv(A) == scale(1 / d, Ad)
    X = gauss_jordan(A)
    okN['gj'] &= (X is None) == (d == 0) and (X is None or mul(A, X) == eye(n) == mul(X, A))
    Sg = [row[:] for row in A]
    Sg[-1] = [2 * v for v in A[0]]
    okN['gj'] &= gauss_jordan(Sg) is None and det_leibniz(Sg) == 0
    okN['aadj'] &= mul(Sg, adj(Sg)) == zeros(n, n)
for _ in range(40):
    p, q = rng.randint(1, 3), rng.randint(1, 3)
    A, D, B, C = rmat(p, p), rmat(q, q), rmat(p, q), rmat(q, p)
    okN['blocktri'] &= det_leibniz(blocks(A, B, zeros(q, p), D)) == det_leibniz(A) * det_leibniz(D) == det_leibniz(blocks(A, zeros(p, q), C, D))
    E, F = rmat(p, p), rmat(p, p)
    okN['blocktrick'] &= det_leibniz(blocks(E, F, F, E)) == det_leibniz(add(E, F)) * det_leibniz(sub(E, F))
    a, b, c = (Fr(rng.randint(-9, 9), rng.choice((1, 2))) for _ in range(3))
    okN['vander3'] &= det_leibniz([[1, a, a * a], [1, b, b * b], [1, c, c * c]]) == (b - a) * (c - a) * (c - b)
E, F, G = rmat(2, 2), rmat(2, 2), rmat(2, 2)
okN['blocktrick'] &= det_leibniz(blocks(E, F, G, E)) != det_leibniz(add(E, F)) * det_leibniz(sub(E, F))     # A B over C A is not it
for _ in range(40):
    n = rng.randint(2, 3)
    A = rmat(n, n)
    if inv(A) is None:
        continue
    B = rmat(n, n)
    okN['mateq'] &= mul(A, mul(inv(A), B)) == B and mul(mul(B, inv(A)), A) == B
    u, v = rmat(n, 1), rmat(n, 1)
    k1, k2 = Fr(rng.randint(-5, 5)), Fr(rng.randint(-5, 5), 2)
    okN['lincomb'] &= mul(A, add(scale(k1, u), scale(k2, v))) == add(scale(k1, mul(A, u)), scale(k2, mul(A, v)))
    Mp = rmat(n, n)
    if inv(Mp) is not None:
        Mq = mul(A, Mp)              # the images of the columns of Mp
        okN['twopoint'] &= mul(Mq, inv(Mp)) == A
    Sp = rmat(n, 1)
    okN['preimage'] &= mul(A, mul(inv(A), Sp)) == Sp
    F, G = rmat(n, rng.randint(1, 3)), rmat(rng.randint(1, 3), n)
    x = rmat(len(F[0]), 1)
    okN['compose'] &= mul(G, mul(F, x)) == mul(mul(G, F), x)
    Ar = rmat(rng.randint(1, 4), n)
    xs = [v[0] for v in rmat(n, 1)]
    okN['sysform'] &= [r[0] for r in mul(Ar, col(*xs))] == Av(Ar, xs)
okN['mateq'] &= any(inv(A) is not None and mul(inv(A), B) != mul(B, inv(A)) for A, B in ((rmat(2, 2), rmat(2, 2)) for _ in range(5)))
th = 2 * math.pi / 3
okN['rot120'] = all(math.isclose(a, b, abs_tol=1e-12) for a, b in zip((math.cos(th), -math.sin(th), math.sin(th), math.cos(th)),
                                                                      (-0.5, -math.sqrt(3) / 2, math.sqrt(3) / 2, -0.5)))
for _ in range(30):
    t = rng.uniform(-7, 7)
    Rt = [[math.cos(t), -math.sin(t)], [math.sin(t), math.cos(t)]]
    Rm = [[math.cos(-t), -math.sin(-t)], [math.sin(-t), math.cos(-t)]]
    okN['rotinv'] &= all(math.isclose(sum(Rt[i][k] * Rm[k][j] for k in range(2)), float(i == j), abs_tol=1e-12) for i in range(2) for j in range(2)) \
        and all(math.isclose(Rm[i][j], Rt[j][i], abs_tol=1e-12) for i in range(2) for j in range(2))
for _ in range(120):
    m, n = rng.randint(1, 4), rng.randint(1, 4)
    r = rng.randint(1, min(m, n))
    A = mul(rmat(m, r), rmat(r, n))                  # rank at most r
    b = Av(A, [v[0] for v in rmat(n, 1)]) if rng.random() < 0.5 else [v[0] for v in rmat(m, 1)]
    rA, rAb, sol = rank(A), rank([row + [bb] for row, bb in zip(A, b)]), solve_sys(A, b)
    okN['rankuniq'] &= (rA == rAb == n) == (sol is not None and not sol[1]) and rA <= min(m, n)
    okN['rankindet'] &= (rA == rAb < n) == (sol is not None and len(sol[1]) == n - rA > 0)
    okN['ranknone'] &= (rA < rAb) == (sol is None)
    if sol is not None:          # every root found solves the system, whatever the parameters
        x0, dirs = sol
        for _ in range(3):
            ts = [Fr(rng.randint(-5, 5)) for _ in dirs]
            okN['rankindet'] &= Av(A, [x0[j] + sum(t * d[j] for t, d in zip(ts, dirs)) for j in range(n)]) == b
    if m == n:
        okN['sqsys'] &= (det_leibniz(A) != 0) == (rA == n)
for _ in range(30):
    n = rng.randint(1, 4)
    A = rmat(n, n)
    okN['sqsys'] &= (det_leibniz(A) != 0) == (rank(A) == n)
for _ in range(60):
    n = rng.randint(2, 4)
    A = rmat(n, n)
    f = ldu(A)
    d = [Fr(rng.choice((-1, 1)) * rng.randint(1, 9), rng.randint(1, 3)) for _ in range(n)]
    okN['diaginv'] &= inv(diag(*d)) == diag(*[1 / x for x in d])
    l21, l31, l32, u12, u13, u23 = (Fr(rng.randint(-9, 9), rng.choice((1, 2))) for _ in range(6))
    okN['linv3'] &= inv(M([[1, 0, 0], [l21, 1, 0], [l31, l32, 1]])) == M([[1, 0, 0], [-l21, 1, 0], [l21 * l32 - l31, -l32, 1]])
    okN['uinv3'] &= inv(M([[1, u12, u13], [0, 1, u23], [0, 0, 1]])) == M([[1, -u12, u12 * u23 - u13], [0, 1, -u23], [0, 0, 1]])
    if f is None:
        continue
    L, D, U = f
    okN['ldu'] &= all(L[i][j] == (1 if i == j else 0) for i in range(n) for j in range(i, n)) \
        and all(U[i][j] == (1 if i == j else 0) for i in range(n) for j in range(i + 1)) and mul(mul(L, D), U) == A
    okN['ldudet'] &= det_leibniz(A) == math.prod(D[i][i] for i in range(n))
    if det_leibniz(A) != 0:
        okN['lduinv'] &= inv(A) == mul(mul(inv(U), inv(D)), inv(L))
    g = ldu(add(A, T(A)))
    if g is not None:
        okN['ldl'] &= g[2] == T(g[0]) and mul(mul(g[0], g[1]), T(g[0])) == add(A, T(A))
okN['ldu'] &= ldu(M([[0, 1], [1, 0]])) is None          # a 0 pivot: no LDU without a swap
ok.update(okN)
ROWS.update({
    r'\overline{a+bi}=a-bi,\quad z\bar z=|z|^2': 'conj',
    r'A^*=\bar A^{\,T},\quad (A^*)_{ij}=\overline{a_{ji}}': 'hconj',
    r'(A^*)^*=A,\quad (A+B)^*=A^*+B^*': 'hrules',
    r'(kA)^*=\bar k\,A^*,\quad (AB)^*=B^*A^*': 'hmult',
    r'A^*=A,\quad a_{ji}=\overline{a_{ij}}': 'herm',
    r'(A^*A)^*=A^*A': 'alwaysherm',
    r'Q^TQ=I,\quad Q^{-1}=Q^T': 'orth',
    r'U^*U=I,\quad U^{-1}=U^*': 'unitary',
    r'|A^*|=\overline{|A|},\quad |Q|=\pm1,\quad |\det U|=1': 'hdets',
    r'|Q\mathbf x|=|\mathbf x|': 'keeplen',
    r'\sum_{j=1}^{n}a_{kj}C_{ij}=0\quad(k\ne i)': 'alien',
    r'\begin{vmatrix}A&B\\O&D\end{vmatrix}=|A||D|': 'blocktri',
    r'\begin{vmatrix}A&B\\B&A\end{vmatrix}=|A+B|\,|A-B|': 'blocktrick',
    r'\begin{vmatrix}1&a&a^2\\1&b&b^2\\1&c&c^2\end{vmatrix}=(b-a)(c-a)(c-b)': 'vander3',
    r'(\operatorname{adj}A)_{ij}=C_{ji}': 'adj',
    r'A^{-1}=\frac{1}{|A|}\operatorname{adj}A': 'invadj',
    r'A\operatorname{adj}A=|A|I': 'aadj',
    r'(A\mid I)\longrightarrow(I\mid A^{-1})': 'gj',
    r'AX=B\iff X=A^{-1}B,\quad XA=B\iff X=BA^{-1}': 'mateq',
    r'T(k_1\mathbf u+k_2\mathbf v)=k_1T(\mathbf u)+k_2T(\mathbf v)': 'lincomb',
    r"A=(\mathrm P'\ \mathrm Q')(\mathrm P\ \mathrm Q)^{-1}": 'twopoint',
    r"\mathrm S=A^{-1}\mathrm S'": 'preimage',
    r'R_{120^\circ}=\frac{1}{2}\begin{pmatrix}-1&-\sqrt3\\\sqrt3&-1\end{pmatrix}': 'rot120',
    r'R_\theta^{-1}=R_{-\theta}=R_\theta^T': 'rotinv',
    r'[g\circ f]=[g]\,[f]': 'compose',
    r'A\mathbf x=\mathbf b,\quad (A\mid\mathbf b)': 'sysform',
    r'\operatorname{rank}A=\operatorname{rank}(A\mid\mathbf b)=n': 'rankuniq',
    r'\operatorname{rank}A=\operatorname{rank}(A\mid\mathbf b)<n': 'rankindet',
    r'\operatorname{rank}A<\operatorname{rank}(A\mid\mathbf b)': 'ranknone',
    r'\text{unique roots}\iff|A|\ne0': 'sqsys',
    r'D^{-1}=\operatorname{diag}\big(\tfrac{1}{d_1},\dots,\tfrac{1}{d_n}\big)': 'diaginv',
    r'A=LDU': 'ldu',
    r'|A|=d_1d_2\cdots d_n': 'ldudet',
    r'A=LDL^T': 'ldl',
    r'A^{-1}=U^{-1}D^{-1}L^{-1}': 'lduinv',
    r'\begin{aligned}&\begin{pmatrix}1&0&0\\l_{21}&1&0\\l_{31}&l_{32}&1\end{pmatrix}^{-1}\\&=\begin{pmatrix}1&0&0\\-l_{21}&1&0\\l_{21}l_{32}-l_{31}&-l_{32}&1\end{pmatrix}\end{aligned}': 'linv3',
    r'\begin{aligned}&\begin{pmatrix}1&u_{12}&u_{13}\\0&1&u_{23}\\0&0&1\end{pmatrix}^{-1}\\&=\begin{pmatrix}1&-u_{12}&u_{12}u_{23}-u_{13}\\0&1&-u_{23}\\0&0&1\end{pmatrix}\end{aligned}': 'uinv3',
})
# ---- the rows added on 18 Dec 2026, from the class posts of Classes 36–51, on random exact matrices ----
def tr(A):
    return sum(A[i][i] for i in range(len(A)))
def rmatx(m, n, lo=-5, hi=5):
    return M([[random.randint(lo, hi) for _ in range(n)] for _ in range(m)])
def det_cof(A):
    """a determinant by cofactor expansion along row 1, recursively (independent of the definition by permutations)"""
    if len(A) == 1:
        return A[0][0]
    return sum((-1) ** j * A[0][j] * det_cof([r[:j] + r[j + 1:] for r in A[1:]]) for j in range(len(A)))
def inversions(p):
    return sum(1 for i in range(len(p)) for j in range(i + 1, len(p)) if p[i] > p[j])
def cycles(p):
    seen, c = set(), 0
    for i in range(len(p)):
        if i not in seen:
            c += 1
            j = i
            while j not in seen:
                seen.add(j)
                j = p[j]
    return c
def sarrus(A):
    return (A[0][0] * A[1][1] * A[2][2] + A[0][1] * A[1][2] * A[2][0] + A[0][2] * A[1][0] * A[2][1]
            - A[0][2] * A[1][1] * A[2][0] - A[0][0] * A[1][2] * A[2][1] - A[0][1] * A[1][0] * A[2][2])
def elem_inverse(A):
    """Gauss-Jordan as a product of elementary matrices: (E_k ... E_1, [E_1, ..., E_k]), or (None, …) if singular"""
    n = len(A)
    W, Es = [row[:] for row in A], []
    for c in range(n):
        p = next((r for r in range(c, n) if W[r][c] != 0), None)
        if p is None:
            return None, Es
        if p != c:
            E = eye(n); E[c], E[p] = E[p], E[c]; Es.append(E); W = mul(E, W)
        if W[c][c] != 1:
            E = eye(n); E[c][c] = 1 / W[c][c]; Es.append(E); W = mul(E, W)
        for r in range(n):
            if r != c and W[r][c] != 0:
                E = eye(n); E[r][c] = -W[r][c]; Es.append(E); W = mul(E, W)
    Pr = eye(n)
    for E in Es:
        Pr = mul(E, Pr)
    return Pr, Es
def col_inverse(A):
    """A written above I, reduced by column operations until the top is I: (top, bottom), or None if singular"""
    n = len(A)
    W = [row[:] for row in A] + eye(n)
    for c in range(n):
        p = next((j for j in range(c, n) if W[c][j] != 0), None)
        if p is None:
            return None
        for row in W:
            row[c], row[p] = row[p], row[c]
        pv = W[c][c]
        for row in W:
            row[c] = row[c] / pv
        for j in range(n):
            if j != c and W[c][j] != 0:
                f = W[c][j]
                for row in W:
                    row[j] = row[j] - f * row[c]
    return W[:n], W[n:]
X18 = ('zero', 'trdef', 'trlin', 'trab', 'inner', 'outer', 'sqsum', 'zprod', 'pow', 'alt', 'symalt', 'leib', 'nterms', 'sgn',
       'sarrus', 'cofmat', 'elem', 'colops', 'sqzero', 'rotscale', 'rotadd', 'cramer', 'homog', 'dof')
ok.update({'x18_' + k: True for k in X18})
seen18 = {'trab': 0, 'sqsum': 0, 'sarrus4': 0}
for _ in range(150):
    n = random.randint(2, 4)
    A, B = rmatx(n, n), rmatx(n, n)
    k = Fr(random.randint(-4, 4), random.randint(1, 3))
    Zm = zeros(n, n)
    ok['x18_zero'] &= add(A, Zm) == A and mul(A, Zm) == Zm and mul(Zm, A) == Zm
    e = [col(*[int(i == j) for i in range(n)]) for j in range(n)]
    ok['x18_trdef'] &= tr(A) == sum(mul(T(e[j]), mul(A, e[j]))[0][0] for j in range(n))
    ok['x18_trlin'] &= tr(add(A, B)) == tr(A) + tr(B) and tr(scale(k, A)) == k * tr(A) and tr(T(A)) == tr(A)
    m = random.randint(1, 4)
    Pm, Qm = rmatx(n, m), rmatx(m, n)
    ok['x18_trab'] &= tr(mul(Pm, Qm)) == tr(mul(Qm, Pm))
    seen18['trab'] += mul(A, B) != mul(B, A) and tr(mul(A, B)) == tr(mul(B, A))
    u, v = rmatx(n, 1), rmatx(n, 1)
    ok['x18_inner'] &= mul(T(u), v)[0][0] == sum(u[i][0] * v[i][0] for i in range(n))
    ok['x18_outer'] &= (all(mul(u, T(v))[i][j] == u[i][0] * v[j][0] for i in range(n) for j in range(n))
                        and tr(mul(u, T(v))) == mul(T(u), v)[0][0])
    S2 = mul(add(A, B), add(A, B))
    ok['x18_sqsum'] &= S2 == add(add(mul(A, A), mul(A, B)), add(mul(B, A), mul(B, B)))
    seen18['sqsum'] += S2 != add(add(mul(A, A), scale(2, mul(A, B))), mul(B, B))
    r_, s_ = random.randint(0, 4), random.randint(0, 3)
    ok['x18_pow'] &= mul(mpow(A, r_), mpow(A, s_)) == mpow(A, r_ + s_) and mpow(mpow(A, r_), s_) == mpow(A, r_ * s_)
    Km, Sm = scale(Fr(1, 2), sub(A, T(A))), scale(Fr(1, 2), add(A, T(A)))
    ok['x18_alt'] &= T(Km) == scale(-1, Km) and all(Km[i][i] == 0 for i in range(n))
    ok['x18_symalt'] &= T(Sm) == Sm and add(Sm, Km) == A
ok['x18_trab'] &= seen18['trab'] > 50     # it holds when AB != BA too
ok['x18_sqsum'] &= seen18['sqsum'] > 50   # and A^2 + 2AB + B^2 is usually not (A + B)^2
ok['x18_zprod'] = (mul(M([[1, 1], [1, 1]]), M([[1, -1], [-1, 1]])) == zeros(2, 2) and mpow(M([[0, 1], [0, 0]]), 2) == zeros(2, 2))
for _ in range(60):
    n = random.randint(2, 5)
    A = rmatx(n, n)
    ok['x18_leib'] &= det_leibniz(A) == det_cof(A)
ok['x18_nterms'] = ([math.factorial(n) for n in range(2, 6)] == [2, 6, 24, 120]
                    and all(len(list(itertools.permutations(range(n)))) == math.factorial(n) for n in range(1, 7)))
ok['x18_sgn'] = all((-1) ** inversions(p) == (-1) ** (len(p) - cycles(p)) for n in range(1, 7) for p in itertools.permutations(range(n)))
for _ in range(80):
    A = rmatx(3, 3)
    ok['x18_sarrus'] &= sarrus(A) == det_leibniz(A)
    B4 = rmatx(4, 4)
    d4 = (sum(math.prod(B4[i][(i + c) % 4] for i in range(4)) for c in range(4))
          - sum(math.prod(B4[i][(c - i) % 4] for i in range(4)) for c in range(4)))
    seen18['sarrus4'] += d4 != det_leibniz(B4)
ok['x18_sarrus'] &= seen18['sarrus4'] > 60   # the same diagonals on a 4x4 give a wrong answer
for _ in range(40):
    n = random.randint(2, 4)
    A = rmatx(n, n)
    d = det_leibniz(A)
    if d == 0:
        continue
    Ct = [[cofac(A, i, j) for j in range(n)] for i in range(n)]
    ok['x18_cofmat'] &= inv(A) == scale(1 / d, T(Ct))
    Pr, Es = elem_inverse(A)
    # each factor is invertible, with the determinant of its kind: a swap -1, an elimination 1, a row times k k
    kinds = [det_leibniz(E) == -1 or det_leibniz(E) == 1 or sum(E[i][j] != eye(n)[i][j] for i in range(n) for j in range(n)) == 1 for E in Es]
    ok['x18_elem'] &= Pr == inv(A) and all(mul(E, inv(E)) == eye(n) for E in Es) and all(kinds)
    top, bottom = col_inverse(A)
    ok['x18_colops'] &= top == eye(n) and bottom == inv(A)
for _ in range(10):
    a_, b_, c_, d_ = (Fr(random.randint(-6, 6)) for _ in range(4))
    ok['x18_cofmat'] &= [[cofac([[a_, b_], [c_, d_]], i, j) for j in range(2)] for i in range(2)] == [[d_, -c_], [-b_, a_]]
ok['x18_sqzero'] = all((mpow(M([[a, b], [c, d]]), 2) == zeros(2, 2)) == (a + d == 0 and a * d - b * c == 0)
                       for a, b, c, d in itertools.product(range(-3, 4), repeat=4))
def rotf(t):
    return [[math.cos(t), -math.sin(t)], [math.sin(t), math.cos(t)]]
def fmul2(A, B):
    return [[sum(A[i][k] * B[k][j] for k in range(2)) for j in range(2)] for i in range(2)]
for _ in range(50):
    a, b = random.uniform(-5, 5), random.uniform(-5, 5)
    r, th = math.hypot(a, b), math.atan2(b, a)
    ok['x18_rotscale'] &= all(abs(x - r * y) < 1e-12 for x, y in zip((a, -b, b, a), (math.cos(th), -math.sin(th), math.sin(th), math.cos(th))))
    al, be, nn = random.uniform(-7, 7), random.uniform(-7, 7), random.randint(1, 9)
    Pp, Qp = fmul2(rotf(al), rotf(be)), rotf(al + be)
    ok['x18_rotadd'] &= all(abs(Pp[i][j] - Qp[i][j]) < 1e-12 for i in range(2) for j in range(2))
    Pn = [[1.0, 0.0], [0.0, 1.0]]
    for _k in range(nn):
        Pn = fmul2(Pn, rotf(al))
    ok['x18_rotadd'] &= all(abs(Pn[i][j] - rotf(nn * al)[i][j]) < 1e-9 for i in range(2) for j in range(2))
for _ in range(60):
    n = random.randint(2, 4)
    A = rmatx(n, n)
    d = det_leibniz(A)
    if d == 0:
        continue
    b = [Fr(random.randint(-9, 9)) for _ in range(n)]
    x = mul(inv(A), col(*b))
    for i in range(n):
        Ai = [row[:i] + [b[rr]] + row[i + 1:] for rr, row in enumerate(A)]
        ok['x18_cramer'] &= det_leibniz(Ai) / d == x[i][0]
for _ in range(80):
    m, n = random.randint(2, 4), random.randint(2, 4)
    rt = random.randint(1, min(m, n))
    A = mul(rmatx(m, rt, -3, 3), rmatx(rt, n, -3, 3))
    W, piv = rref(A)
    rk = len(piv)
    free = [c for c in range(n) if c not in piv]
    ok['x18_dof'] &= len(free) == n - rk
    for f in free:
        x = [Fr(0)] * n
        x[f] = Fr(1)
        for rr, c in enumerate(piv):
            x[c] = -W[rr][f]
        ok['x18_homog'] &= all(v == 0 for row in mul(A, col(*x)) for v in row) and any(v != 0 for v in x)
    if m == n:
        ok['x18_homog'] &= (rk < n) == (det_leibniz(A) == 0)
ROWS.update({
    r'A+O=A,\quad AO=OA=O': 'x18_zero',
    r'\operatorname{tr}A=a_{11}+a_{22}+\cdots+a_{nn}': 'x18_trdef',
    r'\operatorname{tr}(A+B)=\operatorname{tr}A+\operatorname{tr}B,\quad\operatorname{tr}(kA)=k\operatorname{tr}A': 'x18_trlin',
    r'\operatorname{tr}(AB)=\operatorname{tr}(BA)': 'x18_trab',
    r'\mathbf u^T\mathbf v=u_1v_1+u_2v_2+\cdots+u_nv_n': 'x18_inner',
    r'(\mathbf u\mathbf v^T)_{ij}=u_iv_j': 'x18_outer',
    r'(A+B)^2=A^2+AB+BA+B^2': 'x18_sqsum',
    r'AB=O\ \not\Rightarrow\ A=O\ \text{or}\ B=O': 'x18_zprod',
    r'A^rA^s=A^{r+s},\quad(A^r)^s=A^{rs}': 'x18_pow',
    r'A^T=-A\ \Rightarrow\ a_{ii}=0': 'x18_alt',
    r'A=\frac{1}{2}(A+A^T)+\frac{1}{2}(A-A^T)': 'x18_symalt',
    r'|A|=\sum_{\sigma}\operatorname{sgn}(\sigma)\,a_{1\sigma(1)}a_{2\sigma(2)}\cdots a_{n\sigma(n)}': 'x18_leib',
    r'n!\ \text{terms: }2,\ 6,\ 24,\ 120,\ \dots': 'x18_nterms',
    r'\operatorname{sgn}(\sigma)=(-1)^{\text{number of inversions}}': 'x18_sgn',
    r'\begin{aligned}|A|&=a_{11}a_{22}a_{33}+a_{12}a_{23}a_{31}\\&\quad+a_{13}a_{21}a_{32}-a_{13}a_{22}a_{31}\\&\quad-a_{11}a_{23}a_{32}-a_{12}a_{21}a_{33}\end{aligned}': 'x18_sarrus',
    r'\tilde A=(C_{ij}),\quad\operatorname{adj}A=\tilde A^T': 'x18_cofmat',
    r'E_k\cdots E_2E_1A=I\ \Rightarrow\ A^{-1}=E_k\cdots E_2E_1': 'x18_elem',
    r'\begin{pmatrix}A\\I\end{pmatrix}\longrightarrow\begin{pmatrix}I\\A^{-1}\end{pmatrix}': 'x18_colops',
    r'A^2=O\iff a+d=0\ \text{and}\ ad-bc=0': 'x18_sqzero',
    r'\begin{pmatrix}a&-b\\b&a\end{pmatrix}=rR_\theta,\quad r=\sqrt{a^2+b^2}': 'x18_rotscale',
    r'R_\alpha R_\beta=R_{\alpha+\beta},\quad R_\theta^{\,n}=R_{n\theta}': 'x18_rotadd',
    r'x_i=\frac{|A_i|}{|A|}\quad(|A|\ne0)': 'x18_cramer',
    r'A\mathbf x=\mathbf 0\ \text{has roots other than }\mathbf 0\iff\operatorname{rank}A<n': 'x18_homog',
    r'n-\operatorname{rank}A\ \text{parameters}': 'x18_dof',
})
OK18 = {k: v for k, v in ok.items() if k.startswith('x18_')}   # `ok` is reused as a flag further down
# a row that is only a matrix must name its operator: (kind of map, the line or axis)
NAMED = {'refl_x': ('Reflection', 'x-axis'), 'refl_y': ('Reflection', 'y-axis'), 'refl_yx': ('Reflection', 'y = x'),
         'proj_x': ('Projection', 'x-axis'), 'proj_y': ('Projection', 'y-axis')}
for g in PAGE['formulas']:
    for k, (name, t) in enumerate(g['rows'], 1):
        key = ROWS.get(t)
        named = key not in NAMED or all(w in name for w in NAMED[key])
        check(f"formula {g['id']}.{k} ({name}) on random exact matrices", bool(key) and ok[key] and named, t)
        if key:
            checked.add(f"{g['id']}.{k}")
for law in (r'A+B&=B+A', r'(A+B)+C&=A+(B+C)', r'r(A+B)&=rA+rB', r'(r+s)A&=rA+sA',
            r'(AB)C&=A(BC)', r'A(B+C)&=AB+AC', r'(A+B)C&=AC+BC', r'r(AB)&=(rA)B=A(rB)'):
    check(f"summary: the law {law.replace('&', '')} is stated", law in IDEAS)
A, B = M([[1, 2, 3], [-2, 1, 0]]), M([[-1, 3, 0], [1, -4, 2]])
check("summary: X = (A + B)/2 solves 2X - A = B", (lambda X: sub(scale(2, X), A) == B)(scale(Fr(1, 2), add(A, B))))

# ================= PRACTICE: Classes 35–40 =================
# ---- Class 35 (24 Nov) ----
# 1.1  size and entries
A = M([[4, -1, 0, 7], [2, 5, -3, 1], [-6, 8, 9, -2]])
on_page('1.1', 'A', tex(A), ('stem',))
check("P1.1 (1): 3 x 4", shape(A) == (3, 4) and r'(1) $3\times4$' in text(PROBS['1.1'], 'answer'))
check("P1.1 (2): a23 = -3, a32 = 8", A[1][2] == -3 and A[2][1] == 8 and r'$a_{23}=-3$, $a_{32}=8$' in text(PROBS['1.1'], 'answer'))
check("P1.1 (3): a14 = 7, and there is no row 4", A[0][3] == 7 and len(A) == 3 and 'has no row $4$' in text(PROBS['1.1'], 'answer'))
checked.add('1.1')
# 1.2  sum and difference
A = M([[2, -1, 4], [0, 3, -5]]); B = M([[-3, 2, 1], [6, -4, 2]])
on_page('1.2', 'A', tex(A), ('stem',)); on_page('1.2', 'B', tex(B), ('stem',))
check("P1.2 (1): A + B", add(A, B) == M([[-1, 1, 5], [6, -1, -3]]))
check("P1.2 (2): A - B", sub(A, B) == M([[5, -3, 3], [-6, 7, -7]]))
for what, s in (('(1) A + B', tex(add(A, B))), ('(2) A - B', tex(sub(A, B)))):
    on_page('1.2', f'the answer {what}', s, ('answer',))
on_page('1.2', 'the working of A + B', working(A, B, '+'), ('sol',))
on_page('1.2', 'the working of A - B', working(A, B, '-'), ('sol',))
checked.add('1.2')
# 1.3  3A - 2B, and 2(A - B) + B = 2A - B
A = M([[1, 0, -2], [3, -1, 4]]); B = M([[2, -3, 1], [-1, 0, 5]])
on_page('1.3', 'A', tex(A), ('stem',)); on_page('1.3', 'B', tex(B), ('stem',))
R1 = sub(scale(3, A), scale(2, B))
R2 = add(scale(2, sub(A, B)), B)
check("P1.3 (1): 3A - 2B", R1 == M([[-1, 6, -8], [11, -3, 2]]))
check("P1.3 (2): 2(A - B) + B = 2A - B", R2 == sub(scale(2, A), B) == M([[0, 3, -5], [7, -2, 3]]))
on_page('1.3', '(1)', tex(R1), ('answer',)); on_page('1.3', '(2)', tex(R2), ('answer',))
on_page('1.3', '3A', tex(scale(3, A)), ('sol',)); on_page('1.3', '2B', tex(scale(2, B)), ('sol',))
on_page('1.3', 'the working of 3A - 2B', working(scale(3, A), scale(2, B), '-'), ('sol',))
on_page('1.3', 'the working of 2A - B', working(scale(2, A), B, '-'), ('sol',))
checked.add('1.3')
# 1.4  which ones are defined: a sum or difference needs one size, and a scalar multiple keeps it
size = {'A': (2, 3), 'C': (2, 3), 'B': (3, 2), 'D': (2, 2)}
both = lambda x, y: size[x] if size[x] == size[y] else None
want = [both('A', 'C'), both('A', 'B'), both('A', 'C'), both('B', 'D')]   # 3A - 2C has the sizes of A and C
check("P1.4: defined 2x3, not, defined 2x3, not", want == [(2, 3), None, (2, 3), None])
ans = PROBS['1.4']['answer']
check("P1.4: the answers say so", all((w is None and 'Not defined' in a) or (w and 'Defined' in a and r'$2\times3$' in a) for w, a in zip(want, ans)), ans)
X, C = rmat(2, 3), rmat(2, 3)
check("P1.4: a scalar multiple keeps the size", shape(scale(3, X)) == shape(sub(scale(3, X), scale(2, C))) == (2, 3))
checked.add('1.4')
# 1.5  equal matrices
x, y, z = 4, 3, -2
check("P1.5 (1): x = 4, y = 3, z = -2 makes the matrices equal", [[x + y, 3], [2 * z, x - y]] == [[7, 3], [-4, 1]])
check("P1.5 (1): the only solution (x + y = 7 and x - y = 1 have determinant -2)", 1 * (-1) - 1 * 1 != 0)
check("P1.5 (2): a + 1 = 3 needs a = 2, but a = 1: no solution", [a for a in (Fr(k, 4) for k in range(-40, 41)) if a + 1 == 3 and a == 1] == [])
check("P1.5: the answers", PROBS['1.5']['answer'] == [r'(1) $x=4$, $y=3$, $z=-2$', r'(2) No solution'], PROBS['1.5']['answer'])
checked.add('1.5')

# ---- Class 36 (26 Nov) ----
# 1.8  transpose, then combine
A = M([[3, 0, -2], [1, 4, 5]]); B = M([[1, -1], [2, 0], [0, 3]])
on_page('1.8', 'A', tex(A), ('stem',)); on_page('1.8', 'B', tex(B), ('stem',))
check("P1.8 (1): A^T, 3 x 2", T(A) == M([[3, 1], [0, 4], [-2, 5]]) and shape(T(A)) == (3, 2) and r'a $3\times2$ matrix' in PROBS['1.8']['answer'][0])
on_page('1.8', '(1) A^T', tex(T(A)), ('answer',))
R = sub(T(A), scale(2, B))
check("P1.8 (2): A^T - 2B", R == M([[1, 3], [-4, 4], [-2, -1]]))
on_page('1.8', '(2)', tex(R), ('answer',)); on_page('1.8', '2B', tex(scale(2, B)), ('sol',))
on_page('1.8', 'the working of A^T - 2B', working(T(A), scale(2, B), '-'), ('sol',))
check("P1.8 (3): A - 2B is not defined (2x3 and 3x2)", shape(A) != shape(B) and PROBS['1.8']['answer'][2].startswith('(3) No'))
checked.add('1.8')
# 1.9  3(A - 2B) - 2(A - B) = A - 4B
A = M([[1, 0, 2], [-1, 3, 1]]); B = M([[2, 1, -1], [0, -2, 1]])
on_page('1.9', 'A', tex(A), ('stem',)); on_page('1.9', 'B', tex(B), ('stem',))
R = sub(scale(3, sub(A, scale(2, B))), scale(2, sub(A, B)))
check("P1.9: 3(A - 2B) - 2(A - B) = A - 4B", R == sub(A, scale(4, B)) == M([[-7, -4, 6], [-1, 11, -3]]))
on_page('1.9', 'A - 4B', 'A-4B=' + tex(R), ('answer',)); on_page('1.9', '4B', tex(scale(4, B)), ('sol',))
on_page('1.9', 'the working of A - 4B', working(A, scale(4, B), '-'), ('sol',))
checked.add('1.9')
# 1.10  which products are defined (sizes only)
sz = {'A': rmat(2, 3), 'B': rmat(3, 3), 'C': rmat(3, 1)}
d = defined_products(sz)
check("P1.10: AB, AC, B^2 and BC are defined, the other five not", d == ['AB', 'AC', 'BB', 'BC'], d)
sizes = {k: shape(mul(sz[k[0]], sz[k[1]])) for k in d}
check("P1.10: their sizes 2x3, 2x1, 3x3, 3x1", sizes == {'AB': (2, 3), 'AC': (2, 1), 'BB': (3, 3), 'BC': (3, 1)}
      and PROBS['1.10']['answer'][0].startswith(r'$AB$ ($2\times3$), $AC$ ($2\times1$), $B^2$ ($3\times3$) and $BC$ ($3\times1$)'))
checked.add('1.10')
# 1.11  all the products
A = M([[1, -1], [2, 0]]); B = M([[0, 1, 2], [3, -1, 1]]); C = M([[1], [0], [-2]])
d = defined_products({'A': A, 'B': B, 'C': C})
check("P1.11: exactly A^2, AB and BC are defined", d == ['AA', 'AB', 'BC'], d)
check("P1.11: A^2, AB and BC", mul(A, A) == M([[-1, -1], [2, -2]]) and mul(A, B) == M([[-3, 2, 1], [0, 2, 4]]) and mul(B, C) == M([[-4], [1]]))
for what, s in (('A', tex(A)), ('B', tex(B)), ('C', tex(C))):
    on_page('1.11', what, s, ('stem',))
for what, s in (('A^2', 'A^2=' + tex(mul(A, A))), ('AB', 'AB=' + tex(mul(A, B))), ('BC', 'BC=' + tex(mul(B, C)))):
    on_page('1.11', what, s, ('answer',))
check("P1.11: the sample entries 1*1 + (-1)*2 = -1 and 1*0 + (-1)*3 = -3", 1 * 1 + (-1) * 2 == -1 == mul(A, A)[0][0] and 1 * 0 + (-1) * 3 == -3 == mul(A, B)[0][0])
checked.add('1.11')
# 1.12  AB and BA
A = M([[2, -1], [0, 3]]); B = M([[1, 4], [-2, 1]])
check("P1.12: AB and BA, which differ", mul(A, B) == M([[4, 7], [-6, 3]]) and mul(B, A) == M([[2, 11], [-4, 5]]) and mul(A, B) != mul(B, A))
on_page('1.12', 'A', tex(A), ('stem',)); on_page('1.12', 'B', tex(B), ('stem',))
on_page('1.12', 'AB', tex(mul(A, B)), ('answer',)); on_page('1.12', 'BA', tex(mul(B, A)), ('answer',))
checked.add('1.12')
# 1.15  the volume of a parallelepiped, and three vectors in one plane
a, b, c = (2, 0, 1), (1, 3, 0), (0, 1, 4)
check("P1.15 (1): b x c = (12, -4, 1) and a.(b x c) = 25", cross(b, c) == (12, -4, 1) and dot(a, cross(b, c)) == 25 == det_leibniz([a, b, c]))
check("P1.15 (2): the volume 25, its square the Gram determinant", abs(dot(a, cross(b, c))) ** 2 == det_leibniz([[dot(u, w) for w in (a, b, c)] for u in (a, b, c)]))
u, v, w = (1, 2, 3), (2, 0, 1), (3, 2, 4)
check("P1.15 (3): w = u + v and the determinant is 0, with the expansion -2 - 10 + 12",
      w == tuple(x + y for x, y in zip(u, v)) and det_leibniz([u, v, w]) == 0 and (1 * (0 * 4 - 1 * 2), -2 * (2 * 4 - 1 * 3), 3 * (2 * 2 - 0 * 3)) == (-2, -10, 12))
on_page('1.15', 'b x c', r'=\begin{pmatrix}12\\-4\\1\end{pmatrix}', ('sol',))
check("P1.15: the answers", PROBS['1.15']['answer'][:2] == [r'(1) $25$', r'(2) $25$'])
checked.add('1.15')
# 1.16  2 x 2 determinants
check("P1.16 (1): 3*4 - (-2)*5 = 22", det2(M([[3, -2], [5, 4]])) == 22 and PROBS['1.16']['answer'][0] == r'(1) $22$')
roots = [x for x in range(-20, 21) if det2(M([[x, 2], [3, x]])) == 10]
check("P1.16 (2): x^2 - 6 = 10 has the roots 4 and -4, and no others", roots == [-4, 4] and PROBS['1.16']['answer'][1] == r'(2) $x=4$ or $x=-4$', roots)
checked.add('1.16')

# ---- Class 38 (30 Nov) ----
# 1.18  inverses of 2 x 2 matrices
X1, X2, X3 = M([[5, 3], [3, 2]]), M([[4, -2], [3, 1]]), M([[6, 4], [9, 6]])
check("P1.18 (1): ad - bc = 1 and the inverse", det2(X1) == 5 * 2 - 3 * 3 == 1 and inv(X1) == M([[2, -3], [-3, 5]]) and mul(X1, inv(X1)) == eye(2)
      and (5 * 2 + 3 * (-3), 5 * (-3) + 3 * 5) == (1, 0))
check("P1.18 (2): ad - bc = 4 + 6 = 10 and the inverse", det2(X2) == 4 * 1 - (-2) * 3 == 4 + 6 == 10 and inv(X2) == scale(Fr(1, 10), M([[1, 2], [-3, 4]])))
check("P1.18 (3): 6*6 - 4*9 = 0, no inverse; the second row 3/2 times the first", det2(X3) == 6 * 6 - 4 * 9 == 0 and inv(X3) is None and [Fr(3, 2) * v for v in X3[0]] == X3[1])
for X in (X1, X2, X3):
    on_page('1.18', 'the matrix', tex(X), ('parts',))
on_page('1.18', '(1)', tex(inv(X1)), ('answer',)); on_page('1.18', '(2)', r'\frac{1}{10}' + tex(M([[1, 2], [-3, 4]])), ('answer',))
on_page('1.18', '(1) in the steps', tex(X1) + '^{-1}=' + tex(inv(X1)), ('sol',)); on_page('1.18', '(2) in the steps', tex(X2) + r'^{-1}=\frac{1}{10}' + tex(M([[1, 2], [-3, 4]])), ('sol',))
checked.add('1.18')
# 1.19  a system solved with the inverse
A = M([[3, 2], [4, 3]]); Ai = inv(A)
x1, x2 = mul(Ai, col(1, 2)), mul(Ai, col(0, 5))
check("P1.19 (1): ad - bc = 9 - 8 = 1 and A^-1", det2(A) == 9 - 8 == 1 and Ai == M([[3, -2], [-4, 3]]))
check("P1.19 (2): x = -1, y = 2 solves 3x + 2y = 1, 4x + 3y = 2", x1 == col(-1, 2) and mul(A, x1) == col(1, 2) and (3 * 1 - 2 * 2, -4 * 1 + 3 * 2) == (-1, 2))
check("P1.19 (3): x = -10, y = 15 solves 3x + 2y = 0, 4x + 3y = 5", x2 == col(-10, 15) and mul(A, x2) == col(0, 5))
check("P1.19: the answers", PROBS['1.19']['answer'][1:] == [r'(2) $x=-1$, $y=2$', r'(3) $x=-10$, $y=15$'])
on_page('1.19', 'A^-1', 'A^{-1}=' + tex(Ai), ('answer',)); on_page('1.19', 'A and b', 'A=' + tex(A), ('sol',)); on_page('1.19', 'b', r'\mathbf b=' + tex(col(1, 2)), ('sol',))
on_page('1.19', 'the working of A^-1 b', r'\begin{pmatrix}3\cdot1-2\cdot2\\-4\cdot1+3\cdot2\end{pmatrix}=' + tex(x1), ('sol',))
on_page('1.19', '(3)', 'A^{-1}' + tex(col(0, 5)) + '=' + tex(x2), ('sol',))
checked.add('1.19')
# 1.20  AX = B and XA = B
A = M([[2, 1], [1, 1]]); B = M([[3, 0], [1, 2]]); Ai = inv(A)
X1, X2 = mul(Ai, B), mul(B, Ai)
check("P1.20: A^-1, X = A^-1 B and X = B A^-1, which differ", Ai == M([[1, -1], [-1, 2]]) and X1 == M([[2, -2], [-1, 4]]) and X2 == M([[3, -3], [-1, 3]])
      and mul(A, X1) == B and mul(X2, A) == B and X1 != X2)
on_page('1.20', 'A', tex(A), ('stem',)); on_page('1.20', 'B', tex(B), ('stem',))
on_page('1.20', '(1)', tex(X1), ('answer',)); on_page('1.20', '(2)', tex(X2), ('answer',))
on_page('1.20', 'A^-1', 'A^{-1}=' + tex(Ai), ('sol',))
on_page('1.20', 'X = A^-1 B', 'X=A^{-1}B&=' + tex(Ai) + tex(B) + r'\\&=' + tex(X1), ('sol',))
on_page('1.20', 'X = B A^-1', 'X=BA^{-1}&=' + tex(B) + tex(Ai) + r'\\&=' + tex(X2), ('sol',))
on_page('1.20', 'the check XA = B', tex(X2) + tex(A) + '=' + tex(B), ('sol',))
checked.add('1.20')
# 1.21  the inverse of a product, and of a transpose
A = M([[1, 2], [1, 3]]); B = M([[2, 1], [3, 2]])
Ai, Bi, AB = inv(A), inv(B), mul(A, B)
check("P1.21 (1): A^-1 and B^-1 (both determinants 1)", det2(A) == 3 - 2 == 1 and det2(B) == 4 - 3 == 1 and Ai == M([[3, -2], [-1, 1]]) and Bi == M([[2, -1], [-3, 2]]))
check("P1.21 (2): AB, ad - bc = 56 - 55 = 1, and (AB)^-1 = B^-1 A^-1", AB == M([[8, 5], [11, 7]]) and det2(AB) == 56 - 55 == 1
      and inv(AB) == mul(Bi, Ai) == M([[7, -5], [-11, 8]]))
check("P1.21 (3): A^-1 B^-1 is a different matrix", mul(Ai, Bi) == M([[12, -7], [-5, 3]]) and mul(Ai, Bi) != inv(AB))
check("P1.21 (4): (A^T)^-1 = (A^-1)^T, and A^T has ad - bc = 1", inv(T(A)) == T(Ai) == M([[3, -1], [-2, 1]]) and det2(T(A)) == 1)
on_page('1.21', 'A', tex(A), ('stem',)); on_page('1.21', 'B', tex(B), ('stem',))
for what, s in (('A^-1', 'A^{-1}=' + tex(Ai)), ('B^-1', 'B^{-1}=' + tex(Bi)), ('(AB)^-1', tex(inv(AB))), ('A^-1 B^-1', 'A^{-1}B^{-1}=' + tex(mul(Ai, Bi))), ('(A^T)^-1', tex(T(Ai)))):
    on_page('1.21', what, s, ('answer',))
for what, s in (('AB', 'AB=' + tex(AB)), ('(AB)^-1', '(AB)^{-1}=' + tex(inv(AB))), ('B^-1 A^-1', 'B^{-1}A^{-1}&=' + tex(Bi) + tex(Ai) + r'\\&=' + tex(mul(Bi, Ai))),
                ('A^-1 B^-1', 'A^{-1}B^{-1}=' + tex(mul(Ai, Bi))), ('(A^T)^-1', '(A^T)^{-1}=(A^{-1})^T=' + tex(T(Ai))), ('A^T', 'A^T=' + tex(T(A)))):
    on_page('1.21', what, s, ('sol',))
checked.add('1.21')
# 1.22  a matrix polynomial, and the inverse from it
A = M([[1, 2], [3, 0]])
check("P1.22 (1): A^2, and p(A) = A^2 - A - 6I = O", mul(A, A) == M([[7, 2], [3, 6]]) and add(sub(mul(A, A), A), scale(-6, eye(2))) == zeros(2, 2)
      and [7 - 1 - 6, 2 - 2 - 0, 3 - 3 - 0, 6 - 0 - 6] == [0, 0, 0, 0])
Ai = scale(Fr(1, 6), sub(A, eye(2)))
check("P1.22 (2): A^-1 = (A - I)/6, both ways round, and the 2x2 formula agrees (ad - bc = -6)", inv(A) == Ai and mul(A, Ai) == eye(2) == mul(Ai, A)
      and mul(A, sub(A, eye(2))) == mul(sub(A, eye(2)), A) and det2(A) == -6 and scale(Fr(1, -6), M([[0, -2], [-3, 1]])) == Ai and sub(A, eye(2)) == M([[0, 2], [3, -1]]))
on_page('1.22', 'A', tex(A), ('stem',)); on_page('1.22', 'A^2', 'A^2=' + tex(mul(A, A)), ('sol',))
on_page('1.22', 'the working of p(A)', r'p(A)&=A^2-A-6I\\&=\begin{pmatrix}7-1-6&2-2-0\\3-3-0&6-0-6\end{pmatrix}\\&=' + tex(zeros(2, 2)), ('sol',))
on_page('1.22', '(2)', r'A^{-1}=\frac{1}{6}(A-I)=\frac{1}{6}' + tex(sub(A, eye(2))), ('answer', 'sol'))
on_page('1.22', 'the formula', r'\frac{1}{-6}\begin{pmatrix}0&-2\\-3&1\end{pmatrix}', ('sol',))
checked.add('1.22')
# 1.23  diagonal matrices
D = diag(2, -1, 3); A = M([[1, 2], [0, 1], [-1, 4]])
check("P1.23 (1): D^3 = diag(8, -1, 27)", mpow(D, 3) == diag(8, -1, 27) and PROBS['1.23']['answer'][0] == r'(1) $\operatorname{diag}(8,-1,27)$')
check("P1.23 (2): D^-1 = diag(1/2, -1, 1/3)", inv(D) == diag(Fr(1, 2), -1, Fr(1, 3)) and mul(D, inv(D)) == eye(3)
      and PROBS['1.23']['answer'][1] == r'(2) $\operatorname{diag}(\frac{1}{2},-1,\frac{1}{3})$')
check("P1.23 (3): DA scales the rows by 2, -1 and 3; AD is not defined", mul(D, A) == M([[2, 4], [0, -1], [-3, 12]]) and mul(A, D) is None)
on_page('1.23', 'A', tex(A), ('stem',)); on_page('1.23', '(3)', tex(mul(D, A)), ('answer',)); on_page('1.23', '(3) in the steps', 'DA=' + tex(mul(D, A)), ('sol',))
checked.add('1.23')
# 1.24  triangular matrices
U = M([[1, 2, -1], [0, 3, 1], [0, 0, -2]]); V = M([[2, 0, 1], [0, 1, 4], [0, 0, 1]]); W = M([[1, 0, 0], [4, 0, 0], [2, 5, 3]])
UV = mul(U, V)
check("P1.24 (1): UV, upper triangular, its diagonal 1*2, 3*1 and (-2)*1", UV == M([[2, 2, 8], [0, 3, 13], [0, 0, -2]])
      and all(UV[i][j] == 0 for i in range(3) for j in range(i)) and [UV[i][i] for i in range(3)] == [U[i][i] * V[i][i] for i in range(3)] == [2, 3, -2]
      and 1 * 1 + 2 * 4 + (-1) * 1 == 8 == UV[0][2])
check("P1.24 (2): U and V are invertible, W is not", inv(U) is not None and inv(V) is not None and inv(W) is None and det_leibniz(W) == 0)
check("P1.24 (3): W^T is upper triangular", T(W) == M([[1, 4, 2], [0, 0, 5], [0, 0, 3]]) and all(T(W)[i][j] == 0 for i in range(3) for j in range(i)))
for what, s in (('U', 'U=' + tex(U)), ('V', 'V=' + tex(V)), ('W', 'W=' + tex(W))):
    on_page('1.24', what, s, ('stem',))
on_page('1.24', '(1)', 'UV=' + tex(UV), ('answer', 'sol')); on_page('1.24', 'W^T', 'W^T=' + tex(T(W)), ('sol',))
checked.add('1.24')
# 1.25  symmetric matrices
S = M([[1, 2, 3], [2, 4, -1], [3, -1, 5]])
check("P1.25 (1): x = 2 and y = -1 make it symmetric", T(S) == S and PROBS['1.25']['answer'][0] == r'(1) $x=2$, $y=-1$'
      and r'\begin{pmatrix}1&x&3\\2&4&y\\3&-1&5\end{pmatrix}' in PROBS['1.25']['parts'][0])
A = M([[1, 2], [2, 3]]); B = M([[0, 1], [1, -1]])
check("P1.25 (2): A and B symmetric, AB not, and BA = (AB)^T", T(A) == A and T(B) == B and mul(A, B) == M([[2, -1], [3, -1]]) and T(mul(A, B)) != mul(A, B)
      and mul(B, A) == M([[2, 3], [-1, -1]]) == T(mul(A, B)))
Mm = M([[1, 0, 2], [-1, 3, 1]])
check("P1.25 (3): MM^T and M^TM, both symmetric", mul(Mm, T(Mm)) == M([[5, 1], [1, 11]]) and mul(T(Mm), Mm) == M([[2, -3, 1], [-3, 9, 3], [1, 3, 5]])
      and T(mul(Mm, T(Mm))) == mul(Mm, T(Mm)) and T(mul(T(Mm), Mm)) == mul(T(Mm), Mm))
for what, s in (('A', 'A=' + tex(A)), ('B', 'B=' + tex(B)), ('M', 'M=' + tex(Mm))):
    on_page('1.25', what, s, ('parts',))
for what, s in (('AB', 'AB=' + tex(mul(A, B))), ('MM^T', 'MM^T=' + tex(mul(Mm, T(Mm)))), ('M^TM', 'M^TM=' + tex(mul(T(Mm), Mm)))):
    on_page('1.25', what, s, ('answer', 'sol'))
on_page('1.25', 'BA', 'BA=' + tex(mul(B, A)), ('sol',))
checked.add('1.25')

# ---- Class 39 (1 Dec), ahead of the class ----
# 1.27  the standard matrix from a formula
Tf = lambda x1, x2: (x1 - 2 * x2, 3 * x1, x1 + x2)
std = T(M([Tf(1, 0), Tf(0, 1)]))
check("P1.27 (1): [T] has the columns T(1,0) = (1,3,1) and T(0,1) = (-2,0,1)", std == M([[1, -2], [3, 0], [1, 1]]) and Tf(1, 0) == (1, 3, 1) and Tf(0, 1) == (-2, 0, 1))
check("P1.27: [T]x = T(x) for every x (20 random ones)", all(mul(std, col(a, b)) == col(*Tf(a, b)) for a, b in ((rng.randint(-9, 9), rng.randint(-9, 9)) for _ in range(20))))
check("P1.27 (2): T(2, -1) = (4, 6, 1) by [T] and by the formula", mul(std, col(2, -1)) == col(4, 6, 1) == col(*Tf(2, -1)) and [2 + 2, 6 + 0, 2 - 1] == [4, 6, 1]
      and (2 - 2 * (-1), 3 * 2, 2 + (-1)) == (4, 6, 1) and PROBS['1.27']['answer'][1] == r'(2) $(4,6,1)$')
on_page('1.27', '(1)', tex(std), ('answer',)); on_page('1.27', '[T]', '[T]=' + tex(std), ('sol',))
on_page('1.27', 'the working', '[T]' + tex(col(2, -1)) + r'=\begin{pmatrix}2+2\\6+0\\2-1\end{pmatrix}=' + tex(col(4, 6, 1)), ('sol',))
checked.add('1.27')
# 1.30  a linear T from two images
Te1 = tuple(Fr(1, 2) * (a + b) for a, b in zip((3, 1), (1, 5))); Te2 = tuple(Fr(1, 2) * (a - b) for a, b in zip((3, 1), (1, 5)))
std = T(M([Te1, Te2]))
check("P1.30 (1): e1 = ((1,1) + (1,-1))/2 and e2 = ((1,1) - (1,-1))/2, so T(e1) = (2, 3) and T(e2) = (1, -2)", Te1 == (2, 3) and Te2 == (1, -2)
      and tuple(Fr(1, 2) * (a + b) for a, b in zip((1, 1), (1, -1))) == (1, 0) and tuple(Fr(1, 2) * (a - b) for a, b in zip((1, 1), (1, -1))) == (0, 1))
check("P1.30 (2): [T] sends (1, 1) to (3, 1) and (1, -1) to (1, 5)", std == M([[2, 1], [3, -2]]) and mul(std, col(1, 1)) == col(3, 1) and mul(std, col(1, -1)) == col(1, 5))
check("P1.30 (3): T(4, 2) = (10, 8), also from (4, 2) = 3(1, 1) + (1, -1)", mul(std, col(4, 2)) == col(10, 8) and (3 * 1 + 1, 3 * 1 - 1) == (4, 2)
      and (3 * 3 + 1, 3 * 1 + 5) == (10, 8) and (2 * 4 + 1 * 2, 3 * 4 - 2 * 2) == (10, 8))
on_page('1.30', '(2)', tex(std), ('answer',)); on_page('1.30', '[T]', '[T]=' + tex(std), ('sol',))
check("P1.30: the answers", PROBS['1.30']['answer'][0] == r'(1) $T(\mathbf e_1)=(2,3)$, $T(\mathbf e_2)=(1,-2)$' and PROBS['1.30']['answer'][2] == r'(3) $(10,8)$')
checked.add('1.30')

# 1.31  the Cayley–Hamilton theorem
A = M([[2, 1], [-1, 3]])
check("P1.31 (1): A^2 - 5A + 7I = O, with A^2 = (3 5; -5 8)", add(sub(mul(A, A), scale(5, A)), scale(7, eye(2))) == zeros(2, 2) and mul(A, A) == M([[3, 5], [-5, 8]])
      and PROBS['1.31']['answer'][0] == r'(1) $A^2-5A+7I=O$' and tex(mul(A, A)) in PROBS['1.31']['sol'])
check("P1.31 (2): A^3 = 18A - 35I = (1 18; -18 19)", mpow(A, 3) == sub(scale(18, A), scale(35, eye(2))) == M([[1, 18], [-18, 19]]))
on_page('1.31', '(2)', 'A^3=18A-35I=' + tex(M([[1, 18], [-18, 19]])), ('answer',))
check("P1.31 (3): A^-1 = (5I - A)/7 = (1/7)(3 -1; 1 2)", inv(A) == scale(Fr(1, 7), sub(scale(5, eye(2)), A)) == scale(Fr(1, 7), M([[3, -1], [1, 2]])))
on_page('1.31', '(3)', r'\frac{1}{7}' + tex(M([[3, -1], [1, 2]])), ('answer',))
checked.add('1.31')
# 1.32  a polynomial in A
A = M([[1, 2], [2, -2]])
check("P1.32 (1): A^2 + A - 6I = O", add(add(mul(A, A), A), scale(-6, eye(2))) == zeros(2, 2) and PROBS['1.32']['answer'][0] == r'(1) $A^2+A-6I=O$')
pA = add(add(add(mpow(A, 4), mpow(A, 3)), scale(-5, mpow(A, 2))), add(scale(2, A), eye(2)))
check("P1.32 (2): A^4 + A^3 - 5A^2 + 2A + I = A + 7I = (8 2; 2 5), and the division", pA == add(A, scale(7, eye(2))) == M([[8, 2], [2, 5]])
      and all(t**4 + t**3 - 5*t*t + 2*t + 1 == (t*t + t - 6) * (t*t + 1) + t + 7 for t in range(-9, 10)))
on_page('1.32', '(2)', tex(M([[8, 2], [2, 5]])), ('answer',)); on_page('1.32', 'the division', r'(x^2+x-6)(x^2+1)+x+7', ('sol',))
checked.add('1.32')

# ================= PRACTICE: Classes 41–46 (determinants) =================
vtex_ = lambda A: r'\begin{vmatrix}' + r'\\'.join('&'.join(fmt(Fr(v)) for v in row) for row in A) + r'\end{vmatrix}'
def det_parts(pid, mats, want):
    for k, (D, w) in enumerate(zip(mats, want)):
        check(f"P{pid} ({k + 1}): the determinant is {w}, by definition", det_leibniz(M(D)) == w and vtex_(D) in PROBS[pid]['parts'][k]
              and PROBS[pid]['answer'][k] == f'({k + 1}) ${fmt(Fr(w))}$')
det_parts('2.1', [[[3, 0, 0], [-2, -1, 0], [5, 4, 2]], [[2, 7, -1, 4], [0, -3, 5, 1], [0, 0, 1, 8], [0, 0, 0, -2]], [[4, 1, 3], [0, 0, 2], [0, 0, 5]]], [-6, 12, 0])
checked.add('2.1')
A = M([[1, 0, 3], [2, -1, 4], [0, 5, -2]])
check("P2.2 (1): M23 = 5 and C23 = -5", minor(A, 1, 2) == 5 and cofac(A, 1, 2) == -5 and PROBS['2.2']['answer'][0] == r'(1) $M_{23}=5$, $C_{23}=-5$')
check("P2.2 (2)(3): |A| = 12 along row 1 and along column 1", det_leibniz(A) == 12 == sum(A[0][j] * cofac(A, 0, j) for j in range(3)) == sum(A[i][0] * cofac(A, i, 0) for i in range(3))
      and (2 - 20) + 3 * 10 == 12 and -18 - 2 * (0 - 15) == 12 and tex(A) in PROBS['2.2']['stem'])
checked.add('2.2')
D = [[2, 0, 1, -1], [3, 0, -2, 4], [1, 5, 0, 2], [-1, 0, 3, 1]]
check("P2.3: 210 = -5 * (-42), by definition", det_leibniz(M(D)) == 210 and cofac(M(D), 2, 1) == 42 and 5 * 42 == 210 and det_leibniz(M([[2, 1, -1], [3, -2, 4], [-1, 3, 1]])) == -42
      and vtex_(D) in PROBS['2.3']['stem'] and PROBS['2.3']['answer'] == [r'$210$'])
checked.add('2.3')
D = M([[1, 2, 1, 3], [-2, -3, 0, -1], [-2, -3, 1, 3], [2, 2, -3, 1]])
R1 = [D[0], add([D[1]], scale(2, [D[0]]))[0], add([D[2]], scale(2, [D[0]]))[0], sub([D[3]], scale(2, [D[0]]))[0]]
R2 = [R1[0], R1[1], sub([R1[2]], [R1[1]])[0], add([R1[3]], scale(2, [R1[1]]))[0]]
R3 = R2[:3] + [add([R2[3]], [R2[2]])[0]]
check("P2.4: the three steps keep the determinant 9, and the last is triangular", det_leibniz(D) == det_leibniz(R1) == det_leibniz(R2) == det_leibniz(R3) == 9
      and all(R3[i][j] == 0 for i in range(4) for j in range(i)) and all(vtex_(X) in PROBS['2.4']['sol'] for X in (R1, R2, R3)) and vtex_(D) in PROBS['2.4']['stem'])
checked.add('2.4')
det_parts('2.5', [[[1, 2, 3], [4, 5, 6], [2, 4, 6]], [[2, -1, 4], [0, 3, 1], [0, 6, 2]], [[1, 3, -1], [2, 1, -2], [4, 0, -4]], [[1, 2, 3], [2, 4, 7], [0, 1, 5]]], [0, 0, 0, -1])
checked.add('2.5')
okr = True
for _ in range(30):
    A, B = rmat(3, 3), rmat(3, 3)
    if det_leibniz(A) == 0 or det_leibniz(B) == 0:
        continue
    a_, b_ = det_leibniz(A), det_leibniz(B)
    okr &= (det_leibniz(mul(A, B)) == a_ * b_ and det_leibniz(scale(2, A)) == 8 * a_ and det_leibniz(mul(inv(A), B)) == b_ / a_
            and det_leibniz(mul(T(B), mpow(A, 3))) == b_ * a_ ** 3)
a_, b_ = Fr(2), Fr(-3)
check("P2.6: the rules on random matrices, and with |A| = 2, |B| = -3: -6, 16, -3/2, -24", okr and [a_ * b_, 8 * a_, b_ / a_, b_ * a_ ** 3] == [-6, 16, Fr(-3, 2), -24]
      and PROBS['2.6']['answer'] == [r'(1) $-6$', r'(2) $16$', r'(3) $-\frac{3}{2}$', r'(4) $-24$'])
checked.add('2.6')
Ak = lambda k: M([[k, 2, 1], [2, k, 1], [1, 1, 1]])
check("P2.7: |A| = k^2 - 2k at 13 values of k, singular exactly at k = 0 and 2", all(det_leibniz(Ak(k)) == k * k - 2 * k for k in range(-6, 7))
      and [k for k in range(-20, 21) if inv(Ak(k)) is None] == [0, 2] and PROBS['2.7']['answer'][1] == r'(2) $k=0$ and $k=2$')
checked.add('2.7')

# ================= FOLLOW-UPS =================
FU = PAGE['followups']
def fq(no, k, label):
    return next(x for x in FU[no][k]['qs'] if x['label'] == label)
def fon(name, x, s, fields=('stem', 'parts', 'answer', 'sol')):
    check(f"{name}: {s[:60]} is on the sheet", s in text(x, *fields))
# Follow-up 11-A
x = fq('11', 0, '[1]')
A = M([[3, -1, 2], [0, 4, -1]]); B = M([[1, 2, -2], [-3, 0, 1]])
fon('F11A [1]', x, tex(A), ('stem',)); fon('F11A [1]', x, tex(B), ('stem',))
check("F11A [1](1)(2): 2 x 3, and A^T", shape(A) == (2, 3) and x['answer'][0] == r'(1) $2\times3$' and tex(T(A)) in x['answer'][1])
check("F11A [1](3): A - B", sub(A, B) == M([[2, -3, 4], [3, 4, -2]]) and tex(sub(A, B)) in x['answer'][2])
fon('F11A [1](3)', x, working(A, B, '-'), ('sol',))
R = sub(scale(3, add(A, B)), scale(2, sub(scale(2, A), B)))
check("F11A [1](4): 3(A + B) - 2(2A - B) = -A + 5B", R == add(scale(-1, A), scale(5, B)) == M([[2, 11, -12], [-15, -4, 6]]) and tex(R) in x['answer'][3])
fon('F11A [1](4)', x, working(scale(-1, A), scale(5, B), '+'), ('sol',))
checked.add('F11A[1]')
x = fq('11', 0, '[2]')
a, b, c = (1, 2, 0), (0, 1, 3), (2, 1, 1)
check("F11A [2]: b x c = (-2, 6, -2), a.(b x c) = 10, the volume 10", cross(b, c) == (-2, 6, -2) and dot(a, cross(b, c)) == 10 == det_leibniz([a, b, c])
      and x['answer'][0].startswith('$10$'))
fon('F11A [2]', x, r'=\begin{pmatrix}-2\\6\\-2\end{pmatrix}', ('sol',))
checked.add('F11A[2]')
x = fq('11', 0, '[3]')
A = M([[1, 0, -1], [2, 1, 0]]); B = M([[0, 1], [-1, 2]]); C = M([[3], [-1]])
d = defined_products({'A': A, 'B': B, 'C': C})
check("F11A [3]: exactly BA, B^2 and BC are defined", d == ['BA', 'BB', 'BC'], d)
check("F11A [3]: BA, B^2 and BC", mul(B, A) == M([[2, 1, 0], [3, 2, 1]]) and mul(B, B) == M([[-1, 2], [-2, 3]]) and mul(B, C) == M([[-1], [-5]]))
for s in ('BA=' + tex(mul(B, A)), 'B^2=' + tex(mul(B, B)), 'BC=' + tex(mul(B, C))):
    fon('F11A [3]', x, s, ('answer',))
for s in (tex(A), tex(B), tex(C)):
    fon('F11A [3]', x, s, ('stem',))
checked.add('F11A[3]')
# Follow-up 11-B
x = fq('11', 1, '[1]')
A = M([[2, -1], [0, 3], [-4, 1]]); B = M([[1, 1], [-2, 0], [3, -1]])
fon('F11B [1]', x, tex(A), ('stem',)); fon('F11B [1]', x, tex(B), ('stem',))
check("F11B [1](1)(2): 3 x 2 (not 2 x 3), and A^T", shape(A) == (3, 2) and x['answer'][0] == r'(1) $3\times2$' and tex(T(A)) in x['answer'][1])
R = sub(A, scale(3, sub(A, B)))
check("F11B [1](3): A - 3(A - B) = -2A + 3B, not the slip -2A - 3B", R == add(scale(-2, A), scale(3, B)) == M([[-1, 5], [-6, -6], [17, -5]])
      and R != sub(scale(-2, A), scale(3, B)) and tex(R) in x['answer'][2])
fon('F11B [1](3)', x, working(scale(-2, A), scale(3, B), '+'), ('sol',))
checked.add('F11B[1]')
x = fq('11', 1, '[2]')
a, b, c = (1, 0, 2), (0, 1, 1), (1, 1, 0)
check("F11B [2]: b x c = (-1, 1, -1), a.(b x c) = -3, the volume 3", cross(b, c) == (-1, 1, -1) and dot(a, cross(b, c)) == -3 == det_leibniz([a, b, c])
      and x['answer'][0].startswith('$3$'))
fon('F11B [2]', x, r'=\begin{pmatrix}-1\\1\\-1\end{pmatrix}', ('sol',))
checked.add('F11B[2]')
x = fq('11', 1, '[3]')
P, Q, R = M([[1, 2]]), M([[3], [-1]]), M([[1, 0], [2, -1]])
d = defined_products({'P': P, 'Q': Q, 'R': R})
check("F11B [3]: exactly PQ, PR, QP, RQ and R^2 are defined", d == ['PQ', 'PR', 'QP', 'RQ', 'RR'], d)
check("F11B [3]: PQ, PR, QP, RQ and R^2 = I", mul(P, Q) == M([[1]]) and mul(P, R) == M([[5, -2]]) and mul(Q, P) == M([[3, 6], [-1, -2]])
      and mul(R, Q) == M([[3], [7]]) and mul(R, R) == eye(2))
for s in ('PQ=' + tex(mul(P, Q)), 'PR=' + tex(mul(P, R)), 'QP=' + tex(mul(Q, P)), 'RQ=' + tex(mul(R, Q)), 'R^2=' + tex(mul(R, R))):
    fon('F11B [3]', x, s, ('answer',))
checked.add('F11B[3]')

# Follow-up 12-A and 12-B: complex entries are Gaussian integers (Python complex with integer parts, exact)
def cfmt(z):
    re, im = int(z.real), int(z.imag)
    if im == 0:
        return str(re)
    imt = ('' if abs(im) == 1 else str(abs(im))) + 'i'
    return (('-' if im < 0 else '') + imt) if re == 0 else str(re) + ('-' if im < 0 else '+') + imt
def ctex(A):
    return r'\begin{pmatrix}' + r'\\'.join('&'.join(cfmt(v) for v in row) for row in A) + r'\end{pmatrix}'
def hconj(A):
    return [[A[i][j].conjugate() for i in range(len(A))] for j in range(len(A[0]))]
def apply(A, v):
    return tuple(sum(A[i][k] * v[k] for k in range(len(v))) for i in range(len(A)))
def herm_ok(H):
    return all(H[j][i] == H[i][j].conjugate() for i in range(3) for j in range(3))
x = fq('12', 0, '[1]')
A = M([[2, 3], [1, 4]])
check("F12A [1](1): A^-1 = (1/5)(4 -3; -1 2) by Gauss-Jordan", inv(A) == scale(Fr(1, 5), M([[4, -3], [-1, 2]])) and r'\frac{1}{5}' + tex(M([[4, -3], [-1, 2]])) in x['answer'][0]
      and tex(A) in x['stem'])
B = [[2 + 1j, -1], [3j, 4], [0, 1 - 1j]]
check("F12A [1](2): B* = conjugate transpose, 2 x 3", ctex(B) in x['stem'] and ctex(hconj(B)) == r'\begin{pmatrix}2-i&-3i&0\\-1&4&1+i\end{pmatrix}' and ctex(hconj(B)) in x['answer'][1])
Mc = M([[3, 4], [4, -3]])
check("F12A [1](3): b = 4 (12 - 3b = 0), M^T M = 25 I, a = 5", mul(T(Mc), Mc) == scale(25, eye(2)) and 12 - 3 * 4 == 0 and x['answer'][2] == r'(3) $a=5$, $b=4$'
      and r'\begin{pmatrix}9+b^2&12-3b\\12-3b&25\end{pmatrix}' in x['sol'])
checked.add('F12A[1]')
x = fq('12', 0, '[2]')
Af = M([[2, -1], [1, 1]]); P, Q = (2, 1), (1, 3)
check("F12A [2]: f(P) = (3, 3), f(Q) = (-1, 4), so a = 3, b = 4; R = (3, 4) goes to (2, 7)", apply(Af, P) == (3, 3) and apply(Af, Q) == (-1, 4) and apply(Af, (3, 4)) == (2, 7)
      and x['answer'][0] == r'(1) $\mathrm R(3,4)$' and x['answer'][1] == r'(2) $a=3$, $b=4$')
Mm, Mp = M([[2, 1], [1, 3]]), M([[3, -1], [3, 4]])
check("F12A [2](3): A = M'M^-1", inv(Mm) == scale(Fr(1, 5), M([[3, -1], [-1, 2]])) and mul(Mp, inv(Mm)) == Af and tex(Af) in x['answer'][2]
      and r'\begin{pmatrix}9+1&-3-2\\9-4&-3+8\end{pmatrix}' in x['sol'])
check("F12A [2](4): S = A^-1 (4, 5) = (3, 2)", inv(Af) == scale(Fr(1, 3), M([[1, 1], [-1, 2]])) and apply(inv(Af), (4, 5)) == (3, 2) and apply(Af, (3, 2)) == (4, 5)
      and x['answer'][3] == r'(4) $\mathrm S(3,2)$')
checked.add('F12A[2]')
x = fq('12', 0, '[3]')
def HA(a, b, c, d, e):
    return [[complex(a + 2), complex(b, c), complex(0, 2 * a)], [complex(d, -a * b), complex(3 * c, e), complex(a * d, b)], [complex(0, c), complex(b - 2, -d), complex(c + d)]]
sols = [(a, b, c, d, e) for a in range(-6, 7) for b in range(-6, 7) for c in range(-9, 10) for d in range(-6, 7) for e in range(-3, 4) if herm_ok(HA(a, b, c, d, e))]
check("F12A [3]: a search over small integers finds exactly the two answers", sols == [(0, 2, 0, 2, 0), (2, -2, -4, -2, 0)], sols)
check("F12A [3]: the answers as written", x['answer'] == [r'(1) $b=2$, $c=0$, $d=2$, $e=0$', r'(2) $a=2$, $b=-2$, $c=-4$, $d=-2$, $e=0$']
      and r'\begin{pmatrix}a+2&b+ci&2ai\\d-abi&3c+ei&ad+bi\\ci&b-2-di&c+d\end{pmatrix}' in x['stem'])
checked.add('F12A[3]')
x = fq('12', 1, '[1]')
A = M([[4, 2], [3, 1]])
check("F12B [1](1): |A| = -2 and A^-1 = (-1/2 1; 3/2 -2), not its negative", det2(A) == -2 and inv(A) == M([[Fr(-1, 2), 1], [Fr(3, 2), -2]]) and tex(inv(A)) in x['answer'][0]
      and tex(scale(-1, inv(A))) not in x['answer'][0])
B = [[1 + 1j, 2j], [3, -1j]]
check("F12B [1](2)(3): B^T and B* differ, and the sheet has both", ctex(T(B)) == r'\begin{pmatrix}1+i&3\\2i&-i\end{pmatrix}' and ctex(T(B)) in x['answer'][1]
      and ctex(hconj(B)) == r'\begin{pmatrix}1-i&3\\-2i&i\end{pmatrix}' and ctex(hconj(B)) in x['answer'][2] and ctex(B) in x['stem'])
checked.add('F12B[1]')
x = fq('12', 1, '[2]')
Mc = M([[1, 2], [2, -1]])
C = [[v / math.sqrt(5) for v in row] for row in [[1, 2], [2, -1]]]
check("F12B [2]: b = 2, a^2 = 5, a = sqrt 5 makes C orthogonal (and a = 5 doesn't)", mul(T(Mc), Mc) == scale(5, eye(2))
      and all(abs(sum(C[k][i] * C[k][j] for k in range(2)) - (i == j)) < 1e-12 for i in range(2) for j in range(2))
      and abs(sum(v * v for v in (1 / 5, 2 / 5)) - 1) > 0.1 and x['answer'][0] == r'$a=\sqrt{5}$, $b=2$')
checked.add('F12B[2]')
x = fq('12', 1, '[3]')
Mm, Mp = M([[1, 1], [1, 2]]), M([[3, 4], [1, 0]])
A = mul(Mp, inv(Mm))
check("F12B [3](1): A = M'M^-1 = (2 1; 2 -1), while M^-1 M' = (5 8; -2 -4) is the slip", A == M([[2, 1], [2, -1]]) and mul(inv(Mm), Mp) == M([[5, 8], [-2, -4]])
      and apply(A, (1, 1)) == (3, 1) and apply(mul(inv(Mm), Mp), (1, 1)) != (3, 1) and tex(A) in x['answer'][0] and tex(inv(Mm)) in x['sol'])
check("F12B [3](2): S = A^-1 (5, 1) = (3/2, 2), not A(5, 1) = (11, 9)", apply(inv(A), (5, 1)) == (Fr(3, 2), 2) and apply(A, (Fr(3, 2), 2)) == (5, 1)
      and apply(A, (5, 1)) == (11, 9) and x['answer'][1] == r'(2) $\mathrm S\bigl(\frac{3}{2},2\bigr)$')
checked.add('F12B[3]')

# Follow-up 13-A and 13-B (determinants of products, the Cayley–Hamilton theorem) and 14-A and 14-B (determinants)
vtex = lambda A, f=fmt: r'\begin{vmatrix}' + r'\\'.join('&'.join(f(v) for v in row) for row in A) + r'\end{vmatrix}'
def cdet(A):
    """the determinant from its definition, for Gaussian integers (exact: Python complex with integer parts)"""
    n, total = len(A), 0
    for p in itertools.permutations(range(n)):
        sign = (-1) ** sum(1 for i in range(n) for j in range(i + 1, n) if p[i] > p[j])
        total += sign * math.prod(A[i][p[i]] for i in range(n))
    return total
def poly_at(coefs, A):
    """c0 A^n + c1 A^(n-1) + … + cn I"""
    n = len(coefs) - 1
    R = scale(0, A)
    for k, c in enumerate(coefs):
        R = add(R, scale(c, mpow(A, n - k)))
    return R
x = fq('13', 0, '[1]')
A = M([[-1, 1, 0], [0, 2, 2], [0, 0, -1]]); B = M([[-3, 2, 2], [-1, 2, 2], [2, -3, -2]])
fon('F13A [1]', x, tex(A), ('stem',)); fon('F13A [1]', x, tex(B), ('stem',))
check("F13A [1](1): |A| = 2, the product of the diagonal", det_leibniz(A) == 2 and x['answer'][0] == r'(1) $|A|=2$')
check("F13A [1](2): AB = (2 0 0; 2 -2 0; -2 3 2)", mul(A, B) == M([[2, 0, 0], [2, -2, 0], [-2, 3, 2]]) and 'AB=' + tex(mul(A, B)) in x['answer'][1])
check("F13A [1](3): |AB| = -8 and |B| = -8/2 = -4, as by definition", det_leibniz(mul(A, B)) == -8 and det_leibniz(B) == -4 and x['answer'][2] == r'(3) $|B|=-4$'
      and r'-3(-4+6)-2(2-4)+2(3-4)=-6+4-2=-4' in x['sol'])
checked.add('F13A[1]')
x = fq('13', 0, '[2]')
A = M([[3, 1], [4, 2]])
check("F13A [2](1): A^-1 = (1/2)(2 -1; -4 3)", inv(A) == scale(Fr(1, 2), M([[2, -1], [-4, 3]])) and r'\frac{1}{2}' + tex(M([[2, -1], [-4, 3]])) in x['answer'][0]
      and tex(inv(A)) in x['sol'])
check("F13A [2](2): A^2 - 5A + 2I = O, with A^2 = (13 5; 20 8)", poly_at([1, -5, 2], A) == scale(0, A) and mul(A, A) == M([[13, 5], [20, 8]])
      and x['answer'][1] == r'(2) $A^2-5A+2I=O$' and tex(mul(A, A)) in x['sol'])
P = [1, -5, 4, -11, 11, 1]
check("F13A [2](3): the polynomial at A is 2A + 3I = (9 2; 8 7), and the division", poly_at(P, A) == add(scale(2, A), scale(3, eye(2))) == M([[9, 2], [8, 7]])
      and tex(M([[9, 2], [8, 7]])) in x['answer'][2] and r'A^5-5A^4+4A^3-11A^2+11A+I' in x['parts'][2]
      and all(t**5 - 5*t**4 + 4*t**3 - 11*t**2 + 11*t + 1 == (t*t - 5*t + 2) * (t**3 + 2*t - 1) + 2*t + 3 for t in range(-9, 10)))
checked.add('F13A[2]')
x = fq('13', 1, '[1]')
A = M([[2, 0, 0], [5, -1, 0], [3, 4, 3]])
fon('F13B [1]', x, tex(A), ('stem',))
check("F13B [1]: |A| = -6, |2A| = -48, |A^-1| = -1/6, |A^T| = -6", det_leibniz(A) == -6 and det_leibniz(scale(2, A)) == -48 and det_leibniz(inv(A)) == Fr(-1, 6)
      and det_leibniz(T(A)) == -6 and x['answer'][:3] == [r'(1) $|A|=-6$', r'(2) $|2A|=-48$', r'(3) $|A^{-1}|=-\frac{1}{6}$, $|A^T|=-6$'])
check("F13B [1](4): |A + I| = 0, while |A| + |I| = -5", det_leibniz(add(A, eye(3))) == 0 and det_leibniz(A) + 1 == -5 and tex(add(A, eye(3))) in x['sol']
      and x['answer'][3] == r'(4) $|A+I|=0$; no: $|A|+|I|=-5$')
checked.add('F13B[1]')
x = fq('13', 1, '[2]')
A = M([[2, -1], [3, -2]])
check("F13B [2](1)(2): A^2 - I = O (not A^2 + I), so A^-1 = A", poly_at([1, 0, -1], A) == scale(0, A) and poly_at([1, 0, 1], A) != scale(0, A)
      and inv(A) == A and x['answer'][0] == r'(1) $A^2-I=O$' and tex(A) in x['answer'][1])
check("F13B [2](3): A^7 - 2A^6 + 3A = 4A - 2I = (6 -4; 12 -10)", poly_at([1, -2, 0, 0, 0, 0, 3, 0], A) == add(scale(4, A), scale(-2, eye(2))) == M([[6, -4], [12, -10]])
      and tex(M([[6, -4], [12, -10]])) in x['answer'][2])
checked.add('F13B[2]')
x = fq('14', 0, '')
D = [[[3, -1, 2], [4, 2, -3], [-1, 5, 1]], [[2, 0, 0, 0], [-5, -1, 0, 0], [3, 7, 4, 0], [1, -2, 6, 3]],
     [[1, -3, 1, 1], [-2, -2, -3, -3], [3, 3, -1, 3], [3, -1, -1, 3]],
     [[1 - 1j, 2, -1j, 3 + 1j], [2 + 1j, -1, 3, 1 - 2j], [1 + 1j, 2j, 1, -1 + 3j], [-2, 1 + 3j, 4 - 1j, 2j]],
     [[0, 0, 0, 3, 0], [1, 2, -1, 4, 5], [0, -1, 0, 2, 0], [2, 3, 1, -1, 0], [0, 4, 0, 6, 2]]]
want = [96, -24, 16, 0, 18]
for k in range(5):
    f = cfmt if k == 3 else fmt
    check(f"F14A ({k + 1}): the determinant is {want[k]}, by definition", vtex(D[k], f) in x['parts'][k] and cdet(D[k]) == want[k] and x['answer'][k] == f'({k + 1}) ${want[k]}$')
check("F14A (1): the expansion 3(2+15) + (4-3) + 2(20+2)", 3 * (2 + 15) + (4 - 3) + 2 * (20 + 2) == 96 and r'3(2+15)+(4-3)+2(20+2)' in x['sol'])
R3 = [D[2][0]] + [[a - r[0] * b for a, b in zip(r, D[2][0])] for r in D[2][1:]]
check("F14A (3): the reduced rows and -1(-48+32) = 16", vtex(R3) in x['sol'] and cdet([r[1:] for r in R3[1:]]) == 16 and r'-1(-48+32)=16' in x['sol'])
check("F14A (4): row 3 is i times row 1", all(D[3][2][j] == 1j * D[3][0][j] for j in range(4)))
check("F14A (5): the minors -3 * (-1) * 6 = 18", cdet([[1, 2, -1, 5], [0, -1, 0, 0], [2, 3, 1, 0], [0, 4, 0, 2]]) == -6 and cdet([[1, -1, 5], [2, 1, 0], [0, 0, 2]]) == 6
      and r'2\cdot3=6' in x['sol'])
checked.add('F14A')
x = fq('14', 1, '[1]')
D = [[[2, -3, 1], [1, 0, 4], [-2, 0, 3]], [[0, 0, 3], [0, -2, 5], [4, 1, 7]], [[6, -3, 9], [2, 5, 1], [-4, 2, 4]], [[0, -2, -3, -3], [1, 0, 1, 1], [-1, 1, 1, -1], [-1, -3, 3, -1]]]
want = [33, 24, 360, 30]
for k in range(4):
    check(f"F14B [1]({k + 1}): the determinant is {want[k]}, by definition", vtex(D[k]) in x['parts'][k] and cdet(D[k]) == want[k] and x['answer'][k] == f'({k + 1}) ${want[k]}$')
check("F14B [1](3): 6 times |2 -1 3; 2 5 1; -2 1 2| = 6 * 60", cdet([[2, -1, 3], [2, 5, 1], [-2, 1, 2]]) == 60 and r'6\cdot60=360' in x['sol'])
check("F14B [1](4): after the swap, -(-3 * 10) = 30", cdet([[1, 0, 1, 1], [0, -2, -3, -3], [0, 1, 2, 0], [0, -3, 4, 0]]) == -30 and r'-(-3\cdot10)=30' in x['sol'])
checked.add('F14B[1]')
x = fq('14', 1, '[2]')
import random as _r
_r.seed(14)
ok = True
for _ in range(50):
    A = M([[_r.randint(-5, 5) for _ in range(3)] for _ in range(3)])
    d = det_leibniz(A)
    sw = [A[1], A[0], A[2]]; dbl = [scale(2, [A[0]])[0], A[1], A[2]]; addr = [A[0], [a + 3 * b for a, b in zip(A[1], A[0])], A[2]]
    ok = ok and det_leibniz(sw) == -d and det_leibniz(dbl) == 2 * d and det_leibniz(addr) == d and det_leibniz(scale(3, A)) == 27 * d
check("F14B [2]: a swap, a doubled row, an added multiple and 3A, on 50 random matrices; with |A| = 5: -5, 10, 5, 135", ok
      and x['answer'] == [r'(1) $-5$', r'(2) $10$', r'(3) $5$', r'(4) $135$'])
checked.add('F14B[2]')

# Follow-up 15-A and 15-B (determinants: cofactor expansion, block triangular, row operations, (A B; B A) after a switch)
def minor_of(A, i, j):
    return [r[:j] + r[j + 1:] for k, r in enumerate(A) if k != i]
x = fq('15', 0, '[1]')
E = [[-2, -2, 2, 3], [3, 2, 2, -2], [0, -2, 0, -2], [2, -2, 3, 1]]
m32, m34 = minor_of(E, 2, 1), minor_of(E, 2, 3)
check("F15A [1]: the 4 x 4 is -90, by definition", vtex(E) in x['stem'] and cdet(E) == -90 and x['answer'] == [r'$-90$'])
check("F15A [1]: along row 3, -(-2)|M32| - (-2)|M34| with the minors -15 and -30, as printed",
      cdet(m32) == -15 and cdet(m34) == -30 and (-1) * -2 * cdet(m32) + (-1) * -2 * cdet(m34) == -90 and vtex(m32) in x['sol'] and vtex(m34) in x['sol']
      and -2 * (2 + 6) - 2 * (3 + 4) + 3 * (9 - 4) == -15 and -2 * (6 + 4) + 2 * (9 - 4) + 2 * (-6 - 4) == -30
      and r'-2(2+6)-2(3+4)+3(9-4)\\&\qquad=-15' in x['sol'] and r'-2(6+4)+2(9-4)+2(-6-4)\\&\qquad=-30' in x['sol'] and r'2\cdot(-15)+2\cdot(-30)=-30-60=-90' in x['sol'])
checked.add('F15A[1]')
x = fq('15', 0, '[2]')
E2 = [[5, 2, 0, 0, 0], [3, 1, 0, 0, 0], [4, -2, 2, 0, 0], [1, 6, -3, 3, 1], [-2, 5, 7, 4, 2]]
E3 = [[4, 4, 1, 5], [1, -1, -1, 3], [3, 3, 5, 2], [3, 5, -1, 5]]
check("F15A [2](1): block lower triangular (2, 1, 2): zeros above the blocks, (5 - 6) * 2 * (6 - 4) = -4, by definition too",
      vtex(E2) in x['parts'][0] and all(E2[i][j] == 0 for (a, b) in [(0, 2), (2, 3), (3, 5)] for i in range(a, b) for j in range(b, 5))
      and cdet(E2) == -4 == (5 * 1 - 2 * 3) * 2 * (3 * 2 - 1 * 4) and r'(5-6)\cdot2\cdot(6-4)=-4' in x['sol'] and x['answer'][0] == r'(1) $-4$')
R3 = [[a - 4 * b for a, b in zip(E3[0], E3[1])], E3[1], [a - 3 * b for a, b in zip(E3[2], E3[1])], [a - 3 * b for a, b in zip(E3[3], E3[1])]]
m3 = [r[1:] for k, r in enumerate(R3) if k != 1]
check("F15A [2](2): row 1 - 4 row 2, row 3 - 3 row 2, row 4 - 3 row 2 as printed; -|3 x 3| = -60, by definition too",
      vtex(E3) in x['parts'][1] and R3 == [[0, 8, 5, -7], [1, -1, -1, 3], [0, 6, 8, -7], [0, 8, 2, -4]] and vtex(R3) in x['sol'] and vtex(m3) in x['sol']
      and cdet(E3) == cdet(R3) == -60 == -cdet(m3) and 8 * (-32 + 14) - 5 * (-24 + 56) - 7 * (12 - 64) == 60 == -144 - 160 + 364
      and 8 * (8 * -4 - (-7) * 2) == 8 * (-32 + 14) and 6 * -4 - (-7) * 8 == -24 + 56 and 6 * 2 - 8 * 8 == 12 - 64 and x['answer'][1] == r'(2) $-60$')
checked.add('F15A[2]')
x = fq('15', 0, '[3]')
A3 = [[2, 1, -1], [0, 3, 2], [1, -2, 1]]; B3 = [[1, -1, 2], [3, 0, 1], [-1, 2, 0]]
MM = [A3[i] + B3[i] for i in range(3)] + [B3[i] + A3[i] for i in range(3)]
sw = [2, 1, 0, 3, 4, 5]
S = [[MM[i][j] for j in sw] for i in sw]
ApB = [[a + b for a, b in zip(r, q)] for r, q in zip(A3, B3)]; AmB = [[a - b for a, b in zip(r, q)] for r, q in zip(A3, B3)]
check("F15A [3]: the printed 6 x 6 is (A B; B A) with rows 1, 3 and columns 1, 3 switched; -9 by definition",
      vtex(S) in x['stem'] and vtex(MM) in x['sol'] and cdet(S) == cdet(MM) == -9 and tex(M(A3)) in x['sol'] and tex(M(B3)) in x['sol'] and x['answer'] == [r'$-9$'])
check("F15A [3]: |A + B| = 9 and |A - B| = -1 as printed, and 9 * (-1) = -9",
      tex(M(ApB)) in x['sol'] and tex(M(AmB)) in x['sol'] and cdet(ApB) == 9 == 3 * 3 - 0 * 3 and cdet(AmB) == -1 == 1 * (3 + 4) - 2 * (-3 - 2) - 3 * (12 - 6)
      and r'1(3+4)-2(-3-2)-3(12-6)=7+10-18=-1' in x['sol'] and r'9\cdot(-1)=-9' in x['sol'])
_r.seed(15)
ok = True
for _ in range(30):
    a = [[_r.randint(-4, 4) for _ in range(3)] for _ in range(3)]; b = [[_r.randint(-4, 4) for _ in range(3)] for _ in range(3)]
    big = [a[i] + b[i] for i in range(3)] + [b[i] + a[i] for i in range(3)]
    ok = ok and cdet(big) == cdet([[u + v for u, v in zip(r, q)] for r, q in zip(a, b)]) * cdet([[u - v for u, v in zip(r, q)] for r, q in zip(a, b)])
check("F15A [3]: |(A B; B A)| = |A + B| |A - B| on 30 random pairs of 3 x 3 matrices", ok)
checked.add('F15A[3]')
x = fq('15', 1, '[1]')
D = [[[-2, 3, -2, -2], [-2, 0, -1, -1], [4, 0, 3, 4], [1, 3, 3, -1]], [[2, 3, 1, 4], [1, 4, -2, 5], [0, 0, 3, -1], [0, 0, 2, 1]], [[1, 2, 0, 1], [3, 4, 1, 1], [0, 1, 1, 2], [1, 1, 3, 4]]]
want = [-45, 25, -7]
for k in range(3):
    check(f"F15B [1]({k + 1}): the determinant is {want[k]}, by definition", vtex(D[k]) in x['parts'][k] and cdet(D[k]) == want[k] and x['answer'][k] == f'({k + 1}) ${want[k]}$')
m12, m42 = minor_of(D[0], 0, 1), minor_of(D[0], 3, 1)
check("F15B [1](1): along column 2, -3 * 13 + 3 * (-2) = -45; with every sign + it would be 33",
      cdet(m12) == 13 and cdet(m42) == -2 and vtex(m12) in x['sol'] and vtex(m42) in x['sol'] and -3 * 13 + 3 * -2 == -45 and 3 * 13 + 3 * -2 == 33 == 39 - 6
      and r'-3\cdot13+3\cdot(-2)=-45' in x['sol'] and r'$39-6=33$' in x['sol'])
check("F15B [1](2): block upper triangular: (8 - 3)(3 + 2) = 25, while the main diagonal gives 24", all(D[1][i][j] == 0 for i in (2, 3) for j in (0, 1))
      and (2 * 4 - 3 * 1) * (3 * 1 - (-1) * 2) == 25 and 2 * 4 * 3 * 1 == 24 and D[1][1][0] != 0 and r'(8-3)(3+2)=25' in x['sol'])
Aa, Bb = [[1, 2], [3, 4]], [[0, 1], [1, 1]]
check("F15B [1](3): (A B; B A) with A = (1 2; 3 4) and B = (0 1; 1 1): (5 - 12)(3 - 2) = -7, while |A|^2 - |B|^2 = 3",
      D[2] == [Aa[i] + Bb[i] for i in range(2)] + [Bb[i] + Aa[i] for i in range(2)] and tex(M(Aa)) in x['sol'] and tex(M(Bb)) in x['sol']
      and (1 * 5 - 3 * 4) * (1 * 3 - 1 * 2) == -7 and cdet(Aa) ** 2 - cdet(Bb) ** 2 == 3 and r'(5-12)(3-2)=-7' in x['sol'] and r'4-1=3' in x['sol'])
checked.add('F15B[1]')
x = fq('15', 1, '[2]')
_r.seed(151)
ok = True
for _ in range(20):
    A = [[_r.randint(-3, 3) for _ in range(6)] for _ in range(6)]
    d = cdet(A)
    s1 = [A[i] for i in (0, 4, 2, 3, 1, 5)]
    s2 = [[r[j] for j in (0, 4, 2, 3, 1, 5)] for r in s1]
    s3 = [A[i] for i in (1, 0, 3, 2, 4, 5)]
    s4 = [A[5]] + A[:5]
    ok = ok and cdet(s1) == -d and cdet(s2) == d and cdet(s3) == d and cdet(s4) == -d
check("F15B [2]: a row swap, a row and the same column swap, two row swaps and the last row moved to the top, on 20 random 6 x 6 matrices; with |A| = 7: -7, 7, 7, -7", ok
      and x['answer'] == [r'(1) $-7$', r'(2) $7$', r'(3) $7$', r'(4) $-7$'] and r'(-1)^5\cdot7=-7' in x['sol'])
checked.add('F15B[2]')

# ================= THE PARTS (14 Dec 2026): the Summary's new examples and the new practice problems =================
def atex(A, k):
    """an augmented matrix as the page writes it: k columns, a bar, then the rest"""
    return r'\left(\begin{array}{' + 'c' * k + '|' + 'c' * (len(A[0]) - k) + '}' + r'\\'.join('&'.join(fmt(v) for v in row) for row in A) + r'\end{array}\right)'
def herm_any(H):
    return all(complex(H[j][i]) == complex(H[i][j]).conjugate() for i in range(len(H)) for j in range(len(H)))
def rowop(Mx, i, j, k):
    """row i - k * row j"""
    W = [list(r) for r in Mx]
    W[i] = [x - k * y for x, y in zip(W[i], W[j])]
    return W
# ---- Part 1 ----
X, Y = rmat(2, 3), rmat(2, 3)
check("summary (Part 1): 3(A - 2B) - 2(A - B) = A - 4B", sub(scale(3, sub(X, scale(2, Y))), scale(2, sub(X, Y))) == sub(X, scale(4, Y))
      and r'$3(A-2B)-2(A-B)=A-4B$' in IDEAS)
mats = {'A': rmat(2, 3), 'B': rmat(3, 3), 'C': rmat(3, 1)}
dp = defined_products(mats)
check("summary (Part 1): with sizes 2x3, 3x3 and 3x1 exactly AB, AC, B^2 and BC are defined", dp == ['AB', 'AC', 'BB', 'BC']
      and [shape(mul(mats[x[0]], mats[x[1]])) for x in dp] == [(2, 3), (2, 1), (3, 3), (3, 1)]
      and r'AB\ (2\times3),\quad AC\ (2\times1)\\B^2\ (3\times3),\quad BC\ (3\times1)' in IDEAS and r'$A^2$, $BA$, $CA$, $CB$ and $C^2$' in IDEAS)
# ---- Part 2 ----
A = [[2 + 1j, -1], [3j, 4], [1 - 1j, -2j]]
check("summary (Part 2): the Hermitian conjugate example", ctex(A) + r'\\A^*=' + ctex(hconj(A)) in IDEAS
      and ctex(hconj(A)) == r'\begin{pmatrix}2-i&-3i&1+i\\-1&4&2i\end{pmatrix}')
H = [[2, 1 - 1j, 3j], [1 + 1j, -1, 4], [-3j, 4, 0]]
check("summary (Part 2): the Hermitian example is Hermitian", herm_any(H) and ctex(H) in IDEAS)
def H2(p, q, r):
    return [[complex(q + r), complex(p, q)], [complex(p * q, r), complex(2, p + r)]]
grid = [Fr(k, 2) for k in range(-8, 9)]
sols = [(p, q, r) for p in grid for q in grid for r in grid if herm_any(H2(p, q, r))]
check("summary (Part 2): the 2x2 example is Hermitian exactly for (p, q, r) = (0, 0, 0) and (1, 1, -1) (a grid of halves)", sols == [(0, 0, 0), (1, 1, -1)]
      and r'\begin{pmatrix}q+r&p+qi\\pq+ri&2+(p+r)i\end{pmatrix}' in IDEAS and r'p=0:\ H=' + ctex(H2(0, 0, 0)) in IDEAS and r'p=1:\ H=' + ctex(H2(1, 1, -1)) in IDEAS
      and r'$p+r=0$ (the corner is real), $pq=p$ and $r=-q$ (the mirror pair)' in IDEAS, sols)
Q5 = M([[3, -4], [4, 3]])
check("summary (Part 2): Q = (1/5)(3 -4; 4 3) is orthogonal", mul(T(Q5), Q5) == scale(25, eye(2)) and det_leibniz(Q5) == 25
      and r'Q=\frac{1}{5}' + tex(Q5) + r'\\Q^TQ=\frac{1}{25}' + tex(mul(T(Q5), Q5)) + '=I' in IDEAS)
V = [[1, 1j], [1j, 1]]
check("summary (Part 2): U = (1/sqrt2)(1 i; i 1) is unitary", [[sum(hconj(V)[i][k] * V[k][j] for k in range(2)) for j in range(2)] for i in range(2)] == [[2, 0], [0, 2]]
      and abs(cdet(V) / 2) == 1 and r'U=\frac{1}{\sqrt2}' + ctex(V) + r',\quad U^*=\frac{1}{\sqrt2}' + ctex(hconj(V)) in IDEAS
      and r'U^*U=\frac{1}{2}\begin{pmatrix}2&0\\0&2\end{pmatrix}=I' in IDEAS)
check("summary (Part 2): |1 + 2i|^2 = 5 but (1 + 2i)^2 = -3 + 4i; the conjugate of -2 + i is -2 - i",
      (1 + 2j) * (1 - 2j) == 5 and (1 + 2j) ** 2 == -3 + 4j and (-2 + 1j).conjugate() == -2 - 1j
      and r'$|1+2i|^2=5$, while $(1+2i)^2=-3+4i$' in WATCH and r'$\overline{-2+i}=-2-i$' in WATCH)
# ---- Part 3 ----
E5 = M([[2, 0, 0, 0, 0, 0], [4, 1, 3, 2, 0, 0], [3, 1, 5, 1, 0, 0], [6, 1, 2, 3, 0, 0], [7, 9, 4, 5, 6, 2], [2, 8, 1, 6, 5, 1]])
B3, B2 = M([[1, 3, 2], [1, 5, 1], [1, 2, 3]]), M([[6, 2], [5, 1]])
check("summary (Part 3): the class example of a block triangle, 2 * 1 * (-4) = -8", det_leibniz(E5) == -8 == 2 * det_leibniz(B3) * det_leibniz(B2)
      and det_leibniz(B3) == 1 and det_leibniz(B2) == -4 and all(E5[i][j] == 0 for i, j in ((0, 1), (0, 2), (0, 3), (0, 4), (0, 5), (1, 4), (1, 5), (2, 4), (2, 5), (3, 4), (3, 5)))
      and vtex(E5) in IDEAS and r'=2\cdot' + vtex(B3) + r'\cdot' + vtex(B2) + r'\\&=2\cdot1\cdot(-4)=-8' in IDEAS)
E2 = M([[2, 3, -1, 6], [3, 5, 2, -1], [-1, 2, 5, 3], [6, -1, 3, 2]])
E2s = [row[:2] + [row[3], row[2]] for row in E2]
E2s[2], E2s[3] = E2s[3], E2s[2]
Ab, Bb = M([[2, 3], [3, 5]]), M([[6, -1], [-1, 2]])
check("summary (Part 3): the class example of the block trick, columns 3, 4 and rows 3, 4 swapped: 52 * (-28) = -1456",
      det_leibniz(E2) == det_leibniz(E2s) == -1456 and [r[:2] for r in E2s[:2]] == Ab == [r[2:] for r in E2s[2:]] and [r[2:] for r in E2s[:2]] == Bb == [r[:2] for r in E2s[2:]]
      and det_leibniz(add(Ab, Bb)) == 52 and det_leibniz(sub(Ab, Bb)) == -28
      and vtex(E2) + r'\\&=' + vtex(E2s) + r'\\&=' + vtex(add(Ab, Bb)) + vtex(sub(Ab, Bb)) + r'\\&=52\cdot(-28)=-1456' in IDEAS
      and '$A=' + tex(Ab) + '$ and $B=' + tex(Bb) + '$' in IDEAS)
Mn = M([[min(i, j) for j in range(1, 5)] for i in range(1, 5)])
Rn = M([[1 if j >= i else 0 for j in range(4)] for i in range(4)])
check("summary (Part 3): the min(i,j) example, row k minus row k-1 from the bottom up: a triangle of 1s", det_leibniz(Mn) == 1
      and [[Mn[i][j] - (Mn[i - 1][j] if i else 0) for j in range(4)] for i in range(4)] == Rn and vtex(Mn) + r'\\&=' + vtex(Rn) + '=1' in IDEAS)
ok_s = True
for _ in range(30):
    n = rng.randint(1, 6)
    s_ = [Fr(rng.randint(-9, 9), rng.choice((1, 2))) for _ in range(n)]
    ok_s &= det_leibniz([[s_[min(i, j)] for j in range(n)] for i in range(n)]) == s_[0] * math.prod(s_[k] - s_[k - 1] for k in range(1, n))
check("summary (Part 3): entries s_min(i,j) give s1 (s2 - s1) ... (sn - s(n-1)), 30 random sequences", ok_s and r's_1(s_2-s_1)(s_3-s_2)\cdots(s_n-s_{n-1})' in IDEAS)
check("summary (Part 3): the rules include |A*| = conj|A| and the Vandermonde formula", okN['hdets'] and okN['vander3'] and r'|A^*|=\overline{|A|}' in IDEAS
      and r'\begin{vmatrix}1&a&a^2\\1&b&b^2\\1&c&c^2\end{vmatrix}=(b-a)(c-a)(c-b)' in IDEAS)
# ---- Part 4 ----
A = M([[1, 2, 0], [0, 1, 1], [1, 0, 2]])
check("summary (Part 4): the adjugate example: |A| = 4, its cofactors, adj A, and A^-1 = adj A / 4", det_leibniz(A) == 4
      and [cof(A, i, j) for i in range(3) for j in range(3)] == [2, 1, -1, -4, 2, 2, 2, -1, 1] and adj(A) == M([[2, -4, 2], [1, 2, -1], [-1, 2, 1]])
      and inv(A) == scale(Fr(1, 4), adj(A)) and tex(A) + r',\quad|A|=4' in IDEAS and r'\operatorname{adj}A=' + tex(adj(A)) + r'\\A^{-1}=\frac{1}{4}\operatorname{adj}A' in IDEAS
      and r'$2,1,-1$ (row 1), $-4,2,2$ (row 2) and $2,-1,1$ (row 3)' in IDEAS)
# ---- Part 6 ----
Mq, Mp = M([[3, 4], [1, 3]]), M([[1, 1], [1, 2]])
A = mul(Mq, inv(Mp))
check("summary (Part 6): P(1,1) -> P'(3,1) and Q(1,2) -> Q'(4,3) give A = (2 1; -1 2); R = 2P - Q = (1,0) -> (2,-1)",
      inv(Mp) == M([[2, -1], [-1, 1]]) and A == M([[2, 1], [-1, 2]]) and mul(A, col(1, 1)) == col(3, 1) and mul(A, col(1, 2)) == col(4, 3)
      and add(scale(2, col(1, 1)), scale(-1, col(1, 2))) == col(1, 0) and mul(A, col(1, 0)) == add(scale(2, col(3, 1)), scale(-1, col(4, 3))) == col(2, -1)
      and r'A&=' + tex(Mq) + tex(Mp) + r'^{-1}\\&=' + tex(Mq) + tex(inv(Mp)) + r'\\&=' + tex(A) in IDEAS)
check("summary (Part 6): R_120 = (1/2)(-1 -sqrt3; sqrt3 -1)", okN['rot120'] and r'R_{120^\circ}=\frac{1}{2}\begin{pmatrix}-1&-\sqrt3\\\sqrt3&-1\end{pmatrix}' in IDEAS)
# ---- Part 7 ----
Ae, be = M([[1, 1, 1], [1, 2, 3], [2, 3, 4]]), [Fr(2), Fr(5), Fr(7)]
aug = [r + [b] for r, b in zip(Ae, be)]
st = rowop(rowop(rowop(aug, 1, 0, 1), 2, 0, 2), 2, 1, 1)
check("summary (Part 7): the example's augmented matrix, row echelon form and roots (-1 + t, 3 - 2t, t)", atex(aug, 3) in IDEAS and atex(st, 3) in IDEAS
      and st[2] == [0, 0, 0, 0] and rank(Ae) == 2 and all(Av(Ae, [-1 + t, 3 - 2 * t, t]) == be for t in map(Fr, range(-5, 6)))
      and r'(x,y,z)=(-1+t,\ 3-2t,\ t)' in IDEAS)
check("summary (Part 7): with 8 in place of the last 7, the row (0 0 0 | 1): no roots", solve_sys(Ae, [Fr(2), Fr(5), Fr(8)]) is None
      and rowop(rowop(rowop([r + [b] for r, b in zip(Ae, (2, 5, 8))], 1, 0, 1), 2, 0, 2), 2, 1, 1)[2] == [0, 0, 0, 1] and r'$(0\ 0\ 0\mid1)$' in IDEAS)
# ---- Part 8 ----
A = M([[1, 2, -1], [2, 7, 1], [-1, 4, 9]])
L, D, U = ldu(A)
check("summary (Part 8): the LDU example, and |A| = 1 * 3 * 2 = 6", L == M([[1, 0, 0], [2, 1, 0], [-1, 2, 1]]) and D == diag(1, 3, 2)
      and U == M([[1, 2, -1], [0, 1, 1], [0, 0, 1]]) and det_leibniz(A) == 6 and tex(A) in IDEAS and tex(mul(D, U)) in IDEAS
      and r'L=' + tex(L) + r',\quad D=' + tex(D) + r'\\U=' + tex(U) in IDEAS)
check("summary (Part 8): the L^-1 formula", okN['linv3'] and r'\begin{pmatrix}1&0&0\\-l_{21}&1&0\\l_{21}l_{32}-l_{31}&-l_{32}&1\end{pmatrix}' in IDEAS)

# ---- the new practice problems ----
p = PROBS['5.1']
A = [[1 - 1j, 2, 3j], [-4, 2 + 5j, -1]]
Ab = [[complex(v).conjugate() for v in r] for r in A]
B = [[2j], [1 + 1j], [-3]]
C = M([[3, -1], [0, 2]])
check("P5.1: the conjugate, the Hermitian conjugate (3 x 2), B* and C* = C^T", ctex(A) in p['stem'] and ctex(Ab) in p['answer'][0] and ctex(Ab) in p['sol']
      and ctex(hconj(A)) in p['answer'][1] and ctex(hconj(A)) in p['sol'] and (len(hconj(A)), len(hconj(A)[0])) == (3, 2)
      and ctex(B) in p['stem'] and ctex(hconj(B)) in p['answer'][2] and tex(C) in p['stem'] and tex(T(C)) in p['answer'][2]
      and hconj(A)[2][1] == complex(A[1][2]).conjugate() == -1)
checked.add('5.1')
p = PROBS['5.2']
K = [[1, 1j], [1j, 2], [1 - 1j, 0]]
KT = [list(c) for c in zip(*K)]
KtK = [[sum(KT[i][k] * K[k][j] for k in range(3)) for j in range(2)] for i in range(2)]
KsK = [[sum(hconj(K)[i][k] * K[k][j] for k in range(3)) for j in range(2)] for i in range(2)]
check("P5.2: K^T K = (-2i 3i; 3i 3), symmetric but not Hermitian; K* K = (4 -i; i 5), Hermitian", ctex(K) in p['stem']
      and KtK == [[-2j, 3j], [3j, 3]] and KsK == [[4, -1j], [1j, 5]] and ctex(KtK) in p['answer'][0] and ctex(KsK) in p['answer'][1]
      and ctex(KT) in p['sol'] and ctex(hconj(K)) in p['sol'] and herm_any(KsK) and not herm_any(KtK) and KtK == [list(c) for c in zip(*KtK)])
checked.add('5.2')
p = PROBS['5.3']
def H53(a, b, c, d):
    return [[complex(a + 2), complex(a, 2), complex(c, 1)], [complex(a * b, -2), complex(2 * b), complex(b, d)],
            [complex(2 - d, -1), complex(c + 1, -a), complex(c - 1)]]
g = range(-6, 7)
sols = [(a, b, c, d) for a in g for b in g for c in g for d in g if herm_any(H53(a, b, c, d))]
gh = [Fr(k, 2) for k in range(-6, 7)]
same = all(herm_any(H53(a, b, c, d)) == (a * b == a and c + d == 2 and b == c + 1 and d == a) for a in gh for b in gh for c in gh for d in gh)
check("P5.3: Hermitian exactly when pq = p, r + s = 2, q = r + 1, s = p; the two cases (0,3,2,0) and (2,1,0,2)", sols == [(0, 3, 2, 0), (2, 1, 0, 2)] and same
      and r'\begin{pmatrix}p+2&p+2i&r+i\\pq-2i&2q&q+si\\2-s-i&r+1-pi&r-1\end{pmatrix}' in p['stem'] and p['answer'][0] == r'(1) $pq=p$, $r+s=2$, $q=r+1$ and $s=p$'
      and ctex(H53(0, 3, 2, 0)) in p['answer'][1] and ctex(H53(0, 3, 2, 0)) in p['sol'] and ctex(H53(2, 1, 0, 2)) in p['answer'][2] and ctex(H53(2, 1, 0, 2)) in p['sol'], sols)
checked.add('5.3')
p = PROBS['5.4']
def Q54(a, b):
    return M([[1, 2, a], [2, 1, b], [2, -2, 1]])          # 3Q
gq = [Fr(k, 2) for k in range(-12, 13)]
sols = [(a, b) for a in gq for b in gq if mul(T(Q54(a, b)), Q54(a, b)) == scale(9, eye(3))]
Q3 = Q54(2, -2)
ok54 = all(mul(T(Q54(a, b)), Q54(a, b))[0][2] == a + 2 * b + 2 and mul(T(Q54(a, b)), Q54(a, b))[1][2] == 2 * a + b - 2
           and mul(T(Q54(a, b)), Q54(a, b))[2][2] == a * a + b * b + 1 for a, b in ((Fr(rng.randint(-9, 9)), Fr(rng.randint(-9, 9))) for _ in range(10)))
check("P5.4: orthogonal only for a = 2, b = -2; Q^-1 = Q^T = Q; |Q| = -27/27 = -1", sols == [(2, -2)] and ok54
      and inv(scale(Fr(1, 3), Q3)) == scale(Fr(1, 3), T(Q3)) == scale(Fr(1, 3), Q3) and det_leibniz(Q3) == -27 == -3 - 12 - 12
      and p['answer'][0] == r'(1) $a=2$, $b=-2$' and r'\frac{1}{3}' + tex(Q3) in p['answer'][1] and r'\frac{1}{3}' + tex(Q3) in p['sol']
      and r'\frac{1}{27}' + vtex(Q3) + r'\\&=\frac{-3-12-12}{27}=-1' in p['sol'] and p['answer'][2] == r'(3) $-1$', sols)
checked.add('5.4')
p = PROBS['5.5']
V, W = [[3, 4j], [4j, 3]], [[1, 1], [0, 1]]
VsV = [[sum(hconj(V)[i][k] * V[k][j] for k in range(2)) for j in range(2)] for i in range(2)]
WtW = [[sum(W[k][i] * W[k][j] for k in range(2)) for j in range(2)] for i in range(2)]
Hs = [[1, 1 - 1j, 0], [1 + 1j, 2, 1j], [0, -1j, 0]]        # a Hermitian matrix
dH = cdet(Hs)
check("P5.5: U*U = I with |U| = 1; W*W != I though |W| = 1; |3H| = 27|H|, |H*| = |H|, |H^-1| = 1/|H|; 3H and H^2 Hermitian, iH not",
      VsV == [[25, 0], [0, 25]] and cdet(V) == 25 and WtW == [[1, 1], [1, 2]] and cdet(W) == 1
      and r'\frac{1}{5}' + ctex(V) in p['stem'] and ctex(W) in p['stem'] and ctex(WtW) in p['answer'][1] and r'\frac{1}{5}' + ctex(hconj(V)) in p['sol'] and r'U^*U&=\frac{1}{25}\begin{pmatrix}9+16&12i-12i\\-12i+12i&16+9\end{pmatrix}\\&=I' in p['sol']
      and herm_any(Hs) and dH.imag == 0 and cdet([[3 * v for v in r] for r in Hs]) == 27 * dH and cdet(hconj(Hs)) == dH.conjugate() == dH
      and 3 ** 3 * (-2) == -54 and herm_any([[3 * v for v in r] for r in Hs]) and herm_any([[sum(Hs[i][k] * Hs[k][j] for k in range(3)) for j in range(3)] for i in range(3)])
      and not herm_any([[1j * v for v in r] for r in Hs])
      and p['answer'][2] == r'(3) $|3H|=-54$, $|H^*|=-2$, $|H^{-1}|=-\frac{1}{2}$' and p['answer'][3] == r'(4) $3H$ and $H^2$; not $iH$')
checked.add('5.5')
p = PROBS['2.8']
A28, B28 = M([[1, -2, 0], [3, 1, 4]]), M([[5, -3], [2, 1]])
C28 = [[2, -1j, 1 + 1j], [3, 4, -1], [2j, 1, -1 + 1j]]
D28 = M([[0, 0, 0, 3], [0, 0, 2, 1], [0, -1, 4, 5], [2, 6, 1, -2]])
Drev, minor3 = D28[::-1], M([[0, 0, 3], [0, 2, 1], [-1, 4, 5]])
check("P2.8: only B, C, D are square; |B| = 11; row 3 of C is i times row 1, |C| = 0; |D| = -12 both ways",
      shape(A28) == (2, 3) and det_leibniz(B28) == 11 and all(C28[2][j] == 1j * C28[0][j] for j in range(3)) and cdet(C28) == 0
      and det_leibniz(D28) == -12 == det_leibniz(Drev) and all(Drev[i][j] == 0 for i in range(4) for j in range(i))
      and det_leibniz(minor3) == 6 == -1 * det2(M([[0, 3], [2, 1]])) and -2 * det_leibniz(minor3) == -12
      and tex(A28) in p['stem'] and tex(B28) in p['stem'] and ctex(C28) in p['stem'] and tex(D28) in p['stem']
      and vtex(Drev) + r'\\&=2\cdot(-1)\cdot2\cdot3=-12' in p['sol'] and '-2' + vtex(minor3) in p['sol']
      and [x.split(' ', 1)[1] for x in p['answer'][1:]] == ['$11$', '$0$', '$-12$'])
checked.add('2.8')
p = PROBS['2.9']
F = M([[3, 1, 0, 0, 0], [2, 1, 0, 0, 0], [4, -1, 1, 2, 0], [0, 5, 3, 1, 1], [7, 2, 0, 1, 2]])
Hd = M([[1, 2, 0, 2], [-1, 3, -2, 1], [1, -2, 3, -1], [2, 0, 2, 1]])
Hw = [row[:2] + [row[3], row[2]] for row in Hd]
Hw[2], Hw[3] = Hw[3], Hw[2]
A9, B9 = M([[1, 2], [-1, 3]]), M([[2, 0], [1, -2]])
check("P2.9 (1): a block triangle, 1 * (-11) = -11", det_leibniz(F) == -11 == det_leibniz(M([[3, 1], [2, 1]])) * det_leibniz(M([[1, 2, 0], [3, 1, 1], [0, 1, 2]]))
      and all(F[i][j] == 0 for i in range(2) for j in range(2, 5)) and vtex(F) in p['parts'][0] and p['answer'][0] == r'(1) $-11$')
check("P2.9 (2): two swaps show A B over B A: |A+B||A-B| = 3 * (-1) = -3", det_leibniz(Hd) == det_leibniz(Hw) == -3
      and [r[:2] for r in Hw[:2]] == A9 == [r[2:] for r in Hw[2:]] and [r[2:] for r in Hw[:2]] == B9 == [r[:2] for r in Hw[2:]]
      and det_leibniz(add(A9, B9)) == 3 and det_leibniz(sub(A9, B9)) == -1 and vtex(Hd) in p['parts'][1] and vtex(Hw) in p['sol']
      and vtex(add(A9, B9)) + vtex(sub(A9, B9)) in p['sol'] and p['answer'][1] == r'(2) $-3$')
checked.add('2.9')
p = PROBS['2.10']
An = lambda n: M([[min(i, j) ** 2 for j in range(1, n + 1)] for i in range(1, n + 1)])
check("P2.10: |A_n| = 1 * 3 * 5 ... (2n - 1) for n = 1 to 6, and |A_4| = 105",
      all(det_leibniz(An(n)) == math.prod(2 * k - 1 for k in range(1, n + 1)) for n in range(1, 7)) and det_leibniz(An(4)) == 105 and tex(An(4)) in p['stem']
      and vtex([[An(4)[i][j] - (An(4)[i - 1][j] if i else 0) for j in range(4)] for i in range(4)]) + r'=1\cdot3\cdot5\cdot7=105' in p['sol'])
checked.add('2.10')
p = PROBS['2.11']
def M211(a):
    return M([[1, 2, -1, 1], [2, a + 3, -1, 2], [1, a + 1, a + 1, 3], [-1, -2, a + 2, a - 1]])
ok211 = True
for a in map(Fr, range(-6, 7)):
    X = rowop(rowop(rowop(M211(a), 1, 0, 2), 2, 0, 1), 3, 0, -1)
    ok211 &= X == M([[1, 2, -1, 1], [0, a - 1, 1, 0], [0, a - 1, a + 2, 2], [0, 0, a + 1, a]])
    X = rowop(rowop(X, 2, 1, 1), 3, 2, 1)
    ok211 &= X == M([[1, 2, -1, 1], [0, a - 1, 1, 0], [0, 0, a + 1, 2], [0, 0, 0, a - 2]]) and det_leibniz(M211(a)) == (a - 1) * (a + 1) * (a - 2)
check("P2.11: the row operations of the solution, and |M| = (a - 1)(a + 1)(a - 2) at 13 values of a (it is at most a cubic)", ok211
      and r'\begin{pmatrix}1&2&-1&1\\2&a+3&-1&2\\1&a+1&a+1&3\\-1&-2&a+2&a-1\end{pmatrix}' in p['stem']
      and r'\begin{vmatrix}1&2&-1&1\\0&a-1&1&0\\0&a-1&a+2&2\\0&0&a+1&a\end{vmatrix}' in p['sol']
      and r'\begin{vmatrix}1&2&-1&1\\0&a-1&1&0\\0&0&a+1&2\\0&0&0&a-2\end{vmatrix}' in p['sol']
      and [a for a in range(-9, 10) if det_leibniz(M211(Fr(a))) == 0] == [-1, 1, 2])
checked.add('2.11')
p = PROBS['2.12']
V1 = M([[1, -1, 1], [1, 2, 4], [1, 3, 9]])
check("P2.12 (1): the Vandermonde determinant of -1, 2, 3 is 3 * 4 * 1 = 12", det_leibniz(V1) == 12 == (2 + 1) * (3 + 1) * (3 - 2)
      and (18 - 12) + (9 - 4) + (3 - 2) == 12 and vtex(V1) in p['parts'][0] and p['answer'][0] == r'(1) $12$')
check("P2.12 (2): the determinant is 3(t - 1)(4 - t), 0 exactly at t = 1 and t = 4",
      all(det_leibniz(M([[1, 1, 1], [1, t, t * t], [1, 4, 16]])) == 3 * (t - 1) * (4 - t) for t in range(-6, 7))
      and [t for t in range(-20, 21) if det_leibniz(M([[1, 1, 1], [1, t, t * t], [1, 4, 16]])) == 0] == [1, 4] and p['answer'][1] == r'(2) $t=1$ and $t=4$')
checked.add('2.12')
p = PROBS['6.1']
A61, B61, C61, D61 = M([[2, -1], [0, 3], [1, 4]]), M([[4, 6], [2, 3]]), M([[3, 5], [1, 2]]), M([[1, 2, 3], [0, 1, 1], [1, 3, 4]])
check("P6.1: A is 3 x 2; |B| = 0, |C| = 1, |D| = 0 (row 3 = row 1 + row 2); only C^-1 = (2 -5; -1 3)",
      shape(A61) == (3, 2) and det_leibniz(B61) == 0 and det_leibniz(C61) == 1 and det_leibniz(D61) == 0 and D61[2] == [a + b for a, b in zip(D61[0], D61[1])]
      and inv(B61) is None and inv(D61) is None and inv(C61) == M([[2, -5], [-1, 3]]) and tex(inv(C61)) in p['answer'][2] and mul(C61, inv(C61)) == eye(2)
      and all(tex(X) in p['stem'] for X in (A61, B61, C61, D61)))
checked.add('6.1')
p = PROBS['6.2']
A62 = M([[2, 1, 0], [1, 1, 1], [0, 2, 3]])
check("P6.2: |A| = -1, the nine cofactors, adj A, and A^-1 = -adj A", det_leibniz(A62) == -1
      and [cof(A62, i, j) for i in range(3) for j in range(3)] == [1, -3, 2, -3, 6, -4, 1, -2, 1]
      and adj(A62) == M([[1, -3, 1], [-3, 6, -2], [2, -4, 1]]) and inv(A62) == scale(-1, adj(A62)) == M([[-1, 3, -1], [3, -6, 2], [-2, 4, -1]])
      and tex(A62) in p['stem'] and tex(adj(A62)) in p['answer'][1] and tex(adj(A62)) in p['sol'] and tex(inv(A62)) in p['answer'][2] and tex(inv(A62)) in p['sol']
      and r'C_{11}=1,\ C_{12}=-3,\ C_{13}=2\\&C_{21}=-3,\ C_{22}=6,\ C_{23}=-4\\&C_{31}=1,\ C_{32}=-2,\ C_{33}=1' in p['sol']
      and mul(A62, inv(A62)) == eye(3) and (2 * -1 + 1 * 3, 2 * 3 + 1 * -6, 2 * -1 + 1 * 2) == (1, 0, 0))
checked.add('6.2')
p = PROBS['6.3']
B63 = M([[1, 2, 1], [1, 3, 2], [2, 4, 3]])
s1 = rowop(rowop([r + e for r, e in zip(B63, eye(3))], 1, 0, 1), 2, 0, 2)
s2 = rowop(rowop(s1, 1, 2, 1), 0, 2, 1)
s3 = rowop(s2, 0, 1, 2)
check("P6.3: the three stages of (B | I), B^-1 = (1 -2 1; 1 1 -1; -2 0 1), and x = B^-1 (1,0,2) = (3,-1,0)",
      all(atex(s, 3) in p['sol'] for s in (s1, s2, s3)) and [r[:3] for r in s3] == eye(3) and [r[3:] for r in s3] == inv(B63)
      and inv(B63) == M([[1, -2, 1], [1, 1, -1], [-2, 0, 1]]) and tex(inv(B63)) in p['answer'][0]
      and mul(inv(B63), col(1, 0, 2)) == col(3, -1, 0) and mul(B63, col(3, -1, 0)) == col(1, 0, 2) and tex(B63) in p['stem'])
checked.add('6.3')
p = PROBS['8.1']
A81 = M([[1, 2], [3, -2]])
Mm, Mp = M([[1, 3], [2, 1]]), M([[5, 5], [-1, 7]])
b81, a81 = 15 - 10, Fr(5 - 7, 2)              # R' = 2P' + Q' = (10 + b, 2a + 7) = (15, 5)
check("P8.1: R = (5,5), a = -1, b = 5; A = M'M^-1 = (1 2; 3 -2); S = A^-1 (4,4) = (2,1)",
      (2 * 1 + 3, 2 * 2 + 1) == (5, 5) and (a81, b81) == (-1, 5) and mul(A81, col(1, 2)) == col(5, a81) and mul(A81, col(3, 1)) == col(b81, 7)
      and mul(A81, col(5, 5)) == col(15, 5) and inv(Mm) == scale(Fr(1, 5), M([[-1, 3], [2, -1]])) and mul(Mp, inv(Mm)) == A81
      and scale(5, mul(Mp, inv(Mm))) == M([[-5 + 10, 15 - 5], [1 + 14, -3 - 7]]) and inv(A81) == scale(Fr(1, 8), M([[2, 2], [3, -1]]))
      and mul(inv(A81), col(4, 4)) == col(2, 1) and tex(Mm) in p['sol'] and tex(Mp) in p['sol'] and tex(A81) in p['answer'][1]
      and p['answer'][0] == r'(1) $\mathrm R(5,5)$, $a=-1$, $b=5$' and p['answer'][2] == r'(3) $\mathrm S(2,1)$')
checked.add('8.1')
p = PROBS['8.2']
th = 2 * math.pi / 3
R120f = [[math.cos(th), -math.sin(th)], [math.sin(th), math.cos(th)]]
ap = lambda Rm, v: [Rm[0][0] * v[0] + Rm[0][1] * v[1], Rm[1][0] * v[0] + Rm[1][1] * v[1]]
s3 = math.sqrt(3)
near = lambda u, v: all(math.isclose(x, y, abs_tol=1e-12) for x, y in zip(u, v))
R90, A82 = M([[0, -1], [1, 0]]), M([[1, 1], [0, 2]])
check("P8.2: (2,-4) turns to (-1 + 2 sqrt3, 2 + sqrt3); (2,0) turns to (-1, sqrt3); R_90 A = (0 -2; 1 1) sends (1,1) to (-2,2)",
      near(ap(R120f, (2, -4)), (-1 + 2 * s3, 2 + s3)) and near(ap([[R120f[0][0], R120f[1][0]], [R120f[0][1], R120f[1][1]]], (-1, s3)), (2, 0))
      and near(ap(R120f, (2, 0)), (-1, s3)) and near((0.5 * (-2 + 4 * s3), 0.5 * (2 * s3 + 4)), (-1 + 2 * s3, 2 + s3))
      and mul(R90, A82) == M([[0, -2], [1, 1]]) and mul(mul(R90, A82), col(1, 1)) == col(-2, 2) == mul(R90, mul(A82, col(1, 1)))
      and r'\frac{1}{2}\begin{pmatrix}-1&-\sqrt3\\\sqrt3&-1\end{pmatrix}' in p['answer'][0] and p['answer'][1] == r'(2) $(-1+2\sqrt3,\ 2+\sqrt3)$'
      and p['answer'][2] == r'(3) $(2,0)$' and tex(R90) + tex(A82) + r'\\&=' + tex(mul(R90, A82)) in p['sol'])
checked.add('8.2')
p = PROBS['8.3']
A3 = M([[2, -2, 1], [1, 2, 2], [2, 1, -2]])          # 3A
Sp_, Tp_ = scale(Fr(1, 3), mul(A3, col(1, 2, 2))), scale(Fr(1, 3), mul(A3, col(3, 0, 1)))
check("P8.3: A^T A = I; S' = (0,3,0), T' = (7/3, 5/3, 4/3); |S'T'| = |ST| = 3", mul(T(A3), A3) == scale(9, eye(3))
      and Sp_ == col(0, 3, 0) and Tp_ == col(Fr(7, 3), Fr(5, 3), Fr(4, 3)) and sum(v[0] ** 2 for v in sub(Tp_, Sp_)) == 9 == sum(v[0] ** 2 for v in sub(col(3, 0, 1), col(1, 2, 2)))
      and r'\frac{1}{3}' + tex(A3) in p['stem'] and p['answer'][1] == r'(2) $3$')
checked.add('8.3')
p = PROBS['3.1']
A31, b31 = M([[1, 2, -1], [2, 3, 1], [-1, 1, 2]]), [Fr(3), Fr(7), Fr(4)]
aug = [r + [b] for r, b in zip(A31, b31)]
st1 = rowop(rowop(aug, 1, 0, 2), 2, 0, -1)
st2 = rowop(st1, 2, 1, -3)
check("P3.1: the augmented matrix, the row echelon form, the roots (0,2,1) and |A| = -10", atex(aug, 3) in p['sol'] and atex(st1, 3) in p['sol']
      and atex(st2, 3) in p['sol'] and atex(st2, 3) in p['answer'][1] and solve_sys(A31, b31) == ([0, 2, 1], []) and Av(A31, [0, 2, 1]) == b31
      and det_leibniz(A31) == -10 == st2[0][0] * st2[1][1] * st2[2][2] and tex(A31) in p['answer'][0]
      and tex(A31) + r'\begin{pmatrix}x\\y\\z\end{pmatrix}=' + tex(col(*b31)) in p['sol'])
checked.add('3.1')
p = PROBS['3.2']
A32, b32 = M([[1, 2, -1, 1], [2, 4, -1, 3], [-1, -2, 3, 1]]), [Fr(1), Fr(4), Fr(3)]
aug = [r + [b] for r, b in zip(A32, b32)]
st = rowop(rowop(aug, 1, 0, 2), 2, 0, -1)
st2 = rowop(st, 2, 1, 2)
check("P3.2: the row echelon form, both ranks 2, and the roots (3 - 2s - 2t, s, 2 - t, t)", atex(st2, 4) in p['sol'] and atex(st2, 4) in p['answer'][0]
      and st[1][2:] == [1, 1, 2] and st[2][2:] == [2, 2, 4] and st2[2] == [0] * 5 and rank(A32) == 2 == rank(aug) and len(solve_sys(A32, b32)[1]) == 2
      and all(Av(A32, [3 - 2 * s - 2 * t, s, 2 - t, t]) == b32 for s in map(Fr, range(-3, 4)) for t in map(Fr, range(-3, 4))))
checked.add('3.2')
p = PROBS['3.3']
ok33 = True
for a in map(Fr, range(-6, 9)):
    A_, b_ = M([[1, 1, 1], [1, 2, a], [2, 3, a * a - 3 * a + 4]]), [Fr(1), Fr(3), a + 1]
    aug = [r + [b] for r, b in zip(A_, b_)]
    st = rowop(rowop(aug, 1, 0, 1), 2, 0, 2)
    st2 = rowop(st, 2, 1, 1)
    ok33 &= st[2] == [0, 1, a * a - 3 * a + 2, a - 1] and st2[2] == [0, 0, (a - 1) * (a - 3), a - 3] and det_leibniz(A_) == (a - 1) * (a - 3)
    sol = solve_sys(A_, b_)
    if a not in (1, 3):
        ok33 &= sol == ([-1 / (a - 1), 1, 1 / (a - 1)], [])
    elif a == 3:
        ok33 &= sol is not None and len(sol[1]) == 1 and all(Av(A_, [-1 + t, 2 - 2 * t, t]) == b_ for t in map(Fr, range(-4, 5)))
    else:
        ok33 &= sol is None and rank(A_) == 2 and rank(aug) == 3
check("P3.3: the row echelon form at 15 values of a, |A| = (a - 1)(a - 3): unique roots unless a = 1 or 3, a parameter at a = 3, none at a = 1", ok33
      and r'\left(\begin{array}{ccc|c}1&1&1&1\\0&1&a-1&2\\0&0&(a-1)(a-3)&a-3\end{array}\right)' in p['sol'] and r'(a^2-3a+4)z=a+1' in p['stem'])
checked.add('3.3')
p = PROBS['3.4']
cases = [(M([[1, 2, 0, 3], [0, 0, 1, -1], [0, 0, 0, 0]]), (2, 2)), (M([[1, -1, 2, 0], [0, 1, 1, 2], [0, 0, 0, 5]]), (2, 3)),
         (M([[2, 1, 1, 6], [0, 3, -1, 4], [0, 0, 4, 8]]), (3, 3)), (M([[1, 0, 2, 1], [0, 1, -1, 2], [0, 0, 1, 3], [0, 0, 0, 0]]), (3, 3))]
Ar, br = (lambda W_: [r[:3] for r in W_]), (lambda W_: [r[3] for r in W_])
check("P3.4: the ranks of the four row echelon forms, and their roots",
      all(atex(W_, 3) in p['parts'][k] and (rank(Ar(W_)), rank(W_)) == rr for k, (W_, rr) in enumerate(cases))
      and all(Av(Ar(cases[0][0]), [3 - 2 * t, t, -1]) == br(cases[0][0]) for t in map(Fr, range(-4, 5)))
      and solve_sys(Ar(cases[1][0]), br(cases[1][0])) is None
      and solve_sys(Ar(cases[2][0]), br(cases[2][0])) == ([1, 2, 2], []) and solve_sys(Ar(cases[3][0]), br(cases[3][0])) == ([-5, 5, 3], []))
checked.add('3.4')
p = PROBS['9.1']
A91 = M([[2, -1, 3], [4, 1, 5], [2, -7, 9]])
L, D, U = ldu(A91)
check("P9.1: l21 = 2, l31 = 1, l32 = -2; D = diag(2,3,4); U; |A| = 24", L == M([[1, 0, 0], [2, 1, 0], [1, -2, 1]]) and D == diag(2, 3, 4)
      and U == M([[1, Fr(-1, 2), Fr(3, 2)], [0, 1, Fr(-1, 3)], [0, 0, 1]]) and det_leibniz(A91) == 24 and mul(mul(L, D), U) == A91
      and tex(mul(D, U)) in p['answer'][0] and all(tex(X) in p['answer'][1] for X in (L, D, U))
      and tex(rowop(rowop(A91, 1, 0, 2), 2, 0, 1)) in p['sol'] and tex(mul(D, U)) in p['sol'] and tex(A91) in p['stem'])
checked.add('9.1')
p = PROBS['9.2']
A92 = M([[2, 6, -2], [6, 17, -8], [-2, -8, 1]])
L, D, U = ldu(A92)
Li, Ai = inv(L), inv(A92)
check("P9.2: L, D = diag(2,-1,3), U = L^T; L^-1 with 7 in the corner; A^-1 = (1/6)(47 -10 14; -10 2 -4; 14 -4 2)",
      L == M([[1, 0, 0], [3, 1, 0], [-1, 2, 1]]) and D == diag(2, -1, 3) and U == T(L) and Li == M([[1, 0, 0], [-3, 1, 0], [7, -2, 1]])
      and inv(D) == diag(Fr(1, 2), -1, Fr(1, 3)) and Ai == scale(Fr(1, 6), M([[47, -10, 14], [-10, 2, -4], [14, -4, 2]]))
      and Ai == mul(mul(inv(U), inv(D)), Li) and inv(U) == T(Li) and mul(inv(D), Li) == M([[Fr(1, 2), 0, 0], [3, -1, 0], [Fr(7, 3), Fr(-2, 3), Fr(1, 3)]])
      and tex(L) in p['answer'][0] and tex(Li) in p['answer'][1] and r'\frac{1}{6}' + tex(M([[47, -10, 14], [-10, 2, -4], [14, -4, 2]])) in p['answer'][2]
      and tex(mul(inv(D), Li)) in p['sol'] and tex(T(Li)) in p['sol'] and r'\frac{1}{6}(94-60-28)=1' in p['sol'] and tex(A92) in p['stem']
      and tex(rowop(rowop(A92, 1, 0, 3), 2, 0, -1)) in p['sol'] and tex(mul(D, U)) in p['sol'])
checked.add('9.2')

# ================= FOLLOW-UP 16-A AND 16-B (17 Dec 2026): determinants of products and powers, a patterned n x n, the sweeping-out method =================
class QS:  # a + b*sqrt(k), exact
    def __init__(self, k, a, b=0): self.k, self.a, self.b = k, Fr(a), Fr(b)
    def _w(self, o): return o if isinstance(o, QS) else QS(self.k, o)
    def __add__(self, o): o = self._w(o); return QS(self.k, self.a + o.a, self.b + o.b)
    __radd__ = __add__
    def __mul__(self, o): o = self._w(o); return QS(self.k, self.a * o.a + self.k * self.b * o.b, self.a * o.b + self.b * o.a)
    __rmul__ = __mul__
    def __neg__(self): return QS(self.k, -self.a, -self.b)
    def __sub__(self, o): return self + (-self._w(o))
    __rsub__ = lambda self, o: self._w(o) - self
    def __eq__(self, o): o = self._w(o); return self.a == o.a and self.b == o.b
    __hash__ = None
def pdet_(A):  # from the definition, for any numbers that add and multiply
    tot = 0
    for p in itertools.permutations(range(len(A))):
        sgn = 1
        for i in range(len(p)):
            for j in range(i + 1, len(p)):
                if p[i] > p[j]:
                    sgn = -sgn
        term = sgn
        for i in range(len(p)):
            term = term * A[i][p[i]]
        tot = tot + term
    return tot
x = fq('16', 0, '[1]')
A = mul(M([[1, 0, 0], [2, 1, 0], [-1, 3, 1]]), M([[2, 1, -1], [0, 1, 2], [0, 0, 1]]))
B = mul(M([[1, 0, 0], [-2, 1, 0], [1, 1, 1]]), M([[-5, 2, 1], [0, 1, 3], [0, 0, 1]]))
check("F16A [1]: test matrices, 3 x 3 with |A| = 2 and |B| = -5, not triangular", det_leibniz(A) == 2 and det_leibniz(B) == -5 and A[0][2] != 0 and A[2][0] != 0)
check("F16A [1](1): |3A| = 3^3 * 2 = 54, from the matrix", det_leibniz(scale(3, A)) == 54 and x['answer'][0] == r'(1) $54$' and r'|3A|=3^3|A|=27\cdot2=54' in x['sol'])
check("F16A [1](2): |-A^2 B| = (-1)^3 * 4 * (-5) = 20, from the matrices", det_leibniz(scale(-1, mul(mul(A, A), B))) == 20 and x['answer'][1] == r'(2) $20$'
      and r'-1\cdot4\cdot(-5)=20' in x['sol'])
P = mul(T(A), inv(B))
check("F16A [1](3): |sqrt3 A^T B^-1| = -6 sqrt3 / 5, from the matrix with every entry times sqrt 3, exactly", pdet_([[QS(3, 0, v) for v in r] for r in P]) == QS(3, 0, Fr(-6, 5))
      and det_leibniz(P) == Fr(-2, 5) and x['answer'][2] == r'(3) $-\frac{6\sqrt{3}}{5}$' and r'3\sqrt{3}\cdot2\cdot\left(-\frac{1}{5}\right)\\&=-\frac{6\sqrt{3}}{5}' in x['sol'])
checked.add('F16A[1]')
x = fq('16', 0, '[2]')
def f16(n, v):  # (i, j) is v on the diagonal, else j + 1, for j < n; the last column 1s; the last row 2, 3, ..., n, 1
    return [[(v if i == j else Fr(j + 2)) if j < n - 1 else Fr(1) for j in range(n)] for i in range(n - 1)] + [[Fr(j + 2) for j in range(n - 1)] + [Fr(1)]]
xs = [Fr(v) for v in (-4, -1, 0, 1, 3, 6)] + [Fr(1, 3), Fr(-5, 2)]
ok = all(det_leibniz(f16(n, v)) == math.prod((v - k for k in range(2, n + 1)), start=Fr(1)) for n in range(2, 8) for v in xs)
steps = True
for n in range(3, 8):
    for v in xs:
        Sw = [[r[n - 1]] + r[1:n - 1] + [r[0]] for r in f16(n, v)]
        Rd = [Sw[0]] + [[a - b for a, b in zip(r, Sw[0])] for r in Sw[1:]]
        steps = steps and det_leibniz(Sw) == -det_leibniz(f16(n, v)) and det_leibniz(Rd) == det_leibniz(Sw) and all(Rd[i][j] == 0 for i in range(n) for j in range(i)) \
            and [Rd[k][k] for k in range(n)] == [1] + [v - (k + 2) for k in range(1, n - 1)] + [2 - v]  # 0-based k: row k + 1 keeps x - (k + 2)
check("F16A [2]: |A| = (x-2)(x-3)...(x-n) from the definition, n = 2..7 at eight x; the switch and row steps leave 1, x-3, ..., x-n, 2-x on the diagonal", ok and steps
      and x['answer'] == [r'$|A|=(x-2)(x-3)\cdots(x-n)$'])
check("F16A [2]: the printed matrices and the formula", r'\begin{vmatrix}x&3&4&\cdots&n&1\\2&x&4&\cdots&n&1\\2&3&x&\cdots&n&1\\\vdots&\vdots&\vdots&\ddots&\vdots&\vdots\\2&3&4&\cdots&x&1\\2&3&4&\cdots&n&1\end{vmatrix}' in x['stem']
      and r'\begin{vmatrix}1&3&4&\cdots&n&x\\1&x&4&\cdots&n&2\\1&3&x&\cdots&n&2\\\vdots&\vdots&\vdots&\ddots&\vdots&\vdots\\1&3&4&\cdots&x&2\\1&3&4&\cdots&n&2\end{vmatrix}' in x['sol']
      and r'\begin{vmatrix}1&3&4&\cdots&n&x\\0&x-3&0&\cdots&0&2-x\\0&0&x-4&\cdots&0&2-x\\\vdots&\vdots&\vdots&\ddots&\vdots&\vdots\\0&0&0&\cdots&x-n&2-x\\0&0&0&\cdots&0&2-x\end{vmatrix}' in x['sol']
      and r'|A|&=-(x-3)\cdots(x-n)\,(2-x)\\&=(x-2)(x-3)\cdots(x-n)' in x['sol'])
checked.add('F16A[2]')
x = fq('16', 0, '[3]')
rop = lambda G, i, j, c: [[a + c * b for a, b in zip(r, G[j])] if k == i else list(r) for k, r in enumerate(G)]
rsc = lambda G, i, c: [[c * a for a in r] if k == i else list(r) for k, r in enumerate(G)]
S0 = M([[2, 1, -1, -1], [1, -1, 2, -1], [-1, 3, 1, 8]])
G1 = [S0[1], S0[0], S0[2]]
G2 = rop(rop(G1, 1, 0, -2), 2, 0, 1)
G3 = rop(rop(rop(G2, 1, 2, -1), 0, 1, 1), 2, 1, -2)
G4 = rop(rop(rsc(G3, 2, Fr(1, 19)), 0, 2, 6), 1, 2, 8)
check("F16A [3]: each printed step is the row operations it names, ending at (I | (-1, 2, 1))", G4 == M([[1, 0, 0, -1], [0, 1, 0, 2], [0, 0, 1, 1]])
      and all(atex(G, 3) in x['sol'] for G in (G1, G2, G3, G4)) and r'\begin{cases}2x+y-z=-1\\x-y+2z=-1\\-x+3y+z=8\end{cases}' in x['stem'])
check("F16A [3]: one set of roots, (-1, 2, 1): both ranks 3", solve_sys([r[:3] for r in S0], [r[3] for r in S0]) == ([Fr(-1), Fr(2), Fr(1)], [])
      and rank([r[:3] for r in S0]) == 3 and x['answer'] == [r'$x=-1$, $y=2$, $z=1$ (one set of roots)'] and r'$-2+2-1=-1$, $-1-2+2=-1$ and $1+6+1=8$' in x['sol'])
checked.add('F16A[3]')
x = fq('16', 1, '[1]')
A = mul(M([[1, 0, 0], [3, 1, 0], [-2, 1, 1]]), M([[4, -1, 2], [0, 1, 1], [0, 0, 1]]))
B = mul(M([[1, 0, 0], [1, 1, 0], [2, -3, 1]]), M([[-2, 1, 3], [0, 1, -1], [0, 0, 1]]))
check("F16B [1]: test matrices, 3 x 3 with |A| = 4 and |B| = -2", det_leibniz(A) == 4 and det_leibniz(B) == -2)
check("F16B [1]: |-2A| = -32, |A^-1 B| = -1/2, |B^T B| = 4, |A + A| = 32, from the matrices; the slips -8, 8 and 8 are not",
      [det_leibniz(scale(-2, A)), det_leibniz(mul(inv(A), B)), det_leibniz(mul(T(B), B)), det_leibniz(add(A, A))] == [-32, Fr(-1, 2), 4, 32]
      and -2 * 4 == -8 and -4 * -2 == 8 and 4 + 4 == 8 and x['answer'] == [r'(1) $-32$', r'(2) $-\frac{1}{2}$', r'(3) $4$', r'(4) $32$']
      and r'$(-2)^3\cdot4=-32$, not $-2\cdot4=-8$' in x['sol'] and r'not $-4\cdot(-2)=8$' in x['sol'] and r'not $|A|+|A|=8$' in x['sol'])
checked.add('F16B[1]')
x = fq('16', 1, '[2]')
E5 = f16(5, Fr(0))
Sw = [[r[4]] + r[1:4] + [r[0]] for r in E5]
Rd = [Sw[0]] + [[a - b for a, b in zip(r, Sw[0])] for r in Sw[1:]]
check("F16B [2]: the 5 x 5 is 16-A's [2] with n = 5 and x = 0, its determinant 120 by definition; the switch and row steps print as shown",
      vtex(E5) in x['stem'] and det_leibniz(E5) == 120 == (0 - 2) * (0 - 3) * (0 - 4) * (0 - 5) and '-' + vtex(Rd) in x['sol'] and det_leibniz(Rd) == -120
      and math.prod(Rd[k][k] for k in range(5)) == -120 and x['answer'] == [r'$120$'] and r'$-(-120)=120$' in x['sol'])
checked.add('F16B[2]')
x = fq('16', 1, '[3]')
Cf = M([[1, 2, -1], [2, 5, 1], [1, 3, 2]])
E1 = rop(rop(rop([r + [b] for r, b in zip(Cf, (1, 5, 4))], 1, 0, -2), 2, 0, -1), 2, 1, -1)
E2 = rop(rop(rop([r + [b] for r, b in zip(Cf, (1, 5, 5))], 1, 0, -2), 2, 0, -1), 2, 1, -1)
r1 = solve_sys(Cf, [Fr(1), Fr(5), Fr(4)])
check("F16B [3](1): ranks 2 and 2; x = -5 + 7t, y = 3 - 3t, z = t solves it for every t, and these are all the roots",
      E1 == M([[1, 2, -1, 1], [0, 1, 3, 3], [0, 0, 0, 0]]) and atex(E1, 3) in x['sol'] and rank(Cf) == 2 and r1 is not None
      and r1[0] == [-5, 3, 0] and r1[1] == [[7, -3, 1]] and all(Av(Cf, [Fr(-5 + 7 * t), Fr(3 - 3 * t), Fr(t)]) == [1, 5, 4] for t in range(-3, 4))
      and x['answer'][0] == r'(1) $x=-5+7t$, $y=3-3t$, $z=t$ ($t$ any number)' and r'$(1,0,-7\mid-5)$' in x['sol'])
check("F16B [3](2): the last row (0 0 0 | 1): rank 2 < 3, no roots", E2 == M([[1, 2, -1, 1], [0, 1, 3, 3], [0, 0, 0, 1]]) and atex(E2, 3) in x['sol']
      and solve_sys(Cf, [Fr(1), Fr(5), Fr(5)]) is None and rank([r + [b] for r, b in zip(Cf, (1, 5, 5))]) == 3 and x['answer'][1] == r'(2) no roots')
checked.add('F16B[3]')

# ================= FOLLOW-UP 17-A AND 17-B (21 Dec 2026): Cramer's rule, a 3 x 3 inverse by cofactors, |A| and A^-1 from a given A = LU =================
import re as _re17
def ev17(s):
    """a printed piece of arithmetic, exactly: whole numbers, \frac{a}{b}, \cdot, and products written as 8(-6+2)"""
    s = _re17.sub(r'\\frac\{(\d+)\}\{(\d+)\}', r'Fr(\1,\2)', s).replace(r'\cdot', '*')
    return eval(_re17.sub(r'(?<=[\d)])\(', '*(', s), {'Fr': Fr})
def exp17(A, printed):
    """a printed expansion along row 1, 'c1(e1)+c2(e2)+c3(e3)' (the \\&\quad line break taken out): each term is (-1)^j a_1j times its minor"""
    terms = _re17.findall(r'([+-]?\d+)\(([^()]*)\)', printed.replace(r'\\&\quad', ''))
    return len(terms) == 3 and all(abs(int(c)) == abs(A[0][j]) and int(c) * ev17(e) == (-1) ** j * A[0][j] * det_leibniz([r[:j] + r[j + 1:] for r in A[1:]])
                                   for j, (c, e) in enumerate(terms))
def sums17(printed):
    """a printed matrix of sums, entry by entry, exactly; or its rows listed one a line ('&a,\\ b,\\ c' in an aligned block)"""
    return [[ev17(e) for e in (row.lstrip('&').split(r',\ ') if row.startswith('&') else row.split('&'))] for row in printed.split(r'\\')]
def cramer17(name, x, A, b, exps, sums, roots, checks):
    A, b = M(A), [Fr(v) for v in b]
    Ak = [[[b[i] if c == k else A[i][c] for c in range(3)] for i in range(3)] for k in range(3)]
    d, dk = det_leibniz(A), [det_leibniz(X) for X in Ak]
    xs = [v / d for v in dk]
    check(f"{name}: the system is in the stem", r'\begin{cases}' + r'\\'.join(
        ''.join(('+' if c > 0 and j else '') + ('-' if c == -1 else '' if c == 1 else fmt(c)) + 'xyz'[j] for j, c in enumerate(row) if c) + '=' + fmt(bb) for row, bb in zip(A, b)) + r'\end{cases}' in x['stem'])
    check(f"{name}: |A| and each |A_k| from the definition, every printed determinant the right matrix", [d] + dk == [Fr(v) for v in sums]
          and all(vtex_(X) in x['sol'] for X in [A] + Ak))
    check(f"{name}: each printed expansion along row 1, term by term", all(exp17(X, e) and e in x['sol'] for X, e in zip([A] + Ak, exps)))
    check(f"{name}: the printed sums and the substitution check", all(c in x['sol'] and ev17(c.split('=')[0]) == ev17(c.split('=')[1]) for c in checks))
    check(f"{name}: the roots |A_k|/|A| solve every equation", xs == [Fr(v) for v in roots] and all(sum(A[i][j] * xs[j] for j in range(3)) == b[i] for i in range(3))
          and x['answer'] == ['$' + '$, $'.join(v + '=' + fmt(r) for v, r in zip('xyz', xs)) + '$'])
    return xs, dk, d
x = fq('17', 0, '[1]')
cramer17('F17A [1]', x, [[-1, -2, 2], [2, 2, 1], [-3, -2, -3]], [8, 3, -11],
         [r'-1(-6+2)+2(-6+3)\\&\quad+2(-4+6)', r'8(-6+2)+2(-9+11)\\&\quad+2(-6+22)', r'-1(-9+11)-8(-6+3)\\&\quad+2(-22+9)', r'-1(-22+6)+2(-22+9)\\&\quad+8(-4+6)'],
         [2, 4, -4, 6], [2, -2, 3], ['4-6+4=2', '-32+4+32=4', '-2+24-26=-4', '16-26+16=6', '-2+4+6=8', '4-4+3=3', '-6+4-9=-11'])
checked.add('F17A[1]')
x = fq('17', 1, '[1]')
xs, dk, d = cramer17('F17B [1]', x, [[2, -3, -4], [3, -1, -2], [2, 1, 1]], [5, 6, 2],
         [r'2(-1+2)+3(3+4)\\&\quad-4(3+2)', r'5(-1+2)+3(6+4)\\&\quad-4(6+2)', r'2(6+4)-5(3+4)\\&\quad-4(6-12)', r'2(-2-6)+3(6-12)\\&\quad+5(3+2)'],
         [3, 3, 9, -9], [1, 3, -3], ['2+21-20=3', '5+30-32=3', '20-35+24=9', '-16-18+25=-9', '2-9+12=5', '3-3+6=6', '2+3-3=2'])
Rrow = [[5, 6, 2], [3, -1, -2], [2, 1, 1]]
check("F17B [1]: the slips, worked out: a row replaced gives -27 and x = -9, which fails equation 1; upside down gives 1, 1/3, -1/3",
      det_leibniz(M(Rrow)) == -27 == ev17('5-42+10') and Fr(-27, 3) == -9 and 2 * -9 - 3 * 3 - 4 * -3 != 5 and '$5-42+10=-27$' in x['sol'] and '$x=-9$' in x['sol']
      and [d / v for v in dk] == [1, Fr(1, 3), Fr(-1, 3)] and r'$1$, $\frac{1}{3}$ and $-\frac{1}{3}$' in x['sol'])
checked.add('F17B[1]')
def inv17(name, x, A, d, cofs, adjs, checks):
    A = M(A); Ai = inv(A); C = [[cof(A, i, j) for j in range(3)] for i in range(3)]
    check(f"{name}: A is in the stem", tex(A) in x['stem'])
    got = {(int(m.group(1)) - 1, int(m.group(2)) - 1): (m.group(3), int(m.group(4))) for m in _re17.finditer(r'\\tilde a_\{(\d)(\d)\}=([^=$]+)=(-?\d+)', x['sol'])}
    check(f"{name}: the nine printed cofactors, each one's working evaluated and equal to the cofactor", len(got) == 9 and all(ev17(e) == v == C[i][j] for (i, j), (e, v) in got.items()))
    check(f"{name}: |A| = {d} along row 1, from the definition too", det_leibniz(A) == d == sum(A[0][j] * C[0][j] for j in range(3)))
    pre = ('-' if d < 0 else '') + r'\frac{1}{' + str(abs(d)) + '}'
    check(f"{name}: A^-1 = adj A / |A| (Gauss-Jordan agrees), printed both ways in the answer and the steps", adj(A) == M(adjs) and Ai == [[v / d for v in r] for r in adj(A)]
          and all(pre + tex(adj(A)) in t and tex(Ai) in t for t in (x['answer'][0], x['sol'])) and mul(A, Ai) == eye(3))
    check(f"{name}: the printed checks", all(c in x['sol'] and ev17(c.split('=')[0]) == ev17(c.split('=')[1]) for c in checks))
    return A, Ai, C
x = fq('17', 0, '[2]')
inv17('F17A [2]', x, [[2, 0, -1], [-3, -1, 1], [3, 1, -2]], 2, None, [[1, -1, -1], [-3, -1, 1], [0, -2, -2]], ['1+0+0=1'])
check("F17A [2]: the second check: row 2 of A times column 1 of A^-1 is 0", r'-\frac{3}{2}+\frac{3}{2}+0=0' in x['sol'])
checked.add('F17A[2]')
x = fq('17', 1, '[2]')
A, Ai, C = inv17('F17B [2]', x, [[1, 0, -3], [-2, 2, -1], [0, -1, 2]], -3, None, [[3, 3, 6], [4, 2, 7], [2, 1, 2]], ['-1+0+2=1'])
check("F17B [2]: the matrix of cofactors is printed, and the two slips really differ: -1/3 times it untransposed, and the adjugate undivided",
      r'\tilde A=' + tex(C) in x['sol'] and C != T(C) and [[v / -3 for v in r] for r in C] != Ai and [[v / -3 for v in r] for r in C][0][1] == Fr(-4, 3) and Ai[0][1] == -1
      and adj(A) == [[-3 * v for v in r] for r in Ai] and '$|A|=1\\cdot3+0\\cdot4+(-3)\\cdot2=3-6=-3$' in x['sol'])
checked.add('F17B[2]')
def lu17(name, x, L, U, d, sums, checks):
    L, U = M(L), M(U); A = mul(L, U); n = len(A); Li, Ui = inv(L), inv(U); Ai = mul(Ui, Li)
    check(f"{name}: A, L and U are in the stem, L^-1 and U^-1 in part (2), and they are right", all(t in x['stem'] for t in (tex(A), 'L=' + tex(L), 'U=' + tex(U)))
          and 'L^{-1}=' + tex(Li) in x['parts'][1] and 'U^{-1}=' + tex(Ui) in x['parts'][1] and mul(L, Li) == eye(n) == mul(U, Ui))
    check(f"{name}: L is lower with 1s on its diagonal, U upper; |A| = {d} from the definition, the product of U's diagonal", all(L[i][i] == 1 for i in range(n))
          and all(L[i][j] == 0 for i in range(n) for j in range(i + 1, n)) and all(U[i][j] == 0 for i in range(n) for j in range(i))
          and det_leibniz(A) == d == math.prod(U[i][i] for i in range(n)) and x['answer'][0] == f'(1) $|A|={d}$')
    check(f"{name}: A^-1 = U^-1 L^-1 (Gauss-Jordan agrees), printed; every printed sum is its entry; L^-1 U^-1 is not it", Ai == inv(A)
          and tex(Ai) in x['answer'][1] and tex(Ai) in x['sol'] and sums17(sums) == Ai and sums in x['sol'] and mul(Li, Ui) != Ai)
    check(f"{name}: the printed checks", all(c in x['sol'] and ev17(c.split('=')[0]) == ev17(c.split('=')[1]) for c in checks)
          and sum(A[0][k] * Ai[k][0] for k in range(n)) == 1)
    return A, Ai, Li
x = fq('17', 0, '[3]')
A, Ai, Li = lu17('F17A [3]', x, [[1, 0, 0, 0], [1, 1, 0, 0], [-1, -2, 1, 0], [2, -1, 2, 1]], [[1, 1, -1, 2], [0, 1, -2, -1], [0, 0, 1, 2], [0, 0, 0, 1]], 1,
                 r'&1+1+1+1,\ -1-2+3,\ -1+2,\ -1\\&-1-2+3,\ 1+4+9,\ 2+6,\ -3\\&-1+2,\ 2+6,\ 1+4,\ -2\\&-1,\ -3,\ -2,\ 1', ['4+0-1-2=1', '0+14-8-6=0'])
check("F17A [3]: A is symmetric with U = L^T, and A^-1 is symmetric too", A == T(A) and Ai == T(Ai) and mul(M([[1, 0, 0, 0], [1, 1, 0, 0], [-1, -2, 1, 0], [2, -1, 2, 1]]), T(M([[1, 0, 0, 0], [1, 1, 0, 0], [-1, -2, 1, 0], [2, -1, 2, 1]]))) == A
      and sum(A[0][k] * Ai[k][1] for k in range(4)) == 0)
checked.add('F17A[3]')
x = fq('17', 1, '[3]')
A, Ai, Li = lu17('F17B [3]', x, [[1, 0, 0], [-2, 1, 0], [2, 1, 1]], [[3, 2, -3], [0, 1, 0], [0, 0, -2]], -6,
                 r'\frac{1}{3}-\frac{4}{3}+2&-\frac{2}{3}+\frac{1}{2}&-\frac{1}{2}\\2&1&0\\2&\frac{1}{2}&-\frac{1}{2}', ['3+4-6=1'])
check("F17B [3]: the slips, worked out: |A| isn't 1; L^-1's (3,1) entry is l21 l32 - l31 = -4, not -l31 = -2", det_leibniz(A) != 1
      and Li[2][0] == -4 == (-2) * 1 - 2 and Li[2][0] != -2 and r'$\ell_{21}\ell_{32}-\ell_{31}=(-2)\cdot1-2=-4$' in x['sol']
      and r'$|A|=|L|\,|U|=1\cdot(3\cdot1\cdot(-2))=-6$' in x['sol'] and A != T(A))
checked.add('F17B[3]')

# ================= THE CLASS POSTS (18 Dec 2026): the Summary's new examples and practice 1.33–3.6 =================
def wtex2(A, B):
    """the working of a 2 x 2 product as the page writes it: each entry as its two terms ("2-12", "-6+6")"""
    def term(x, y):
        return f"{fmt(x)}{'+' if y >= 0 else '-'}{fmt(abs(y))}"
    return r'\begin{pmatrix}' + r'\\'.join('&'.join(term(A[i][0] * B[0][j], A[i][1] * B[1][j]) for j in range(2)) for i in range(2)) + r'\end{pmatrix}'
def vtex_(A):
    return r'\begin{vmatrix}' + r'\\'.join('&'.join(fmt(v) for v in row) for row in A) + r'\end{vmatrix}'
def radd(W, i, j, c):   # row i + c times row j
    return [[W[r][t] + (c * W[j][t] if r == i else 0) for t in range(len(W[0]))] for r in range(len(W))]
def qmul(A, B):
    return [[A[i][0] * B[0][j] + A[i][1] * B[1][j] for j in range(2)] for i in range(2)]
def qpow(A, n, k=3):
    R_ = [[QS(k, 1), QS(k, 0)], [QS(k, 0), QS(k, 1)]]
    for _ in range(n):
        R_ = qmul(R_, A)
    return R_
Ae, Be = M([[1, 2], [3, 4]]), M([[5, 6], [7, 8]])
check("summary: tr(AB) = tr(BA) = 69 for the products example", tr(mul(Ae, Be)) == tr(mul(Be, Ae)) == 69 and '19+50=23+46=69' in IDEAS)
u_, v_ = col(1, 2, 3), col(4, -1, 2)
check("summary: u^T v = 8 (4-2+6), the outer product, and its trace 8",
      mul(T(u_), v_)[0][0] == 8 and tex(mul(u_, T(v_))) in IDEAS and tr(mul(u_, T(v_))) == 8 and r'\mathbf u^T\mathbf v=4-2+6=8' in IDEAS)
check("summary: the zero products as printed", OK18['x18_zprod'] and r'\begin{pmatrix}1&1\\1&1\end{pmatrix}\begin{pmatrix}1&-1\\-1&1\end{pmatrix}=O' in IDEAS
      and r'\begin{pmatrix}0&1\\0&0\end{pmatrix}^2=O' in IDEAS)
check("summary: diag(2,-1)^3 = diag(8,-1)", mpow(diag(2, -1), 3) == diag(8, -1) and r'\operatorname{diag}(2,-1)^3=\operatorname{diag}(8,-1)' in IDEAS)
A_ = M([[1, 4], [2, 3]])
check("summary: (1 4; 2 3) is its symmetric part plus its alternating part",
      tex(A_) + '=' + tex(scale(Fr(1, 2), add(A_, T(A_)))) + '+' + tex(scale(Fr(1, 2), sub(A_, T(A_)))) in IDEAS)
Q_ = scale(Fr(1, 3), M([[1, 2, 2], [2, 1, -2], [2, -2, 1]]))
check("summary: (1/3)(1 2 2; 2 1 -2; 2 -2 1) is orthogonal", mul(T(Q_), Q_) == eye(3) and r'\frac{1}{3}\begin{pmatrix}1&2&2\\2&1&-2\\2&-2&1\end{pmatrix}' in IDEAS)
check("summary: a12 a23 a31 is even (2 inversions) and a13 a22 a31 odd (3)", inversions((1, 2, 0)) == 2 and inversions((2, 1, 0)) == 3)
S_ = M([[1, 2, 0], [3, 1, 2], [1, -1, 1]])
terms = [S_[0][0] * S_[1][1] * S_[2][2], S_[0][1] * S_[1][2] * S_[2][0], S_[0][2] * S_[1][0] * S_[2][1],
         -S_[0][2] * S_[1][1] * S_[2][0], -S_[0][0] * S_[1][2] * S_[2][1], -S_[0][1] * S_[1][0] * S_[2][2]]
check("summary: Sarrus' example is 1, term by term as printed", sarrus(S_) == det_leibniz(S_) == 1 and terms == [1, 4, 0, 0, 2, -6]
      and vtex_(S_) + '=1+4+0-0+2-6=1' in IDEAS)
E_ = M([[1, 0, 0], [-2, 1, 0], [0, 0, 1]])
check("summary: E (row 2 - 2 row 1) and its inverse", inv(E_) == M([[1, 0, 0], [2, 1, 0], [0, 0, 1]]) and tex(E_) in IDEAS and tex(inv(E_)) in IDEAS
      and mul(E_, M([[1, 2, 3], [4, 5, 6], [7, 8, 9]]))[1] == [2, 1, 0])
check("summary: the 2x2 cofactor matrix and adjugate", OK18['x18_cofmat'] and r'\tilde A=\begin{pmatrix}d&-c\\-b&a\end{pmatrix},\quad\operatorname{adj}A=\begin{pmatrix}d&-b\\-c&a\end{pmatrix}' in IDEAS)
check("summary: (3 9; -1 -3) squares to O", mpow(M([[3, 9], [-1, -3]]), 2) == zeros(2, 2) and r'\begin{pmatrix}3&9\\-1&-3\end{pmatrix}' in IDEAS)
r2 = QS(2, 0, 1)
R45 = [[r2 * Fr(1, 2), -(r2 * Fr(1, 2))], [r2 * Fr(1, 2), r2 * Fr(1, 2)]]
check("summary: (1 -1; 1 1) = sqrt2 R45, exactly", [r2 * R45[0][0], r2 * R45[0][1], r2 * R45[1][0], r2 * R45[1][1]] == [1, -1, 1, 1]
      and r'\mathord{\begin{pmatrix}1&-1\\1&1\end{pmatrix}}=\sqrt2R_{45^\circ}' in IDEAS)
R120 = [[QS(3, Fr(-1, 2)), QS(3, 0, Fr(-1, 2))], [QS(3, 0, Fr(1, 2)), QS(3, Fr(-1, 2))]]
check("summary: R120^3 = I, exactly", qpow(R120, 3) == [[1, 0], [0, 1]] and r'R_{120^\circ}^{\,3}=R_{360^\circ}=I' in IDEAS)
A_ = M([[2, 1], [1, -3]])
check("summary: Cramer's example: |A| = -7, x = 2, y = 1", det_leibniz(A_) == -7 and det_leibniz(M([[5, 1], [-1, -3]])) == -14
      and det_leibniz(M([[2, 5], [1, -1]])) == -7 and mul(inv(A_), col(5, -1)) == col(2, 1)
      and r'x=\frac{1}{-7}\begin{vmatrix}5&1\\-1&-3\end{vmatrix}=\frac{-14}{-7}=2' in IDEAS and r'y=\frac{1}{-7}\begin{vmatrix}2&5\\1&-1\end{vmatrix}=\frac{-7}{-7}=1' in IDEAS)

# 1.33 the trace
A_, B_ = M([[3, 1], [-2, 4]]), M([[1, -2], [5, 0]])
AB_, BA_ = mul(A_, B_), mul(B_, A_)
check("P1.33: tr A = 7, tr B = 1, tr(A + B) = 8; AB, BA, both traces 12; 7 * 1 != 12",
      (tr(A_), tr(B_), tr(add(A_, B_))) == (7, 1, 8) and AB_ == M([[8, -6], [18, 4]]) and BA_ == M([[7, -7], [15, 5]])
      and tr(AB_) == tr(BA_) == 12 and tr(A_) * tr(B_) == 7 and AB_ != BA_)
for what, t_ in (('A', tex(A_)), ('B', tex(B_)), ('AB', tex(AB_)), ('BA', tex(BA_))):
    on_page('1.33', what, t_)
checked.add('1.33')
# 1.34 inner and outer products
u_, v_ = col(2, -1, 1), col(1, 3, -2)
O_ = mul(u_, T(v_))
check("P1.34: u^T v = -3, u v^T, v u^T = (u v^T)^T, tr(u v^T) = -3", mul(T(u_), v_)[0][0] == -3 and mul(v_, T(u_)) == T(O_) and tr(O_) == -3)
on_page('1.34', 'u v^T', tex(O_))
on_page('1.34', 'v u^T', tex(T(O_)))
checked.add('1.34')
# 1.35 a zero product, and (A + B)^2
A_, B_ = M([[1, 2], [2, 4]]), M([[2, -6], [-1, 3]])
S_ = add(A_, B_)
check("P1.35: AB = O, BA != O, (A + B)^2 = A^2 + AB + BA + B^2, not A^2 + 2AB + B^2",
      mul(A_, B_) == zeros(2, 2) and mul(B_, A_) == M([[-10, -20], [5, 10]]) and mul(S_, S_) == M([[5, -40], [10, 45]])
      and add(add(mpow(A_, 2), scale(2, mul(A_, B_))), mpow(B_, 2)) == M([[15, -20], [5, 35]]) != mul(S_, S_))
for t_ in (tex(A_), tex(B_), tex(mul(B_, A_)), tex(mul(S_, S_)), tex(add(mpow(A_, 2), mpow(B_, 2))), tex(S_), tex(mpow(A_, 2)), tex(mpow(B_, 2)),
           wtex2(A_, B_), wtex2(B_, A_), wtex2(S_, S_)):
    on_page('1.35', 'a matrix of the working', t_)
checked.add('1.35')
# 5.6 symmetric plus alternating
A_ = M([[2, 5, -1], [1, 0, 3], [3, -1, 4]])
S_, K_ = scale(Fr(1, 2), add(A_, T(A_))), scale(Fr(1, 2), sub(A_, T(A_)))
check("P5.6: S symmetric, K alternating, S + K = A", T(S_) == S_ and T(K_) == scale(-1, K_) and add(S_, K_) == A_)
for what, t_ in (('A', tex(A_)), ('A^T', tex(T(A_))), ('S', tex(S_)), ('K', tex(K_))):
    on_page('5.6', what, t_)
N_ = M([[0, 2, -1], [-2, 0, 4], [1, -4, 0]])
check("P5.6: p = t = 0, q = -1, r = -2, s = -4 make N alternating (the diagonal and each mirror pair force them)",
      T(N_) == scale(-1, N_) and r'(2) $p=t=0$, $q=-1$, $r=-2$, $s=-4$' in text(PROBS['5.6'], 'answer'))
checked.add('5.6')
# 5.7 a 3 x 3 orthogonal matrix
Q_ = scale(Fr(1, 3), M([[2, -2, 1], [1, 2, 2], [2, 1, -2]]))
x_ = mul(T(Q_), col(3, 0, 3))
cols = [(2, 1, 2), (-2, 2, 1), (1, 2, -2)]
check("P5.7: Q^T Q = I, Q^-1 = Q^T, x = (4, -1, -1), the printed lengths and dot products",
      mul(T(Q_), Q_) == eye(3) and inv(Q_) == T(Q_) and x_ == col(4, -1, -1) and mul(Q_, x_) == col(3, 0, 3)
      and [dot(a, b) for a, b in ((cols[0], cols[1]), (cols[0], cols[2]), (cols[1], cols[2]))] == [0, 0, 0] and all(dot(c, c) == 9 for c in cols))
on_page('5.7', 'Q', r'\frac{1}{3}' + tex(scale(3, Q_)))
on_page('5.7', 'Q^T', r'\frac{1}{3}' + tex(T(scale(3, Q_))))
checked.add('5.7')
# 2.13 the big formula
check("P2.13: 5! = 120; (3,1,2) even; (2,3,4,1) odd; a11 a22 a23 a44 takes row 2 twice",
      math.factorial(5) == 120 and inversions((2, 0, 1)) == 2 and inversions((1, 2, 3, 0)) == 3 and sorted([1, 2, 2, 4]) != [1, 2, 3, 4])
checked.add('2.13')
# 2.14 Sarrus
for k_, (M_, val) in enumerate(((M([[2, 1, 3], [0, -1, 4], [5, 2, 1]]), 17), (M([[1, -2, 0], [3, 1, 2], [-1, 4, 5]]), 31))):
    check(f"P2.14 ({k_ + 1}): Sarrus gives {val}, and so does the definition", sarrus(M_) == det_leibniz(M_) == val)
    on_page('2.14', f'the determinant ({k_ + 1})', vtex_(M_))
check("P2.14: the printed terms and checks", [2 * -1 * 1, 1 * 4 * 5, 3 * 0 * 2, -(3 * -1 * 5), -(2 * 4 * 2), -(1 * 0 * 1)] == [-2, 20, 0, 15, -16, 0]
      and [1 * 1 * 5, -2 * 2 * -1, 0 * 3 * 4, -(0 * 1 * -1), -(1 * 2 * 4), -(-2 * 3 * 5)] == [5, 4, 0, 0, -8, 30]
      and 2 * (-1 - 8) - 0 + 5 * (4 + 3) == 17 and 1 * (5 - 8) + 2 * (15 + 2) == 31)
checked.add('2.14')
# 2.15 values of lambda
lam2 = lambda L: det_leibniz(M([[L - 2, 3], [1, L - 4]]))
lam3 = lambda L: det_leibniz(M([[L - 3, 0, 0], [0, L - 1, 2], [0, 3, L - 2]]))
check("P2.15: |A| = (l-1)(l-5) and (l-3)(l-4)(l+1), zero at 1, 5 and -1, 3, 4",
      all(lam2(L) == (L - 1) * (L - 5) for L in range(-5, 9)) and all(lam3(L) == (L - 3) * (L - 4) * (L + 1) for L in range(-5, 9))
      and [L for L in range(-10, 11) if lam2(L) == 0] == [1, 5] and [L for L in range(-10, 11) if lam3(L) == 0] == [-1, 3, 4])
checked.add('2.15')
# 6.4 elementary matrices
E_ = M([[1, 0, 0], [0, 1, 0], [3, 0, 1]])
A_ = M([[2, 1], [4, 3]])
E1, E2, E3 = M([[1, 0], [-2, 1]]), M([[1, -1], [0, 1]]), M([[Fr(1, 2), 0], [0, 1]])
check("P6.4: E adds 3 row 1 to row 3; E^-1; E3 E2 E1 A = I step by step; A^-1 = E3 E2 E1",
      mul(E_, M([[1, 2], [3, 4], [5, 6]])) == M([[1, 2], [3, 4], [8, 12]]) and inv(E_) == M([[1, 0, 0], [0, 1, 0], [-3, 0, 1]])
      and mul(E1, A_) == M([[2, 1], [0, 1]]) and mul(E2, mul(E1, A_)) == M([[2, 0], [0, 1]]) and mul(E3, mul(E2, mul(E1, A_))) == eye(2)
      and mul(E2, E1) == M([[3, -1], [-2, 1]]) and mul(E3, mul(E2, E1)) == inv(A_) == M([[Fr(3, 2), Fr(-1, 2)], [-2, 1]]))
for t_ in (tex(E_), tex(inv(E_)), tex(E1), tex(E2), tex(E3), tex(mul(E1, A_)), tex(mul(E2, mul(E1, A_))), tex(mul(E2, E1)), tex(inv(A_))):
    on_page('6.4', 'a matrix', t_)
checked.add('6.4')
# 6.5 an inverse by column operations
A_ = M([[1, 2], [3, 5]])
top_, bot_ = col_inverse(A_)
steps = [M([[1, 2], [3, 5], [1, 0], [0, 1]]), M([[1, 0], [3, -1], [1, -2], [0, 1]]), M([[1, 0], [3, 1], [1, 2], [0, -1]]), M([[1, 0], [0, 1], [-5, 2], [3, -1]])]
def colop(W, j, k, c):   # column j + c times column k
    return [[row[t] + (c * row[k] if t == j else 0) for t in range(len(row))] for row in W]
def colsc(W, j, c):
    return [[row[t] * (c if t == j else 1) for t in range(len(row))] for row in W]
check("P6.5: the printed column operations, and A^-1 = (-5 2; 3 -1)",
      colop(steps[0], 1, 0, -2) == steps[1] and colsc(steps[1], 1, -1) == steps[2] and colop(steps[2], 0, 1, -3) == steps[3]
      and inv(A_) == M([[-5, 2], [3, -1]]) == bot_ and top_ == eye(2))
for t_ in [tex(W_) for W_ in steps] + [tex(inv(A_))]:
    on_page('6.5', 'a matrix', t_)
checked.add('6.5')
# 7.1 when A^2 = O
check("P7.1: A^2 as printed; (x, y) = (-1, -2) is the only pair (two linear equations from the theorem); k = +-3; B^2 = (k^2 - 9) I",
      all(mpow(M([[2, 4], [x, y]]), 2) == M([[4 + 4 * x, 8 + 4 * y], [2 * x + x * y, 4 * x + y * y]]) for x in range(-3, 4) for y in range(-3, 4))
      and [(x, y) for x in range(-6, 7) for y in range(-6, 7) if mpow(M([[2, 4], [x, y]]), 2) == zeros(2, 2)] == [(-1, -2)]
      and [k for k in range(-10, 11) if mpow(M([[k, 1], [-9, -k]]), 2) == zeros(2, 2)] == [-3, 3]
      and all(mpow(M([[k, 1], [-9, -k]]), 2) == scale(k * k - 9, eye(2)) for k in range(-6, 7)))
on_page('7.1', 'A^2 with letters', r'\begin{pmatrix}4+4x&8+4y\\2x+xy&4x+y^2\end{pmatrix}')
on_page('7.1', 'the example', wtex2(M([[3, 1], [-9, -3]]), M([[3, 1], [-9, -3]])))
checked.add('7.1')
# 8.4 rotation with scaling, exactly in Q(sqrt3)
s3 = QS(3, 0, 1)
A_ = [[s3, QS(3, -1)], [QS(3, 1), s3]]
A6 = qpow(A_, 6)
check("P8.4: r = 2 (3 + 1 = 4), cos = sqrt3/2, sin = 1/2 (30 degrees); the image (2sqrt3, 2); A^6 = -64 I",
      s3 * s3 + 1 == 4 and A_[0][0] * 2 == QS(3, 0, 2) and A_[1][0] * 2 == 2 and A6 == [[-64, 0], [0, -64]]
      and qpow([[s3 * Fr(1, 2), QS(3, Fr(-1, 2))], [QS(3, Fr(1, 2)), s3 * Fr(1, 2)]], 6) == [[-1, 0], [0, -1]])
checked.add('8.4')
# 8.5 two rotations
R30 = [[QS(3, 0, Fr(1, 2)), QS(3, Fr(-1, 2))], [QS(3, Fr(1, 2)), QS(3, 0, Fr(1, 2))]]
R60 = [[QS(3, Fr(1, 2)), QS(3, 0, Fr(-1, 2))], [QS(3, 0, Fr(1, 2)), QS(3, Fr(1, 2))]]
R240 = qpow(R120, 2)
check("P8.5: R30 R60 = R90 exactly; R45^n = I first at n = 8; R120^5 = R240 = 1/2(-1 sqrt3; -sqrt3 -1)",
      qmul(R30, R60) == [[0, -1], [1, 0]]
      and [n for n in range(1, 17) if (45 * n) % 360 == 0][0] == 8
      and qpow(R120, 5) == R240 == [[Fr(-1, 2), QS(3, 0, Fr(1, 2))], [QS(3, 0, Fr(-1, 2)), Fr(-1, 2)]])
on_page('8.5', 'R240', r'R_{240^\circ}=\frac{1}{2}\begin{pmatrix}-1&\sqrt3\\-\sqrt3&-1\end{pmatrix}')
on_page('8.5', 'the working', r'\frac{1}{4}\begin{pmatrix}\sqrt3-\sqrt3&-3-1\\1+3&-\sqrt3+\sqrt3\end{pmatrix}')
checked.add('8.5')
# 3.5 Cramer's rule
A_ = M([[3, -2], [5, 1]])
b_ = [4, 11]
d1 = [M([[b_[r] if c == i else A_[r][c] for c in range(2)] for r in range(2)]) for i in range(2)]
check("P3.5 (1): |A| = 13, x = 26/13 = 2, y = 13/13 = 1", det_leibniz(A_) == 13 and [det_leibniz(X) for X in d1] == [26, 13] and mul(inv(A_), col(*b_)) == col(2, 1))
A3 = M([[1, 1, 1], [2, -1, 1], [1, 2, -1]])
b3 = [6, 3, 2]
d3 = [M([[b3[r] if c == i else A3[r][c] for c in range(3)] for r in range(3)]) for i in range(3)]
check("P3.5 (2): |A| = -1 + 3 + 5 = 7; |A_i| = 7, 14, 21; roots (1, 2, 3)",
      det_leibniz(A3) == 7 == 1 * (1 - 2) - 1 * (-2 - 1) + 1 * (4 + 1) and [det_leibniz(X) for X in d3] == [7, 14, 21] and mul(inv(A3), col(*b3)) == col(1, 2, 3))
for X, num, den, val in ((d1[0], 26, 13, 2), (d1[1], 13, 13, 1), (d3[0], 7, 7, 1), (d3[1], 14, 7, 2), (d3[2], 21, 7, 3)):
    on_page('3.5', 'a determinant of the working', vtex_(X) + r'=\frac{%d}{%d}=%d' % (num, den, val))
checked.add('3.5')
# 3.6 homogeneous systems
A_ = M([[1, -1, 2], [2, 1, 1], [3, 0, 3]])
Rd = radd(radd(radd(A_, 1, 0, -2), 2, 0, -3), 2, 1, -1)
check("P3.6 (1): the printed reduction, rank 2, roots t(-1, 1, 1), degree of freedom 1",
      Rd == M([[1, -1, 2], [0, 3, -3], [0, 0, 0]]) and rank(A_) == 2 and mul(A_, col(-1, 1, 1)) == zeros(3, 1) and 3 - rank(A_) == 1)
on_page('3.6', 'the reduced matrix', tex(Rd))
Kf = lambda k: M([[1, 1, 1], [1, 2, k], [1, 4, k * k]])
check("P3.6 (2): |A| = (2-1)(k-1)(k-2); k = 1: t(-1, 0, 1); k = 2: t(0, -1, 1); any other k: only 0",
      all(det_leibniz(Kf(k)) == (k - 1) * (k - 2) == det_leibniz(T(Kf(k))) for k in range(-5, 8))
      and mul(Kf(1), col(-1, 0, 1)) == zeros(3, 1) and rank(Kf(1)) == 2 and mul(Kf(2), col(0, -1, 1)) == zeros(3, 1) and rank(Kf(2)) == 2
      and all(rank(Kf(k)) == 3 for k in range(-5, 8) if k not in (1, 2))
      and rref(Kf(1))[0][:2] == M([[1, 0, 1], [0, 1, 0]]) and rref(Kf(2))[0][:2] == M([[1, 0, 0], [0, 1, 1]]))
checked.add('3.6')

# ================= MOCK CHRISTMAS EXAMS (18 Dec 2026): every answer, and every printed matrix on the page =================
MOCK = {m['id']: {q['label']: q for q in m['qs']} for m in PAGE['mocks']}
def mtext(mid, lab):
    q = MOCK[mid][lab]
    return '\n'.join([q['stem'], *q['parts'], *q['answer'], q['sol']])
def on_mock(mid, lab, what, t):
    check(f"{mid} {lab}: {what} is on the sheet", t in mtext(mid, lab), t)
def ztex(A):   # a complex matrix (Python complex with whole parts) as the sheets write it
    return ctex(A)
# ---- Mocks 1 and 2 (lx3, lx4): laid out like the last two Christmas exams ----
def ay_paper(mid, mats, cxname, tf, prods, dets, invs, sq_names):
    """[1] of an AY-layout mock: the sizes give exactly the products named, the true-or-false answers of the complex 2x2,
    every determinant and every inverse (exact, complex too)"""
    defined = sorted(x + y for x in mats for y in mats if x != y and len(mats[x][0]) == len(mats[y]))
    X = mats[cxname]
    reg, herm, unit = zdet(X) != Z(), zeq(zH(X), X), zeq(zmul(zH(X), X), zeye(2))
    ok = defined == sorted(prods) and (reg, herm, unit) == tf
    ok = ok and all(zeq(zmul(mats[n[0]], mats[n[1]]), P) for n, P in prods.items())
    ok = ok and all(zdet(mats[n]) == zc(d) for n, d in dets.items()) and sorted(dets) == sorted(sq_names)
    ok = ok and all(zeq(zmul(mats[n], Ai), zeye(len(Ai))) and zeq(zmul(Ai, mats[n]), zeye(len(Ai))) for n, Ai in invs.items())
    ok = ok and all((n in invs) == (zdet(mats[n]) != Z()) for n in sq_names)
    return ok
q3 = ['lx3', 'lx4']
check("mocks: four, Mocks 1 and 2 in the AY layout first, then the two in the quizzes' style; 60 minutes and 100 points each",
      [m['id'] for m in PAGE['mocks']] == ['lx3', 'lx4', 'lx1', 'lx2'] and all(m['minutes'] == 60 and sum(sum(q['pts']) for q in m['qs']) == 100 for m in PAGE['mocks'])
      and all([q['label'] for q in MOCK[m].values()] == ['[1]', '[2]', '[3]', '[4]'] and [q['pts'] for q in MOCK[m].values()] == [[2, 2, 2, 8, 6, 8, 9], [5, 7, 6, 6], [20], [10, 9]] for m in q3)
      and all(MOCK[m]['[1]']['labels'] == ['1a', '1b', '1c', '2', '3', '4', '5'] for m in q3))
# Mock 1 [1]
A1 = [[1, -2, 3], [0, 2, -1]]; B1 = [[2, 1 + 1j], [1 - 1j, -1]]; C1 = [[2, -1, 1], [-1, 0, -1], [1, -1, 1]]
D1 = [[2, -1, 0, 3], [1, 4, -2, 1], [-3, 2, 5, 0], [3, 12, -6, 3]]
Binv1 = zscale(Fr(1, 4), [[1, 1 + 1j], [1 - 1j, -2]]); Cinv1 = [[1, 0, -1], [0, -1, -1], [-1, -1, 1]]
check("lx3 [1]: B regular, Hermitian, not unitary (B*B = B^2 = (6, 1+i; 1-i, 3)); only BA and AC; |B| = -4, |C| = -1, |D| = 0; B^-1, C^-1",
      ay_paper('lx3', {'A': A1, 'B': B1, 'C': C1, 'D': D1}, 'B', (True, True, False),
               {'BA': [[2, -2 + 2j, 5 - 1j], [1 - 1j, -4 + 2j, 4 - 3j]], 'AC': [[7, -4, 6], [-3, 1, -3]]},
               {'B': -4, 'C': -1, 'D': 0}, {'B': Binv1, 'C': Cinv1}, ['B', 'C', 'D'])
      and zeq(zmul(zH(B1), B1), [[6, 1 + 1j], [1 - 1j, 3]]) and zeq(zH(M(C1)), M(C1))
      and all(D1[3][k] == 3 * D1[1][k] for k in range(4)) and zdet([[2, -1], [1, -1]]) == zc(-1) and zdet([[-1, 1], [-1, 1]]) == Z()
      and [[cofac(M(C1), i, j) for j in range(3)] for i in range(3)] == M([[-1, 0, 1], [0, 1, 1], [1, 1, -1]])
      and 2 * -1 - (1 + 1j) * (1 - 1j) == -4 and (2, -4 + 2 * (1 + 1j), 6 - (1 + 1j)) == (2, -2 + 2j, 5 - 1j) and (2 + 2 + 3, -1 + 0 - 3, 1 + 2 + 3) == (7, -4, 6))
for t_ in (tex(M(A1)), ctex(B1), tex(M(C1)), tex(M(D1)), ctex([[2, -2 + 2j, 5 - 1j], [1 - 1j, -4 + 2j, 4 - 3j]]), tex(M([[7, -4, 6], [-3, 1, -3]])),
           tex(T(M(A1))), tex(T(M(D1))), ctex([[6, 1 + 1j], [1 - 1j, 3]]), r'\frac{1}{4}' + ctex([[1, 1 + 1j], [1 - 1j, -2]]), tex(M(Cinv1)),
           r'\begin{pmatrix}-1&-(1+i)\\-(1-i)&2\end{pmatrix}', r'\begin{vmatrix}-1&1\\-1&1\end{vmatrix}', r'\begin{vmatrix}2&-1\\1&-1\end{vmatrix}'):
    on_mock('lx3', '[1]', 'a matrix', t_)
checked.add('lx3[1]')
# Mock 1 [2]
Af = M([[1, -2], [2, -1]]); Mm, Mp = M([[1, 3], [2, 1]]), M([[-3, 1], [0, 5]])
c45 = 2 ** 0.5 / 2
x2, y2 = c45 * 4 - c45 * 5, c45 * 4 + c45 * 5
check("lx3 [2]: f(P) = (-3, 0), f(Q) = (1, 5); area 5/2; M^-1, A = M'M^-1; |A| = 3, A^-1, S = (2, -1); S'' = (-√2/2, 9√2/2) by 45 degrees, length kept",
      mul(Af, col(1, 2)) == col(-3, 0) and mul(Af, col(3, 1)) == col(1, 5) and Fr(abs(1 * 1 - 3 * 2), 2) == Fr(5, 2)
      and inv(Mm) == scale(Fr(1, 5), M([[-1, 3], [2, -1]])) and mul(Mp, M([[-1, 3], [2, -1]])) == M([[5, -10], [10, -5]]) and scale(Fr(1, 5), M([[5, -10], [10, -5]])) == Af
      and det_leibniz(Af) == 3 and inv(Af) == scale(Fr(1, 3), M([[-1, 2], [-2, 1]])) and mul(inv(Af), col(4, 5)) == col(2, -1)
      and abs(x2 + 2 ** 0.5 / 2) < 1e-12 and abs(y2 - 9 * 2 ** 0.5 / 2) < 1e-12 and abs(x2 ** 2 + y2 ** 2 - 41) < 1e-9 and Fr(1, 2) + Fr(81, 2) == 41)
for t_ in (tex(Mm), r'\frac{1}{5}' + tex(M([[-1, 3], [2, -1]])), r'\frac{1}{5}' + tex(Mp) + tex(M([[-1, 3], [2, -1]])), r'\frac{1}{5}' + tex(M([[5, -10], [10, -5]])),
           tex(Af), r'\frac{1}{3}' + tex(M([[-1, 2], [-2, 1]])), tex(col(4, 5)), tex(col(2, -1)), r'-\frac{\sqrt2}{2}', r'\frac{9\sqrt2}{2}', r'\frac{\sqrt2}{2}\begin{pmatrix}1&-1\\1&1\end{pmatrix}'):
    on_mock('lx3', '[2]', 'a matrix or value', t_)
checked.add('lx3[2]')
# Mock 1 [3]
Aug = M([[1, 1, 0, 0, -6], [2, 0, -2, 4, -4], [1, -1, -2, 4, 2], [-2, -1, 1, -2, 8]])
r1 = Aug[0]; rows = [[a - 2 * b for a, b in zip(Aug[1], r1)], [a - b for a, b in zip(Aug[2], r1)], [a + 2 * b for a, b in zip(Aug[3], r1)]]
base = M([[0, 1, 1, -2, -4]])[0]
check("lx3 [3]: rank 2 for both; the printed rows; multiples of (0, 1, 1, -2 | -4); R1 - it = (1, 0, -1, 2 | -2); the roots solve all four",
      rank([r[:4] for r in Aug]) == 2 and rank(Aug) == 2 and rows == M([[0, -2, -2, 4, 8], [0, -2, -2, 4, 8], [0, 1, 1, -2, -4]])
      and rows[0] == [-2 * x for x in base] and rows[1] == [-2 * x for x in base] and rows[2] == base and [a - b for a, b in zip(r1, base)] == M([[1, 0, -1, 2, -2]])[0]
      and all(all(sum(Aug[i][k] * x[k] for k in range(4)) == Aug[i][4] for i in range(4)) for s, t in ((0, 0), (1, 2), (Fr(-3, 2), Fr(5, 7))) for x in [[-2 + s - 2 * t, -4 - s + 2 * t, s, t]]))
on_mock('lx3', '[3]', 'the system', r'\begin{cases}x_1+x_2=-6\\2x_1-2x_3+4x_4=-4\\x_1-x_2-2x_3+4x_4=2\\-2x_1-x_2+x_3-2x_4=8\end{cases}')
checked.add('lx3[3]')
# Mock 1 [4]
M41 = M([[-3, -2, 4, 1], [0, 2, -1, 0], [2, -3, -2, 0], [-1, 3, -2, -3]])
cyc = lambda a, b: M([[a if i == j else b if abs(i - j) in (1, 5) else 0 for j in range(6)] for i in range(6)])
Kb, Lb = M([[1, 2, 0], [2, 1, 2], [0, 2, 1]]), M([[0, 0, 2], [0, 0, 0], [2, 0, 0]])
check("lx3 [4]: (1) -36 along column 4 (minors 9 and 9); (2) the cyclic 6x6 with 1 and 2 is (X Y; Y X), |X+Y| = 5, |X-Y| = -27, -135",
      det_leibniz(M41) == -36 and det_leibniz(M([[0, 2, -1], [2, -3, -2], [-1, 3, -2]])) == 9 and det_leibniz(M([[-3, -2, 4], [0, 2, -1], [2, -3, -2]])) == 9
      and [M41[k][3] for k in range(4)].count(0) == 2 and -9 - 27 == -36
      and [r[:3] for r in cyc(1, 2)[:3]] == Kb and [r[3:] for r in cyc(1, 2)[:3]] == Lb and [r[3:] for r in cyc(1, 2)[3:]] == Kb and [r[:3] for r in cyc(1, 2)[3:]] == Lb
      and det_leibniz(add(Kb, Lb)) == 5 and det_leibniz(sub(Kb, Lb)) == -27 and det_leibniz(cyc(1, 2)) == -135)
for t_ in (vtex_(M41), vtex_(cyc(1, 2)), tex(Kb), tex(Lb), vtex_(add(Kb, Lb)), vtex_(sub(Kb, Lb)), vtex_(M([[0, 2, -1], [2, -3, -2], [-1, 3, -2]])), vtex_(M([[-3, -2, 4], [0, 2, -1], [2, -3, -2]]))):
    on_mock('lx3', '[4]', 'a determinant', t_)
checked.add('lx3[4]')
# Mock 2 [1]
A2 = [[-1, -1, -3], [0, 1, 1], [2, -2, 0]]; B2 = [[1, 2 - 1j, -1, 3], [0, 4, 0, -2], [-2, 1, 2, 3 + 1j], [3, -1, -3, 1]]
C2 = [[0, 1j], [1j, 0]]; D2 = [[2, -1], [-3, 1], [1, 4]]
Ainv2 = zscale(Fr(1, 2), [[2, 6, 2], [2, 6, 1], [-2, -4, -1]]); Cinv2 = [[0, -1j], [-1j, 0]]
check("lx4 [1]: C regular, not Hermitian, unitary; only AD and DC; |A| = 2, |B| = 0 (column 3 = -column 1), |C| = 1; A^-1, C^-1 = C*",
      ay_paper('lx4', {'A': A2, 'B': B2, 'C': C2, 'D': D2}, 'C', (True, False, True),
               {'AD': [[-2, -12], [-2, 5], [10, -4]], 'DC': [[-1j, 2j], [1j, -3j], [4j, 1j]]},
               {'A': 2, 'B': 0, 'C': 1}, {'A': Ainv2, 'C': Cinv2}, ['A', 'B', 'C'])
      and zeq(zH(C2), Cinv2) and all(B2[k][2] == -B2[k][0] for k in range(4))
      and zeq(zH(B2), [[1, 0, -2, 3], [2 + 1j, 4, 1, -1], [-1, 0, 2, -3], [3, -2, 3 - 1j, 1]])
      and [[cofac(M(A2), i, j) for j in range(3)] for i in range(3)] == M([[2, 2, -2], [6, 6, -4], [2, 1, -1]])
      and det_leibniz(M([[-1, -3], [2, 0]])) == 6 and det_leibniz(M([[-1, -1], [2, -2]])) == 4 and (-2 + 3 - 3, 1 - 1 - 12) == (-2, -12))
for t_ in (tex(M(A2)), ctex(B2), ctex(C2), tex(M(D2)), tex(M([[-2, -12], [-2, 5], [10, -4]])), ctex([[-1j, 2j], [1j, -3j], [4j, 1j]]),
           tex(T(M(A2))), ctex([[1, 0, -2, 3], [2 + 1j, 4, 1, -1], [-1, 0, 2, -3], [3, -2, 3 - 1j, 1]]), ctex(Cinv2), tex(T(M(D2))),
           r'\frac{1}{2}' + tex(M([[2, 6, 2], [2, 6, 1], [-2, -4, -1]])), r'\begin{vmatrix}-1&-3\\2&0\end{vmatrix}', r'\begin{vmatrix}-1&-1\\2&-2\end{vmatrix}'):
    on_mock('lx4', '[1]', 'a matrix', t_)
checked.add('lx4[1]')
# Mock 2 [2]
Af2 = M([[1, 2], [-1, 1]]); Mm2, Mp2 = M([[2, 1], [-1, 3]]), M([[0, 7], [-3, 2]])
c30, s30 = 3 ** 0.5 / 2, 0.5
x4, y4 = c30 * -1 - s30 * 4, s30 * -1 + c30 * 4
check("lx4 [2]: f(P) = (0, -3), f(Q) = (7, 2); R = P + Q = (3, 2), R' = (7, -1); A = M'M^-1; S = (-3, 1); S'' = ((-4 - √3)/2, (-1 + 4√3)/2), length kept",
      mul(Af2, col(2, -1)) == col(0, -3) and mul(Af2, col(1, 3)) == col(7, 2) and mul(Af2, col(3, 2)) == col(7, -1)
      and inv(Mm2) == scale(Fr(1, 7), M([[3, -1], [1, 2]])) and mul(Mp2, M([[3, -1], [1, 2]])) == M([[7, 14], [-7, 7]]) and scale(Fr(1, 7), M([[7, 14], [-7, 7]])) == Af2
      and det_leibniz(Af2) == 3 and inv(Af2) == scale(Fr(1, 3), M([[1, -2], [1, 1]])) and mul(inv(Af2), col(-1, 4)) == col(-3, 1)
      and abs(x4 - (-4 - 3 ** 0.5) / 2) < 1e-12 and abs(y4 - (-1 + 4 * 3 ** 0.5) / 2) < 1e-12 and abs(x4 ** 2 + y4 ** 2 - 17) < 1e-9)
for t_ in (tex(Mm2), r'\frac{1}{7}' + tex(M([[3, -1], [1, 2]])), r'\frac{1}{7}' + tex(Mp2) + tex(M([[3, -1], [1, 2]])), r'\frac{1}{7}' + tex(M([[7, 14], [-7, 7]])),
           tex(Af2), r'\frac{1}{3}' + tex(M([[1, -2], [1, 1]])), tex(col(-1, 4)), tex(col(-3, 1)), r'\frac{-4-\sqrt3}{2}', r'\frac{-1+4\sqrt3}{2}', "R'(7,-1)"):
    on_mock('lx4', '[2]', 'a matrix or value', t_)
checked.add('lx4[2]')
# Mock 2 [3]
Aug2 = M([[1, 1, 2, -5, 4], [1, -2, -2, 2, 2], [2, -1, 1, -4, 5], [-1, -2, 0, 4, -8]])
r1 = Aug2[0]; rows = [[a - b for a, b in zip(Aug2[1], r1)], [a - 2 * b for a, b in zip(Aug2[2], r1)], [a + b for a, b in zip(Aug2[3], r1)]]
piv = [-x for x in rows[2]]; q_ = M([[0, 0, 1, -1, -1]])[0]
check("lx4 [3]: the printed rows; the pivot row (0, 1, -2, 1 | 4); 3 times it gives multiples of (0, 0, 1, -1 | -1); rank 3; the reduced rows; the roots solve all four",
      rows == M([[0, -3, -4, 7, -2], [0, -3, -3, 6, -3], [0, -1, 2, -1, -4]]) and piv == M([[0, 1, -2, 1, 4]])[0]
      and [a + 3 * b for a, b in zip(rows[0], piv)] == [-10 * x for x in q_] and [a + 3 * b for a, b in zip(rows[1], piv)] == [-9 * x for x in q_]
      and rank([r[:4] for r in Aug2]) == 3 and rank(Aug2) == 3
      and [a + 2 * b for a, b in zip(piv, q_)] == M([[0, 1, 0, -1, 2]])[0] and [a - b - 2 * c for a, b, c in zip(r1, M([[0, 1, 0, -1, 2]])[0], q_)] == M([[1, 0, 0, -2, 4]])[0]
      and all(all(sum(Aug2[i][k] * x[k] for k in range(4)) == Aug2[i][4] for i in range(4)) for t in (0, 1, Fr(-5, 3)) for x in [[4 + 2 * t, 2 + t, -1 + t, t]]))
on_mock('lx4', '[3]', 'the system', r'\begin{cases}x_1+x_2+2x_3-5x_4=4\\x_1-2x_2-2x_3+2x_4=2\\2x_1-x_2+x_3-4x_4=5\\-x_1-2x_2+4x_4=-8\end{cases}')
checked.add('lx4[3]')
# Mock 2 [4]
M42 = M([[0, 0, 2, 2], [-3, 0, -2, 0], [-1, 4, 1, -1], [1, -1, 3, -2]])
sqm = lambda n: M([[min(i, j) ** 2 for j in range(1, n + 1)] for i in range(1, n + 1)])
check("lx4 [4]: (1) 120 along row 1 (minors 27 and -33); (2) D_n = 1·3·5···(2n-1) for n = 1..8, the row steps, D_5 = 945",
      det_leibniz(M42) == 120 and det_leibniz(M([[-3, 0, 0], [-1, 4, -1], [1, -1, -2]])) == 27 and det_leibniz(M([[-3, 0, -2], [-1, 4, 1], [1, -1, 3]])) == -33
      and 2 * 27 - 2 * -33 == 120 and all(det_leibniz(sqm(n)) == math.prod(2 * k - 1 for k in range(1, n + 1)) for n in range(1, 7))
      and all(i * i - (i - 1) ** 2 == 2 * i - 1 for i in range(1, 30)) and math.prod(2 * k - 1 for k in range(1, 6)) == 945)
for t_ in (vtex_(M42), vtex_(M([[-3, 0, 0], [-1, 4, -1], [1, -1, -2]])), vtex_(M([[-3, 0, -2], [-1, 4, 1], [1, -1, 3]]))):
    on_mock('lx4', '[4]', 'a determinant', t_)
checked.add('lx4[4]')
# ---- Mock 3 (lx1, in the quizzes' style) ----
A1, B1, C1 = M([[1, -2, 0], [3, 1, -1]]), M([[2, 1], [0, -1], [1, 3]]), M([[1, 2], [-1, 0]])
check("lx1 [1]: sizes, the defined products AB, BA, BC, CA and C^2, AB, BA, B^T - 2A and both traces 1",
      defined_products({'A': A1, 'B': B1, 'C': C1}) == sorted(['AB', 'BA', 'BC', 'CA', 'CC'])
      and mul(A1, B1) == M([[2, 3], [5, -1]]) and mul(B1, A1) == M([[5, -3, -1], [-3, -1, 1], [10, 1, -3]])
      and sub(T(B1), scale(2, A1)) == M([[0, 4, 1], [-5, -3, 5]]) and tr(mul(A1, B1)) == tr(mul(B1, A1)) == 1)
for t_ in (tex(A1), tex(B1), tex(C1), tex(mul(A1, B1)), tex(mul(B1, A1)), tex(T(B1)), working(T(B1), scale(2, A1), '-'), tex(sub(T(B1), scale(2, A1)))):
    on_mock('lx1', '[1]', 'a matrix', t_)
checked.add('lx1[1]')
K1 = [[1 + 1j, 2], [-3j, 1 - 2j], [4, 1j]]
Hf = lambda u, v, w: [[1, u + 2j, 0], [v - 2j, 4 + (u - 1) * v * 1j, w + 1j], [0, 3 - 1j, -2]]
grid = [x / 2 for x in range(-8, 9)]
sols = [(u, v, w) for u in grid for v in grid for w in grid if herm_ok(Hf(u, v, w))]
check("lx1 [2]: K*; H Hermitian exactly for (u, v, w) = (0, 0, 3) and (1, 1, 3) on a grid of halves; |H| = -10 and -8",
      hconj(K1) == [[1 - 1j, 3j, 4], [2, 1 + 2j, -1j]] and sols == [(0.0, 0.0, 3.0), (1.0, 1.0, 3.0)]
      and zdet([[zc(z) for z in row] for row in Hf(0, 0, 3)]) == -10 and zdet([[zc(z) for z in row] for row in Hf(1, 1, 3)]) == -8
      and zdet([[zc(4), zc(3 + 1j)], [zc(3 - 1j), zc(-2)]]) == -18)
for t_ in (ztex(K1), ztex(hconj(K1)), ztex(Hf(0, 0, 3)), ztex(Hf(1, 1, 3))):
    on_mock('lx1', '[2]', 'a matrix', t_)
checked.add('lx1[2]')
S3, F4, B4 = M([[2, -1, 3], [1, 4, 0], [-2, 1, 5]]), M([[1, 2, -1, 3], [2, 5, 1, 4], [-1, 0, 4, 2], [3, 7, 1, 8]]), M([[2, 3, 0, 0], [1, 4, 0, 0], [5, -2, 3, -1], [7, 6, 2, 1]])
F4r = radd(radd(radd(F4, 1, 0, -2), 2, 0, 1), 3, 0, -3)
Ad, Bd = diag(2, 1, 1), diag(-3, 1, 1)
check("lx1 [3]: Sarrus 72 term by term, the 4x4 is -12 (the reduced rows as printed), the block triangle 25, and -16, 9/2, -6",
      sarrus(S3) == det_leibniz(S3) == 72 and [2 * 4 * 5, -1 * 0 * -2, 3 * 1 * 1, -(3 * 4 * -2), -(2 * 0 * 1), -(-1 * 1 * 5)] == [40, 0, 3, 24, 0, 5]
      and det_leibniz(F4) == -12 and F4r == M([[1, 2, -1, 3], [0, 1, 3, -2], [0, 2, 3, 5], [0, 1, 4, -1]]) and det_leibniz([r[1:] for r in F4r[1:]]) == -12
      and 1 * (-3 - 20) - 3 * (-2 - 5) - 2 * (8 - 3) == -12 and det_leibniz(B4) == 25 == 5 * 5
      and det_leibniz(scale(-2, Ad)) == -16 and det_leibniz(mul(inv(Ad), mul(Bd, Bd))) == Fr(9, 2) and det_leibniz(mul(T(Ad), Bd)) == -6)
for t_ in (vtex_(S3), vtex_(F4), vtex_(B4), vtex_(F4r), vtex_([r[1:] for r in F4r[1:]])):
    on_mock('lx1', '[3]', 'a determinant', t_)
checked.add('lx1[3]')
A4, B2 = M([[1, 0, 2], [2, 1, 0], [0, 1, 1]]), M([[3, -1], [2, 1]])
cof4 = [[cofac(A4, i, j) for j in range(3)] for i in range(3)]
pB = add(add(sub(mpow(B2, 4), scale(3, mpow(B2, 3))), add(scale(2, mpow(B2, 2)), B2)), scale(-4, eye(2)))
check("lx1 [4]: |A| = 5, the cofactors as printed, A^-1; B^2 - 4B + 5I = O; the division; p(B) = -9I",
      det_leibniz(A4) == 5 and cof4 == M([[1, -2, 2], [2, 1, -1], [-2, 4, 1]]) and inv(A4) == scale(Fr(1, 5), T(cof4))
      and add(sub(mpow(B2, 2), scale(4, B2)), scale(5, eye(2))) == zeros(2, 2) and mpow(B2, 2) == M([[7, -4], [8, -1]])
      and all((x * x - 4 * x + 5) * (x * x + x + 1) - 9 == x ** 4 - 3 * x ** 3 + 2 * x * x + x - 4 for x in range(-6, 7)) and pB == scale(-9, eye(2)))
for t_ in (tex(A4), tex(B2), r'\frac{1}{5}' + tex(T(cof4)), tex(mpow(B2, 2))):
    on_mock('lx1', '[4]', 'a matrix', t_)
checked.add('lx1[4]')
Pp, Qp, Rp = col(2, 1), col(1, 1), col(4, 3)
Mm, Mp = M([[2, 1], [1, 1]]), M([[1, 2], [1, 3]])
A5 = mul(Mp, inv(Mm))
check("lx1 [5]: R = P + 2Q gives a = 1, b = 3; A = M'M^-1; AR = (5, 7); S = (-7, -2); R90 A",
      add(Pp, scale(2, Qp)) == Rp and A5 == M([[-1, 3], [-2, 5]]) and mul(A5, Rp) == col(5, 7) and mul(A5, Pp) == col(1, 1) and mul(A5, Qp) == col(2, 3)
      and inv(Mm) == M([[1, -1], [-1, 2]]) and inv(A5) == M([[5, -3], [2, -1]]) and mul(inv(A5), col(1, 4)) == col(-7, -2)
      and mul(M([[0, -1], [1, 0]]), A5) == M([[2, -5], [-1, 3]]))
for t_ in (tex(Mp), tex(Mm), tex(inv(Mm)), tex(A5), tex(inv(A5)), tex(M([[2, -5], [-1, 3]]))):
    on_mock('lx1', '[5]', 'a matrix', t_)
checked.add('lx1[5]')
S6 = M([[1, 2, -1], [2, 3, 1], [3, 5, 0]])
b6 = [Fr(2), Fr(5), Fr(7)]
x0, dirs = solve_sys(S6, b6)
K6 = lambda k: M([[1, 1, 1], [1, 3, k], [2, 4, 3]])
step1 = radd(radd(radd(M([r + [b] for r, b in zip(S6, b6)]), 1, 0, -2), 2, 0, -3), 2, 1, -1)
step2 = radd([step1[0], [-v for v in step1[1]], step1[2]], 0, 1, -2)
check("lx1 [6]: the printed sweeping-out steps, roots (4 - 5t, -1 + 3t, t) with one parameter; Cramer x = 2, y = -3; |A| = 4 - 2k, k = 2, roots t(-1, -1, 2)",
      step1 == M([[1, 2, -1, 2], [0, -1, 3, 1], [0, 0, 0, 0]]) and step2 == M([[1, 0, 5, 4], [0, 1, -3, -1], [0, 0, 0, 0]])
      and len(dirs) == 1 and all(mul(S6, col(4 - 5 * t, -1 + 3 * t, t)) == col(*b6) for t in range(-3, 4))
      and det_leibniz(M([[2, -1], [3, 2]])) == 7 and det_leibniz(M([[7, -1], [0, 2]])) == 14 and det_leibniz(M([[2, 7], [3, 0]])) == -21
      and mul(inv(M([[2, -1], [3, 2]])), col(7, 0)) == col(2, -3)
      and all(det_leibniz(K6(k)) == 4 - 2 * k for k in range(-4, 6)) and mul(K6(2), col(-1, -1, 2)) == zeros(3, 1) and rank(K6(2)) == 2)
for t_ in (atex(step1, 3), atex(step2, 3)):
    on_mock('lx1', '[6]', 'an augmented matrix', t_)
checked.add('lx1[6]')
# ---- Mock 4 (lx2, in the quizzes' style) ----
u2, v2 = col(1, -2, 2), col(3, 0, -1)
A21 = M([[2, 1, 0], [-1, 3, 4], [0, 2, -2]])
C21 = M([[1, 4], [0, 3]])
xy = [(x, y) for x in range(-6, 7) for y in range(-6, 7) if mpow(M([[x, 4], [-1, y]]), 2) == zeros(2, 2)]
check("lx2 [1]: u^T v = 1, u v^T; (x 4; -1 y)^2 = O only for (2, -2) and (-2, 2) (x + y = 0 and xy + 4 = 0); tr A = 3, tr(A^T A) = 39; C = S + K",
      mul(T(u2), v2)[0][0] == 1 and xy == [(-2, 2), (2, -2)] and tr(A21) == 3 and tr(mul(T(A21), A21)) == 39 == sum(a * a for row in A21 for a in row)
      and add(M([[1, 2], [2, 3]]), M([[0, 2], [-2, 0]])) == C21 and scale(Fr(1, 2), add(C21, T(C21))) == M([[1, 2], [2, 3]])
      and mpow(M([[2, 4], [-1, -2]]), 2) == zeros(2, 2))
for t_ in (tex(A21), tex(mul(u2, T(v2))), wtex2(M([[2, 4], [-1, -2]]), M([[2, 4], [-1, -2]])), tex(M([[1, 2], [2, 3]])) + '+' + tex(M([[0, 2], [-2, 0]]))):
    on_mock('lx2', '[1]', 'a matrix', t_)
checked.add('lx2[1]')
ab = [(a, b) for a in range(-6, 7) for b in range(-6, 7) if mul(T(scale(Fr(1, 5), M([[3, a], [b, 3]]))), scale(Fr(1, 5), M([[3, a], [b, 3]]))) == eye(2)]
U2 = [[zc(1), zc(1j)], [zc(1), zc(-1j)]]   # sqrt2 U
P2 = scale(Fr(1, 3), M([[2, 2, 1], [-2, 1, 2], [1, -2, 2]]))
check("lx2 [2]: Q is orthogonal exactly for (a, b) = (-4, 4) and (4, -4), so a = 4, b = -4; (sqrt2 U)*(sqrt2 U) = 2I; P orthogonal and x = (1, 1, 5)",
      ab == [(-4, 4), (4, -4)] and zeq(zmul(zH(U2), U2), zscale(2, zeye(2))) and mul(T(P2), P2) == eye(3)
      and mul(T(P2), col(3, 3, 3)) == col(1, 1, 5) and mul(P2, col(1, 1, 5)) == col(3, 3, 3))
for t_ in (r'\frac{1}{3}' + tex(scale(3, P2)), r'\frac{1}{5}\begin{pmatrix}3&4\\-4&3\end{pmatrix}', r'\frac{1}{\sqrt2}\begin{pmatrix}1&1\\-i&i\end{pmatrix}'):
    on_mock('lx2', '[2]', 'a matrix', t_)
checked.add('lx2[2]')
D4 = lambda x, n=4: M([[x if i == j else 1 for j in range(n)] for i in range(n)])
AB4 = M([[2, 1, 1, 0], [0, 3, 2, 1], [1, 0, 2, 1], [2, 1, 0, 3]])
Ab, Bb = M([[2, 1], [0, 3]]), M([[1, 0], [2, 1]])
check("lx2 [3]: 6! = 720 and (4,1,3,2) has 4 inversions (+); D_n = (x + n - 1)(x - 1)^(n-1) for n = 2..5; the 4x4 is 40 = |A+B||A-B|; lambda = 4, -1",
      math.factorial(6) == 720 and inversions((3, 0, 2, 1)) == 4
      and all(det_leibniz(D4(x, n)) == (x + n - 1) * (x - 1) ** (n - 1) for n in range(2, 6) for x in range(-4, 6))
      and det_leibniz(AB4) == 40 == det_leibniz(add(Ab, Bb)) * det_leibniz(sub(Ab, Bb)) and [r[:2] for r in AB4[:2]] == Ab and [r[2:] for r in AB4[:2]] == Bb
      and [r[:2] for r in AB4[2:]] == Bb and [r[2:] for r in AB4[2:]] == Ab and det_leibniz(add(Ab, Bb)) == 10 and det_leibniz(sub(Ab, Bb)) == 4
      and [L for L in range(-8, 9) if det_leibniz(M([[L - 1, 2], [3, L - 2]])) == 0] == [-1, 4])
on_mock('lx2', '[3]', 'the 4x4', vtex_(AB4))
on_mock('lx2', '[3]', 'A + B and A - B', vtex_(add(Ab, Bb)) + vtex_(sub(Ab, Bb)))
checked.add('lx2[3]')
A24, B24 = M([[5, 2], [3, 1]]), M([[1, 1, 0], [0, 1, 1], [1, 0, 2]])
aug = M([r + e for r, e in zip(B24, eye(3))])
aug1 = radd(radd(aug, 2, 0, -1), 2, 1, 1)
E1b = M([[1, 0, 0], [0, 1, 0], [-1, 0, 1]])
E2b = M([[1, 0, 0], [0, 0, 1], [0, 1, 0]])
check("lx2 [4]: A^-1 = (-1 2; 3 -5); the printed (B|I) step; B^-1 = (1/3)(...); E1, E2 and E2 E1 B",
      inv(A24) == M([[-1, 2], [3, -5]]) and aug1 == M([[1, 1, 0, 1, 0, 0], [0, 1, 1, 0, 1, 0], [0, 0, 3, -1, 1, 1]])
      and inv(B24) == scale(Fr(1, 3), M([[2, -2, 1], [1, 2, -1], [-1, 1, 1]])) and mul(E1b, B24) == radd(B24, 2, 0, -1)
      and mul(E2b, mul(E1b, B24)) == M([[1, 1, 0], [0, -1, 2], [0, 1, 1]]))
for t_ in (tex(A24), tex(B24), tex(inv(A24)), atex(aug1, 3), r'\frac{1}{3}' + tex(scale(3, inv(B24))), tex(E1b), tex(E2b), tex(mul(E2b, mul(E1b, B24)))):
    on_mock('lx2', '[4]', 'a matrix', t_)
checked.add('lx2[4]')
A25 = [[QS(3, 1), QS(3, 0, -1)], [QS(3, 0, 1), QS(3, 1)]]
F25 = M([[2, -1], [1, 3]])
check("lx2 [5]: r = 2 and 60 degrees (cos 1/2, sin sqrt3/2); A^3 = -8I; A(1, 1) = (1 - sqrt3, sqrt3 + 1); [f], |[f]| = 7, the point (1, 1)",
      qpow(A25, 3) == [[-8, 0], [0, -8]] and A25[0][0] + A25[0][1] == QS(3, 1, -1) and A25[1][0] + A25[1][1] == QS(3, 1, 1)
      and det_leibniz(F25) == 7 and mul(inv(F25), col(1, 4)) == col(1, 1) and mul(F25, col(1, 1)) == col(1, 4))
on_mock('lx2', '[5]', 'the matrix of f', tex(F25))
checked.add('lx2[5]')
A26 = lambda a: M([[1, 1, 1], [1, 2, 3], [2, 3, a]])
def kind26(a, b):
    sol = solve_sys(A26(a), [Fr(1), Fr(3), Fr(b)])
    return 'none' if sol is None else ('unique' if not sol[1] else 'indeterminate')
red = radd(radd(radd(M([[1, 1, 1, 1], [1, 2, 3, 3], [2, 3, 4, 4]]), 1, 0, -1), 2, 0, -2), 2, 1, -1)
cr = [det_leibniz([[([1, 3, 6][r] if c == i else A26(5)[r][c]) for c in range(3)] for r in range(3)]) for i in range(3)]
check("lx2 [6]: |A| = a - 4; unique for a != 4, at a = 4 indeterminate exactly for b = 4; the reduced rows; roots (-1 + t, 2 - 2t, t); Cramer at a = 5, b = 6: 1, -2, 2",
      all(det_leibniz(A26(a)) == a - 4 for a in range(-3, 9)) and all(kind26(a, b) == 'unique' for a in (0, 2, 5, 7) for b in (-1, 4, 6))
      and all(kind26(4, b) == ('indeterminate' if b == 4 else 'none') for b in range(-2, 8)) and red == M([[1, 1, 1, 1], [0, 1, 2, 2], [0, 0, 0, 0]])
      and all(mul(A26(4), col(-1 + t, 2 - 2 * t, t)) == col(1, 3, 4) for t in range(-3, 4)) and det_leibniz(A26(5)) == 1 and cr == [1, -2, 2]
      and mul(A26(5), col(1, -2, 2)) == col(1, 3, 6))
on_mock('lx2', '[6]', 'the reduced rows', r'\left(\begin{array}{ccc|c}1&1&1&1\\0&1&2&2\\0&0&0&b-4\end{array}\right)')
for i, X in enumerate([[[([1, 3, 6][r] if c == i else A26(5)[r][c]) for c in range(3)] for r in range(3)] for i in range(3)]):
    on_mock('lx2', '[6]', f'the determinant for unknown {i + 1}', vtex_(M(X)))
checked.add('lx2[6]')

# ================= every problem, follow-up question and formula row has a check, every problem its tags =================
missing = [pid for pid in PROBS if pid not in checked]
check("every practice problem has a check", not missing, missing)
fus = [f"F{no}{'AB'[k]}{x['label']}" for no, sheets in FU.items() for k, sh in enumerate(sheets) for x in sh['qs']]
check("every follow-up question has a check", all(f in checked for f in fus), [f for f in fus if f not in checked])
rows = [f"{g['id']}.{k}" for g in PAGE['formulas'] for k in range(1, len(g['rows']) + 1)]
check("every formula row has a check", all(r in checked for r in rows), [r for r in rows if r not in checked])
mqs = [m['id'] + q['label'] for m in PAGE['mocks'] for q in m['qs']]
check("every mock question has a check", all(q in checked for q in mqs), [q for q in mqs if q not in checked])
check("every practice problem has search tags, and no tags name a missing problem",
      set(PAGE['tags']) == set(PROBS), sorted(set(PAGE['tags']) ^ set(PROBS)))

print("\nFAILED:" if fails else "\nALL LINEAR ALGEBRA CHECKS PASSED", fails if fails else "")
sys.exit(1 if fails else 0)
