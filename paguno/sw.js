/* ==========================================================================
   PagUno v2.1.0 - Service Worker Oficial com Suporte a Web Push Notifications
   Arquivo: /paguno/sw.js
   ========================================================================== */

const CACHE_NAME = 'paguno-v2.1.0';

const RECURSOS_ESSENCIAIS = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './css/styles.css?v=1.0.0',
  './js/app.js?v=2.4.0'
];

// 1. INSTALAÇÃO DO SERVICE WORKER
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return Promise.allSettled(
        RECURSOS_ESSENCIAIS.map((url) =>
          cache.add(url).catch((err) => console.warn(`[PagUno SW] Falha no pré-cache: ${url}`, err))
        )
      );
    })
  );
  self.skipWaiting();
});

// 2. ATIVAÇÃO E LIMPEZA
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((chaves) => {
      return Promise.all(
        chaves.map((chave) => {
          if (chave !== CACHE_NAME) return caches.delete(chave);
        })
      );
    }).then(() => self.clients.claim())
  );
});

// 3. INTERCEPTAÇÃO DE REQUISIÇÕES (API direto na rede, estáticos em cache)
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  const isApi =
    url.hostname.includes('banco.studiotesta.com.br') ||
    url.hostname.includes('n8n.studiotesta.com.br') ||
    url.origin !== self.location.origin ||
    event.request.method !== 'GET';

  if (isApi) {
    event.respondWith(fetch(event.request));
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const copia = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(event.request, copia));
        }
        return res;
      })
      .catch(() => caches.match(event.request))
  );
});

// 4. RECEBIMENTO DA NOTIFICAÇÃO PUSH COM APP FECHADO
self.addEventListener('push', (event) => {
  let data = {
    title: 'PagUno - Fiat Uno 2018',
    body: 'Você tem uma nova atualização no pagamento!',
    url: './'
  };

  if (event.data) {
    try {
      data = event.data.json();
    } catch (e) {
      data.body = event.data.text();
    }
  }

  const options = {
    body: data.body,
    icon: './icon-192.png',
    badge: './icon-192.png',
    vibrate: [100, 50, 100, 50, 150],
    data: {
      url: data.url || './'
    },
    actions: [
      { action: 'abrir', title: 'Abrir PagUno' }
    ]
  };

  event.waitUntil(
    self.registration.showNotification(data.title || 'PagUno', options)
  );
});

// 5. CLIQUE NA NOTIFICAÇÃO (ABRE O APP DIRETO)
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const urlDestino = event.notification.data?.url || './';

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((janelas) => {
      for (const cliente of janelas) {
        if (cliente.url.includes('paguno') && 'focus' in cliente) {
          return cliente.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(urlDestino);
      }
    })
  );
});