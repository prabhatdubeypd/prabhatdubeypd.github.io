import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Pause, Play } from "lucide-react";
import { useData } from "../../context/DataContext";
import { useSettings } from "../../context/SettingsContext";
import { tx } from "../../lib/i18n";
import Clip from "../Clip";
import { boxOf, clamp, useReducedMotion } from "../motion";
import { useCopy } from "./copy";
import { put, useReveal, useTick } from "./hooks";
import { Arrows, Drift, Lines } from "./parts";

/** The big screen: one project at a time, its video playing over its photo. */
export function Shows({ shows, onOpen }) {
  const { lang } = useSettings();
  const { t } = useData();
  const copy = useCopy();
  const head = useReveal(0.4);
  const box = useRef(null);
  const frame = useRef(null);
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(!useReducedMotion());
  const [seen, setSeen] = useState(false);
  const [broken, setBroken] = useState([]);
  const n = shows.length;
  const L = (en, hi) => (lang === "hi" ? hi : en);

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.35 });
    io.observe(box.current);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (!playing || !seen || n < 2) return undefined;
    const id = setTimeout(() => setI((v) => (v + 1) % n), 12000);
    return () => clearTimeout(id);
  }, [i, playing, seen, n]);
  useTick(({ y, vh }) => {
    const b = boxOf(box.current);
    const near = (y + vh - b.top) / (vh * 0.85);
    if (near < 0 || y > b.top + b.height) return;
    const e = 1 - (1 - clamp(near)) ** 3;
    put(frame.current, "transform", `translate3d(0,${((1 - e) * vh * 0.06).toFixed(1)}px,0) scale(${(0.94 + 0.06 * e).toFixed(4)})`);
  });

  const at = Math.min(i, n - 1);
  const p = shows[at];
  return (
    <section className="ah-sec ah-shows">
      <div ref={head} className="ah-head">
        <h2 className="ah-h2"><Lines lines={[copy.show_title]} /></h2>
        {n > 1 && <Arrows names={[L("Previous project", "पिछला प्रोजेक्ट"), L("Next project", "अगला प्रोजेक्ट")]} onPrev={() => setI((at - 1 + n) % n)} onNext={() => setI((at + 1) % n)} />}
      </div>
      <div ref={box} className="ah-screen-at">
        <div ref={frame} className="ah-screen">
          {shows.map((s, k) => (
            <div key={s.id} className="ah-slide" data-live={k === at || undefined} aria-hidden={k !== at}>
              {s.image && <img src={s.image} alt={k === at ? tx(s.title, lang) : ""} loading="lazy" decoding="async" className={k === at ? "is-moving" : ""} />}
              {k === at && playing && s.video && !broken.includes(s.id) && <Clip src={s.video} label={tx(s.title, lang)} onFail={() => setBroken((b) => [...b, s.id])} />}
            </div>
          ))}
          <div className="ah-screen-top">
            <button type="button" className="ah-round is-solid" onClick={() => setPlaying((v) => !v)} aria-label={playing ? L("Pause", "रोकें") : L("Play", "चलाएँ")}>{playing ? <Pause size={16} /> : <Play size={16} />}</button>
            {n > 1 && <span className="ah-dots">{shows.map((s, k) => <button key={s.id} type="button" aria-label={tx(s.title, lang)} aria-current={k === at} onClick={() => setI(k)} />)}</span>}
          </div>
        </div>
      </div>
      <div className="ah-now" key={p.id}>
        <h3 className="ah-h3">{tx(p.title, lang)}</h3>
        <p>{tx(p.desc, lang)}</p>
        <div className="ah-row">
          {p.url && <a className="ah-pill" href={p.url} target="_blank" rel="noreferrer">{t("visit")}<ArrowUpRight size={15} /></a>}
          <button type="button" className="ah-pill is-ghost" onClick={() => onOpen(p)}>{L("See it up close", "पास से देखें")}</button>
        </div>
      </div>
    </section>
  );
}

/** The sites that are running right now, as wordmarks you can open. */
export function Live({ live }) {
  const { lang } = useSettings();
  const copy = useCopy();
  const ref = useReveal(0.3);
  if (!live.length) return null;
  const row = Array.from({ length: Math.max(1, Math.ceil(8 / live.length)) }, () => live).flat(); // enough to fill the widest screen
  return (
    <section ref={ref} className="ah-sec ah-live">
      <h2 className="ah-h3"><Lines lines={[copy.live_title]} /></h2>
      <Drift className="is-faded">
        {row.map((p, i) => (
          <a key={i} href={p.url} target="_blank" rel="noreferrer" className={`ah-word is-${i % live.length % 5}`} tabIndex={i < live.length ? undefined : -1} aria-hidden={i >= live.length || undefined}>
            <i />{tx(p.title, lang)}<ArrowUpRight size={18} />
          </a>
        ))}
      </Drift>
    </section>
  );
}
