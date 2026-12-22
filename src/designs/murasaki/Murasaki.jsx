import { Suspense, lazy, useCallback, useEffect, useState } from "react";
import { AnimatePresence } from "framer-motion";
import GamesLoader from "../../components/GamesLoader";
import KingCard from "../../components/KingCard";
import Snippets from "../../components/Snippets";
import { useData } from "../../context/DataContext";
import { useSettings } from "../../context/SettingsContext";
import { useCopy } from "./copy";
import Hero from "./Hero";
import Nav from "./Nav";
import Petals from "./Petals";
import { About, Heron, Story, Work } from "./Sections";
import Visit from "./Visit";
import "./murasaki.css";

const BookReader = lazy(() => import("../../components/BookReader"));
const FONTS =
  "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;1,300;1,400&family=Shippori+Mincho:wght@400;600&family=Tiro+Devanagari+Hindi&display=swap";

/** Opens and closes a category. Speaks the same events as the Classic library of books. */
function useCategory() {
  const [id, setId] = useState(null);
  useEffect(() => {
    const open = (e) => setId(e.detail ?? null);
    const leave = () => { if (window.location.hash !== "#projects") setId(null); };
    window.addEventListener("open-book", open);
    window.addEventListener("hashchange", leave);
    return () => { window.removeEventListener("open-book", open); window.removeEventListener("hashchange", leave); };
  }, []);
  useEffect(() => {
    window.dispatchEvent(new CustomEvent("book-active", { detail: id }));
    if (id == null) return undefined;
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = before; };
  }, [id]);
  return [id, setId];
}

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
      {copy.grain && <div className="mk-grain" aria-hidden="true" />}
      <KingCard />
      <GamesLoader />
      <Suspense fallback={null}>
        <AnimatePresence>
          {index >= 0 && (
            <BookReader key={openId} c={categories[index]} index={index + 1} list={projects.filter((p) => p.categories.includes(openId))} lang={lang} start={0} anim back={copy.back} onClose={close} />
          )}
        </AnimatePresence>
      </Suspense>
    </div>
  );
}
