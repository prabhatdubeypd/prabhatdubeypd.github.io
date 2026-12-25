// Shows a private template inside the admin. The admin downloads the built site with its own login and puts the
// files in the cache below; this answers from there. Nothing here is on the public site.
const NAME = "template-view", HOME = "/template-view/";
// a template may load fonts from Google and nothing else, so it cannot send anything out
const RULES = "default-src 'self' data: blob:; script-src 'self' 'unsafe-inline' 'unsafe-eval' blob:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; connect-src 'self' data: blob:; form-action 'none'";
const slugOf = (url) => new URL(url).pathname.match(/^\/template-view\/([a-z0-9-]+)\//)?.[1];

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

async function answer(e, url) {
  let slug = slugOf(url.href), path = url.pathname;
  if (slug) path = path.slice(HOME.length + slug.length);
  else slug = slugOf((await self.clients.get(e.clientId))?.url || self.location.href);
  const hit = slug && (await (await caches.open(NAME)).match(`${HOME}${slug}${path === "/" ? "/index.html" : path}`));
  if (!hit) return new Response("Not in this template.", { status: 404 });
  const headers = new Headers(hit.headers);
  headers.set("Content-Security-Policy", RULES);
  return new Response(hit.body, { headers });
}
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method === "GET" && url.origin === self.location.origin && !url.pathname.endsWith("/template-view/sw.js")) e.respondWith(answer(e, url));
});
