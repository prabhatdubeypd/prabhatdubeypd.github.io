import { useMemo, useRef } from "react";
import { useData } from "../../context/DataContext";
import { useSettings } from "../../context/SettingsContext";
import { tx } from "../../lib/i18n";
import { put, useTick } from "../afterhours/hooks";
import { boxOf, clamp, useReducedMotion } from "../motion";

/** The story, oldest year first, printed as one long receipt while you scroll. */
export default function Receipt() {
  const { lang } = useSettings();
  const { timeline, profile, t } = useData();
  const still = useReducedMotion();
  const root = useRef(null), paper = useRef(null), light = useRef(null);
  const years = useMemo(() => [...timeline].sort((a, b) => (parseInt(a.year) || 0) - (parseInt(b.year) || 0)), [timeline]);
  useTick(({ y, vh }) => {
    const b = boxOf(root.current);
    if (b.top > y + vh || b.top + b.height < y) return;
    // the paper leaves the slot as fast as the page scrolls it into view, a line at a time like a real printer
    const out = still ? 1 : clamp((y + vh * 0.86 - b.top) / Math.max(1, b.height));
    const step = Math.round(out * 90) / 90;
    put(paper.current, "transform", `translate3d(0,${((step - 1) * 100).toFixed(2)}%,0)`);
    put(light.current, "opacity", out > 0.01 && out < 1 && Math.floor(y / 14) % 2 ? "1" : "0.35");
  });
  return (
    <section id="story" data-scroll-offset="0" className="sb-story">
      <h2 className="sb-h2">{t("story_title")}</h2>
      <div className="sb-printer" aria-hidden="true"><i ref={light} /></div>
      <div ref={root} className="sb-slot">
        <div ref={paper} className="sb-paper">
          <p className="sb-paper-top">{tx(profile.name, lang)}<br />{tx(profile.location, lang)}</p>
          <ol>
            {years.map((it) => (
              <li key={it.id}>
                <b>{it.year}</b>
                <div>
                  <h3>{tx(it.title, lang)}</h3>
                  <p className="sb-where">{it.org}, {it.range}</p>
                  {tx(it.desc, lang).split(/\n+/).map((l) => l.replace(/^\s*[-–•]\s*/, "").trim()).filter(Boolean).map((l) => <p key={l}>{l}</p>)}
                </div>
              </li>
            ))}
          </ol>
          <div className="sb-bars" aria-hidden="true" />
        </div>
      </div>
    </section>
  );
}
