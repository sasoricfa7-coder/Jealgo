// sw.js
const CACHE = 'jealgo-v4'; // ← changer ce numéro à chaque mise à jour

self.addEventListener('install', e => {
  // Mettre en cache tous les fichiers dès l'installation
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll([
      '/Jealgo/',
      '/Jealgo/index.html',
      '/Jealgo/manifest.json',
      '/Jealgo/profil.png',
      '/Jealgo/modules/algo.js',
      '/Jealgo/modules/python.js',
      '/Jealgo/modules/c.js',
      '/Jealgo/modules/texte.js',
    ]))
  );
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  // Supprimer TOUS les anciens caches automatiquement
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys.filter(k => k !== CACHE).map(k => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  e.respondWith(
    // Réseau d'abord — mise à jour automatique
    fetch(e.request)
      .then(res => {
        if (res && res.status === 200) {
          const clone = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, clone));
        }
        return res;
      })
      // Hors ligne — cache en fallback
      .catch(() => caches.match(e.request))
  );
});

self.addEventListener('message', e => {
  if (e.data === 'SKIP_WAITING') self.skipWaiting();
});
