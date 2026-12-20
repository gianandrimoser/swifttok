/* SwiftTok Service Worker: App offline-fähig machen.
   Beim Ändern von App-Dateien die Versionsnummer erhöhen. */
const VERSION = "swifttok-v8";
const SHELL = [
  "./", "index.html", "config.js", "css/style.css", "js/app.js",
  "manifest.webmanifest", "assets/logo.jpg",
  "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png", "assets/fonts/great-vibes-latin.woff2"
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Immer zuerst das Netz fragen (damit neue Inhalte sofort da sind),
// bei fehlender Verbindung die gespeicherte Version nehmen.
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== self.location.origin) return;
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(VERSION).then((c) => c.put(e.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match("index.html")))
  );
});
