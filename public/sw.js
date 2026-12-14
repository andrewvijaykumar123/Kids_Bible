const VERSION = "kids-bible-v13";
const SHELL_CACHE = `${VERSION}-shell`;
const PAGES_CACHE = `${VERSION}-pages`;
const ASSETS_CACHE = `${VERSION}-assets`;

const SHELL = [
  "/",
  "/home",
  "/stories",
  "/quiz",
  "/bible",
  "/scripture",
  "/offline",
  "/manifest.webmanifest",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable-512.png",
  "/icons/apple-touch-icon.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) =>
      Promise.allSettled(SHELL.map((path) => cache.add(new Request(path, { cache: "reload" })))),
    ),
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
  const timeout = setTimeout(() => controller.abort(), 4500);
  try {
    return await fetch(request, { signal: controller.signal });
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Pages are served from the cache the moment they are available and refreshed in
 * the background. The previous network-first strategy made a cached page wait up
 * to 4.5 seconds on a flaky connection, which made story pages feel slow.
 *
 * Both promises are created synchronously so the caller can register them with
 * respondWith()/waitUntil() during event dispatch.
 */
function pageRequest(request) {
  const cachePromise = caches.open(PAGES_CACHE);

  const network = fetchWithTimeout(request).then(async (response) => {
    if (response.ok) {
      const cache = await cachePromise;
      await cache.put(request, response.clone());
    }
    return response;
  });

  const response = (async () => {
    const cache = await cachePromise;
    const cached = await cache.match(request);
    if (cached) return cached;
    try {
      return await network;
    } catch {
      return (await caches.match("/offline")) || Response.error();
    }
  })();

  // Keeps the worker alive so the refreshed copy is stored even when the cache won.
  const refresh = network.then(() => undefined).catch(() => undefined);

  return { response, refresh };
}

async function cacheFirstAsset(request) {
  const cache = await caches.open(ASSETS_CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) await cache.put(request, response.clone());
  return response;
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
    const { response, refresh } = pageRequest(request);
    event.respondWith(response);
    event.waitUntil(refresh);
    return;
  }

  if (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/bible-data/") ||
    ["image", "font", "style", "script"].includes(request.destination)
  ) {
    event.respondWith(cacheFirstAsset(request));
  }
});
