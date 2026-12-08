const CACHE_NAME = 'simulador-exactas-unificado-v2';

const ANIOS = [
  'exactas-primero',
  'exactas-segundo',
  'exactas-tercero',
  'exactas-cuarto',
  'exactas-quinto',
  'exactas-sexto'
];

const MATERIAS = ['matematicas', 'fisica', 'quimica'];

// Genera automáticamente las 36 rutas (6 años x 3 materias x 2 archivos)
const RUTAS_CONTENIDO = [];
ANIOS.forEach(anio => {
  MATERIAS.forEach(materia => {
    RUTAS_CONTENIDO.push(`./${anio}/${materia}/index.html`);
    RUTAS_CONTENIDO.push(`./${anio}/${materia}/preguntas.json`);
  });
});

const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './licencias.js',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  ...RUTAS_CONTENIDO,
  // Archivos principales de KaTeX 0.16.11
  'https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css',
  'https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js',
  'https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/contrib/auto-render.min.js',
  // Fuentes esenciales de KaTeX en formato woff2 para fórmulas offline
  'https://jsdelivr.net',
  'https://jsdelivr.net',
  'https://jsdelivr.net',
  'https://jsdelivr.net',
  'https://jsdelivr.net',
  'https://jsdelivr.net'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        // Usamos Promise.allSettled para que si falta un archivo puntual (ej. un año aún en desarrollo),
        // no se aborte toda la instalación del modo offline.
        return Promise.allSettled(
          ASSETS_TO_CACHE.map(url => 
            cache.add(url).catch(err => console.warn('No se pudo cachear:', url, err))
          )
        );
      })
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cache) => {
          if (cache !== CACHE_NAME) {
            return caches.delete(cache);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const esMismoOrigen = event.request.url.startsWith(self.location.origin);
  const esKatex = event.request.url.startsWith('https://cdn.jsdelivr.net');

  if (!esMismoOrigen && !esKatex) return;

  event.respondWith(
    // ignoreSearch: true permite que /?pago_ok=... o parámetros de año carguen desde caché sin fallar
    caches.match(event.request, { ignoreSearch: true }).then((cachedResponse) => {
      if (cachedResponse) return cachedResponse;

      return fetch(event.request).then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200) {
          const responseClone = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseClone);
          });
        }
        return networkResponse;
      });
    })
  );
});
