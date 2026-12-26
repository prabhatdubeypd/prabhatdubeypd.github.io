import { useSettings } from "../../context/SettingsContext";
import { Typed } from "./parts";

export default function Stack({ tools }) {
  const { lang } = useSettings();
  const L = (en, hi) => (lang === "hi" ? hi : en);
  if (!tools.length) return null;
  const row = (hidden) => <ul aria-hidden={hidden || undefined}>{tools.map((t) => <li key={t.name}>{t.name}</li>)}</ul>;
  return (
    <section className="cw-stack" aria-label={L("Tools", "टूल")}>
      <div className="cw-stack-top">
        <p className="cw-label" data-b="Copy" data-say="typing" data-name="label"><Typed>{L("What I build with", "मैं किससे बनाता हूँ")}</Typed></p>
        <p className="cw-small" data-b="Lint" data-say="typing" data-name="label"><Typed>{L(`${tools.length} tools · phone, web and server`, `${tools.length} टूल · फ़ोन, वेब और सर्वर`)}</Typed></p>
      </div>
      <div className="cw-belt" data-b="Motion" data-name="moving belt"><div style={{ "--n": tools.length }}>{row()}{row(true)}</div></div>
    </section>
  );
}
