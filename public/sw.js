const CACHE_NAME = 'avanzi-erp-v15';
const ASSETS_TO_CACHE = [
  '/',
  '/login.html',
  '/home.html',
  '/shared.js',
  '/manifest.json',
  '/vendor/apexcharts.min.js'
];

// Instalar - cachear assets
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(ASSETS_TO_CACHE))
      .then(() => self.skipWaiting())
  );
});

// Ativar - limpar caches antigos
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      );
    }).then(() => self.clients.claim())
  );
});

// Fetch - servir do cache ou buscar da rede
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Documentos, estilos e scripts: sempre da rede (evita CSS/JS velhos colando as caixas)
  if (request.mode === 'navigate' ||
      request.destination === 'document' ||
      request.destination === 'style' ||
      request.destination === 'script') {
    event.respondWith(
      fetch(request).then((response) => {
        if (response && response.status === 200 && url.origin === self.location.origin) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
        }
        return response;
      }).catch(() => caches.match(request))
    );
    return;
  }

  // Não cachear requisições API (qualquer host/porta usada pelo ERP).
  // Resposta antiga em cache pode esconder dados novos, como os itens da auditoria.
  const ehApi = ['3000', '3001'].includes(url.port) ||
                 request.headers.has('authorization') ||
                 /\/(auditoria|log-placas|registros-placas|saude|login|logout|usuarios|produtos|configuracoes|backup)(?:\/|\?|$)/.test(url.pathname);
  if (ehApi &&
      !url.pathname.includes('/imagem') &&
      !url.pathname.includes('/terca')) {
    return;
  }

  // Estratégia: Cache First, fallback para network
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;

      return fetch(request).then((response) => {
        if (!response || response.status !== 200) return response;

        const clone = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
        return response;
      }).catch(() => {
        // Offline fallback para login
        if (request.url.includes('login.html')) {
          return caches.match('/login.html');
        }
      });
    })
  );
});