// The study app without a connection, only for a device that asked for it. The page registers this worker when "Save on this device" is
// pressed on its home screen, and takes the worker and the copy away again when "Remove" is. Nothing of the app is kept on any other
// device: the study site's own worker (../sw.js) leaves the app's pages alone.
// What is saved: the page itself (its styles and everything it knows are in it), the study site's list of exam dates, and KaTeX. The
// page names KaTeX's files on the CDN; ./katex/ holds the same files, and this worker answers for them.
// - The page and the list: from the network first, so a change shows as soon as there is a connection, and the copy is renewed with
//   what came. The copy stands in when the network is down, or sends nothing back within TIMEOUT.
// - KaTeX: from the copy. Its version is in its address, so its files never change.
// Change CACHE when the list below changes: the device then saves the new list and drops the old copy.
const CACHE = 'la-app-v1', TIMEOUT = 3500;
const CDN = 'https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/';
const KATEX = ['katex.min.css', 'katex.min.js', 'contrib/auto-render.min.js', ...['AMS-Regular', 'Main-Bold', 'Main-BoldItalic', 'Main-Italic', 'Main-Regular',
  'Math-BoldItalic', 'Math-Italic', 'Size1-Regular', 'Size2-Regular', 'Size3-Regular', 'Size4-Regular', 'Typewriter-Regular'].map((f) => 'fonts/KaTeX_' + f + '.woff2')];
const PAGE = new URL('./', self.location).href, SITE = new URL('../site.json', self.location).href, OWN = new URL('./katex/', self.location).href;

self.addEventListener('install', (e) => { // all of it, or the save has failed; straight from the network, not from what the browser may still hold
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll([PAGE, SITE, ...KATEX.map((f) => OWN + f)].map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('la-app-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

const kept = async (url) => ((await caches.has(CACHE)) ? (await caches.open(CACHE)).match(url) : undefined); // never makes a cache: once the copy is removed it stays removed
// From the network, saved alongside; from the copy when the network is down or slow. Gives [the answer, the saving]
function fresh(req, url) {
  const net = fetch(req);
  const saving = net.then(async (res) => { if (!res.ok || res.redirected) return; const copy = res.clone(); if (await caches.has(CACHE)) await (await caches.open(CACHE)).put(url, copy); }).catch(() => { /* no network, or no room: the copy stays as it was */ });
  const slow = new Promise((_, no) => setTimeout(() => no(new Error('slow')), TIMEOUT));
  return [Promise.race([net, slow]).catch(async () => (await kept(url)) || net), saving];
}
// One of KaTeX's files, by its name on the CDN: the copy under the address that was asked for, so that what it names (the fonts) is asked for there too
async function katex(req, file) {
  const hit = await kept(OWN + file);
  return hit ? new Response(await hit.blob(), { headers: { 'content-type': hit.headers.get('content-type') || 'application/octet-stream', 'access-control-allow-origin': '*' } }) : fetch(req);
}

self.addEventListener('fetch', (e) => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = req.url.split(/[?#]/)[0];
  if (url.startsWith(CDN) && KATEX.includes(url.slice(CDN.length))) { e.respondWith(katex(req, url.slice(CDN.length))); return; }
  const key = url === SITE ? SITE : url === PAGE || url === PAGE + 'index.html' ? PAGE : ''; if (!key) return;
  const [answer, saving] = fresh(req, key); e.respondWith(answer); e.waitUntil(saving);
});
