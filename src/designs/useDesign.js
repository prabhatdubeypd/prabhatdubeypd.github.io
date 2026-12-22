import { useEffect, useState } from "react";
import { loadSiteSettings } from "../lib/siteExtras";
import { isPreview } from "../lib/preview";
import { designNow } from "../lib/week";
import { DEFAULT_DESIGN, DESIGNS } from "./registry";

const KEY = "kg_design"; // what the last visit was told: { design, design_options: { week } }
const known = (id) => (DESIGNS.some((d) => d.id === id) ? id : null);
const fromUrl = known(new URLSearchParams(window.location.search).get("design"));

// worked out again on every visit, so the first screen already belongs to today and not to the last visit
const saved = () => {
  try {
    const v = localStorage.getItem(KEY);
    return known(v?.[0] === "{" ? designNow(JSON.parse(v)) : v);
  } catch { return null; }
};

/** The design to show: ?design= wins, then the one planned in the admin. null until it is known.
    Decided when the page opens: at midnight nobody's page changes while they are reading. */
export default function useDesign() {
  const [live, setLive] = useState(isPreview ? null : saved);

  useEffect(() => {
    let off = false;
    const read = () =>
      loadSiteSettings().then((s) => {
        if (off) return;
        setLive(known(designNow(s)) || DEFAULT_DESIGN);
        if (!isPreview) {
          try { localStorage.setItem(KEY, JSON.stringify({ design: s.design, design_options: { week: s.design_options?.week } })); } catch { /* ignore */ }
        }
      });
    read();
    window.addEventListener("kg-refresh", read);
    return () => { off = true; window.removeEventListener("kg-refresh", read); };
  }, []);

  const id = fromUrl || live;
  useEffect(() => {
    if (id) document.documentElement.dataset.design = id;
  }, [id]);

  return id;
}
