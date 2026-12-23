import { useCallback, useState } from "react";
import { AnimatePresence } from "framer-motion";
import GamesLoader from "../../components/GamesLoader";
import KingCard from "../../components/KingCard";
import Snippets from "../../components/Snippets";
import { useData } from "../../context/DataContext";
import useCategory from "../useCategory";
import Build from "./Build";
import Hero from "./Hero";
import Nav from "./Nav";
import Platform from "./Platform";
import Route from "./Route";
import Stops from "./Stops";
import Terminus from "./Terminus";
import Trains from "./Trains";
import Viewer from "./Viewer";
import useLine from "./worlds";
import "./mainline.css";

/** A railway with one line, `main`. Every project is a stop on it. */
export default function MainLine() {
  const { categories, timeline } = useData();
  const { works, stops, all, lines } = useLine();
  const [openId, setOpenId] = useCategory();
  const [start, setStart] = useState(null); // the project to show first inside the opened category
  const pick = useCallback((id, project = null) => { setStart(project); setOpenId(id); }, [setOpenId]);
  const open = useCallback((p, id) => pick(id ?? p.categories.at(-1), p.id), [pick]);
  const close = useCallback(() => pick(null), [pick]);
  const app = works.find((p) => p.device === "phone" && p.image) || works.find((p) => p.device === "phone") || works[0];

  return (
    <div className="ml">
      <Nav />
      <main>
        {stops.length > 0 && <Hero stops={stops} onOpen={open} busy={openId != null} />}
        {all.length > 0 && <Stops all={all} lines={lines} onOpen={open} />}
        {app && <Build project={app} />}
        <Trains lines={lines} onOpen={open} />
        <Platform />
        {timeline.length > 0 && <Route />}
        <div className="ml-snippets"><Snippets /></div>
      </main>
      <Terminus />
      <KingCard />
      <GamesLoader />
      <AnimatePresence>
        {categories.some((c) => c.id === openId) && <Viewer key="viewer" id={openId} start={start} onPick={pick} onClose={close} />}
      </AnimatePresence>
    </div>
  );
}
