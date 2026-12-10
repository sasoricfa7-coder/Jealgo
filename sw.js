const CACHE = 'jealgo-v5';
const CORE = ['./', 'index.html', 'manifest.json', 'profil.png',
  'modules/algo.js', 'modules/python.js', 'modules/c.js', 'modules/texte.js',
  'modules/evana.js', 'evana/evana.json'];
const GROS = ['pyodide/pyodide.mjs', 'pyodide/pyodide.asm.mjs', 'pyodide/pyodide.asm.wasm',
  'pyodide/python_stdlib.zip', 'pyodide/pyodide-lock.json'];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    for (const f of [...CORE, ...GROS]) { await c.add(f).catch(() => {}); }
    self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  if (r.url.includes('/pyodide/')) {
    e.respondWith(caches.match(r).then(h => h || fetch(r).then(n => {
      const cp = n.clone(); caches.open(CACHE).then(c => c.put(r, cp)); return n;
    })));
    return;
  }
  e.respondWith(fetch(r).then(n => {
    const cp = n.clone(); caches.open(CACHE).then(c => c.put(r, cp)); return n;
  }).catch(() => caches.match(r)));
});
