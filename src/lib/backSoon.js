import { useEffect, useState } from "react";
import { isPreview } from "./preview";
import { loadSiteSettings, readSiteSettings } from "./siteExtras";

/* The "Back soon" page. Its settings live in site_settings.design_options.maintenance and are edited in the
   admin: { on, from, until, reopen, games, contact, title_en, title_hi, text_en, text_hi }. */
export const soonOf = (settings) => settings?.design_options?.maintenance || {};

/** What visitors get right now: "open" (the site), "soon" (the page), or "planned" (the page starts later). */
export function soonState(m, now = Date.now()) {
  if (!m.on) return "open";
  if (m.from && now < Date.parse(m.from)) return "planned";
  if (m.until && m.reopen !== false && now >= Date.parse(m.until)) return "open";
  return "soon";
}

const nice = (iso) => new Date(iso).toLocaleString([], { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
/** The same, in words for the admin. */
export function soonNow(m, now) {
  const s = soonState(m, now);
  if (s === "soon") return { s, text: m.until && now < Date.parse(m.until) ? `Visitors see the Back soon page until ${nice(m.until)}.` : "Visitors see the Back soon page until you turn it off." };
  if (s === "planned") return { s, text: `The site is open. The page starts ${nice(m.from)}.` };
  return { s, text: m.on ? "The time is over, so the site is open again." : "The site is open for everyone." };
}

const forced = new URLSearchParams(window.location.search).get("soon") === "1"; // ?soon=1 always shows the page
export const isOwner = () => { try { return localStorage.getItem("kg_owner") === "1"; } catch { return false; } };

/** null until known, then "open", "owner" (closed for visitors, open for you), "soon", or "back" (it just ended).
    Decided when the page is opened: somebody already reading the site is never thrown out in the middle. */
export function useBackSoon() {
  const [state, setState] = useState(forced ? "soon" : isPreview ? "open" : null);

  useEffect(() => {
    if (state !== null) return undefined;
    let off = false;
    loadSiteSettings().then((s) => {
      if (off) return;
      const closed = soonState(soonOf(s)) === "soon";
      setState(!closed ? "open" : isOwner() ? "owner" : "soon");
    });
    return () => { off = true; };
  }, [state]);

  // while waiting: notice the end of the countdown, and the switch being turned off earlier in the admin
  useEffect(() => {
    if (state !== "soon" || forced) return undefined;
    let settings = null;
    const look = () => { if (settings && soonState(soonOf(settings)) !== "soon") setState("back"); };
    const read = () => readSiteSettings().then((s) => { if (s) { settings = s; look(); } });
    loadSiteSettings().then((s) => { settings ??= s; });
    const tick = setInterval(look, 1000);
    const ask = setInterval(() => { if (!document.hidden) read(); }, 45e3);
    return () => { clearInterval(tick); clearInterval(ask); };
  }, [state]);

  return state;
}
