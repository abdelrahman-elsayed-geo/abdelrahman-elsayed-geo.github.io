'use strict';
const V = 'sanad-v21';
const SHELL = [
  './', 'index.html', 'app.css', 'app.js', 'manifest.webmanifest',
  'icon.svg', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png',
  'fonts/amiri.woff2', 'fonts/plex-r.woff2', 'fonts/plex-sb.woff2',
  'data/library.json',
  'tts/player.js', 'tts/remote.js', 'tts/voices.js', 'tts/worker.js', 'tts/nutuq.js', 'tts/prep.js',
  'tts/kareem-engine.js', 'tts/bayan-engine.js', 'tts/bayan-manifest.json'
];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(V);
    await Promise.all(SHELL.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => {})));
    self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== V).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

const SHELL_SET = new Set(['', 'index.html', 'app.js', 'app.css', 'manifest.webmanifest', 'sw.js']);
function relPath(url) {
  const base = new URL(self.registration.scope).pathname;
  return url.pathname.startsWith(base) ? url.pathname.slice(base.length) : null;
}
function isShell(url) {
  const rel = relPath(url);
  return rel !== null && SHELL_SET.has(rel);
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  /* the voice downloader resumes with Range requests and keeps its own partial copies: a 206 stored under the
     plain URL would later be handed back as if it were the whole file, so range requests never touch this cache */
  if (req.headers.get('range')) return;
  if (url.origin !== location.origin) {
    /* the on-device voice: model weights from Hugging Face and onnxruntime from jsDelivr.
       Downloaded once on demand, then kept here so the voice works offline. Never precached. */
    const voiceHost = /(^|\.)huggingface\.co$/.test(url.hostname) || /(^|\.)jsdelivr\.net$/.test(url.hostname);
    if (!voiceHost) return;
    /* the voice downloader resumes with Range requests and keeps its own partial copies; a 206 stored under
       the plain URL would later be handed back as if it were the whole file, so those never touch this cache */
    if (req.headers.get('range')) return;
    /* كتب المكتبة لها مخزنها الخاص في الصفحة (sanad-lib-v1)؛ لا نخزّنها مرتين */
    if (/\/datasets\/sanad-library\//.test(url.pathname)) return;
    e.respondWith((async () => {
      const hit = await caches.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res && res.status === 200 && (res.type === 'cors' || res.type === 'basic')) {
        const c = await caches.open(V);
        c.put(req, res.clone()).catch(() => {});
      }
      return res;
    })());
    return;
  }

  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      try {
        const fresh = await fetch(req);
        const c = await caches.open(V); c.put('index.html', fresh.clone());
        return fresh;
      } catch (err) {
        return (await caches.match('index.html')) || (await caches.match('./')) || Response.error();
      }
    })());
    return;
  }

  if (isShell(url)) {
    /* app shell: network-first, cache as offline fallback, so one reload after a deploy gets the new build */
    e.respondWith((async () => {
      try {
        const fresh = await fetch(req);
        if (fresh && fresh.ok && fresh.type === 'basic') {
          const c = await caches.open(V); c.put(req, fresh.clone());
        }
        return fresh;
      } catch (err) {
        const hit = await caches.match(req, { ignoreSearch: true });
        return hit || (await caches.match('index.html')) || Response.error();
      }
    })());
    return;
  }

  /* everything else (data, fonts, icons): cache-first, fill the cache on first fetch */
  e.respondWith((async () => {
    const hit = await caches.match(req, { ignoreSearch: true });
    if (hit) return hit;
    try {
      const res = await fetch(req);
      if (res && res.ok && res.type === 'basic') {
        const c = await caches.open(V); c.put(req, res.clone());
      }
      return res;
    } catch (err) {
      return hit || Response.error();
    }
  })());
});
