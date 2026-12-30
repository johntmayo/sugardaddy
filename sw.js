const prefix = `sugar-swipe:${self.registration.scope}:`;
const version = `${prefix}v2`;
const files = [
  "./index.html", "./app.webmanifest", "./style.css", "./app.js", "./sugar.js",
  "./assets/icon.png", "./assets/dm-sans.woff2", "./assets/fraunces.woff2",
  "./assets/walnut.jpg", "./assets/oak.jpg", "./assets/marble.jpg",
  "./assets/slate.jpg", "./assets/linen.jpg"
].map(path => new Request(new URL(path, self.registration.scope), {cache: "no-cache"}));

self.addEventListener("install", event => {
  event.waitUntil(caches.open(version).then(cache => cache.addAll(files)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix) && key !== version) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});
self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  url.search = "";
  if (url.href === self.registration.scope) url.pathname += "index.html";
  if (!files.some(file => file.url === url.href)) return;
  event.respondWith(caches.open(version).then(async cache => {
    return await cache.match(url.href) || fetch(event.request);
  }));
});

async function differs(previous, current) {
  if (!previous) return true;
  const etag = current.headers.get("ETag");
  if (etag && etag === previous.headers.get("ETag")) return false;
  // Some hosts omit ETags or change them on every deployment.
  const a = new Uint8Array(await previous.arrayBuffer());
  const b = new Uint8Array(await current.arrayBuffer());
  return a.length !== b.length || a.some((byte, i) => byte !== b[i]);
}

async function refresh() {
  const cache = await caches.open(version);
  const previous = await Promise.all(files.map(file => cache.match(file)));
  // Revalidate even if sw.js itself hasn't changed. addAll replaces the set
  // atomically: a failed request leaves the last complete offline copy intact.
  await cache.addAll(files);
  for (const [i, file] of files.entries()) {
    if (await differs(previous[i], await cache.match(file))) {
      for (const client of await self.clients.matchAll()) client.postMessage("updated");
      return;
    }
  }
}

let checking;
self.addEventListener("message", event => {
  if (event.data !== "check") return;
  checking ??= refresh().catch(() => {
    // Offline or deployment incomplete; try again on the next check.
  }).finally(() => { checking = null; });
  event.waitUntil(checking);
});
