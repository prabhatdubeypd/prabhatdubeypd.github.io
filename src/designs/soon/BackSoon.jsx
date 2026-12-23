import { useEffect, useMemo, useRef, useState } from "react";
import { Languages, Moon, Pause, Play, Sun } from "lucide-react";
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
import Swing, { Rise } from "../swing/Swing";
import { SIGN, WORDS } from "./copy";
import "./soon.css";

const NEEDS_CPU = ["chess", "ludo", "pool"]; // playable alone only when the computer may play (same rule as the games room)
const playable = (g) => !g.key.startsWith("_") && g.enabled !== false && (!NEEDS_CPU.includes(g.key) || /(^|,)\s*cpu\s*(,|$)/i.test(g.modes || ""));

const useNow = () => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id); }, []);
  return now;
};

const pad = (n) => String(n).padStart(2, "0");
/** The time left: large on the left side of the rope, small and always readable in the bar. */
function Countdown({ until, w, small }) {
  const left = Math.max(0, Math.ceil((until - useNow()) / 1000));
  const days = Math.floor(left / 86400);
  const parts = [[Math.floor(left / 3600) % 24, w.hours], [Math.floor(left / 60) % 60, w.minutes], [left % 60, w.seconds]];
  if (small) return left ? <b role="timer" aria-label={w.left} className="bs-small">{days > 0 && `${days} ${w.days} `}{parts.map(([n]) => pad(n)).join(":")}</b> : <b>{w.late}</b>;
  const shown = days ? [[days, w.days], ...parts.slice(0, 2)] : parts;
  return <div className="bs-count">{shown.map(([n, name]) => <span key={name}><b>{pad(n)}</b><small>{name}</small></span>)}</div>;
}

export default function BackSoon({ back }) {
  const { loading, error, profile, features } = useData();
  const { lang, setLang, theme, setTheme } = useSettings();
  const m = soonOf(useSiteSettings());
  const w = WORDS[lang] || WORDS.en;
  const [rows, setRows] = useState([]);
  const playing = useRef(false);
  const [rest, setRest] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const swing = useRef(null);
  useFonts("mainline");

  const until = m.until ? Date.parse(m.until) : null;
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

  // the sign on the rope follows the language and the opening time, and is changed when the site opens again
  const [top, low] = SIGN[lang === "hi" ? "hi" : "en"][back ? "open" : "soon"];
  const info = { top, low, at: back ? null : until };
  const was = useRef(back);
  useEffect(() => {
    if (was.current === back) swing.current?.tell(info); else swing.current?.show("sign", info);
    was.current = back;
    swing.current?.sync();
  }, [top, until, back]); // eslint-disable-line react-hooks/exhaustive-deps

  const play = (e, game) => {
    const r = e.currentTarget.getBoundingClientRect();
    window.dispatchEvent(new CustomEvent("open-king-games", { detail: { x: r.left + r.width / 2, y: r.top + r.height / 2, game } }));
  };

  const title = back ? w.back : say("title");
  const wait = canPlay ? w.games : w.soon;
  return (
    <div className="bs">
      <Swing
        ref={swing} first="sign" info={info} rest={rest} className={canPlay && games.length ? "has-games" : ""}
        right={<div className="bs-page is-title"><h1 data-words key={title} data-long={title.length > 16 || undefined}><Rise text={title} whole={lang === "hi"} /></h1></div>}
        left={<div className="bs-page is-time" aria-hidden="true"><div data-words>{back ? <p className="bs-big">{w.open}</p> : until ? <Countdown until={until} w={w} /> : <p className="bs-big">{wait}</p>}</div></div>}
      >
        <header className="bs-top" data-ui>
          <b>{profile?.name?.[lang] || profile?.name?.en || "Prabhat Dubey"}</b>
          <button type="button" onClick={() => setRest(!rest)} aria-label={rest ? w.go : w.stop} title={rest ? w.go : w.stop}>{rest ? <Play size={18} /> : <Pause size={18} />}</button>
          <button type="button" onClick={() => setLang(lang === "en" ? "hi" : "en")} aria-label={w.language} title={w.language}><Languages size={18} /></button>
          <button type="button" onClick={() => setTheme(theme === "dark" ? "light" : "dark")} aria-label={w.theme} title={w.theme}>{theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}</button>
        </header>
        <div className="bs-dock" data-ui>
          <div>
            <p className="bs-text">{back ? w.backText : say("text")}</p>
            {!back && until && <p className="bs-when"><Countdown until={until} w={w} small />{" "}<span>{w.when} {new Date(until).toLocaleString(lang === "hi" ? "hi-IN" : "en-IN", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</span></p>}
          </div>
          <div className="bs-acts">
            {back && <button type="button" className="bs-btn is-main" onClick={() => window.location.reload()}>{w.open}</button>}
            {!back && canPlay && <button type="button" className="bs-btn is-main" onPointerEnter={prefetchGames} onClick={(e) => play(e)}>{w.play}</button>}
            {!back && ready && m.contact !== false && <button type="button" className="bs-btn" onClick={() => window.dispatchEvent(new CustomEvent("open-hire"))}>{w.write}</button>}
          </div>
        </div>
      </Swing>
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
