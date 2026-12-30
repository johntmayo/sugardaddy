const prefix = `sugar-swipe:${self.registration.scope}:`;
const version = `${prefix}v1`;
const files = [
  "./", "./index.html", "./app.webmanifest", "./style.css", "./app.js", "./sugar.js",
  "./assets/icon.png", "./assets/dm-sans.woff2", "./assets/fraunces.woff2",
  "./assets/walnut.jpg", "./assets/oak.jpg", "./assets/marble.jpg",
  "./assets/slate.jpg", "./assets/linen.jpg"
];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(version).then(cache => cache.addAll(files)));
});
self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(key => key.startsWith(prefix) && key !== version).map(key => caches.delete(key))
  )));
});
self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  event.respondWith(caches.open(version).then(async cache =>
    await cache.match(event.request) || fetch(event.request)
  ));
});
