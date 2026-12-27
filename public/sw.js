const VERSION = "kids-bible-v26";
const SHELL_CACHE = `${VERSION}-shell`;
const PAGES_CACHE = `${VERSION}-pages`;
const ASSETS_CACHE = `${VERSION}-assets`;

const SHELL = [
  "/",
  "/home",
  "/stories",
  "/games",
  "/quiz",
  "/bible",
  "/scripture",
  "/offline",
  "/manifest.webmanifest",
  "/icons/icon-192-v3.png",
  "/icons/icon-512-v3.png",
  "/icons/icon-maskable-512-v3.png",
  "/icons/apple-touch-icon-v3.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) =>
        Promise.allSettled(SHELL.map((path) => cache.add(new Request(path, { cache: "reload" })))),
      )
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => ![SHELL_CACHE, PAGES_CACHE, ASSETS_CACHE].includes(key))
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") self.skipWaiting();
});

async function fetchWithTimeout(request) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    return await fetch(request, { signal: controller.signal });
  } finally {
    clearTimeout(timeout);
  }
}

async function networkFirstPage(request, event) {
  const cache = await caches.open(PAGES_CACHE);
  // A saved page opens whatever link led to it, for example one that starts the film.
  const saved = async () => (await cache.match(request)) || (await caches.match(request, { ignoreSearch: true }));
  const fresh = fetchWithTimeout(request).then(async (response) => {
    if (response.ok) await cache.put(request, response.clone());
    return response;
  });
  // On a very slow connection, show the saved page after three seconds and refresh it in the background.
  const slow = new Promise((resolve) => setTimeout(resolve, 3000)).then(saved);
  event.waitUntil(fresh.catch(() => {}));
  try {
    const response = (await Promise.race([fresh, slow])) || (await fresh);
    // A server fault should not hide a page that is already saved on the device.
    return response.status >= 500 ? (await saved()) || response : response;
  } catch {
    return (await saved()) || (await caches.match("/offline"));
  }
}

async function cacheFirstAsset(request) {
  const cache = await caches.open(ASSETS_CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) await cache.put(request, response.clone());
  return response;
}

async function staleWhileRevalidate(request, event) {
  const cache = await caches.open(ASSETS_CACHE);
  const cached = await cache.match(request);
  const network = fetch(request)
    .then((response) => {
      if (response.ok) return cache.put(request, response.clone()).then(() => response);
      return response;
    })
    .catch(() => null);
  if (cached) {
    event.waitUntil(network);
    return cached;
  }
  const response = await network;
  return response || Response.error();
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (
    url.pathname.startsWith("/api/") ||
    url.pathname.startsWith("/parent") ||
    url.pathname === "/sw.js"
  ) {
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(networkFirstPage(request, event));
    return;
  }

  if (
    url.pathname.startsWith("/bible-data/") ||
    url.pathname.startsWith("/dictionary/") ||
    (url.pathname.startsWith("/bible/") && url.pathname.endsWith(".json"))
  ) {
    event.respondWith(staleWhileRevalidate(request, event));
    return;
  }

  if (
    url.pathname.startsWith("/_next/static/") ||
    ["image", "font", "style", "script"].includes(request.destination)
  ) {
    event.respondWith(cacheFirstAsset(request));
  }
});
