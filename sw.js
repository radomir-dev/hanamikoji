const VERSION = "hanamikoji-ad858a233b5f";
const BASE = "/hanamikoji/";
const FILES = ["art/akane.webp","art/fumi.webp","art/hibiki.webp","art/kafelki_akcji-0.webp","art/kafelki_akcji-1.webp","art/kafelki_akcji-2.webp","art/kafelki_akcji-3.webp","art/kafelki_akcji-4.webp","art/kafelki_akcji-5.webp","art/kafelki_akcji-6.webp","art/kafelki_akcji-7.webp","art/kanade.webp","art/midori.webp","art/mio.webp","art/momo.webp","art/podarunek_akane.webp","art/podarunek_fumi.webp","art/podarunek_hibiki.webp","art/podarunek_kanade.webp","art/podarunek_midori.webp","art/podarunek_mio.webp","art/podarunek_momo.webp","art/rewers.webp","art/zeton_przychylnosci.webp","assets/bot-worker-K5JGHgVa.js","assets/index-CA1rKOda.css","assets/index-DvH_PhjN.js","avatars/01.webp","avatars/02.webp","avatars/03.webp","avatars/04.webp","avatars/05.webp","avatars/06.webp","avatars/07.webp","avatars/08.webp","avatars/09.webp","avatars/10.webp","avatars/11.webp","avatars/12.webp","avatars/13.webp","avatars/14.webp","avatars/15.webp","avatars/16.webp","avatars/17.webp","avatars/18.webp","avatars/19.webp","avatars/20.webp","avatars/21.webp","avatars/22.webp","avatars/23.webp","avatars/24.webp","avatars/25.webp","avatars/26.webp","avatars/27.webp","avatars/28.webp","avatars/29.webp","avatars/30.webp","avatars/31.webp","favicon.svg","icon-192.png","icon-512.png","index.html","manifest.webmanifest","mini/flet.svg","mini/herbata.svg","mini/parasol.svg","mini/rewers.svg","mini/shamisen.svg","mini/spinka.svg","mini/wachlarz.svg","mini/zwoj.svg"];
const scopeUrl = (file) => new URL(file, self.registration.scope).href;
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(VERSION)
      .then((cache) => cache.addAll(FILES.map(scopeUrl)))
      .then(() => self.skipWaiting())
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== VERSION).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});
const put = async (request, response) => {
  if (response && response.ok) {
    const cache = await caches.open(VERSION);
    const key = request.url;
    await cache.put(key, response.clone());
  }
  return response;
};
self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(BASE)) return;
  if (url.pathname.startsWith(BASE + "api/")) return;
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => put(request, response))
        .catch(async () => (await caches.match(scopeUrl("index.html"), { ignoreVary: true })) || Response.error())
    );
    return;
  }
  event.respondWith(
    caches
      .match(request, { ignoreVary: true })
      .then((cached) => cached ?? fetch(request).then((response) => put(request, response)))
  );
});
