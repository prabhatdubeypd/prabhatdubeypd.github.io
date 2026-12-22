import { useEffect, useState } from "react";
import { useData } from "../context/DataContext";

/** Soft Launch's opening screen: a machine door whose drum fills as the site really loads. */
export default function SoftLoader() {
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
      position: "fixed", inset: 0, zIndex: 60, display: "grid", placeContent: "center", justifyItems: "center", gap: 18, background: "#0e0c0d", color: "#f6f2ea",
      opacity: done ? 0 : 1, visibility: done ? "hidden" : "visible", transition: "opacity .7s, visibility .7s",
    }}>
      <span style={{ position: "relative", width: 92, height: 92, borderRadius: "50%", border: "9px solid #f2c230", overflow: "hidden", background: "#1a1718" }}>
        <span style={{ position: "absolute", inset: 0, background: "#f1a7b9", transformOrigin: "bottom", transform: `scaleY(${progress / 100})`, transition: "transform .4s" }} />
      </span>
      <span style={{ font: "12px 'Fragment Mono', ui-monospace, Consolas, monospace" }}>{Math.round(progress)}%</span>
    </div>
  );
}
