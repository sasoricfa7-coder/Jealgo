// SPDX-License-Identifier: AGPL-3.0-or-later
// JeAlgo — Copyright (C) 2026 Sasori
// Logiciel libre : redistribuable et modifiable selon la GNU Affero General
// Public License version 3, ou (à votre choix) toute version ultérieure. Voir LICENSE.

const CACHE = 'jealgo-v14';

const CORE = [
  './', 'index.html', 'manifest.json', 'profil.png',
  'icon-192.png', 'icon-512.png',
  'style.css', 'app.js', 'installer.js', 'theme.js', 'theme-sombre.css',
  'modules/algo.js', 'modules/texte.js',
  'modules/evana.js', 'evana/evana.json',
  'doc/01_algorithme.html',
  'doc/02_variable_constante.html',
  'doc/03_declaration.html',
  'doc/11_si_simple.html',
  'doc/doc.js',
  'doc/index.html',
  'doc/recherche.js',
  'doc/style.css',
];

// Fichiers Pyodide : très lourds, jamais modifiés → cache d'abord
const GROS = [
  'pyodide/pyodide.mjs', 'pyodide/pyodide.asm.mjs', 'pyodide/pyodide.asm.wasm',
  'pyodide/python_stdlib.zip', 'pyodide/pyodide-lock.json'
];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    for (const f of CORE) {
      try {
        const r = await fetch(f, { cache: 'reload' });
        if (r.ok) await c.put(f, r);
      } catch (_) {}
    }
    for (const f of GROS) { await c.add(f).catch(() => {}); }
    self.skipWaiting();
  })());
});

self.addEventListener('message', e => {
  if (e.data === 'SKIP_WAITING') self.skipWaiting();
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

  // Pyodide : cache d'abord
  if (r.url.includes('/pyodide/')) {
    e.respondWith(
      caches.match(r).then(h => h || fetch(r).then(n => {
        if (n.status === 200) { const cp = n.clone(); caches.open(CACHE).then(c => c.put(r, cp)); }
        return n;
      }))
    );
    return;
  }

  // Le reste : réseau d'abord (en vérifiant toujours le serveur), cache en secours hors ligne
  e.respondWith(
    fetch(r, { cache: 'no-cache' }).then(n => {
      if (n.status === 200) { const cp = n.clone(); caches.open(CACHE).then(c => c.put(r, cp)); }
      return n;
    }).catch(() =>
      caches.match(r).then(h => h || caches.match('index.html'))
    )
  );
});

// ── Signalements en attente : envoi différé, même si JeAlgo est fermé ──
// (Background Sync : Chrome, Edge, Brave. Ailleurs, JeAlgo les envoie à sa prochaine ouverture.)
function baseFile() {
  return new Promise((ok, ko) => {
    const r = indexedDB.open('jealgo-signalements', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('file', { keyPath: 'id' });
    r.onsuccess = () => ok(r.result);
    r.onerror   = () => ko(r.error);
  });
}

async function envoyerFile() {
  const base = await baseFile();
  const tous = await new Promise(ok => {
    const q = base.transaction('file').objectStore('file').getAll();
    q.onsuccess = () => ok(q.result);
    q.onerror   = () => ok([]);
  });
  let echec = false;
  for (const it of tous) {
    const pris = await new Promise(ok => {
      const t = base.transaction('file', 'readwrite'), st = t.objectStore('file'), g = st.get(it.id);
      g.onsuccess = () => { if (g.result) st.delete(it.id); ok(!!g.result); };
      g.onerror   = () => ok(false);
    });
    if (!pris) continue;
    try {
      await fetch(it.url, { method: 'POST', mode: 'no-cors',
        headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify({ rapport: it.rapport }) });
    } catch (_) {
      echec = true;
      await new Promise(ok => { const t = base.transaction('file', 'readwrite'); t.objectStore('file').put(it); t.oncomplete = ok; t.onerror = ok; });
    }
  }
  base.close();
  if (echec) throw new Error('hors ligne');   // le navigateur réessaiera plus tard
}

self.addEventListener('sync', e => {
  if (e.tag === 'envoi-signalements') e.waitUntil(envoyerFile());
});
