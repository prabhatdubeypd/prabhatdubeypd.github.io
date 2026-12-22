import { useEffect, useState } from "react";
import { useData } from "../context/DataContext";

/** Murasaki's opening sheet: plain paper and the real loading progress, then it dissolves. */
export default function InkLoader() {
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
      position: "fixed", inset: 0, zIndex: 60, display: "grid", placeContent: "center", justifyItems: "center", gap: 16,
      background: "var(--c-bg)", color: "var(--c-text)", opacity: done ? 0 : 1, visibility: done ? "hidden" : "visible", transition: "opacity .9s, visibility .9s",
    }}>
      <span style={{ fontSize: 44, fontFamily: "'Shippori Mincho','Yu Mincho',serif", color: "#6a4b95" }}>藤</span>
      <span style={{ width: 120, height: 1, background: "currentColor", transformOrigin: "left", transform: `scaleX(${progress / 100})`, transition: "transform .4s", opacity: 0.6 }} />
    </div>
  );
}
