import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { loadGames } from "../lib/games";
import { GameArtDefs } from "./GameArt";

// shared links that open a game by themselves: ?play=snake  ?room=ABCDE
const hasGameLink = () => {
  const q = new URLSearchParams(window.location.search);
  return !!(q.get("play") || q.get("room"));
};

/* runs after KingGames has started listening, so the click that started the download is not lost */
function Ready({ onReady }) {
  useEffect(() => { onReady(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

/* Keeps the games out of the first download: they arrive on the first "open-king-games" event or game link. */
export default function GamesLoader() {
  const [Games, setGames] = useState(null);
  const [busy, setBusy] = useState(false);
  const ready = useRef(false);
  const waiting = useRef(null); // the click to repeat once the games are here

  useEffect(() => {
    let off = false;
    const start = () => {
      setBusy(true);
      loadGames()
        .then((C) => { if (!off) setGames(() => C); })
        .catch((err) => { waiting.current = null; console.error("games could not be loaded", err); })
        .finally(() => { if (!off) setBusy(false); });
    };
    const h = (e) => {
      if (ready.current) return; // KingGames handles it itself
      waiting.current = { detail: e.detail };
      start();
    };
    window.addEventListener("open-king-games", h);
    if (hasGameLink()) start();
    return () => { off = true; window.removeEventListener("open-king-games", h); };
  }, []);

  const onReady = () => {
    ready.current = true;
    const w = waiting.current;
    waiting.current = null;
    if (w) window.dispatchEvent(new CustomEvent("open-king-games", { detail: w.detail }));
  };

  return (
    <>
      <GameArtDefs />
      {Games && <><Games /><Ready onReady={onReady} /></>}
      {busy && createPortal(
        <div role="status" aria-label="Loading" className="pointer-events-none fixed inset-0 z-[50] grid place-items-center">
          <span className="h-10 w-10 animate-spin rounded-full" style={{ border: "3px solid rgba(201,151,47,.25)", borderTopColor: "#c9972f" }} />
        </div>,
        document.body
      )}
    </>
  );
}
