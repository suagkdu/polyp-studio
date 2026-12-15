/* Polyp Studio Web 离线缓存（部署版 v2） */
const CACHE = "polypstudio-v2";
self.addEventListener("install", (e) => { self.skipWaiting(); });
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) =>
    Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
  ).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;

  const isHtml = url.pathname.endsWith("/") || url.pathname.endsWith(".html");
  if (isHtml) {
    e.respondWith(
      fetch(e.request).then((resp) => {
        if (resp.ok) caches.open(CACHE).then((c) => c.put(e.request, resp.clone()));
        return resp;
      }).catch(() => caches.match(e.request))
    );
    return;
  }

  e.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const hit = await cache.match(e.request);
      const network = fetch(e.request).then((resp) => {
        if (resp.ok) cache.put(e.request, resp.clone());
        return resp;
      }).catch(() => null);
      return hit || (await network) || new Response("offline", { status: 503 });
    })
  );
});
