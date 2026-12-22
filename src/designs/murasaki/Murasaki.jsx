import { Suspense, lazy, useCallback, useEffect } from "react";
import { AnimatePresence } from "framer-motion";
import GamesLoader from "../../components/GamesLoader";
import KingCard from "../../components/KingCard";
import Snippets from "../../components/Snippets";
import { useData } from "../../context/DataContext";
import { useSettings } from "../../context/SettingsContext";
import useCategory from "../useCategory";
import { useCopy } from "./copy";
import Hero from "./Hero";
import Nav from "./Nav";
import Petals, { Grain } from "./Petals";
import { About, Heron, Story, Work } from "./Sections";
import Visit from "./Visit";
import "./murasaki.css";

const loadReader = () => import("../../components/BookReader");
const BookReader = lazy(loadReader);
const FONTS =
  "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;1,300;1,400&family=Shippori+Mincho:wght@400;600&family=Tiro+Devanagari+Hindi&display=swap";

export default function Murasaki() {
  const { lang } = useSettings();
  const { categories, projects } = useData();
  const copy = useCopy();
  const [openId, setOpenId] = useCategory();
  const close = useCallback(() => setOpenId(null), [setOpenId]);
  const index = categories.findIndex((c) => c.id === openId);

  useEffect(() => {
    if (document.querySelector(`link[href="${FONTS}"]`)) return;
    document.head.appendChild(Object.assign(document.createElement("link"), { rel: "stylesheet", href: FONTS }));
  }, []);

  // fetched while the page is idle, so a category opens at once
  useEffect(() => {
    const id = setTimeout(() => loadReader().catch(() => {}), 4000);
    return () => clearTimeout(id);
  }, []);

  return (
    <div className="mk">
      <Nav />
      <main>
        <Hero />
        <About />
        <Story />
        <Work onOpen={setOpenId} />
        <div id="snippets" className="mx-auto max-w-6xl px-6 pb-[14vh]"><Snippets /></div>
        <Heron />
      </main>
      <Visit />
      {copy.petals && <Petals />}
      {copy.grain && <Grain />}
      <KingCard />
      <GamesLoader />
      <Suspense fallback={<div className="mk-opening" role="status" aria-label="Loading"><i /><i /><i /></div>}>
        <AnimatePresence>
          {index >= 0 && (
            <BookReader key={openId} c={categories[index]} index={index + 1} list={projects.filter((p) => p.categories.includes(openId))} lang={lang} start={0} anim back={copy.back} onClose={close} />
          )}
        </AnimatePresence>
      </Suspense>
    </div>
  );
}
