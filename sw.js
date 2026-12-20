// Service worker: guarda la app en el móvil para que funcione sin conexión.
// Cada vez que cambies cualquier archivo, sube VERSION para que los móviles descarguen la nueva.
const VERSION = 'v2';
const CACHE = `app-dieta-${VERSION}`;

const ARCHIVOS = [
  './',
  'index.html',
  'manifest.webmanifest',
  'plan.json',
  'css/styles.css',
  'js/app.js',
  'js/fechas.js',
  'js/plan.js',
  'js/storage.js',
  'js/ui.js',
  'js/acciones.js',
  'js/views/hoy.js',
  'js/views/semana.js',
  'js/views/compra.js',
  'js/views/peso.js',
  'js/views/opciones.js',
  'js/views/detalle.js',
  'js/views/mas.js',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'icons/apple-touch-icon.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARCHIVOS)));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((claves) => Promise.all(
        claves.filter((k) => k.startsWith('app-dieta-') && k !== CACHE).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

// La app pide actualizarse cuando el usuario pulsa «Actualizar».
self.addEventListener('message', (e) => {
  if (e.data === 'actualizar') self.skipWaiting();
});

// Primero la caché; si algo no está guardado, se pide a la red.
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;

  if (req.mode === 'navigate') {
    e.respondWith(
      caches.match('index.html').then((r) => r || fetch(req))
    );
    return;
  }

  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then((r) => r || fetch(req))
  );
});
