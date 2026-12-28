import { useEffect, useState } from "react";
import { Menu, Moon, Spade, Sun, X } from "lucide-react";
import PipMark from "../../components/PipMark";
import DhruvMark from "../../components/DhruvMark";
import { useData } from "../../context/DataContext";
import { useSettings } from "../../context/SettingsContext";
import { prefetchGames } from "../../lib/games";
import { tx } from "../../lib/i18n";
import { fire } from "../afterhours/works";
import { Mark } from "./parts";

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
  const links = [["#projects", t("projects")], ["#about", tx({ en: "About", hi: "परिचय" }, lang)], ["#story", t("story")], ["#snippets", "Snippets"], ["https://lab.prabhatdubey.com", <PipMark key="pip" />], ["https://dhruv.prabhatdubey.com", <DhruvMark key="dhruv" />], ["#contact", t("contact")]];
  const openGames = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    fire(games ? "open-king-games" : "open-king-card", { x: r.left + r.width / 2, y: r.bottom })();
  };
  return (
    <header className="sb-nav" data-open={menu || undefined}>
      <a href="#home" className="sb-logo"><Mark /><span>{tx(profile.name, lang)}</span></a>
      <nav className="sb-links" aria-label="Sections">{links.map(([href, label]) => <a key={href} href={href}>{label}</a>)}</nav>
      <div className="sb-tools">
        <button type="button" onClick={() => setLang(lang === "en" ? "hi" : "en")} aria-label="Change language">{lang === "en" ? "हिं" : "EN"}</button>
        <button type="button" onClick={openGames} onPointerEnter={games ? prefetchGames : undefined} aria-label="Games and card"><Spade size={18} /></button>
        {features.bell !== false && <button type="button" onClick={() => setTheme(theme === "dark" ? "light" : "dark")} aria-label="Night or day">{theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}</button>}
        <button type="button" className="sb-hire" onClick={fire("open-hire")}>{t("hire")}</button>
        <button type="button" className="sb-toggle" onClick={() => setMenu((m) => !m)} aria-expanded={menu} aria-label="Menu">{menu ? <X size={20} /> : <Menu size={20} />}</button>
      </div>
      {menu && (
        <nav className="sb-more" aria-label="Menu">
          {links.map(([href, label]) => <a key={href} href={href} onClick={() => setMenu(false)}>{label}</a>)}
          <button type="button" onClick={() => { setMenu(false); fire("open-hire")(); }}>{t("hire")}</button>
        </nav>
      )}
    </header>
  );
}
