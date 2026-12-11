// Минимальный service worker: делает сайт устанавливаемым как приложение. Данные всегда берутся из сети.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", () => {});
