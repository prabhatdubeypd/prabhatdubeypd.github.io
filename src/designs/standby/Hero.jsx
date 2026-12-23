import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, X } from "lucide-react";
import { useData } from "../../context/DataContext";
import { useSettings } from "../../context/SettingsContext";
import { tx } from "../../lib/i18n";
import { put } from "../afterhours/hooks";
import { useReducedMotion } from "../motion";
import { useCopy } from "./copy";
import { mountStage } from "./gl/stage";
import Led from "./Led";
import { two } from "./looks";
import { Rise, Screen } from "./parts";
import { createQueue, useQueue, whileSeen, wrap } from "./queue";
import Tags from "./Tags";

export default function Hero({ list, onOpen, busy }) {
  const { lang, theme } = useSettings();
  const { profile, roles, categories, t } = useData();
  const copy = useCopy();
  const still = useReducedMotion();
  const [q] = useState(() => createQueue(list.length));
  const { mode, sel, front } = useQueue(q);
  const [off, setOff] = useState(false);
  const [life, setLife] = useState(0); // a graphics card that dropped the stage gets two more chances
  const host = useRef(null), cursor = useRef(null), root = useRef(null);
  const open = useRef(onOpen);
  const L = (en, hi) => (lang === "hi" ? hi : en);
  useEffect(() => { open.current = (i) => onOpen(list[i]); }, [onOpen, list]);
  useEffect(() => { Object.assign(q, { still, night: theme === "dark" }); }, [q, still, theme]);
  useEffect(() => {
    let again = 0;
    const off = mountStage(host.current, q, list, { open: (i) => open.current(i), ready() {}, lost: () => { again = setTimeout(() => (life < 2 ? setLife(life + 1) : setOff(true)), 700); } });
    if (!off) q.skip();
    const id = off ? 0 : setTimeout(() => setOff(true));
    const stop = whileSeen(host.current, (dt, time) => { q.tick(dt); q.draws.forEach((f) => f(dt, time)); });
    return () => { clearTimeout(id); clearTimeout(again); stop(); off?.(); };
  }, [q, list, life]);

  // the arrow keys call people forward while the queue is on screen and nothing else is open
  useEffect(() => {
    if (busy) return undefined;
    const key = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('[aria-modal="true"], [data-hire-modal]') || e.target.closest?.("input, textarea, select, [contenteditable]")) return;
      const r = root.current.getBoundingClientRect();
      if (r.bottom < window.innerHeight * 0.4 || r.top > window.innerHeight * 0.5) return;
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); q.step(e.key === "ArrowRight" ? 1 : -1); }
      if (e.key === "Escape" && q.ui.mode !== "queue") q.back();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [q, busy]);

  // what a click would do here, said next to the pointer
  useEffect(() => {
    const el = cursor.current;
    const draw = () => {
      const m = q.ui.mode, away = q.mx < 0 || q.overUi || q.lens > 0.02;
      const kind = away ? (q.lens > 0.02 ? "lens" : "none") : q.dragging ? "held" : m === "queue" ? "drag" : m === "roll" && q.ui.hover >= 0 ? "view" : "none";
      if (el.dataset.kind !== kind) el.dataset.kind = kind;
      put(el, "transform", `translate3d(${q.mx.toFixed(1)}px,${q.my.toFixed(1)}px,0)`);
      if (kind === "lens") el.style.setProperty("--r", `${(q.lensR * 2).toFixed(1)}px`);
    };
    q.draws.add(draw);
    return () => { q.draws.delete(draw); };
  }, [q]);

  const n = list.length, i = mode === "detail" ? wrap(sel, n) : front, p = list[i];
  const kinds = categories.filter((c) => p.categories.includes(c.id)).map((c) => tx(c.name, lang));
  return (
    <section ref={root} id="home" data-scroll-offset="0" className="sb-hero" data-mode={mode} aria-label={t("projects")}>
      <div ref={host} className="sb-stage">
        {off && <div className="sb-flat"><Screen key={p.id} p={p} i={i} /></div>}
        <div className="sb-say">
          <p>{t("hello")} {tx(profile.name, lang)}{roles[0] && `, ${tx(roles[0].label, lang)}`}</p>
          <h1>{copy.hero}<em>{copy.hero_2}</em></h1>
          <p className="sb-lede">{copy.lede}</p>
        </div>

        <div className="sb-serve" data-ui>
          <Led q={q} list={list} />
          <p className="sb-name" aria-live="polite" key={p.id}><Rise>{tx(p.title, lang)}</Rise></p>
          <div className="sb-row">
            <button type="button" className="sb-btn" onClick={() => (off ? onOpen(p) : q.open(front))}>{copy.open}<ArrowRight size={19} /></button>
            <button type="button" className="sb-round" onClick={() => q.step(-1)} aria-label={L("Previous project", "पिछला प्रोजेक्ट")}><ArrowLeft size={19} /></button>
            <button type="button" className="sb-round" onClick={() => q.step(1)} aria-label={L("Next project", "अगला प्रोजेक्ट")}><ArrowRight size={19} /></button>
          </div>
        </div>

        {mode === "detail" && (
          <div className="sb-meet" data-ui key={p.id}>
            <h2><Rise>{tx(p.title, lang)}</Rise></h2>
            <p>{tx(p.desc, lang)}</p>
            <dl className="sb-stub">
              <div><dt>{L("Number", "नंबर")}</dt><dd>{two(i)} / {two(n - 1)}</dd></div>
              <div><dt>{L("Status", "स्थिति")}</dt><dd>{p.status === "live" ? L("Live", "लाइव") : L("Built", "बना हुआ")}</dd></div>
              {kinds.length > 0 && <div><dt>{L("Work", "काम")}</dt><dd>{kinds.join(", ")}</dd></div>}
              {p.tags.length > 0 && <div><dt>{L("Made with", "किससे बना")}</dt><dd>{p.tags.slice(0, 5).join(", ")}</dd></div>}
            </dl>
            <div className="sb-row">
              <button type="button" className="sb-btn" onClick={() => onOpen(p)}>{p.video ? L("Watch it work", "चलते हुए देखें") : L("Look closer", "और पास से देखें")}<ArrowRight size={19} /></button>
              {p.url && <a className="sb-btn is-plain sb-visit" href={p.url} target="_blank" rel="noreferrer">{t("visit")}<ArrowUpRight size={17} /></a>}
              <button type="button" className="sb-round" onClick={() => q.step(-1)} aria-label={L("Previous project", "पिछला प्रोजेक्ट")}><ArrowLeft size={19} /></button>
              <button type="button" className="sb-round" onClick={() => q.step(1)} aria-label={L("Next project", "अगला प्रोजेक्ट")}><ArrowRight size={19} /></button>
            </div>
          </div>
        )}
        {mode === "detail"
          ? <button type="button" className="sb-btn is-dark sb-leave" onClick={() => q.back()}><X size={18} />{L("Back to the queue", "वापस लाइन में")}</button>
          : !off && n > 1 && (
            <div className="sb-switch" role="group" aria-label={L("View", "दृश्य")} data-ui>
              <i aria-hidden="true" />
              <button type="button" aria-pressed={mode === "queue"} onClick={() => q.back()}>{L("Queue", "लाइन")}</button>
              <button type="button" aria-pressed={mode === "roll"} onClick={() => q.set({ mode: "roll" })}>{L("Everyone", "सब एक साथ")}</button>
            </div>
          )}
        {n > 1 && <Tags q={q} list={list} front={front} />}
        <div ref={cursor} className="sb-cursor" data-kind="none" aria-hidden="true"><i>{L("Drag", "खींचें")}</i><b>{L("Meet", "मिलें")}</b><u /></div>
      </div>
    </section>
  );
}
