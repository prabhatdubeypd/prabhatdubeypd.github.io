import { productsFirst } from "../../lib/order";
import { useMemo } from "react";
import { useData } from "../../context/DataContext";
import { COUNT } from "./geometry";

const media = (p) => !!(p.image || p.video);
export const fire = (name, detail) => () => window.dispatchEvent(new CustomEvent(name, { detail }));

/** The projects, sorted into what each wall needs. */
export default function useWorks() {
  const { projects: rows, categories } = useData();
  return useMemo(() => {
    let mat = 0; // photos hang on mats of different colours, one after another
    const projects = productsFirst(rows).map((p) => (p.image ? { ...p, mat: mat++ } : p));
    const works = projects.filter((p) => p.status !== "info");
    const hobbies = projects.filter((p) => p.status === "info");
    const all = works.length ? works : projects;
    const photos = all.filter((p) => p.image);
    const lead = [...photos].sort((a, b) => b.tags.length - a.tags.length)[0] || all.at(-1); // the photo with the most behind it
    const pics = photos.filter((p) => p !== lead);
    const drawn = all.filter((p) => !p.image && p !== lead);
    // photos and posters take turns; two hands of cards, both ending in the same lead card
    const mixed = [];
    while (pics.length || drawn.length) mixed.push(...drawn.splice(0, 1), ...pics.splice(0, 1));
    const fill = (from) => Array.from({ length: COUNT - 1 }, (_, i) => (mixed.length ? mixed[(from + i) % mixed.length] : lead));
    const tools = new Map();
    works.forEach((p) => p.tags.forEach((t) => { const k = t.trim(); tools.set(k, (tools.get(k) || 0) + 1); }));
    return {
      works, hobbies, all: [...works, ...hobbies],
      fan: lead ? [...fill(0), lead] : [], cascade: lead ? [...fill(COUNT - 1), lead] : [],
      // on the big screen first: videos and photos wide enough to fill it
      shows: works.filter((p) => media(p) && p.device !== "phone").sort((a, b) => b.tags.length - a.tags.length),
      live: works.filter((p) => p.status === "live" && p.url),
      tools: [...tools].sort((a, b) => b[1] - a[1]).map(([name, n]) => ({ name: name[0].toUpperCase() + name.slice(1), n })),
      // only work people can order: a category of hobbies has nothing but "info" entries
      kinds: categories.filter((c) => works.some((p) => p.categories.includes(c.id))).map((c) => ({ ...c, works: works.filter((p) => p.categories.includes(c.id)) })),
    };
  }, [rows, categories]);
}
