import { useEffect, useState } from "react";
import { useData } from "../context/DataContext";

/** After Hours' opening screen: a building whose windows light up as the site really loads. */
export default function NightLoader() {
  const { loading, features, progress } = useData();
  const [late, setLate] = useState(false);
  useEffect(() => {
    if (loading) return undefined;
    const id = setTimeout(() => setLate(true), 1500); // the text is ready: never hold the page for a slow picture
    return () => clearTimeout(id);
  }, [loading]);
  const done = !loading && (progress >= 100 || late || features?.preloader === false);
  return (
    <div role="status" aria-label="Loading" aria-hidden={done} style={{
      position: "fixed", inset: 0, zIndex: 60, display: "grid", placeContent: "center", background: "#14110e",
      opacity: done ? 0 : 1, visibility: done ? "hidden" : "visible", transition: "opacity .6s, visibility .6s",
    }}>
      <span style={{ display: "grid", gridTemplateColumns: "repeat(5, 13px)", gap: 8 }}>
        {Array.from({ length: 25 }, (_, i) => <i key={i} style={{ height: 13, borderRadius: 3, background: (i * 7) % 25 < progress / 4 ? (i % 6 === 2 ? "#ff6a3d" : "#f1ebe1") : "#2a241f", transition: "background .3s" }} />)}
      </span>
    </div>
  );
}
