import { useEffect, useRef, useState } from "react";
import { useData } from "../../context/DataContext";
import { useSettings } from "../../context/SettingsContext";
import { tx } from "../../lib/i18n";
import { useCopy } from "./copy";
import InkFilm from "./InkFilm";
import { easeOutCubic, onFrame, pinProgress, range, useReducedMotion } from "../motion";
import Seal from "./Seal";

/** On load the brush starts by itself, up to this share of the film. */
const INTRO_TO = 0.12;
const INTRO_MS = 2600;

export function InkColumn() {
  return (
    <div className="mk-margin" aria-hidden="true">
      <div className="mk-kanji-v" style={{ fontSize: "clamp(20px,1.9vw,30px)", letterSpacing: "0.2em" }}>藤夢畫</div>
      <Seal chars={["藤"]} shape="round" size={30} />
      <Seal chars={["紫", "雨", "藤", "夢"]} size={34} />
      <span className="h-14 w-px bg-current opacity-25" />
    </div>
  );
}

/** Pinned: the vine paints itself across the name, then blooms. The name never moves until release. */
export default function Hero() {
  const { lang } = useSettings();
  const { profile, roles, features, t } = useData();
  const copy = useCopy();
  const reduced = useReducedMotion();
  const root = useRef(null);
  const progress = useRef(0);
  const veil = useRef(null);
  const cue = useRef(null);
  const text = useRef(null);
  const [role, setRole] = useState(0);

  useEffect(() => {
    if (features.notebookCycle === false || roles.length < 2) return undefined;
    const id = setInterval(() => setRole((r) => r + 1), 3600);
    return () => clearInterval(id);
  }, [features.notebookCycle, roles.length]);

  useEffect(() => {
    let start = 0;
    let lastP;
    let lastFilm;
    return onFrame((time) => {
      if (!root.current) return;
      if (!start) start = time;
      const { p, bottom } = pinProgress(root.current);
      if (bottom < 0) return;
      const intro = reduced ? INTRO_TO : easeOutCubic(Math.min(1, (time - start) / INTRO_MS)) * INTRO_TO;
      const film = Math.max(intro, range(p, 0, 0.82));
      progress.current = film;
      if (p === lastP && film === lastFilm) return;
      lastP = p;
      lastFilm = film;
      veil.current.style.opacity = 0.3 + range(film, 0.35, 0.75) * 0.65;
      cue.current.style.opacity = 1 - range(p, 0, 0.05);
      // as the pin releases, the name lifts a little ahead of the painting
      text.current.style.transform = `translate3d(0, ${-range(p, 0.9, 1) * 6}vh, 0)`;
    });
  }, [reduced]);

  const name = tx(profile.name, lang);
  const words = name.split(" ");
  const current = roles.length ? roles[role % roles.length] : null;

  return (
    <section ref={root} id="home" data-scroll-offset="0" className="mk-pin h-[420vh]">
      <div className="mk-stage">
        <InkFilm film="hero" progress={progress} focusY={0.4} label="A wisteria vine paints itself across the page and bursts into violet bloom" />
        <div className="mk-mist" />
        <div ref={text} className="mk-hero-text">
          <div ref={veil} className="mk-veil" />
          <p key={current?.id} className="mk-label relative min-h-[1.4em]">{current ? tx(current.label, lang) : t("independent")}</p>
          <h1 className="mk-name" aria-label={name} style={{ "--n": Math.max(8, name.length), "--w": Math.max(6, ...words.map((w) => w.length)) }}>
            {words.map((w, i) => <span key={i} aria-hidden="true">{w}{i < words.length - 1 ? "\u00a0" : ""}</span>)}
          </h1>
          <p className="relative mt-6 italic" style={{ fontSize: "clamp(1.05rem,1.4vw,1.3rem)", color: "var(--mk-soft)" }}>{copy.tagline}</p>
          <div className="relative mt-9 flex flex-wrap justify-center gap-3">
            <button type="button" className="mk-pill is-ink" onClick={() => window.dispatchEvent(new CustomEvent("open-hire"))}>{t("hire")}</button>
            <a href="#projects" className="mk-pill">{t("see_work")}</a>
          </div>
        </div>
        <InkColumn />
        <div className="mk-kanji-v pointer-events-none absolute right-[2.6vw] top-[30%] hidden text-[13px] tracking-[0.5em] opacity-70 sm:block" aria-hidden="true">紫の雨、香る</div>
        <div ref={cue} className="mk-cue"><span className="mk-label">{t("scroll")}</span><i /></div>
      </div>
    </section>
  );
}
