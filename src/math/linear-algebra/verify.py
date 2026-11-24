"""Numeric checks for the Linear Algebra page (src/math/linear-algebra): every practice answer, the class example and
the laws in the Summary, and every formula row, computed exactly with fractions. Each matrix the page prints is
written out here in TeX from the computed values and must appear in the page's own text (content.mjs), so the page
and these checks can't drift apart. The script fails on a practice problem or a formula row without a check, and on
a practice problem without search tags.
Each check prints PASS/FAIL; the script exits non-zero if anything fails.

    python3 src/math/linear-algebra/verify.py"""
import json, os, random, subprocess, sys
from fractions import Fraction as Fr

HERE = os.path.dirname(os.path.abspath(__file__))
DUMP = r"""
import { pathToFileURL } from 'url';
const dir = process.argv[1];
const c = await import(pathToFileURL(dir + '/content.mjs').href);
const x = await import(pathToFileURL(dir + '/extras.mjs').href);
console.log(JSON.stringify({ units: c.units, habits: c.habits, practice: c.practice, formulas: x.formulas, tags: x.tags }));
"""
PAGE = json.loads(subprocess.run(['node', '--input-type=module', '-e', DUMP, HERE], capture_output=True, text=True, check=True).stdout)

fails = []
checked = set()      # practice ids and formula rows with a check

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

PROBS = {}
for uid, probs in PAGE['practice'].items():
    for i, p in enumerate(probs):
        PROBS[p.get('id') or f"{uid[1:]}.{i + 1}"] = p
def text(pid, *fields):
    p = PROBS[pid]
    return '\n'.join(s for f in fields for s in ([p[f]] if isinstance(p[f], str) else p[f]))
def on_page(pid, what, s, fields=('stem', 'parts', 'answer', 'sol')):
    check(f"P{pid}: {what} is on the page", s in text(pid, *fields), s)

# ================= SUMMARY: Classes 35–40 (24 Nov) =================
U1 = next(u for u in PAGE['units'] if u['id'] == 'u1')
IDEAS, WATCH = U1['ideas'], U1['watch']
# the class example, 2A - 3B, with A and B read off the slide's working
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

# ================= FORMULAS and the laws (random exact matrices) =================
rng = random.Random(24)
def rmat(m, n):
    return [[Fr(rng.randint(-9, 9), rng.choice((1, 1, 2, 3))) for _ in range(n)] for _ in range(m)]
G1 = next(g for g in PAGE['formulas'] if g['id'] == 'g1')
ok = {k: True for k in ('entry', 'eq', 'sum', 'scal', 'diff', 'comm', 'assoc', 'dist1', 'dist2')}
for _ in range(200):
    m, n = rng.randint(1, 4), rng.randint(1, 4)
    X, Y, Z = rmat(m, n), rmat(m, n), rmat(m, n)
    r, s = Fr(rng.randint(-9, 9), rng.choice((1, 2, 5))), Fr(rng.randint(-9, 9), rng.choice((1, 3)))
    i, j = rng.randrange(m), rng.randrange(n)
    ok['entry'] &= shape(X) == (m, n) and X[i][j] == X[i][:][j]
    ok['eq'] &= (X == [row[:] for row in X]) and ((X == Y) == all(X[a][b] == Y[a][b] for a in range(m) for b in range(n)))
    ok['sum'] &= add(X, Y)[i][j] == X[i][j] + Y[i][j] and sub(X, Y)[i][j] == X[i][j] - Y[i][j]
    ok['scal'] &= scale(r, X)[i][j] == r * X[i][j]
    ok['diff'] &= sub(X, Y) == add(X, scale(-1, Y))
    ok['comm'] &= add(X, Y) == add(Y, X)
    ok['assoc'] &= add(add(X, Y), Z) == add(X, add(Y, Z))
    ok['dist1'] &= scale(r, add(X, Y)) == add(scale(r, X), scale(r, Y))
    ok['dist2'] &= scale(r + s, X) == add(scale(r, X), scale(s, X))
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
}
for k, (name, t) in enumerate(G1['rows'], 1):
    key = ROWS.get(t)
    check(f"formula g1.{k} ({name}) on 200 random exact matrices", bool(key) and ok[key], t)
    if key:
        checked.add(f"g1.{k}")
for law in (r'A+B&=B+A', r'(A+B)+C&=A+(B+C)', r'r(A+B)&=rA+rB', r'(r+s)A&=rA+sA'):
    check(f"summary: the law {law.replace('&', '')} is stated", law in IDEAS)
check("summary: X = (A + B)/2 solves 2X - A = B", (lambda X: sub(scale(2, X), A) == B)(scale(Fr(1, 2), add(A, B))))

# ================= PRACTICE: Classes 35–40 (24 Nov) =================
# 1.1  size and entries
A = M([[4, -1, 0, 7], [2, 5, -3, 1], [-6, 8, 9, -2]])
on_page('1.1', 'A', tex(A), ('stem',))
check("P1.1 (1): 3 x 4", shape(A) == (3, 4) and r'(1) $3\times4$' in text('1.1', 'answer'))
check("P1.1 (2): a23 = -3, a32 = 8", A[1][2] == -3 and A[2][1] == 8 and r'$a_{23}=-3$, $a_{32}=8$' in text('1.1', 'answer'))
check("P1.1 (3): a14 = 7, and there is no row 4", A[0][3] == 7 and len(A) == 3 and 'has no row $4$' in text('1.1', 'answer'))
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

# ================= every problem and formula row has a check, every problem its tags =================
missing = [pid for pid in PROBS if pid not in checked]
check("every practice problem has a check", not missing, missing)
rows = [f"g{g['id'][1:]}.{k}" for g in PAGE['formulas'] for k in range(1, len(g['rows']) + 1)]
check("every formula row has a check", all(r in checked for r in rows), [r for r in rows if r not in checked])
check("every practice problem has search tags, and no tags name a missing problem",
      set(PAGE['tags']) == set(PROBS), sorted(set(PAGE['tags']) ^ set(PROBS)))

print("\nFAILED:" if fails else "\nALL LINEAR ALGEBRA CHECKS PASSED", fails if fails else "")
sys.exit(1 if fails else 0)
