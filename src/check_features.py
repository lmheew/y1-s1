"""Browser check of the study features (needs Python Playwright with Chromium; no internet needed).

    python3 src/check_features.py            # Exams tab, countdowns, mock timer and scoring, step-by-step solutions,
    python3 src/check_features.py --shots DIR    Formulas Test me, graphs, New labels, deferred tabs, home page, the exam
                                                 picker and old addresses, shared files, offline

Countdowns are tested on a temporary copy of the site with exam dates filled in. Some checks expect the current
content (three mocks, seven graphs, seven exams (five Math, two Physics) and six news entries in site.json, three
Physics practice sets of eleven problems); update them when that changes."""
import datetime, functools, http.server, json, os, re, shutil, subprocess, sys, tempfile, threading
from playwright.sync_api import sync_playwright

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SCRATCH = tempfile.mkdtemp(prefix='check-features-')
SHOTS = sys.argv[sys.argv.index('--shots') + 1] if '--shots' in sys.argv else os.path.join(SCRATCH, 'shots')
os.makedirs(SHOTS, exist_ok=True)
fails = []


def check(name, ok, detail=''):
    print(('PASS  ' if ok else 'FAIL  ') + name + (f'  ({detail})' if detail != '' and not ok else ''))
    if not ok:
        fails.append(name)


# a copy of the site with exam dates filled in, to see the countdowns (today in Japan time)
SITE = os.path.join(SCRATCH, 'site-with-dates')
shutil.rmtree(SITE, ignore_errors=True)
shutil.copytree(REPO, SITE, ignore=shutil.ignore_patterns('.git', 'private'))
today = (datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(hours=9)).date()
data = json.load(open(os.path.join(SITE, 'site.json')))
data['exams'][0].update(date=str(today + datetime.timedelta(days=3)), time='10:40')
data['exams'][1].update(date=str(today + datetime.timedelta(days=1)))
data['exams'][2].update(date=str(today - datetime.timedelta(days=2)))
phys = [x for x in data['exams'] if x['subject'] == 'physics']
phys[0].update(date=str(today + datetime.timedelta(days=10)), time=None)  # the Physics midterm; the final stays undated
for x in phys[1:]:
    x.update(date=None, time=None)
json.dump(data, open(os.path.join(SITE, 'site.json'), 'w'), indent=2)
subprocess.run(['node', 'src/math/build.mjs', 'site'], cwd=SITE, check=True, capture_output=True)
subprocess.run(['node', 'src/physics/build.mjs', 'site'], cwd=SITE, check=True, capture_output=True)


class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


class Server(http.server.ThreadingHTTPServer):
    # a browser that leaves a page mid-download (the picker forwarding an old address, say) is not an error
    def handle_error(self, request, client_address):
        if not isinstance(sys.exc_info()[1], (BrokenPipeError, ConnectionResetError)):
            super().handle_error(request, client_address)


def serve(directory):
    srv = Server(('127.0.0.1', 0), functools.partial(Q, directory=directory))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, f'http://localhost:{srv.server_address[1]}'


srv, BASE = serve(REPO)
srv2, BASE2 = serve(SITE)
STUB = re.compile(r'^https?://(?!localhost[:/])')
# Cards, questions, formula rows, Summary modules and Math's key ideas skip drawing while away from the screen, and clip
# what overflows them (content-visibility in page.css). Sideways scroll is measured with that off, so too-wide content
# anywhere shows.
WIDE_JS = """() => { const s = document.createElement('style');
  s.textContent = '.prob, .rq, .frow, .smod, .unit > .ideas > li { content-visibility: visible !important; }';
  document.head.append(s);
  const w = document.documentElement.scrollWidth - document.documentElement.clientWidth;
  s.remove(); return w; }"""
overflow = lambda pg: pg.evaluate(WIDE_JS)

with sync_playwright() as p:
    b = p.chromium.launch()
    for label, opts in [('phone', dict(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True, device_scale_factor=2)),
                        ('desktop', dict(viewport={'width': 1280, 'height': 900}))]:
        ctx = b.new_context(**opts)
        ctx.route(STUB, lambda r: r.fulfill(status=200, body='', content_type='text/css'))
        pg = ctx.new_page()
        errors = []
        pg.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: errors.append(str(e)))
        shot = lambda name, full=False: pg.screenshot(path=f'{SHOTS}/{label}-{name}.png', full_page=full)

        # ---- home page ----
        pg.goto(BASE + '/')
        pg.wait_for_selector('#news li')
        # The soonest exam with a date is the card on top (none once every dated exam is done). Under Subjects, one list
        # has every exam: those to come (soonest first), the ones without a date in one row, then the ones done (latest first).
        exams_all = json.load(open(os.path.join(REPO, 'site.json')))['exams']
        dated, undated = [x for x in exams_all if x['date']], [x for x in exams_all if not x['date']]
        coming = sorted([x for x in dated if x['date'] >= str(today)], key=lambda x: x['date'])
        done = sorted([x for x in dated if x['date'] < str(today)], key=lambda x: x['date'], reverse=True)
        want = [x['name'] for x in coming] + (['No date yet'] if undated else []) + [x['name'] for x in done]
        nodate = pg.locator('#exam-list .tl-row.nodate')
        check(f'{label}: home shows all 7 exams: the next one on top, then one list (to come, no date yet, done)',
              len(exams_all) == 7 and pg.locator('#next-exam').count() == (1 if coming else 0)
              and pg.locator('#exam-list .tl-name').all_inner_texts() == want
              and nodate.count() == (1 if undated else 0) and all(x['name'] in nodate.inner_text() for x in undated)
              and pg.locator('#exam-list .tl-row.done').count() == len(done), pg.locator('#exam-list .tl-name').all_inner_texts())
        all_news = json.load(open(os.path.join(REPO, 'site.json')))['news']
        days = sorted({n['date'] for n in all_news[:6]})
        # a day is New for 14 days (and from a day ahead), on a device that hasn't seen it
        new_days = [d for d in days if -1 <= (today - datetime.date.fromisoformat(d)).days < 14]
        check(f'{label}: home shows What\'s new grouped by day, one New label per new day', pg.locator('#news .n-items li').count() == 6
              and pg.locator('#news .n-day').count() == len(days) and pg.locator('#news .new-pill').count() == len(new_days), (days, new_days))
        newest = max(n['date'] for n in all_news)
        check(f'{label}: home footer says when the site was last updated', pg.locator('#updated').is_visible()
              and pg.locator('#updated time').get_attribute('datetime') == newest)
        # a subject's card is New while any of its What's new days is (on a first visit nothing has been seen): worked out from today
        fresh = lambda subj: any(n['subject'] in (subj, 'all') and -1 <= (today - datetime.date.fromisoformat(n['date'])).days < 14 for n in all_news)
        check(f'{label}: the Math and Physics cards have a New label exactly while one of their days is New',
              pg.locator('#card-math .new-pill').count() == int(fresh('math')) and pg.locator('#card-physics .new-pill').count() == int(fresh('physics')),
              (fresh('math'), fresh('physics')))
        subs = pg.locator('#exam-list .tl-row:not(.nodate) .tl-sub').all_inner_texts()
        check(f'{label}: home exams name their subject (the next exam its course), and dates stay whole',
              len(subs) == len(dated) and all('Math · CLA1' in t or 'Physics · EP1' in t for t in subs)
              and (not coming or coming[0]['course'] in pg.locator('#next-exam').inner_text())
              and pg.evaluate("[...document.querySelectorAll('#exam-list .tl-sub .nw')].every((e) => e.getClientRects().length === 1)"), subs)
        check(f'{label}: the Physics midterm links to its page', pg.locator('#exam-list a[href="physics/midterm/#exams"]').count() == 1)
        if coming and coming[0].get('page'):  # the same with fixed dates: "countdowns", below
            check(f'{label}: the next exam links to its page, its Practice and its night-before sheet, and Practice has not started here yet',
                  pg.locator('#next-exam .nx-btns a').count() == 3 and pg.locator('#next-exam a[href$="#night"]').count() == 1
                  and 'not started yet' in pg.locator('#next-exam').inner_text() and pg.locator('#resume').is_hidden())
            # a first visit keeps the card's room while site.json loads (index.html: #next > .wait), so nothing jumps
            room = pg.evaluate("""(() => { const n = document.querySelector('#next'), card = n.innerHTML, h = n.getBoundingClientRect().height;
              n.innerHTML = '<p class="up-when wait">Loading…</p>'; const w = n.getBoundingClientRect().height; n.innerHTML = card;
              return [Math.round(h), Math.round(w)]; })()""")
            check(f'{label}: while the exams load on a first visit, the next exam\'s room is kept', abs(room[0] - room[1]) <= 16, room)
        check(f'{label}: the subjects sit side by side, each card a link to its exams', pg.evaluate("""(() => {
          const [a, b] = ['#card-math', '#card-physics'].map((s) => document.querySelector(s).getBoundingClientRect());
          return Math.abs(a.top - b.top) < 1 && a.right < b.left && a.width >= 150; })()"""))
        check(f'{label}: What\'s new shows a headline per entry, its text a tap away', pg.locator('#news details').count() == 6
              and pg.locator('#news details[open]').count() == 0 and not pg.locator('#news .n-text').first.is_visible())
        pg.locator('#news details summary').first.click()
        check(f'{label}: a tapped headline opens its note and link', pg.locator('#news .n-text').first.is_visible() and pg.locator('#news .n-open').first.is_visible())
        if label == 'phone':
            # link previews: both pages name a 1200 x 630 image that is in the repository, by its address on the live site
            for url in ['/', '/math/', '/math/derivatives/', '/physics/', '/physics/midterm/', '/physics/final/']:
                pg.goto(BASE + url)
                og = pg.evaluate("Object.fromEntries([...document.querySelectorAll('meta[property^=\"og:\"], meta[name=\"twitter:card\"]')].map((m) => [m.getAttribute('property') || m.getAttribute('name'), m.content]))")
                img = og.get('og:image', '')
                local = os.path.join(REPO, img.replace('https://lmheew.github.io/y1-s1/', '')) if img.startswith('https://lmheew.github.io/y1-s1/') else ''
                size = None
                if local and os.path.exists(local):
                    with open(local, 'rb') as fh:
                        head = fh.read(24)
                    size = (int.from_bytes(head[16:20], 'big'), int.from_bytes(head[20:24], 'big'))
                check(f'link preview for {url}: title, description, card and a 1200 x 630 image', all(og.get(k) for k in ['og:title', 'og:description', 'og:url'])
                      and og.get('twitter:card') == 'summary_large_image' and size == (1200, 630), (og.get('og:title'), img, size))
            # icons: every page gives the Home Screen the app icon; the browser tab shows the subject's badge on its
            # pages and the app icon on the home page (all made by src/app_icon.py)
            def png_size(name):
                with open(os.path.join(REPO, name), 'rb') as fh:
                    head = fh.read(24)
                return '%dx%d' % (int.from_bytes(head[16:20], 'big'), int.from_bytes(head[20:24], 'big'))
            tabs = {'/': 'favicon.png', '/math/': 'favicon-math.svg', '/math/derivatives/': 'favicon-math.svg', '/math/integrals/': 'favicon-math.svg',
                    '/physics/': 'favicon-physics.svg', '/physics/midterm/': 'favicon-physics.svg', '/physics/final/': 'favicon-physics.svg'}
            for url, want in tabs.items():
                pg.goto(BASE + url)
                got = pg.evaluate("['icon', 'apple-touch-icon'].map((r) => new URL(document.querySelector(`link[rel=\"${r}\"]`).getAttribute('href'), location.href).pathname)")
                check(f'icons for {url}: the tab shows {want}, the Home Screen gets the app icon',
                      got == ['/' + want, '/apple-touch-icon.png'] and os.path.exists(os.path.join(REPO, want)), got)
            man = json.load(open(os.path.join(REPO, 'manifest.webmanifest')))
            named = [(i['src'], i['sizes']) for i in man['icons']] + [(i['src'], i['sizes']) for s in man['shortcuts'] for i in s['icons']]
            named += [('apple-touch-icon.png', '180x180'), ('favicon.png', '64x64'), ('logo.png', '108x108')]
            wrong = [(src, want) for src, want in named if not os.path.exists(os.path.join(REPO, src)) or png_size(src) != want]
            check('app icon files are there, at the sizes the manifest and the pages give', not wrong, wrong)
            badge = lambda s: 'icon-physics-192.png' if s['url'].startswith('physics/') else 'icon-math-192.png'
            check("the manifest's shortcuts show their subject's badge, not the app icon",
                  all(i['src'] == badge(s) for s in man['shortcuts'] for i in s['icons']) and any(s['url'].startswith('physics/') for s in man['shortcuts']))
            pg.goto(BASE + '/')
            pg.wait_for_selector('#news li')
            pg.wait_for_function("document.querySelector('.brand img').complete")
            logo = pg.evaluate("(() => { const i = document.querySelector('.brand img'); return [i.naturalWidth, Math.round(i.getBoundingClientRect().width)]; })()")
            check('home: the logo is the app icon, drawn 36 px wide', logo == [108, 36], logo)
        check(f'{label}: home offline row is there, closed', pg.locator('#offline').is_visible() and not pg.locator('#offline .off-body').is_visible())
        pg.locator('#offline > summary').click()
        check(f'{label}: a tap on it says how to install the site', pg.locator('#offline .off-body').is_visible()
              and pg.locator('#offline .off-body p:visible').count() >= 2)
        check(f'{label}: home has no sideways scroll', overflow(pg) <= 0)
        shot('home', True)

        # ---- the exam picker (math/): a card per exam; old addresses of the one Math page go on to Calculus midterm 1 ----
        pg.goto(BASE + '/math/')
        pg.wait_for_selector('.exams')
        cards = pg.locator('.exam')
        check(f'{label}: picker: four exams in course order, each opening its page', cards.count() == 4
              and [cards.nth(i).get_attribute('id') for i in range(4)] == ['exam-derivatives', 'exam-integrals', 'exam-linear-algebra', 'exam-calculus-final']
              and pg.locator('a.exam').count() == 4 and pg.locator('a.exam .pill').count() == 4 and pg.locator('.exam.soon').count() == 0)
        # (their New labels are checked below, on a device that hasn't opened anything yet)
        check(f'{label}: picker: Calculus midterm 1 has its date and what it holds', 'Fri 30 Oct' in cards.nth(0).inner_text()
              and 'past midterms' in cards.nth(0).locator('.e-stats').inner_text())
        # all six lessons have notes and day numbers now (Quiz 10's sheet gave Day 24 & 25, so the span counts days), and
        # the four mocks of 19 Nov: the card counts both (a count of 0 is left out)
        check(f'{label}: picker: Calculus midterm 2 has its date, its lesson span and the lessons so far', 'Mon 23 Nov' in cards.nth(1).inner_text()
              and 'days 14–25' in cards.nth(1).locator('.kicker').inner_text().lower() and '6 lessons' in cards.nth(1).locator('.e-stats').inner_text()
              and '4 mocks' in cards.nth(1).locator('.e-stats').inner_text() and ' 0 ' not in f" {cards.nth(1).locator('.e-stats').inner_text()} ",
              cards.nth(1).locator('.e-stats').inner_text())
        # Linear Algebra has notes since 24 Nov 2026 (its lessons by class number) and its midterm a date; the Calculus final has none yet
        check(f'{label}: picker: Linear Algebra has its midterm date, its class span and the lessons so far', 'Fri 25 Dec' in cards.nth(2).inner_text()
              and 'classes 35–59' in cards.nth(2).locator('.kicker').inner_text().lower() and '1 of 4 lessons' in cards.nth(2).locator('.e-stats').inner_text(),
              cards.nth(2).inner_text())
        check(f'{label}: picker: an undated exam says so', 'Date to be announced' in cards.nth(3).inner_text())
        check(f'{label}: picker: no sideways scroll', overflow(pg) <= 0, overflow(pg))
        shot('picker', True)

        # ---- math page: deferred tabs, shared files ----
        pg.goto(BASE + '/math/derivatives/')
        pg.wait_for_selector('.calc-fab')
        # (the one inline style is the rule that lets pages cross-fade, which has to come before the linked sheets)
        files = pg.evaluate("""() => ({ css: [...document.querySelectorAll('link[rel=stylesheet]')].map((l) => l.getAttribute('href')),
          js: [...document.querySelectorAll('script[src]')].map((s) => s.getAttribute('src')),
          styles: [...document.querySelectorAll('style')].filter((s) => !/^@media [(]prefers-reduced-motion: no-preference[)] [{] @view-transition [{] navigation: auto; [}] [}]$/.test(s.textContent)).length,
          fonts: [...document.fonts].filter((f) => f.status === 'loaded' && /^KaTeX/.test(f.family)).length })""")
        import hashlib
        ver = lambda f: hashlib.sha256(open(os.path.join(REPO, 'math', 'assets', f), 'rb').read()).hexdigest()[:10]
        check(f'{label}: the page uses the shared files, named by their version, and no styles of its own', f'../assets/math.css?v={ver("math.css")}' in files['css']
              and files['js'] == [f'../assets/math.js?v={ver("math.js")}'] and files['styles'] == 0 and 'data:font' not in open(os.path.join(REPO, 'math', 'derivatives', 'index.html')).read(), files)
        check(f'{label}: math fonts load from the shared files', files['fonts'] >= 2, files)
        check(f'{label}: heavy tabs wait as text until opened', pg.locator('#lazy-exams').count() == 1 and pg.locator('#view-exams .sheet').count() == 0)
        # its items are from 29 Oct, so whether the dot shows depends on today: it must show exactly while they are New
        # (the fixed-moment checks further down see it shown)
        check(f'{label}: Exams tab shows a New dot exactly while its newest item is New', pg.evaluate("""(() => {
          const t = document.getElementById('tab-exams'), d = Date.parse(t.dataset.newest + 'T00:00:00+09:00'), DAY = 864e5;
          return Boolean(t.dataset.newest) && t.classList.contains('has-new') === (Date.now() - d < 14 * DAY && Date.now() >= d - DAY); })()"""))
        tiles = pg.locator('.tiles .tile')
        check(f'{label}: Summary tiles follow the schedule: day, lesson name, then a small quiz line', tiles.count() == 8
              and 'continuous functions' in tiles.nth(0).inner_text().lower() and tiles.nth(0).locator('.tile-q').inner_text() == 'Quiz 01'
              and 'infinite series' in tiles.nth(4).inner_text().lower() and tiles.nth(4).locator('.tile-q').count() == 0, tiles.all_inner_texts()[:5])

        # ---- graphs ----
        for kind in ['secant', 'implicit', 'concavity', 'newton', 'taylor', 'family', 'second']:
            fig = pg.locator(f'#gx-{kind}')
            fig.scroll_into_view_if_needed()
            pg.wait_for_timeout(250)
            check(f'{label}: graph "{kind}" is drawn when scrolled to', fig.locator('svg.gx-svg path').count() >= 1)
        fig = pg.locator('#gx-secant')
        fig.scroll_into_view_if_needed()
        fig.locator('input[type=range]').fill('0.02')
        check(f'{label}: secant slope approaches 2 as h → 0', '2.02' in fig.locator('.gx-read').inner_text(), fig.locator('.gx-read').inner_text())
        if label == 'phone':
            shot('graph-secant')
        fig = pg.locator('#gx-implicit')
        fig.scroll_into_view_if_needed()
        fig.locator('input[type=range]').fill('0')
        check(f'{label}: circle tangent turns vertical at y = 0', 'vertical' in fig.locator('.gx-read').inner_text())
        fig.locator('input[type=range]').fill('53')
        fig = pg.locator('#gx-concavity')
        fig.scroll_into_view_if_needed()
        fig.locator('input[type=range]').fill('1.5')
        rd = fig.locator('.gx-read').inner_text()
        check(f'{label}: concavity readout at x = 1.5 (increasing, concave up)', 'increasing' in rd and 'concave up' in rd, rd)
        if label == 'phone':
            shot('graph-concavity')
        fig = pg.locator('#gx-newton')
        fig.scroll_into_view_if_needed()
        for _ in range(3):
            fig.locator('.gx-next').click()
        rd = fig.locator('.gx-read').inner_text()
        check(f'{label}: Newton steps 2 → 1.5 → 1.4166667 → 1.4142157', all(v in rd for v in ['1.5', '1.4166667', '1.4142157']), rd)
        if label == 'phone':
            shot('graph-newton')
        fig = pg.locator('#gx-taylor')
        fig.scroll_into_view_if_needed()
        fig.locator('input[type=range]').fill('7')
        rd = fig.locator('.gx-read').inner_text()
        check(f'{label}: Taylor P₇ readout', rd.startswith('P₇(x) = x − x³/3! + x⁵/5! − x⁷/7!'), rd)
        if label == 'phone':
            shot('graph-taylor')
        # Day 12 (not on the midterm): its unit is marked, and its two graphs respond
        check(f'{label}: Day 12 unit says it is not on the midterm', 'not on the midterm' in pg.locator('#su-u6 .unit-head .kicker').inner_text().lower() and pg.locator('#su-u6 .unit-note').count() == 1)
        fig = pg.locator('#gx-family')
        fig.scroll_into_view_if_needed()
        fig.locator('input[type=range]').nth(0).fill('2')
        fig.locator('input[type=range]').nth(1).fill('-1')
        rd = fig.locator('.gx-read').inner_text()
        check(f'{label}: family readout picks C = y(0)', 'y(0) = 2.00' in rd and 'y = 2.00e' in rd and '−1.0x' in rd, rd)
        if label == 'phone':
            shot('graph-family')
        fig = pg.locator('#gx-second')
        fig.scroll_into_view_if_needed()
        a_in, b_in = fig.locator('input[type=range]').nth(0), fig.locator('input[type=range]').nth(1)
        b_in.fill('1')
        for a_val, want in (('2', 'one repeated root'), ('3', 'two real roots'), ('0.5', 'complex roots'), ('0', 'cos 1.00x')):
            a_in.fill(a_val)
            rd = fig.locator('.gx-read').inner_text()
            check(f'{label}: second-order graph with a = {a_val}, b = 1 shows "{want}"', want in rd, rd)
        a_in.fill('0.5')
        if label == 'phone':
            shot('graph-second')

        # ---- answers are built when they open; steps ----
        pg.click('#tab-practice')
        n_probs = pg.locator('#view-practice .prob').count()
        check(f'{label}: answers wait as text until opened (one per problem), with their mark buttons built',
              pg.locator('#view-practice .answer, #view-practice .steps').count() == 0
              and pg.locator('#view-practice details.sol > .sol-body > script.lazy-sol').count() == n_probs
              and pg.locator('#view-practice .sol-body > .markrow .mbtn').count() == 2 * n_probs,
              (n_probs, pg.locator('#view-practice script.lazy-sol').count(), pg.locator('#view-practice .answer').count()))
        card = pg.locator('#prob-4-1')
        card.locator('details.sol > summary').click()
        pg.wait_for_timeout(150)
        check(f'{label}: opening an answer builds that one only, above its mark buttons',
              card.locator('script.lazy-sol').count() == 0 and pg.locator('#view-practice .answer').count() == 1
              and pg.evaluate("[...document.querySelector('#prob-4-1 .sol-body').children].map((c) => c.className).join(' ')") == 'answer steps stepbar markrow',
              pg.evaluate("[...document.querySelector('#prob-4-1 .sol-body').children].map((c) => c.className).join(' ')"))
        vis = lambda: card.locator('.steps > *:not(.step-hidden), .steps li:not(.step-hidden)').count()
        steps_total = card.locator('.steps > p, .steps li').count()
        check(f'{label}: solution starts with one step and a Next step button', card.locator('.stepbar').count() == 1 and card.locator('.steps .step-hidden').count() == steps_total - 1, (steps_total, card.locator('.steps .step-hidden').count()))
        check(f'{label}: the answer itself shows right away', card.locator('.answer').is_visible())
        card.locator('.step-next').click()
        check(f'{label}: Next step reveals one more', card.locator('.steps .step-hidden').count() == steps_total - 2)
        if label == 'phone':
            card.scroll_into_view_if_needed()
            shot('steps')
        card.locator('.step-all').click()
        check(f'{label}: Show all steps reveals the rest and hides the bar', card.locator('.steps .step-hidden').count() == 0 and card.locator('.stepbar').count() == 0)

        # ---- Formulas: Test me ----
        pg.click('#tab-formulas')
        pg.click('#test-btn')
        row = pg.locator('.frow').first
        hidden = pg.evaluate("getComputedStyle(document.querySelector('.frow .fmath > .katex')).visibility")
        check(f'{label}: Test me hides the formulas', hidden == 'hidden' and pg.evaluate("document.getElementById('view-formulas').classList.contains('testing')"))
        if label == 'phone':
            shot('test-me')
        row.click()
        check(f'{label}: tapping a formula shows it', pg.evaluate("getComputedStyle(document.querySelector('.frow .fmath > .katex')).visibility") == 'visible')
        cell = pg.locator('.exact:visible td:not(.na)').nth(3)
        cell.click()
        check(f'{label}: exact-value cells hide and reveal too', 'shown' in cell.get_attribute('class') and pg.locator('.exact:visible td:not(.na):not(.shown)').count() > 10)
        pg.click('#test-reset')
        check(f'{label}: Hide all again covers everything again', pg.locator('#view-formulas .shown').count() == 0)
        pg.click('#test-btn')
        check(f'{label}: Show everything leaves Test me', not pg.evaluate("document.getElementById('view-formulas').classList.contains('testing')"))

        # ---- Exams tab ----
        pg.click('#tab-exams')
        check(f'{label}: Exams builds on first open', pg.locator('#lazy-exams').count() == 0 and pg.locator('#view-exams .sheet.mock').count() == 3)
        check(f'{label}: upcoming list has the five exams', pg.locator('#view-exams .up-item').count() == 5)
        check(f'{label}: mock 1 has six questions and 60 points', pg.locator('#m1 .rq').count() == 6 and '60 pt' in pg.locator('#m1 .sheet-sub').inner_text())
        check(f'{label}: past midterms are locked: four password panels (AY2022, AY2023, AY2024, AY2026), no questions', pg.locator('#past .sheet.lock').count() == 4
              and pg.locator('#past .rq').count() == 0 and pg.locator('#past .seg-btn').count() == 4)
        check(f'{label}: mock timer starts at 60:00', pg.locator('#m1 .time').inner_text() == '60:00')
        pg.locator('#m1 .t-go').click()
        pg.wait_for_timeout(1300)
        t1 = pg.locator('#m1 .time').inner_text()
        check(f'{label}: the mock timer counts down', t1 in ('59:59', '59:58'), t1)
        off = pg.evaluate("document.querySelector('.calc-fab').classList.contains('off')")
        check(f'{label}: calculator is off during the mock exam', off)
        pg.locator('#m1 .t-reset').click()
        check(f'{label}: reset puts it back to 60:00', pg.locator('#m1 .time').inner_text() == '60:00')
        q = pg.locator('#m1-q1')
        q.locator('details.sol > summary').click()
        q.locator('.mk[data-k="1.1"]').click()
        q.locator('.mk[data-k="1.4"]').click()
        check(f'{label}: ticking parts adds their points (2 + 4)', pg.locator('#m1 .score-val').inner_text() == '6')
        check(f'{label}: the Mock 1 button shows the score', '6/60' in pg.locator('.seg-btn[aria-controls="m1"]').inner_text())
        if label == 'phone':
            q.scroll_into_view_if_needed()
            shot('mock-marking')
        pg.locator('.seg-btn[aria-controls="m3"]').click()
        check(f'{label}: switching to Mock 3', pg.locator('#m3').is_visible() and not pg.locator('#m1').is_visible())
        check(f'{label}: Exams tab has no sideways scroll', overflow(pg) <= 0)
        pg.reload()
        pg.wait_for_selector('.calc-fab')
        pg.click('#tab-exams')
        pg.locator('.seg-btn[aria-controls="m1"]').click()
        check(f'{label}: scores are kept after a reload', pg.locator('#m1 .score-val').inner_text() == '6')
        pg.locator('#m1 .mk-clear').click()
        check(f'{label}: Clear ticks resets the score', pg.locator('#m1 .score-val').inner_text() == '0')
        if label == 'phone':
            pg.evaluate('scrollTo(0,0)')
            shot('exams')

        # ---- search into a mock exam ----
        pg.click('#tab-summary')
        pg.click('#search-btn')
        pg.fill('#search-input', 'mock taylor')
        hits = pg.locator('#search-results .s-t').all_inner_texts()
        check(f'{label}: search finds mock exam questions', any(h.startswith('Mock Midterm') for h in hits), hits[:3])
        check(f'{label}: public search shows nothing from the locked past midterms', not any(h.startswith('Midterm AY20') for h in hits), hits[:5])
        pg.locator('#search-results .s-hit', has_text='Mock Midterm 2').first.click()
        pg.wait_for_timeout(700)
        check(f'{label}: a search hit opens the right mock', pg.locator('#m2').is_visible() and pg.locator('#view-exams').is_visible())

        # ---- every tab, no sideways scroll, no console errors ----
        for v in ['summary', 'practice', 'formulas', 'quizzes', 'exams']:
            pg.click(f'#tab-{v}')
            check(f'{label}: {v}: no sideways scroll', overflow(pg) <= 0, overflow(pg))
        check(f'{label}: no console errors', not errors, errors[:3])
        ctx.close()

    # ---- old addresses: links to the one Math page (math/#exams…) open that tab of Calculus midterm 1 ----
    ctx = b.new_context(viewport={'width': 390, 'height': 844})
    ctx.route(STUB, lambda r: r.fulfill(status=200, body='', content_type='text/css'))
    pg = ctx.new_page()
    for old in ['#exams', '#formulas', '#quizzes']:
        pg.goto(BASE + '/math/' + old)
        pg.wait_for_selector('.calc-fab')
        check(f'old address: math/{old} opens that tab of Calculus midterm 1', pg.url.endswith('/math/derivatives/' + old)
              and pg.locator('#view-' + old[1:]).is_visible(), pg.url)
    pg.go_back()
    pg.wait_for_timeout(300)
    check('old address: Back skips the forwarding step (no loop through the picker)', pg.url.endswith('/math/derivatives/#formulas'), pg.url)
    ctx.close()

    # ---- New labels only for what this device hasn't seen: a tab's dot goes when it opens, its labels at the next
    # visit (a new browser tab here: same localStorage, fresh sessionStorage). Labels last 14 days, so the pages see a
    # fixed moment, noon on 11 Nov 2026, when every item counted below was new (Calculus midterm 1's lessons are from
    # 29 Oct); the rest of the browser keeps the real time ----
    ctx = b.new_context(viewport={'width': 390, 'height': 844})
    ctx.clock.set_fixed_time(datetime.datetime(2026, 11, 11, 12, 0, tzinfo=datetime.timezone(datetime.timedelta(hours=9))))
    ctx.route(STUB, lambda r: r.fulfill(status=200, body='', content_type='text/css'))
    pg = ctx.new_page()
    dots = lambda page: page.evaluate("Array.from(document.querySelectorAll('.tab.has-new')).map((t) => t.dataset.view)")
    pg.goto(BASE + '/')
    pg.wait_for_selector('#news .n-day')
    # a day dated after the page's moment (13 Nov at noon on 11 Nov) isn't New yet; What's new shows the latest six
    # entries, which may all be from after it: each day shown up to 12 Nov is New, and none after it
    fresh_days = pg.evaluate("[...document.querySelectorAll('#news .n-day time')].filter((t) => t.getAttribute('datetime') <= '2026-11-12').length")
    later_new = pg.evaluate("[...document.querySelectorAll('#news .n-day')].filter((d) => d.querySelector('time').getAttribute('datetime') > '2026-11-12' && d.querySelector('.new-pill')).length")
    check('new: first visit: the Math card is New, and each day in What\'s new up to this moment', pg.locator('#card-math .new-pill').count() == 1
          and pg.locator('#news .new-pill').count() == fresh_days and later_new == 0, (pg.locator('#news .new-pill').count(), fresh_days, later_new))
    pg.goto(BASE + '/math/')
    pg.wait_for_selector('.exams')
    # a card is New for 14 days from its page's last update, and not before: both Calculus midterms were last updated
    # after this moment (their past papers of 17 Nov), so their cards wait (see the picker's own moment below)
    picker_new = pg.evaluate("[...document.querySelectorAll('a.exam')].filter((a) => a.querySelector('.new-pill')).map((a) => a.id)")
    want = [f'exam-{x}' for x, d in re.findall(r'id="exam-([\w-]+)"[^>]*data-updated="([\d-]+)"', open(os.path.join(SITE, 'math', 'index.html'), encoding='utf-8').read())
            if datetime.date(2026, 11, 11) - datetime.timedelta(days=13) <= datetime.date(*map(int, d.split('-'))) <= datetime.date(2026, 11, 12)]
    check('new: first visit: the picker marks the exams updated in the 14 days up to this moment, and none from later', picker_new == want, (picker_new, want))
    pg.goto(BASE + '/math/derivatives/')
    pg.wait_for_selector('.calc-fab')
    # Exams holds the mocks of 29 Oct, but its newest item (the AY2024 past midterm, 17 Nov) is after this moment: no dot
    check('new: first visit: every tab with new things has a dot but the open one', dots(pg) == ['practice', 'formulas'], dots(pg))
    check('new: first visit: Summary graphs carry New labels', pg.locator('#view-summary .gx-title .new-pill').count() == 7,
          pg.locator('#view-summary .gx-title .new-pill').count())
    pg.click('#tab-exams')
    check('new: opening a tab clears its dot, and its New labels stay for this visit', 'exams' not in dots(pg) and pg.locator('#m1 .sheet-title .new-pill').count() == 1, dots(pg))
    pg.reload()
    pg.wait_for_selector('#m1')
    check('new: after a reload the dot stays gone and the labels stay', 'exams' not in dots(pg) and pg.locator('#m1 .sheet-title .new-pill').count() == 1, dots(pg))
    pg2 = ctx.new_page()
    pg2.goto(BASE + '/math/derivatives/#exams')
    pg2.wait_for_selector('#m1')
    check('new: next visit: tabs not opened yet keep their dots', dots(pg2) == ['practice', 'formulas'], dots(pg2))
    check('new: next visit: no New labels in the tabs already opened', pg2.locator('#m1 .new-pill').count() == 0
          and pg2.locator('#view-summary .new-pill').count() == 0, (pg2.locator('#m1 .new-pill').count(), pg2.locator('#view-summary .new-pill').count()))
    # Calculus midterm 2 keeps its own keys in study-seen ("math-integrals:<tab>"): its dots and Calculus midterm 1's don't
    # mix (its own dots and labels are checked at noon on 19 Nov, below)
    pg2.goto(BASE + '/math/integrals/')
    pg2.wait_for_selector('#view-summary .unit')
    pg2.click('#tab-practice')
    pg2.goto(BASE + '/math/derivatives/')
    pg2.wait_for_selector('.calc-fab')
    check("new: opening midterm 2's Practice leaves midterm 1's dot alone", 'practice' in dots(pg2), dots(pg2))
    pg2.goto(BASE + '/')
    pg2.wait_for_selector('#news .n-day')
    check('new: next visit: only the subject not opened yet (Physics) keeps its New label on the home page',
          pg2.locator('.new-pill').count() == 1 and pg2.locator('#card-physics .new-pill').count() == 1, pg2.locator('.new-pill').count())
    pg2.goto(BASE + '/physics/midterm/')
    pg2.wait_for_selector('#view-summary .wex')
    pg2.goto(BASE + '/')
    pg2.wait_for_selector('#news .n-day')
    check('new: once Physics has been opened too, the home page has no New labels', pg2.locator('.new-pill').count() == 0, pg2.locator('.new-pill').count())
    pg2.goto(BASE + '/physics/')
    pg2.wait_for_selector('.exams')
    check('new: once the Physics midterm has been opened, its picker drops its New label', pg2.locator('.new-pill').count() == 0)
    pg2.goto(BASE + '/math/')
    pg2.wait_for_selector('.exams')
    check('new: once Calculus midterms 1 and 2 have been opened, the picker drops their New labels', pg2.locator('.new-pill').count() == 0)
    # the picker follows the theme picked on an exam page, before its first paint
    pg2.evaluate("localStorage.setItem('cla1-midterm-review', JSON.stringify({ theme: 'dark' }))")
    pg2.reload()
    pg2.wait_for_selector('.exams')
    check('theme: the picker follows the theme picked on an exam page', pg2.evaluate("document.documentElement.dataset.theme") == 'dark'
          and pg2.evaluate("getComputedStyle(document.body).backgroundColor") == 'rgb(14, 19, 16)')
    pg2.goto(BASE + '/math/derivatives/')
    pg2.wait_for_selector('.calc-fab')
    pg2.click('#theme-btn')
    pg2.click('#appear [data-set="theme"][data-val="system"]')
    check('theme: on an exam page the saved choice is set early, and "system" still follows the device', pg2.evaluate("document.documentElement.hasAttribute('data-theme')") is False
          and pg2.locator('#theme-btn').get_attribute('data-mode') == 'system')
    ctx.close()

    # ---- the same at noon on 20 Nov, when the second day of 19 & 20 Nov and Quiz 10 arrived (a day after the mocks and
    # the first day, three after Day 22 & 23, Quiz 09 and the past midterms of 17 Nov): the lessons of the last 14 days
    # (9 Nov on) and those three days in What's new are New; 2 & 3 Nov (the first lesson and its Riemann-sum graph) are
    # past their 14 days, as are Calculus midterm 1's lessons from 29 Oct ----
    ctx = b.new_context(viewport={'width': 390, 'height': 844})
    ctx.clock.set_fixed_time(datetime.datetime(2026, 11, 20, 12, 0, tzinfo=datetime.timezone(datetime.timedelta(hours=9))))
    ctx.route(STUB, lambda r: r.fulfill(status=200, body='', content_type='text/css'))
    pg = ctx.new_page()
    pg.goto(BASE + '/')
    pg.wait_for_selector('#news .n-day')
    # (the home page draws the latest six entries, so those days may have left it: since the update of 30 Nov all three
    # have, and What's new's own moment, below, covers its New labels)
    latest6 = {n['date'] for n in sorted(json.load(open(os.path.join(SITE, 'site.json'), encoding='utf-8'))['news'], key=lambda n: n['date'], reverse=True)[:6]}
    drawn = [d for d in ('2026-11-17', '2026-11-19', '2026-11-20') if d in latest6]
    shown = [d for d in ('2026-11-17', '2026-11-19', '2026-11-20') if pg.locator(f'#news .n-day:has(time[datetime="{d}"])').count()]
    check('new (20 Nov): the days Quiz 09, the improper integrals and Quiz 10 arrived are New on the home page while it draws them',
          shown == drawn and all(pg.locator(f'#news .n-day:has(time[datetime="{d}"]) .new-pill').count() == 1 for d in shown), (shown, drawn))
    pg.goto(BASE + '/math/integrals/')
    pg.wait_for_selector('#view-summary .unit')
    # Exams holds this year's paper of 23 Nov, after this moment, so it has no dot here (see 23 Nov below)
    check('new (20 Nov): Calculus midterm 2 has its own tab dots', dots(pg) == ['practice', 'formulas', 'quizzes'], dots(pg))
    pills = [pg.locator(f'#su-{u} .unit-head .new-pill').count() for u in ('u1', 'u2', 'u3', 'u4', 'u5', 'u6')]
    check('new (20 Nov): Calculus midterm 2 marks the lessons of the last 14 days, not the first one or its graph',
          pills == [0, 1, 1, 1, 1, 1] and pg.locator('#gx-riemann .new-pill').count() == 0, pills)
    pg.click('#tab-practice')
    pg.wait_for_selector('#pu6 .prob')
    check('new (20 Nov): the problems of 19 & 20 Nov are New', pg.locator('#pu6 .prob .new-pill').count() == 16, pg.locator('#pu6 .prob .new-pill').count())
    pg.click('#tab-quizzes')
    pg.wait_for_selector('#qg10')
    check('new (20 Nov): opening Quizzes clears its dot', 'quizzes' not in dots(pg), dots(pg))
    pg.click('#tab-exams')
    pg.wait_for_selector('#past')
    check('new (20 Nov): the past midterms of the integral part (17 and 20 Nov) are New, even locked, and so are the mocks of 19 and 20 Nov',
          pg.locator('#past .sheet-title .new-pill').count() == 4 and pg.locator('#mocks .sheet-title .new-pill').count() == 4 and 'exams' not in dots(pg))
    # Calculus midterm 1's lessons are past their 14 days; only its AY2024 past midterm (17 Nov) is New
    pg.goto(BASE + '/math/derivatives/')
    pg.wait_for_selector('.calc-fab')
    check('new (20 Nov): Calculus midterm 1 has a dot on Exams only', dots(pg) == ['exams'], dots(pg))
    pg.click('#tab-exams')
    pg.wait_for_selector('#past')
    check('new (20 Nov): its AY2024 past midterm is New, the older ones not', pg.locator('#p2024 .sheet-title .new-pill').count() == 1
          and pg.locator('#past .sheet-title .new-pill').count() == 1, pg.locator('#past .sheet-title .new-pill').count())
    ctx.close()

    # ---- noon on 23 Nov, when this year's paper of the integral part arrived: Calculus midterm 2's Exams has its dot,
    # and its five past midterms (17, 20 and 23 Nov) are New ----
    ctx = b.new_context(viewport={'width': 390, 'height': 844})
    ctx.clock.set_fixed_time(datetime.datetime(2026, 11, 23, 12, 0, tzinfo=datetime.timezone(datetime.timedelta(hours=9))))
    ctx.route(STUB, lambda r: r.fulfill(status=200, body='', content_type='text/css'))
    pg = ctx.new_page()
    pg.goto(BASE + '/math/integrals/')
    pg.wait_for_selector('#view-summary .unit')
    check('new (23 Nov): Calculus midterm 2 has a dot on Exams, for this year\'s paper', 'exams' in dots(pg), dots(pg))
    pg.click('#tab-exams')
    pg.wait_for_selector('#past')
    check('new (23 Nov): this year\'s paper is New, with the past midterms of 17 and 20 Nov', pg.locator('#p2026 .sheet-title .new-pill').count() == 1
          and pg.locator('#past .sheet-title .new-pill').count() == 5 and 'exams' not in dots(pg), pg.locator('#past .sheet-title .new-pill').count())
    ctx.close()

        # ---- the picker at noon on the day Calculus midterm 2 was last updated (its card's date, which each What's new line
    # that links to the page moves on, so this moment moves with it): its card is New, and so is every card whose page
    # was updated in the 14 days up to then, and no other ----
    upd = re.search(r'id="exam-integrals"[^>]*data-updated="([\d-]+)"', open(os.path.join(SITE, 'math', 'index.html'), encoding='utf-8').read()).group(1)
    ctx = b.new_context(viewport={'width': 390, 'height': 844})
    ctx.clock.set_fixed_time(datetime.datetime(*map(int, upd.split('-')), 12, 0, tzinfo=datetime.timezone(datetime.timedelta(hours=9))))
    ctx.route(STUB, lambda r: r.fulfill(status=200, body='', content_type='text/css'))
    pg = ctx.new_page()
    pg.goto(BASE + '/math/')
    pg.wait_for_selector('.exams')
    moment = datetime.date(*map(int, upd.split('-')))
    want = [f'exam-{x}' for x, d in re.findall(r'id="exam-([\w-]+)"[^>]*data-updated="([\d-]+)"', open(os.path.join(SITE, 'math', 'index.html'), encoding='utf-8').read())
            if moment - datetime.timedelta(days=13) <= datetime.date(*map(int, d.split('-'))) <= moment + datetime.timedelta(days=1)]
    picker_new = pg.evaluate("[...document.querySelectorAll('a.exam')].filter((a) => a.querySelector('.new-pill')).map((a) => a.id)")
    check(f'new ({upd}): the picker marks Calculus midterm 2 New, with every exam updated in the 14 days up to then', 'exam-integrals' in picker_new and picker_new == want, (picker_new, want))
    ctx.close()

    # ---- What's new at noon on its newest day (so this moment moves with each new line): on a first visit the days of
    # the last 14 days among the latest six entries are New, the newest first, and the older ones aren't ----
    newest = max(n['date'] for n in json.load(open(os.path.join(SITE, 'site.json'), encoding='utf-8'))['news'])
    ctx = b.new_context(viewport={'width': 390, 'height': 844})
    ctx.clock.set_fixed_time(datetime.datetime(*map(int, newest.split('-')), 12, 0, tzinfo=datetime.timezone(datetime.timedelta(hours=9))))
    ctx.route(STUB, lambda r: r.fulfill(status=200, body='', content_type='text/css'))
    pg = ctx.new_page()
    pg.goto(BASE + '/')
    pg.wait_for_selector('#news .n-day')
    got = pg.evaluate("[...document.querySelectorAll('#news .n-day')].map((d) => [d.querySelector('time').getAttribute('datetime'), !!d.querySelector('.new-pill')])")
    day = lambda d: datetime.date(*map(int, d.split('-')))
    want = [[d, (day(newest) - day(d)).days <= 13] for d, _ in got]
    check(f'new ({newest}): on a first visit, each day of the last 14 in What\'s new is New, from the newest', got == want and got[0] == [newest, True], got)
    ctx.close()

    # ---- page not found: GitHub Pages serves 404.html at any missing address under /y1-s1/, so its links are absolute ----
    MOUNT = tempfile.mkdtemp(prefix='check-404-')
    os.symlink(REPO, os.path.join(MOUNT, 'y1-s1'))
    srv4, BASE4 = serve(MOUNT)
    ctx = b.new_context(viewport={'width': 390, 'height': 844})
    ctx.route(STUB, lambda r: r.fulfill(status=200, body='', content_type='text/css'))
    pg = ctx.new_page()
    pg.goto(BASE4 + '/y1-s1/404.html')
    links = pg.locator('a').evaluate_all("(as) => as.map((a) => a.getAttribute('href'))")
    check('404: says the page was not found and links home and to the Math page', 'Page not found' in pg.locator('h1').inner_text()
          and '/y1-s1/' in links and '/y1-s1/math/' in links and overflow(pg) <= 0, links)
    pg.wait_for_function("document.querySelector('.brand img').complete")
    check('404: its tab icon and logo are the app icon', pg.evaluate("document.querySelector('link[rel=icon]').getAttribute('href')") == '/y1-s1/favicon.png'
          and pg.evaluate("document.querySelector('.brand img').naturalWidth") == 108)
    pg.locator('a.go.main').click()
    pg.wait_for_selector('#news li')
    check('404: its home link opens the home page from any address', pg.url.endswith('/y1-s1/'))
    ctx.close()
    srv4.shutdown()

    # ---- side menu: from 1100 px only; lists the open tab's sections, follows the reading, jumps on a tap ----
    for w, h in [(1280, 900), (1024, 1366)]:
        ctx = b.new_context(viewport={'width': w, 'height': h})
        ctx.route(STUB, lambda r: r.fulfill(status=200, body='', content_type='text/css'))
        pg = ctx.new_page()
        pg.goto(BASE + '/math/derivatives/#summary')
        pg.wait_for_selector('.calc-fab')
        toc = pg.locator('#view-summary .toc')
        if w < 1100:
            check(f'side menu: hidden at {w} px (an upright iPad or a phone)', toc.count() == 1 and not toc.is_visible())
            ctx.close()
            continue
        check('side menu: shown on a wide screen with every lesson and the exam-day habits', toc.is_visible() and toc.locator('a').count() == 8)
        pg.evaluate("document.getElementById('su-u3').scrollIntoView()")
        pg.wait_for_timeout(300)
        cur = pg.locator('#view-summary .toc a[aria-current="true"]')
        check('side menu: highlights the lesson being read', cur.count() == 1 and 'Day 5 & 6' in cur.inner_text(), cur.all_inner_texts())
        held = pg.evaluate("""async () => { const u = document.getElementById('su-u3'), t0 = u.getBoundingClientRect().top;
          const frame = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 50)));
          const d = document.createElement('div'); d.style.height = '300px'; document.getElementById('su-u1').append(d); await frame();
          const t1 = u.getBoundingClientRect().top; d.remove(); await frame(); return [Math.round(t0), Math.round(t1)]; }""")
        check('side menu: the text holds its place when something above it grows (the menu is never the scroll anchor)', abs(held[0] - held[1]) <= 2, held)
        toc.locator('a', has_text='Infinite series').click()
        pg.wait_for_timeout(1500)
        top = pg.evaluate("document.getElementById('su-u7').getBoundingClientRect().top")
        check('side menu: a tap jumps to that section', abs(top - 72) < 30, top)
        pg.click('#tab-exams')
        pg.wait_for_timeout(400)
        etoc = pg.locator('#view-exams .toc')
        check('side menu: Exams lists each mock and past paper', etoc.locator('.toc-paper').count() == 7)
        etoc.locator('.toc-paper', has_text='Mock 2').click()
        pg.wait_for_timeout(500)
        check('side menu: tapping a paper opens it', pg.locator('#m2').is_visible() and not pg.locator('#m1').is_visible()
              and 'sel' in (etoc.locator('.toc-paper', has_text='Mock 2').get_attribute('class') or ''))
        check('side menu: no sideways scroll', overflow(pg) <= 0)
        pg.evaluate("localStorage.clear()")
        ctx.close()

    # ---- long tabs show before all of it is drawn (content-visibility in page.css, drawAll in page.js) ----
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True)
    ctx.route(STUB, lambda r: r.fulfill(status=200, body='', content_type='text/css'))
    pg = ctx.new_page()
    pg.goto(BASE + '/physics/midterm/#summary')
    pg.wait_for_selector('#view-summary .smod')
    UNDRAWN = "document.querySelectorAll('#view-{0} :is(.prob, .rq, .frow, .smod):not(.drawn)').length"
    pg.wait_for_function(UNDRAWN.format('summary') + ' === 0', timeout=15000)  # the Summary is drawn after the page loads
    first = pg.evaluate("""() => { document.getElementById('tab-practice').click();
      const c = document.querySelector('#prob-8-14');
      return [document.querySelectorAll('#view-practice .prob:not(.drawn)').length, getComputedStyle(c).contentVisibility]; }""")
    check('speed: a long tab shows before its cards are drawn (they skip layout at first)', first == [103, 'auto'], first)
    pg.wait_for_function(UNDRAWN.format('practice') + ' === 0', timeout=15000)
    check('speed: a moment later every card is drawn for good',
          pg.evaluate("getComputedStyle(document.querySelector('#prob-8-14')).contentVisibility") == 'visible')
    tall = pg.evaluate("document.getElementById('view-practice').getBoundingClientRect().height")
    done = []
    for v in ['formulas', 'quizzes', 'exams']:
        pg.click(f'#tab-{v}')
        pg.wait_for_function(UNDRAWN.format(v) + ' === 0', timeout=15000)  # times out if they aren't
        done.append(v)
    check('speed: formula rows, quiz and exam questions and Summary modules are drawn too', done == ['formulas', 'quizzes', 'exams'])
    # a tab left goes back to skipping its cards, which keep their size, so it shows at once when it is opened again
    # (the same height, nothing to lay out but what is on screen); a moment later it is drawn for good again
    back = pg.evaluate("""() => { document.getElementById('tab-practice').click();
      return [document.querySelectorAll('#view-practice .prob:not(.drawn)').length, document.getElementById('view-practice').getBoundingClientRect().height]; }""")
    check('speed: a tab opened again skips its cards at first, at the height it had', back[0] == 103 and abs(back[1] - tall) < 2, (back, tall))
    pg.wait_for_function(UNDRAWN.format('practice') + ' === 0', timeout=15000)
    pg.evaluate("document.querySelector('#prob-8-14').classList.remove('drawn')")
    pg.emulate_media(media='print')
    check('speed: printing draws a card that is not drawn yet', pg.evaluate("getComputedStyle(document.querySelector('#prob-8-14')).contentVisibility") == 'visible')
    pg.emulate_media(media='screen')
    ctx.close()
    # jumps far down land on their target; a fling to the end right after a tab opens, then back up, never jumps
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True)
    ctx.route(STUB, lambda r: r.fulfill(status=200, body='', content_type='text/css'))
    pg = ctx.new_page()
    pg.goto(BASE + '/physics/midterm/#summary')
    pg.wait_for_selector('#view-summary .smod')
    landed = lambda sel: pg.evaluate(f"""() => {{ const e = document.querySelector('{sel}');
      return Math.round(e.getBoundingClientRect().top - parseFloat(getComputedStyle(e).scrollMarginTop)); }}""")
    pg.click('#search-btn')
    pg.fill('#search-input', 'roller coaster friction')
    pg.locator('#search-results .s-hit', has_text='Chapter 8 · Q.12').first.click()
    pg.wait_for_timeout(1800)
    check('speed: a search hit far down Practice lands on its card', abs(landed('#prob-8-12')) <= 8, landed('#prob-8-12'))
    li, label, no = pg.evaluate("""() => { const m = [...document.querySelectorAll('#view-summary .smod')].at(-1);
      const li = m.querySelector('.ideas li'), b = li.querySelector('b, strong');
      return [li.id, b ? b.textContent.replace(/[:.,]+$/, '') : '', m.querySelector('.mod-no').textContent]; }""")
    pg.click('#search-btn')
    pg.fill('#search-input', f'{label} {no}')
    pg.locator('#search-results .s-hit', has_text=f'— {no}').first.click()
    pg.wait_for_timeout(1800)
    check('speed: a search hit in the last Summary module lands on its key idea', abs(landed('#' + li)) <= 8, (li, label, landed('#' + li)))
    FLING = """async (tab) => {
      const frame = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
      document.getElementById('tab-' + tab).click(); await frame();
      scrollTo(0, document.documentElement.scrollHeight); await frame(); await frame();
      const jumps = []; let n = 0;
      while (scrollY > 0 && n++ < 500) {
        const probe = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
        const before = probe.getBoundingClientRect().top, y0 = scrollY;
        scrollBy(0, -250); await frame(); await frame();
        const off = Math.round((probe.getBoundingClientRect().top - before) - (y0 - scrollY));
        if (Math.abs(off) > 2) jumps.push(off);
      }
      return jumps;
    }"""
    for v in ['formulas', 'practice']:
        pg.goto(BASE + '/physics/midterm/#summary')
        pg.wait_for_selector('#view-summary .smod')
        jumps = pg.evaluate(FLING, v)
        check(f'speed: {v}: a fling to the end right after it opens, then back up, never jumps', not jumps, jumps[:5])
    # Math's Summary skips its key ideas the same way (Physics skips whole modules): drawn a moment after the page
    # shows, a search hit in the last lesson lands on its key idea, and a fling to the end and back never jumps
    for page in ['/math/integrals/', '/math/derivatives/']:
        pg.goto(BASE + page + '#summary')
        pg.wait_for_selector('#view-summary .unit')
        pg.wait_for_function("!document.querySelector('#view-summary .unit > .ideas > li:not(.drawn)')", timeout=15000)
        state = pg.evaluate("""() => { const l = [...document.querySelectorAll('#view-summary .unit > .ideas > li')], last = l.at(-1);
          const drawn = getComputedStyle(last).contentVisibility;
          last.classList.remove('drawn'); const skipped = getComputedStyle(last).contentVisibility; last.classList.add('drawn');
          return [l.length > 30, drawn, skipped]; }""")
        check(f'speed: {page}: Summary\'s key ideas skip layout until drawn, and are all drawn a moment after the page shows',
              state == [True, 'visible', 'auto'], state)
        jumps = pg.evaluate(FLING, 'summary')
        check(f'speed: {page}: Summary: a fling to the end right after it opens, then back up, never jumps', not jumps, jumps[:5])
    pg.goto(BASE + '/math/integrals/#summary')
    pg.wait_for_selector('#view-summary .unit')
    li, label, title = pg.evaluate("""() => { const u = [...document.querySelectorAll('#view-summary .unit')].at(-1);
      const name = (e) => ((e.querySelector('strong, b') || {}).textContent || '').trim().replace(/[:.]$/, '');
      // a name with a formula in it is left out: its text holds the formula twice (KaTeX's own copy for screen readers)
      const li = [...u.querySelectorAll('.ideas > li')].reverse().find((e) => !e.querySelector('strong .katex, b .katex') && /^[A-Za-z ]+$/.test(name(e)));
      const h = u.querySelector('h2').cloneNode(true); h.querySelectorAll('.new-pill, .kicker').forEach((x) => x.remove());
      return [li.id, name(li), h.textContent.trim()]; }""")
    pg.click('#search-btn')
    pg.fill('#search-input', label)
    pg.locator('#search-results .s-hit', has_text=f'{label} — {title}').first.click()
    pg.wait_for_timeout(1800)
    check('speed: a search hit in the last lesson of Calculus midterm 2 lands on its key idea', abs(landed('#' + li)) <= 8, (li, label, landed('#' + li)))
    ctx.close()
    ctx = b.new_context(viewport={'width': 1280, 'height': 900})
    ctx.route(STUB, lambda r: r.fulfill(status=200, body='', content_type='text/css'))
    pg = ctx.new_page()
    pg.goto(BASE + '/physics/midterm/#practice')
    pg.wait_for_selector('#view-practice .toc')
    pg.locator('#view-practice .toc a', has_text='Potential energy').click()
    pg.wait_for_timeout(1800)
    top = pg.evaluate("document.getElementById('pc8').getBoundingClientRect().top - parseFloat(getComputedStyle(document.getElementById('pc8')).scrollMarginTop)")
    check('speed: the side menu jumps to the last Practice chapter', abs(top) <= 8, top)
    ctx.close()

    # ---- practice sessions: one problem at a time, picked by chapter or lesson (and level on Physics) ----
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True)
    ctx.route(STUB, lambda r: r.fulfill(status=200, body='', content_type='text/css'))
    pg = ctx.new_page()
    errors = []
    pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.goto(BASE + '/physics/midterm/#practice')
    pg.wait_for_selector('#prob-1-1')
    check('session: the setup is closed until asked for', pg.locator('#ssetup').is_hidden() and pg.locator('#ss-open').get_attribute('aria-expanded') == 'false')
    pg.click('#ss-open')
    check('session: the setup opens with every chapter and level on, 10 of the problems not marked yet',
          pg.locator('#ssetup').is_visible() and pg.locator('#ssetup .ss-chips[data-k="units"] .chip[aria-pressed="true"]').count() == 8
          and pg.locator('#ssetup .ss-chips[data-k="tiers"] .chip[aria-pressed="true"]').count() == 3 and pg.locator('#ss-go').inner_text() == 'Start · 10 problems')
    for v in ['1', '2', '3', '5', '6', '7', '8']:
        pg.click(f'#ssetup .ss-chips[data-k="units"] .chip[data-v="pc{v}"]')
    pg.click('#ssetup .ss-chips[data-k="tiers"] .chip[data-v="f"]')
    pg.click('#ssetup .ss-chips[data-k="n"] .chip[data-v="all"]')
    check('session: Chapter 4 without Foundation is its 9 Application and Advanced problems', pg.locator('#ss-go').inner_text() == 'Start · 9 problems', pg.locator('#ss-go').inner_text())
    pg.click('#ss-go')
    shown = lambda: pg.evaluate("[...document.querySelectorAll('#view-practice .prob')].filter((c) => c.offsetParent).map((c) => c.id)")
    cur = shown()
    check('session: one problem at a time, from Chapter 4, not Foundation, with the band and the list out of the way',
          len(cur) == 1 and cur[0].startswith('prob-4-') and not pg.locator('#view-practice .overview').is_visible()
          and not pg.locator('#view-practice .band').is_visible() and not pg.evaluate(f"document.getElementById('{cur[0]}').closest('.ptier').classList.contains('ptier-f')"), cur)
    check('session: the bar counts the problems and says where this one is from', 'Problem 1 of 9' in pg.locator('#sbar .s-count').inner_text()
          and 'Chapter 4' in pg.locator('#sbar .s-where').inner_text() and pg.locator('#sbar .s-next').inner_text() == 'Skip')
    card = pg.locator('.prob.s-cur')
    card.locator('details.sol > summary').click()
    card.locator('.mbtn[data-mark="review"]').click()
    pg.wait_for_timeout(100)
    check('session: once marked, Skip becomes Next', pg.locator('#sbar .s-next').inner_text() == 'Next')
    pg.click('#sbar .s-next')
    check('session: Next shows the next problem, its answer closed', 'Problem 2 of 9' in pg.locator('#sbar .s-count').inner_text()
          and shown() != cur and pg.locator('.prob.s-cur details.sol[open]').count() == 0)
    card = pg.locator('.prob.s-cur')
    card.locator('details.sol > summary').click()
    card.locator('.mbtn[data-mark="got"]').click()
    pg.click('#sbar .s-end')
    check('session: End shows how it went', pg.locator('#sdone').is_visible() and '2 problems' in pg.locator('#sdone').inner_text()
          and '1 got it' in pg.locator('#sdone').inner_text().replace('\n', ' ') and pg.locator('#sbar').count() == 0, pg.locator('#sdone').inner_text())
    pg.click('#sdone .s-again')
    check('session: the ones to review can go again', 'Problem 1 of 1' in pg.locator('#sbar .s-count').inner_text() and shown() == cur, shown())
    check('session: no sideways scroll in a session', overflow(pg) <= 0, overflow(pg))
    pg.click('#sbar .s-end')
    pg.click('#sdone .s-exit')
    check('session: back to all problems, marks kept', pg.locator('#view-practice.in-session').count() == 0 and len(shown()) == 103
          and pg.locator('#ring-all-text').inner_text() == '1/103' and pg.locator('#ov-rev').inner_text() == '1')
    pg.goto(BASE + '/math/derivatives/#practice')
    pg.wait_for_selector('#prob-1-1')
    pg.click('#ss-open')
    check('session: Math picks by lesson, without levels', pg.locator('#ssetup .ss-chips[data-k="units"] .chip').count() == pg.locator('#view-practice .punit').count()
          and pg.locator('#ssetup .ss-chips[data-k="tiers"]').count() == 0 and pg.locator('#ss-go').inner_text() == 'Start · 10 problems')
    pg.click('#ss-go')
    check('session: a Math session runs the same way', len(shown()) == 1 and 'Problem 1 of 10' in pg.locator('#sbar .s-count').inner_text()
          and pg.locator('#sbar .s-where').inner_text().startswith('Day '))
    check('session: no page errors', not errors, errors[:3])
    ctx.close()

    # ---- the night-before sheet: from Exams, Formulas and the home page; prints without its buttons ----
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True)
    ctx.route(STUB, lambda r: r.fulfill(status=200, body='', content_type='text/css'))
    pg = ctx.new_page()
    pg.goto(BASE + '/physics/midterm/#exams')
    pg.wait_for_selector('#view-exams .night-link')
    pg.click('#view-exams .night-link')
    pg.wait_for_selector('#view-night .nsec')
    check('night: the Physics sheet has the habits, Chapters 1–8 and the values to know, with no tab of its own',
          pg.locator('#view-night').is_visible() and pg.locator('#view-night .nsec').count() == 10 and pg.locator('.tab').count() == 5
          and pg.locator('.tab[aria-selected="true"]').count() == 0 and pg.url.endswith('#night'))
    phys_core = pg.locator('#view-night .nrow').count()
    check('night: only the core (★★★) formulas, with each chapter\'s Watch out list', 40 <= phys_core <= 90 and pg.locator('#view-night .watch').count() == 8, phys_core)
    pg.click('#view-night [data-night-back]')
    check('night: Back goes to the tab it came from', pg.locator('#view-exams').is_visible() and pg.locator('#tab-exams[aria-selected="true"]').count() == 1)
    pg.goto(BASE + '/physics/midterm/#night')
    pg.wait_for_selector('#view-night .nsec')
    pg.emulate_media(media='print')
    check('night: it prints without its buttons and the bars', pg.locator('#view-night .night-tools').is_hidden() and pg.locator('.tabbar').is_hidden())
    pg.emulate_media(media='screen')
    pg.reload()
    pg.wait_for_selector('#view-night .nsec')
    pg.goto(BASE + '/physics/midterm/')
    pg.wait_for_selector('#view-exams .up-item')
    check('night: it is never the tab a page opens on next time: the last tab (Exams) opens', pg.locator('#view-night').is_hidden() and pg.locator('#view-exams').is_visible())
    for page, n in [('math/derivatives', 8), ('math/integrals', 8)]:
        pg.goto(BASE + f'/{page}/#formulas')
        pg.wait_for_selector('#view-formulas .night-link')
        pg.click('#view-formulas .night-link')
        pg.wait_for_selector('#view-night .nsec')
        check(f'night: {page}: the habits, each lesson on the midterm and the values to know', pg.locator('#view-night .nsec').count() == n
              and pg.locator('#view-night .nrow').count() > 20 and overflow(pg) <= 0, (pg.locator('#view-night .nsec').count(), pg.locator('#view-night .nrow').count()))
    # the last lesson (Day 24 & 25) finds its three formula groups by its day label, not with the values to know
    check('night: math/integrals: the Day 24 & 25 lesson lists its own formulas (all three groups)',
          pg.locator('#nt-u6 .nrow').count() == 24 and pg.locator('#nt-values .fmod', has_text='Improper integrals').count() == 0
          and pg.locator('#nt-values .fmod', has_text='Orthogonal functions').count() == 0,
          pg.locator('#nt-u6 .nrow').count())
    ctx.close()

    # ---- phones: a slimmer band, its intro one line until tapped; the calculator a slim tab on its edge at rest ----
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True)
    ctx.route(STUB, lambda r: r.fulfill(status=200, body='', content_type='text/css'))
    pg = ctx.new_page()
    pg.goto(BASE + '/physics/midterm/#summary')
    pg.wait_for_selector('.calc-fab')
    pg.wait_for_timeout(500)
    band_h = pg.evaluate("Math.round(document.querySelector('#view-summary .band').getBoundingClientRect().height)")
    lede = pg.locator('#view-summary .band-lede')
    line = pg.evaluate("parseFloat(getComputedStyle(document.querySelector('#view-summary .band-lede')).lineHeight)")
    check('phone: the band is slim and its intro one line', band_h <= 130 and lede.bounding_box()['height'] <= line + 1, (band_h, lede.bounding_box()['height'], line))
    lede.click()
    check('phone: a tap shows the whole intro', lede.bounding_box()['height'] > line * 1.5)
    fab = pg.evaluate("(() => { const r = document.querySelector('.calc-fab').getBoundingClientRect(), i = document.querySelector('.calc-fab svg').getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right), Math.round(i.left), Math.round(i.right)]; })()")
    check('phone: at rest the calculator is a 22 px tab on the left edge with its icon whole', fab[0] < 0 and fab[1] == 22 and fab[2] >= 0 and fab[3] <= 22, fab)
    ctx.close()

    # ---- the glass look: a colour wash behind the page, the bars real glass (they blur what scrolls under them), the
    # cards see-through panels without a blur of their own; the tab bar floats on phones and its pill slides to the open
    # tab; a tab opened by hand fades in ----
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True)
    ctx.route(STUB, lambda r: r.fulfill(status=200, body='', content_type='text/css'))
    pg = ctx.new_page()
    pg.goto(BASE + '/physics/midterm/#practice')
    pg.wait_for_selector('#prob-1-1')
    pg.wait_for_timeout(300)
    look = pg.evaluate("""(() => { const cs = (s, p) => getComputedStyle(document.querySelector(s), p || null);
      const blur = (c) => (c.backdropFilter || c.webkitBackdropFilter || 'none') !== 'none';
      const bar = document.querySelector('.tabbar').getBoundingClientRect();
      return { wash: cs('body', '::after').position === 'fixed' && cs('body', '::after').backgroundImage.includes('radial-gradient'),
        bars: blur(cs('.appbar')) && blur(cs('.tabbar')), seeThrough: [cs('.appbar').backgroundColor, cs('.prob').backgroundColor].every((c) => c.startsWith('rgba(')),
        cards: [...document.querySelectorAll('.prob, .overview')].every((e) => !blur(getComputedStyle(e))),
        floats: cs('.tabbar').position === 'fixed' && bar.left >= 8 && innerWidth - bar.right >= 8 && innerHeight - bar.bottom >= 6 && parseFloat(cs('.tabbar').borderTopLeftRadius) >= 20 }; })()""")
    check('glass: a wash behind the page, glass bars that blur, see-through cards without a blur, a floating tab bar on phones', all(look.values()), look)
    pill = """(() => { const row = document.querySelector('.tabbar-row'), on = document.querySelector('.tab[aria-selected="true"]');
      const m = new DOMMatrix(getComputedStyle(row, '::before').transform), w = parseFloat(getComputedStyle(row, '::before').width);
      return { i: row.style.getPropertyValue('--tab-i'), off: on ? Math.round(m.m41 - on.offsetLeft) : null, wide: on ? Math.round(w - on.offsetWidth) : null,
        hidden: row.classList.contains('no-tab'), live: document.querySelector('.tabbar').classList.contains('live') }; })()"""
    at = pg.evaluate(pill)
    check('glass: the pill starts under the tab the page opens on (Practice)', at['i'] == '1' and abs(at['off']) <= 1 and abs(at['wide']) <= 1 and at['live'] and not at['hidden'], at)
    pg.click('#tab-exams')
    fading = pg.evaluate("document.getElementById('view-exams').classList.contains('view-in')")
    pg.wait_for_timeout(700)
    at = pg.evaluate(pill)
    check('glass: a tap on a tab slides the pill under it and fades the tab in', at['i'] == '4' and abs(at['off']) <= 1 and fading
          and not pg.evaluate("document.querySelector('.view.view-in')"), (at, fading))
    pg.locator('#view-exams .night-link').click()
    pg.wait_for_selector('#view-night .nsec')
    check('glass: the night-before sheet has no tab, so the pill goes; Back brings it back', pg.evaluate(pill)['hidden'])
    pg.locator('[data-night-back]').click()
    check('glass: after Back the pill is under Exams again', not pg.evaluate(pill)['hidden'] and pg.evaluate(pill)['i'] == '4')
    ctx.close()
    ctx = b.new_context(viewport={'width': 1280, 'height': 900})
    ctx.route(STUB, lambda r: r.fulfill(status=200, body='', content_type='text/css'))
    pg = ctx.new_page()
    pg.goto(BASE + '/math/derivatives/#formulas')
    pg.wait_for_selector('#view-formulas .frow')
    pg.evaluate('scrollTo(0, 600)')
    pg.wait_for_timeout(300)
    wide = pg.evaluate("""(() => { const t = document.querySelector('.tabbar'), r = t.getBoundingClientRect(), c = getComputedStyle(t);
      return [c.position, Math.round(r.top), Math.round(r.width) === document.documentElement.clientWidth, (c.backdropFilter || c.webkitBackdropFilter) !== 'none']; })()""")
    at = pg.evaluate(pill)
    check('glass: on a wide screen the tab bar is a strip of glass that stays at the top, its pill under the open tab',
          wide == ['sticky', 0, True, True] and at['i'] == '2' and abs(at['off']) <= 1, (wide, at))
    ctx.close()

    # ---- appearance: the light/dark button opens a small menu with the mode (Auto, Light, Dark) and the theme (Glass,
    # Classic, Paper: looks.css); a choice applies at once, is kept for every page and is set before the first paint ----
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True)
    ctx.route(STUB, lambda r: r.fulfill(status=200, body='', content_type='text/css'))
    # when the theme is set: while the page's head is read (before <body> exists), or later
    ctx.add_init_script("new MutationObserver((l, o) => { const h = document.documentElement; if (h && h.hasAttribute('data-look')) { window.__lookEarly = !document.body; o.disconnect(); } })"
                        ".observe(document, { subtree: true, attributes: true, attributeFilter: ['data-look'] });")
    pg = ctx.new_page()
    pg.goto(BASE + '/math/integrals/#summary')
    pg.wait_for_selector('.calc-fab')
    pg.click('#theme-btn')
    menu = pg.evaluate("""(() => { const m = document.getElementById('appear'), q = (s) => [...m.querySelectorAll(s)];
      return [!m.hidden, q('[data-set="theme"]').map((b) => b.textContent.trim()), q('[data-set="look"]').map((b) => b.textContent.trim()),
        q('[aria-checked="true"]').map((b) => b.dataset.val), document.getElementById('theme-btn').getAttribute('aria-expanded'),
        document.activeElement.dataset.val]; })()""")
    check('appearance: the light/dark button opens a menu: the mode (Auto, Light, Dark) and the theme (Glass, Classic, Paper)',
          menu == [True, ['Auto', 'Light', 'Dark'], ['Glass', 'Classic', 'Paper'], ['system', 'glass'], 'true', 'system'], menu)
    pg.keyboard.press('ArrowRight')
    check('appearance: the arrow keys move along a row and pick, like radio buttons', pg.evaluate("document.documentElement.dataset.theme") == 'light'
          and pg.locator('#appear [data-val="light"]').get_attribute('aria-checked') == 'true')
    pg.keyboard.press('Escape')
    check('appearance: Esc closes the menu and goes back to the button', pg.locator('#appear').is_hidden()
          and pg.evaluate("document.activeElement.id") == 'theme-btn' and pg.locator('#theme-btn').get_attribute('aria-expanded') == 'false')
    pg.click('#theme-btn')
    pg.click('#appear [data-set="theme"][data-val="system"]')
    pg.click('#appear [data-set="look"][data-val="paper"]')
    LOOK = """(() => { const cs = (s, p) => getComputedStyle(document.querySelector(s), p || null), root = getComputedStyle(document.documentElement);
      const blur = (c) => (c.backdropFilter || c.webkitBackdropFilter || 'none') !== 'none';
      const bar = document.querySelector('.tabbar'), r = bar ? bar.getBoundingClientRect() : null;
      return { look: document.documentElement.dataset.look || 'glass', bg: cs('body').backgroundColor, wash: cs('body', '::after').display !== 'none',
        blur: blur(cs('.appbar')), serif: /serif/.test(cs('body').fontFamily) && !/sans-serif/.test(cs('body').fontFamily.split(',')[0]),
        accent: root.getPropertyValue('--green').trim(), barColour: (document.querySelector('meta[name="theme-color"]') || {}).content,
        tabbar: r ? [Math.round(r.left), Math.round(innerWidth - r.right), Math.round(innerHeight - r.bottom)] : null }; })()"""
    got = pg.evaluate(LOOK)
    check('appearance: Paper: cream paper, no wash, solid bars, serif text, ink instead of the subject colour, the tab bar along the bottom',
          got['look'] == 'paper' and got['bg'] == 'rgb(244, 240, 231)' and not got['wash'] and not got['blur'] and got['serif']
          and got['accent'] == '#2E2B26' and got['barColour'] == '#F4F0E7' and got['tabbar'] == [0, 0, 0], got)
    pg.mouse.click(200, 700)
    check('appearance: a tap outside closes the menu', pg.locator('#appear').is_hidden())
    # kept for every page, and set before the first paint: the home page, the picker, Physics, the page not found
    for url, bg in [('/', 'rgb(244, 240, 231)'), ('/physics/', 'rgb(244, 240, 231)'), ('/physics/final/', 'rgb(244, 240, 231)')]:
        pg.goto(BASE + url)
        pg.wait_for_load_state('load')
        got = pg.evaluate("""(() => ({ look: document.documentElement.dataset.look, early: window.__lookEarly, bg: getComputedStyle(document.body).backgroundColor,
          wash: getComputedStyle(document.body, '::after').display !== 'none' && getComputedStyle(document.body, '::after').content !== 'none' }))()""")
        check(f'appearance: {url} opens in Paper, set before the first paint', got['look'] == 'paper' and got['early'] is True and got['bg'] == bg and not got['wash'], got)
    pg.goto(BASE + '/404.html')
    check('appearance: the page-not-found page follows the theme too', pg.evaluate("[document.documentElement.dataset.look, getComputedStyle(document.body).backgroundColor]")
          == ['paper', 'rgb(244, 240, 231)'])
    pg.goto(BASE + '/physics/midterm/#practice')
    pg.wait_for_selector('#prob-1-1')
    got = pg.evaluate(LOOK)
    check('appearance: Physics in Paper is grey too: ink instead of its blue', got['look'] == 'paper' and got['accent'] == '#2E2B26' and got['bg'] == 'rgb(244, 240, 231)', got)
    pg.emulate_media(color_scheme='dark')
    got = pg.evaluate(LOOK)
    check('appearance: Paper in dark mode: warm charcoal', got['bg'] == 'rgb(30, 29, 27)' and got['accent'] == '#E4DFD5', got)
    pg.emulate_media(color_scheme='light')
    # Classic: the look from before 14 Nov: a white page, the band with the title in the subject's colour over a rule,
    # square cards with a coloured edge, the tab bar along the bottom in the subject's colour
    pg.click('#theme-btn')
    pg.click('#appear [data-set="look"][data-val="classic"]')
    pg.keyboard.press('Escape')
    got = pg.evaluate(LOOK)
    old = pg.evaluate("""(() => { const cs = (s) => getComputedStyle(document.querySelector(s));
      return [cs('#view-practice .band').borderBottomWidth, cs('#view-practice .band-title .en').color, cs('.prob').borderTopLeftRadius, cs('.prob').borderTopColor,
        cs('.tabbar').backgroundColor]; })()""")
    check('appearance: Classic: a white page, no wash, solid bars, the band over a 5 px rule in blue, square cards with a blue edge, the blue tab bar along the bottom',
          got['look'] == 'classic' and got['bg'] == 'rgb(255, 255, 255)' and not got['wash'] and not got['blur'] and got['tabbar'] == [0, 0, 0]
          and old == ['5px', 'rgb(31, 75, 143)', '4px', 'rgb(31, 75, 143)', 'rgb(31, 75, 143)'], (got, old))
    pg.emulate_media(color_scheme='dark')
    check('appearance: Classic in dark mode keeps its dark page', pg.evaluate("getComputedStyle(document.body).backgroundColor") == 'rgb(12, 16, 24)')
    pg.emulate_media(color_scheme='light')
    check('appearance: no sideways scroll in Classic', overflow(pg) <= 0)
    pg.goto(BASE + '/')
    pg.wait_for_selector('#news li')
    check('appearance: the home page in Classic: white, the title in green over a green rule',
          pg.evaluate("[getComputedStyle(document.body).backgroundColor, getComputedStyle(document.querySelector('.band')).borderBottomWidth]") == ['rgb(255, 255, 255)', '5px'])
    # back to Glass: the attribute goes, and the page is as page.css draws it
    pg.goto(BASE + '/math/derivatives/#practice')
    pg.wait_for_selector('#prob-1-1')
    pg.click('#theme-btn')
    pg.click('#appear [data-set="look"][data-val="glass"]')
    got = pg.evaluate(LOOK)
    check('appearance: Glass again: the wash and the blurred bars are back', got['look'] == 'glass' and got['wash'] and got['blur'], got)
    check('appearance: the choice is kept in the site-wide store', pg.evaluate("JSON.parse(localStorage.getItem('cla1-midterm-review')).look") == 'glass')
    ctx.close()
    # contrast: the small text colours read on each theme's page and panels (4.5 to 1 or better), light and dark
    ctx = b.new_context(viewport={'width': 390, 'height': 844})
    ctx.route(STUB, lambda r: r.fulfill(status=200, body='', content_type='text/css'))
    pg = ctx.new_page()
    CONTRAST = """(() => { const c = document.createElement('canvas').getContext('2d');
      const rgb = (v) => { c.fillStyle = '#000'; c.fillStyle = v; const h = c.fillStyle; if (h[0] === '#') return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
        return h.match(/[\\d.]+/g).slice(0, 3).map(Number); };
      const lum = (a) => { const f = (x) => { x /= 255; return x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }; return .2126 * f(a[0]) + .7152 * f(a[1]) + .0722 * f(a[2]); };
      const ratio = (a, b) => { const x = lum(rgb(a)), y = lum(rgb(b)); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
      const t = getComputedStyle(document.documentElement), v = (n) => t.getPropertyValue(n).trim();
      const backs = [v('--bg'), v('--surface')];
      return Math.min(...['--ink', '--ink-soft', '--green-text', '--amber', '--warn'].flatMap((n) => backs.map((b) => ratio(v(n), b)))); })()"""
    for subject in ['/math/integrals/', '/physics/midterm/']:
        for look in ['paper', 'classic']:
            for scheme in ['light', 'dark']:
                pg.emulate_media(color_scheme=scheme)
                pg.goto(BASE + subject)
                pg.evaluate(f"localStorage.setItem('cla1-midterm-review', JSON.stringify({{ look: '{look}' }}))")
                pg.reload()
                pg.wait_for_selector('.calc-fab')
                low = pg.evaluate(CONTRAST)
                check(f'appearance: {look} {scheme} ({subject}): small text reads at 4.5 to 1 or better', low >= 4.5, round(low, 2))
    ctx.close()
    # on a wide screen (an iPad held sideways): the side menu shows in every theme (a restored Classic rule once hid
    # it), Classic keeps the old sizes there (the practice cards' wide padding, the app bar's edge), and the browser's
    # bar colours follow a switch made on a page that opened in another theme
    ctx = b.new_context(viewport={'width': 1180, 'height': 820})
    ctx.route(STUB, lambda r: r.fulfill(status=200, body='', content_type='text/css'))
    pg = ctx.new_page()
    for look in ['glass', 'classic', 'paper']:
        for subject in ['/math/integrals/', '/physics/midterm/']:
            pg.goto(BASE + subject)
            pg.evaluate(f"localStorage.setItem('cla1-midterm-review', JSON.stringify({{ theme: 'light', look: '{look}' }}))")
            pg.goto(BASE + subject + '#practice')
            pg.reload()                                     # a new hash alone doesn't load the page again
            pg.wait_for_selector('#view-practice .prob')
            got = pg.evaluate("""(() => { const t = document.querySelector('#view-practice .toc'), p = getComputedStyle(document.querySelector('#view-practice .prob'));
              return [getComputedStyle(t).display, Math.round(t.getBoundingClientRect().width), t.querySelectorAll('a').length > 0, p.paddingLeft,
                getComputedStyle(document.querySelector('.appbar')).borderBottomWidth]; })()""")
            check(f'themes, wide screen: {look} ({subject}): the side menu shows, and the practice cards have their wide padding',
                  pg.evaluate("document.documentElement.dataset.look || 'glass'") == look
                  and got[:4] == ['block', 236, True, '20px'] and (look != 'classic' or got[4] == '1px'), got)
    pg.goto(BASE + '/math/integrals/')
    pg.evaluate("localStorage.setItem('cla1-midterm-review', JSON.stringify({ theme: 'light', look: 'paper' }))")
    pg.reload()
    pg.wait_for_selector('.calc-fab')
    metas = lambda: pg.evaluate("[...document.querySelectorAll('meta[name=\"theme-color\"]')].map((m) => m.content)")
    check('themes: a page that opened in Paper gives the browser Paper\'s bar colours', metas() == ['#F4F0E7', '#1E1D1B'], metas())
    pg.click('#theme-btn')
    pg.click('#appear [data-set="look"][data-val="glass"]')
    check('themes: switched to Glass there, the browser gets the page\'s own bar colours back', metas() == ['#ECF3EE', '#101713'], metas())
    pg.click('#appear [data-set="look"][data-val="classic"]')
    check('themes: and in Classic, white bars in light mode and the page\'s own in dark', metas() == ['#FFFFFF', '#101713'], metas())
    edges = pg.evaluate("""(() => { const e = document.querySelectorAll('.sb-edge'), f = document.querySelectorAll('.sb-foot');
      return [e.length, f.length, document.body.firstElementChild === e[0], f[0].nextElementSibling.classList.contains('tabbar'),
        getComputedStyle(e[0]).backgroundColor]; })()""")
    check('themes: after a switch the status-bar strips are fresh copies, in place, in the theme\'s colour', edges == [1, 1, True, True, 'rgb(255, 255, 255)'], edges)
    ctx.close()

    # ---- moving between pages: a link to another page of the site cross-fades to it (a view transition), and the
    # subject's badge glides between its places on the two pages; each name is on a page once, or the browser skips the
    # move. With reduced motion there is none, and a tab doesn't fade in. ----
    VT_NAMES = """(() => { const at = {}; document.querySelectorAll('.appbar *, main a *, #next *').forEach((e) => {
      const n = getComputedStyle(e).viewTransitionName; if (n && n !== 'none') (at[n] = at[n] || []).push(e.closest('[id]') ? e.closest('[id]').id : e.parentElement.className); });
      return at; })()"""
    SEEN_VT = "window.__vt = null; addEventListener('pagereveal', (e) => { window.__vt = Boolean(e.viewTransition); });"
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True)
    ctx.route(STUB, lambda r: r.fulfill(status=200, body='', content_type='text/css'))
    ctx.add_init_script(SEEN_VT)
    pg = ctx.new_page()
    pg.goto(BASE + '/')
    pg.wait_for_selector('#news li')
    can = pg.evaluate("'onpagereveal' in window && typeof CSSViewTransitionRule !== 'undefined'")  # this Chromium does cross-page transitions
    names = pg.evaluate(VT_NAMES)
    check('moves: the home page names each subject card\'s badge, once', names == {'badge-math': ['card-math'], 'badge-physics': ['card-physics']}, names)
    pg.evaluate("document.documentElement.classList.add('from-next')")
    names = pg.evaluate(VT_NAMES)
    hero = pg.evaluate("(document.querySelector('#next-exam') || { className: '' }).className")
    want = {'badge-math': ['next-exam']} if ' math' in hero else {'badge-physics': ['next-exam']} if ' physics' in hero else {}
    check('moves: after a tap inside the next-exam card, its badge is the one named', names == want, (names, hero))
    pg.evaluate("document.documentElement.classList.remove('from-next')")
    pg.click('a.subject[href="physics/"]')
    pg.wait_for_selector('.exams')
    names = pg.evaluate(VT_NAMES)
    check('moves: home → Physics picker cross-fades, and the picker names its badge and the Math switch', (not can or pg.evaluate('window.__vt') is True)
          and sorted(names) == ['badge-math', 'badge-physics'] and all(len(v) == 1 for v in names.values()), (can, pg.evaluate('window.__vt'), names))
    pg.click('a.exam[href="midterm/"]')
    pg.wait_for_selector('#view-summary .wex')
    pg.wait_for_load_state('load')
    names = pg.evaluate(VT_NAMES)
    check('moves: picker → exam page cross-fades too, with the same two names', (not can or pg.evaluate('window.__vt') is True)
          and sorted(names) == ['badge-math', 'badge-physics'] and all(len(v) == 1 for v in names.values()), (pg.evaluate('window.__vt'), names))
    pg.click('a.subj-btn')
    pg.wait_for_selector('.exams')
    check('moves: the switch to Math swaps the two badges: Math\'s is the app bar\'s there, Physics\' the switch button\'s', pg.url.endswith('/math/')
          and (not can or pg.evaluate('window.__vt') is True)
          and pg.evaluate("['.brand .badge', '.subj-btn svg'].map((s) => getComputedStyle(document.querySelector(s)).viewTransitionName)") == ['badge-math', 'badge-physics'])
    ctx.close()
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, reduced_motion='reduce')
    ctx.route(STUB, lambda r: r.fulfill(status=200, body='', content_type='text/css'))
    ctx.add_init_script(SEEN_VT)
    pg = ctx.new_page()
    pg.goto(BASE + '/math/')
    pg.wait_for_selector('.exams')
    pg.click('a.exam[href="integrals/"]')
    pg.wait_for_selector('#view-summary .unit')
    pg.wait_for_load_state('load')
    pg.click('#tab-practice')
    check('moves: with reduced motion pages open without a cross-fade and a tab without a fade', pg.evaluate('window.__vt') in (False, None)
          and pg.locator('#view-practice').is_visible() and not pg.evaluate("document.querySelector('.view.view-in')"), pg.evaluate('window.__vt'))
    ctx.close()

    # ---- the home page: progress and "Pick up where you left off" from the exam pages ----
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True)
    ctx.route(STUB, lambda r: r.fulfill(status=200, body='', content_type='text/css'))
    pg = ctx.new_page()
    pg.goto(BASE + '/physics/midterm/#practice')
    pg.wait_for_selector('#prob-1-1')
    for pid, mark in [('1-1', 'got'), ('1-2', 'got'), ('2-1', 'review')]:
        c = pg.locator(f'#prob-{pid}')
        c.locator('details.sol > summary').click()
        c.locator(f'.mbtn[data-mark="{mark}"]').click()
    pg.evaluate("document.getElementById('prob-4-7').scrollIntoView()")
    pg.wait_for_timeout(1000)
    pg.goto(BASE + '/')
    pg.wait_for_selector('#news li')
    phys = pg.locator('#exam-list .tl-row.physics').first
    check('home: the Physics midterm shows its Practice progress', '2 of 103 got it' in phys.inner_text() and '1 to review' in phys.inner_text(), phys.inner_text())
    check('home: a row under Subjects opens the Linear Algebra study app', pg.locator('#la-app-link').is_visible()
          and pg.locator('#la-app-link').get_attribute('href') == 'linear-algebra-app/' and 'Linear Algebra study app' in pg.locator('#la-app-link').inner_text())
    check('home: "Pick up where you left off" names the page, tab and problem', pg.locator('#resume').is_visible()
          and pg.locator('#resume-where').inner_text().startswith('Physics midterm · Practice · Chapter 4 · Q.7'), pg.locator('#resume-where').inner_text())
    pg.click('#resume')
    pg.wait_for_timeout(1800)
    top = pg.evaluate("Math.round(document.getElementById('prob-4-7').getBoundingClientRect().top - parseFloat(getComputedStyle(document.getElementById('prob-4-7')).scrollMarginTop))")
    check('home: it opens that page at that problem', pg.url.endswith('/physics/midterm/#practice') and abs(top) <= 8, (pg.url, top))
    # What's new on a later visit (a new browser tab: nothing is New any more): the two newest days show, the older ones
    # wait behind a button
    pg2 = ctx.new_page()
    pg2.goto(BASE + '/')
    pg2.wait_for_selector('#news li')
    n_days = pg2.locator('#news .n-day').count()
    # What's new draws the latest six entries, so they may span only two days (five came on 17 Nov): then there is
    # nothing older to wait behind the button
    latest = sorted(json.load(open(os.path.join(SITE, 'site.json'), encoding='utf-8'))['news'], key=lambda n: n['date'], reverse=True)[:6]
    want_days = len({n['date'] for n in latest})
    if want_days > 2:
        hidden = sum(pg2.locator('#news .n-day').nth(i).locator('details').count() for i in range(2, n_days))
        check('home: on a later visit What\'s new shows its two newest days, the older ones behind a button', pg2.locator('#news .new-pill').count() == 0
              and pg2.locator('#news .n-day:visible').count() == 2 and n_days == want_days and pg2.locator('#news-more').is_visible()
              and pg2.locator('#news-more').inner_text() == f'Show {hidden} older update' + ('' if hidden == 1 else 's'), pg2.locator('#news-more').inner_text())
        pg2.locator('#news-more').click()
        check('home: the button shows the older days and goes', pg2.locator('#news .n-day:visible').count() == n_days and pg2.locator('#news-more').is_hidden())
    else:
        check('home: on a later visit What\'s new shows its days (the latest six entries are from two), with no button for older ones',
              pg2.locator('#news .new-pill').count() == 0 and n_days == want_days and pg2.locator('#news .n-day:visible').count() == n_days
              and pg2.locator('#news-more').is_hidden(), (n_days, want_days))
    ctx.close()

    # ---- the home page keeps a copy of site.json on the device (study-site): a later visit draws the next exam, the
    # exam list and What's new from it before the page first shows, so nothing moves when the network's copy comes in,
    # and they are there even when site.json can't be fetched ----
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, service_workers='block')
    ctx.route(STUB, lambda r: r.fulfill(status=200, body='', content_type='text/css'))
    pg = ctx.new_page()
    pg.goto(BASE + '/')
    pg.wait_for_selector('#news li')
    site_text = open(os.path.join(REPO, 'site.json'), encoding='utf-8').read()
    check('home: it keeps a copy of site.json on the device', pg.evaluate("localStorage.getItem('study-site')") == site_text)
    exams_all = json.loads(site_text)['exams']
    rows = sum(1 for x in exams_all if x['date']) + (1 if any(not x['date'] for x in exams_all) else 0)
    coming = [x for x in exams_all if x['date'] and x['date'] >= str(today)]
    ctx.route('**/site.json', lambda r: r.fulfill(status=503, body=''))
    pg.reload(wait_until='domcontentloaded')
    state = pg.evaluate("[document.querySelectorAll('#next-exam').length, document.querySelectorAll('#exam-list .tl-row').length, document.querySelectorAll('#news details').length]")
    pg.wait_for_timeout(600)
    shift = pg.evaluate("""new Promise((r) => { new PerformanceObserver((l) => r(l.getEntries().reduce((a, e) => a + e.value, 0)))
      .observe({type: 'layout-shift', buffered: true}); setTimeout(() => r(0), 400); })""")
    check('home: a later visit draws its exams and What\'s new from that copy before the page shows, even with site.json out of reach, and nothing moves',
          state == [1 if coming else 0, rows, 6] and "Couldn't" not in pg.locator('#next').inner_text() and shift < 0.01, (state, shift))
    ctx.close()

    # ---- search results write formulas the way they look: Δx, v₀, x², lim(h → 0) ----
    idx = lambda page: json.loads(re.search(r'<script type="application/json" id="search-index">(.*?)</script>', open(os.path.join(REPO, page), encoding='utf-8').read(), re.S).group(1))
    phys_p = ' '.join(e['p'] for e in idx('physics/midterm/index.html'))
    math_p = ' '.join(e['p'] for e in idx('math/derivatives/index.html'))
    check('search: Physics results show Δx, v₀ and x², not TeX', all(t in phys_p for t in ['Δx', 'v₀', 'x²', 'μ']) and '\\' not in phys_p and '^(2)' not in phys_p)
    check('search: Math results show lim(h → 0) and xⁿ⁻¹', 'lim(h → 0)' in math_p and 'xⁿ⁻¹' in math_p and '\\' not in math_p)

    # ---- printing a mock: the paper (questions only, room to write) or with answers; the marks go after printing ----
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, color_scheme='dark')
    ctx.route(STUB, lambda r: r.fulfill(status=200, body='', content_type='text/css'))
    pg = ctx.new_page()
    pg.add_init_script("window.print = () => { window.__printed = (window.__printed || []).concat(document.documentElement.dataset.print); };")
    pg.goto(BASE + '/math/derivatives/#exams')
    pg.wait_for_selector('#m1 .print-btn')
    shown = lambda sel: pg.evaluate(f"[...document.querySelectorAll('{sel}')].filter((e) => getComputedStyle(e).display !== 'none' && e.getClientRects().length).length")
    pg.locator('#m1 .print-btn[data-print="paper"]').click()
    pg.emulate_media(media='print')
    check('print: Print paper prints the sheet on its own', pg.evaluate('window.__printed') == ['paper'] and shown('.appbar, .tabbar, #m2, #m3, .band') == 0 and shown('#m1 .rq') == 6)
    check('print: the paper has no answers, timer or buttons, and has a score line', shown('#m1 .reveal, #m1 .timer, #m1 .sheet-tools') == 0 and shown('#m1 .print-score') == 1)
    check('print: dark ink on white even in dark mode', pg.evaluate("getComputedStyle(document.body).color") == 'rgb(17, 17, 17)')
    pg.emulate_media(media='screen')
    pg.evaluate("window.dispatchEvent(new Event('afterprint'))")
    pg.mouse.click(5, 300)
    check('print: the marks go once the page is used again', pg.evaluate("!document.documentElement.dataset.print && !document.querySelector('.printing, .print-path')"))
    pg.locator('#m1 .print-btn[data-print="key"]').click()
    pg.emulate_media(media='print')
    check('print: Print with answers opens every answer, with all its steps', pg.locator('#m1 details.sol[open]').count() == 6
          and shown('#m1 .answer') == 6 and shown('#m1 .step-hidden') == pg.locator('#m1 .step-hidden').count() and shown('#m1 summary, #m1 .mkrow') == 0)
    pg.emulate_media(media='screen')
    pg.evaluate("window.dispatchEvent(new Event('afterprint'))")
    pg.mouse.click(5, 300)
    check('print: afterwards the answers close again', pg.locator('#m1 details.sol[open]').count() == 0)
    # the same two printouts for a Physics practice set
    pg.goto(BASE + '/physics/midterm/#quizzes')
    pg.wait_for_selector('#pa .print-btn')
    pg.evaluate('window.__printed = []')
    pg.locator('#pa .print-btn[data-print="paper"]').click()
    pg.emulate_media(media='print')
    check('print: a Physics practice set prints on its own', pg.evaluate('window.__printed') == ['paper']
          and shown('.appbar, .tabbar, #pb, #pc, #ex, .band') == 0 and shown('#pa .prq') == 11 and shown('#pa svg.pfig') >= 8)
    check('print: the Physics paper has no answers, timer or buttons', shown('#pa .reveal, #pa .timer, #pa .sheet-tools') == 0)
    pg.emulate_media(media='screen')
    pg.evaluate("window.dispatchEvent(new Event('afterprint'))")
    pg.mouse.click(5, 300)
    pg.locator('#pa .print-btn[data-print="key"]').click()
    pg.emulate_media(media='print')
    check('print: a Physics set with answers opens every answer, with all its steps', pg.locator('#pa details.sol[open]').count() == 11
          and shown('#pa .answer') == 11 and shown('#pa .step-hidden') == pg.locator('#pa .step-hidden').count() and shown('#pa summary') == 0)
    pg.emulate_media(media='screen')
    pg.evaluate("window.dispatchEvent(new Event('afterprint'))")
    pg.mouse.click(5, 300)
    check('print: afterwards the Physics answers close again', pg.locator('#pa details.sol[open]').count() == 0)
    # and a Physics mock midterm, with its score line
    pg.goto(BASE + '/physics/midterm/#exams')
    pg.wait_for_selector('#pm1 .print-btn')
    pg.evaluate('window.__printed = []')
    pg.locator('#pm1 .print-btn[data-print="paper"]').click()
    pg.emulate_media(media='print')
    check('print: a Physics mock prints on its own, with a score line and no answers', pg.evaluate('window.__printed') == ['paper']
          and shown('.appbar, .tabbar, #pm2, #pm3, #ex-upcoming, .band') == 0 and shown('#pm1 .rq') == 6
          and shown('#pm1 .print-score') == 1 and shown('#pm1 .reveal, #pm1 .timer, #pm1 .scorebar') == 0)
    pg.emulate_media(media='screen')
    pg.evaluate("window.dispatchEvent(new Event('afterprint'))")
    pg.mouse.click(5, 300)
    ctx.close()

    # ---- answer boxes (Calculus midterm 2's mocks; answers.js reads them, page.js marks them): Check marks a question
    # at once; Start timer starts an attempt, where Show answer gives way to the boxes, marked at Finish or when the time
    # is up, with every part marked right ticked ----
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True)
    ctx.route(STUB, lambda r: r.fulfill(status=200, body='', content_type='text/css'))
    pg = ctx.new_page()
    pg.clock.install()
    pg.goto(BASE + '/math/integrals/')
    pg.click('#tab-exams')
    pg.wait_for_selector('#im5 .ent')
    counts = {m: pg.locator(f'#{m} .ent-in').count() for m in ('im5', 'im6', 'im7', 'im4')}
    check('answers: every mock question has an answer panel, with a box for each result (64 in all)',
          pg.locator('#mocks .rq details.ent').count() == 24 and counts == {'im5': 14, 'im6': 14, 'im7': 14, 'im4': 22}
          and pg.locator('#mocks .t-done').count() == 4 and not pg.locator('#im5 .t-done').is_visible(), counts)
    q1 = pg.locator('#im5-q1')
    q1.locator('details.ent > summary').click()
    boxes = q1.locator('.ent-in')
    for i, v in enumerate(['-3', '0.5', '8/ln 3', '1/3 ln 4']):
        boxes.nth(i).fill(v)
    check('answers: the line under a box shows how it is read, fractions stacked', q1.locator('.ent-prev .fr').count() == 2
          and q1.locator('.ent-prev').nth(2).inner_text().replace('\n', ' ') == '8 ln(3)', q1.locator('.ent-prev').all_inner_texts())
    q1.locator('.ent-check').click()
    check('answers: Check marks a question at once (equal forms count), ticks its parts and adds them to the score',
          q1.locator('.ent-row.ok').count() == 4 and q1.locator('.ent-tally').inner_text() == '4 of 4 right'
          and pg.locator('#im5-q1 .mk[aria-pressed="true"]').count() == 4 and pg.locator('#im5 .score-val').inner_text() == '16')
    boxes.nth(3).fill('-2/3 ln 2')
    check('answers: a changed answer loses its mark', q1.locator('.ent-row.ok').count() == 3 and q1.locator('.ent-tally').inner_text() == '')
    q1.locator('.ent-check').click()
    check('answers: a wrong answer is unticked and gets a hint', 'Check the sign' in q1.locator('.ent-res').nth(3).inner_text()
          and pg.locator('#im5 .score-val').inner_text() == '12', q1.locator('.ent-res').nth(3).inner_text())
    # the keys a phone keyboard lacks; Enter goes to the next box
    boxes.nth(0).fill('')
    boxes.nth(0).focus()
    pg.locator('.ent-keys button[data-k="π"]').click()
    check('answers: a box being typed in has keys for π, √, ^, brackets and /; a tap types and keeps the box',
          pg.locator('.ent-keys button').all_inner_texts() == ['π', '√', '^', '(', ')', '/'] and boxes.nth(0).input_value() == 'π'
          and pg.evaluate("document.activeElement.id") == 'im5-q1-a1')
    pg.keyboard.press('Enter')
    check('answers: Enter goes on to the next box', pg.evaluate("document.activeElement.id") == 'im5-q1-a2')
    m4 = pg.locator('#im4-q1')
    pg.locator('.seg-btn[aria-controls="im4"]').click()
    m4.locator('details.ent > summary').click()
    m4.locator('.ent-in').nth(0).fill('2 + 5/2N + 1/(2N)^2')
    prev = m4.locator('.ent-prev').nth(0)
    check('answers: 5/2N is read as 5/(2N) and 1/(2N)^2 keeps its square at the bottom, as the preview shows',
          prev.locator('.fr').count() == 2 and prev.locator('.fr > span:last-child').nth(0).inner_text() == '2N'
          and prev.locator('.fr > span:last-child').nth(1).inner_text().replace('\n', '') == '(2N)2', prev.inner_html()[:200])
    q6 = pg.locator('#im4-q6')
    q6.locator('details.ent > summary').click()
    q6.locator('.ent-div').nth(1).click()
    check('answers: a part on convergence has a Diverges button, which types it', q6.locator('.ent-div').count() == 2
          and q6.locator('.ent-in').nth(2).input_value() == 'diverges' and q6.locator('.ent-div').nth(1).get_attribute('aria-pressed') == 'true')
    m4.locator('.ent-in').nth(0).fill('')
    q6.locator('.ent-in').nth(2).fill('')
    # a timed attempt: the answers of the earlier check go, Show answer hides, Finish marks
    pg.locator('.seg-btn[aria-controls="im5"]').click()
    pg.locator('#im5 .t-go').click()
    check('answers: Start timer starts an attempt: Show answer hides, the boxes wait for Finish, marked answers are cleared',
          pg.locator('#im5').evaluate("e => e.classList.contains('attempt')") and pg.locator('#im5 .t-done').is_visible()
          and not q1.locator('details.sol > summary').is_visible() and not q1.locator('.ent-check').is_visible()
          and q1.locator('.ent-wait').is_visible() and all(boxes.nth(i).input_value() == '' for i in range(4))
          and pg.locator('.calc-fab.off').count() == 1)
    q6 = pg.locator('#im5-q6')
    q6.locator('details.ent > summary').click()
    for i, v in enumerate(['F(0) = 1/2', 'nF(n-1)/2', 'n!/2^n+1']):
        q6.locator('.ent-in').nth(i).fill(v)
    pg.locator('#im5-q4 details.ent > summary').click()
    pg.locator('#im5-q4 .ent-in').fill('pi(e^2+1)/4')
    check('answers: nothing is marked during the attempt', pg.locator('#im5 .ent-row.ok, #im5 .ent-row.no').count() == 0)
    pg.locator('#im5 .t-done').click()
    check('answers: Finish marks every box, ticks the parts marked right (and unticks the rest), and brings back Show answer',
          not pg.locator('#im5').evaluate("e => e.classList.contains('attempt')") and q6.locator('.ent-row.ok').count() == 2
          and q6.locator('.ent-row.no').count() == 1 and q1.locator('.ent-row.none').count() == 4
          and pg.locator('#im5 .score-val').inner_text() == '26' and q1.locator('details.sol > summary').is_visible()
          and pg.locator('#im5 .timer.done').count() == 1 and pg.locator('.calc-fab.off').count() == 0, pg.locator('#im5 .score-val').inner_text())
    pg.reload()
    pg.click('#tab-exams')
    pg.wait_for_selector('#im5-q6 .ent', state='attached')
    check('answers: typed answers stay on the device', pg.locator('#im5-q6 .ent-in').nth(1).input_value() == 'nF(n-1)/2')
    pg.locator('#im5 .mk-clear').click()
    check('answers: Clear ticks and answers empties the boxes and the score', pg.locator('#im5 .score-val').inner_text() == '0'
          and pg.locator('#im5-q6 .ent-in').nth(1).input_value() == '' and pg.evaluate("!JSON.parse(localStorage.getItem('cla1-integrals-mock-scores:typed') || '{}').im5"))
    # the time running out ends the attempt like Finish
    pg.locator('#im6 .t-go').evaluate('e => e.scrollIntoView()')
    pg.locator('.seg-btn[aria-controls="im6"]').click()
    pg.locator('#im6 .t-go').click()
    pg.locator('#im6-q1 details.ent > summary').click()
    pg.locator('#im6-q1 .ent-in').nth(1).fill('2')
    pg.clock.run_for(60 * 60 * 1000 + 2000)
    check("answers: when the time is up the boxes are marked", pg.locator('#im6-q1 .ent-row.ok').count() == 1
          and not pg.locator('#im6').evaluate("e => e.classList.contains('attempt')") and pg.locator('#im6 .score-val').inner_text() == '4')
    pg.locator('#im6 .mk-clear').click()
    pg.evaluate("document.querySelectorAll('#mocks details').forEach((d) => { d.open = true; }); document.querySelectorAll('#mocks .sheet[hidden]').forEach((e) => { e.hidden = false; })")
    pg.set_viewport_size({'width': 360, 'height': 800})
    pg.wait_for_timeout(300)
    check('answers: no sideways scroll at 360 px with every answer panel open', overflow(pg) <= 0, overflow(pg))
    ctx.close()
    # the themes: Paper's smaller corners, Classic's square boxes
    for look, radius in [('paper', '8px'), ('classic', '0px')]:
        ctx = b.new_context(viewport={'width': 390, 'height': 844})
        ctx.route(STUB, lambda r: r.fulfill(status=200, body='', content_type='text/css'))
        ctx.add_init_script(f"localStorage.setItem('cla1-midterm-review', JSON.stringify({{ look: '{look}' }}))")
        pg = ctx.new_page()
        pg.goto(BASE + '/math/integrals/')
        pg.click('#tab-exams')
        pg.wait_for_selector('#im5 .ent')
        got = pg.locator('#im5-a1, #im5-q1-a1').first.evaluate('e => getComputedStyle(e).borderTopLeftRadius')
        check(f'answers: {look}: the boxes take the theme\'s corners', got == radius, got)
        ctx.close()

    # ---- a narrow phone with every answer and every sheet open: full-size math never pushes the page sideways ----
    ctx = b.new_context(viewport={'width': 360, 'height': 800})
    ctx.route(STUB, lambda r: r.fulfill(status=200, body='', content_type='text/css'))
    pg = ctx.new_page()
    pg.goto(BASE + '/math/derivatives/')
    pg.wait_for_selector('.calc-fab')
    wide = {}
    for v in ['summary', 'practice', 'formulas', 'quizzes', 'exams']:
        pg.click(f'#tab-{v}')
        pg.wait_for_timeout(200)
        pg.evaluate("document.querySelectorAll('details').forEach((d) => { d.open = true; })")
        pg.wait_for_timeout(300)  # answers opened from code are built on 'toggle'
        pg.evaluate("""() => {
          document.querySelectorAll('.sheet[hidden], .steps [hidden]').forEach((e) => { e.hidden = false; });
          document.querySelectorAll('.step-hidden').forEach((e) => e.classList.remove('step-hidden'));
        }""")
        wide[v] = overflow(pg)
    check('narrow phone: every answer is built once opened', pg.locator('script.lazy-sol').count() == 0
          and pg.locator('details.sol').count() == pg.locator('details.sol .answer').count(), pg.locator('script.lazy-sol').count())
    check('narrow phone: no sideways scroll with every answer open', all(x <= 0 for x in wide.values()), wide)
    check('summary: key formulas sit full size on their own line', pg.locator('#su-u2 .ideas .katex-display').count() >= 6
          and pg.locator('#su-u5 .ideas .katex-display').count() >= 3)
    ctx.close()

    # ---- countdowns with real dates (copy of the site) ----
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
    ctx.route(STUB, lambda r: r.fulfill(status=200, body='', content_type='text/css'))
    pg = ctx.new_page()
    pg.goto(BASE2 + '/')
    pg.wait_for_selector('#exam-list .tl-row')
    hero = pg.locator('#next-exam').inner_text()
    texts = pg.locator('#exam-list .tl-row').all_inner_texts()
    check('countdown: the next exam is the soonest (Tomorrow); the list has it first, then in 3 days and in 10 days', 'Tomorrow' in hero and 'Calculus midterm 2' in hero
          and 'Tomorrow' in texts[0] and 'Calculus midterm 2' in texts[0] and 'in 3 days' in texts[1] and 'in 10 days' in texts[2], (hero, texts))
    check('countdown: time shown with the day', '10:40' in texts[1], texts[1])
    check('countdown: the exams without a date share one row, and a past exam says Done at the end', 'No date yet' in texts[3] and 'Physics final' in texts[3]
          and 'Done' in texts[4] and 'Linear Algebra midterm' in texts[4] and len(texts) == 5, texts[3:])
    check('countdown: exams within a week are highlighted', pg.locator('#next-exam.soon').count() == 1 and pg.locator('#exam-list .tl-row.soon').count() == 2)
    check('countdown: the next exam links to its page, its Practice and its night-before sheet', pg.locator('#next-exam .nx-btns a').count() == 3
          and pg.locator('#next-exam a[href="math/integrals/"]').count() == 1 and pg.locator('#next-exam a[href$="#practice"]').count() == 1
          and pg.locator('#next-exam a[href$="#night"]').count() == 1)
    pg.screenshot(path=f'{SHOTS}/home-countdowns.png', full_page=True)
    pg.goto(BASE2 + '/math/')
    pg.wait_for_selector('.exams')
    lefts = pg.locator('.exam .e-left').all_inner_texts()
    check('countdown: the picker counts down to each exam: in 3 days, Tomorrow, Done, and nothing for an undated one', lefts == ['in 3 days', 'Tomorrow', 'Done', '']
          and pg.locator('.e-when.soon').count() == 2 and pg.locator('.e-when.past').count() == 1, lefts)
    pg.screenshot(path=f'{SHOTS}/picker-countdowns.png', full_page=True)
    # the next exam is one whose page holds only past exams so far (EXAMS_ONLY in index.html; the Calculus final, since
    # Linear Algebra got notes on 24 Nov 2026): its card opens that page's Exams, with no Practice progress and no
    # night-before sheet, while the Linear Algebra midterm's card has both like any page with notes (the home page reads
    # site.json itself, so a changed copy of it is enough here)
    def next_card(name):
        ctx2 = b.new_context(viewport={'width': 390, 'height': 844}, service_workers='block')
        ctx2.route(STUB, lambda r: r.fulfill(status=200, body='', content_type='text/css'))
        only = json.load(open(os.path.join(REPO, 'site.json')))
        for x in only['exams']:
            x.update(date=None, time=None)
        next(x for x in only['exams'] if x['name'] == name).update(date=str(today + datetime.timedelta(days=4)))
        ctx2.route(re.compile(r'.*/site\.json(\?.*)?$'), lambda r: r.fulfill(status=200, body=json.dumps(only), content_type='application/json'))
        pg2 = ctx2.new_page()
        pg2.goto(BASE + '/')
        pg2.wait_for_selector('#next-exam')
        return ctx2, pg2
    ctx2, pg2 = next_card('Calculus final')
    check('countdown: a next exam on a page with only past exams opens its Exams, with no Practice progress',
          'Calculus final' in pg2.locator('#next-exam').inner_text() and pg2.locator('#next-exam .nx-btns a').count() == 2
          and pg2.locator('#next-exam a[href="math/calculus-final/#exams"]').count() == 1 and pg2.locator('#next-exam .prog').count() == 0
          and pg2.locator('#next-exam a[href$="#practice"], #next-exam a[href$="#night"]').count() == 0, pg2.locator('#next-exam').inner_html()[:300])
    ctx2.close()
    ctx2, pg2 = next_card('Linear Algebra midterm')
    check('countdown: the Linear Algebra midterm, now with notes, links its Practice and night-before sheet',
          'Linear Algebra midterm' in pg2.locator('#next-exam').inner_text() and pg2.locator('#next-exam .nx-btns a').count() == 3
          and pg2.locator('#next-exam a[href="math/linear-algebra/#practice"]').count() == 1 and pg2.locator('#next-exam a[href="math/linear-algebra/#night"]').count() == 1,
          pg2.locator('#next-exam').inner_html()[:300])
    ctx2.close()
    pg.goto(BASE2 + '/physics/')
    pg.wait_for_selector('.exams')
    lefts = pg.locator('.exam .e-left').all_inner_texts()
    check('countdown: the Physics picker counts down to the midterm', lefts[0] == 'in 10 days' and 'Date to be announced' in pg.locator('#exam-final').inner_text(), lefts)
    pg.goto(BASE2 + '/physics/midterm/#exams')
    pg.wait_for_selector('#view-exams .up-item')
    pg.wait_for_timeout(200)
    lefts = pg.locator('#view-exams .up-left').all_inner_texts()
    check('countdown: the Physics Exams tab lists its two exams, the midterm first', lefts == ['in 10 days', ''], lefts)
    pg.goto(BASE2 + '/math/derivatives/#exams')
    pg.wait_for_selector('#view-exams .up-item')
    pg.wait_for_timeout(200)
    lefts = pg.locator('#view-exams .up-left').all_inner_texts()
    check('countdown: Exams tab sorts them the same way: soonest first, undated, then done', lefts == ['Tomorrow', 'in 3 days', '', '', 'Done'], lefts)
    pg.screenshot(path=f'{SHOTS}/exams-countdowns.png')
    ctx.close()

    # ---- dark mode look ----
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, color_scheme='dark', device_scale_factor=2)
    ctx.route(STUB, lambda r: r.fulfill(status=200, body='', content_type='text/css'))
    pg = ctx.new_page()
    pg.goto(BASE + '/math/derivatives/#exams')
    pg.wait_for_selector('#m1')
    pg.screenshot(path=f'{SHOTS}/dark-exams.png')
    pg.click('#tab-summary')
    pg.locator('#gx-concavity').scroll_into_view_if_needed()
    pg.wait_for_timeout(300)
    pg.screenshot(path=f'{SHOTS}/dark-graph.png')
    ctx.close()

    # ---- offline: load once, then the network goes away ----
    ctx = b.new_context(viewport={'width': 390, 'height': 844})
    ctx.route(STUB, lambda r: r.fulfill(status=200, body='', content_type='text/css'))
    pg = ctx.new_page()
    pg.goto(BASE + '/')
    pg.wait_for_function("navigator.serviceWorker && navigator.serviceWorker.controller !== undefined")
    pg.evaluate("navigator.serviceWorker.ready")
    pg.wait_for_timeout(1500)
    saved = pg.evaluate("""async () => {
      const want = ['./', './math/', './math/derivatives/', './math/integrals/', './physics/', './physics/midterm/', './physics/final/', 'site.json', 'src/shared/totop.css',
        'src/shared/totop.js', 'math/assets/math.css', 'math/assets/math.js', 'physics/assets/physics.css', 'physics/assets/physics.js',
        'math/assets/fonts/KaTeX_Main-Regular.woff2'].map((u) => new URL(u, location.href).href);
      for (const name of await caches.keys()) {
        const c = await caches.open(name);
        if ((await Promise.all(want.map((u) => c.match(u)))).every(Boolean)) return true;
      }
      return false;
    }""")
    check('offline: pages and the shared files are saved on the first visit', saved)
    pg.reload()  # now controlled by the service worker
    pg.wait_for_timeout(800)
    controlled = pg.evaluate("Boolean(navigator.serviceWorker.controller)")
    check('offline: the service worker takes over', controlled)
    # the page gets the network's answer as it arrives, and the copy is saved alongside: a file the first visit didn't
    # save is in the cache a moment after it was fetched, the same as what the page got
    got = pg.evaluate("""async () => { const t = await (await fetch('README.md')).text(), url = new URL('README.md', location.href).href;
      for (let i = 0; i < 30; i++) { const hit = await caches.match(url); if (hit) return [t.length > 100, (await hit.text()) === t];
        await new Promise((ok) => setTimeout(ok, 100)); }
      return [t.length > 100, false]; }""")
    check('offline: a file fetched online is saved for offline use alongside the answer', got == [True, True], got)
    ctx.set_offline(True)
    # Calculus midterm 1 was never opened online here: its page, style, script and fonts come from what the first visit saved
    pg.goto(BASE + '/math/derivatives/#exams')
    pg.wait_for_selector('#m1 .rq')
    pg.wait_for_timeout(300)
    check('offline: Calculus midterm 1 opens with no network, styled, with its script and math fonts', pg.locator('#m1 .rq').count() == 6
          and pg.evaluate("getComputedStyle(document.querySelector('.appbar')).position") == 'sticky'
          and pg.evaluate("document.fonts.check('16px KaTeX_Main')") and pg.locator('.calc-fab').count() == 1)
    pg.goto(BASE + '/math/')
    pg.wait_for_selector('.exams')
    check('offline: the exam picker opens with no network', pg.locator('.exam').count() == 4)
    # Calculus midterm 2 was never opened online here either
    pg.goto(BASE + '/math/integrals/')
    pg.wait_for_selector('#view-summary .unit')
    check('offline: Calculus midterm 2 opens with no network, styled', pg.locator('#su-u1 .ideas li').count() >= 8
          and pg.evaluate("getComputedStyle(document.querySelector('.appbar')).position") == 'sticky')
    # the Physics midterm was never opened online either
    pg.goto(BASE + '/physics/midterm/')
    pg.wait_for_selector('#view-summary .wex')
    pg.wait_for_timeout(300)
    check('offline: the Physics midterm opens with no network, styled, with its script and math fonts', pg.locator('#view-summary .wex').count() == 36
          and pg.evaluate("getComputedStyle(document.querySelector('.appbar')).position") == 'sticky'
          and pg.evaluate("document.fonts.check('16px KaTeX_Main')") and pg.locator('.calc-fab').count() == 1)
    pg.click('#tab-quizzes')
    pg.wait_for_selector('#pa .prq')
    check('offline: its Quizzes tab builds too', pg.locator('#sets .prq').count() == 33)
    pg.goto(BASE + '/physics/')
    pg.wait_for_selector('.exams')
    check('offline: the Physics picker opens with no network', pg.locator('.exam').count() == 2)
    pg.goto(BASE + '/')
    pg.wait_for_selector('#news li', timeout=5000)
    n_dated = sum(1 for x in json.load(open(os.path.join(REPO, 'site.json')))['exams'] if x['date'])
    check('offline: the home page opens with its exam list and news', pg.locator('#exam-list .tl-row').count() == n_dated + 1
          and pg.locator('#news details').count() == 6)
    check('offline: the home page keeps its back-to-top button', pg.evaluate("(() => { const b = document.querySelector('.totop'); return Boolean(b) && getComputedStyle(b).position === 'fixed'; })()"))
    ctx.set_offline(False)
    ctx.close()

    # The status-bar strip: iOS and iPadOS 26+ blur the page under the Home Screen app's status bar unless a fixed,
    # full-width box more than 10 px tall sits at the top edge. Every page starts with one (.sb-edge) that paints nothing
    # and has the colour of the bar at the top (the app bar, or on wide exam pages the tab bar once that has stuck):
    # the bars are glass, so the strip has their colour without the see-through part.
    EDGE = """(() => { const e = document.body.firstElementChild, c = getComputedStyle(e), r = e.getBoundingClientRect();
      return { cls: e.className, pos: c.position, top: r.top, w: r.width, vw: document.documentElement.clientWidth, h: r.height,
        z: c.zIndex, pe: c.pointerEvents, bg: c.backgroundColor, clip: c.backgroundClip || c.webkitBackgroundClip }; })()"""
    bg_of = "s => getComputedStyle(document.querySelector(s)).backgroundColor"
    rgb = lambda colour: [round(float(v)) for v in re.findall(r'[\d.]+', colour)[:3]]  # without the alpha of a glass bar
    for label, vp in (('iPad', {'width': 1180, 'height': 820}), ('phone', {'width': 390, 'height': 844})):
        ctx = b.new_context(viewport=vp)
        ctx.route(STUB, lambda r: r.fulfill(status=200, body='', content_type='text/css'))
        pg = ctx.new_page()
        for path in ('/', '/404.html', '/math/', '/physics/', '/math/derivatives/', '/math/integrals/', '/physics/midterm/', '/physics/final/'):
            pg.goto(BASE + path)
            pg.wait_for_load_state('load')
            e = pg.evaluate(EDGE)
            check(f'{label} {path}: starts with the status-bar strip: fixed, full width, 12 px, topmost, tap-through, a colour that paints nothing',
                  e['cls'] == 'sb-edge' and e['pos'] == 'fixed' and e['top'] == 0 and abs(e['w'] - e['vw']) < 1 and e['h'] == 12
                  and e['z'] == '2147483647' and e['pe'] == 'none' and e['bg'].startswith('rgb(') and e['clip'] == 'text', e)
            if path.count('/') == 3:  # an exam page
                pg.evaluate("window.scrollTo(0, 300)")
                pg.wait_for_timeout(250)
                area = {'x': 0, 'y': 0, 'width': vp['width'], 'height': 30}
                shown = pg.screenshot(clip=area, animations='disabled')
                pg.evaluate("document.querySelector('.sb-edge').style.display = 'none'")
                gone = pg.screenshot(clip=area, animations='disabled')
                pg.evaluate("document.querySelector('.sb-edge').style.display = ''")
                check(f'{label} {path}: the strip changes nothing on screen', shown == gone)
                pg.evaluate("window.scrollTo(0, 900)")
                pg.wait_for_timeout(250)
                bar = '.tabbar' if label == 'iPad' else '.appbar'
                check(f'{label} {path}: scrolled, the strip has the colour of the bar at the top ({bar[1:]})', rgb(pg.evaluate(EDGE)['bg']) == rgb(pg.evaluate(bg_of, bar)),
                      (pg.evaluate(EDGE)['bg'], pg.evaluate(bg_of, bar)))
                pg.evaluate("window.scrollTo(0, 0)")
                pg.wait_for_timeout(250)
                check(f'{label} {path}: at the top it has the app bar colour', rgb(pg.evaluate(EDGE)['bg']) == rgb(pg.evaluate(bg_of, '.appbar')))
                # The bottom edge: Safari on iOS 26 draws the page under its address bar but ends fixed boxes above it,
                # so on phones a twin strip sits on the bottom edge (Safari fills the area under its bar with its colour)
                # and the fade under the floating tab bar goes on, solid, below the edge.
                FOOT = """(() => { const e = document.querySelector('.sb-foot'), c = getComputedStyle(e), r = e.getBoundingClientRect(),
                  m = getComputedStyle(document.querySelector('.tabbar + main'), '::after');
                  return { disp: c.display, pos: c.position, bottom: r.bottom, vh: innerHeight, w: r.width, vw: document.documentElement.clientWidth, h: r.height,
                    z: c.zIndex, pe: c.pointerEvents, bg: c.backgroundColor, clip: c.backgroundClip || c.webkitBackgroundClip,
                    next: e.nextElementSibling ? e.nextElementSibling.className : '', fade: m.bottom, fadeDisp: m.display }; })()"""
                f = pg.evaluate(FOOT)
                if label == 'phone':
                    check(f"{label} {path}: the bottom-edge strip before the tab bar: fixed, full width, 12 px, topmost, tap-through, the bars' colour, painting nothing",
                          f['disp'] != 'none' and f['pos'] == 'fixed' and f['bottom'] == f['vh'] and abs(f['w'] - f['vw']) < 1 and f['h'] == 12
                          and f['z'] == '2147483647' and f['pe'] == 'none' and f['clip'] == 'text' and rgb(f['bg']) == rgb(pg.evaluate(bg_of, '.appbar'))
                          and f['next'].split()[0] == 'tabbar', f)
                    check(f"{label} {path}: the fade under the tab bar goes on 200 px below the bottom edge", f['fade'] == '-200px', f)
                    area = {'x': 0, 'y': vp['height'] - 120, 'width': vp['width'], 'height': 120}
                    shown = pg.screenshot(clip=area, animations='disabled')
                    pg.evaluate("document.querySelector('.sb-foot').style.display = 'none'")
                    gone = pg.screenshot(clip=area, animations='disabled')
                    pg.evaluate("document.querySelector('.sb-foot').style.display = ''")
                    check(f'{label} {path}: the bottom strip changes nothing on screen', shown == gone)
                else:
                    check(f'{label} {path}: no bottom strip or fade on wide screens (the tab bar is at the top)', f['disp'] == 'none' and f['fadeDisp'] == 'none', f)
        ctx.close()
    b.close()
srv.shutdown()
srv2.shutdown()
shutil.rmtree(SITE if '--shots' in sys.argv else SCRATCH, ignore_errors=True)
print(f'\n{len(fails)} failed' if fails else '\nall feature checks passed')
sys.exit(1 if fails else 0)
