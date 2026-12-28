import { useEffect, useRef, useState } from "react";
import { Menu, Moon, Spade, Sun, X } from "lucide-react";
import PipMark from "../../components/PipMark";
import DhruvMark from "../../components/DhruvMark";
import { useData } from "../../context/DataContext";
import { useSettings } from "../../context/SettingsContext";
import { prefetchGames } from "../../lib/games";
import { tx } from "../../lib/i18n";
import { boxOf, onFrame, view } from "../motion";

/** Quiet top bar. Turns to paper-on-dusk once the contact sheet is under it. */
export default function Nav() {
  const { lang, setLang, theme, setTheme } = useSettings();
  const { profile, features, t } = useData();
  const [menu, setMenu] = useState(false);
  const bar = useRef(null);

  useEffect(() => onFrame(() => {
    const el = bar.current;
    const contact = document.getElementById("contact");
    if (!el || !contact) return;
    const top = boxOf(contact).top - view.y;
    const dark = String(top < 40);
    const away = String(top < -24 && !el.contains(document.activeElement)); // the sheet is taller than the screen: leave it all the room
    const solid = String(view.y > 60);
    if (el.dataset.dark !== dark) el.dataset.dark = dark;
    if (el.dataset.away !== away) el.dataset.away = away;
    if (el.dataset.solid !== solid) el.dataset.solid = solid;
  }), []);

  const links = [
    ["#story", t("story")],
    ["#projects", t("projects")],
    ["#snippets", "Snippets"], ["https://lab.prabhatdubey.com", <PipMark key="pip" />], ["https://dhruv.prabhatdubey.com", <DhruvMark key="dhruv" />],
    ["#contact", t("contact")],
  ];
  const openCard = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    window.dispatchEvent(new CustomEvent(features.kingGames !== false ? "open-king-games" : "open-king-card", {
      detail: { x: r.left + r.width / 2, y: r.bottom },
    }));
  };

  return (
    <header ref={bar} className="mk-nav" data-dark="false" data-solid="false">
      <a href="#home" className="flex items-center gap-2.5">
        <span style={{ fontFamily: "var(--mk-kanji)", fontSize: 16, color: "var(--mk-lavender)" }} aria-hidden="true">藤</span>
        {tx(profile.name, lang)}
      </a>
      <nav className="mk-nav-links" aria-label="Sections">
        {links.map(([href, label]) => <a key={href} href={href} className="mk-link">{label}</a>)}
      </nav>
      <div className="flex items-center gap-1">
        <button className="mk-nav-btn" onClick={() => setLang(lang === "en" ? "hi" : "en")} aria-label="Change language">{lang === "en" ? "हिं" : "EN"}</button>
        <button className="mk-nav-btn" onClick={openCard} onPointerEnter={features.kingGames !== false ? prefetchGames : undefined} aria-label="Games and card"><Spade size={16} /></button>
        {features.bell !== false && (
          <button className="mk-nav-btn" onClick={() => setTheme(theme === "dark" ? "light" : "dark")} aria-label="Light or dark">
            {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        )}
        <button className="mk-nav-btn mk-nav-menu" onClick={() => setMenu((m) => !m)} aria-expanded={menu} aria-label="Menu">{menu ? <X size={18} /> : <Menu size={18} />}</button>
      </div>
      {menu && (
        <nav className="mk-nav-more mk-nav-menu" aria-label="Menu">
          {links.map(([href, label]) => <a key={href} href={href} onClick={() => setMenu(false)}>{label}</a>)}
        </nav>
      )}
    </header>
  );
}
