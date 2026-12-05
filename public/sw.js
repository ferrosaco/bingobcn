self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", () => {
  // La petición sigue por la red. El manejador existe para que el navegador
  // pueda ofrecer instalar la página como app.
});
