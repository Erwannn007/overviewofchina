// Réseau d'abord, copie locale si la connexion manque : l'appli reste utilisable hors ligne.
const C = 'ooc-2';
const F = ['./','index.html','style.css','app.js','art.js','data.js','fiche.js','data-1.js','data-2.js','data-3.js','icon.svg','manifest.webmanifest',
  ...['alegreya-latin-700-normal','alegreya-latin-800-normal','alegreya-latin-500-italic','alegreya-sans-latin-400-normal','alegreya-sans-latin-500-normal','alegreya-sans-latin-700-normal','alegreya-sans-latin-800-normal'].map(f => `fonts/${f}.woff2`)];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(F)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('ooc-') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const k = r.clone(); caches.open(C).then(c => c.put(e.request, k)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
