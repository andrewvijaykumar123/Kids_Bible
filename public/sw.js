const VERSION = "kids-bible-v28";
const SHELL_CACHE = `${VERSION}-shell`;
const PAGES_CACHE = `${VERSION}-pages`;
const ASSETS_CACHE = `${VERSION}-assets`;
// Bible text a family has saved for offline reading outlives app updates.
const TEXT_CACHE = "kids-bible-text-v1";
const isText = (pathname) =>
  pathname.startsWith("/bible-data/") || pathname.startsWith("/dictionary/") || (pathname.startsWith("/bible/") && pathname.endsWith(".json"));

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
      .then(async (keys) => {
        await keepText(keys).catch(() => {});
        return Promise.all(
          keys
            .filter((key) => ![SHELL_CACHE, PAGES_CACHE, ASSETS_CACHE, TEXT_CACHE].includes(key))
            .map((key) => caches.delete(key)),
        );
      })
      .then(() => self.clients.claim()),
  );
});

/** Moves saved Bible text out of caches made by earlier versions. */
async function keepText(keys) {
  const text = await caches.open(TEXT_CACHE);
  for (const key of keys.filter((name) => /^kids-bible-v\d+-assets$/.test(name) && name !== ASSETS_CACHE)) {
    const old = await caches.open(key);
    const saved = await old.keys();
    await Promise.all(saved.filter(({ url }) => !isText(new URL(url).pathname)).map((request) => old.delete(request)));
    for (const request of saved) {
      if (!isText(new URL(request.url).pathname)) continue;
      const response = await old.match(request);
      if (!response) continue;
      await text.put(request, response);
      // Moved one at a time, so a nearly full device never needs room for two copies.
      await old.delete(request);
    }
  }
}

/** Saves a copy without ever holding up or breaking the page. When the device is full, the oldest pictures make room. */
async function store(cache, request, response) {
  const spare = response.clone();
  try {
    await cache.put(request, response);
  } catch (error) {
    // Anything else, such as a dropped connection, is no reason to clear space.
    if (error?.name !== "QuotaExceededError") return;
    const assets = await caches.open(ASSETS_CACHE);
    const pictures = (await assets.keys()).filter(({ url }) => !new URL(url).pathname.startsWith("/_next/static/"));
    await Promise.all(pictures.slice(0, 40).map((key) => assets.delete(key)));
    await cache.put(request, spare).catch(() => {});
  }
}

/** Links inside the app fetch data rather than pages, so each new page is saved here for offline use. */
async function savePage(path) {
  const url = new URL(path, self.location.origin);
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/") || url.pathname.startsWith("/parent")) return;
  const cache = await caches.open(PAGES_CACHE);
  if (await cache.match(url.pathname, { ignoreSearch: true })) return;
  const response = await fetch(url.pathname, { headers: { Accept: "text/html" } });
  if (response.ok && !response.redirected) await store(cache, url.pathname, response);
}

self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") self.skipWaiting();
  if (event.data?.type === "SAVE_PAGE" && typeof event.data.path === "string") event.waitUntil(savePage(event.data.path).catch(() => {}));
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
    if (response.ok) event.waitUntil(store(cache, request, response.clone()));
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

async function cacheFirstAsset(request, event) {
  const cache = await caches.open(ASSETS_CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) event.waitUntil(store(cache, request, response.clone()));
  return response;
}

async function staleWhileRevalidate(request, event, name) {
  const cache = await caches.open(name);
  const cached = await cache.match(request);
  const network = fetch(request)
    .then((response) => {
      if (response.ok) event.waitUntil(store(cache, request, response.clone()));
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

  if (isText(url.pathname)) {
    event.respondWith(staleWhileRevalidate(request, event, TEXT_CACHE));
    return;
  }

  // Pictures and 3D figures keep the same address when they are redrawn, so show the saved one and refresh it.
  if ((request.destination === "image" || url.pathname.startsWith("/actors/")) && !url.pathname.startsWith("/_next/static/")) {
    event.respondWith(staleWhileRevalidate(request, event, ASSETS_CACHE));
    return;
  }

  if (
    url.pathname.startsWith("/_next/static/") ||
    ["image", "font", "style", "script"].includes(request.destination)
  ) {
    event.respondWith(cacheFirstAsset(request, event));
  }
});
