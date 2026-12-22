import { useState } from "react";
import Clip from "../Clip";
import Door, { Drum } from "./Door";

/** What stands in for a project with nothing to show: its first letter behind the machine door. */
export const Letter = ({ title, tone, className = "" }) => <Door tone={tone} className={className}><Drum /><em>{[...title][0]}</em></Door>;

/** A project's video or photo inside a phone or a browser window that takes the media's own shape. Nothing is cropped. */
export default function Screen({ p, title, tone, show = "video", muted }) {
  const [ratio, setRatio] = useState(p.device === "phone" ? 0.47 : 1.6);
  const [ready, setReady] = useState(null);
  const [broken, setBroken] = useState([]); // files that would not load: the next best thing is shown instead
  const wanted = show === "video" ? [p.video, p.image] : [p.image, p.video];
  const src = wanted.find((u) => u && !broken.includes(u));
  if (!src) return <Letter title={title} tone={tone} className="sl-item-door" />;
  const fail = () => setBroken((b) => [...b, src]);
  const done = () => setReady(src);
  return (
    <span className={`sl-screen ${ratio < 0.9 ? "is-phone" : "is-wide"} ${ready === src ? "" : "is-loading"}`} style={{ "--r": ratio }}>
      <span className="sl-glass">
        {src === p.video && p.image && !broken.includes(p.image) && <img className="sl-poster" src={p.image} alt="" loading="lazy" decoding="async" onError={() => setBroken((b) => [...b, p.image])} />}
        {src === p.video
          ? <Clip key={src} src={src} muted={muted} label={title} onRatio={setRatio} onReady={done} onFail={fail} />
          : <img key={src} src={src} alt={title} loading="lazy" decoding="async" onLoad={(e) => { const i = e.currentTarget; if (i.naturalWidth) setRatio(i.naturalWidth / i.naturalHeight); done(); }} onError={fail} />}
      </span>
    </span>
  );
}
