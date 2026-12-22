/* Live preview for the admin's site editor.
   The site runs inside an iframe of the admin page (?preview=1). The admin sends the tables being
   edited, unsaved, and every Supabase read of those tables is answered from them instead of the
   database. Nothing is written from a preview, and it only listens to a parent page of this same site. */

const params = new URLSearchParams(window.location.search);

export const isPreview = (() => {
  try {
    return params.get("preview") === "1" && window.parent !== window && window.parent.location.origin === window.location.origin;
  } catch {
    return false; // another website is framing the page
  }
})();

const cache = {};
const drafts = {}; // table -> full list of rows
const realFetch = window.fetch.bind(window);

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

/** The few PostgREST options this site uses: eq filters, order, limit and column lists. */
export function queryRows(rows, search) {
  let out = [...rows];
  let columns = null;
  for (const [key, value] of search) {
    if (key === "select") columns = value === "*" ? null : value.split(",").map((c) => c.trim());
    else if (value.startsWith("eq.")) out = out.filter((r) => String(r[key]) === value.slice(3));
  }
  for (const part of (search.get("order") || "").split(",").filter(Boolean).reverse()) {
    const [col, dir] = part.split(".");
    out.sort((a, b) => (a[col] > b[col] ? 1 : a[col] < b[col] ? -1 : 0) * (dir === "desc" ? -1 : 1));
  }
  if (search.get("limit")) out = out.slice(0, Number(search.get("limit")));
  return columns ? out.map((r) => Object.fromEntries(columns.map((c) => [c, r[c] ?? null]))) : out;
}

export async function previewFetch(input, init = {}) {
  const url = new URL(typeof input === "string" ? input : input.url || String(input));
  const method = (init.method || input.method || "GET").toUpperCase();
  if (method !== "GET" && method !== "HEAD") return json([], 201); // a preview never writes
  const table = url.pathname.match(/\/rest\/v1\/([a-z_]+)$/)?.[1];
  if (!table || !drafts[table]) {
    // unedited tables are read once, so typing in the editor does not hammer the database
    if (!table) return realFetch(input, init);
    const key = url.href + new Headers(init.headers).get("Accept");
    cache[key] ??= realFetch(input, init);
    return (await cache[key]).clone();
  }
  const rows = queryRows(drafts[table], url.searchParams);
  const single = new Headers(init.headers).get("Accept")?.includes("vnd.pgrst.object");
  return json(single ? rows[0] ?? null : rows);
}

// these tables refresh in place; any other table remounts the page (the scroll position is kept)
const IN_PLACE = new Set([
  "profile", "features", "ui_strings", "roles", "categories", "projects", "timeline", "theme_colors", "site_settings",
]);

/** Starts listening to the admin. `remount` rebuilds the page after a change that cannot refresh in place. */
export function connectPreview({ remount, onHeat }) {
  if (!isPreview) return () => {};
  const onMessage = (e) => {
    if (e.origin !== window.location.origin || e.source !== window.parent || !e.data?.kg) return;
    const m = e.data;
    if (m.kg === "drafts") {
      const changed = m.changed || Object.keys(m.tables);
      for (const k of Object.keys(drafts)) if (!(k in m.tables)) delete drafts[k];
      Object.assign(drafts, m.tables);
      if (!changed.length) return;
      window.dispatchEvent(new CustomEvent("kg-refresh", { detail: changed }));
      if (window.location.search.includes("l=") || changed.some((t) => !IN_PLACE.has(t))) {
        const y = window.scrollY;
        remount();
        [120, 500].forEach((ms) => setTimeout(() => window.scrollTo(0, y), ms));
      }
    } else if (m.kg === "set") window.dispatchEvent(new CustomEvent("kg-set", { detail: m }));
    else if (m.kg === "heat") onHeat(m.points);
    else if (m.kg === "open" && /^open-[a-z-]+$/.test(m.event)) {
      window.dispatchEvent(new CustomEvent(m.event, { detail: m.detail || { x: window.innerWidth / 2, y: window.innerHeight / 2 } }));
    } else if (m.kg === "goto") {
      // not scrollIntoView: from inside a frame that would scroll the admin page as well
      const el = document.getElementById(m.id);
      if (el) window.scrollTo({ top: m.id === "home" ? 0 : window.scrollY + el.getBoundingClientRect().top - Number(el.dataset.scrollOffset ?? 70), behavior: "smooth" });
    }
  };
  window.addEventListener("message", onMessage);
  window.parent.postMessage({ kg: "ready" }, window.location.origin);
  return () => window.removeEventListener("message", onMessage);
}
