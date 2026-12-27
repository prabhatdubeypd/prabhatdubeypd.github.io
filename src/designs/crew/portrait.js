/* Full Crew's portrait, made from whatever cut-out is uploaded in the admin: cropped to the upper body, black and white,
   with the page's orange light along the edges, and the same picture in colour for under the cursor.
   READY holds pictures already made this way, so visitors get a small file. Any other upload is made on the spot. */
const READY = {
  "hero-cutout3.png": ["/crew/portrait-3.webp", "/crew/portrait-3-color.webp"],
  "my5flof2-hero-cutout2.png": ["/crew/portrait-2.webp", "/crew/portrait-2-color.webp"],
};
export const readyPortrait = (url) => READY[String(url || "").split(/[?#]/)[0].split("/").pop()];

const STORE = "crew-portrait-1";
const key = (url, i) => `/crew/made/${encodeURIComponent(url)}/${i}`;
const read = async (url) => {
  try {
    const box = await caches.open(STORE), both = await Promise.all([0, 1].map((i) => box.match(key(url, i))));
    return both[0] && both[1] ? Promise.all(both.map((r) => r.blob())) : null;
  } catch { return null; }
};
const keep = async (url, blobs) => {
  try { await caches.delete(STORE); const box = await caches.open(STORE); await Promise.all(blobs.map((b, i) => box.put(key(url, i), new Response(b)))); } catch { /* private window: it is made again next time */ }
};
const work = (url) => new Promise((done) => {
  if (!window.OffscreenCanvas || !window.Worker) { done(null); return; }
  const w = new Worker(new URL("./portrait.worker.js", import.meta.url), { type: "module" });
  const end = (v) => { clearTimeout(late); w.terminate(); done(v); };
  const late = setTimeout(() => end(null), 20000);
  w.onmessage = (e) => end(e.data);
  w.onerror = () => end(null);
  w.postMessage(new URL(url, window.location.href).href);
});

const made = new Map();
/** [black and white, colour], or null when this browser or this picture cannot do it. */
export function makePortrait(url) {
  if (!made.has(url)) made.set(url, (async () => {
    let blobs = await read(url);
    if (!blobs) { blobs = await work(url); if (blobs) keep(url, blobs); }
    return blobs && blobs.map((b) => URL.createObjectURL(b));
  })());
  return made.get(url);
}
