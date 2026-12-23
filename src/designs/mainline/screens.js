/* A project without a photo gets a small screen drawn from what it does, in the colours of the line.
   The same drawing is used flat on the page and on the 3D devices. */
const INK = "#0d1b26", PAPER = "#f4f7f8", LINE = "#d5dee2";
export const FONT = '"Anek Latin", "Anek Devanagari", system-ui, sans-serif';

const box = (g, x, y, w, h, r, fill) => { g.fillStyle = fill; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
const dot = (g, x, y, r, fill) => { g.fillStyle = fill; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
const path = (g, pts, color, width) => { g.strokeStyle = color; g.lineWidth = width; g.lineCap = g.lineJoin = "round"; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };

/* each draws into a W × H area below the header; u is one unit of size */
const BODY = {
  map(g, W, H, u, [a, b]) {
    box(g, 0, 0, W, H, 0, "#dfeae6");
    for (let i = -1; i < 7; i++) { path(g, [[i * u * 5, 0], [i * u * 5 + u * 3, H]], "#ffffff", u * 0.9); path(g, [[0, i * u * 6 + u * 2], [W, i * u * 6]], "#ffffff", u * 0.9); }
    path(g, [[W * 0.2, H * 0.72], [W * 0.2, H * 0.48], [W * 0.62, H * 0.44], [W * 0.72, H * 0.2]], a, u * 0.9);
    dot(g, W * 0.2, H * 0.72, u * 1.1, INK); dot(g, W * 0.72, H * 0.2, u * 1.5, b); dot(g, W * 0.72, H * 0.2, u * 0.6, "#fff");
    box(g, u, H - u * 7.5, W - u * 2, u * 6.5, u * 1.2, "#fff"); box(g, u * 2, H - u * 6.4, W * 0.5, u, u, INK); box(g, u * 2, H - u * 4, W - u * 4, u * 2.1, u, a);
  },
  shop(g, W, H, u, [a, b, c]) {
    const n = W > H ? 4 : 2, s = (W - u * (n + 1)) / n;
    box(g, u, u, W - u * 2, u * 6, u, a); box(g, u * 2, u * 2.2, W * 0.36, u, u, "#fff"); box(g, u * 2, u * 4, W * 0.2, u * 1.6, u, b); dot(g, W * 0.78, u * 4, u * 2.1, c);
    for (let i = 0; i < n * 4; i++) { const x = u + (i % n) * (s + u), y = u * 8 + ((i / n) | 0) * (s * 1.05 + u); box(g, x, y, s, s * 0.72, u * 0.7, [LINE, b, c, a][(i * 3) % 4]); box(g, x, y + s * 0.78, s * 0.7, u * 0.6, u, INK); box(g, x, y + s * 0.78 + u, s * 0.4, u * 0.6, u, LINE); }
  },
  money(g, W, H, u, [a, b, c]) {
    box(g, u, u, W - u * 2, u * 7, u * 1.2, INK); box(g, u * 2, u * 2.4, W * 0.24, u * 0.7, u, "#7d8f9b"); box(g, u * 2, u * 4, W * 0.46, u * 1.6, u * 0.4, "#fff");
    [0.4, 0.7, 0.5, 0.95, 0.62, 0.8].forEach((v, i) => box(g, u + (i * (W - u * 2)) / 6, u * 18 - v * u * 8, (W - u * 2) / 6 - u * 0.6, v * u * 8, u * 0.4, [a, a, a, b, a, c][i]));
    for (let i = 0; i < 6; i++) { const y = u * 20 + i * u * 3.4; dot(g, u * 2.2, y + u, u * 1.1, [b, a, c][i % 3]); box(g, u * 4.4, y + u * 0.6, W * 0.3, u * 0.8, u, INK); box(g, W - u * 6, y + u * 0.6, u * 5, u * 0.8, u, i % 2 ? "#0b7a4f" : "#d8321c"); }
  },
  tasks(g, W, H, u, [a, b]) {
    for (let i = 0; i < 8; i++) { const y = u + i * u * 4.4; box(g, u, y, W - u * 2, u * 3.7, u, "#fff"); box(g, u * 1.9, y + u * 0.95, u * 1.8, u * 1.8, u * 0.5, i < 3 ? a : LINE); if (i < 3) path(g, [[u * 2.3, y + u * 1.9], [u * 2.7, y + u * 2.3], [u * 3.4, y + u * 1.4]], "#fff", u * 0.35); box(g, u * 4.8, y + u * 1.4, (W - u * 9) * [0.8, 0.5, 0.7, 0.9, 0.6][i % 5], u * 0.9, u, i < 3 ? LINE : INK); if (i === 4) dot(g, W - u * 2.6, y + u * 1.85, u * 0.7, b); }
  },
  people(g, W, H, u, [a, b, c]) {
    for (let i = 0; i < 9; i++) { const mine = i % 3 === 1, w = (W - u * 6) * [0.7, 0.55, 0.85, 0.4][i % 4], y = u + i * u * 4; if (!mine) dot(g, u * 2, y + u * 1.5, u * 1.1, [b, c][i % 2]); box(g, mine ? W - u - w : u * 3.8, y, w, u * 3, u * 1.3, mine ? a : "#fff"); box(g, (mine ? W - u - w : u * 3.8) + u, y + u * 1.1, w - u * 2, u * 0.8, u, mine ? "#ffffffcc" : LINE); }
  },
  learn(g, W, H, u, [a, b, c]) {
    box(g, u, u, W - u * 2, u * 9, u, INK); g.fillStyle = "#fff"; g.beginPath(); g.moveTo(W / 2 - u * 1.2, u * 3.8); g.lineTo(W / 2 + u * 1.8, u * 5.5); g.lineTo(W / 2 - u * 1.2, u * 7.2); g.fill(); box(g, u * 2, u * 8.5, W - u * 4, u * 0.4, u, "#ffffff44"); box(g, u * 2, u * 8.5, W * 0.4, u * 0.4, u, b);
    for (let i = 0; i < 7; i++) { const y = u * 11.4 + i * u * 4; box(g, u, y, W - u * 2, u * 3.4, u * 0.8, "#fff"); box(g, u * 1.8, y + u * 0.7, u * 2, u * 2, u * 0.5, [a, b, c][i % 3]); box(g, u * 4.8, y + u * 0.8, W * 0.4, u * 0.7, u, INK); box(g, u * 4.8, y + u * 2, (W - u * 8) * [0.9, 0.6, 0.3, 0.1][i % 4], u * 0.4, u, a); }
  },
  charts(g, W, H, u, [a, b, c]) {
    const n = W > H ? 4 : 2, s = (W - u * (n + 1)) / n;
    for (let i = 0; i < n; i++) { box(g, u + i * (s + u), u, s, u * 4.6, u * 0.8, i ? "#fff" : a); box(g, u * 2 + i * (s + u), u * 2, s * 0.4, u * 0.6, u, i ? LINE : "#ffffff99"); box(g, u * 2 + i * (s + u), u * 3.3, s * 0.56, u * 1.2, u * 0.3, i ? INK : "#fff"); }
    box(g, u, u * 6.6, W - u * 2, u * 11, u, "#fff");
    path(g, [0.6, 0.45, 0.55, 0.3, 0.38, 0.15].map((v, i) => [u * 2.4 + (i * (W - u * 4.8)) / 5, u * 8 + v * u * 11]), a, u * 0.6); path(g, [0.7, 0.66, 0.5, 0.56, 0.42, 0.5].map((v, i) => [u * 2.4 + (i * (W - u * 4.8)) / 5, u * 8 + v * u * 11]), b, u * 0.6);
    for (let i = 0; i < 6; i++) { box(g, u, u * 18.6 + i * u * 2.8, W - u * 2, u * 2.3, u * 0.5, "#fff"); box(g, u * 2, u * 19.4 + i * u * 2.8, W * 0.3, u * 0.7, u, INK); box(g, W - u * 5.4, u * 19.1 + i * u * 2.8, u * 3.6, u * 1.3, u, [b, c, a][i % 3]); }
  },
  site(g, W, H, u, [a, b, c]) {
    box(g, 0, 0, W, H * 0.62, 0, a); box(g, u * 2, u * 3, W * 0.42, u * 2, u * 0.4, "#fff"); box(g, u * 2, u * 6, W * 0.3, u * 2, u * 0.4, "#fff"); box(g, u * 2, u * 10, u * 7, u * 2.2, u * 1.2, b); box(g, W * 0.56, u * 2.4, W * 0.36, H * 0.5, u, c); dot(g, W * 0.74, H * 0.3, u * 3, b);
    for (let i = 0; i < 3; i++) box(g, u * 2 + (i * (W - u * 3)) / 3, H * 0.68, (W - u * 6) / 3, H * 0.26, u * 0.8, "#fff");
  },
};
/* What I do away from the desk is not an app, so it gets a poster instead of a screen */
const POSTER = {
  ball(g, W, H, r, [a, b]) {
    box(g, 0, 0, W, H, 0, "#0b7a4f"); for (let i = 0; i < 8; i += 2) box(g, (i * W) / 8, 0, W / 8, H, 0, "#0a6b45");
    path(g, [[W / 2, 0], [W / 2, H]], "#ffffff88", r * 0.06); g.beginPath(); g.arc(W / 2, H / 2, r * 1.35, 0, 7); g.stroke();
    dot(g, W / 2, H / 2, r * 0.82, "#fff");
    const at = (k, d) => [W / 2 + Math.sin((k * Math.PI) / 2.5) * d, H / 2 - Math.cos((k * Math.PI) / 2.5) * d];
    g.fillStyle = INK; g.beginPath(); [0, 1, 2, 3, 4].forEach((k) => g.lineTo(...at(k, r * 0.32))); g.fill();
    [0, 1, 2, 3, 4].forEach((k) => { path(g, [at(k, r * 0.32), at(k, r * 0.62)], INK, r * 0.06); dot(g, ...at(k, r * 0.68), r * 0.13, INK); });
    dot(g, W * 0.12, H * 0.16, r * 0.1, b); dot(g, W * 0.88, H * 0.84, r * 0.1, a);
  },
  game(g, W, H, r, [, b]) {
    box(g, 0, 0, W, H, 0, "#1746c2");
    const [x, y] = [W / 2, H / 2];
    path(g, [[x, y - r * 0.6], [x, y - r * 0.95], [x + r * 0.5, y - r * 1.05], [x + r * 0.5, 0]], b, r * 0.08);
    box(g, x - r * 1.3, y - r * 0.62, r * 2.6, r * 1.24, r * 0.6, INK);
    box(g, x - r * 0.98, y - r * 0.1, r * 0.64, r * 0.2, r * 0.05, "#fff"); box(g, x - r * 0.76, y - r * 0.32, r * 0.2, r * 0.64, r * 0.05, "#fff");
    [[0.66, -0.24, "#ffc917"], [0.9, 0, "#d8321c"], [0.66, 0.24, "#6fe39f"], [0.42, 0, "#a9dcef"]].forEach(([dx, dy, c]) => dot(g, x + r * dx, y + r * dy, r * 0.12, c));
  },
  books(g, W, H, r) {
    box(g, 0, 0, W, H, 0, "#f3a6bd"); const base = H / 2 + r * 0.95;
    [[-1.3, 1.6, "#1746c2"], [-0.86, 1.9, "#ffc917"], [-0.42, 1.45, "#0b7a4f"], [0.02, 1.75, "#d8321c"]].forEach(([x, h, c]) => { box(g, W / 2 + x * r, base - h * r, r * 0.4, h * r, r * 0.05, c); box(g, W / 2 + (x + 0.08) * r, base - h * r + r * 0.2, r * 0.24, r * 0.1, r * 0.03, "#fff"); });
    g.save(); g.translate(W / 2 + r * 0.9, base); g.rotate(-0.24); box(g, 0, -r * 1.7, r * 0.4, r * 1.7, r * 0.05, INK); g.restore(); box(g, W / 2 - r * 1.7, base, r * 3.4, r * 0.12, r * 0.05, INK);
  },
  film(g, W, H, r) {
    box(g, 0, 0, W, H, 0, "#ffc917"); const [x, y] = [W / 2 - r * 1.3, H / 2 - r * 0.35];
    box(g, x, y, r * 2.6, r * 1.35, r * 0.1, INK); g.save(); g.translate(x, y - r * 0.06); g.rotate(-0.16); box(g, 0, -r * 0.36, r * 2.6, r * 0.36, r * 0.06, INK);
    for (let i = 0; i < 4; i++) { g.fillStyle = "#fff"; g.beginPath(); g.moveTo(r * (0.2 + i * 0.62), 0); g.lineTo(r * (0.42 + i * 0.62), -r * 0.36); g.lineTo(r * (0.7 + i * 0.62), -r * 0.36); g.lineTo(r * (0.48 + i * 0.62), 0); g.fill(); } g.restore();
    g.fillStyle = "#d8321c"; g.beginPath(); g.moveTo(W / 2 - r * 0.22, y + r * 0.35); g.lineTo(W / 2 + r * 0.38, y + r * 0.68); g.lineTo(W / 2 - r * 0.22, y + r * 1.01); g.fill();
  },
};
const HOBBY = [[/football|cricket|sport/i, "ball"], [/gam(e|ing)/i, "game"], [/documentar|film|movie|histor/i, "film"], [/book|read|fiction/i, "books"]];
const RULES = [
  [/deliver|travel|map|ride|voyage|hotel/i, "map"], [/store|shop|order|laundry|commerce/i, "shop"], [/ledger|khata|expense|money|invoice/i, "money"],
  [/school|teacher|student|course|class/i, "learn"], [/to-?do|task|note/i, "tasks"], [/partner|chat|social|friend/i, "people"], [/dashboard|admin/i, "charts"],
];
export function drawScreen(g, W, H, p, paint) {
  const phone = H > W;
  const u = phone ? W / 20 : W / 48;
  const main = [paint.bg, paint.word, paint.side].find((c) => c !== "#ffc917" && c !== "#a9dcef" && c !== "#f3a6bd") || INK;
  const colors = [main, "#ffc917", paint.pop[1] === "#ffffff" ? paint.pop[2] : paint.pop[1]];
  const find = (rules, s) => rules.find(([re]) => re.test(s))?.[1];
  const poster = p.status === "info" && (find(HOBBY, p.title.en) || find(HOBBY, p.desc.en));
  if (poster) { g.save(); POSTER[poster](g, W, H, Math.min(W * 0.27, H * 0.3), colors); g.restore(); return; }
  const kind = (/dashboard|admin/i.test(p.title.en) && "charts") || find(RULES, p.title.en) || find(RULES, p.desc.en) || (phone ? "tasks" : "site");
  g.save();
  box(g, 0, 0, W, H, 0, PAPER);
  const head = u * (phone ? 6.4 : 3.4);
  box(g, 0, 0, W, head, 0, "#ffffff");
  g.fillStyle = INK; g.textBaseline = "middle"; g.font = `700 ${u * (phone ? 2 : 1.5)}px ${FONT}`;
  g.fillText(p.title.en, u * 1.3, head - u * (phone ? 2 : 1.6), W * 0.7);
  dot(g, W - u * 2.4, head - u * (phone ? 2.1 : 1.7), u * (phone ? 1.1 : 0.9), main);
  g.beginPath(); g.rect(0, head, W, H - head); g.clip();
  g.translate(0, head);
  BODY[kind](g, W, H - head, u, colors);
  g.restore();
}
/** Shows a whole photo on the screen, with dark glass left over where its shape differs. */
export function drawPhoto(g, W, H, img) {
  const s = Math.min(W / img.naturalWidth, H / img.naturalHeight);
  const [w, h] = [img.naturalWidth * s, img.naturalHeight * s];
  g.fillStyle = "#10171d"; g.fillRect(0, 0, W, H);
  g.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
}
