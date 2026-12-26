import { Bot, CreditCard, Gamepad2, Phone, Share2 } from "lucide-react";
import { useData } from "../../context/DataContext";
import { useSettings } from "../../context/SettingsContext";
import { tx } from "../../lib/i18n";
import { fire } from "../afterhours/works";
import { two, useCopy } from "./copy";
import { Head, Typed } from "./parts";

const STEPS = [
  [["Talk", "बातचीत"], ["You tell me what it should do and who it is for.", "आप बताते हैं कि यह क्या करेगा और किसके लिए है।"]],
  [["Draw", "डिज़ाइन"], ["You see every screen in Figma before any code.", "कोड से पहले आप हर स्क्रीन Figma में देखते हैं।"]],
  [["Build", "निर्माण"], ["I write it, and you can open it on your own phone as it grows.", "मैं इसे बनाता हूँ, और आप अपने फ़ोन पर इसे बढ़ते देखते हैं।"]],
  [["Launch", "लॉन्च"], ["It goes live, and I stay around to fix and improve.", "यह लाइव जाता है, और मैं सुधार के लिए साथ रहता हूँ।"]],
];

export default function About() {
  const { lang } = useSettings();
  const { profile, roles, categories, features, t } = useData();
  const copy = useCopy();
  const L = (en, hi) => (lang === "hi" ? hi : en);
  const tr = (k, d) => { const v = t(k); return !v || v === k ? d : v; };
  const skills = categories.filter((c) => c.id !== "beyond" && (c.facts[lang] || c.facts.en).length);
  const tools = [
    features.kingGames !== false && [Gamepad2, L("Play a game", "गेम खेलें"), "open-king-games"],
    [Bot, L("Ask the assistant", "असिस्टेंट से पूछें"), "open-bot"],
    [Phone, tr("book_call", "Book a call"), null],
    [CreditCard, tr("utility_card", "My card"), "open-king-card"],
    [Share2, tr("share_site", "Share this site"), "open-share"],
  ].filter(Boolean);
  return (
    <section id="about" className="cw-part cw-about">
      <Head label={L("About", "परिचय")} a={copy.about} b={copy.about_2} />
      <div className="cw-two">
        <p className="cw-text" data-b="Copy" data-say="typing" data-name="text"><Typed>{copy.about_text}</Typed></p>
        <p className="cw-text" data-b="Type" data-say="typing" data-name="text"><Typed>{copy.about_text_2}</Typed></p>
      </div>
      <div className="cw-three">
        <div>
          <p className="cw-label" data-b="Copy" data-say="typing" data-name="label"><Typed>{L("What I do", "मैं क्या करता हूँ")}</Typed></p>
          <dl className="cw-table">
            {roles.map((r) => <div key={r.id} data-b="Grid" data-say="typing" data-name="table row"><dt>{tx(r.label, lang)}</dt><dd><Typed>{tx(r.tagline, lang)}</Typed></dd></div>)}
            {skills.slice(0, 1).map((c) => <div key={c.id} data-b="Lint" data-say="typing" data-name="table row"><dt>{L("Also", "साथ में")}</dt><dd><Typed>{(c.facts[lang] || c.facts.en).slice(-2).join(", ")}</Typed></dd></div>)}
            <div data-b="Review" data-say="typing" data-name="table row"><dt>{L("Based in", "जगह")}</dt><dd><Typed>{tx(profile.location, lang)}</Typed></dd></div>
          </dl>
        </div>
        <div>
          <p className="cw-label" data-b="Copy" data-say="typing" data-name="label"><Typed>{L("How it goes", "काम कैसे होता है")}</Typed></p>
          <ol className="cw-steps">{STEPS.map(([name, say], i) => <li key={i} data-b={["Pixel", "Color", "Speed", "Ship"][i]} data-say="typing" data-name={`step ${i + 1}`}><span>{two(i)}</span><div><b>{L(...name)}</b><p><Typed>{L(...say)}</Typed></p></div></li>)}</ol>
        </div>
        <div className="cw-note-at"><div data-b="Motion" data-name="note"><blockquote className="cw-note"><p>{copy.note}</p><footer>{tx(profile.name, lang).split(" ")[0]}</footer></blockquote></div></div>
      </div>
      <div className="cw-chips" data-b="Mobile" data-name="shortcuts">
        {tools.map(([Icon, label, event]) => (
          <button key={label} type="button" data-book-call={event ? undefined : ""} onClick={event ? (e) => { const r = e.currentTarget.getBoundingClientRect(); fire(event, { x: r.left + r.width / 2, y: r.top })(); } : undefined}><Icon size={16} />{label}</button>
        ))}
      </div>
    </section>
  );
}
