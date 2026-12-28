import { useEffect, useState } from "react";
import { Menu, Moon, Spade, Sun, X } from "lucide-react";
import PipMark from "../../components/PipMark";
import DhruvMark from "../../components/DhruvMark";
import { useData } from "../../context/DataContext";
import { useSettings } from "../../context/SettingsContext";
import { prefetchGames } from "../../lib/games";
import { tx } from "../../lib/i18n";
import Door, { Drum } from "./Door";

export default function Nav() {
  const { lang, setLang, theme, setTheme } = useSettings();
  const { profile, features, t } = useData();
  const [menu, setMenu] = useState(false);
  const games = features.kingGames !== false;

  useEffect(() => {
    if (!menu) return undefined;
    const key = (e) => e.key === "Escape" && setMenu(false);
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [menu]);

  const links = [["#projects", t("projects")], ["#story", t("story")], ["#snippets", "Snippets"], ["https://lab.prabhatdubey.com", <PipMark key="pip" />], ["https://dhruv.prabhatdubey.com", <DhruvMark key="dhruv" />], ["#contact", t("contact")]];
  const openGames = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    window.dispatchEvent(new CustomEvent(games ? "open-king-games" : "open-king-card", { detail: { x: r.left + r.width / 2, y: r.bottom } }));
  };
  const hire = () => { setMenu(false); window.dispatchEvent(new CustomEvent("open-hire")); };

  return (
    <header className="sl-nav">
      <a href="#home" className="sl-logo"><Door><Drum /></Door><span>{tx(profile.name, lang)}</span></a>
      <nav className="sl-nav-links" aria-label="Sections">
        {links.map(([href, label]) => <a key={href} href={href}>{label}</a>)}
      </nav>
      <div className="sl-nav-tools">
        <button type="button" onClick={() => setLang(lang === "en" ? "hi" : "en")} aria-label="Change language">{lang === "en" ? "हिं" : "EN"}</button>
        <button type="button" onClick={openGames} onPointerEnter={games ? prefetchGames : undefined} aria-label="Games and card"><Spade size={16} /></button>
        {features.bell !== false && (
          <button type="button" onClick={() => setTheme(theme === "dark" ? "light" : "dark")} aria-label="Light or dark">{theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}</button>
        )}
        <button type="button" className="sl-cta" onClick={hire}>{t("hire")}</button>
        <button type="button" className="sl-nav-toggle" onClick={() => setMenu((m) => !m)} aria-expanded={menu} aria-label="Menu">{menu ? <X size={18} /> : <Menu size={18} />}</button>
      </div>
      {menu && (
        <nav className="sl-nav-more" aria-label="Menu">
          {links.map(([href, label]) => <a key={href} href={href} onClick={() => setMenu(false)}>{label}</a>)}
        </nav>
      )}
    </header>
  );
}
