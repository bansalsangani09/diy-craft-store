const prefix = "hunarloom-";
const version = prefix + "__BUILD__";
const shell = [
  "/offline.html", "/offline.js", "/manifest.webmanifest", "/apple-touch-icon.png",
  "/icon-192.png", "/icon-512.png", "/maskable-192.png", "/maskable-512.png",
];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(version).then(cache =>
    cache.addAll(shell.map(path => new Request(path, { cache: "reload", redirect: "error" })))
  ));
});

// Let the browser wait for all old clients to close, including payment tabs.
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => (key.startsWith(prefix) || key.startsWith("craft-create-")) && key !== version)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

async function asset(request) {
  const cache = await caches.open(version);
  const hit = await cache.match(request);
  if (hit) return hit;
  const response = await fetch(request);
  if (response.status === 200 && !response.redirected && response.type === "basic" &&
      !/private|no-store/i.test(response.headers.get("Cache-Control") || "") &&
      /^(image\/|font\/|text\/css|(?:text|application)\/javascript)/i.test(response.headers.get("Content-Type") || "")) {
    await cache.put(request, response.clone()).catch(() => {});
  }
  return response;
}

self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin ||
      /^\/api(?:\/|$)/i.test(url.pathname) || request.headers.has("Authorization") ||
      request.headers.has("Range") || request.headers.has("RSC")) return;

  if (request.mode === "navigate") {
    event.respondWith(fetch(request, { cache: "no-store" }).catch(async () =>
      (await caches.open(version)).match("/offline.html")
    ));
    return;
  }

  const path = url.pathname;
  if (!url.search && (shell.includes(path) ||
      /^\/_next\/static\/.+\.(?:js|css|woff2?)$/.test(path) ||
      /^\/images\/(?:hero-studio|macrame-kit|paint-kit|pottery-kit|tufting-kit)\.jpg$/.test(path) ||
      path === "/images/candle-kit.svg")) {
    event.respondWith(asset(request));
  }
});
