"""Draws the link-preview images (Open Graph, 1200 x 630) that LINE, Discord and other apps show when a page's link
is shared, all in the repository root: og-home.png for the home page, og-math.png for the Math exam picker (math/),
og-math-derivatives.png for the Calculus midterm 1 page (math/derivatives/), og-math-integrals.png for the Calculus
midterm 2 page (math/integrals/, with a Riemann sum in place of the tangent), og-math-linear-algebra.png for the Linear
Algebra page (math/linear-algebra/), og-math-calculus-final.png for the Calculus final page (math/calculus-final/, with
the Riemann sum too), og-physics.png for the Physics exam picker
(physics/), og-physics-midterm.png for the Physics midterm page (physics/midterm/) and og-physics-final.png for the
Physics final page (physics/final/, with a standing wave in place of the projectile). Physics cards are drawn in the
Physics blue, with its pendulum badge and a projectile in place of the curve and its tangent.

    python3 src/og.py                  # all of them
    python3 src/og.py og-math.png      # only the ones named

Needs Python Playwright with Chromium, Pillow, and the Noto Sans CJK JP (or Noto Sans JP) font. Run it again when a
card's text should change (a new subject, say); the pages point at the images in their <head>. Unofficial notes:
the cards use the site's own badge, never the KUAS logo."""
import io, os, sys
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

BADGE = ('<svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#4A7C59"/>'
         '<path d="M6 24Q16 -6 26 24" fill="none" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round"/>'
         '<path d="M5.5 21L16.5 4.5" fill="none" stroke="#A3C49A" stroke-width="2.2" stroke-linecap="round"/>'
         '<circle cx="11" cy="12.75" r="2.4" fill="#A3C49A"/></svg>')
# the Physics badge: a pendulum (as in src/shared/icons.mjs)
BADGE_PHYS = ('<svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#3D5F94"/>'
              '<path d="M8.5 6.5h15" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round"/>'
              '<path d="M16 6.5L21.2 19.2" stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round"/>'
              '<path d="M9 20.5Q16 27 23 20.5" fill="none" stroke="#A9BFE3" stroke-width="1.6" stroke-linecap="round" stroke-dasharray="1.6 2.6"/>'
              '<circle cx="21.9" cy="21" r="3.3" fill="#A9BFE3"/></svg>')

# a faint graph in the corner, the badge's idea drawn large: the bump y = 300 - 250 exp(-((x - 250) / 95)^2) (SVG y grows
# downwards), its true tangent line at x = 185 and that point, over a light grid
import math
f = lambda x: 300 - 250 * math.exp(-((x - 250) / 95) ** 2)
df = lambda x: 250 * math.exp(-((x - 250) / 95) ** 2) * 2 * ((x - 250) / 95) / 95
X0 = 185
CURVE = ' '.join(f'{x:.1f},{f(x):.1f}' for x in [20 + i * 390 / 80 for i in range(81)])
T = lambda x: f(X0) + df(X0) * (x - X0)
GRAPH = ('<svg class="graph" viewBox="0 0 420 330" aria-hidden="true">'
         + ''.join(f'<path d="M{x} 0V330" class="grid"/>' for x in range(0, 421, 42))
         + ''.join(f'<path d="M0 {y}H420" class="grid"/>' for y in range(0, 331, 42))
         + f'<polyline points="{CURVE}" class="curve"/>'
         + f'<path d="M{X0 - 70} {T(X0 - 70):.1f} L {X0 + 62} {T(X0 + 62):.1f}" class="tangent"/>'
         + f'<circle cx="{X0}" cy="{f(X0):.1f}" r="11" class="dot"/></svg>')

# Calculus midterm 2: the same bump, with the rectangles of a Riemann sum (right ends) under it, over the grid
RECTS = ''.join(f'<rect x="{x0}" y="{f(x0 + 40):.1f}" width="40" height="{300 - f(x0 + 40):.1f}" class="strip"/>' for x0 in range(60, 380, 40))
GRAPH_INT = ('<svg class="graph" viewBox="0 0 420 330" aria-hidden="true">'
             + ''.join(f'<path d="M{x} 0V330" class="grid"/>' for x in range(0, 421, 42))
             + ''.join(f'<path d="M0 {y}H420" class="grid"/>' for y in range(0, 331, 42))
             + RECTS + '<path d="M20 300H410" class="baseline"/>'
             + f'<polyline points="{CURVE}" class="curve"/></svg>')

# Physics: a projectile's parabola from the ground, its launch velocity and the ball part way along, over the grid
PX = lambda t: 40 + 340 * t
PY = lambda t: 300 - 4 * 235 * t * (1 - t)
PATH = ' '.join(f'{PX(i / 80):.1f},{PY(i / 80):.1f}' for i in range(81))
TB = 0.3  # where the ball is drawn
# the launch velocity, along the path's tangent at the start: direction (dx/dt, dy/dt) at t = 0, with a two-stroke head
_dx, _dy = 340, -4 * 235
_n = math.hypot(_dx, _dy)
_ux, _uy = _dx / _n, _dy / _n
_tip = (PX(0) + 120 * _ux, PY(0) + 120 * _uy)
_wing = lambda a: (_tip[0] - 20 * (_ux * math.cos(a) - _uy * math.sin(a)), _tip[1] - 20 * (_ux * math.sin(a) + _uy * math.cos(a)))
ARROW = (f'<path d="M{PX(0):.1f} {PY(0):.1f}L{_tip[0]:.1f} {_tip[1]:.1f}" class="tangent"/>'
         f'<path d="M{_wing(0.5)[0]:.1f} {_wing(0.5)[1]:.1f}L{_tip[0]:.1f} {_tip[1]:.1f}L{_wing(-0.5)[0]:.1f} {_wing(-0.5)[1]:.1f}" class="tangent head"/>')
GRAPH_PHYS = ('<svg class="graph" viewBox="0 0 420 330" aria-hidden="true">'
              + ''.join(f'<path d="M{x} 0V330" class="grid"/>' for x in range(0, 421, 42))
              + ''.join(f'<path d="M0 {y}H420" class="grid"/>' for y in range(0, 331, 42))
              + '<path d="M10 300H410" class="ground"/>'
              + f'<polyline points="{PATH}" class="curve"/>'
              + ARROW
              + f'<circle cx="{PX(TB):.1f}" cy="{PY(TB):.1f}" r="13" class="dot"/></svg>')

# the Physics final: a string fixed at both ends in its third harmonic (the curve and, dashed, its other extreme)
_SW = lambda sgn: ' '.join(f'{30 + 360 * i / 120:.1f},{165 - sgn * 95 * math.sin(3 * math.pi * i / 120):.1f}' for i in range(121))
GRAPH_WAVE = ('<svg class="graph" viewBox="0 0 420 330" aria-hidden="true">'
              + ''.join(f'<path d="M{x} 0V330" class="grid"/>' for x in range(0, 421, 42))
              + ''.join(f'<path d="M0 {y}H420" class="grid"/>' for y in range(0, 331, 42))
              + '<path d="M30 60V270M390 60V270" class="ground"/>'
              + f'<polyline points="{_SW(1)}" class="curve"/>'
              + f'<polyline points="{_SW(-1)}" class="curve" stroke-dasharray="14 16"/>'
              + ''.join(f'<circle cx="{30 + 120 * i}" cy="165" r="12" class="dot"/>' for i in range(4)) + '</svg>')

CSS = """
* { box-sizing: border-box; margin: 0; }
html, body { width: 1200px; height: 630px; }
/* the site's look (src/shared/looks.css): ivory paper, a serif title, the subject's muted colour in small places */
body { position: relative; overflow: hidden; background: #FAF9F5; color: #1F1E1D;
  font-family: "Noto Sans CJK JP", "Noto Sans JP", "Hiragino Sans", sans-serif; }
.band { position: absolute; inset: 0 0 auto 0; height: 470px; background: #F0EEE6; border-bottom: 2px solid #E8E6DC; }
.graph { position: absolute; right: 40px; top: 70px; width: 420px; height: 330px; }
.grid { stroke: #DEDBCF; stroke-width: 1.5; }
.curve { fill: none; stroke: #4A7C59; stroke-width: 9; stroke-linecap: round; stroke-linejoin: round; opacity: .55; }
.tangent { stroke: #A3C49A; stroke-width: 7; stroke-linecap: round; }
.dot { fill: #A3C49A; }
.main { position: absolute; left: 72px; top: 64px; width: 720px; }
.brand { display: flex; align-items: center; gap: 24px; }
.brand svg { width: 104px; height: 104px; flex: none; }
.title { font-family: "DejaVu Serif", "Noto Serif CJK JP", Georgia, serif; font-size: 74px; font-weight: 500; line-height: 1.05; letter-spacing: -.01em; }
.kicker { margin-top: 8px; font-size: 30px; font-weight: 600; color: #2F6141; }
.lede { margin-top: 34px; font-size: 32px; line-height: 1.45; color: #5E5D59; text-wrap: balance; }
.pills { position: absolute; left: 72px; top: 382px; display: flex; gap: 14px; }
.pill { padding: 8px 22px; border-radius: 999px; background: #FFFFFF; color: #2F6141; font-size: 24px; font-weight: 600;
  box-shadow: inset 0 0 0 2px #E8E6DC; }
.pill.on { background: #1F1E1D; color: #FAF9F5; box-shadow: none; }
.pill.soon { color: #2E4D7D; box-shadow: inset 0 0 0 2px #E8E6DC; background: #FFFFFF; }
.pill.later { color: #5E5D59; box-shadow: none; border: 2px dashed #C9C5B8; padding: 6px 20px; }
.ground { stroke: #B5B2A8; stroke-width: 4; stroke-linecap: round; }
.strip { fill: #A3C49A; fill-opacity: .5; stroke: #4A7C59; stroke-width: 3; }
.baseline { stroke: #9A978D; stroke-width: 4; stroke-linecap: round; }
.head { fill: none; stroke-linejoin: round; }
/* Physics: the same card in its muted blue */
body.phys .curve { stroke: #3D5F94; }
body.phys .tangent { stroke: #5B7FB8; }
body.phys .dot { fill: #A9BFE3; }
body.phys .kicker, body.phys .foot b { color: #2E4D7D; }
body.phys .pill { color: #2E4D7D; }
body.phys .pill.on { background: #1F1E1D; color: #FAF9F5; }
.foot { position: absolute; left: 72px; right: 72px; bottom: 50px; display: flex; justify-content: space-between; align-items: baseline;
  font-size: 26px; color: #5E5D59; }
.foot b { color: #2F6141; font-weight: 600; }
"""

CARDS = {
    'og-math.png': dict(
        title='CLA1 Review', kicker='Calculus &amp; Linear Algebra 1',
        lede='Review notes for each exam, with worked solutions, mock midterms and past exams.',
        pills='<span class="pill on">Midterm 1 · Derivatives</span><span class="pill on">Midterm 2 · Integrals</span>'
              '<span class="pill on">Linear Algebra</span><span class="pill on">Calculus final</span>'),
    'og-math-integrals.png': dict(
        graph='int', title='CLA1 Review', kicker='Calculus midterm 2 · Integrals',
        lede='Key ideas, worked solutions and formulas, added after each class, with mock and past midterms.',
        pills='<span class="pill on">Summary</span><span class="pill">Practice</span><span class="pill">Formulas</span>'
              '<span class="pill">Quizzes</span><span class="pill">Exams</span>'),
    'og-math-linear-algebra.png': dict(
        title='CLA1 Review', kicker='Linear Algebra',
        lede='Eight parts drawn from the quizzes and past exams: key ideas, worked solutions, formulas and past papers.',
        pills='<span class="pill on">Summary</span><span class="pill">Practice</span><span class="pill">Formulas</span>'
              '<span class="pill">Quizzes</span><span class="pill">Exams</span>'),
    'og-math-calculus-final.png': dict(
        graph='int', title='CLA1 Review', kicker='Calculus final',
        lede='Past Calculus finals with worked answers, the MATLAB parts included.',
        pills='<span class="pill on">Past finals</span><span class="pill later">Notes · later</span>'),
    'og-math-derivatives.png': dict(
        title='CLA1 Review', kicker='Calculus midterm 1 · Derivatives',
        lede='Key ideas, worked solutions, formulas, quizzes and mock midterms.',
        pills='<span class="pill on">Summary</span><span class="pill">Practice</span><span class="pill">Formulas</span>'
              '<span class="pill">Quizzes</span><span class="pill">Exams</span>'),
    'og-home.png': dict(
        title='Study Notes', kicker='Year 1 · Semester 1',
        lede='Notes, worked solutions and mock exams for first-year engineering courses.',
        pills='<span class="pill on">Calculus &amp; Linear Algebra 1</span><span class="pill soon">Engineering Physics 1</span>'),
    'og-physics.png': dict(
        phys=True, title='EP1 Review', kicker='Engineering Physics 1',
        lede='Review notes for each exam: summaries, practice problems, formulas, quizzes and mock midterms.',
        pills='<span class="pill on">Midterm · Chapters 1–8</span><span class="pill on">Final · Chapters 15–20</span>'),
    'og-physics-midterm.png': dict(
        phys=True, title='EP1 Review', kicker='Physics midterm · Chapters 1–8',
        lede='Summaries, practice problems, formulas, quizzes and mock midterms.',
        pills='<span class="pill on">Summary</span><span class="pill">Practice</span><span class="pill">Formulas</span>'
              '<span class="pill">Quizzes</span><span class="pill">Exams</span>'),
    'og-physics-final.png': dict(
        phys=True, graph='wave', title='EP1 Review', kicker='Physics final · Chapters 15–20',
        lede='Oscillations, waves and sound, heat, gases and entropy: summaries, practice problems, formulas and quizzes.',
        pills='<span class="pill on">Summary</span><span class="pill">Practice</span><span class="pill">Formulas</span>'
              '<span class="pill">Quizzes</span><span class="pill later">Exams · later</span>'),
}


def page(c):
    phys = c.get('phys')
    return (f'<!doctype html><html><head><meta charset="utf-8"><style>{CSS}</style></head><body{" class=phys" if phys else ""}>'
            f'<div class="band"></div>{GRAPH_WAVE if c.get("graph") == "wave" else GRAPH_PHYS if phys else GRAPH_INT if c.get("graph") == "int" else GRAPH}'
            f'<div class="main"><div class="brand">{BADGE_PHYS if phys else BADGE}<div><div class="title">{c["title"]}</div><div class="kicker">{c["kicker"]}</div></div></div>'
            f'<p class="lede">{c["lede"]}</p></div>'
            f'<div class="pills">{c["pills"]}</div>'
            f'<div class="foot"><span><b>Unofficial study notes</b> · works offline</span><span>lmheew.github.io/y1-s1</span></div>'
            '</body></html>')


with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={'width': 1200, 'height': 630}, device_scale_factor=1)
    for name, card in CARDS.items():
        if sys.argv[1:] and name not in sys.argv[1:]:
            continue
        pg.set_content(page(card))
        pg.wait_for_timeout(200)
        png = pg.screenshot(type='png')
        img = Image.open(io.BytesIO(png)).convert('RGB')
        # flat colours: a 128-colour palette keeps the text crisp at a fraction of the size
        img = img.quantize(colors=128, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
        out = os.path.join(ROOT, name)
        img.save(out, optimize=True)
        print('wrote', name, f'{os.path.getsize(out) // 1024} KB')
    b.close()
