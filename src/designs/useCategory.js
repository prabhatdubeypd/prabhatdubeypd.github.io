import { useEffect, useState } from "react";
import { useBack } from "../lib/back";

/** Opens and closes a category. Speaks the same events as the Classic library of books. */
export default function useCategory() {
  const [id, setId] = useState(null);
  useEffect(() => {
    const open = (e) => setId(e.detail ?? null);
    const leave = () => { if (window.location.hash !== "#projects") setId(null); };
    window.addEventListener("open-book", open);
    window.addEventListener("hashchange", leave);
    return () => { window.removeEventListener("open-book", open); window.removeEventListener("hashchange", leave); };
  }, []);
  useBack(id != null, () => setId(null));
  useEffect(() => {
    window.dispatchEvent(new CustomEvent("book-active", { detail: id }));
    if (id == null) return undefined;
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = before; };
  }, [id]);
  return [id, setId];
}
