// Service worker de El Segador Espectral: permite jugar sin conexión y que el juego se instale como app.
const CACHE = 'segador-espectral-v1';
const PAGE = new URL(self.location).searchParams.get('page') || 'index.html';
const CORE = [PAGE, 'icon-192.png', 'icon-512.png', 'icon-maskable-192.png', 'icon-maskable-512.png', 'apple-touch-icon.png',
    PAGE.toLowerCase() === 'main.html' ? 'manifest-main.webmanifest' : 'manifest.webmanifest'];

self.addEventListener('install', (event) => {
    self.skipWaiting();
    event.waitUntil(caches.open(CACHE).then((c) => Promise.all(CORE.map((u) => c.add(u).catch(() => null)))));
});

self.addEventListener('activate', (event) => {
    event.waitUntil(caches.keys()
        .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
        .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (event) => {
    const req = event.request;
    if (req.method !== 'GET') return;
    const url = new URL(req.url);
    const sameOrigin = url.origin === self.location.origin;
    if (req.mode === 'navigate' || (sameOrigin && /\.(html|webmanifest)$/.test(url.pathname))) {
        // El juego: primero la red (para recibir actualizaciones), si no hay conexión la copia guardada
        event.respondWith(fetch(req).then((res) => {
            if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
            return res;
        }).catch(() => caches.match(req, { ignoreSearch: true }).then((r) => r || caches.match(PAGE))));
        return;
    }
    if (sameOrigin || /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
        // Iconos y fuentes: primero la copia guardada
        event.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
            if (res && (res.ok || res.type === 'opaque')) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
            return res;
        })));
    }
});
