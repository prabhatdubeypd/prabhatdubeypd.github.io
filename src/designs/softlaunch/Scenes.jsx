import { useEffect, useRef, useState } from "react";
import { Drum } from "./Door";

const INK = "#0e0c0d";
const CREAM = "#f6f2ea";
const SUNNY = "#f2c230";
const PINK = "#f1a7b9";
const MINT = "#9fd8c3";
const SKY = "#8fb8e8";
const RED = "#e0513f";

/** A piece that flies in from [x, y] turned by r degrees, `t` seconds into the loop, and later leaves the same way. */
const Fly = ({ t, x = 0, y = 0, r = 0, children }) => (
  <g className="sc-fly" style={{ "--t": `${t}s`, "--x": `${x}px`, "--y": `${y}px`, "--r": `${r}deg` }}>{children}</g>
);
const Bar = ({ x, y, w, h = 8, fill = INK, o = 1, rx = h / 2 }) => <rect x={x} y={y} width={w} height={h} rx={rx} fill={fill} opacity={o} />;
const Pointer = ({ className }) => <path className={className} d="M0 0v25l6.5-6 4.5 10.5 5-2.2-4.6-10.3h9z" fill={INK} stroke="#fff" strokeWidth="2" strokeLinejoin="round" />;

/** Web: code is typed, the page assembles out of the air, someone clicks, and it is live. */
function Web() {
  const code = [[70, PINK], [104, MINT], [56, SUNNY], [88, SKY], [40, PINK]];
  return (
    <>
      {code.map(([w, c], i) => <rect key={i} className="sc-type" style={{ "--t": `${i * 0.22}s` }} x={118 + (i % 3) * 14} y={44 + i * 12} width={w} height="6" rx="3" fill={c} />)}
      <rect x="54" y="116" width="292" height="204" rx="16" fill={CREAM} />
      <path d="M54 142v-10a16 16 0 0 1 16-16h260a16 16 0 0 1 16 16v10z" fill="#3b3537" />
      {[RED, SUNNY, MINT].map((c, i) => <circle key={c} cx={72 + i * 14} cy="129" r="4.5" fill={c} />)}
      <Bar x={122} y={123} w={150} h={12} fill={INK} />
      <Fly t={1} x={-120} y={-60} r={-30}><Bar x={74} y={160} w={104} h={13} /></Fly>
      <Fly t={1.2} x={-140} y={40} r={24}><Bar x={74} y={180} w={76} h={13} /></Fly>
      <Fly t={1.4} x={-90} y={110} r={-18}><Bar x={74} y={204} w={88} h={5} o={0.4} /><Bar x={74} y={214} w={64} h={5} o={0.4} /></Fly>
      <Fly t={1.6} x={130} y={-100} r={32}><rect x="206" y="158" width="122" height="82" rx="10" fill={PINK} /><circle cx="267" cy="199" r="19" fill={CREAM} /><path d="M261 189v20l17-10z" fill={INK} /></Fly>
      {[SKY, MINT, "#3b3537"].map((c, i) => <Fly key={c} t={1.9 + i * 0.16} x={(i - 1) * 110} y={120} r={(i - 1) * 40}><rect x={74 + i * 87} y="256" width="80" height="48" rx="8" fill={c} /></Fly>)}
      <Fly t={2.4} x={-60} y={90} r={14}><g className="sc-press"><rect x="74" y="227" width="62" height="20" rx="10" fill={SUNNY} /></g></Fly>
      <circle className="sc-ring" cx="112" cy="238" r="16" fill="none" stroke={INK} strokeWidth="3" />
      <Pointer className="sc-point" />
      <g className="sc-stamp"><rect x="226" y="296" width="104" height="38" rx="19" fill={SUNNY} /><text x="278" y="321" textAnchor="middle" fontSize="18" fill={INK} fontFamily="var(--sl-code)">200 OK</text></g>
    </>
  );
}

/** App: the feed scrolls under a thumb, a message drops in, and features pop out of the phone. */
function App() {
  const around = [[66, 118, PINK, "M-9 0a9 9 0 1 0 18 0a9 9 0 1 0-18 0"], [334, 132, SUNNY, "M-9 1l6 7 12-15"], [58, 236, SKY, "M-9-7h18v12h-9l-6 5v-5h-3z"], [342, 254, MINT, "M0 9c-14-9-9-18 0-10c9-8 14 1 0 10z"]];
  return (
    <>
      {[64, 98, 132].map((r, i) => <circle key={r} className="sc-wave" style={{ "--t": `${i * 0.8}s` }} cx="200" cy="200" r="150" fill="none" stroke={MINT} strokeWidth="2" />)}
      {around.map(([x, y, c, d], i) => (
        <Fly key={c} t={0.9 + i * 0.3} x={200 - x} y={200 - y} r={i % 2 ? 60 : -60}>
          <g className="sc-bob" style={{ "--t": `${i * -0.7}s` }}><rect x={x - 26} y={y - 26} width="52" height="52" rx="15" fill={c} /><path d={d} transform={`translate(${x} ${y})`} fill="none" stroke={INK} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" /></g>
        </Fly>
      ))}
      <rect x="128" y="48" width="144" height="304" rx="30" fill="#3b3537" />
      <svg x="135" y="55" width="130" height="290" viewBox="0 0 130 290">
        <defs><clipPath id="sc-phone"><rect width="130" height="290" rx="24" /></clipPath></defs>
        <g clipPath="url(#sc-phone)">
          <rect width="130" height="290" fill={CREAM} />
          <g className="sc-feed">
            <Bar x={14} y={44} w={62} h={11} /><Bar x={14} y={62} w={40} h={6} o={0.4} />
            {[SUNNY, PINK, MINT, SKY].map((c, i) => (
              <g key={c} transform={`translate(0 ${82 + i * 92})`}><rect x="12" width="106" height="82" rx="14" fill={c} /><circle cx="36" cy="30" r="13" fill={CREAM} /><Bar x={57} y={20} w={46} h={7} /><Bar x={57} y={33} w={30} h={5} o={0.5} /><Bar x={23} y={56} w={56} h={14} fill={INK} /></g>
            ))}
          </g>
          <rect y="252" width="130" height="38" fill={INK} />
          {[26, 65, 104].map((x, i) => <circle key={x} cx={x} cy="270" r="6" fill={i ? "#6b6266" : SUNNY} />)}
          <rect x="44" y="9" width="42" height="13" rx="6.5" fill={INK} />
          <g className="sc-drop"><rect x="8" y="28" width="114" height="36" rx="12" fill={INK} /><circle cx="27" cy="46" r="9" fill={MINT} /><path d="M22.5 46l3 3.5 6-7" fill="none" stroke={INK} strokeWidth="2.5" strokeLinecap="round" /><Bar x={43} y={38} w={58} h={6} fill={CREAM} /><Bar x={43} y={50} w={38} h={5} fill={CREAM} o={0.5} /></g>
          <circle className="sc-thumb" cx="78" cy="196" r="15" fill={INK} opacity="0.35" />
        </g>
      </svg>
    </>
  );
}

/** UI/UX: the pen draws a curve, a card is stretched to size, colours drop in. */
function Design() {
  const dots = Array.from({ length: 81 }, (_, i) => <circle key={i} cx={40 + (i % 9) * 40} cy={40 + Math.floor(i / 9) * 40} r="1.8" fill="#6b6266" />);
  const curve = "M66 178C112 60 178 62 206 128S292 214 336 104";
  return (
    <>
      {dots}
      <path d={curve} fill="none" stroke="#3b3537" strokeWidth="5" />
      <path className="sc-draw" pathLength="1" d={curve} fill="none" stroke={PINK} strokeWidth="6" strokeLinecap="round" />
      <Fly t={1.3}><path d="M168 38L244 218" stroke={SKY} strokeWidth="2" /><circle cx="168" cy="38" r="6" fill={SKY} /><circle cx="244" cy="218" r="6" fill={SKY} /></Fly>
      {[[66, 178, 0.2], [206, 128, 1.2], [336, 104, 2.2]].map(([x, y, t]) => <Fly key={x} t={t}><rect x={x - 8} y={y - 8} width="16" height="16" rx="2" fill={CREAM} stroke={SKY} strokeWidth="3" /></Fly>)}
      <g className="sc-pen" style={{ offsetPath: `path("${curve}")` }}><path d="M0 0l7-27 14 0 7 27-14 15z" transform="translate(-14 -15) rotate(180 14 0)" fill={SUNNY} stroke={INK} strokeWidth="2" /><circle r="3" cy="-2" fill={INK} /></g>
      <g className="sc-size">
        <rect x="112" y="226" width="150" height="96" rx="14" fill={CREAM} />
        <circle cx="140" cy="254" r="14" fill={MINT} /><Bar x={164} y={244} w={76} h={8} /><Bar x={164} y={258} w={50} h={6} o={0.4} /><Bar x={126} y={286} w={122} h={22} fill={SUNNY} />
        <rect x="106" y="220" width="162" height="108" fill="none" stroke={SKY} strokeWidth="2.5" />
        {[[106, 220], [268, 220], [106, 328], [268, 328]].map(([x, y]) => <rect key={`${x}${y}`} x={x - 5} y={y - 5} width="10" height="10" fill="#fff" stroke={SKY} strokeWidth="2.5" />)}
      </g>
      {[PINK, SUNNY, MINT, SKY].map((c, i) => <Fly key={c} t={2.6 + i * 0.16} y={-90}><circle cx="312" cy={206 + i * 30} r="11" fill={c} stroke={CREAM} strokeWidth="2.5" /></Fly>)}
      <Pointer className="sc-drag" />
    </>
  );
}

const SCENES = { web: Web, app: App, uiux: Design };

/** The little film behind the closing door: one for each kind of work, a turning drum for any other. Runs only while seen. */
export default function Scene({ kind }) {
  const ref = useRef(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setOn(e.isIntersecting));
    io.observe(ref.current.parentElement);
    return () => io.disconnect();
  }, []);
  const Art = SCENES[kind];
  return <span ref={ref} className="sl-scene" data-on={on} aria-hidden="true">{Art ? <svg key={kind} viewBox="0 0 400 400"><Art /></svg> : <Drum />}</span>;
}
