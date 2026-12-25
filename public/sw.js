// Keeps the site working without internet. The page itself fills these caches (src/lib/offline.js uses
// the same names); this file answers from them. Bump VERSION in both whenever the rules here change.
const VERSION = "v3";
const [SHELL, ASSETS, DATA, IMGS, VIDEOS] = ["shell", "assets", "data", "img", "video"].map((n) => `${n}-${VERSION}`);
const KEEP = [SHELL, ASSETS, DATA, IMGS, VIDEOS];
const SLOW = 6000; // a connection that takes longer than this is treated as offline when a saved copy exists

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(SHELL).then((c) => c.add("/").catch(() => {})).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => !KEEP.includes(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// the same file can be asked for in slightly different ways; the saved copy fits all of them
const find = async (name, req) => (await caches.open(name)).match(req, { ignoreVary: true });
const keep = (e, name, req, res) => {
  if (!res.ok && res.type !== "opaque") return;
  const copy = res.clone();
  e.waitUntil(caches.open(name).then((c) => c.put(req, copy)).catch(() => {})); // a full disk must not break the page
};

async function cacheFirst(e, name) {
  const hit = await find(name, e.request);
  if (hit) return hit;
  const res = await fetch(e.request);
  keep(e, name, e.request, res);
  return res;
}

async function networkFirst(e, name, key = e.request, worthKeeping = () => true) {
  const net = fetch(e.request).then((res) => { if (worthKeeping(res)) keep(e, name, key, res); return res; });
  net.catch(() => {});
  const slow = new Promise((ok) => setTimeout(ok, SLOW)).then(() => find(name, key)).then((hit) => hit || net);
  try {
    return await Promise.race([net, slow]);
  } catch {
    return (await find(name, key)) || Response.error();
  }
}

async function staleWhileRevalidate(e, name) {
  const hit = await find(name, e.request);
  const net = fetch(e.request).then((res) => { keep(e, name, e.request, res); return res; }).catch(() => null);
  e.waitUntil(net);
  return hit || (await net) || Response.error();
}

/** Videos are asked for in pieces: cut the piece out of the saved file. Without one, the network answers as usual. */
async function video(req) {
  const hit = await find(VIDEOS, req.url);
  if (!hit) return fetch(req);
  const range = /bytes=(\d+)-(\d*)/.exec(req.headers.get("range") || "");
  if (!range) return hit;
  const file = await hit.blob();
  const from = Number(range[1]);
  const to = Math.min(range[2] ? Number(range[2]) : file.size - 1, file.size - 1);
  if (from > to) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${file.size}` } });
  return new Response(file.slice(from, to + 1), {
    status: 206,
    headers: { "Content-Type": hit.headers.get("Content-Type") || "video/mp4", "Content-Range": `bytes ${from}-${to}/${file.size}`, "Content-Length": String(to - from + 1), "Accept-Ranges": "bytes" },
  });
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  if (req.cache === "no-store") return; // the admin: private data is never saved on the device
  const url = new URL(req.url);
  const own = url.origin === self.location.origin;

  if (req.destination === "video") { e.respondWith(video(req)); return; }
  if (req.headers.has("range")) return;

  // the page itself: only a copy of the real home page is kept, never the 404 redirect page
  if (req.mode === "navigate") {
    if (own) e.respondWith(networkFirst(e, SHELL, "/", (res) => res.ok && url.pathname === "/"));
    return;
  }
  if (own) {
    if (url.pathname.startsWith("/assets/")) e.respondWith(cacheFirst(e, ASSETS)); // hashed names never change
    else if (url.pathname.includes("/frames/")) e.respondWith(cacheFirst(e, IMGS));
    else if (url.pathname.startsWith("/media/")) e.respondWith(staleWhileRevalidate(e, IMGS)); // project pictures
    else if (/\.(webp|png|svg|ico)$|^\/manifest\.json$/.test(url.pathname)) e.respondWith(staleWhileRevalidate(e, SHELL));
    return;
  }
  if (url.pathname.startsWith("/rest/v1/")) e.respondWith(networkFirst(e, DATA)); // your content: fresh when online, saved when not
  else if (url.pathname.startsWith("/storage/v1/") && req.destination === "image") e.respondWith(staleWhileRevalidate(e, IMGS));
  else if (url.hostname === "fonts.googleapis.com") e.respondWith(staleWhileRevalidate(e, SHELL));
  else if (url.hostname === "fonts.gstatic.com") e.respondWith(cacheFirst(e, SHELL));
});
