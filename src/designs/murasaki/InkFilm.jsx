import { useCallback } from "react";
import ScrollFilm from "../ScrollFilm";

const COUNT = { hero: 241, wind: 236, heron: 241 };
const PAPER = "#f2ece2"; // --mk-paper

export const frameUrl = (film, set, i) =>
  `${import.meta.env.BASE_URL}murasaki/frames/${film}/${set}/f${String(i + 1).padStart(3, "0")}.webp`;

/** One of the ink paintings, played by scrolling. */
export default function InkFilm({ film, ...rest }) {
  const urlFor = useCallback((set, i) => frameUrl(film, set, i), [film]);
  return <ScrollFilm className="mk-film" count={COUNT[film]} urlFor={urlFor} paper={PAPER} {...rest} />;
}
