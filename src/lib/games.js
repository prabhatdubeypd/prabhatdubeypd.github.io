let pending = null;

// downloads the games room once; a failed download can be tried again
export function loadGames() {
  if (!pending) {
    pending = import("../components/KingGames").then((m) => m.default);
    pending.catch(() => { pending = null; });
  }
  return pending;
}

// a head start when the visitor points at the games button
export const prefetchGames = () => { loadGames().catch(() => {}); };
