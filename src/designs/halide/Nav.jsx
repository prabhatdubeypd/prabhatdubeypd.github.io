import { useEffect, useRef, useState } from "react";
import { Menu, Moon, Spade, Sun, X } from "lucide-react";
import PipMark from "../../components/PipMark";
import DhruvMark from "../../components/DhruvMark";
import { useData } from "../../context/DataContext";
import { useSettings } from "../../context/SettingsContext";
import { prefetchGames } from "../../lib/games";
import { tx } from "../../lib/i18n";
import { useTick } from "../afterhours/hooks";
import { fire } from "../afterhours/works";
import { boxOf } from "../motion";
import { Mark } from "./parts";

/** One small bar in the middle. It turns light while the paper passes behind it. */
export default function Nav({ paper }) {
  const { lang, setLang, theme, setTheme } = useSettings();
  const { profile, features, t } = useData();
  const [menu, setMenu] = useState(false);
  const bar = useRef(null);
  const games = features.kingGames !== false;
  useTick(({ y }) => {
    const b = paper.current && boxOf(paper.current);
    const on = b && y + 38 > b.top && y + 38 < b.top + b.height ? "paper" : "stage";
    if (bar.current.dataset.over !== on) bar.current.dataset.over = on;
  });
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
    <header ref={bar} className="hl-nav" data-over="stage">
      <a href="#home" className="hl-logo"><Mark /><span>{tx(profile.name, lang)}</span></a>
      <nav className="hl-links" aria-label="Sections">{links.map(([href, label]) => <a key={href} href={href}>{label}</a>)}</nav>
      <div className="hl-tools">
        <button type="button" onClick={() => setLang(lang === "en" ? "hi" : "en")} aria-label="Change language">{lang === "en" ? "हिं" : "EN"}</button>
        <button type="button" onClick={openGames} onPointerEnter={games ? prefetchGames : undefined} aria-label="Games and card"><Spade size={17} /></button>
        {features.bell !== false && <button type="button" onClick={() => setTheme(theme === "dark" ? "light" : "dark")} aria-label="Night or day">{theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}</button>}
        <button type="button" className="hl-hire" onClick={fire("open-hire")}>{t("hire")}</button>
        <button type="button" className="hl-toggle" onClick={() => setMenu((m) => !m)} aria-expanded={menu} aria-label="Menu">{menu ? <X size={19} /> : <Menu size={19} />}</button>
      </div>
      {menu && <nav className="hl-more" aria-label="Menu">{links.map(([href, label]) => <a key={href} href={href} onClick={() => setMenu(false)}>{label}</a>)}</nav>}
    </header>
  );
}
