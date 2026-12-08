// Service worker minimo: so instala e ativa. Ainda nao guarda nada em cache.

self.addEventListener("install", () => {
  // Ativa a versao nova logo, sem esperar as abas antigas fecharem.
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  // Passa a controlar as paginas que ja estao abertas.
  event.waitUntil(self.clients.claim());
});
