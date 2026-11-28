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
}
for g in PAGE['formulas']:
    for k, (name, t) in enumerate(g['rows'], 1):
        key = ROWS.get(t)
        check(f"formula {g['id']}.{k} ({name}) on random exact matrices", bool(key) and ok[key], t)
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
