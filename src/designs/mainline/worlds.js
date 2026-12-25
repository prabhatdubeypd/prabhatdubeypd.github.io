import { productsFirst } from "../../lib/order";
import { useMemo } from "react";
import { useData } from "../../context/DataContext";

/* The colours of the line. `bg` fills the screen, `word` is the big 3D word, `side` its thickness. */
export const PAINTS = [
  { bg: "#1746c2", edge: "#0c2a86", word: "#ffc917", side: "#d8321c", ink: "#ffffff", pop: ["#ffc917", "#ffffff", "#ff5a3c"] },
  { bg: "#ffc917", edge: "#eda900", word: "#0d1b26", side: "#d8321c", ink: "#0d1b26", pop: ["#1746c2", "#d8321c", "#ffffff"] },
  { bg: "#d8321c", edge: "#94190b", word: "#ffe9d9", side: "#0d1b26", ink: "#ffffff", pop: ["#ffc917", "#ffffff", "#0d1b26"] },
  { bg: "#a9dcef", edge: "#6db9d8", word: "#1746c2", side: "#0d1b26", ink: "#0d1b26", pop: ["#ffc917", "#d8321c", "#ffffff"] },
  { bg: "#0b7a4f", edge: "#04462c", word: "#d9f26b", side: "#04301f", ink: "#ffffff", pop: ["#ffc917", "#ffffff", "#d9f26b"] },
  { bg: "#f3a6bd", edge: "#dd7596", word: "#7a1230", side: "#ffc917", ink: "#2c0813", pop: ["#ffffff", "#1746c2", "#ffc917"] },
];
const NIGHT = "#070e15";
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mix = (a, b, t) => `#${hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * t).toString(16).padStart(2, "0")).join("")}`;
const luma = (c) => { const [r, g, b] = hex(c); return 0.3 * r + 0.6 * g + 0.1 * b; };
/** The same colour after dark: the screen dims, the word stays lit. */
export function paintOf(i, night) {
  const p = PAINTS[i % PAINTS.length];
  if (!night) return p;
  const lit = luma(p.word) > 130 ? p.word : p.bg;
  return { ...p, bg: mix(p.bg, NIGHT, 0.7), edge: mix(p.bg, NIGHT, 0.9), word: lit, side: mix(p.side, NIGHT, 0.25), ink: "#eef4f5", pop: p.pop.map((c) => (luma(c) < 60 ? p.bg : c)) };
}

/* Which small icons fly around a project, by what it does */
const FLY = [
  [/deliver|travel|map|ride|voyage|hotel|taxi/i, ["pin", "card", "heart"]],
  [/store|shop|order|laundry|pay|commerce/i, ["card", "check", "pin"]],
  [/school|teacher|student|course|class/i, ["bubble", "play", "check"]],
  [/ledger|expense|money|khata|invoice/i, ["card", "hash", "check"]],
  [/task|to-?do|note/i, ["check", "toggle", "hash"]],
  [/partner|chat|social|friend/i, ["heart", "bubble", "bolt"]],
];
const text = (p) => `${p.title.en} ${p.desc.en}`;
export const iconsOf = (p) => [...(FLY.find(([re]) => re.test(text(p)))?.[1] || ["bolt", "toggle", "heart"]), "open", "shut", "less", "slash", "more", ...(p.categories.includes("uiux") ? ["frame", "cursor"] : ["bolt", "play"])];

const letters = (s) => s.toUpperCase().replace(/[^A-Z0-9 ]/g, "").split(" ").filter(Boolean);
/** The word that stands behind a project: the most telling part of its name. */
export const wordOf = (p) => letters(p.title.en).filter((w) => w.length < 10).sort((a, b) => b.length - a.length)[0] || "";

export default function useLine() {
  const { projects, categories } = useData();
  return useMemo(() => {
    const works = productsFirst(projects.filter((p) => p.status !== "info"));
    const all = works.length ? works : projects;
    // six stops on the turntable: the ones with something to show first, never the same name twice
    const seen = new Set();
    const ranked = [...all].sort((a, b) => (!!b.image - !!a.image) || (!!b.video - !!a.video) || b.tags.length - a.tags.length);
    const stops = ranked.filter((p) => { const w = wordOf(p); if (!w || seen.has(w)) return false; seen.add(w); return true; }).slice(0, 6);
    // laptops and phones take turns
    const [wide, tall] = [stops.filter((p) => p.device !== "phone"), stops.filter((p) => p.device === "phone")];
    const turn = [];
    while (wide.length || tall.length) turn.push(...wide.splice(0, 1), ...tall.splice(0, 1));
    return {
      works, stops: turn,
      all: [...works, ...projects.filter((p) => p.status === "info")],
      lines: categories.map((c, i) => ({ ...c, no: i, works: projects.filter((p) => p.categories.includes(c.id)) })).filter((c) => c.works.length),
    };
  }, [projects, categories]);
}
