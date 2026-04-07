// Ascension PWA — Service Worker v4
// Full offline support: cache-first for all static assets, network-first for navigation.
// After one full page load, the entire app works with zero internet connection.

const CACHE_NAME = "ascension-v4";

// Shell assets to pre-cache during install (paths that always exist at these URLs)
const PRECACHE_URLS = [
  "/",
  "/index.html",
  "/manifest.json",
  "/icon-192.svg",
  "/icon-512.svg",
  "/favicon.svg",
];

// ── Install: pre-cache shell, then skipWaiting ─────────────────────────────
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      // addAll ignores failures so a missing optional asset won't block install
      Promise.allSettled(PRECACHE_URLS.map((url) =>
        cache.add(url).catch(() => {/* ignore missing optional assets */})
      ))
    ).then(() => self.skipWaiting())
  );
});

// ── Activate: delete every old cache, claim clients immediately ────────────
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

// ── Fetch ──────────────────────────────────────────────────────────────────
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;

  const url = new URL(event.request.url);

  // Skip non-same-origin requests (fonts CDN, analytics, etc.)
  if (url.origin !== self.location.origin) return;

  // ── 1. Navigation (HTML pages) → Network-first, fall back to /index.html ──
  if (event.request.mode === "navigate") {
    event.respondWith(
      fetch(event.request)
        .then((res) => {
          // Cache a fresh copy
          caches.open(CACHE_NAME).then((c) => c.put(event.request, res.clone()));
          return res;
        })
        .catch(() =>
          caches.match("/index.html").then(
            (cached) => cached ?? new Response("Offline — open the app while connected first.", { status: 503 })
          )
        )
    );
    return;
  }

  // ── 2. Hashed Vite assets (/assets/…-HASH.js|css|…) → Cache-first forever ─
  const isHashedAsset =
    url.pathname.startsWith("/assets/") &&
    /[.-][a-f0-9]{8,}\.(js|css|woff2?|ttf|png|jpg|jpeg|svg|webp|ico)$/i.test(url.pathname);

  if (isHashedAsset) {
    event.respondWith(
      caches.match(event.request).then(
        (cached) =>
          cached ??
          fetch(event.request).then((res) => {
            if (res.ok) caches.open(CACHE_NAME).then((c) => c.put(event.request, res.clone()));
            return res;
          })
      )
    );
    return;
  }

  // ── 3. Everything else → Stale-while-revalidate ───────────────────────────
  // Serve cached version immediately (fast), update cache in background.
  event.respondWith(
    caches.open(CACHE_NAME).then((cache) =>
      cache.match(event.request).then((cached) => {
        const networkPromise = fetch(event.request)
          .then((res) => {
            if (res.ok) cache.put(event.request, res.clone());
            return res;
          })
          .catch(() => cached ?? new Response("Offline", { status: 503 }));

        // Return cached instantly if available, otherwise wait for network
        return cached ?? networkPromise;
      })
    )
  );
});
