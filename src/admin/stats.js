/** Turns raw visits into the numbers the analytics pages show. */
export const DEVICES = [["desktop", "Desktop"], ["phone", "Phone"], ["tablet", "Tablet"]];
export const DAY = 864e5;

export const num = (n) => Math.round(n).toLocaleString("en-US");
export const pct = (a, b) => (b ? `${Math.round((a / b) * 100)}%` : "0%");
export const time = (s) => (s < 60 ? `${Math.round(s)}s` : s < 3600 ? `${Math.floor(s / 60)}m ${Math.round(s % 60)}s` : `${Math.floor(s / 3600)}h ${Math.round((s % 3600) / 60)}m`);
export const ago = (d) => {
  const s = (Date.now() - new Date(d)) / 1000;
  return s < 60 ? "now" : s < 3600 ? `${Math.floor(s / 60)} min ago` : s < 86400 ? `${Math.floor(s / 3600)} h ago` : new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
};
const REGION = new Intl.DisplayNames(["en"], { type: "region" });
export const country = (c) => {
  if (!c || !/^[A-Z]{2}$/.test(c) || c === "XX") return "Unknown";
  try { return REGION.of(c); } catch { return c; }
};
export const sourceOf = (v) => {
  const s = (v.utm_source || v.referrer || "").toLowerCase();
  if (!s) return "Direct";
  for (const [re, name] of [[/instagram/, "Instagram"], [/linkedin|lnkd/, "LinkedIn"], [/google/, "Google"], [/whatsapp|wa\.me/, "WhatsApp"], [/^t\.co|twitter|^x(\.com)?$/, "X"], [/github/, "GitHub"], [/facebook|^fb/, "Facebook"], [/bing/, "Bing"]])
    if (re.test(s)) return name;
  return v.utm_source || v.referrer;
};
export const personOf = (v) => v.visitor || v.id;

const avg = (list, f) => (list.length ? list.reduce((s, v) => s + f(v), 0) / list.length : 0);
export const p75 = (list) => (list.length ? [...list].sort((a, b) => a - b)[Math.floor((list.length - 1) * 0.75)] : null);

export function count(list, f, limit = 8) {
  const m = new Map();
  for (const v of list) { const k = f(v) || "Unknown"; m.set(k, (m.get(k) || 0) + 1); }
  const all = [...m].sort((a, b) => b[1] - a[1]);
  const rest = all.slice(limit).reduce((s, [, n]) => s + n, 0);
  return rest ? [...all.slice(0, limit), ["Other", rest]] : all.slice(0, limit);
}

export const summary = (list) => ({
  visits: list.length,
  people: new Set(list.map(personOf)).size,
  active: avg(list, (v) => v.active_secs),
  depth: avg(list, (v) => v.depth),
  // stayed ten seconds, or read a second section
  engaged: list.length ? (list.filter((v) => v.active_secs >= 10 || Object.keys(v.sections || {}).length > 1).length / list.length) * 100 : 0,
});

/** Visits and people per day (per hour for a single day). */
export function timeline(list, days) {
  const hourly = days === 1;
  const size = hourly ? 36e5 : DAY;
  const start = new Date();
  if (hourly) start.setMinutes(0, 0, 0); else start.setHours(0, 0, 0, 0);
  const n = hourly ? 24 : days;
  const slots = Array.from({ length: n }, (_, i) => {
    const at = new Date(start);
    if (hourly) at.setTime(at.getTime() - (n - 1 - i) * size); else at.setDate(at.getDate() - (n - 1 - i));
    return { at: at.getTime(), visits: 0, who: new Set() };
  });
  for (const v of list) {
    const t = new Date(v.started_at).getTime();
    let i = Math.min(n - 1, Math.max(0, Math.floor((t - slots[0].at) / size)));
    while (i > 0 && t < slots[i].at) i--;
    while (i < n - 1 && t >= slots[i + 1].at) i++;
    if (t < slots[0].at) continue;
    slots[i].visits++;
    slots[i].who.add(personOf(v));
  }
  return slots.map((s) => ({
    label: new Date(s.at).toLocaleString("en-GB", hourly ? { hour: "2-digit", minute: "2-digit" } : { day: "numeric", month: "short" }),
    visits: s.visits, people: s.who.size,
  }));
}
