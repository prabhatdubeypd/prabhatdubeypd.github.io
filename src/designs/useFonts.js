import { useEffect } from "react";

const css = (families) => `https://fonts.googleapis.com/css2?family=Anek+Devanagari:wght@300;400;500;600&${families}&display=swap`;
const FONTS = {
  softlaunch: css("family=Fragment+Mono&family=Host+Grotesk:wght@300..600"),
  afterhours: css("family=Inter:ital,opsz,wght@0,14..32,300..800;1,14..32,500"),
  mainline: css("family=Anek+Latin:wdth,wght@75..125,400..800").replace("Anek+Devanagari:wght@300;400;500;600", "Anek+Devanagari:wdth,wght@75..125,400..800"),
  halide: css("family=Geist:wght@300..600&family=Geist+Mono:wght@300..500"),
  crew: css("family=Anton&family=Geist:wght@400..600&family=Geist+Mono:wght@400..600&family=Permanent+Marker").replace("300;400;500;600", "400..800"),
  standby: css("family=Archivo:wdth,wght@62..125,100..900&family=Martian+Mono:wdth,wght@75..112.5,300..700").replace("300;400;500;600", "300..800"),
};

/** The typefaces of a design whose shared windows also use them, loaded once and only where needed. */
export default function useFonts(design) {
  useEffect(() => {
    const href = FONTS[design];
    if (!href || document.querySelector(`link[href="${href}"]`)) return;
    document.head.appendChild(Object.assign(document.createElement("link"), { rel: "stylesheet", href }));
  }, [design]);
}
