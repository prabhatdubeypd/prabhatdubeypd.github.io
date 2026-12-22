import { useCallback, useState } from "react";
import { AnimatePresence } from "framer-motion";
import GamesLoader from "../../components/GamesLoader";
import KingCard from "../../components/KingCard";
import Snippets from "../../components/Snippets";
import { useData } from "../../context/DataContext";
import useCategory from "../useCategory";
import Closing from "./Closing";
import Nav from "./Nav";
import Opening from "./Opening";
import Projects from "./Projects";
import Showcase from "./Showcase";
import useFonts from "./useFonts";
import "./softlaunch.css";

export default function SoftLaunch() {
  const { categories } = useData();
  const [openId, setOpenId] = useCategory();
  const [start, setStart] = useState(null); // the project to land on inside the opened category
  const open = useCallback((id, project = null) => { setStart(project); setOpenId(id); }, [setOpenId]);
  const close = useCallback(() => { setStart(null); setOpenId(null); }, [setOpenId]);

  useFonts();

  return (
    <div className="sl">
      <Nav />
      <main>
        <Opening />
        <Projects onOpen={open} />
        <div className="sl-snippets"><Snippets /></div>
      </main>
      <Closing />
      <KingCard />
      <GamesLoader />
      <AnimatePresence>
        {categories.some((c) => c.id === openId) && <Showcase key="show" id={openId} start={start} onPick={open} onClose={close} />}
      </AnimatePresence>
    </div>
  );
}
