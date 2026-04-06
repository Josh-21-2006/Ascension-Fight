// Ascension PWA — Service Worker v3
// Strategy:
//   • HTML navigation requests → network-first, fallback to cached /index.html
//   • Hashed JS/CSS/image assets  → cache-first (they never change)
//   • Everything else              → stale-while-revalidate

const CACHE_NAME = "ascension-v3";
const PRECACHE = [
  "/",
  "/index.html",
  "/manifest.json",
  "/icon-192.svg",
  "/icon-512.svg",
  "/favicon.svg",
  "/opengraph.jpg",
];

// ── Install: pre-cache shell assets ──────────────────────────────────────────
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting())
  );
});

// ── Activate: purge old caches ────────────────────────────────────────────────
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

// ── Fetch ─────────────────────────────────────────────────────────────────────
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;

  const url = new URL(event.request.url);

  // Only intercept same-origin requests
  if (url.origin !== self.location.origin) return;

  // ── 1. Navigation requests → network-first, fallback to /index.html ────────
  if (event.request.mode === "navigate") {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          return response;
        })
        .catch(() =>
          caches.match("/index.html").then(
            (cached) => cached || new Response("Offline", { status: 503 })
          )
        )
    );
    return;
  }

  // ── 2. Hashed Vite assets → cache-first (never stale) ──────────────────────
  // Vite outputs assets as /assets/index-HASH.js, /assets/index-HASH.css, etc.
  const isHashedAsset =
    url.pathname.startsWith("/assets/") &&
    /\.[a-f0-9]{8,}\.(js|css|woff2?|png|jpg|svg|webp)$/.test(url.pathname);

  if (isHashedAsset) {
    event.respondWith(
      caches.match(event.request).then(
        (cached) =>
          cached ||
          fetch(event.request).then((response) => {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
            return response;
          })
      )
    );
    return;
  }

  // ── 3. Everything else → stale-while-revalidate ──────────────────────────
  event.respondWith(
    caches.open(CACHE_NAME).then((cache) =>
      cache.match(event.request).then((cached) => {
        const networkFetch = fetch(event.request)
          .then((response) => {
            if (response && response.status === 200) {
              cache.put(event.request, response.clone());
            }
            return response;
          })
          .catch(() => cached || new Response("Offline", { status: 503 }));

        return cached || networkFetch;
      })
    )
  );
});
