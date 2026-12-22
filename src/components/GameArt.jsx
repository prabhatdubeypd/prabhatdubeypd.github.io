/* The small game icons and the card pieces they are drawn with.
   The navbar banner shows these on every visit, so this file must NOT import any game. */
const GOLD = "linear-gradient(180deg,#fff3bf 0%,#f0cb62 30%,#b8862b 58%,#f6dc8c 80%,#c9972f 100%)";
const goldText = { backgroundImage: GOLD, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" };
const SPADE =
  "M50 4 C50 4 96 42 96 70 C96 88 80 98 66 90 C62 88 58 84 56 80 C57 96 62 106 72 116 L28 116 C38 106 43 96 44 80 C42 84 38 88 34 90 C20 98 4 88 4 70 C4 42 50 4 50 4 Z";

/* gradients used by the icons and by the games (kg-g, kg-fire ...): GamesLoader keeps them on the page */
export function GameArtDefs() {
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
      <defs>
        <linearGradient id="kg-g" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#fff3bf" /><stop offset=".3" stopColor="#f0cb62" /><stop offset=".6" stopColor="#b8862b" />
          <stop offset=".82" stopColor="#f6dc8c" /><stop offset="1" stopColor="#c9972f" />
        </linearGradient>
        <linearGradient id="kg-fire" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#ffd36b" /><stop offset=".5" stopColor="#ff7a3d" /><stop offset="1" stopColor="#d6361f" />
        </linearGradient>
        <linearGradient id="kg-water" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#bfe6ff" /><stop offset=".5" stopColor="#4aa8ff" /><stop offset="1" stopColor="#1d5fc2" />
        </linearGradient>
        <linearGradient id="kg-grass" x1="0" x2="1" y1="1" y2="0">
          <stop offset="0" stopColor="#1f8a3a" /><stop offset=".5" stopColor="#58d068" /><stop offset="1" stopColor="#c8f59a" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function CardBack({ r = 10 }) {
  return (
    <div
      style={{
        position: "absolute", inset: 0, borderRadius: r, overflow: "hidden",
        background: "radial-gradient(120% 90% at 28% 8%, #302a20 0%, #15120e 52%, #060504 100%)",
        boxShadow: "inset 0 0 0 1px rgba(255,255,255,.08), 0 8px 18px rgba(0,0,0,.5)",
      }}
    >
      <div
        style={{
          position: "absolute", inset: 0,
          backgroundImage:
            "repeating-linear-gradient(45deg, rgba(240,203,98,.13) 0 1px, transparent 1px 8px), repeating-linear-gradient(-45deg, rgba(240,203,98,.13) 0 1px, transparent 1px 8px)",
        }}
      />
      <div
        style={{
          position: "absolute", inset: "6%", borderRadius: r * 0.7,
          boxShadow: "inset 0 0 0 1.3px rgba(240,203,98,.8), inset 0 0 0 4px rgba(10,8,5,.9), inset 0 0 0 5px rgba(240,203,98,.35)",
        }}
      />
      <svg viewBox="0 0 100 120" style={{ position: "absolute", left: "50%", top: "50%", width: "34%", transform: "translate(-50%,-50%)", filter: "drop-shadow(0 2px 3px rgba(0,0,0,.6))" }}>
        <path d={SPADE} fill="url(#kg-g)" />
      </svg>
    </div>
  );
}

export function PlayingFace({ rank, suit, w }) {
  const red = suit === "♥" || suit === "♦";
  const col = red ? "#b3262e" : "#1b1919";
  const f = w * 0.26;
  const corner = (flip) => (
    <div
      style={{
        position: "absolute", [flip ? "right" : "left"]: w * 0.07, [flip ? "bottom" : "top"]: w * 0.05,
        transform: flip ? "rotate(180deg)" : undefined, textAlign: "center", lineHeight: 1,
        color: col, fontFamily: "Georgia, serif", fontWeight: 700,
      }}
    >
      <div style={{ fontSize: f }}>{rank}</div>
      <div style={{ fontSize: f * 0.85, marginTop: 1 }}>{suit}</div>
    </div>
  );
  return (
    <div
      style={{
        position: "absolute", inset: 0, borderRadius: w * 0.09, overflow: "hidden",
        background: "linear-gradient(150deg,#fffdf6,#efe5cd)",
        boxShadow: "inset 0 0 0 1px rgba(184,134,43,.55), 0 8px 18px rgba(0,0,0,.4)",
      }}
    >
      {corner(false)}
      {corner(true)}
      <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", color: col, fontSize: w * 0.62, lineHeight: 1, opacity: 0.92 }}>{suit}</div>
      <div style={{ position: "absolute", inset: 0, background: "linear-gradient(115deg, rgba(255,255,255,.5), rgba(255,255,255,0) 40%)" }} />
    </div>
  );
}

export function Glyph({ el }) {
  if (el === "fire")
    return (
      <g>
        <path d="M32 4 C35 17 49 23 49 39 C49 51 41 60 32 60 C23 60 15 51 15 39 C15 31 19 26 24 21 C24 29 28 33 31 30 C35 24 29 14 32 4 Z" fill="url(#kg-fire)" />
        <path d="M32 30 C34 38 40 41 40 48 C40 54 36 57 32 57 C28 57 24 54 24 48 C24 42 29 40 32 30 Z" fill="#ffe9a8" opacity=".85" />
      </g>
    );
  if (el === "water")
    return (
      <g>
        <path d="M32 4 C32 4 14 26 14 40 C14 51 22 60 32 60 C42 60 50 51 50 40 C50 26 32 4 32 4 Z" fill="url(#kg-water)" />
        <path d="M23 40 C23 46 27 51 32 52" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".7" />
      </g>
    );
  return (
    <g>
      <path d="M8 56 C8 28 28 8 56 8 C56 38 36 56 8 56 Z" fill="url(#kg-grass)" />
      <path d="M10 54 L40 24" stroke="#0e3b1b" strokeWidth="2.2" strokeLinecap="round" opacity=".6" />
    </g>
  );
}

/* =====================  HUB ART  ===================== */
export function GameArt({ kind }) {
  if (kind === "puzzle")
    return (
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 3, width: 52, height: 52 }}>
        {Array.from({ length: 9 }).map((_, i) => (i === 8 ? <span key={i} /> : <span key={i} style={{ borderRadius: 4, background: GOLD, opacity: 0.5 + (i % 3) * 0.18 }} />))}
      </div>
    );
  if (kind === "find")
    return (
      <div style={{ position: "relative", width: 62, height: 52 }}>
        {[-14, 0, 14].map((r, i) => (
          <div key={i} style={{ position: "absolute", left: 14 + i * 12, top: 4, width: 26, height: 38, transform: `rotate(${r}deg)`, transformOrigin: "50% 100%" }}>
            <CardBack r={5} />
          </div>
        ))}
      </div>
    );
  if (kind === "elements")
    return (
      <div style={{ display: "flex", gap: 3 }}>
        {["fire", "water", "grass"].map((e) => (
          <svg key={e} viewBox="0 0 64 64" width="18" height="18"><Glyph el={e} /></svg>
        ))}
      </div>
    );
  if (kind === "dots")
    return (
      <svg width="52" height="52" viewBox="0 0 52 52">
        <rect x="8" y="8" width="18" height="18" fill="#f0cb62" fillOpacity=".25" />
        <path d="M8 8 H26 V26 H8 Z M26 8 H44 M26 26 H44" fill="none" stroke="#f0cb62" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        {[8, 26, 44].flatMap((x) => [8, 26, 44].map((y) => <circle key={x + "-" + y} cx={x} cy={y} r="3.4" fill="#f6dc8c" />))}
      </svg>
    );
  if (kind === "memory")
    return (
      <div style={{ position: "relative", width: 62, height: 52 }}>
        {[-12, 12].map((r, i) => (
          <div key={i} style={{ position: "absolute", left: 14 + i * 14, top: 4, width: 26, height: 38, transform: `rotate(${r}deg)`, transformOrigin: "50% 100%" }}>
            {i ? <CardBack r={5} /> : <PlayingFace rank="K" suit="♥" w={26} />}
          </div>
        ))}
      </div>
    );

      if (kind === "checkers")
    return (
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", width: 52, height: 52, borderRadius: 6, overflow: "hidden", boxShadow: "0 0 0 1.5px rgba(240,203,98,.6)" }}>
        {Array.from({ length: 16 }).map((_, i) => {
          const dark = (Math.floor(i / 4) + (i % 4)) % 2 === 1;
          return (
            <span key={i} style={{ background: dark ? "#2a2118" : "#d9c9a3", display: "grid", placeItems: "center" }}>
              {dark && (i < 4 || i > 11) && <i style={{ width: 9, height: 9, borderRadius: "50%", background: i < 4 ? "#2fc4b8" : "#f0cb62" }} />}
            </span>
          );
        })}
      </div>
    );
  if (kind === "higherlower")
    return (
      <div style={{ position: "relative", width: 62, height: 52 }}>
        {[[-10, "K", "♠"], [10, "3", "♥"]].map(([r, rk, su], i) => (
          <div key={i} style={{ position: "absolute", left: 12 + i * 14, top: 4, width: 26, height: 38, transform: `rotate(${r}deg)`, transformOrigin: "50% 100%" }}>
            <PlayingFace rank={rk} suit={su} w={26} />
          </div>
        ))}
        <b style={{ ...goldText, position: "absolute", right: 0, top: 0, fontSize: 14 }}>▲</b>
        <b style={{ ...goldText, position: "absolute", right: 0, bottom: 0, fontSize: 14 }}>▼</b>
      </div>
    );
  if (kind === "watersort")
    return (
      <div style={{ display: "flex", gap: 5 }}>
        {[["#ff3b5c", "#3bd16f"], ["#2f8bff", "#ffb020"], ["#a64dff", "#18d3d1"]].map((cs, i) => (
          <div key={i} style={{ width: 14, height: 48, borderRadius: "3px 3px 8px 8px", overflow: "hidden", display: "flex", flexDirection: "column-reverse", boxShadow: "inset 0 0 0 1.5px rgba(200,240,240,.6)" }}>
            {cs.map((c, j) => <span key={j} style={{ height: "28%", background: c }} />)}
          </div>
        ))}
      </div>
    );
  if (kind === "snake")
    return (
      <svg width="56" height="52" viewBox="0 0 56 52">
        <path d="M6 40 H28 V16 H44" fill="none" stroke="#0d3a2a" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M6 40 H28 V16 H44" fill="none" stroke="#2fae7d" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M6 40 H28 V16 H44" fill="none" stroke="#4ed19a" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="46" cy="16" r="5" fill="#f0cb62" />
        <circle cx="50" cy="44" r="4" fill="#f6dc8c" />
      </svg>
    );

      if (kind === "chess")
    return <div style={{ fontSize: 42, lineHeight: 1, ...goldText }}>{"♞\uFE0E"}</div>;
  if (kind === "ludo")
    return (
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 3, width: 44, height: 44 }}>
        {["#f0cb62", "rgba(255,255,255,.18)", "rgba(255,255,255,.18)", "#4fd1c5"].map((c, i) => (
          <span key={i} style={{ borderRadius: 7, background: c, display: "grid", placeItems: "center" }}>
            {(i === 0 || i === 3) && <i style={{ width: 11, height: 11, borderRadius: "50%", background: "rgba(0,0,0,.45)" }} />}
          </span>
        ))}
      </div>
    );

      if (kind === "pool")
    return (
      <svg width="54" height="54" viewBox="0 0 54 54">
        <rect x="3" y="9" width="48" height="36" rx="7" fill="#0f6a45" stroke="#f0cb62" strokeWidth="2.5" />
        <circle cx="17" cy="27" r="5.5" fill="#f4f1ea" />
        <circle cx="33" cy="22" r="5.5" fill="#f5c518" />
        <circle cx="38" cy="32" r="5.5" fill="#15151a" />
        <circle cx="7" cy="12" r="3" fill="#050a07" /><circle cx="47" cy="42" r="3" fill="#050a07" />
      </svg>
    );

  return <div className="font-serif text-[34px] font-bold leading-none" style={goldText}>21</div>;
}
