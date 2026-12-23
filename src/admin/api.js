import { createClient } from "@supabase/supabase-js";

/* The admin has its own login, stored apart from the public site, and its data is never cached on the device. */
export const db = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY, {
  auth: { storageKey: "kg_admin" },
  global: { fetch: (url, init) => fetch(url, { ...init, cache: "no-store" }) },
});

/** Pip Lab saves its visits in the same tables, marked with this design. The portfolio's own numbers leave them out. */
export const PIP = "pip";
export const notPip = (q) => q.or(`design.is.null,design.neq.${PIP}`);

export const CONTENT_TABLES = [
  "profile", "features", "ui_strings", "roles", "categories", "projects", "timeline", "theme_colors", "site_settings", "site_meta",
  "snippets", "policies", "card", "card_items", "games", "game_settings", "bot_settings", "bio_page", "bio_links",
];

/** Reads every matching row, a thousand at a time. `build` returns a fresh query. */
export async function readAll(build, max = 10000) {
  const out = [];
  while (out.length < max) {
    const { data, error } = await build().range(out.length, out.length + 999);
    if (error) throw error;
    out.push(...data);
    if (data.length < 1000) break;
  }
  return out;
}

export async function upload(file) {
  const safe = file.name.toLowerCase().replace(/[^a-z0-9.]+/g, "-").slice(-60);
  const path = `${Date.now().toString(36)}-${safe}`;
  const { error } = await db.storage.from("assets").upload(path, file, { cacheControl: "31536000", contentType: file.type || undefined });
  if (error) throw error;
  return db.storage.from("assets").getPublicUrl(path).data.publicUrl;
}

export function download(name, text, type = "text/csv") {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
export function toCsv(rows) {
  if (!rows.length) return "";
  const keys = Object.keys(rows[0]);
  const cell = (v) => {
    let s = v == null ? "" : typeof v === "object" ? JSON.stringify(v) : String(v);
    if (/^[=+\-@\t\r]/.test(s) && Number.isNaN(Number(s))) s = `'${s}`; // a spreadsheet must not run it as a formula
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [keys.join(","), ...rows.map((r) => keys.map((k) => cell(r[k])).join(","))].join("\n");
}
