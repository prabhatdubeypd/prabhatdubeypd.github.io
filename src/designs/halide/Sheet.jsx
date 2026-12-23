import { useEffect, useRef } from "react";
import { useData } from "../../context/DataContext";
import { useSettings } from "../../context/SettingsContext";
import { tx } from "../../lib/i18n";
import { useReveal } from "../afterhours/hooks";
import { fire } from "../afterhours/works";
import Clip from "../Clip";
import { ArrowRight } from "lucide-react";
import { useCopy } from "./copy";
import { Screen } from "./parts";

/** One picture on the film. It is a negative until it has been seen, then it develops. */
function Frame({ p, no, onOpen }) {
  const { lang } = useSettings();
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { el.dataset.on = "1"; io.disconnect(); } }, { threshold: 0.45 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const title = tx(p.title, lang), tall = p.device === "phone" && !p.image;
  return (
    <li ref={ref} className="hl-frame" style={{ "--d": `${(no % 4) * 0.13}s` }}>
      <button type="button" onClick={() => onOpen(p)}>
        <span className="hl-neg" data-tall={tall || undefined}><Screen p={p} i={no} />{p.video && !tall && <Clip src={p.video} label={title} />}</span>
        <span className="hl-edge"><b>{title}</b>{p.status === "live" && <i>{lang === "hi" ? "लाइव" : "Live"}</i>}</span>
        <svg className="hl-pencil" viewBox="0 0 300 200" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M34 38C92 8 226 4 272 48c34 36 18 108-48 128C150 198 46 192 20 140 2 98 26 44 92 24" /></svg>
      </button>
    </li>
  );
}

/** The front page shows one strip per kind of work; the rest is a click away in the viewer. */
const STRIP = 4;

function Roll({ c, onOpen }) {
  const { lang } = useSettings();
  const { t } = useData();
  const ref = useReveal(0.05);
  const hobby = c.works.every((p) => p.status === "info");
  return (
    <article ref={ref} className="hl-roll" data-rise>
      <header>
        <h3>{tx(c.name, lang)}</h3>
        <p>{tx(c.answer, lang) || tx(c.desc, lang)}</p>
        {!hobby && <button type="button" className="hl-btn is-dark" onClick={fire("open-hire", { topic: c.name.en })}>{t("hire")}<i /></button>}
      </header>
      <ul className="hl-film">{c.works.slice(0, STRIP).map((p, i) => <Frame key={p.id} p={p} no={i} onOpen={(x) => onOpen(x, c.id)} />)}</ul>
      <div className="hl-tail">
        <ul className="hl-facts">{(tx(c.facts, lang) || []).slice(0, 4).map((f) => <li key={f}>{f}</li>)}</ul>
        {c.works.length > 2 && <button type="button" className="hl-btn is-dark hl-all" data-n={Math.min(c.works.length, STRIP + 1)} onClick={() => onOpen(c.works[0], c.id)}>{lang === "hi" ? `सभी ${c.works.length} देखें` : `See all ${c.works.length}`}<ArrowRight size={16} /></button>}
      </div>
    </article>
  );
}

export default function Sheet({ kinds, onOpen }) {
  const copy = useCopy();
  return (
    <section id="projects" data-scroll-offset="80" className="hl-sheet">
      <h2 className="hl-display">{copy.sheet}</h2>
      <p className="hl-lede">{copy.sheet_text}</p>
      {kinds.map((c) => <Roll key={c.id} c={c} onOpen={onOpen} />)}
    </section>
  );
}
