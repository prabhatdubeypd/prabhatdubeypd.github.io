/* Full Crew's portrait, made from whatever cut-out is uploaded in the admin: cropped to the upper body, black and white,
   with the page's orange light along the edges, and the same picture in colour for under the cursor.
   READY holds pictures already made this way, so visitors get a small file; the third is a tiny soft one that is there at once,
   and scripts/inject-meta.mjs has the page fetch the first before any code. Any other upload is made on the spot. */
const READY = {
  "hero-cutout3.png": ["/crew/portrait-3.webp", "/crew/portrait-3-color.webp", "data:image/webp;base64,UklGRmQEAABXRUJQVlA4WAoAAAAQAAAAHwAAOwAAQUxQSFcCAAABoHPb1rHt1b4uvJ+tuLJtO6mNzjZa27Zt27btpLOdPBd2ceskIiaA4d7R9Fg7WOekM3dfiGDk3eKPS9L3G+BtAvdolNJIf22Ot3BM/z4XSUWjRfE236lKUtaGBJsfW6r+WwxvEFirVknKeg2HYeQgpUbSzQSLwAaj0lJPJ1rgeFdFUtZWBJMYLleSsk4gMNw5P8bhSqr6cabz/VyIwQPs8VOpSjqeSG9H001d4x41q1ZzoZdj9rZn3fzYB99IpUoq2ozxrkdw632r9qxm1gtAcF08qP9SyqWqs+rJHWdDaPEsl7KGVunbk+biG5GTlQYpZ+nbA/CA8x+oDJNqkvYEAuvWIttReRqInKdklHQ1OMZ/pWJ2HgQ2VJHZ5RA5XsnuQvA8rmx3Lo5J36iqWJ1NYG1VWSedQ+R0JemLf43Owrn3lPXTRn+ompwMS6aa9fpi1ehI2EUp647FZJp0PJyllHT4uso218Idykl776tkczY8r1R/m3eXss1JxE+U9feKX6laZN1K+FCl6rJ/ZJp0LDymLP0rq5PgLCWZJx0M+zeqUdbOsGfDuuYlYbf/IesxPOuomiXdRmDqz6pWRW/hPI8qW2U9hY8cUf61SrqAGFhFqkZFWxAgbv24sknV15Nw4FnoT1WLVO8hAESWfr0WC+1ObOB5TQZVu4952v0HynVo1hfgWhzu5b9++Gnod+kIF+mId7/zyqtDX3ttEXzXpHOvueLKgZdfd2Kk0zFlnwMPGLrfEeviO2DiBhsO33garsfYggt0zr9A+4LzHH1d7A4htgfaAQBWUDgg5gEAABAKAJ0BKiAAPAA+3WioUailo6KkDJEQG4lmAMQIyj1WeAu0/0AOlFYBI5+W9pVmgVA+rtWZH+6xzxoIXyu1x/lnDb8wgOgtsEQjnaFdCNct0SfLmK0BImxQAP78qQ6cXTj+8etaWGen2azVTqeVc2DYUsUthxILZVisy1NKMuE5kaeLtBu6JuHmTj/5TaV1gnfR70NHZuScSJClQMDlYiw1f4zoc1KHpe1LNzPfbIzV4V3jiaZj/t98Lqql3tooMCSKNr4SY2sHbFLpCcS7vma/FBMhH9MxnMcR/M+PbOZ6qyvuZjHV1xUMF/fEjI8UmXocq3TLZCr21FJUzfg8ONobezukFcXxqIoEtI/3/9NwDsPCAtw4VpY/TgItGGyz9KmaE58IB45wVqIuclcMAkK4M/V1gJbN9Yl6rQL/zDAFt+8ghlZPJVhSwi8tr7++vC/QXwpIlaxYU3NUjHEDjwPHvt+iaMjUwW4lcOzOdVjVs3WcI5lpmAYGEJo2TxW57ovG3bS428bf/m+Zld0jNU1KwxdaOJfFLCFkrzGFtG74GM2gMWC7Z3oFxG/7Y/4o6zz5DKge6D7M9EAcM6X6uDuHug/EICKhgSNsJKb439zPmklJAZ5Jo308Q8UohMyZaDapS0AAAA=="],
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
