import { useEffect, useState } from "react";
import { useData } from "../context/DataContext";

/** Halide's opening screen: a large count that follows how much of the site has really loaded. */
export default function GrainLoader() {
  const { loading, features, progress } = useData();
  const [late, setLate] = useState(false);
  useEffect(() => {
    if (loading) return undefined;
    const id = setTimeout(() => setLate(true), 1500); // the text is ready: never hold the page for a slow picture
    return () => clearTimeout(id);
  }, [loading]);
  const done = !loading && (progress >= 100 || late || features?.preloader === false);
  const n = Math.min(100, Math.round(progress));
  return (
    <div role="status" aria-label="Loading" aria-hidden={done} data-hl-loader={done ? "off" : "on"} style={{
      position: "fixed", inset: 0, zIndex: 60, display: "flex", flexDirection: "column", justifyContent: "flex-end", gap: 24, padding: 28, background: "#03060a", color: "#eef2f1",
      transform: done ? "translateY(-101%)" : "none", visibility: done ? "hidden" : "visible", transition: "transform 1s cubic-bezier(.8,0,.2,1), visibility 1s",
    }}>
      <span aria-hidden="true" style={{ font: '300 clamp(4.5rem, 14vw, 11rem)/0.85 "Geist Mono", ui-monospace, monospace', letterSpacing: "-0.06em" }}>{String(n).padStart(3, "0")}</span>
      <span style={{ height: 2, background: "rgba(255,255,255,.12)" }}><i style={{ display: "block", height: "100%", background: "linear-gradient(90deg, #3ee5a2, #5b49ff)", transformOrigin: "left", transform: `scaleX(${n / 100})`, transition: "transform .3s" }} /></span>
    </div>
  );
}
