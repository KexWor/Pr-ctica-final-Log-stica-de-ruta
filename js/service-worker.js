const CACHE_NAME = 'mi-pwa-cache-v1';
const urlsToCache = [
    '../',
    '../index.html',
    '../css/app.css',
    '../img/icon.png'
];

// Instalar el Service Worker y guardar archivos en caché
self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => {
                console.log('Archivos cacheados correctamente');
                return cache.addAll(urlsToCache);
            })
    );
});

// Activar el Service Worker
self.addEventListener('activate', event => {
    console.log('Service Worker activado');
});

// Interceptar peticiones y responder con caché
self.addEventListener('fetch', event => {
    event.respondWith(
        caches.match(event.request)
            .then(response => {
                return response || fetch(event.request);
            })
    );
});