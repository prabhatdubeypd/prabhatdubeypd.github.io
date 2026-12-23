import { useCallback, useMemo, useState } from "react";
import { AnimatePresence } from "framer-motion";
import GamesLoader from "../../components/GamesLoader";
import KingCard from "../../components/KingCard";
import Snippets from "../../components/Snippets";
import { useData } from "../../context/DataContext";
import useWorks from "../afterhours/works";
import useCategory from "../useCategory";
import About from "./About";
import Counter from "./Counter";
import Hero from "./Hero";
import Nav from "./Nav";
import Rails from "./Rails";
import Receipt from "./Receipt";
import Viewer from "./Viewer";
import "./standby.css";

/** The projects stand in a queue, dressed for the cold, and step forward when they are called. */
export default function Standby() {
  const { categories, projects, timeline } = useData();
  const { works, hobbies, kinds } = useWorks();
  const [openId, setOpenId] = useCategory();
  const [start, setStart] = useState(null); // the project to show first inside the opened category
  const pick = useCallback((id, project = null) => { setStart(project); setOpenId(id); }, [setOpenId]);
  const open = useCallback((p, id) => pick(id ?? p.categories.at(-1), p.id), [pick]);
  const close = useCallback(() => pick(null), [pick]);
  // the ones with a photo stand in front; phones and browsers take turns
  const queue = useMemo(() => {
    const all = works.length ? works : hobbies, out = [];
    const groups = [all.filter((p) => p.image && p.device === "phone"), all.filter((p) => p.image && p.device !== "phone"), all.filter((p) => !p.image && p.device === "phone"), all.filter((p) => !p.image && p.device !== "phone")];
    for (const [a, b] of [[groups[0], groups[1]], [groups[2], groups[3]]]) { const [x, y] = [[...a], [...b]]; while (x.length || y.length) out.push(...x.splice(0, 1), ...y.splice(0, 1)); }
    return out;
  }, [works, hobbies]);
  const rails = useMemo(() => categories.map((c) => ({ ...c, works: projects.filter((p) => p.categories.includes(c.id)) })).filter((c) => c.works.length), [categories, projects]);
  return (
    <div className="sb">
      <Nav />
      <main>
        {queue.length > 0 && <Hero list={queue} onOpen={open} busy={openId != null} />}
        <Rails kinds={rails} onOpen={open} />
        <About />
        {timeline.length > 0 && <Receipt />}
        <div className="sb-snippets"><Snippets /></div>
      </main>
      <Counter kinds={kinds} />
      <KingCard />
      <GamesLoader />
      <AnimatePresence>
        {categories.some((c) => c.id === openId) && <Viewer key="viewer" id={openId} start={start} onPick={pick} onClose={close} />}
      </AnimatePresence>
    </div>
  );
}
