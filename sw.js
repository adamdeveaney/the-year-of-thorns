// Lightweight PWA Service Worker for The Year of Thorns (The Cobalt Chicken)
// Enables Android Chrome "Install App" fullscreen mode + smooth asset caching.
const CACHE_NAME = "year-of-thorns-v3-15";
const CORE_SHELL = [
  "./",
  "./index.html",
  "./mobile.html",
  "./manifest.webmanifest",
  "./mobile.webmanifest",
  "./src/ui/icon-192.png",
  "./src/ui/icon-512.png"
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then((c) => c.addAll(CORE_SHELL)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;
  // Network-first so GitHub Pages updates always appear immediately, with cache fallback offline
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(e.request, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(e.request))
  );
});
