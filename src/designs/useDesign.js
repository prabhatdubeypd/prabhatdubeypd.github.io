import { useCallback, useEffect, useState } from "react";
import { loadSiteSettings } from "../lib/siteExtras";
import { isPreview } from "../lib/preview";
import { designNow } from "../lib/week";
import { DEFAULT_DESIGN, DESIGNS } from "./registry";

const KEY = "kg_design"; // what the last visit was told: { design, design_options: { week, door } }
const known = (id) => (DESIGNS.some((d) => d.id === id) ? id : null);
const query = () => new URLSearchParams(window.location.search);
const inUrl = () => known(query().get("design"));
/** Designs the admin has taken off the front door. */
const hidden = (settings) => { const h = settings?.design_options?.door?.hide; return Array.isArray(h) ? h : []; };
export const doorOn = (settings) => settings?.design_options?.door?.on !== false;

// worked out again on every visit, so the first screen already belongs to today and not to the last visit
const saved = () => {
  try {
    const v = localStorage.getItem(KEY);
    if (!v) return null;
    const s = v[0] === "{" ? JSON.parse(v) : { design: v };
    const id = known(designNow(s));
    return id && { id, door: doorOn(s), hide: hidden(s) };
  } catch { return null; }
};
const address = (id) => {
  const q = query();
  if (id) q.set("design", id); else q.delete("design");
  return `/${q.size ? `?${q}` : ""}`;
};

/** Which design to show, and whether the visitor stands at the front door or inside.
    ?design= goes straight in. Without it the front door opens on the design planned for today; when the door is
    turned off in the admin, that design opens by itself. `straight` skips the door (short links such as /hire).
    Decided when the page opens: at midnight nobody's page changes while they are reading. */
export default function useDesign(straight) {
  const [plan, setPlan] = useState(isPreview ? null : saved); // { id, door, hide }
  const [picked, setPicked] = useState(inUrl);
  const [past] = useState(() => !!straight || (isPreview ? query().get("door") !== "1" : !!window.location.hash));
  const [look, setLook] = useState(null); // the one hanging on the door

  useEffect(() => {
    let off = false;
    const read = () =>
      loadSiteSettings().then((s) => {
        if (off) return;
        const now = { id: known(designNow(s)) || DEFAULT_DESIGN, door: doorOn(s), hide: hidden(s) };
        // a door that already opened stays as it is; only the admin preview follows every change
        setPlan((was) => (was && !isPreview ? { ...now, door: was.door } : now));
        if (!isPreview) {
          try { localStorage.setItem(KEY, JSON.stringify({ design: s.design, design_options: { week: s.design_options?.week, door: s.design_options?.door } })); } catch { /* ignore */ }
        }
      });
    read();
    window.addEventListener("kg-refresh", read);
    return () => { off = true; window.removeEventListener("kg-refresh", read); };
  }, []);

  // the browser's own back and forward buttons walk between the door and the designs
  useEffect(() => {
    const back = () => setPicked(inUrl());
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, []);

  const open = useCallback((id) => {
    if (!isPreview) window.history.pushState(null, "", address(id));
    setPicked(id);
  }, []);
  const leave = useCallback(() => { window.history.pushState(null, "", address(null)); setPicked(null); }, []);

  const hasDoor = !!plan && !past && (isPreview || plan.door);
  const atDoor = hasDoor && !picked;
  const id = picked || (atDoor && look) || plan?.id || null;
  useEffect(() => {
    if (id) document.documentElement.dataset.design = id;
  }, [id]);

  return { id, today: plan?.id, hide: plan?.hide, atDoor, hasDoor, open, leave, setLook };
}
