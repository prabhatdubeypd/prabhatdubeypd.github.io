/* First-party visitor analytics, shown in the admin (supabase/admin-setup.sql holds the tables).
   Every visit: device, browser, source, sections read, time and scroll depth. No cookies, IP or typed text.
   Only after "Accept": a returning-visitor id, click positions (heatmaps) and session recordings. */
import { getConsent } from "./analytics";
import { again } from "./place";
import { isPreview } from "./preview";
import { loadSiteSettings } from "./siteExtras";

const VISIT = "kg_visit";
const VISITOR = "kg_visitor";
const IDLE = 30 * 60e3; // a new visit starts after half an hour away
const FLUSH = 10e3;
const RECORD_FOR = 5 * 60e3;
const ENDPOINT = `${import.meta.env.VITE_SUPABASE_URL}/rest/v1/rpc/track_visit`;
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;
const INTERACTIVE = "a,button,input,textarea,select,label,summary,canvas,video,[role=button],[tabindex]";

const S = {
  id: null, first: null, events: [], sections: {}, vitals: {}, active: 0, depth: 0,
  replay: [], seq: 0, stopRecording: null, dirty: true,
};
const agreed = () => getConsent() === "granted";
const push = (k, n, extra) => {
  if (S.events.length < 60) S.events.push({ k, n: n == null ? null : String(n).slice(0, 120), t: Date.now(), ...extra });
  S.dirty = true;
};

function blocked() {
  try {
    if (isPreview || navigator.webdriver || !KEY) return true;
    if (/bot|crawl|spider|headless|lighthouse|preview/i.test(navigator.userAgent)) return true;
    if (localStorage.getItem("kg_owner") === "1") return true;
    return /^(localhost|127\.|192\.168\.)/.test(location.hostname) && localStorage.getItem("kg_debug") !== "1";
  } catch { return true; }
}

function visitId() {
  try {
    const old = JSON.parse(sessionStorage.getItem(VISIT) || "null");
    if (old && Date.now() - old.at < IDLE) return Object.assign(S, { seq: old.seq || 0, active: old.active || 0, sections: old.sections || {} }), old.id;
  } catch { /* start a new one */ }
  return crypto.randomUUID();
}
const remember = () => {
  try { sessionStorage.setItem(VISIT, JSON.stringify({ id: S.id, at: Date.now(), seq: S.seq, active: S.active, sections: S.sections })); } catch { /* ignore */ }
};
function visitorId() {
  if (!agreed()) return null;
  try {
    let v = localStorage.getItem(VISITOR);
    if (!v) localStorage.setItem(VISITOR, (v = crypto.randomUUID()));
    return v;
  } catch { return null; }
}

export function readDevice(ua = navigator.userAgent, touch = navigator.maxTouchPoints, width = Math.min(screen.width, screen.height)) {
  const ipad = /iPad/.test(ua) || (/Macintosh/.test(ua) && touch > 1);
  const android = /Android/.test(ua);
  const device = ipad || (android && !/Mobile/.test(ua)) || /Tablet/.test(ua) ? "tablet"
    : /Mobi|iPhone|iPod/.test(ua) || (android && width < 600) ? "phone" : "desktop";
  const os = ipad ? "iPadOS" : /iPhone|iPod/.test(ua) ? "iOS" : android ? "Android" : /CrOS/.test(ua) ? "ChromeOS"
    : /Windows/.test(ua) ? "Windows" : /Mac OS X/.test(ua) ? "macOS" : /Linux/.test(ua) ? "Linux" : "Other";
  const browser = /Instagram/.test(ua) ? "Instagram" : /LinkedInApp/.test(ua) ? "LinkedIn" : /FBAN|FBAV/.test(ua) ? "Facebook"
    : /Edg/.test(ua) ? "Edge" : /OPR|Opera/.test(ua) ? "Opera" : /SamsungBrowser/.test(ua) ? "Samsung" : /Firefox|FxiOS/.test(ua) ? "Firefox"
    : /Chrome|CriOS/.test(ua) ? "Chrome" : /Safari/.test(ua) ? "Safari" : "Other";
  return { device, os, browser };
}

function firstFacts(design) {
  const q = new URLSearchParams(location.search);
  let referrer = null;
  try {
    const u = new URL(document.referrer);
    if (u.hostname !== location.hostname) referrer = u.hostname.replace(/^www\./, "");
  } catch { /* typed the address */ }
  return {
    ...readDevice(), screen: `${screen.width}x${screen.height}`, vw: window.innerWidth, lang: navigator.language,
    tz: Intl.DateTimeFormat().resolvedOptions().timeZone, referrer,
    utm_source: q.get("utm_source") || q.get("src"), utm_medium: q.get("utm_medium"), utm_campaign: q.get("utm_campaign"),
    landing: location.pathname + location.hash, design,
    theme: document.documentElement.classList.contains("dark") ? "dark" : "light",
  };
}

async function squeeze(list) {
  const stream = new Blob([JSON.stringify(list)]).stream().pipeThrough(new CompressionStream("gzip"));
  const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
  let s = "";
  for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode(...bytes.subarray(i, i + 32768));
  return btoa(s);
}

function send(extra = {}, last = false) {
  const now = Date.now();
  const p = {
    id: S.id, visitor: visitorId(), first: S.first, active: Math.round(S.active), depth: S.depth, sections: S.sections, vitals: S.vitals,
    events: S.events.map(({ t, ...e }) => ({ ...e, ago: Math.round((now - t) / 1000) })), ...extra,
  };
  S.events = [];
  S.dirty = false;
  remember();
  return fetch(ENDPOINT, {
    method: "POST", keepalive: last,
    headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ p }),
  }).then((r) => { if (r.status === 404) S.off = true; }, () => {}); // the tables are not set up: stop asking
}

async function flush(last = false) {
  if (S.off) return;
  if (last || !S.replay.length) { if (S.dirty) send({}, last); return; }
  const chunk = S.replay;
  S.replay = [];
  const seq = S.seq++;
  try { send({ replay: await squeeze(chunk), seq }); } catch { send(); }
}

async function record(options) {
  if (S.stopRecording || !agreed() || options.replay === false || typeof CompressionStream === "undefined") return;
  if (Math.random() * 100 >= (options.sample ?? 100)) return;
  S.stopRecording = () => {};
  const { record: rr } = await import("rrweb");
  S.stopRecording = rr({
    emit: (e) => { S.replay.push(e); S.dirty = true; },
    maskAllInputs: true, // nothing typed is ever recorded
    blockSelector: "iframe,[data-private]",
    slimDOMOptions: "all",
    sampling: { mousemove: 100, scroll: 200, media: 800, input: "last" },
  }) || (() => {});
  setTimeout(() => S.stopRecording?.(), RECORD_FOR);
}

const sectionList = () => [...document.querySelectorAll("section[id],footer[id],#snippets")];
const sectionAt = (y) => sectionList().filter((el) => { const r = el.getBoundingClientRect(); return r.top <= y && r.bottom >= y; }).pop();

function watchClicks() {
  let recent = [];
  document.addEventListener("click", (e) => {
    if (!agreed() || !e.isTrusted) return;
    const hit = e.target.closest?.(INTERACTIVE);
    const el = sectionAt(e.clientY);
    const r = el?.getBoundingClientRect();
    const typed = e.target.closest?.("input,textarea,select,[contenteditable]");
    const name = typed ? "form field" : hit ? (hit.getAttribute("aria-label") || hit.textContent || hit.tagName).trim().replace(/\s+/g, " ").slice(0, 60) : "page";
    // clicks inside a window that covers the page belong to that window, not to the section behind it
    const over = el && !el.contains(e.target);
    const spot = { s: over ? "window" : el?.id || null, ...(r && !over ? { x: e.clientX / window.innerWidth, y: (e.clientY - r.top) / r.height } : {}) };
    push("click", name, spot);

    recent = [...recent.filter((c) => e.timeStamp - c.t < 800 && Math.hypot(c.x - e.clientX, c.y - e.clientY) < 30), { t: e.timeStamp, x: e.clientX, y: e.clientY }];
    if (recent.length === 4) push("rage", name, spot);
    if (hit) return;
    // a click on something that is not a control and changed nothing
    let moved = false;
    const mo = new MutationObserver(() => { moved = true; });
    mo.observe(document.body, { childList: true, subtree: true });
    const y = window.scrollY;
    setTimeout(() => {
      mo.disconnect();
      if (!moved && Math.abs(window.scrollY - y) < 5 && !String(getSelection())) push("dead", name, spot);
    }, 700);
  }, true);
}

function watchVitals() {
  const see = (type, fn) => {
    try { new PerformanceObserver((l) => { l.getEntries().forEach(fn); S.dirty = true; }).observe({ type, buffered: true, durationThreshold: 40 }); } catch { /* not supported */ }
  };
  // a page that opened in a tab nobody looked at, or that was opened again halfway down, says nothing about its speed
  const since = performance.getEntriesByType("visibility-state");
  const unseen = document.hidden || since.some((e) => e.name === "hidden");
  if (!unseen && !again) see("largest-contentful-paint", (e) => { if (e.startTime < calm) S.vitals[throughDoor ? "door" : "lcp"] = Math.round(e.startTime); });
  see("layout-shift", (e) => { if (!e.hadRecentInput) S.vitals.cls = Math.round(((S.vitals.cls || 0) + e.value) * 1000) / 1000; });
  see("event", (e) => { if (e.interactionId) S.vitals.inp = Math.max(S.vitals.inp || 0, Math.round(e.duration)); });
}

let throughDoor = false; // the first thing on the screen was the front door, not the design
let calm = Infinity; // when the visitor first touched, scrolled or left: what is painted later is not the loading of the page
["pointerdown", "keydown", "wheel", "touchmove", "scroll", "visibilitychange"].forEach((n) => window.addEventListener(n, (e) => { calm = Math.min(calm, e.timeStamp); }, { capture: true, passive: true }));

let started = false;
/** Somebody left at the front door without opening a design: still a visit, counted as "door". Returns how to stop waiting for it. */
export function watchDoor() {
  throughDoor = true;
  const gone = () => {
    if (started || blocked()) return;
    loadSiteSettings().then(({ tracking }) => {
      if (tracking.on === false) return;
      S.id = visitId();
      S.first = firstFacts("door");
      send({}, true);
    });
  };
  window.addEventListener("pagehide", gone);
  return () => window.removeEventListener("pagehide", gone);
}
export async function startTracking(design) {
  if (started || blocked()) return;
  started = true;
  const { tracking } = await loadSiteSettings();
  if (tracking.on === false) return;
  S.id = visitId();
  S.first = firstFacts(design);

  const seen = new Set(Object.keys(S.sections));
  let lastMove = Date.now();
  ["pointermove", "keydown", "scroll", "touchstart"].forEach((n) => window.addEventListener(n, () => { lastMove = Date.now(); }, { passive: true }));
  setInterval(() => {
    if (document.hidden || Date.now() - lastMove > 60e3) return; // looking away does not count as reading
    const id = sectionAt(window.innerHeight / 2)?.id;
    S.active += 1;
    if (id) {
      S.sections[id] = (S.sections[id] || 0) + 1;
      if (!seen.has(id)) { seen.add(id); push("section", id, { s: id }); }
    }
    const room = document.documentElement.scrollHeight - window.innerHeight;
    if (room > 0) S.depth = Math.max(S.depth, Math.min(100, Math.round((window.scrollY / room) * 100)));
    S.dirty = true;
  }, 1000);

  watchVitals();
  watchClicks();
  let errors = 0;
  const onError = (m) => { if (errors++ < 5) push("error", m); };
  window.addEventListener("error", (e) => e.message && onError(e.message));
  window.addEventListener("unhandledrejection", (e) => onError(e.reason?.message || "Unhandled promise"));
  window.addEventListener("kg-track", (e) => push("event", e.detail));
  window.addEventListener("kg-consent", () => {
    S.dirty = true;
    if (agreed()) record(tracking);
    else {
      S.stopRecording?.();
      S.stopRecording = null;
      S.replay = [];
      try { localStorage.removeItem(VISITOR); } catch { /* ignore */ }
    }
  });
  record(tracking);
  send();
  setInterval(() => { if (!document.hidden) flush(); }, FLUSH);
  document.addEventListener("visibilitychange", () => { if (document.hidden) flush(true); });
  window.addEventListener("pagehide", () => flush(true));
}
