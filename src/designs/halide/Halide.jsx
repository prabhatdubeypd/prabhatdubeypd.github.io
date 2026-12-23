import { useCallback, useMemo, useRef, useState } from "react";
import { AnimatePresence } from "framer-motion";
import GamesLoader from "../../components/GamesLoader";
import KingCard from "../../components/KingCard";
import Snippets from "../../components/Snippets";
import { useData } from "../../context/DataContext";
import useWorks from "../afterhours/works";
import useCategory from "../useCategory";
import Contact from "./Contact";
import Nav from "./Nav";
import { About, Story } from "./Paper";
import { Cursor } from "./parts";
import Sheet from "./Sheet";
import Stage from "./Stage";
import Viewer from "./Viewer";
import "./halide.css";

/** One cloud of glowing grains takes five shapes as you scroll, the last of them a camera that looks at the work. */
export default function Halide() {
  const { categories, projects, timeline } = useData();
  const { works, kinds } = useWorks();
  const [openId, setOpenId] = useCategory();
  const [start, setStart] = useState(null); // the project to show first inside the opened category
  const paper = useRef(null);
  const pick = useCallback((id, project = null) => { setStart(project); setOpenId(id); }, [setOpenId]);
  const open = useCallback((p, id) => pick(id ?? p.categories.at(-1), p.id), [pick]);
  const close = useCallback(() => pick(null), [pick]);
  const rolls = useMemo(() => categories.map((c) => ({ ...c, works: projects.filter((p) => p.categories.includes(c.id)) })).filter((c) => c.works.length), [categories, projects]);
  return (
    <div className="hl">
      <Cursor />
      <Nav paper={paper} />
      <main>
        <Stage works={works} kinds={kinds} onOpen={open} />
        <div className="hl-under">
          <div ref={paper} className="hl-paper">
            <Sheet kinds={rolls} onOpen={open} />
            <About />
            {timeline.length > 0 && <Story />}
            <div className="hl-snippets"><Snippets /></div>
          </div>
        </div>
      </main>
      <Contact />
      <KingCard />
      <GamesLoader />
      <AnimatePresence>
        {categories.some((c) => c.id === openId) && <Viewer key="viewer" id={openId} start={start} onPick={pick} onClose={close} />}
      </AnimatePresence>
    </div>
  );
}
