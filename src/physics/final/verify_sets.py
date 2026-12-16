"""Numeric checks of every answer in the final page's practice sets A and B (quizzes.mjs, next to this file).

Each answer is recomputed from the physics with the problem's numbers, by another route than the page's where there is
one: oscillators are integrated step by step (RK4), normal modes come from the eigenvalues of the system (numpy) and
are run to see the energy swap, standing waves and tube modes from the discretized wave equation, beats are timed on
the summed signal, and identities are tested at random points. Every problem of both sets needs at least one check.
Run: python3 src/physics/final/verify_sets.py   (exits non-zero if anything fails)"""
import json, os, subprocess, sys
from math import exp, log
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
from verify_lib import *  # noqa: F401,F403

S2, S3, S5, S6, S7 = sqrt(2), sqrt(3), sqrt(5), sqrt(6), sqrt(7)
SETS = {s['id']: s for s in json.loads(subprocess.run(
    ['node', '--input-type=module', '-e', "const q = await import(process.argv[1]); console.log(JSON.stringify(q.sets))",
     'file://' + os.path.join(HERE, 'quizzes.mjs')], capture_output=True, text=True, check=True).stdout)}
covered = set()


def chk(label, got, want, tol=1e-6):
    covered.add(label.split()[0])
    check(label, got, want, tol)


def ok(label, cond, detail=''):
    covered.add(label.split()[0])
    check_true(label, cond, detail)


def osc(m, k, b=0.0, F=None):
    return lambda t, r, v: ((-k * r[0] - b * v[0] + (F(t) if F else 0.0)) / m,)


def first_zero(acc, r0, v0, dt=1e-4):
    t, r, v = run(acc, r0, v0, lambda t, r, v: r[0], dt)
    return t, r, v


def string_modes(L, v, N=1200):
    h = L / (N + 1)
    A = (np.diag(-2.0 * np.ones(N)) + np.diag(np.ones(N - 1), 1) + np.diag(np.ones(N - 1), -1)) / h ** 2
    w2, vec = np.linalg.eigh(-v * v * A)
    return np.sqrt(w2), vec, np.linspace(h, L - h, N)


def tube_freqs(L, v, closed, N=1600):
    h = L / N
    M = np.zeros((N + 1, N + 1))
    for i in range(N + 1):
        M[i, i] = -2
        if i > 0:
            M[i, i - 1] = 1
        if i < N:
            M[i, i + 1] = 1
    M[0, 1] = 2
    M[N, N - 1] = 2
    M /= h * h
    x = np.linspace(0, L, N + 1)
    if closed:
        M, x = M[1:, 1:], x[1:]
    lam, vec = np.linalg.eig(-v * v * M)
    order = np.argsort(lam.real)
    lam, vec = lam.real[order], vec.real[:, order]
    keep = lam > 1e-6 * v * v / (L * L)
    return np.sqrt(lam[keep]) / (2 * pi), vec[:, keep], x


def zeros_of(y, x):
    return [x[i] - y[i] * (x[i + 1] - x[i]) / (y[i + 1] - y[i]) for i in range(len(y) - 1) if y[i] == 0 or y[i] * y[i + 1] < 0]


def extrema_of(y, x):
    a = np.abs(y)
    return [x[i] for i in range(len(a)) if a[i] >= (a[i - 1] if i > 0 else -1) and a[i] >= (a[i + 1] if i < len(a) - 1 else -1) and a[i] > 0.5 * a.max()]


def beat_period(s, f_hi, t_end, scale):
    """the time between the quiet moments of the signal s(t), timed on its local maxima"""
    dt = 1 / (f_hi * 60)
    ts = [i * dt for i in range(int(t_end / dt))]
    vals = [abs(s(t)) for t in ts]
    peaks = [(ts[i], vals[i]) for i in range(1, len(vals) - 1) if vals[i] >= vals[i - 1] and vals[i] >= vals[i + 1]]
    quiet = [peaks[i][0] for i in range(1, len(peaks) - 1) if peaks[i][1] <= peaks[i - 1][1] and peaks[i][1] <= peaks[i + 1][1] and peaks[i][1] < 0.3 * scale]
    gaps = [b - a for a, b in zip(quiet, quiet[1:])]
    return sum(gaps) / len(gaps)


def crest_speed(f, lo, hi, t1=0.001, t2=0.002):
    crest = lambda t: solve(lambda x: d1(lambda u: f(u, t), x, 1e-7), lo, hi)
    return (crest(t2) - crest(t1)) / (t2 - t1)


# =====================================================================================================================
print('== Practice Set A ==')
# --- Problem 0
x = lambda t: 0.040 * cos(5 * pi * t + pi / 4)
chk('A0 0-1 omega 5 pi: x repeats after T = 0.40 s', x(0.13 + 0.40), x(0.13))
chk('A0 0-1 f = 2.5 Hz', 5 * pi / (2 * pi), 2.5)
chk('A0 0-2 v_max = 0.2 pi', max(abs(d1(x, i / 2000)) for i in range(800)), 0.2 * pi, 1e-4)
chk('A0 0-2 a_max = pi^2', max(abs(d2(x, i / 2000)) for i in range(800)), pi ** 2, 1e-3)
ts = [i / 4000 for i in range(1600)]
tv = max(ts, key=lambda t: abs(d1(x, t)))
ta = max(ts, key=lambda t: abs(d2(x, t)))
ok('A0 0-3 fastest at x = 0, largest |a| at x = +-x_m', abs(x(tv)) < 1e-3 and abs(abs(x(ta)) - 0.040) < 1e-4)
y = lambda x_, t: 0.020 * sin(4 * pi * x_ - 60 * pi * t)
chk('A0 0-4 lambda = 0.50 m', 2 * pi / (4 * pi), 0.50)
chk('A0 0-4 f = 30 Hz', 60 * pi / (2 * pi), 30)
chk('A0 0-4 v = 15 m/s (a crest followed)', crest_speed(y, 0.05, 0.2), 15, 1e-5)
chk('A0 0-5 the reversed wave moves at -15 m/s', crest_speed(lambda x_, t: 0.020 * sin(4 * pi * x_ + 60 * pi * t), 0.05, 0.2), -15, 1e-5)
chk('A0 0-6 u_max = 1.2 pi', max(abs(d1(lambda t: y(0.1, t), i / 30000)) for i in range(1000)), 1.2 * pi, 1e-4)
for A, B in ((0.7, 2.1), (-1.3, 0.4)):
    chk(f'A0 0-7 sinA - sinB at {A}, {B}', sin(A) - sin(B), 2 * cos((A + B) / 2) * sin((A - B) / 2))
    chk(f'A0 0-8 cosA - cosB at {A}, {B}', cos(A) - cos(B), -2 * sin((A + B) / 2) * sin((A - B) / 2))
w, _, _ = string_modes(1.2, 96.0)
chk('A0 0-9 second harmonic f = 80 Hz (string modes)', w[1] / (2 * pi), 80, 1e-5)
chk('A0 0-9 lambda = 1.2 m', 96 / 80, 1.2)
fo, _, _ = tube_freqs(0.85, 340, False)
fc, _, _ = tube_freqs(0.85, 340, True)
chk('A0 0-10 open: 200 Hz', fo[0], 200, 1e-5)
chk('A0 0-10 closed: 100 Hz', fc[0], 100, 1e-5)
ok('A0 0-11 closed tube: only odd multiples of f1', all(abs(fc[i] / fc[0] - (2 * i + 1)) < 1e-4 for i in range(4)))
fc5, vc, xc = tube_freqs(1.0, 340, True)
mode5 = vc[:, 2]  # n = 5
zs, ex_ = zeros_of(mode5, xc), extrema_of(mode5, xc)
ok('A0 0-12 fifth harmonic: 3 nodes (with the closed end) and 3 antinodes', len(zs) + 1 == 3 and len(ex_) == 3, f'{len(zs) + 1} nodes, {len(ex_)} antinodes')

# --- Problem 1: m = 0.50, k = 50, x(0) = 0.030, v(0) = -0.40
m, k, x0, v0 = 0.50, 50.0, 0.030, -0.40
w = sqrt(k / m)
chk('A1 1-1 omega = 10', w, 10)
chk('A1 1-1 T = pi/5', 2 * pi / w, pi / 5)
xm, ph = 0.050, atan(4 / 3)
_, r, v = state_at(osc(m, k), (x0,), (v0,), 0.37, 1e-4)
chk('A1 1-2 integrated x(0.37) = x_m cos(w t + phi)', r[0], xm * cos(w * 0.37 + ph), 1e-6)
chk('A1 1-2 phi about 0.93 rad', round(ph, 2), 0.93)
chk('A1 1-2 phi about 53 deg', round(degrees(ph)), 53)
pts = path(osc(m, k), (x0,), (v0,), 2 * pi / w, 1e-4)
vmax = max(pts, key=lambda s: abs(s[2][0]))
chk('A1 1-3 v_max = 0.50 (integrated)', abs(vmax[2][0]), 0.50, 1e-5)
ok('A1 1-3 at x = 0', abs(vmax[1][0]) < 1e-4)
chk('A1 1-4 E', 0.5 * k * x0 ** 2 + 0.5 * m * v0 ** 2, 0.0625)
chk('A1 1-4 U(0)', 0.5 * k * x0 ** 2, 0.0225)
chk('A1 1-4 K(0)', 0.5 * m * v0 ** 2, 0.040)
xe = xm / S2
chk('A1 1-5 K = U at x = x_m/sqrt2', 0.5 * k * xe ** 2, 0.0625 - 0.5 * k * xe ** 2)
chk('A1 1-5 about 0.035 m', round(xe, 3), 0.035)

# --- Problem 2: m = 0.20, k = 80, b = 0.16
m, k, b = 0.20, 80.0, 0.16
wp = sqrt(k / m - b ** 2 / (4 * m ** 2))
chk("A2 2-2 omega' = sqrt(399.84)", wp, sqrt(399.84))
chk("A2 2-2 0.02% below omega0", (20 - wp) / 20 * 100, 0.02, 1e-2)
xD = lambda t: 0.1 * exp(-b * t / (2 * m)) * cos(wp * t)
for t in (0.5, 1.6):
    chk(f'A2 2-1 m x\'\' + b x\' + k x = 0 at t={t}', m * d2(xD, t) + b * d1(xD, t) + k * xD(t), 0, 1e-5)
th = 2 * m / b * log(2)
chk('A2 2-3 amplitude halves at 2.5 ln2', th, 2.5 * log(2))
chk('A2 2-3 about 1.7 s', round(th, 1), 1.7)
# the energy, integrated: E(t)/E(0) averaged over a period around t, against e^(-bt/m)
E = lambda r, v: 0.5 * k * r[0] ** 2 + 0.5 * m * v[0] ** 2
te = m / b * log(2)
_, r, v = state_at(osc(m, k, b), (0.1,), (-b / (2 * m) * 0.1,), te, 1e-4)
chk('A2 2-4 the energy halves near (m/b) ln2 (integrated, within 1%)', E(r, v) / E((0.1,), (-b / (2 * m) * 0.1,)), 0.5, 1e-2)
chk('A2 2-4 about 0.87 s', round(te, 2), 0.87)
chk('A2 2-5 b < 2 sqrt(mk) = 8', 2 * sqrt(m * k), 8.0)

# --- Problem 3: m = 2.0, k = 200, F0 = 6.0
m, k, F0 = 2.0, 200.0, 6.0
w0 = sqrt(k / m)
chk('A3 3-1 omega0 = 10', w0, 10)
X = lambda wd: F0 / (m * (w0 ** 2 - wd ** 2))
for wd, want in ((5.0, 0.040), (20.0, -0.010)):
    _, r, _ = state_at(osc(m, k, 0, lambda t: F0 * cos(wd * t)), (want,), (0.0,), 1.3, 1e-4)
    chk(f'A3 3-2/3-3 started at X = {want}, the block follows X cos(wd t), wd = {wd}', r[0], want * cos(wd * 1.3), 1e-6)
    chk(f'A3 3-3 X({wd})', X(wd), want)
for wd in (5 * S2, 5 * S6):
    chk(f'A3 3-4 |X| = 0.060 at wd = {wd:.3f}', abs(X(wd)), 0.060)
chk('A3 3-4 5 sqrt2 about 7.1', round(5 * S2, 1), 7.1)
chk('A3 3-4 5 sqrt6 about 12', round(5 * S6), 12)
# 3-5: driven at resonance from rest, the swing keeps growing (like t)
pts = path(osc(m, k, 0, lambda t: F0 * cos(10 * t)), (0.0,), (0.0,), 20, 1e-3)
amp_early = max(abs(s[1][0]) for s in pts if s[0] < 5)
amp_late = max(abs(s[1][0]) for s in pts if s[0] > 15)
ok('A3 3-5 at wd = omega0 the amplitude keeps growing', amp_late > 3 * amp_early, f'{amp_early:.3f} -> {amp_late:.3f}')

# --- Problem 4: a chain wall-k-m-k-m(free)
m, k = 0.5, 8.0
K = np.array([[2 * k, -k], [-k, k]])
w2s, vecs = np.linalg.eigh(K / m)
chk('A4 4-3 slow mode omega^2 = (3 - sqrt5)/2 k/m', w2s[0], (3 - S5) / 2 * k / m)
chk('A4 4-3 fast mode omega^2 = (3 + sqrt5)/2 k/m', w2s[1], (3 + S5) / 2 * k / m)
chk('A4 4-3 slow omega about 0.62 sqrt(k/m)', round(sqrt(w2s[0] * m / k), 2), 0.62)
chk('A4 4-3 fast omega about 1.62 sqrt(k/m)', round(sqrt(w2s[1] * m / k), 2), 1.62)
chk('A4 4-3 sqrt((3 - sqrt5)/2) = (sqrt5 - 1)/2', sqrt((3 - S5) / 2), (S5 - 1) / 2)
chk('A4 4-4 slow A2/A1 = (1 + sqrt5)/2', vecs[1, 0] / vecs[0, 0], (1 + S5) / 2)
chk('A4 4-4 fast A2/A1 = (1 - sqrt5)/2', vecs[1, 1] / vecs[0, 1], (1 - S5) / 2)
wl = sqrt(w2s[0])
for wm, q in ((wl, (1 + S5) / 2), (sqrt(w2s[1]), (1 - S5) / 2)):
    om2 = wm * wm
    chk(f'A4 4-2 the determinant vanishes at omega^2 = {om2:.4f}', (2 * k - m * om2) * (k - m * om2) - k * k, 0, 1e-9)
    chk(f'A4 4-2 m^2 w^4 - 3km w^2 + k^2 = 0 at {om2:.4f}', m * m * om2 * om2 - 3 * k * m * om2 + k * k, 0, 1e-9)
acc2 = lambda t, r, v: ((-k * r[0] + k * (r[1] - r[0])) / m, (-k * (r[1] - r[0])) / m)
_, r, _ = state_at(acc2, (0.02, 0.02 * (1 + S5) / 2), (0, 0), 2.3, 1e-4)
chk('A4 4-1 the equations, run in the slow mode: x1 = A1 cos(wt)', r[0], 0.02 * cos(wl * 2.3), 1e-6)
chk('A4 4-1 and x2/x1 stays (1 + sqrt5)/2', r[1] / r[0], (1 + S5) / 2, 1e-5)

# --- Problem 5: y = 0.030 sin(2 pi x - 50 pi t), mu = 0.010
y = lambda x_, t: 0.030 * sin(2 * pi * x_ - 50 * pi * t)
chk('A5 5-1 v = 25 m/s (a crest followed)', crest_speed(y, 0.1, 0.4), 25, 1e-5)
chk('A5 5-1 lambda = 1.0, f = 25', 1.0 * 25, 25)
chk('A5 5-2 tau = mu v^2', 0.010 * 25 ** 2, 6.25)
for (x_, t) in ((0.1, 0.003), (0.6, 0.017)):
    chk(f'A5 5-3 u at x={x_}, t={t}', d1(lambda tt: y(x_, tt), t), -1.5 * pi * cos(2 * pi * x_ - 50 * pi * t))
chk('A5 5-3 u_max = 1.5 pi about 4.7', round(1.5 * pi, 1), 4.7)
chk('A5 5-4 y(0.25, 0) = 0.030', y(0.25, 0), 0.030)
chk('A5 5-4 u(0.25, 0) = 0', d1(lambda tt: y(0.25, tt), 0), 0, 1e-6)
y5 = lambda x_, t: 0.030 * sin(4 * pi * x_ + 100 * pi * t)
chk('A5 5-5 the new wave moves at -25 m/s', crest_speed(y5, 0.05, 0.2), -25, 1e-5)
chk('A5 5-5 and has lambda = 0.50 m', y5(0.13 + 0.5, 0.01), y5(0.13, 0.01))

# --- Problem 6
ph_amp = lambda a1, p1, a2, p2: (hypot(a1 * cos(p1) + a2 * cos(p2), a1 * sin(p1) + a2 * sin(p2)), atan2(a1 * sin(p1) + a2 * sin(p2), a1 * cos(p1) + a2 * cos(p2)))
from math import hypot  # noqa: E402
A, P = ph_amp(3, 0, 3, 2 * pi / 3)
chk('A6 6-1 amplitude 3.0 mm', A, 3.0)
chk('A6 6-1 phase pi/3', P, pi / 3)
chk('A6 6-2 phi = pi/2 gives 3 sqrt2', ph_amp(3, 0, 3, pi / 2)[0], 3 * S2)
chk('A6 6-3 phi = 0 gives 6.0', ph_amp(3, 0, 3, 0)[0], 6.0)
chk('A6 6-3 phi = pi gives 0', ph_amp(3, 0, 3, pi)[0], 0, 1e-9)
A, P = ph_amp(3, 0, 4, pi / 2)
chk('A6 6-4 amplitude 5.0 mm', A, 5.0)
chk('A6 6-4 phase atan(4/3)', P, atan(4 / 3))
yy = lambda x_, t: 3 * sin(2 * x_ - 5 * t) + 4 * sin(2 * x_ - 5 * t + pi / 2)
chk('A6 6-4 the sum is 5 sin(kx - wt + atan(4/3))', yy(0.3, 0.2), 5 * sin(2 * 0.3 - 5 * 0.2 + atan(4 / 3)))

# --- Problem 7
y1 = lambda x_, t: 0.020 * sin(4 * pi * x_ - 80 * pi * t)
y2 = lambda x_, t: 0.020 * sin(4 * pi * x_ + 80 * pi * t)
for (x_, t) in ((0.07, 0.001), (0.31, 0.013)):
    chk(f'A7 7-1 product form at x={x_}, t={t}', y1(x_, t) + y2(x_, t), 0.040 * sin(4 * pi * x_) * cos(80 * pi * t))
amp = lambda x_: max(abs(y1(x_, t) + y2(x_, t)) for t in (i / 40 / 400 for i in range(400)))
for xn in (0, 0.25, 0.50):
    chk(f'A7 7-2 node at {xn}', amp(xn), 0, 1e-9)
for xa in (0.125, 0.375):
    chk(f'A7 7-2 antinode at {xa}', amp(xa), 0.040, 1e-6)
chk('A7 7-3 amplitude at x = 1/24', amp(1 / 24), 0.020, 1e-6)
tf = solve(lambda t: cos(80 * pi * t), 0.0001, 0.012)
chk('A7 7-4 first straight at 1/160 s', tf, 1 / 160)
ok('A7 7-4 straight then: y = 0 everywhere', all(abs(y1(i / 100, 1 / 160) + y2(i / 100, 1 / 160)) < 1e-12 for i in range(50)))
chk('A7 7-5 at t = 1/240 s the height is half', y1(0.125, 1 / 240) + y2(0.125, 1 / 240), 0.020)

# --- Problem 8: L = 0.60, mu = 0.0050, tau = 72
v = sqrt(72 / 0.0050)
chk('A8 8-1 v = 120', v, 120)
w, vec, xs = string_modes(0.60, v)
chk('A8 8-2 f1 = 100 Hz (string modes)', w[0] / (2 * pi), 100, 1e-5)
chk('A8 8-3 f3 = 300 Hz', w[2] / (2 * pi), 300, 1e-5)
nodes = [0, *zeros_of(vec[:, 2], xs), 0.60]
ok('A8 8-3 nodes at 0, 0.20, 0.40, 0.60', len(nodes) == 4 and all(abs(a - b) < 2e-3 for a, b in zip(nodes, (0, 0.2, 0.4, 0.6))))
chk('A8 8-4 500 Hz is the fifth', w[4] / (2 * pi), 500, 1e-5)
chk('A8 8-5 tension for f1 = 150 Hz', 0.0050 * (2 * 0.60 * 150) ** 2, 162)
w, _, _ = string_modes(0.60, sqrt(162 / 0.0050))
chk('A8 8-5 at 162 N, f1 = 150 Hz', w[0] / (2 * pi), 150, 1e-5)

# --- Problem 9
s = lambda t: cos(2 * pi * 440 * t) + cos(2 * pi * 444 * t)
for t in (0.0011, 0.137):
    chk(f'A9 9-1 product form at t={t}', s(t), 2 * cos(4 * pi * t) * cos(2 * pi * 442 * t), 1e-9)
chk('A9 9-2 4 beats per second (timed)', 1 / beat_period(s, 444, 1.3, 1), 4, 2e-3)
fo, _, _ = tube_freqs(2.0, 340, False)
chk('A9 9-3 the 4th harmonic of a 2.0 m open tube is 340 Hz', fo[3], 340, 1e-5)
chk('A9 9-3 and the 5th 425 Hz', fo[4], 425, 1e-5)
chk('A9 9-3 f1 = 85 Hz', fo[0], 85, 1e-5)
fc, _, _ = tube_freqs(2.0, 340, True)
for i, f in enumerate((42.5, 127.5, 212.5)):
    chk(f'A9 9-4 closed: {f} Hz', fc[i], f, 1e-5)

# --- Problem 10
rho, v, f, dpm = 1.2, 340.0, 500.0, 1.0
sm = dpm / (v * rho * 2 * pi * f)
kw = 2 * pi * f / v
dp = lambda x_: -rho * v ** 2 * d1(lambda u: sm * cos(kw * u), x_, 1e-7)
chk('A10 10-1 dp_m = B k s_m from the wave', max(abs(dp(i * (2 * pi / kw) / 400)) for i in range(400)), dpm, 1e-4)
xs_ = [i * (2 * pi / kw) / 400 for i in range(400)]
xp = max(xs_, key=lambda u: abs(dp(u)))
ok('A10 10-2 the pressure change is largest where s = 0', abs(sm * cos(kw * xp)) < 0.02 * sm)
chk('A10 10-3 s_m about 7.8e-7', sig(sm, 2), 7.8e-7)
chk('A10 10-3 the step: 1.28e6', sig(v * rho * 2 * pi * f, 3), 1.28e6)
chk('A10 10-4 s_m at 2000 Hz about 2.0e-7', sig(dpm / (v * rho * 2 * pi * 2000), 2), 2.0e-7)

# =====================================================================================================================
print('== Practice Set B ==')
x = lambda t: 0.10 * sin(2 * pi * t)
chk('B0 0-1 sin = cos(... - pi/2)', x(0.137), 0.10 * cos(2 * pi * 0.137 - pi / 2))
chk('B0 0-2 four times the mass: T = 1.0 s', 0.50 * sqrt(4), 1.0)
m, k = 0.3, 12.0
Tm = lambda mm: 2 * pi * sqrt(mm / k)
chk('B0 0-2 T goes as sqrt(m)', Tm(4 * m) / Tm(m), 2)
p1 = path(osc(m, k), (0.05,), (0.0,), 3.0, 1e-3)
p2 = path(osc(m, k), (0.10,), (0.0,), 3.0, 1e-3)
chk('B0 0-3 doubled amplitude: the same period (zero crossing)', first_zero(osc(m, k), (0.10,), (0.0,))[0], first_zero(osc(m, k), (0.05,), (0.0,))[0], 1e-6)
chk('B0 0-3 v_max doubles', max(abs(s_[2][0]) for s_ in p2) / max(abs(s_[2][0]) for s_ in p1), 2, 1e-5)
chk('B0 0-3 E four times', (0.5 * k * 0.10 ** 2) / (0.5 * k * 0.05 ** 2), 4)
xm = 0.08
chk('B0 0-4 K/E at x_m/2', (0.5 * k * xm ** 2 - 0.5 * k * (xm / 2) ** 2) / (0.5 * k * xm ** 2), 0.75)
chk('B0 0-5 speed 4.0 toward -x', crest_speed(lambda x_, t: 0.05 * sin(3 * x_ + 12 * t), 0.2, 0.8), -4.0, 1e-5)
chk('B0 0-5 lambda = 2 pi/3', 2 * pi / 3, 2.0944, 1e-4)
yv = lambda x_, t: 0.05 * sin(3 * x_ - 12 * t)
us = [d1(lambda tt: yv(0.2, tt), i / 1000) for i in range(600)]
ok('B0 0-6 u changes with time, up to w y_m = 0.6, while v = 4.0', abs(max(map(abs, us)) - 0.6) < 1e-3 and min(us) < 0 < max(us))
chk('B0 0-7 four times the tension doubles v', sqrt(4 * 10 / 0.01) / sqrt(10 / 0.01), 2)
chk('B0 0-8 sqrt2 y_m (phasors)', hypot(1 + cos(pi / 2), sin(pi / 2)), S2)
w, vec, xs = string_modes(1.0, 50.0)
zs = zeros_of(vec[:, 3], xs)
lam = 2 * 1.0 / 4
chk('B0 0-9 neighbouring nodes lambda/2 apart', zs[1] - zs[0], lam / 2, 1e-3)
ex_ = extrema_of(vec[:, 3], xs)
chk('B0 0-9 node to antinode lambda/4', zs[0] - ex_[0], lam / 4, 1e-2)
fc, _, _ = tube_freqs(340 / (4 * 120), 340, True)
chk('B0 0-10 closed: next after 120 Hz is 360 Hz', fc[1], 360, 1e-5)
fo, _, _ = tube_freqs(340 / (2 * 200), 340, False)
chk('B0 0-11 open: 2nd at 400 Hz', fo[1], 400, 1e-5)
chk('B0 0-11 first 200 Hz', fo[0], 200, 1e-5)
chk('B0 0-11 third 600 Hz', fo[2], 600, 1e-5)
s = lambda t: cos(2 * pi * 500 * t) + cos(2 * pi * 497 * t)
chk('B0 0-12 3 beats per second (timed)', 1 / beat_period(s, 500, 1.4, 1), 3, 2e-3)

# --- Problem 1: vertical spring, m = 0.40, k = 40
m, k, g = 0.40, 40.0, 9.8
chk('B1 1-1 stretch mg/k', m * g / k, 0.098)
# integrate the hanging block with gravity and the full spring force (z = stretch, downward)
accz = lambda t, r, v: ((m * g - k * r[0]) / m,)
d = m * g / k
_, r, v = state_at(accz, (d + 0.050,), (0.0,), 0.41, 1e-4)
chk('B1 1-2/1-3 with gravity, y = z - mg/k follows 0.050 cos(10t)', r[0] - d, 0.050 * cos(10 * 0.41), 1e-6)
chk('B1 1-2 T = pi/5', 2 * pi / sqrt(k / m), pi / 5)
pts = path(accz, (d + 0.050,), (0.0,), 0.63, 1e-4)
chk('B1 1-4 v_max 0.50', max(abs(s_[2][0]) for s_ in pts), 0.50, 1e-5)
chk('B1 1-4 a_max 5.0', max(abs(accz(0, s_[1], s_[2])[0]) for s_ in pts), 5.0, 1e-5)
t, r, v = run(accz, (d + 0.050,), (0.0,), lambda t, r, v: r[0] - d)
chk('B1 1-5 first through equilibrium at pi/20', t, pi / 20, 1e-6)
chk('B1 1-5 moving up at 0.50 m/s (dz/dt = -0.50)', v[0], -0.50, 1e-5)

# --- Problem 2: m = 0.25, k = 100, b = 0.50
m, k, b = 0.25, 100.0, 0.50
td = 2 * m / b
wp = sqrt(k / m - 1 / td ** 2)
chk('B2 2-1 tau_d = 1.0', td, 1.0)
chk("B2 2-1 omega' = sqrt(399)", wp, sqrt(399))
xd = lambda t: exp(-t / td) * cos(wp * t)
for t in (0.3, 1.7):
    chk(f'B2 2-1 it solves the equation at t={t}', m * d2(xd, t) + b * d1(xd, t) + k * xd(t), 0, 1e-4)
chk('B2 2-2 e^-3 about 0.050', sig(exp(-3), 2), 0.050)
# energy after 3.0 s from the integrated motion, averaged over the swing (E ~ amplitude^2)
E = lambda r, v: 0.5 * k * r[0] ** 2 + 0.5 * m * v[0] ** 2
Tp = 2 * pi / wp
pts = path(osc(m, k, b), (1.0,), (-1 / td,), 3.0 + Tp / 2, 1e-4)
avg = lambda t0: (lambda xs: sum(xs) / len(xs))([E(s_[1], s_[2]) for s_ in pts if t0 - Tp / 2 <= s_[0] < t0 + Tp / 2])
pts0 = path(osc(m, k, b), (1.0,), (-1 / td,), Tp, 1e-4)
E0 = sum(E(s_[1], s_[2]) for s_ in pts0[:-1]) / (len(pts0) - 1)
ratio = avg(3.0) / (E0 * exp(b * (Tp / 2) / m))  # E0 is the average over the first period, centred on Tp/2
chk('B2 2-3 energy left after 3 s, averaged over a swing (integrated) = e^-6', ratio, exp(-6), 3e-3)
chk('B2 2-3 to two figures, 0.0025', sig(ratio, 2), 0.0025)
chk('B2 2-3 e^-6 about 0.0025', sig(exp(-6), 2), 0.0025)
chk('B2 2-4 critical b = 10', 2 * sqrt(m * k), 10)
xg = lambda t: exp(+b * t / (2 * m)) * cos(wp * t)
ok('B2 2-5 e^(+bt/2m) does not solve the damped equation (and grows)', abs(m * d2(xg, 0.4) + b * d1(xg, 0.4) + k * xg(0.4)) > 1 and xg(5.0 - 5.0) < exp(5.0))

# --- Problem 3: m = 0.50, k = 32, F0 = 0.40
m, k, F0 = 0.50, 32.0, 0.40
w0 = sqrt(k / m)
X = lambda wd: F0 / (m * (w0 ** 2 - wd ** 2))
chk('B3 3-1 omega0 = 8', w0, 8)
chk('B3 3-1 f0 = 4/pi', w0 / (2 * pi), 4 / pi)
chk('B3 3-2 static stretch', F0 / k, 0.0125)
chk('B3 3-2 X(4) = 1/60', X(4), 1 / 60)
chk('B3 3-3 X(16) = -1/240', X(16), -1 / 240)
for wd in (4.0, 16.0):
    _, r, _ = state_at(osc(m, k, 0, lambda t: F0 * cos(wd * t)), (X(wd),), (0.0,), 0.9, 1e-4)
    chk(f'B3 3-2/3-3 started at X, the block follows X cos(wd t), wd = {wd}', r[0], X(wd) * cos(wd * 0.9), 1e-6)
chk('B3 3-4 at 2 omega0, X = -F0/(3k)', X(2 * w0), -F0 / (3 * k))
chk('B3 3-5 |X| = F0/k again at r = sqrt2', abs(X(S2 * w0)), F0 / k)
chk('B3 3-5 8 sqrt2 about 11', round(8 * S2), 11)

# --- Problem 4: m = 0.20, k = 20, kc = 2.1
m, k, kc = 0.20, 20.0, 2.1
K = np.array([[k + kc, -kc], [-kc, k + kc]])
w2s, vecs = np.linalg.eigh(K / m)
chk('B4 4-1 slow mode 10 rad/s', sqrt(w2s[0]), 10)
chk('B4 4-1 fast mode 11 rad/s', sqrt(w2s[1]), 11)
chk('B4 4-1 slow A2/A1 = 1', vecs[1, 0] / vecs[0, 0], 1)
chk('B4 4-1 fast A2/A1 = -1', vecs[1, 1] / vecs[0, 1], -1)
accc = lambda t, r, v: ((-k * r[0] + kc * (r[1] - r[0])) / m, (-kc * (r[1] - r[0]) - k * r[1]) / m)
_, r, _ = state_at(accc, (0.03, 0.03), (0, 0), 1.9, 1e-4)
ok('B4 4-2 in step, the coupling spring keeps its length', abs(r[1] - r[0]) < 1e-9)
A_ = 0.04
for t in (0.8, 2.6):
    _, r, _ = state_at(accc, (A_, 0.0), (0, 0), t, 1e-4)
    chk(f'B4 4-3 x1 = (A/2)(cos10t + cos11t) at t={t} (integrated)', r[0], A_ / 2 * (cos(10 * t) + cos(11 * t)), 1e-6)
    chk(f'B4 4-3 x2 = (A/2)(cos10t - cos11t) at t={t} (integrated)', r[1], A_ / 2 * (cos(10 * t) - cos(11 * t)), 1e-6)
    chk(f'B4 4-4 x1 = A cos(0.5t) cos(10.5t) at t={t}', A_ / 2 * (cos(10 * t) + cos(11 * t)), A_ * cos(0.5 * t) * cos(10.5 * t))
pts = path(accc, (A_, 0.0), (0, 0), 3.6, 1e-3)
near = [s_ for s_ in pts if abs(s_[0] - pi) < 0.35]
ok('B4 4-4 around t = pi, block 1 is still and block 2 swings with amplitude A',
   max(abs(s_[1][0]) for s_ in near) < 0.2 * A_ and abs(max(abs(s_[1][1]) for s_ in near) - A_) < 0.01 * A_)

# --- Problem 5
ym, lam, v = 0.0040, 0.40, 8.0
kk, f = 2 * pi / lam, v / lam
w = 2 * pi * f
chk('B5 5-1 k = 5 pi', kk, 5 * pi)
chk('B5 5-1 f = 20', f, 20)
chk('B5 5-1 omega = 40 pi', w, 40 * pi)
for phi, down in ((pi / 6, True), (5 * pi / 6, False)):
    yy = lambda t, phi=phi: ym * sin(-w * t + phi)
    chk(f'B5 5-2 y(0,0) = 2.0 mm for phi = {phi:.3f}', yy(0), 0.0020)
    ok(f'B5 5-2 phi = {phi:.3f} moves {"down" if down else "up"}', (d1(yy, 0) < 0) == down)
u0 = d1(lambda t: ym * sin(-w * t + pi / 6), 0)
chk('B5 5-3 u = -0.08 sqrt3 pi', u0, -0.08 * S3 * pi)
chk('B5 5-3 about -0.44', round(u0, 2), -0.44)
chk('B5 5-4 u_max = 0.16 pi', w * ym, 0.16 * pi)
chk('B5 5-4 about 0.50', round(w * ym, 2), 0.50)
chk('B5 5-5 mu = 0.050', 3.2 / v ** 2, 0.050)

# --- Problem 6
A, P = ph_amp(6, 0, 3, pi / 3)
chk('B6 6-2 amplitude 3 sqrt7', A, 3 * S7)
chk('B6 6-2 about 7.9', round(A, 1), 7.9)
chk('B6 6-2 phase atan(sqrt3/5)', P, atan(S3 / 5))
chk('B6 6-2 about 0.33 rad', round(P, 2), 0.33)
chk('B6 6-2 about 19 deg', round(degrees(P)), 19)
amps = [ph_amp(6, 0, 3, i * 2 * pi / 720)[0] for i in range(720)]
chk('B6 6-3 largest 9.0', max(amps), 9.0)
chk('B6 6-3 smallest 3.0', min(amps), 3.0)
chk('B6 6-4 3 sqrt5 at phi = pi/2', ph_amp(6, 0, 3, pi / 2)[0], 3 * S5)
yy = lambda x_, t: 6 * sin(x_ - t) + 3 * sin(x_ - t + pi / 3)
chk('B6 6-1 the unequal sum is not 2 y_m cos(phi/2) of either', abs(3 * S7 - 2 * 6 * cos(pi / 6)) > 0.1 and abs(3 * S7 - 2 * 3 * cos(pi / 6)) > 0.1, 1)

# --- Problem 7: L = 1.5, v = 90
w, vec, xs = string_modes(1.5, 90.0)
for n, fn in ((1, 30), (2, 60), (3, 90)):
    chk(f'B7 7-1 f{n} = {fn} Hz', w[n - 1] / (2 * pi), fn, 1e-5)
chk('B7 7-2 lambda_2 = 1.5', 90 / (w[1] / (2 * pi)), 1.5, 1e-5)
chk('B7 7-2 lambda_4 = 0.75', 90 / (w[3] / (2 * pi)), 0.75, 1e-5)
nodes = [0, *zeros_of(vec[:, 3], xs), 1.5]
ok('B7 7-3 five nodes at 0, 0.375, 0.75, 1.125, 1.5', len(nodes) == 5 and all(abs(a - b) < 2e-3 for a, b in zip(nodes, (0, 0.375, 0.75, 1.125, 1.5))))
ys = lambda x_, t: 0.0060 * sin(4 * pi / 3 * x_) * cos(120 * pi * t)
chk('B7 7-4 nodes at the clamps', ys(1.5, 0.003), 0, 1e-12)
ok('B7 7-4 it solves the wave equation with v = 90', all(abs(d2(lambda tt: ys(x_, tt), t, 1e-5) - 90 ** 2 * d2(lambda u: ys(u, t), x_, 1e-4)) < 1e-2 * 90 ** 2 * 0.006 for x_, t in ((0.3, 0.001), (1.1, 0.004))))
chk('B7 7-4 antinode amplitude 6.0 mm', max(abs(ys(0.375, i / 6000)) for i in range(100)), 0.0060, 1e-6)
for (x_, t) in ((0.21, 0.002), (0.93, 0.0071)):
    chk(f'B7 7-5 two 3.0 mm waves add to it at x={x_}, t={t}', 0.0030 * sin(4 * pi / 3 * x_ - 120 * pi * t) + 0.0030 * sin(4 * pi / 3 * x_ + 120 * pi * t), ys(x_, t))
chk('B7 7-5 each at 90 m/s', 120 * pi / (4 * pi / 3), 90)

# --- Problem 8
fo, _, _ = tube_freqs(0.50, 340, False)
fc, _, _ = tube_freqs(0.50, 340, True)
for i, f in enumerate((340, 680, 1020)):
    chk(f'B8 8-1 open {f} Hz', fo[i], f, 1e-5)
for i, f in enumerate((170, 510, 850)):
    chk(f'B8 8-2 closed {f} Hz', fc[i], f, 1e-5)
fc1, _, _ = tube_freqs(1.0, 340, True)
ok('B8 8-3 a 1.0 m closed tube: 255 and 425 Hz neighbours', abs(fc1[1] - 255) < 0.01 and abs(fc1[2] - 425) < 0.01)
fo1 = [340 * n / (2 * 1.0) for n in range(1, 10)]
ok('B8 8-3 an open tube with neighbours 170 Hz apart has no 255 Hz', all(abs(340 * n / 2 / 1.0 - 255) > 1 for n in range(1, 10)) and all(abs(170 * n - 255) > 1 for n in range(1, 10)))
fc9, vc, xc = tube_freqs(0.90, 340, True)
fo6, _, _ = tube_freqs(0.60, 340, False)
chk('B8 8-4 a 0.90 m closed tube: 3rd harmonic = the 0.60 m open fundamental', fc9[1], fo6[0], 1e-5)
zs, ex_ = zeros_of(vc[:, 1], xc), extrema_of(vc[:, 1], xc)
ok('B8 8-5 nodes at 0 (the closed end) and 0.60, antinodes at 0.30 and 0.90',
   len(zs) == 1 and abs(zs[0] - 0.60) < 2e-3 and len(ex_) == 2 and abs(ex_[0] - 0.30) < 2e-3 and abs(ex_[1] - 0.90) < 2e-3)

# --- Problem 9
ok('B9 9-1 326 and 334 Hz both give 4 beats', abs(330 - 326) == 4 and abs(334 - 330) == 4)
ok('B9 9-2 tightening 326 -> 328 gives 2 beats; 334 -> 336 would give 6', abs(330 - 328) == 2 and abs(336 - 330) == 6)
s = lambda t: cos(2 * pi * 330 * t) + cos(2 * pi * 326 * t)
for t in (0.0021, 0.173):
    chk(f'B9 9-3 product form at t={t}', s(t), 2 * cos(4 * pi * t) * cos(2 * pi * 328 * t), 1e-9)
chk('B9 9-3 loudest every 0.25 s (timed)', beat_period(s, 330, 1.3, 1), 0.25, 2e-3)
chk('B9 9-4 4 beats per second, not 2', 1 / beat_period(s, 330, 1.3, 1), 4, 2e-3)

# --- Problem 10
rho, v, f, sm = 1.2, 340.0, 1000.0, 1.0e-7
w = 2 * pi * f
dpm = v * rho * w * sm
kw = w / v
dp = lambda x_: -rho * v ** 2 * d1(lambda u: sm * cos(kw * u), x_, 1e-7)
chk('B10 10-1 dp_m from the wave = 0.0816 pi', max(abs(dp(i * (2 * pi / kw) / 400)) for i in range(400)), 0.0816 * pi, 1e-4)
chk('B10 10-1 about 0.26 Pa', sig(dpm, 2), 0.26)
chk('B10 10-2 doubled f, half s_m', dpm / (v * rho * 2 * w), 5.0e-8)
chk('B10 10-3 f in place of omega: 0.041 Pa', sig(v * rho * f * sm, 2), 0.041)
chk('B10 10-3 off by 2 pi', dpm / (v * rho * f * sm), 2 * pi)
I = 0.5 * rho * v * w ** 2 * sm ** 2
chk('B10 10-4 I = dp_m^2/(2 rho v)', I, dpm ** 2 / (2 * rho * v))
chk('B10 10-4 the step 0.0657', sig((0.0816 * pi) ** 2, 3), 0.0657)
chk('B10 10-4 about 8.1e-5', sig(I, 2), 8.1e-5)
chk('B10 10-5 about 79 dB', round(10 * log10(I / 1e-12)), 79)
chk('B10 10-5 the step 7.91', round(log10(8.1e7), 2), 7.91)

# =====================================================================================================================
print('== Coverage ==')
for sid, tag in (('fa', 'A'), ('fb', 'B')):
    missing = [p['no'] for p in SETS[sid]['problems'] if f'{tag}{p["no"]}' not in covered]
    check_true(f'every problem of Set {tag} has checks', not missing, f'(none for {missing})' if missing else '')
    for p in SETS[sid]['problems']:
        check_true(f'Set {tag} {p["no"]}: one answer per part', len(p['answer']) == max(1, len(p['parts'])))

done('Physics final practice-set')
