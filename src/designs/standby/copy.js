import { useSettings } from "../../context/SettingsContext";
import { useSiteSettings } from "../../lib/siteExtras";

/* Wording that only this design uses. The admin edits it (Designs > Standby) and saves it in
   site_settings.design_options.standby. Everything else comes from the site's own content. */
export const FIELDS = [
  { key: "hero", label: "Opening headline, first line", bi: true, value: ["Your app", "आपका ऐप"] },
  { key: "hero_2", label: "Opening headline, blue line", bi: true, value: ["is next", "अगला है"] },
  { key: "lede", label: "Line under the headline", bi: true, value: ["Everyone in this queue is a website or app I designed and built. Drag to call the next one forward.", "इस लाइन में खड़ा हर कोई एक वेबसाइट या ऐप है जो मैंने डिज़ाइन की और बनाई। अगले को बुलाने के लिए खींचिए।"] },
  { key: "open", label: "Button on a project", bi: true, value: ["Meet this one", "इससे मिलिए"] },
  { key: "rails", label: "Headline over the project tags", bi: true, value: ["Read the tags", "टैग पढ़िए"] },
  { key: "about", label: "Headline beside your staff pass", bi: true, value: ["The one at the counter", "काउंटर पर मैं हूँ"] },
  { key: "last", label: "Headline beside the paper bag", bi: true, value: ["What should I pack for you?", "आपके लिए क्या पैक करूँ?"] },
  { key: "bag", label: "Line under it", bi: true, value: ["Put what you need in the bag and bring it to me.", "जो चाहिए वह बैग में डालिए और मुझे दीजिए।"] },
];

export function useCopy() {
  const { lang } = useSettings();
  const saved = useSiteSettings().design_options?.standby || {};
  return Object.fromEntries(FIELDS.map((f) => {
    const en = saved[`${f.key}_en`] || f.value[0];
    return [f.key, lang === "hi" ? saved[`${f.key}_hi`] || f.value[1] : en];
  }));
}
