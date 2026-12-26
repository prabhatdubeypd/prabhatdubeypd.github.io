import { createClient } from "@supabase/supabase-js";
import { isPreview, previewFetch } from "./preview";

// On a first visit the offline helper is not running yet, so what the page reads is saved from here (see offline.js).
async function savingFetch(input, init) {
  const reads = !init?.method || init.method === "GET";
  // asked before the request: the helper may take over while it runs, and then nobody would save this one
  const mine = reads && import.meta.env.PROD && "caches" in window && !navigator.serviceWorker?.controller;
  // the page asks for its content before the code is here (index.html); each answer is used once
  const early = reads && window.__early?.[String(input)];
  if (early) delete window.__early[String(input)];
  const res = (await early) || (await fetch(input, init));
  if (mine && res.ok) {
    const copy = res.clone();
    caches.open("data-v4").then((c) => c.put(String(input), copy)).catch(() => {});
  }
  return res;
}

export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY,
  { global: { fetch: isPreview ? previewFetch : savingFetch } }
);