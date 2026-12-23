import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Pause, Play } from "lucide-react";
import { useData } from "../../context/DataContext";
import { useSettings } from "../../context/SettingsContext";
import { tx } from "../../lib/i18n";
import { useReducedMotion } from "../motion";
import { useCopy } from "./copy";
import { heroScene } from "./gl/hero";
import { Board, Screen } from "./parts";
import useStage from "./useStage";
import { paintOf } from "./worlds";

export default function Hero({ stops, onOpen, busy }) {
  const { lang, theme } = useSettings();
  const { profile, roles, t } = useData();
  const copy = useCopy();
  const still = useReducedMotion();
  const night = theme === "dark";
  const [at, setAt] = useState({ i: 0, dir: 1 });
  const [auto, setAuto] = useState(true);
  const ctl = useRef({ night, still, auto: true, busy: false });
  useEffect(() => { Object.assign(ctl.current, { night, still, auto, busy }); }, [night, still, auto, busy]);
  const open = useRef(onOpen);
  useEffect(() => { open.current = onOpen; }, [onOpen]);
  const make = useCallback((stage) => heroScene(stage, { stops, ctl: ctl.current, onChange: (i, dir) => setAt({ i, dir }), onOpen: (p) => open.current(p) }), [stops]);
  const { track, stage, off } = useStage(make);
  const n = stops.length;
  const go = (d) => (off ? setAt(({ i }) => ({ i: (i + d + n) % n, dir: d })) : ctl.current.to?.(d));
  const jump = (i) => (off ? setAt({ i, dir: 1 }) : ctl.current.jump?.(i));
  const p = stops[at.i % n];
  const c = paintOf(at.i, night);
  const L = (en, hi) => (lang === "hi" ? hi : en);
  const key = (e) => { if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); go(e.key === "ArrowRight" ? 1 : -1); } };

  return (
    <section ref={track} id="home" data-scroll-offset="0" className="ml-hero" style={{ "--ink": c.ink, "--bg": c.bg, "--edge": c.edge, "--word": c.word }}>
      <div ref={stage} className={`ml-stage ml-hero-stage ${off ? "is-off" : ""}`} onKeyDown={key} role="group" aria-roledescription="carousel" aria-label={t("projects")}>
        {off && <div className="ml-flat"><Screen key={p.id} p={p} i={at.i} eager /></div>}
        <div className="ml-deck" data-solid>
          <div className="ml-hero-intro">
            <p>{t("hello")} {tx(profile.name, lang)}{roles[0] && `, ${tx(roles[0].label, lang)}`}</p>
            <h1>{copy.hero}</h1>
            <p>{copy.lede}</p>
          </div>
          <div className="ml-hero-stop" key={p.id} style={{ "--dir": at.dir }}>
            <Board name={p.title} sub={[p.status === "live" && L("Live", "लाइव"), ...p.tags.slice(0, 3)].filter(Boolean).join(", ")} />
            <button type="button" className="ml-btn" onClick={() => onOpen(p)}>{copy.open}<ArrowRight size={18} /></button>
          </div>
          {n > 1 && (
            <div className="ml-hero-turn">
              <button type="button" className="ml-round" onClick={() => go(-1)} aria-label={L("Previous project", "पिछला प्रोजेक्ट")}><ArrowLeft size={18} /></button>
              <div className="ml-dots">
                {stops.map((x, i) => <button key={x.id} type="button" aria-label={tx(x.title, lang)} aria-current={i === at.i} onClick={() => jump(i)}><i /></button>)}
              </div>
              <button type="button" className="ml-round" onClick={() => go(1)} aria-label={L("Next project", "अगला प्रोजेक्ट")}><ArrowRight size={18} /></button>
              {!still && !off && <button type="button" className="ml-round" aria-pressed={auto} onClick={() => setAuto((a) => !a)} aria-label={auto ? L("Stop turning by itself", "अपने आप घूमना रोकें") : L("Turn by itself", "अपने आप घुमाएँ")}>{auto ? <Pause size={16} /> : <Play size={16} />}</button>}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
