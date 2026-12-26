import { useCallback, useState } from "react";
import { AnimatePresence } from "framer-motion";
import GamesLoader from "../../components/GamesLoader";
import InTurns from "../../components/InTurns";
import KingCard from "../../components/KingCard";
import Snippets from "../../components/Snippets";
import { useData } from "../../context/DataContext";
import { useSettings } from "../../context/SettingsContext";
import { tx } from "../../lib/i18n";
import useCategory from "../useCategory";
import About from "./About";
import Contact from "./Contact";
import Nav from "./Nav";
import { Offer, Poster } from "./Offer";
import Room from "./Room";
import Satin from "./Satin";
import { Live, Shows } from "./Shows";
import Stage from "./Stage";
import Story from "./Story";
import Tools from "./Tools";
import Vision from "./Vision";
import Work from "./Work";
import useWorks from "./works";
import "./afterhours.css";

/** A gallery that stays open at night, hung with everything on the site. */
export default function AfterHours() {
  const { lang, theme } = useSettings();
  const { categories, roles } = useData();
  const { works, all, fan, cascade, shows, live, tools, kinds } = useWorks();
  const [openId, setOpenId] = useCategory();
  const [start, setStart] = useState(null); // the project to stand in front of inside the opened category
  const pick = useCallback((id, project = null) => { setStart(project); setOpenId(id); }, [setOpenId]);
  const open = useCallback((p, id) => pick(id ?? p.categories.at(-1), p.id), [pick]);
  const close = useCallback(() => pick(null), [pick]);
  const photos = works.filter((p) => p.image);

  return (
    <div className="ah">
      <InTurns><Satin dark={theme === "dark"} /></InTurns>
      <div className="ah-grain" />
      <Nav />
      <main className="ah-main">
        <Stage fan={fan} cascade={cascade} tools={tools} onOpen={open} />
        <InTurns>
        {shows.length > 0 && <Shows shows={shows} onOpen={open} />}
        <Live live={live} />
        <Vision kinds={kinds} photos={photos.length ? photos : works} onOpen={open} onCategory={pick} />
        <Work all={all} onOpen={open} />
        <Tools tools={tools} />
        <Story facts={roles.map((r) => tx(r.label, lang))} />
        <About all={all} onOpen={open} />
        <Offer kinds={kinds} />
        <Poster words={kinds.map((c) => tx(c.name, lang))} photos={photos} />
        <div className="ah-snippets"><Snippets /></div>
        </InTurns>
      </main>
      <InTurns><Contact /><KingCard /><GamesLoader /></InTurns>
      <AnimatePresence>
        {categories.some((c) => c.id === openId) && <Room key="room" id={openId} start={start} onPick={pick} onClose={close} />}
      </AnimatePresence>
    </div>
  );
}
