import { isStandalone } from "./pwa";
import { supabase } from "./supabase";

/* Saves the whole site on the visitor's device, quietly, after the page has finished loading. From then on
   it opens and works without internet. public/sw.js answers from these same caches. */
const VERSION = "v4";
const [SHELL, ASSETS, IMGS, VIDEOS] = ["shell", "assets", "img", "video"].map((n) => `${n}-${VERSION}`);

// content that is only read when something is opened (games, card, privacy). The rest was read by the page.
const LATER = [
  () => supabase.from("games").select("*"),
  () => supabase.from("game_settings").select("*").eq("id", 1).maybeSingle(),
  () => supabase.from("card").select("*").eq("id", 1).maybeSingle(),
  () => supabase.from("card_items").select("*"),
  () => supabase.from("policies").select("*").eq("key", "privacy").single(),
  () => supabase.from("bio_page").select("*").eq("id", 1).maybeSingle(),
  () => supabase.from("bio_links").select("*"),
];
const WITH_FILES = ["projects", "profile", "roles", "categories"];

/** Saves the files that are missing, three at a time so it never competes with the page. */
async function save(name, urls) {
  const cache = await caches.open(name);
  const queue = [...new Set(urls)];
  const worker = async () => {
    while (queue.length) {
      const url = queue.shift();
      if (await cache.match(url, { ignoreVary: true })) continue;
      const res = await fetch(url, { priority: "low" }).catch(() => null);
      if (res?.status === 200) await cache.put(url, res); // throws when the device is full, which ends this round
      else if (!navigator.onLine) return;
    }
  };
  await Promise.all([worker(), worker(), worker()]);
}

async function saveFonts() {
  const sheets = [...document.querySelectorAll('link[href^="https://fonts.googleapis.com"][rel="stylesheet"]')].map((l) => l.href);
  await save(SHELL, sheets);
  const cache = await caches.open(SHELL);
  for (const url of sheets) {
    const css = await (await cache.match(url, { ignoreVary: true }))?.clone().text().catch(() => "");
    await save(SHELL, [...(css || "").matchAll(/\/\* (?:latin|devanagari) \*\/[^}]*?url\(([^)]+)\)/g)].map((m) => m[1]));
  }
}

async function saveSite() {
  const link = navigator.connection;
  const frugal = !!link?.saveData || /(^|-)[23]g$/.test(link?.effectiveType || "");
  const list = await fetch("/offline.json", { cache: "no-cache" }).then((r) => r.json());

  await save(SHELL, list.files);
  await save(ASSETS, list.assets);
  const old = await caches.open(ASSETS); // files of earlier versions of the site
  for (const req of await old.keys()) if (!list.assets.includes(new URL(req.url).pathname)) await old.delete(req);
  await saveFonts();

  await Promise.all(LATER.map((ask) => ask()));
  const rows = await Promise.all(WITH_FILES.map((t) => supabase.from(t).select("*").then((r) => r.data || [])));
  const card = await Promise.all([LATER[0](), LATER[2](), LATER[3]()]).then((r) => r.map((x) => x.data));
  const files = JSON.stringify([rows, card]).match(/https?:\/\/[^"\\]+?\/(?:storage\/v1\/object\/public|media)\/[^"\\]+/g) || [];
  await save(IMGS, files.filter((u) => /\.(png|jpe?g|webp|avif|gif|svg)$/i.test(u)));

  if (frugal) return;
  const tall = window.matchMedia("(max-aspect-ratio: 1/1)").matches;
  await save(IMGS, list.frames[document.documentElement.dataset.design]?.[tall ? "m" : "d"] || []);

  // the project videos are the heaviest files: only for people who installed the site, and never on mobile data
  if (isStandalone() && link?.type !== "cellular") await save(VIDEOS, files.filter((u) => /\.(mp4|webm|mov)$/i.test(u)));
}

export function initOffline() {
  if (!import.meta.env.PROD || !("caches" in window) || !("serviceWorker" in navigator)) return;
  navigator.serviceWorker.ready
    .then(() => new Promise((ok) => setTimeout(ok, 8000))) // the visitor comes first
    .then(saveSite)
    .catch(() => {}); // offline, or the device is full: what was saved stays, the next visit continues
}
