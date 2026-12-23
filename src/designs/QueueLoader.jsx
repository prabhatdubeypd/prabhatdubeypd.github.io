import { useEffect, useState } from "react";
import { useData } from "../context/DataContext";
import { bitmap } from "./standby/dotfont";

/** Standby's opening screen: the board over the counter counts up as the site really loads. */
export default function QueueLoader() {
  const { loading, features, progress } = useData();
  const [late, setLate] = useState(false);
  useEffect(() => {
    if (loading) return undefined;
    const id = setTimeout(() => setLate(true), 1500); // the text is ready: never hold the page for a slow picture
    return () => clearTimeout(id);
  }, [loading]);
  const done = !loading && (progress >= 100 || late || features?.preloader === false);
  const rows = bitmap(String(Math.min(99, Math.round(progress))).padStart(2, "0"));
  return (
    <div role="status" aria-label="Loading" aria-hidden={done} style={{
      position: "fixed", inset: 0, zIndex: 60, display: "grid", placeItems: "center", background: "#0e1116",
      transform: done ? "translateY(-101%)" : "none", visibility: done ? "hidden" : "visible", transition: "transform .8s cubic-bezier(.7,0,.2,1), visibility .8s",
    }}>
      <svg viewBox="-1 -1 13 9" width="min(56vw, 340px)" aria-hidden="true">
        {rows.map((r, y) => r.map((on, x) => <circle key={`${x}-${y}`} cx={x + 0.5} cy={y + 0.5} r="0.36" fill={on ? "#ff7434" : "#262a32"} />))}
      </svg>
    </div>
  );
}
