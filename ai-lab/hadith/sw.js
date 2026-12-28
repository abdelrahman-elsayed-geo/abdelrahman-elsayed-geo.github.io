/* مدارات الحديث - service worker */
const VERSION = 'hadith-v3';
const SHELL = [
  'play.html',
  'app.css', 'app.js', 'graph.js', 'galaxy.js', 'terms.js', 'variants.js', 'compare.js',
  'fonts/readex-ar.woff2', 'fonts/readex-la.woff2', 'fonts/scheherazade-new.woff2',
  'net.jpg', 'manifest.webmanifest',
  'icon-192.png', 'icon-512.png', 'icon-maskable-192.png', 'icon-maskable-512.png',
  'apple-touch-icon.png', 'favicon.ico', 'favicon-32.png', 'favicon-16.png',
  '/ai-lab/feedback.js',
  'data/meta.json', 'data/narrators.json', 'data/net.json', 'data/edges.json',
  'data/grades.json', 'data/lessons.json', 'data/quiz.json', 'data/cmp-736.json'
];
const SHELL_URL = new URL('play.html', self.location).href;
const CORE = new Set(SHELL.map((p) => new URL(p, self.location).href));
const DATA = new Set(['meta.json', 'narrators.json', 'net.json', 'edges.json', 'grades.json', 'lessons.json', 'quiz.json', 'cmp-736.json'].map((p) => new URL('data/' + p, self.location).href));

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(VERSION);
    await Promise.all(SHELL.map((u) => c.add(new Request(new URL(u, self.location).href, { cache: 'reload' })).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

const isData = (url) => /\/data\/(?:[a-z]+_)?[a-z0-9_\/.-]+\.json$/.test(url.pathname);

async function put(cache, req, res) {
  if (res && (res.ok || res.type === 'opaque')) { try { await cache.put(req, res.clone()); } catch (e) { } }
  return res;
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // analytics beacon: the mirror has no backend, answer locally
  if (url.pathname === '/api/ai-lab/hadith/visit') { e.respondWith(new Response(null, { status: 204 })); return; }
  if (req.method !== 'GET') return;

  // navigations: serve the shell instantly, refresh in the background
  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      const cache = await caches.open(VERSION);
      const hit = await cache.match(SHELL_URL);
      if (hit) {
        fetch(req).then((r) => { if (r && r.ok) cache.put(req, r.clone()); }).catch(() => { });
        return hit;
      }
      try { return await fetch(req); } catch (err) { return (await cache.match(SHELL_URL)) || Response.error(); }
    })());
    return;
  }

  const key = url.href.split('?')[0];
  e.respondWith((async () => {
    const cache = await caches.open(VERSION);
    const hit = await cache.match(key);
    if (hit) {
      if (CORE.has(key) || isData(url)) fetch(key).then((r) => put(cache, key, r)).catch(() => { });
      return hit;
    }
    try {
      const res = await fetch(req);
      if (res && res.ok) await put(cache, key, res);
      return res;
    } catch (err) {
      const fallback = await cache.match(key);
      if (fallback) return fallback;
      if (isData(url)) return new Response('{}', { status: 503, headers: { 'Content-Type': 'application/json' } });
      throw err;
    }
  })());
});

self.addEventListener('message', (e) => {
  const d = e.data || {};
  if (d.type !== 'warm' || !Array.isArray(d.urls)) return;
  e.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    const queue = d.urls.map((u) => new URL(u, self.location).href);
    let i = 0;
    const worker = async () => {
      while (i < queue.length) {
        const u = queue[i++];
        if (await cache.match(u)) continue;
        try {
          const res = await fetch(u, { cache: 'default' });
          if (res && res.ok) await cache.put(u, res);
        } catch (err) { return; }
      }
    };
    await Promise.all([worker(), worker(), worker()]);
  })());
});
