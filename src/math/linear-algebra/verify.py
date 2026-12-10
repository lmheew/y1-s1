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
console.log(JSON.stringify({ units: c.units, habits: c.habits, practice: c.practice, formulas: x.formulas, tags: x.tags, followups: f.followups }));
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

# ================= SUMMARY: Classes 35–40 =================
U1 = next(u for u in PAGE['units'] if u['id'] == 'u1')
IDEAS, WATCH = U1['ideas'], U1['watch']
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
A, B = M([[1, 1], [2, 2]]), M([[1, -1], [-1, 1]])
check("summary: a product of two non-zero matrices can be O", mul(A, B) == zeros(2, 2) and A != zeros(2, 2) != B
      and tex(A) + tex(B) + '=' + tex(zeros(2, 2)) in IDEAS)
A = M([[4, 3], [2, 2]])
check("summary: the 2x2 inverse example, with ad - bc = 4*2 - 3*2 = 2", det2(A) == 4 * 2 - 3 * 2 == 2
      and inv(A) == scale(Fr(1, 2), M([[2, -3], [-2, 4]])) == M([[1, Fr(-3, 2)], [-1, 2]]) and r'4\cdot2-3\cdot2=2' in IDEAS)
check("summary: the example's working is in the Summary", tex(A) + r'^{-1}&=\frac{1}{2}' + tex(M([[2, -3], [-2, 4]])) + r'\\[4pt]&=' + tex(inv(A)) in IDEAS)
U2 = next(u for u in PAGE['units'] if u['id'] == 'u2')
A = M([[4, 1], [2, 3]])
check("summary: Cayley–Hamilton example A^2 - 7A + 10I = O", add(sub(mul(A, A), scale(7, A)), scale(10, eye(2))) == zeros(2, 2) and tex(A) in U1['ideas'] and 'A^2-7A+10I=O' in U1['ideas'])
check("summary: the triangular example is -6", det_leibniz(M([[3, 1, 5], [0, -2, 4], [0, 0, 1]])) == -6 and r'\begin{vmatrix}3&1&5\\0&-2&4\\0&0&1\end{vmatrix}=3\cdot(-2)\cdot1=-6' in U2['ideas'])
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
D, A = M([[2, 0], [0, 3]]), M([[1, 4], [5, 6]])
check("summary: D on the left scales the rows, on the right the columns", mul(D, A) == M([[2, 8], [15, 18]]) and mul(A, D) == M([[2, 12], [10, 18]])
      and tex(D) + tex(A) + '&=' + tex(mul(D, A)) in IDEAS and tex(A) + tex(D) + '&=' + tex(mul(A, D)) in IDEAS)
S = M([[1, 4, -2], [4, 0, 5], [-2, 5, 3]])
check("summary: the symmetric example is symmetric", T(S) == S and tex(S) in IDEAS)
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
check("summary: (AA^T)^T = (A^T)^T A^T = AA^T is in the Summary", r'(AA^T)^T=(A^T)^TA^T=AA^T' in IDEAS)
for law in (r'(AB)^{-1}&=B^{-1}A^{-1}', r'(A^{-1})^{-1}&=A', r'(kA)^{-1}&=\frac{1}{k}A^{-1}', r'A^rA^s=A^{r+s},\qquad (A^r)^s=A^{rs}',
            r'(A^T)^T&=A', r'(A\pm B)^T&=A^T\pm B^T', r'(kA)^T&=kA^T', r'(AB)^T&=B^TA^T', r'D^k=\operatorname{diag}(d_1^k,\dots,d_n^k)',
            r'p(A)=a_0I+a_1A+\dots+a_mA^m', r'p(A)=A^2-2A+3I', r'AA^{-1}=A^{-1}A=I', r'A+O=A,\quad A-A=O,\quad AO=O'):
    check(f"summary: {law.replace('&', '')} is stated", law in IDEAS)
# Class 39 (1 Dec): matrix transformations, linearity, the standard matrix, operators on the plane
A = M([[1, 2, 0], [-1, 0, 3]])
check("summary: the matrix transformation example sends (1,1,1) to (3,2)", mul(A, col(1, 1, 1)) == col(3, 2) and r'sends $(1,1,1)$ to $(3,2)$' in IDEAS
      and all(mul(A, col(a, b, c)) == col(a + 2 * b, -a + 3 * c) for a, b, c in ((rng.randint(-9, 9), rng.randint(-9, 9), rng.randint(-9, 9)) for _ in range(20)))
      and tex(A) + r'\begin{pmatrix}x_1\\x_2\\x_3\end{pmatrix}=\begin{pmatrix}x_1+2x_2\\-x_1+3x_3\end{pmatrix}' in IDEAS)
Tf = lambda x1, x2: (2 * x1 - x2, x1 + 3 * x2, 4 * x2)
check("summary: the standard matrix example, from T(e1) = (2,1,0) and T(e2) = (-1,3,4)", Tf(1, 0) == (2, 1, 0) and Tf(0, 1) == (-1, 3, 4)
      and '[T]=' + tex(T(M([Tf(1, 0), Tf(0, 1)]))) in IDEAS and tex(T(M([Tf(1, 0), Tf(0, 1)]))) == tex(M([[2, -1], [1, 3], [0, 4]])))
check("summary: a shift is not linear: T(0) = (1, 0)", (0 + 1, 0) != (0, 0) and r'$T(x,y)=(x+1,y)$' in IDEAS)
OPS = {'refl_x': (lambda x, y: (x, -y), M([[1, 0], [0, -1]])), 'refl_y': (lambda x, y: (-x, y), M([[-1, 0], [0, 1]])),
       'refl_yx': (lambda x, y: (y, x), M([[0, 1], [1, 0]])), 'proj_x': (lambda x, y: (x, 0), M([[1, 0], [0, 0]])),
       'proj_y': (lambda x, y: (0, y), M([[0, 0], [0, 1]]))}
pts = [(Fr(rng.randint(-9, 9)), Fr(rng.randint(-9, 9))) for _ in range(30)]
for key, (f, Mx) in OPS.items():
    check(f"summary: the operator {key}: its matrix sends every point where the map does", all(mul(Mx, col(x, y)) == col(*f(x, y)) for x, y in pts))
check("summary: the reflections' matrices are in the Summary, in the order of the text", ',\\quad'.join(tex(OPS[k][1]) for k in ('refl_x', 'refl_y', 'refl_yx')) in IDEAS)
check("summary: the projections' matrices are in the Summary", ',\\quad'.join(tex(OPS[k][1]) for k in ('proj_x', 'proj_y')) in IDEAS)
ok_rot = True
for _ in range(50):
    th, x, y = rng.uniform(-7, 7), rng.uniform(-5, 5), rng.uniform(-5, 5)
    w = complex(x, y) * complex(math.cos(th), math.sin(th))           # turning by th about the origin
    ok_rot &= math.isclose(math.cos(th) * x - math.sin(th) * y, w.real, abs_tol=1e-9) and math.isclose(math.sin(th) * x + math.cos(th) * y, w.imag, abs_tol=1e-9)
check("summary: R_theta turns every point by theta (50 random ones), and a quarter turn sends (x,y) to (-y,x)", ok_rot
      and all(math.isclose(a, b, abs_tol=1e-12) for a, b in zip((math.cos(math.pi / 2) * 3 - math.sin(math.pi / 2) * 5, math.sin(math.pi / 2) * 3 + math.cos(math.pi / 2) * 5), (-5, 3)))
      and r'R_\theta=\begin{pmatrix}\cos\theta&-\sin\theta\\\sin\theta&\cos\theta\end{pmatrix}' in IDEAS and r'sends $(x,y)$ to $(-y,x)$' in IDEAS)
for law in (r'T(\mathbf u+\mathbf v)&=T(\mathbf u)+T(\mathbf v)\\T(k\mathbf u)&=kT(\mathbf u)', r'[T]=\big(\,T(\mathbf e_1)\mid T(\mathbf e_2)\mid\cdots\mid T(\mathbf e_n)\,\big)'):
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
            r'(AB)C&=A(BC)', r'A(B+C)&=AB+AC', r'(A+B)C&=AC+BC', r'r(AB)&=(rA)B=A(rB)', r'(A+B)^2=A^2+AB+BA+B^2'):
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
# 1.6  3X + A = 2B
A = M([[1, -4], [6, 0]]); B = M([[2, 1], [0, -3]])
X = scale(Fr(1, 3), sub(scale(2, B), A))
check("P1.6: X = (2B - A)/3", X == M([[1, 2], [-2, -2]]))
check("P1.6: 3X + A = 2B", add(scale(3, X), A) == scale(2, B))
on_page('1.6', 'A', tex(A), ('stem',)); on_page('1.6', 'B', tex(B), ('stem',))
on_page('1.6', 'X', tex(X), ('answer',))
on_page('1.6', 'the working of 2B - A', working(scale(2, B), A, '-'), ('sol',))
on_page('1.6', '2B - A', tex(sub(scale(2, B), A)), ('sol',))
on_page('1.6', 'the working of the check 3X + A', working(scale(3, X), A, '+'), ('sol',))
on_page('1.6', '2B in the check', tex(scale(2, B)) + '=2B', ('sol',))
checked.add('1.6')
# 1.7  X + Y = A and X - Y = B
A = M([[4, 2], [-2, 6]]); B = M([[2, -4], [0, 2]])
X, Y = scale(Fr(1, 2), add(A, B)), scale(Fr(1, 2), sub(A, B))
check("P1.7: X = (A + B)/2 and Y = (A - B)/2", X == M([[3, -1], [-1, 4]]) and Y == M([[1, 3], [-1, 2]]))
check("P1.7: X + Y = A and X - Y = B", add(X, Y) == A and sub(X, Y) == B)
for what, s in (('A', tex(A)), ('B', tex(B))):
    on_page('1.7', what, s, ('stem',))
for what, s in (('X', tex(X)), ('Y', tex(Y))):
    on_page('1.7', what, s, ('answer',))
on_page('1.7', 'A + B', tex(add(A, B)), ('sol',)); on_page('1.7', 'A - B', tex(sub(A, B)), ('sol',))
checked.add('1.7')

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
# 1.13  every X with AX = XA, for A = [[1, 1], [0, 1]]: exactly c = 0 and d = a (all integer entries in -3..3)
A = M([[1, 1], [0, 1]])
grid = [M([[a, b], [c, d]]) for a, b, c, d in itertools.product(range(-3, 4), repeat=4)]
comm = [X for X in grid if mul(A, X) == mul(X, A)]
check("P1.13: AX = XA exactly when c = 0 and d = a", all(X[1][0] == 0 and X[1][1] == X[0][0] for X in comm)
      and len(comm) == 7 * 7 and all(mul(A, X) == mul(X, A) for X in grid if X[1][0] == 0 and X[1][1] == X[0][0]))
check("P1.13: AX and XA with letters, at a = 2, b = 5, c = -1, d = 3", (lambda a, b, c, d: mul(A, M([[a, b], [c, d]])) == M([[a + c, b + d], [c, d]])
      and mul(M([[a, b], [c, d]]), A) == M([[a, a + b], [c, c + d]]))(2, 5, -1, 3))
on_page('1.13', 'A', tex(A), ('stem',))
on_page('1.13', 'the answer', r'X=\begin{pmatrix}a&b\\0&a\end{pmatrix}', ('answer',))
on_page('1.13', 'AX and XA', r'AX=\begin{pmatrix}a+c&b+d\\c&d\end{pmatrix},\quad XA=\begin{pmatrix}a&a+b\\c&c+d\end{pmatrix}', ('sol',))
checked.add('1.13')
# 1.14  the square of a sum
A = M([[1, 2], [0, 1]]); B = M([[1, 0], [1, 1]])
S = add(A, B); L = mul(S, S); W = add(add(mul(A, A), scale(2, mul(A, B))), mul(B, B))
check("P1.14 (1): (A + B)^2", S == M([[2, 2], [1, 2]]) and L == M([[6, 8], [4, 6]]))
check("P1.14 (2): A^2 + 2AB + B^2", W == M([[8, 8], [4, 4]]))
check("P1.14 (3): they differ by BA - AB", sub(L, W) == sub(mul(B, A), mul(A, B)) == M([[-2, 0], [0, 2]]) and mul(B, A) == M([[1, 2], [1, 3]]))
for what, s in (('A', tex(A)), ('B', tex(B))):
    on_page('1.14', what, s, ('stem',))
for what, s in (('(1)', tex(L)), ('(2)', tex(W)), ('(3)', tex(sub(mul(B, A), mul(A, B))))):
    on_page('1.14', what, s, ('answer',))
for what, s in (('A + B', tex(S)), ('A^2', 'A^2=' + tex(mul(A, A))), ('AB', 'AB=' + tex(mul(A, B))), ('B^2', 'B^2=' + tex(mul(B, B))),
                ('BA', 'BA=' + tex(mul(B, A)))):
    on_page('1.14', what, s, ('sol',))
checked.add('1.14')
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
# 1.17  a product of zero, and no cancelling
A = M([[1, 2], [2, 4]]); B = M([[2, -4], [-1, 2]])
check("P1.17 (1)(2): AB = O, but BA is not", mul(A, B) == zeros(2, 2) and mul(B, A) == M([[-6, -12], [3, 6]]))
check("P1.17: the entries written out", [1 * 2 + 2 * (-1), 1 * (-4) + 2 * 2, 2 * 2 + 4 * (-1), 2 * (-4) + 4 * 2] == [0, 0, 0, 0] and 2 * 1 + (-4) * 2 == -6 == mul(B, A)[0][0]
      and r'$1\cdot2+2\cdot(-1)=0$, $1\cdot(-4)+2\cdot2=0$, $2\cdot2+4\cdot(-1)=0$ and $2\cdot(-4)+4\cdot2=0$' in PROBS['1.17']['sol'] and r'$2\cdot1+(-4)\cdot2=-6$' in PROBS['1.17']['sol'])
check("P1.17 (3): C = O, or any kB with k != 1, gives AC = AB; A is singular (1*4 - 2*2 = 0)", mul(A, zeros(2, 2)) == mul(A, B)
      and all(mul(A, scale(k, B)) == mul(A, B) and scale(k, B) != B for k in (-3, -1, 0, 2, 5)) and det2(A) == 1 * 4 - 2 * 2 == 0 and inv(A) is None)
on_page('1.17', 'A', tex(A), ('stem',)); on_page('1.17', 'B', tex(B), ('stem',))
on_page('1.17', '(1)', tex(zeros(2, 2)), ('answer',)); on_page('1.17', '(2)', tex(mul(B, A)), ('answer',))
checked.add('1.17')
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
on_page('1.20', 'X = A^-1 B', 'X=A^{-1}B=' + tex(Ai) + tex(B) + '=' + tex(X1), ('sol',))
on_page('1.20', 'X = B A^-1', 'X=BA^{-1}=' + tex(B) + tex(Ai) + '=' + tex(X2), ('sol',))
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
for what, s in (('AB', 'AB=' + tex(AB)), ('(AB)^-1', '(AB)^{-1}=' + tex(inv(AB))), ('B^-1 A^-1', 'B^{-1}A^{-1}=' + tex(Bi) + tex(Ai) + '=' + tex(mul(Bi, Ai))),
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
# 1.26  a matrix transformation
A = M([[2, -1, 0], [1, 3, -2]])
check("P1.26 (1): 2 x 3, so R^3 -> R^2", shape(A) == (2, 3) and r'$T_A:\mathbb{R}^3\to\mathbb{R}^2$' in PROBS['1.26']['answer'][0])
check("P1.26 (2): T_A(1, 2, -1) = (0, 9)", mul(A, col(1, 2, -1)) == col(0, 9) and [2 - 2 + 0, 1 + 6 + 2] == [0, 9] and PROBS['1.26']['answer'][1] == r'(2) $(0,9)$')
check("P1.26 (3): the images of e1, e2 and e3 are the columns", [mul(A, col(*e)) for e in ((1, 0, 0), (0, 1, 0), (0, 0, 1))] == [col(2, 1), col(-1, 3), col(0, -2)]
      and PROBS['1.26']['answer'][2].startswith('(3) $(2,1)$, $(-1,3)$ and $(0,-2)$'))
on_page('1.26', 'A', 'A=' + tex(A), ('stem',))
on_page('1.26', 'the working', 'A' + tex(col(1, 2, -1)) + r'=\begin{pmatrix}2-2+0\\1+6+2\end{pmatrix}=' + tex(col(0, 9)), ('sol',))
checked.add('1.26')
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
# 1.28  linear or not
def is_linear(f, n):
    """additive and homogeneous on 40 random vectors and numbers (a map that isn't fails at once)"""
    for _ in range(40):
        u, v, k = [Fr(rng.randint(-9, 9)) for _ in range(n)], [Fr(rng.randint(-9, 9)) for _ in range(n)], Fr(rng.randint(-9, 9))
        if f(*[a + b for a, b in zip(u, v)]) != tuple(a + b for a, b in zip(f(*u), f(*v))) or f(*[k * a for a in u]) != tuple(k * a for a in f(*u)):
            return False
    return True
f1, f2, f3, f4 = (lambda x, y: (x + y, 2 * x)), (lambda x, y: (x + 1, y)), (lambda x, y: (x * y, x)), (lambda x, y, z: (z, x - y))
check("P1.28: (1) and (4) are linear, (2) and (3) are not", [is_linear(f1, 2), is_linear(f2, 2), is_linear(f3, 2), is_linear(f4, 3)] == [True, False, False, True])
check("P1.28 (1): its standard matrix", T(M([f1(1, 0), f1(0, 1)])) == M([[1, 1], [2, 0]]))
check("P1.28 (2): T(0, 0) = (1, 0)", f2(0, 0) == (1, 0))
check("P1.28 (3): T(0, 0) = (0, 0), but T(2, 2) = (4, 2) and 2T(1, 1) = (2, 2)", f3(0, 0) == (0, 0) and f3(1, 1) == (1, 1) and f3(2, 2) == (4, 2) and tuple(2 * v for v in f3(1, 1)) == (2, 2))
check("P1.28 (4): T(e1), T(e2), T(e3) and the standard matrix", [f4(1, 0, 0), f4(0, 1, 0), f4(0, 0, 1)] == [(0, 1), (0, -1), (1, 0)]
      and T(M([f4(1, 0, 0), f4(0, 1, 0), f4(0, 0, 1)])) == M([[0, 0, 1], [1, -1, 0]]))
on_page('1.28', '(1)', tex(M([[1, 1], [2, 0]])), ('answer',)); on_page('1.28', '(4)', tex(M([[0, 0, 1], [1, -1, 0]])), ('answer',))
on_page('1.28', '(1) as a product', r'T(x,y)=' + tex(M([[1, 1], [2, 0]])) + r'\begin{pmatrix}x\\y\end{pmatrix}', ('sol',))
on_page('1.28', '(4) in the steps', '[T]=' + tex(M([[0, 0, 1], [1, -1, 0]])), ('sol',))
checked.add('1.28')
# 1.29  operators on the plane (the rotations in floating point: sqrt 3 isn't a fraction)
check("P1.29 (1): the reflection about y = x sends (3, -1) to (-1, 3)", mul(OPS['refl_yx'][1], col(3, -1)) == col(-1, 3)
      and tex(OPS['refl_yx'][1]) + tex(col(3, -1)) + '=' + tex(col(-1, 3)) in PROBS['1.29']['sol'])
check("P1.29 (2): the projection onto the x-axis sends (3, -1) to (3, 0)", mul(OPS['proj_x'][1], col(3, -1)) == col(3, 0)
      and tex(OPS['proj_x'][1]) + tex(col(3, -1)) + '=' + tex(col(3, 0)) in PROBS['1.29']['sol'])
r3, c, s = math.sqrt(3), math.cos(math.pi / 3), math.sin(math.pi / 3)
check("P1.29 (3): R_(pi/3) = (1/2)(1, -sqrt3; sqrt3, 1), and (2, 0) goes to (1, sqrt3), still 2 from the origin at the angle pi/3",
      all(math.isclose(a, b / 2, abs_tol=1e-12) for a, b in zip((c, -s, s, c), (1, -r3, r3, 1)))
      and math.isclose(c * 2 - s * 0, 1) and math.isclose(s * 2 + c * 0, r3) and math.isclose(math.hypot(1, r3), 2) and math.isclose(math.atan2(r3, 1), math.pi / 3)
      and r'R_{\pi/3}=\begin{pmatrix}\frac{1}{2}&-\frac{\sqrt3}{2}\\\frac{\sqrt3}{2}&\frac{1}{2}\end{pmatrix}=\frac{1}{2}\begin{pmatrix}1&-\sqrt3\\\sqrt3&1\end{pmatrix}' in PROBS['1.29']['sol'])
c, s = math.cos(math.pi / 2), math.sin(math.pi / 2)
check("P1.29 (4): R_(pi/2) = (0, -1; 1, 0) and (1, 2) goes to (-2, 1)", all(math.isclose(a, b, abs_tol=1e-12) for a, b in zip((c, -s, s, c), (0, -1, 1, 0)))
      and mul(M([[0, -1], [1, 0]]), col(1, 2)) == col(-2, 1) and r'R_{\pi/2}=\begin{pmatrix}0&-1\\1&0\end{pmatrix},\qquad (1,2)\mapsto(-2,1)' in PROBS['1.29']['sol'])
check("P1.29: the answers", PROBS['1.29']['answer'] == [r'(1) $\begin{pmatrix}0&1\\1&0\end{pmatrix}$; $(-1,3)$', r'(2) $\begin{pmatrix}1&0\\0&0\end{pmatrix}$; $(3,0)$',
      r'(3) $\frac{1}{2}\begin{pmatrix}1&-\sqrt3\\\sqrt3&1\end{pmatrix}$; $(1,\sqrt3)$', r'(4) $\begin{pmatrix}0&-1\\1&0\end{pmatrix}$; $(-2,1)$'])
checked.add('1.29')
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

# ================= every problem, follow-up question and formula row has a check, every problem its tags =================
missing = [pid for pid in PROBS if pid not in checked]
check("every practice problem has a check", not missing, missing)
fus = [f"F{no}{'AB'[k]}{x['label']}" for no, sheets in FU.items() for k, sh in enumerate(sheets) for x in sh['qs']]
check("every follow-up question has a check", all(f in checked for f in fus), [f for f in fus if f not in checked])
rows = [f"{g['id']}.{k}" for g in PAGE['formulas'] for k in range(1, len(g['rows']) + 1)]
check("every formula row has a check", all(r in checked for r in rows), [r for r in rows if r not in checked])
check("every practice problem has search tags, and no tags name a missing problem",
      set(PAGE['tags']) == set(PROBS), sorted(set(PAGE['tags']) ^ set(PROBS)))

print("\nFAILED:" if fails else "\nALL LINEAR ALGEBRA CHECKS PASSED", fails if fails else "")
sys.exit(1 if fails else 0)
