import { useEffect, useState } from "react";
import { useData } from "../context/DataContext";

/** Main Line's opening screen: the line is laid, stop by stop, as the site really loads. */
export default function LineLoader() {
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
      position: "fixed", inset: 0, zIndex: 60, display: "grid", placeItems: "center", background: "#ffc917",
      transform: done ? "translateY(-101%)" : "none", visibility: done ? "hidden" : "visible", transition: "transform .8s cubic-bezier(.7,0,.2,1), visibility .8s",
    }}>
      <svg viewBox="0 0 400 60" width="min(70vw, 460px)" fill="none" aria-hidden="true">
        <path d="M20 30H380" stroke="#0d1b26" strokeOpacity=".18" strokeWidth="12" strokeLinecap="round" />
        <path d="M20 30H380" stroke="#0d1b26" strokeWidth="12" strokeLinecap="round" pathLength="100" strokeDasharray="100" strokeDashoffset={100 - progress} style={{ transition: "stroke-dashoffset .4s" }} />
        {[0, 25, 50, 75, 100].map((v) => <circle key={v} cx={20 + v * 3.6} cy="30" r="15" fill={progress >= v ? "#fff" : "#ffc917"} stroke="#0d1b26" strokeOpacity={progress >= v ? 1 : 0.3} strokeWidth="7" style={{ transition: "fill .3s" }} />)}
      </svg>
    </div>
  );
}
