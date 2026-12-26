import { db, notPip, readAll } from "./api";
import { tools } from "./ai";
import { DAY, p75 } from "./stats";
import { AREAS, TABLE_NAMES, titleOf } from "./schema";
import { designById } from "../designs/registry";

/* Looks over the live site: links, pictures, missing text, speed and errors.
   Every finding is { level: "bad" | "warn", group, title, detail, target } where target opens the place to fix it. */
const KEY = "kg_health";
export const lastCheck = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };

const MB = 1048576;
const areaOf = (table) => AREAS.find((a) => a.tables?.includes(table));
const isOff = (r) => r.visible === false || r.enabled === false;

/** Every address used in the saved content, with the row it comes from. */
function addresses(saved) {
  const out = { links: [], pictures: [], videos: [] };
  for (const [table, rows] of Object.entries(saved)) {
    if (!areaOf(table) || table === "site_settings") continue;
    for (const row of rows) {
      if (isOff(row)) continue;
      for (const [k, v] of Object.entries(row)) {
        if (typeof v !== "string" || !v || /\s/.test(v)) continue;
        const kind = /video/.test(k) ? "videos" : /(image|photo|cover|cutout|poster)/.test(k) ? "pictures" : /^https?:\/\//i.test(v) ? "links" : null;
        if (kind && (/^https?:\/\//i.test(v) || v.startsWith("/"))) out[kind].push({ url: v, table, row });
      }
    }
  }
  return out;
}

const place = ({ table, row }) => ({ page: "editor", area: areaOf(table).id, table, row: "key" in row ? row.key : row.id });
const where = ({ table, row }) => `${TABLE_NAMES[table] || areaOf(table).name}: ${titleOf(row)}`;

async function pool(list, n, job) {
  const left = [...list];
  await Promise.all(Array.from({ length: n }, async () => { while (left.length) await job(left.shift()); }));
}
const within = (ms, start) => new Promise((done) => { const id = setTimeout(() => done("slow"), ms); start((v) => { clearTimeout(id); done(v); }); });
const opens = (url, kind) => within(20000, (done) => {
  if (kind === "pictures") Object.assign(new Image(), { onload: () => done("ok"), onerror: () => done("bad"), src: url });
  else Object.assign(document.createElement("video"), { preload: "metadata", muted: true, onloadedmetadata: () => done("ok"), onerror: () => done("bad"), src: url });
});
const weigh = (url) => fetch(url, { method: "HEAD", signal: AbortSignal.timeout(9000) }).then((r) => Number(r.headers.get("content-length")) || 0, () => 0);

async function checkLinks(list, add) {
  const by = list.reduce((m, l) => m.set(l.url, [...(m.get(l.url) || []), l]), new Map());
  const urls = [...by.keys()];
  if (!urls.length) return false;
  const report = (url, level, detail) => {
    const [one, ...more] = by.get(url);
    add({ level, group: "Links", title: where(one), detail: `${url} ${detail}${more.length ? ` Also used in ${more.map(where).join(" and ")}.` : ""}`, target: place(one) });
  };
  try {
    const { links } = await tools({ action: "links", urls });
    for (const { url, status, problem } of links) {
      if (problem === "slow") report(url, "warn", "took longer than 9 seconds.");
      else if (problem) report(url, "bad", "does not answer.");
      // many big sites refuse every robot: that says nothing about the link
      else if (status === 404 || status === 410) report(url, "bad", "says the page does not exist (404).");
      else if (status >= 500 && status < 600) report(url, "bad", `is failing (${status}).`);
    }
    return true;
  } catch {
    // without the server function a browser can only tell whether anything answers at all
    await pool(urls, 6, async (url) => {
      try { await fetch(url, { mode: "no-cors", redirect: "follow", signal: AbortSignal.timeout(12000) }); } catch (e) {
        if (navigator.onLine) report(url, e.name === "TimeoutError" ? "warn" : "bad", e.name === "TimeoutError" ? "took longer than 12 seconds." : "does not answer.");
      }
    });
    return false;
  }
}

async function checkMedia(list, kind, add) {
  const seen = new Set();
  const heavy = kind === "pictures" ? 1.5 : 20;
  await pool(list.filter((m) => !seen.has(m.url) && seen.add(m.url)), 5, async (m) => {
    const [state, bytes] = await Promise.all([opens(m.url, kind), weigh(m.url)]);
    const one = kind === "pictures" ? "Picture" : "Video";
    if (state === "bad") add({ level: "bad", group: "Photos and videos", title: where(m), detail: `${one} does not open: ${m.url}`, target: place(m) });
    else if (state === "slow") add({ level: "warn", group: "Photos and videos", title: where(m), detail: `${one} took longer than 20 seconds.`, target: place(m) });
    else if (bytes > heavy * MB) add({ level: "warn", group: "Photos and videos", title: where(m), detail: `${one} is ${(bytes / MB).toFixed(1)} MB. Under ${heavy} MB opens faster on phones.`, target: place(m) });
  });
}

function checkText(saved, add) {
  for (const row of saved.projects.filter((r) => !isOff(r))) {
    const at = { table: "projects", row };
    const miss = [["image_url", "a photo", !row.video_url], ["desc_en", "a description", true], ["title_hi", "its Hindi title", true], ["desc_hi", "its Hindi description", !!row.desc_en]]
      .filter(([k, , when]) => k in row && when && !String(row[k] || "").trim()).map(([, text]) => text);
    if (miss.length) add({ level: "warn", group: "Missing", title: where(at), detail: `Has no ${miss.join(", ").replace(/, ([^,]*)$/, " and $1").replace(/^a |(?<=and )a /g, "")}.`, target: place(at) });
  }
  const words = saved.ui_strings.filter((r) => r.en && !r.hi);
  if (words.length) add({ level: "warn", group: "Missing", title: "All wording", detail: `${words.length} ${words.length === 1 ? "text has" : "texts have"} no Hindi yet, for example “${words[0].en.slice(0, 60)}”.`, target: { page: "editor", area: "words", q: words[0].key } });
}

const SPEED = [["lcp", "The main content takes", 2500, 4000, (v) => `${(v / 1000).toFixed(1)} s`], ["inp", "A tap is answered after", 200, 500, (v) => `${v} ms`], ["cls", "The page jumps while loading, by", 0.1, 0.25, (v) => v.toFixed(2)]];
function checkSpeed(visits, add) {
  const week = Date.now() - 7 * DAY;
  const groups = visits.reduce((m, v) => { (m[v.design || "classic"] ||= []).push(v); return m; }, {});
  // for people who came through the front door the first screen was the door, whichever design they chose after it
  const door = visits.filter((v) => v.vitals?.door != null).map((v) => ({ ...v, vitals: { lcp: v.vitals.door } }));
  if (door.length) groups.door = door;
  for (const [design, list] of Object.entries(groups)) {
    for (const [k, text, fair, poor, say] of SPEED) {
      const of = (rows) => rows.map((v) => v.vitals?.[k]).filter((x) => x != null);
      const now = of(list.filter((v) => new Date(v.started_at) >= week));
      const before = of(list.filter((v) => new Date(v.started_at) < week));
      if (now.length < 4) continue; // one slow phone is not a slow page
      const v = p75(now);
      const was = before.length >= 4 ? p75(before) : null;
      const slower = was != null && v > was * 1.3 && v > fair * 0.6;
      if (v > fair || slower) add({
        level: v > poor ? "bad" : "warn", group: "Speed", title: design === "door" ? "Front door" : designById(design).name,
        detail: `${text} ${say(v)} for one in four visitors. ${slower ? `The week before it was ${say(was)}.` : `Good is under ${say(fair)}.`}`, target: { page: "analytics" },
      });
    }
  }
}

function checkErrors(events, add) {
  const by = new Map();
  for (const e of events) { const k = e.name || "Unknown error"; by.set(k, { n: (by.get(k)?.n || 0) + 1, design: e.design }); }
  for (const [name, { n, design }] of [...by].sort((a, b) => b[1].n - a[1].n).slice(0, 5))
    add({ level: n >= 5 ? "bad" : "warn", group: "Errors", title: `${n === 1 ? "Once" : `${n} times`} in 7 days${design ? `, ${designById(design).name}` : ""}`, detail: name.slice(0, 220), target: { page: "analytics" } });
}

/** Runs everything. `step` is told what is being looked at. */
export async function checkSite(saved, step) {
  const items = [];
  const add = (i) => items.push(i);
  const notes = [];
  const { links, pictures, videos } = addresses(saved);
  step("Opening every link");
  const full = await checkLinks(links, add);
  if (links.length && !full) notes.push("Links were only checked from this browser, which cannot see “page not found”. Deploy the admin-tools function for the full check.");
  step("Opening every photo and video");
  await checkMedia(pictures, "pictures", add);
  await checkMedia(videos, "videos", add);
  checkText(saved, add);
  step("Reading speed and errors");
  const from = (days) => new Date(Date.now() - days * DAY).toISOString();
  try {
    const [visits, events] = await Promise.all([
      readAll(() => notPip(db.from("site_visits").select("design,started_at,vitals")).gte("started_at", from(14)).order("started_at", { ascending: false }), 5000),
      readAll(() => notPip(db.from("visit_events").select("name,design,at")).eq("kind", "error").gte("at", from(7)).order("at", { ascending: false }), 1000),
    ]);
    checkSpeed(visits, add);
    checkErrors(events, add);
  } catch (e) { notes.push(`Speed and errors could not be read: ${e.message}`); }
  items.sort((a, b) => (a.level === b.level ? 0 : a.level === "bad" ? -1 : 1));
  const result = { at: Date.now(), items, notes, counts: { Links: new Set(links.map((l) => l.url)).size, "Photos and videos": new Set([...pictures, ...videos].map((l) => l.url)).size, Projects: saved.projects.filter((r) => !isOff(r)).length } };
  try { localStorage.setItem(KEY, JSON.stringify(result)); } catch { /* private window */ }
  return result;
}
