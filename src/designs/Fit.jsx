import { useState } from "react";

/** A frame that takes the shape of the photo or video in it (`--fit`), so nothing is cut off. A photo decides before a video does. */
export default function Fit({ className, children, ...rest }) {
  const [fit, setFit] = useState(null);
  const read = (e) => {
    const m = e.target, w = m.naturalWidth || m.videoWidth, h = m.naturalHeight || m.videoHeight;
    if (w && h && (m.tagName === "IMG" || !e.currentTarget.querySelector("img"))) setFit(w / h);
  };
  return <span className={className} style={fit ? { "--fit": fit.toFixed(4) } : undefined} onLoadCapture={read} onLoadedMetadataCapture={read} {...rest}>{children}</span>;
}
