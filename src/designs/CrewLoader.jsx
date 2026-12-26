import { useEffect, useState } from "react";
import { useData } from "../context/DataContext";
import { CREW } from "./crew/crew";

/** Full Crew's opening screen: twelve dots check in while the site really loads. The page is built once it has left. */
export default function CrewLoader() {
  const { loading, features, progress } = useData();
  const [late, setLate] = useState(false);
  useEffect(() => {
    if (loading) return undefined;
    const id = setTimeout(() => setLate(true), 1500); // the text is ready: never hold the page for a slow picture
    return () => clearTimeout(id);
  }, [loading]);
  const done = !loading && (progress >= 100 || late || features?.preloader === false);
  const n = done ? 12 : Math.min(12, Math.round((progress / 100) * 12));
  const mono = '500 11px/1 "Geist Mono", ui-monospace, monospace';
  return (
    <div role="status" aria-label="Loading" aria-hidden={done} data-cw-loader={done ? "off" : "on"} style={{ position: "fixed", inset: 0, zIndex: 60, display: "grid", placeContent: "center", justifyItems: "center", gap: 26, background: "#06060f", color: "#a2a2b8", opacity: done ? 0 : 1, visibility: done ? "hidden" : "visible", transition: "opacity .35s, visibility .35s" }}>
      <style>{"@keyframes cw-turn{to{transform:rotate(1turn)}}"}</style>
      <span aria-hidden="true" style={{ position: "relative", width: 84, height: 84, animation: "cw-turn 2.4s linear infinite" }}>
        {CREW.map(([name, color], i) => <i key={name} style={{ position: "absolute", left: 38, top: 38, width: 8, height: 8, borderRadius: 4, background: color, transform: `rotate(${i * 30}deg) translateY(-36px) scale(${i < n ? 1 : 0.35})`, opacity: i < n ? 1 : 0.4, transition: "transform .3s, opacity .3s" }} />)}
        <i style={{ position: "absolute", inset: 32, borderRadius: 10, background: "#ff4b1f" }} />
      </span>
      <span style={{ font: mono, letterSpacing: ".14em", textTransform: "uppercase" }}>Waking the crew {String(n).padStart(2, "0")}/12</span>
    </div>
  );
}
