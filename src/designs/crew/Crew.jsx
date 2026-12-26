import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence } from "framer-motion";
import GamesLoader from "../../components/GamesLoader";
import KingCard from "../../components/KingCard";
import Snippets from "../../components/Snippets";
import { useData } from "../../context/DataContext";
import { put, useTick } from "../afterhours/hooks";
import useWorks from "../afterhours/works";
import { useReducedMotion } from "../motion";
import useCategory from "../useCategory";
import About from "./About";
import Bar from "./Bar";
import Contact from "./Contact";
import { createDesk, mountCrew } from "./crew";
import Hero from "./Hero";
import Nav from "./Nav";
import Stack from "./Stack";
import Track from "./Track";
import Viewer from "./Viewer";
import Work from "./Work";
import "./crew.css";

/** The orange line down the left edge: how far down the page you are. */
function Line() {
  const el = useRef(null), all = useRef(1);
  useEffect(() => {
    const ro = new ResizeObserver(() => { all.current = Math.max(1, document.documentElement.scrollHeight - window.innerHeight); });
    ro.observe(document.body);
    return () => ro.disconnect();
  }, []);
  useTick(({ y }) => put(el.current, "transform", `scaleY(${Math.min(1, Math.max(0.012, y / all.current)).toFixed(4)})`));
  return <i ref={el} className="cw-line" aria-hidden="true" />;
}

/** Twelve cursors build the page in front of you, one block at a time. */
export default function Crew() {
  const { categories, timeline } = useData();
  const { works, live, tools, all } = useWorks();
  const [openId, setOpenId] = useCategory();
  const [start, setStart] = useState(null); // the project to show first inside the opened category
  const pick = useCallback((id, project = null) => { setStart(project); setOpenId(id); }, [setOpenId]);
  const open = useCallback((p, id) => pick(id ?? p.categories.at(-1), p.id), [pick]);
  const close = useCallback(() => pick(null), [pick]);
  const still = useReducedMotion();
  const root = useRef(null), air = useRef(null), floor = useRef(null), crew = useRef(null);
  const [desk] = useState(createDesk);
  useEffect(() => {
    crew.current = mountCrew({ root: root.current, air: air.current, floor: floor.current, desk, still });
    return () => crew.current.stop();
  }, [desk, still]);
  const act = useMemo(() => ({ toggle: () => crew.current?.toggle(), pause: () => crew.current?.pause() }), []);
  const list = works.length ? works : all;
  return (
    <div ref={root} className="cw cw-page">
      <Line />
      <Nav />
      <main>
        <Hero works={list} live={live} />
        <Work works={all} live={live} tools={tools} onOpen={open} onPick={pick} />
        <Stack tools={tools} />
        {timeline.length > 0 && <Track works={list} live={live} onOpen={open} />}
        <About />
        <div className="cw-snippets"><Snippets /></div>
      </main>
      <Contact />
      <div ref={floor} className="cw-floor" aria-hidden="true" />
      <div ref={air} className="cw-air" aria-hidden="true" />
      <Bar desk={desk} act={act} />
      <KingCard />
      <GamesLoader />
      <AnimatePresence>
        {categories.some((c) => c.id === openId) && <Viewer key="viewer" id={openId} start={start} onPick={pick} onClose={close} />}
      </AnimatePresence>
    </div>
  );
}
