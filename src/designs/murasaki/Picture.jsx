import { useState } from "react";

/** A lazy picture: a soft paper skeleton holds its place, then it fades in once it can be shown whole. */
export default function Picture({ src, alt, className = "" }) {
  const [ready, setReady] = useState(null); // the src that finished loading
  const done = () => setReady(src);
  return (
    <span className={`mk-pic ${ready === src ? "" : "mk-skeleton"}`}>
      <img ref={(el) => { if (el?.complete && el.naturalWidth && ready !== src) done(); }} src={src} alt={alt} className={className} loading="lazy" decoding="async" onLoad={done} onError={done} />
    </span>
  );
}
