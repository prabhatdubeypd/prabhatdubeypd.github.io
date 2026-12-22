import { useEffect, useState } from "react";
import { loadSiteSettings } from "../lib/siteExtras";
import { isPreview } from "../lib/preview";
import { DEFAULT_DESIGN, DESIGNS } from "./registry";

const KEY = "kg_design";
const known = (id) => (DESIGNS.some((d) => d.id === id) ? id : null);
const fromUrl = known(new URLSearchParams(window.location.search).get("design"));

const saved = () => {
  try { return known(localStorage.getItem(KEY)); } catch { return null; }
};

/** The design to show: ?design= wins, then the one chosen in the admin. null until it is known. */
export default function useDesign() {
  const [live, setLive] = useState(isPreview ? null : saved);

  useEffect(() => {
    let off = false;
    const read = () =>
      loadSiteSettings().then((s) => {
        if (off) return;
        const id = known(s.design) || DEFAULT_DESIGN;
        setLive(id);
        if (!isPreview) {
          try { localStorage.setItem(KEY, id); } catch { /* ignore */ }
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
