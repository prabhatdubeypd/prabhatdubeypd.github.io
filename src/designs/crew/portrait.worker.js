/* The maths behind the portrait. It runs in a worker, so the page never waits for it. */
const clip = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (v) => { v = clip(v); return v * v * (3 - 2 * v); };

/** Three box blurs, close to a soft lens. Written by hand: Safari has no canvas filter. */
function blur(src, w, h, r) {
  let a = Float32Array.from(src), b = new Float32Array(a.length);
  const n = 2 * r + 1;
  const pass = (lines, len, step, jump) => {
    for (let i = 0; i < lines; i++) {
      const o = i * jump;
      let sum = 0;
      for (let k = -r; k <= r; k++) sum += a[o + Math.min(len - 1, Math.max(0, k)) * step];
      for (let k = 0; k < len; k++) {
        b[o + k * step] = sum / n;
        sum += a[o + Math.min(len - 1, k + r + 1) * step] - a[o + Math.max(0, k - r) * step];
      }
    }
    [a, b] = [b, a];
  };
  for (let t = 0; t < 3; t++) { pass(h, w, 1, w); pass(w, h, w, 1); }
  return a;
}

/** The part of the picture that holds the person, head to waist. Null when nothing was cut out. */
function person(img) {
  const k = Math.min(1, 300 / Math.max(img.width, img.height)), w = Math.max(1, Math.round(img.width * k)), h = Math.max(1, Math.round(img.height * k));
  const x = new OffscreenCanvas(w, h).getContext("2d", { willReadFrequently: true });
  x.drawImage(img, 0, 0, w, h);
  const d = x.getImageData(0, 0, w, h).data;
  let l = w, r = -1, t = h, b = -1, full = 0;
  for (let y = 0; y < h; y++) for (let i = 0; i < w; i++) if (d[(y * w + i) * 4 + 3] > 100) { full++; if (i < l) l = i; if (i > r) r = i; if (y < t) t = y; if (y > b) b = y; }
  if (r < 0 || full > w * h * 0.97) return null;
  const pw = r - l + 1, ph = Math.min(b - t + 1, Math.round(pw * 1.32));
  return { x: Math.max(0, l - 1) / k, y: Math.max(0, t - 2) / k, w: Math.min(w, pw + 2) / k, h: Math.min(h - t, ph + 2) / k };
}

async function make(url) {
  const answer = await fetch(url);
  if (!answer.ok) throw new Error(String(answer.status));
  const img = await createImageBitmap(await answer.blob());
  const p = person(img);
  if (!p) return null;
  const pad = 14, s = Math.min(1.6, 940 / p.w, 1240 / p.h), w = Math.round(p.w * s) + pad * 2, h = Math.round(p.h * s) + pad;
  const c = new OffscreenCanvas(w, h), x = c.getContext("2d", { willReadFrequently: true });
  x.imageSmoothingQuality = "high";
  x.drawImage(img, p.x, p.y, p.w, p.h, pad, pad, w - pad * 2, h - pad);
  const im = x.getImageData(0, 0, w, h), d = im.data, n = w * h, own = new ImageData(new Uint8ClampedArray(d), w, h), e = own.data;
  let al = new Float32Array(n);
  const g = new Float32Array(n), seen = new Uint32Array(256);
  let count = 0;
  for (let i = 0; i < n; i++) {
    al[i] = d[i * 4 + 3] / 255;
    g[i] = (d[i * 4] * 0.42 + d[i * 4 + 1] * 0.38 + d[i * 4 + 2] * 0.2) / 255;
    if (al[i] > 0.9) { seen[Math.round(g[i] * 255)]++; count++; }
  }
  // the darkest and the brightest of the photo decide the range, so any light works
  const level = (q) => { let sum = 0, v = 0; while (v < 255 && (sum += seen[v]) < count * q) v++; return v / 255; };
  const lo = level(0.02), range = Math.max(0.3, level(0.985) - lo);
  al = blur(al, w, h, 1);
  for (let i = 0; i < n; i++) al[i] = clip((al[i] - 0.52) / 0.42); // trims the pale fringe a cut-out leaves
  const soft = blur(al, w, h, 12);
  for (let y = 0; y < h; y++) {
    const low = 1 - 0.42 * smooth((y / h - 0.36) / 0.4), fade = smooth((1 - y / h) / 0.2);
    for (let i = 0; i < w; i++) {
      const o = y * w + i, a = al[o];
      if (!a) { d[o * 4 + 3] = 0; e[o * 4 + 3] = 0; continue; }
      const v = clip((g[o] - lo) / range), tone = (smooth(v) * 0.5 + v * 0.42) * low + 0.012;
      const side = soft[o - (i > 1 ? 2 : 0)] - soft[o + (i < w - 2 ? 2 : 0)]; // which way the edge looks
      const rim = Math.pow(clip((1 - soft[o]) * 2), 1.7), hot = rim * (clip(side * 18) + clip(-side * 18) * 0.6 + 0.12) * (0.45 + 0.8 * tone);
      const keep = tone * (1 - 0.45 * rim);
      d[o * 4] = 255 * clip(keep + hot); d[o * 4 + 1] = 255 * clip(keep * 0.985 + hot * 0.27); d[o * 4 + 2] = 255 * clip(keep * 0.98 + hot * 0.1);
      d[o * 4 + 3] = 255 * a * fade;
      // the same picture in its own colours, with the same light on its edges
      e[o * 4] += 255 * hot * 0.8; e[o * 4 + 1] = e[o * 4 + 1] * (1 - 0.4 * rim) + 255 * hot * 0.2; e[o * 4 + 2] = e[o * 4 + 2] * (1 - 0.4 * rim) + 255 * hot * 0.08;
      e[o * 4 + 3] = 255 * a * fade;
    }
  }
  const save = async (data) => { x.putImageData(data, 0, 0); return c.convertToBlob({ type: "image/webp", quality: 0.88 }); };
  return [await save(im), await save(own)];
}

self.onmessage = async (e) => {
  try { self.postMessage(await make(e.data)); } catch { self.postMessage(null); }
};
