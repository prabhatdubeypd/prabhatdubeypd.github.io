import { useEffect, useMemo, useRef, useState } from "react";
import { Languages, Moon, Sun } from "lucide-react";
import { GameArt } from "../../components/GameArt";
import GamesLoader from "../../components/GamesLoader";
import HireModal from "../../components/HireModal";
import { useData } from "../../context/DataContext";
import { useSettings } from "../../context/SettingsContext";
import { soonOf } from "../../lib/backSoon";
import { prefetchGames } from "../../lib/games";
import { useSiteSettings } from "../../lib/siteExtras";
import { supabase } from "../../lib/supabase";
import useFonts from "../useFonts";
import { WORDS } from "./copy";
import "./soon.css";

const NEEDS_CPU = ["chess", "ludo", "pool"]; // playable alone only when the computer may play (same rule as the games room)
const playable = (g) => !g.key.startsWith("_") && g.enabled !== false && (!NEEDS_CPU.includes(g.key) || /(^|,)\s*cpu\s*(,|$)/i.test(g.modes || ""));

const useNow = () => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id); }, []);
  return now;
};

function Countdown({ until, w, lang }) {
  const left = Math.max(0, Math.ceil((until - useNow()) / 1000));
  if (!left) return <p className="bs-late">{w.late}</p>;
  const parts = [[Math.floor(left / 86400), w.days], [Math.floor(left / 3600) % 24, w.hours], [Math.floor(left / 60) % 60, w.minutes], [left % 60, w.seconds]];
  const shown = parts[0][0] ? parts : parts.slice(1);
  return (
    <>
      <div className="bs-count" role="timer" aria-label={w.left}>
        {shown.map(([n, name]) => <span key={name}><b key={n}>{String(n).padStart(2, "0")}</b><small>{name}</small></span>)}
      </div>
      <p className="bs-when">{w.when} {new Date(until).toLocaleString(lang === "hi" ? "hi-IN" : "en-IN", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</p>
    </>
  );
}

/** The machine: the site is in the wash. The ring fills as the planned time passes. */
function Machine({ from, until }) {
  const now = useNow();
  const share = from && until > from ? Math.min(1, Math.max(0, (now - from) / (until - from))) : null;
  return (
    <svg className="bs-machine" viewBox="0 0 400 400" aria-hidden="true">
      <circle cx="200" cy="200" r="190" fill="#f6f2ea" />
      <circle cx="200" cy="200" r="173" fill="none" stroke="#0e0c0d" strokeOpacity=".12" strokeWidth="12" />
      {share !== null && <circle className="bs-ring" cx="200" cy="200" r="173" pathLength="1" fill="none" stroke="#f2c230" strokeWidth="12" strokeLinecap="round" strokeDasharray="1" strokeDashoffset={1 - share} transform="rotate(-90 200 200)" />}
      <circle cx="200" cy="200" r="152" fill="#0e0c0d" />
      <g className="bs-drum">{[0, 60, 120, 180, 240, 300].map((a) => <path key={a} d="M200 74c16 10 16 30 0 42" transform={`rotate(${a} 200 200)`} fill="none" stroke="#3b3537" strokeWidth="12" strokeLinecap="round" />)}</g>
      <g className="bs-load">
        <g transform="translate(200 122) rotate(-14)"><g className="bs-bit"><rect x="-44" y="-30" width="88" height="62" rx="8" fill="#f6f2ea" /><path d="M-44-14v-8a8 8 0 0 1 8-8h72a8 8 0 0 1 8 8v8z" fill="#8fb8e8" /><rect x="-33" y="-3" width="36" height="8" rx="4" fill="#0e0c0d" /><rect x="-33" y="11" width="22" height="8" rx="4" fill="#f1a7b9" /><rect x="11" y="-4" width="24" height="25" rx="5" fill="#9fd8c3" /></g></g>
        <g transform="translate(272 226) rotate(24)"><g className="bs-bit is-b"><rect x="-22" y="-40" width="44" height="80" rx="11" fill="#f1a7b9" /><rect x="-15" y="-31" width="30" height="22" rx="5" fill="#0e0c0d" /><rect x="-15" y="-2" width="30" height="7" rx="3.5" fill="#0e0c0d" /><rect x="-15" y="11" width="18" height="7" rx="3.5" fill="#f6f2ea" /></g></g>
        <g transform="translate(148 262) rotate(-32)"><g className="bs-bit is-c"><path d="M-8-44a22 22 0 0 0-10 38v42a10 10 0 0 0 20 0v-42a22 22 0 0 0-2-38v20l-8 6-8-6z" transform="translate(5 0)" fill="#f2c230" /></g></g>
        <g transform="translate(214 200)"><g className="bs-bit is-b"><path d="M-22-14l-14 14 14 14M22-14l14 14-14 14M7-22l-14 44" fill="none" stroke="#9fd8c3" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" /></g></g>
      </g>
      <path d="M92 150a120 120 0 0 1 82-68" fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth="12" strokeLinecap="round" />
    </svg>
  );
}

export default function BackSoon({ back }) {
  const { loading, error, profile, features } = useData();
  const { lang, setLang, theme, setTheme } = useSettings();
  const m = soonOf(useSiteSettings());
  const w = WORDS[lang] || WORDS.en;
  const [rows, setRows] = useState([]);
  const playing = useRef(false);
  useFonts("softlaunch");

  const until = m.until ? Date.parse(m.until) : null;
  const from = m.from ? Date.parse(m.from) : null;
  const say = (k) => m[`${k}_${lang}`] || m[`${k}_en`] || w[k];
  const ready = !loading && !error;
  const canPlay = ready && m.games !== false && features?.kingGames !== false;

  useEffect(() => {
    if (!canPlay) return;
    supabase.from("games").select("*").then(({ data }) => { if (data) setRows(data); });
  }, [canPlay]);
  const games = useMemo(() => rows.filter(playable).sort((a, b) => (a.sort ?? 99) - (b.sort ?? 99)), [rows]);

  useEffect(() => {
    const h = () => { playing.current = true; };
    window.addEventListener("open-king-games", h);
    return () => window.removeEventListener("open-king-games", h);
  }, []);
  // finished: open the site, unless a game may be running. Then the button waits for them.
  useEffect(() => {
    if (!back || playing.current) return undefined;
    const id = setTimeout(() => { if (!playing.current) window.location.reload(); }, 2500);
    return () => clearTimeout(id);
  }, [back]);

  const play = (e, game) => {
    const r = e.currentTarget.getBoundingClientRect();
    window.dispatchEvent(new CustomEvent("open-king-games", { detail: { x: r.left + r.width / 2, y: r.top + r.height / 2, game } }));
  };

  return (
    <div className="bs">
      <header className="bs-top">
        <b>{profile?.name?.[lang] || profile?.name?.en}</b>
        <button type="button" onClick={() => setLang(lang === "en" ? "hi" : "en")} aria-label={w.language}><Languages size={18} /></button>
        <button type="button" onClick={() => setTheme(theme === "dark" ? "light" : "dark")} aria-label={w.theme}>{theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}</button>
      </header>
      <main className="bs-main">
        <div className="bs-words">
          <h1>{back ? w.back : say("title")}</h1>
          <p className="bs-text">{back ? w.backText : say("text")}</p>
          {!back && until && <Countdown until={until} w={w} lang={lang} />}
          <div className="bs-acts">
            {back && <button type="button" className="bs-btn is-main" onClick={() => window.location.reload()}>{w.open}</button>}
            {!back && canPlay && <button type="button" className="bs-btn is-main" onPointerEnter={prefetchGames} onClick={(e) => play(e)}>{w.play}</button>}
            {!back && ready && m.contact !== false && <button type="button" className="bs-btn" onClick={() => window.dispatchEvent(new CustomEvent("open-hire"))}>{w.write}</button>}
          </div>
        </div>
        <Machine from={from} until={until} />
      </main>
      {canPlay && games.length > 0 && (
        <section className="bs-games" aria-label={w.games}>
          <h2>{w.games}</h2>
          <ul>
            {games.map((g) => (
              <li key={g.key}><button type="button" onPointerEnter={prefetchGames} onClick={(e) => play(e, g.key)}><span aria-hidden="true"><GameArt kind={g.key} /></span>{g[`title_${lang}`] || g.title_en || g.key}</button></li>
            ))}
          </ul>
        </section>
      )}
      {ready && <><HireModal />{canPlay && <GamesLoader />}</>}
    </div>
  );
}
