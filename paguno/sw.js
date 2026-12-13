/* ==========================================================================
   PagUno v1.0.0 - Service Worker Oficial
   Cache seguro para PWA instalável no GitHub Pages & Bypass total para API
   Arquivo: /paguno/sw.js
   ========================================================================== */

const CACHE_NAME = 'paguno-v1.0.0';

const RECURSOS_ESSENCIAIS = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './css/styles.css?v=1.0.0',
  './js/app.js?v=1.0.0'
];

// 1. INSTALAÇÃO DO SERVICE WORKER
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return Promise.allSettled(
        RECURSOS_ESSENCIAIS.map((url) =>
          cache.add(url).catch((err) => {
            console.warn(`[PagUno SW] Não foi possível pré-cachear: ${url}`, err);
          })
        )
      );
    })
  );
  self.skipWaiting();
});

// 2. ATIVAÇÃO E LIMPEZA DE CACHES ANTIGOS
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((chavesCache) => {
      return Promise.all(
        chavesCache.map((chave) => {
          if (chave !== CACHE_NAME) {
            console.log(`[PagUno SW] Removendo cache antigo: ${chave}`);
            return caches.delete(chave);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// 3. INTERCEPTAÇÃO DE REQUISIÇÕES
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // Tudo que for API (Directus / Auth / Métodos de escrita) vai direto para a rede
  const isApiOuExterno =
    url.hostname.includes('banco.studiotesta.com.br') ||
    url.hostname.includes('accounts.google.com') ||
    url.origin !== self.location.origin ||
    event.request.method !== 'GET';

  if (isApiOuExterno) {
    event.respondWith(fetch(event.request));
    return;
  }

  // Arquivos locais do PWA: Network First com fallback offline para o cache
  event.respondWith(
    fetch(event.request)
      .then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200 && networkResponse.type === 'basic') {
          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache);
          });
        }
        return networkResponse;
      })
      .catch(() => caches.match(event.request))
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.action === 'skipWaiting') {
    self.skipWaiting();
  }
});