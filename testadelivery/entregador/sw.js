/* ==========================================================================
   TestaZap Serviços - Service Worker Oficial (PWA + Notificações Deep-Link)
   ========================================================================== */

const CACHE_NAME = 'testazap-entregador-v1.0.0';

const RECURSOS_ESSENCIAIS = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];

// 1. INSTALAÇÃO DO SERVICE WORKER
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return Promise.allSettled(
        RECURSOS_ESSENCIAIS.map((url) =>
          cache.add(url).catch((err) => {
            console.warn('[TestaZap SW] Falha ao pré-cachear:', url, err);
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
    caches.keys().then((chaves) => {
      return Promise.all(
        chaves.map((chave) => {
          if (chave !== CACHE_NAME) {
            return caches.delete(chave);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// 3. ESTRATÉGIA DE REDE (NETWORK FIRST PARA O APP, PASS-THROUGH PARA APIS)
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  const ehExternoOuApi =
    url.origin !== self.location.origin ||
    url.hostname.includes('n8n.studiotesta.com.br') ||
    url.hostname.includes('banco.studiotesta.com.br') ||
    event.request.method !== 'GET';

  if (ehExternoOuApi) {
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200) {
          const clone = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return networkResponse;
      })
      .catch(() => caches.match(event.request))
  );
});

// 4. RECEBIMENTO DE PUSH EVENTUAL EM SEGUNDO PLANO
self.addEventListener('push', (event) => {
  let dados = {};
  try {
    dados = event.data ? event.data.json() : {};
  } catch (e) {
    dados = { title: 'Novo Agendamento TestaZap', body: event.data ? event.data.text() : 'Um cliente agendou um horário!' };
  }

  const titulo = dados.title || '📅 Novo Agendamento!';
  const opcoes = {
    body: dados.body || 'Toque para visualizar os detalhes do agendamento.',
    icon: './icon-192.png',
    badge: './icon-192.png',
    vibrate: [200, 100, 200],
    requireInteraction: true,
    tag: dados.agendamento_id ? `agendamento-${dados.agendamento_id}` : 'testazap-agendamento',
    data: {
      agendamento_id: dados.agendamento_id || null,
      url: dados.agendamento_id ? `./?agendamento_id=${dados.agendamento_id}` : './'
    }
  };

  event.waitUntil(self.registration.showNotification(titulo, opcoes));
});

// 5. CLIQUE NA NOTIFICAÇÃO -> ABRE OU FOCA O APP EXATAMENTE NO AGENDAMENTO
self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const agendamentoId = event.notification.data?.agendamento_id || null;
  const destinoRelativo = agendamentoId ? `./?agendamento_id=${encodeURIComponent(agendamentoId)}` : './';
  const destinoAbsoluto = new URL(destinoRelativo, self.registration.scope).href;

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      // Procura uma janela/PWA já aberta do TestaZap Serviços
      for (const client of clientList) {
        if (client.url.startsWith(self.registration.scope) && 'focus' in client) {
          client.postMessage({
            tipo: 'ABRIR_AGENDAMENTO',
            agendamento_id: agendamentoId
          });
          return client.focus();
        }
      }
      // Se o app estava fechado, abre direto na URL com ?agendamento_id=
      if (self.clients.openWindow) {
        return self.clients.openWindow(destinoAbsoluto);
      }
    })
  );
});

// 6. MENSAGENS DIRETAS DO APP
self.addEventListener('message', (event) => {
  if (event.data && event.data.action === 'skipWaiting') {
    self.skipWaiting();
  }
});