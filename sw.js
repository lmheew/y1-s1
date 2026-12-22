// Offline copy of the study site. Pages and data (HTML, JSON): network first, so changes show as soon as you're
// online, with the saved copy when the network is down or slow. Files named with a version (math.css?v=…,
// locked.json?v=…): saved copy first, since a new version comes with a new name. Images and fonts: saved copy first.
// Whatever comes from the network goes to the page as soon as it starts to arrive; the copy is saved alongside (the
// worker stays up for that, waitUntil), so the page never waits for a whole file to be saved first.
// Bump CACHE when the list below changes, or when every page changes at once (a new look), so a device swaps its
// whole saved copy in one go; old caches are deleted on activate.
// The Linear Algebra study app isn't kept by this worker: a device saves it only if asked to, on the app's home screen, with a worker and a
// cache of its own (linear-algebra-app/sw.js, 'la-app-…'), which this one never touches.
const CACHE = 'study-notes-v12';
const FONTS = 'study-notes-fonts';
const KATEX = ['AMS-Regular', 'Main-Bold', 'Main-BoldItalic', 'Main-Italic', 'Main-Regular', 'Math-BoldItalic', 'Math-Italic',
  'Size1-Regular', 'Size2-Regular', 'Size3-Regular', 'Size4-Regular'].map((f) => `./math/assets/fonts/KaTeX_${f}.woff2`);
const CORE = ['./', './math/', './math/derivatives/', './math/integrals/', './math/linear-algebra/', './math/calculus-final/', './physics/', './physics/midterm/', './physics/final/', './site.json', './manifest.webmanifest',
  './apple-touch-icon.png', './icon-192.png', './favicon.png', './logo.png', // the app icon, the home page's tab icon and logo
  './favicon-math.svg', './favicon-physics.svg', // each subject's tab icon: its badge
  './src/shared/totop.css', './src/shared/totop.js', // the home page and the exam pickers link these; exam pages have them in their script
  './math/assets/math.css', './math/assets/math.js', // what every Math exam page shares (the pages ask for them by version)
  './physics/assets/physics.css', './physics/assets/physics.js', ...KATEX]; // the same for Physics, which uses Math's KaTeX fonts
const TIMEOUT = 3500;
const APP = new URL('./linear-algebra-app/', self.location).pathname;
// The study app without a connection, on a device that hasn't saved it: a short note in place of the browser's error page
const NO_APP = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light dark"><title>No connection · Study app</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;font:16px/1.6 system-ui,sans-serif;background:#F8F9FD;color:#52525B}main{max-width:26rem;padding:1.5rem}h1{margin:0 0 .5rem;font-size:1.5rem;line-height:1.25;letter-spacing:-.02em;color:#18181B}a{color:#2E4AD1;font-weight:600}@media(prefers-color-scheme:dark){body{background:#090D16;color:#A1A1AA}h1{color:#F4F4F5}a{color:#7EB7FF}}</style></head>
<body><main><h1>The study app needs a connection here</h1><p>It isn’t saved on this device. To use it without internet, open it once online and press <strong>Save on this device</strong> at the end of its home screen.</p><p><a href="../">← Study Notes home</a></p></main></body></html>`;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('study-notes-') && k !== CACHE && k !== FONTS).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

function withTimeout(promise, ms) {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('timeout')), ms);
    promise.then((v) => { clearTimeout(t); resolve(v); }, (err) => { clearTimeout(t); reject(err); });
  });
}
// Each way of answering gives [the answer for the page, the saving of a copy]. The copy is taken (res.clone()) before
// the answer goes to the page, which then reads it while it arrives.
// Pages and data: the saved copy stands in when the network is down, or sends nothing back within TIMEOUT.
function networkFirst(req) {
  const net = fetch(req);
  const saving = net.then((res) => {
    if (!res || !res.ok) return undefined;
    const copy = res.clone();
    return caches.open(CACHE).then((c) => c.put(req, copy));
  }).catch(() => { /* offline, or the copy couldn't be saved */ });
  const answer = withTimeout(net, TIMEOUT).catch(async () => {
    const cache = await caches.open(CACHE);
    const hit = (await cache.match(req)) || (await cache.match(req, { ignoreSearch: true }));
    if (hit) return hit;
    if (req.mode === 'navigate') {
      const home = await cache.match('./');
      if (home) return home;
    }
    return net; // nothing saved: wait for the network after all
  });
  return [answer, saving];
}
// a file named with its version (?v=…): the saved copy is that exact file. Only the newest version of each is kept,
// beside the plain copy saved at install, which stands in offline when a page asks for a version not saved yet.
function versioned(req) {
  const hit = caches.open(CACHE).then((c) => c.match(req));
  const net = hit.then((h) => (h ? null : fetch(req)));
  const saving = net.then((res) => {
    if (!res || !res.ok) return undefined;
    const copy = res.clone();
    return caches.open(CACHE).then(async (cache) => {
      const url = new URL(req.url);
      for (const k of await cache.keys()) {
        const u = new URL(k.url);
        if (u.pathname === url.pathname && u.search && u.search !== url.search) await cache.delete(k);
      }
      await cache.put(req, copy);
    });
  }).catch(() => { /* offline, or the copy couldn't be saved */ });
  const answer = Promise.all([hit, net]).then(([h, res]) => h || res).catch(async (err) => {
    const saved = await (await caches.open(CACHE)).matchAll(req, { ignoreSearch: true });
    if (saved.length) return saved[saved.length - 1];
    throw err;
  });
  return [answer, saving];
}
function cacheFirst(req, name = CACHE) {
  const hit = caches.open(name).then((c) => c.match(req));
  const net = hit.then((h) => (h ? null : fetch(req)));
  const saving = net.then((res) => {
    if (!res || !(res.ok || res.type === 'opaque')) return undefined;
    const copy = res.clone();
    return caches.open(name).then((c) => c.put(req, copy));
  }).catch(() => { /* offline, or the copy couldn't be saved */ });
  return [Promise.all([hit, net]).then(([h, res]) => h || res), saving];
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === self.location.origin && url.pathname.startsWith(APP)) { // the study app: nothing of it is saved here
    if (req.mode === 'navigate') e.respondWith(fetch(req).catch(() => new Response(NO_APP, { headers: { 'content-type': 'text/html; charset=utf-8' } })));
    return;
  }
  let way = null;
  if (url.origin === self.location.origin) {
    if (url.searchParams.has('v')) way = versioned(req);
    else if (/\.(png|svg|jpg|webp|woff2?)$/.test(url.pathname)) way = cacheFirst(req);
    else way = networkFirst(req);
  } else if (/^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
    way = cacheFirst(req, FONTS);
  }
  if (!way) return;
  const [answer, saving] = way;
  e.respondWith(answer);
  e.waitUntil(saving);
});
