import { useEffect, useMemo, useRef, useState } from "react";
import { useData } from "../../context/DataContext";
import { useSettings } from "../../context/SettingsContext";
import { tx } from "../../lib/i18n";
import { boxOf, clamp, onFrame, range, useReveals, view } from "../motion";
import ScrollFilm from "../ScrollFilm";
import { useCopy } from "./copy";
import Door from "./Door";

const FRAMES = 240;
const frameUrl = (set, i) => `${import.meta.env.BASE_URL}softlaunch/frames/${set}/f${String(i + 1).padStart(3, "0")}.webp`;

/** The film's position for a scroll position, from pairs of [page position, film position]. */
function along(keys, y) {
  for (let i = 1; i < keys.length; i++) {
    if (y > keys[i][0]) continue;
    const [y0, f0] = keys[i - 1];
    return f0 + (keys[i][1] - f0) * range(y, y0, keys[i][0]);
  }
  return keys[keys.length - 1][1];
}

/** "write *this part* loud" becomes words, each knowing whether it is loud. In English they run together: WriteThisPart. */
function manifestWords(text, runOn) {
  let loud = false;
  return text.split(/(\*)/).flatMap((part) => {
    if (part === "*") { loud = !loud; return []; }
    return part.split(/\s+/).filter(Boolean).map((w) => ({ w: runOn ? w[0].toUpperCase() + w.slice(1) : w, loud }));
  });
}

/**
 * One second after a build goes live, frozen. A single film stays pinned while everything here scrolls over it:
 * out through the broken screen, past the robot, along the machines, up to the ceiling.
 */
export default function Opening() {
  const { lang } = useSettings();
  const { profile, roles, timeline, features, t } = useData();
  const copy = useCopy();
  const progress = useRef(0);
  const reveals = useReveals();
  const root = useRef(null);
  const tint = useRef(null);
  const home = useRef(null);
  const about = useRef(null);
  const exhibit = useRef(null);
  const story = useRef(null);
  const text = useRef(null);
  const [role, setRole] = useState(0);
  const words = useMemo(() => manifestWords(copy.manifest, lang !== "hi"), [copy.manifest, lang]);

  useEffect(() => {
    if (features.notebookCycle === false || roles.length < 2) return undefined;
    const id = setInterval(() => setRole((r) => r + 1), 3200);
    return () => clearInterval(id);
  }, [features.notebookCycle, roles.length]);

  useEffect(() => {
    let lastY;
    let lit = -1;
    let lastTint;
    return onFrame(() => {
      if (!root.current) return;
      const { y, vh } = view;
      const all = boxOf(root.current);
      if (y > all.top + all.height + vh) return;
      const a = boxOf(about.current);
      const e = boxOf(exhibit.current);
      const s = story.current && boxOf(story.current);
      const end = all.top + all.height;
      const keys = [[all.top, 0], [a.top, 0.17], [a.top + a.height - vh, 0.33], [e.top, 0.44], [e.top + e.height - vh * 0.5, 0.53]];
      if (s) keys.push([s.top, 0.67], [s.top + s.height - vh, 0.86]);
      keys.push([end - vh * 1.1, 1]);
      progress.current = clamp(along(keys, y));
      if (y === lastY) return;
      lastY = y;
      // the room dims while the paragraph is read, then the lights come back
      const dim = (range(y, a.top - vh * 0.7, a.top - vh * 0.1) * (1 - range(y, a.top + a.height - vh * 0.9, a.top + a.height - vh * 0.35)) * 0.8).toFixed(3);
      if (dim !== lastTint) tint.current.style.opacity = lastTint = dim;
      const list = text.current.children;
      const now = Math.round(range(y, a.top - vh * 0.35, a.top + a.height * 0.38) * list.length);
      if (now !== lit) { for (let i = 0; i < list.length; i++) list[i].classList.toggle("is-lit", i < now); lit = now; }
    });
  }, [words, timeline.length]);

  const now = roles.length ? roles[role % roles.length] : null;
  const name = tx(profile.name, lang);

  return (
    <section ref={root} className="sl-opening">
      <div className="sl-stage">
        <ScrollFilm className="sl-film" count={FRAMES} urlFor={frameUrl} progress={progress} settle
          label="A pink tiled server room, frozen one second after a launch: phones, windows, keycaps and glass hang in the air while a yellow robot dives to catch a laptop" />
        <div className="sl-shade" />
        <div ref={tint} className="sl-tint" />
      </div>

      <div ref={reveals} className="sl-over">
        <div ref={home} id="home" data-scroll-offset="0" className="sl-hero">
          <div>
            <p className="sl-mono sl-hello">{t("hello")} {name}{now && <span key={now.id} className="sl-role">{tx(now.label, lang)}</span>}</p>
            <h1 className="sl-big"><span>{copy.hero_1}</span><span>{copy.hero_2}</span></h1>
          </div>
          <div className="sl-hero-side">
            <a href="#projects" className="sl-btn is-sunny">{t("see_work")}</a>
            <p className="sl-mono">{t("available")}</p>
          </div>
        </div>

        <div ref={about} id="about" data-scroll-offset="0" className="sl-about">
          <div className="sl-about-pin">
            <p className="sr-only">{copy.manifest.replaceAll("*", "")}</p>
            <p ref={text} className="sl-manifest" aria-hidden="true" data-run={lang !== "hi"}>
              {words.map(({ w, loud }, i) => <span key={i} className={loud ? "is-loud" : ""}>{w}<wbr />{lang === "hi" ? " " : ""}</span>)}
            </p>
            <div className="sl-roles">
              {profile.photo && <Door className="sl-portrait"><img src={profile.photo} alt={name} /></Door>}
              {roles.map((r) => <p key={r.id}><b className="sl-mono">{tx(r.label, lang)}</b>{tx(r.tagline, lang)}</p>)}
            </div>
          </div>
        </div>

        <div ref={exhibit} className="sl-exhibit"><p data-ink className="sl-mono">{copy.exhibit}</p></div>

        {timeline.length > 0 && (
          <div ref={story} id="story" data-scroll-offset="0" className="sl-story">
            <h2 data-ink className="sl-ticket is-title"><span className="sl-title">{t("story_title")}</span></h2>
            {timeline.map((it) => (
              <article key={it.id} data-ink className="sl-ticket">
                <p className="sl-mono"><span>{it.year}</span><span>{it.range}</span></p>
                <h3>{tx(it.title, lang)}</h3>
                <p className="sl-org">{it.org}</p>
                {tx(it.desc, lang).split(/\n+/).map((l) => l.replace(/^\s*[-–•]\s*/, "").trim()).filter(Boolean).map((l) => <p key={l}>{l}</p>)}
              </article>
            ))}
          </div>
        )}
        <div className="sl-breath" />
      </div>
    </section>
  );
}
