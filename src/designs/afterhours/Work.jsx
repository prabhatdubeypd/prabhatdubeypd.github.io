import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Plus } from "lucide-react";
import { useData } from "../../context/DataContext";
import { useSettings } from "../../context/SettingsContext";
import { tx } from "../../lib/i18n";
import { useCopy } from "./copy";
import Cover from "./covers";
import { delay, useReveal } from "./hooks";
import { Arrows, Lines } from "./parts";
import { fire } from "./works";

/** Every project on one long wall you can drag, filtered by kind. */
export default function Work({ all, onOpen }) {
  const { lang } = useSettings();
  const { categories, t } = useData();
  const copy = useCopy();
  const root = useReveal(0.15);
  const view = useRef(null);
  const [filter, setFilter] = useState("all");
  const [i, setI] = useState(0);
  const [drag, setDrag] = useState(null);
  const [fit, setFit] = useState({ step: 300, max: 0, shown: 4 });
  const from = useRef(null);
  const moved = useRef(false);
  const current = categories.find((c) => c.id === filter);
  const list = current ? all.filter((p) => p.categories.includes(filter)) : all;
  const total = list.length + 1; // the last frame is waiting for the visitor's own project
  const L = (en, hi) => (lang === "hi" ? hi : en);

  useEffect(() => {
    const el = view.current;
    const ro = new ResizeObserver(() => {
      const card = el.querySelector(".ah-piece");
      const step = card.offsetWidth + parseFloat(getComputedStyle(card.parentElement).columnGap);
      setFit({ step, shown: el.clientWidth / step, max: Math.max(0, total * step - el.clientWidth - (step - card.offsetWidth)) });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [total]);

  const last = Math.ceil(fit.max / fit.step - 0.02);
  const go = (v) => setI(Math.max(0, Math.min(last, v)));
  const at = Math.min(i * fit.step, fit.max);
  const pick = (id) => { setFilter(id); setI(0); };
  const down = (e) => { if (e.button) return; from.current = e.clientX; moved.current = false; };
  const move = (e) => {
    if (from.current == null) return;
    const d = e.clientX - from.current;
    if (!moved.current && Math.abs(d) < 6) return;
    if (!moved.current) { moved.current = true; e.currentTarget.setPointerCapture(e.pointerId); }
    setDrag(d);
  };
  const up = () => {
    if (drag != null) go(Math.round((at - drag) / fit.step));
    from.current = null;
    setDrag(null);
  };
  // a card reached with the keyboard comes into view
  const focus = (k) => () => { if (from.current == null) { view.current.scrollLeft = 0; if (k < i || k > i + fit.shown - 1) go(k - Math.max(0, Math.floor(fit.shown) - 1)); } };
  const click = (fn) => (e) => { if (moved.current) e.preventDefault(); else fn(); };

  return (
    <section ref={root} id="projects" data-scroll-offset="40" className="ah-sec ah-work">
      <div className="ah-head">
        <h2 className="ah-h2"><Lines lines={[copy.work_title]} /></h2>
        <Arrows names={[L("Earlier projects", "पिछले प्रोजेक्ट"), L("More projects", "और प्रोजेक्ट")]} onPrev={() => go(i - 1)} onNext={() => go(i + 1)} />
      </div>
      <div className="ah-chips" role="group" aria-label={t("projects")}>
        {[{ id: "all", name: { en: "All", hi: "सभी" } }, ...categories].map((c) => (
          <button key={c.id} type="button" aria-pressed={filter === c.id} onClick={() => pick(c.id)}>{tx(c.name, lang)}<small>{c.id === "all" ? all.length : all.filter((p) => p.categories.includes(c.id)).length}</small></button>
        ))}
      </div>
      {current && <p className="ah-lede ah-work-desc">{tx(current.desc, lang)}</p>}
      <div ref={view} className="ah-wall-view" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        <div key={filter} className={`ah-pieces ${drag == null ? "" : "is-held"}`} style={{ transform: `translate3d(${-at + (drag ?? 0)}px,0,0)` }}>
          {list.map((p, k) => (
            <article key={p.id} className="ah-piece ah-pop" style={delay(Math.min(k, 4) * 0.08)}>
              <button type="button" className="ah-piece-pic" onFocus={focus(k)} onClick={click(() => onOpen(p, current?.id))} aria-label={tx(p.title, lang)}>
                <Cover p={p} bare />
                {p.status === "live" && <span className="ah-live-dot">{t("live")}</span>}
              </button>
              <h3>{tx(p.title, lang)}</h3>
              <p>{tx(p.desc, lang)}</p>
              <p className="ah-made">{[...p.platforms, ...p.tags].slice(0, 3).join(", ")}</p>
              {p.url && <a href={p.url} target="_blank" rel="noreferrer" className="ah-link" onFocus={focus(k)} onClick={click(() => {})}>{t("visit")}<ArrowUpRight size={15} /></a>}
            </article>
          ))}
          <article className="ah-piece ah-pop" style={delay(Math.min(list.length, 4) * 0.08)}>
            <button type="button" className="ah-piece-pic ah-empty" onFocus={focus(list.length)} onClick={click(fire("open-hire", { topic: current?.name.en }))}><Plus size={30} />{copy.next}</button>
          </article>
        </div>
      </div>
      <div className="ah-progress"><i style={{ width: `${Math.min(1, fit.shown / total) * 100}%`, left: `${(at / (total * fit.step)) * 100}%` }} /></div>
    </section>
  );
}
