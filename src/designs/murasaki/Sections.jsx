import { useEffect, useRef, useState } from "react";
import { useData } from "../../context/DataContext";
import { useSettings } from "../../context/SettingsContext";
import { tx } from "../../lib/i18n";
import { useCopy } from "./copy";
import { InkColumn } from "./Hero";
import InkFilm, { frameUrl } from "./InkFilm";
import { boxOf, onFrame, pinProgress, range, useReveals, view } from "../motion";
import Picture from "./Picture";
import Seal from "./Seal";

const delay = (ms) => ({ "--d": `${ms}ms` });

/** The breath between paintings: the portrait, and each role as a line of the poem. */
export function About() {
  const ref = useReveals();
  const { lang } = useSettings();
  const { profile, roles } = useData();
  const copy = useCopy();
  return (
    <section ref={ref} id="about" className="mk-about">
      {profile.photo && <div data-ink><Picture src={profile.photo} alt={tx(profile.name, lang)} className="mk-portrait" /></div>}
      <div>
        <p data-ink className="mk-kicker mb-8">{copy.about_kicker}</p>
        {roles.map((r, i) => (
          <p key={r.id} data-ink style={delay(180 + i * 220)} className="mk-poem mb-4">{tx(r.label, lang)}. <em>{tx(r.tagline, lang)}</em></p>
        ))}
        <div data-ink style={delay(820)} className="mt-10"><Seal chars={["藤", "詩"]} size={32} /></div>
      </div>
    </section>
  );
}

/** Pinned: the wind takes the petals while the timeline moves on, one entry at a time. */
export function Story() {
  const { lang } = useSettings();
  const { timeline, t } = useData();
  const root = useRef(null);
  const progress = useRef(0);
  const ghost = useRef(null);
  const card = useRef(null);
  const [step, setStep] = useState(0);
  const n = timeline.length;

  useEffect(() => { let lastP; let lastStep; return onFrame(() => {
    if (!root.current) return;
    const { p, top, bottom, vh } = pinProgress(root.current);
    if (bottom < 0 || top > vh || p === lastP) return;
    lastP = p;
    progress.current = range(p, 0.02, 0.86);
    ghost.current.style.transform = `translate3d(0, ${(0.5 - p) * 14}vh, 0)`;
    ghost.current.style.opacity = 0.12 * range(p, 0, 0.15);
    const c = range(p, 0.06, 0.16);
    card.current.style.opacity = c;
    card.current.style.transform = `translate3d(0, ${(1 - c) * 24}px, 0)`;
    const now = Math.min(n - 1, Math.floor(range(p, 0.12, 0.98) * n));
    if (now !== lastStep) setStep(lastStep = now);
  }); }, [n]);

  if (!n) return null;
  const it = timeline[Math.min(step, n - 1)];
  const lines = tx(it.desc, lang).split(/\n+/).map((l) => l.replace(/^\s*[-–•]\s*/, "").trim()).filter(Boolean);
  return (
    <section ref={root} id="story" data-scroll-offset="0" className="mk-pin" style={{ height: `${Math.max(400, 160 + n * 90)}vh` }}>
      <div className="mk-stage">
        <InkFilm film="wind" progress={progress} focusY={0.6} label="Wind strips violet petals from an old wisteria while a woman with a paper umbrella is painted in beneath it" />
        <div ref={ghost} className="mk-ghost" aria-hidden="true">{it.year}</div>
        <InkColumn />
        <div ref={card} className="mk-card" data-lenis-prevent>
          <div key={it.id}>
            <p className="mk-label">{t("story")} · {String(step + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}</p>
            <h2 className="mt-4 text-[1.75rem] leading-tight">{tx(it.title, lang)}</h2>
            <p className="mt-1 text-[1.05rem]" style={{ color: "var(--mk-violet)" }}>{[it.org, it.range].filter(Boolean).join(" · ")}</p>
            {lines.map((l, i) => <p key={i} className="mk-body mt-3 italic">{l}</p>)}
          </div>
        </div>
      </div>
    </section>
  );
}

const BASE = import.meta.env.BASE_URL;
const PAINTINGS = [
  { src: `${BASE}murasaki/garden1.webp`, ink: true },
  { src: `${BASE}murasaki/garden2.webp` },
  { src: frameUrl("heron", "m", 240), ink: true },
  { src: frameUrl("wind", "m", 235), ink: true },
];

/** Every category is a painting, hung at its own depth. Opening one unrolls its projects. */
export function Work({ onOpen }) {
  const ref = useReveals();
  const layers = useRef(new Map());
  const { lang } = useSettings();
  const { categories, projects, t } = useData();
  const copy = useCopy();

  useEffect(() => onFrame(() => {
    const { y, vh } = view;
    for (const [el, rate] of layers.current) {
      const b = boxOf(el.parentElement);
      const top = b.top - y;
      if (top + b.height < -vh / 2 || top > vh * 1.5) continue;
      const shift = (((top + b.height / 2 - vh / 2) / vh) * rate * 60).toFixed(1);
      if (el.shift !== shift) el.style.transform = `translate3d(0, ${(el.shift = shift)}px, 0)`;
    }
  }), []);
  const layer = (rate) => (el) => {
    if (!el) return undefined;
    layers.current.set(el, rate);
    return () => layers.current.delete(el);
  };

  return (
    <section ref={ref} id="projects" className="mk-work">
      <header className="text-center">
        <p data-ink className="mk-kicker" aria-hidden="true">庭</p>
        <h2 data-ink style={delay(160)} className="mk-title mt-4">{copy.work_title}</h2>
      </header>
      {categories.map((c, i) => {
        const art = c.cover ? { src: c.cover } : PAINTINGS[i % PAINTINGS.length];
        const count = projects.filter((p) => p.categories.includes(c.id)).length;
        const name = tx(c.name, lang);
        return (
          <article key={c.id} className={`mk-piece ${i % 2 ? "is-flip" : ""}`}>
            <div className="mk-art">
              <div ref={layer(i % 2 ? -1.2 : -0.9)} className={art.ink ? "mk-multiply" : ""}>
                <figure data-ink className={art.ink ? "" : "is-card"}>
                  <button type="button" onClick={() => onOpen(c.id)} aria-label={`${copy.open_scroll}: ${name}`}>
                    <Picture src={art.src} alt="" />
                  </button>
                </figure>
              </div>
            </div>
            <div className="mk-cap">
              <div ref={layer(0.5)}>
                <p data-ink className="mk-label">{count} {t("projects_word")}</p>
                <h3 data-ink style={delay(120)} className="mk-title mt-3">{name}</h3>
                <p data-ink style={delay(240)} className="mk-body mt-4 max-w-[34rem]">{tx(c.desc, lang)}</p>
                <ul data-ink style={delay(320)} className="mk-body mk-facts">
                  {(tx(c.facts, lang) || []).slice(0, 4).map((f) => <li key={f}>{f}</li>)}
                </ul>
                <button data-ink style={delay(400)} type="button" onClick={() => onOpen(c.id)} className="mk-pill mt-8">{copy.open_scroll} →</button>
              </div>
            </div>
          </article>
        );
      })}
    </section>
  );
}

const graphemes = (s) =>
  window.Intl?.Segmenter ? [...new Intl.Segmenter().segment(s)].map((x) => x.segment) : [...s];

/** Pinned: the heron glides in and lands. Only once it is still does the line arrive, letter by letter. */
export function Heron() {
  const copy = useCopy();
  const root = useRef(null);
  const progress = useRef(0);
  const title = useRef(null);
  const body = useRef(null);
  const seal = useRef(null);

  useEffect(() => { let lastP; return onFrame(() => {
    if (!root.current) return;
    const { p, top, bottom, vh } = pinProgress(root.current);
    if (bottom < 0 || top > vh || p === lastP) return;
    lastP = p;
    progress.current = range(p, 0.02, 0.8);
    const letters = title.current.querySelectorAll("i");
    letters.forEach((s, i) => {
      const a = 0.76 + (i / letters.length) * 0.1;
      const t = range(p, a, a + 0.06);
      s.style.opacity = t;
      s.style.transform = t < 1 ? `translate3d(0, ${(1 - t) * 14}px, 0)` : "";
    });
    body.current.style.opacity = range(p, 0.88, 0.95);
    seal.current.style.opacity = range(p, 0.3, 0.45);
  }); }, [copy.heron_title]);

  return (
    <section ref={root} id="heron" data-scroll-offset="0" className="mk-pin h-[400vh]">
      <div className="mk-stage">
        <InkFilm film="heron" progress={progress} focusY={0.3} label="A wisteria branch paints itself in and a white heron glides down to land on it" />
        <div className="mk-heron-text">
          <h2 ref={title} className="mk-title" aria-label={copy.heron_title}>
            {copy.heron_title.split(" ").map((word, w) => (
              // words stay whole when the line wraps on phones
              <span key={w} aria-hidden="true">
                {graphemes(word).map((ch, j) => <i key={j} className="inline-block not-italic opacity-0">{ch}</i>)}{" "}
              </span>
            ))}
          </h2>
          <p ref={body} className="mk-body mt-4 italic">{copy.heron_body}</p>
        </div>
        <div ref={seal} className="absolute right-[2.4vw] top-[52%] opacity-0"><Seal chars={["鷺", "藤"]} shape="tall" size={30} /></div>
      </div>
    </section>
  );
}
