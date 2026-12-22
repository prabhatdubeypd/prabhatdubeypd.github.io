import { useSettings } from "../../context/SettingsContext";
import { useSiteSettings } from "../../lib/siteExtras";

/* Wording and switches that only this design uses. The admin edits them (Designs > Murasaki) and saves
   them in site_settings.design_options.murasaki. Everything else comes from the site's own content. */
export const FIELDS = [
  { key: "petals", label: "Falling petals", type: "bool", value: true },
  { key: "grain", label: "Paper grain", type: "bool", value: true },
  { key: "tagline", label: "Line under your name", bi: true, value: ["Where a single drop of ink becomes a website.", "जहाँ स्याही की एक बूँद वेबसाइट बन जाती है।"] },
  { key: "about_kicker", label: "About heading", bi: true, value: ["About", "परिचय"] },
  { key: "work_title", label: "Work heading", bi: true, value: ["The Garden of Work", "काम का बाग़ीचा"] },
  { key: "open_scroll", label: "Open category link", bi: true, value: ["Unroll the scroll", "स्क्रॉल खोलें"] },
  { key: "back", label: "Close category button", bi: true, value: ["Back to the garden", "बाग़ीचे में वापस"] },
  { key: "heron_title", label: "Line after the heron lands", bi: true, value: ["Good work lands softly.", "अच्छा काम चुपचाप उतरता है।"] },
  { key: "heron_body", label: "Smaller line below it", bi: true, value: ["Patient hands, careful details, and it holds.", "धैर्य, बारीकी, और एक मज़बूत नींव।"] },
];

export function useCopy() {
  const { lang } = useSettings();
  const saved = useSiteSettings().design_options?.murasaki || {};
  return Object.fromEntries(FIELDS.map((f) => {
    if (!f.bi) return [f.key, saved[f.key] ?? f.value];
    const en = saved[`${f.key}_en`] || f.value[0];
    return [f.key, lang === "hi" ? saved[`${f.key}_hi`] || f.value[1] : en];
  }));
}
