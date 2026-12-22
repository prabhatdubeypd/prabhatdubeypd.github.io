import { useState } from "react";
import { useSettings } from "../../context/SettingsContext";
import { tx } from "../../lib/i18n";

/* Every project hangs on the wall. The ones without a photo get a small poster drawn from what they do. */
const [COAL, BONE, FIRE, LILAC, PINE, SKY, SUN] = ["#14110e", "#f1ebe1", "#ff6a3d", "#bba9ff", "#1f5b4a", "#8fc1d9", "#e9b44c"];
const line = (stroke, strokeWidth) => ({ fill: "none", stroke, strokeWidth, strokeLinecap: "round", strokeLinejoin: "round" });
const INVADER = ["00100100", "00011000", "00111100", "01011010", "11111111", "10111101", "10100101", "00100100"];

const ART = {
  shirt: [FIRE, <>
    <path d="M100 60V48c0-6-12-6-12-15a12 12 0 0 1 24 0" {...line(COAL, 5)} />
    <path d="M72 64l28 13 28-13 42 30-18 28-14-8v62H62v-62l-14 8-18-28z" fill={BONE} />
    <path d="M72 64l28 26 28-26-28 13z" fill={LILAC} />
    {[108, 128, 148].map((y) => <circle key={y} cx="100" cy={y} r="4" fill={COAL} />)}
  </>],
  shop: [SUN, <>
    <rect x="58" y="74" width="84" height="126" fill={BONE} />
    {[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M${28 + i * 24} 34h24v44a12 12 0 0 1-24 0z`} fill={i % 2 ? BONE : FIRE} />)}
    {[112, 130, 148].map((y, i) => <path key={y} d={`M74 ${y}h${[34, 44, 26][i]}M124 ${y}h4`} {...line(COAL, 5)} />)}
    <circle cx="140" cy="168" r="22" fill={PINE} /><path d="M130 168l7 8 14-16" {...line(BONE, 6)} />
  </>],
  cap: [LILAC, <>
    <path d="M56 100v36c18 22 70 22 88 0v-36z" fill={FIRE} />
    <path d="M100 48l84 40-84 40-84-40z" fill={COAL} />
    <path d="M100 88l62 16v40" {...line(BONE, 5)} /><circle cx="162" cy="150" r="9" fill={BONE} />
  </>],
  route: [PINE, <>
    <path d="M-10 60h220M-10 140h220M52-10v220M148-10v220" stroke={BONE} strokeOpacity=".16" strokeWidth="16" />
    <path d="M52 172v-32h96V84" {...line(FIRE, 11)} />
    <circle cx="52" cy="174" r="12" fill={BONE} />
    <path d="M148 96c-22-24-34-34-34-52a34 34 0 0 1 68 0c0 18-12 28-34 52z" fill={BONE} /><circle cx="148" cy="44" r="13" fill={COAL} />
  </>],
  ledger: [PINE, <>
    {[54, 84, 70, 112, 138].map((h, i) => <rect key={i} x={24 + i * 32} y={200 - h} width="24" height={h} rx="5" fill={i === 4 ? FIRE : LILAC} />)}
    <circle cx="72" cy="68" r="36" fill={SUN} /><path d="M58 52h28M58 64h28M60 52c26-2 26 24 0 24l18 16" {...line(COAL, 5)} />
  </>],
  tasks: [BONE, [0, 1, 2].map((i) => (
    <g key={i} transform={`translate(32 ${34 + i * 48})`}>
      <rect width="36" height="36" rx="10" fill={i < 2 ? COAL : "none"} stroke={i < 2 ? COAL : FIRE} strokeWidth="5" />
      {i < 2 && <path d="M10 19l6 7 11-14" {...line(BONE, 5)} />}
      <path d={`M56 18h${[76, 54, 66][i]}`} {...line(i < 2 ? "#cfc6b8" : COAL, 10)} />
    </g>
  ))],
  pair: [SKY, <>
    <circle cx="70" cy="82" r="28" fill={COAL} /><path d="M18 200c0-54 22-80 52-80s52 26 52 80z" fill={COAL} />
    <circle cx="132" cy="96" r="26" fill={FIRE} /><path d="M84 200c0-44 20-66 48-66s48 22 48 66z" fill={FIRE} />
    <path d="M70 34c18-18 46-14 62 14" {...line(BONE, 6)} strokeDasharray="1 13" />
  </>],
  charts: [BONE, <>
    <circle cx="68" cy="66" r="32" {...line(LILAC, 17)} /><path d="M68 34a32 32 0 0 1 29 46" {...line(FIRE, 17)} />
    <rect x="124" y="34" width="50" height="28" rx="8" fill={SUN} /><rect x="124" y="70" width="50" height="28" rx="8" fill={PINE} />
    <path d="M24 170l34-26 28 14 38-40 50 22" {...line(COAL, 7)} />{[[58, 144], [124, 118]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="8" fill={FIRE} />)}
  </>],
  ball: [PINE, <>
    <path d="M-10 100h220M100-10v220" stroke={BONE} strokeOpacity=".25" strokeWidth="5" /><circle cx="100" cy="100" r="82" fill="none" stroke={BONE} strokeOpacity=".25" strokeWidth="5" />
    <circle cx="100" cy="100" r="56" fill={BONE} /><path d="M100 76l23 17-9 27H86l-9-27z" fill={COAL} />
    <path d="M100 76V46M123 93l28-10M114 120l18 24M86 120l-18 24M77 93L49 83" {...line(COAL, 5)} />
  </>],
  invader: [LILAC, INVADER.flatMap((r, y) => [...r].map((c, x) => c === "1" && <rect key={`${x}${y}`} x={36 + x * 16} y={36 + y * 16} width="16.4" height="16.4" fill={y === 3 ? FIRE : COAL} />))],
  books: [FIRE, <>
    {[[30, 104, COAL], [56, 128, BONE], [86, 92, LILAC], [112, 116, SUN]].map(([x, h, c]) => <g key={x}><rect x={x} y={172 - h} width={24} height={h} rx="3" fill={c} /><path d={`M${x + 7} ${190 - h}h10`} {...line(c === COAL ? BONE : COAL, 4)} /></g>)}
    <rect x="142" y="60" width="24" height="112" rx="3" fill={COAL} transform="rotate(-12 154 172)" /><path d="M14 176h172" {...line(COAL, 8)} />
  </>],
  desert: [SUN, <>
    <circle cx="136" cy="70" r="34" fill={FIRE} /><path d="M-6 174L78 66l84 108z" fill={BONE} /><path d="M78 66l84 108H98z" fill="#cdbfa8" /><path d="M96 174l52-58 60 58z" fill={COAL} />
    <path d="M-10 172h220v40H-10z" fill={PINE} />
  </>],
  code: [COAL, <>
    <rect x="22" y="40" width="156" height="124" rx="14" fill={BONE} /><path d="M22 70h156" stroke={COAL} strokeWidth="4" />
    {[38, 54, 70].map((x, i) => <circle key={x} cx={x} cy="55" r="5" fill={[FIRE, SUN, LILAC][i]} />)}
    <path d="M74 98l-22 20 22 20M126 98l22 20-22 20M110 92l-20 52" {...line(COAL, 8)} />
  </>],
  phone: [LILAC, <>
    <rect x="58" y="24" width="84" height="172" rx="18" fill={COAL} /><rect x="67" y="34" width="66" height="46" rx="10" fill={FIRE} />
    {[90, 118, 146].map((y) => <rect key={y} x="67" y={y} width="66" height="20" rx="8" fill={BONE} opacity={y === 90 ? 1 : 0.3} />)}
  </>],
  curve: [BONE, <>
    <path d="M30 156C40 40 160 160 170 44" {...line(COAL, 8)} /><path d="M30 156L62 62M170 44l-34 92" {...line(FIRE, 4)} />
    {[[30, 156], [170, 44]].map(([x, y]) => <rect key={x} x={x - 10} y={y - 10} width="20" height="20" rx="3" fill={COAL} />)}{[[62, 62], [136, 136]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="9" fill={FIRE} />)}
  </>],
};
const RULES = [
  [/dashboard|admin panel/i, "charts"], [/store|shop|orders/i, "shop"], [/laundry|ironing|cloth/i, "shirt"], [/classroom|teacher|school|course/i, "cap"],
  [/deliver|travel|map|ride|taxi/i, "route"], [/ledger|khata|invoice|expense|money|payment/i, "ledger"], [/to-?do|task|note/i, "tasks"], [/student|partner|chat|social|community/i, "pair"],
  [/football|cricket|sport/i, "ball"], [/gam(e|ing)/i, "invader"], [/documentar|histor/i, "desert"], [/book|fiction|reading/i, "books"],
];
const artOf = (p) => ART[RULES.find(([re]) => re.test(`${p.title.en} ${p.desc.en}`))?.[1] || (p.device === "phone" ? "phone" : p.categories.includes("web") ? "code" : "curve")];

const MATS = [SUN, LILAC, BONE, SKY, FIRE];

/** A project as a picture that fills its frame: its photo as a print on a coloured mat, or its poster.
    `bare` leaves the title off the mat, `crop` fills the frame with the photo alone (for tiny ones). */
export default function Cover({ p, eager = false, bare = false, crop = false }) {
  const { lang } = useSettings();
  const [broken, setBroken] = useState(false);
  if (p.image && !broken) {
    const img = <img className={crop ? "ah-cover" : ""} src={p.image} alt={tx(p.title, lang)} loading={eager ? undefined : "lazy"} decoding="async" draggable={false} onError={() => setBroken(true)} />;
    if (crop) return img;
    return <span className={`ah-cover ah-mat ${p.device === "phone" ? "is-tall" : ""} ${bare ? "is-bare" : ""}`} style={{ background: MATS[(p.mat ?? 0) % MATS.length] }}>{!bare && <b aria-hidden="true">{tx(p.title, lang)}</b>}{img}</span>;
  }
  const [bg, art] = artOf(p);
  return <svg className="ah-cover" viewBox="0 0 200 200" preserveAspectRatio="xMidYMid slice" style={{ background: bg }} role="img" aria-label={tx(p.title, lang)}>{art}</svg>;
}
