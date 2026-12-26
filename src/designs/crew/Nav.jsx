import { useEffect, useState } from "react";
import { Spade } from "lucide-react";
import { useData } from "../../context/DataContext";
import { useSettings } from "../../context/SettingsContext";
import { prefetchGames } from "../../lib/games";
import { tx } from "../../lib/i18n";
import { fire } from "../afterhours/works";

export default function Nav() {
  const { lang, setLang } = useSettings();
  const { profile, features, t } = useData();
  const [at, setAt] = useState("home");
  const games = features.kingGames !== false;
  const links = [["home", tx({ en: "Home", hi: "होम" }, lang)], ["projects", tx({ en: "Work", hi: "काम" }, lang)], ["about", tx({ en: "About", hi: "परिचय" }, lang)], ["contact", t("contact")]];
  // the part of the page that crosses the middle of the screen
  useEffect(() => {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) setAt(e.target.dataset.at || e.target.id); }), { rootMargin: "-45% 0px -54% 0px" });
    ["home", "projects", "story", "about", "contact"].forEach((id) => { const el = document.getElementById(id); if (el) io.observe(el); });
    return () => io.disconnect();
  }, []);
  const openGames = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    fire(games ? "open-king-games" : "open-king-card", { x: r.left + r.width / 2, y: r.bottom })();
  };
  return (
    <header className="cw-top" data-first>
      <nav className="cw-nav" aria-label="Sections" data-b="Grid" data-name="menu">
        <a href="#home" className="cw-logo" aria-label={tx(profile.name, lang)}>{profile.name.en.trim()[0]}</a>
        {links.map(([id, label]) => <a key={id} href={`#${id}`} aria-current={at === id || undefined}>{label}</a>)}
      </nav>
      <div className="cw-tools" data-b="Mobile" data-name="tools">
        <button type="button" onClick={() => setLang(lang === "en" ? "hi" : "en")} aria-label="Change language" className="cw-lang">{lang === "en" ? "हिं" : "EN"}</button>
        <button type="button" className="cw-wide" onClick={openGames} onPointerEnter={games ? prefetchGames : undefined} aria-label="Games and card"><Spade size={16} /></button>
        <button type="button" className="cw-hire cw-wide" onClick={fire("open-hire")}>{t("hire")}</button>
      </div>
    </header>
  );
}
