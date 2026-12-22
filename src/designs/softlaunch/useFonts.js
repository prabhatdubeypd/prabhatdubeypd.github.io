import { useEffect } from "react";

const FONTS = "https://fonts.googleapis.com/css2?family=Anek+Devanagari:wght@300;400;500;600&family=Fragment+Mono&family=Host+Grotesk:wght@300..600&display=swap";

/** Soft Launch's typefaces, loaded once and only where they are used. */
export default function useFonts(on = true) {
  useEffect(() => {
    if (!on || document.querySelector(`link[href="${FONTS}"]`)) return;
    document.head.appendChild(Object.assign(document.createElement("link"), { rel: "stylesheet", href: FONTS }));
  }, [on]);
}
