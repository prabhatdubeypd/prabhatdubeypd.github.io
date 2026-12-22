import { useSettings } from "../../context/SettingsContext";
import { useSiteSettings } from "../../lib/siteExtras";

/* Wording that only this design uses. The admin edits it (Designs > Soft Launch) and saves it in
   site_settings.design_options.softlaunch. Everything else comes from the site's own content. */
export const FIELDS = [
  { key: "hero_1", label: "Opening headline, line 1", bi: true, value: ["Fresh out of", "अभी-अभी"] },
  { key: "hero_2", label: "Opening headline, line 2", bi: true, value: ["the build cycle", "लॉन्च हुआ"] },
  { key: "manifest", label: "Paragraph inside the room. Put *stars* around the coloured words", bi: true, value: [
    "I draw the screens, *write the code*, wire up the database and *press the button.* You are standing one second after it went live. *Everything is still in the air.*",
    "मैं स्क्रीन बनाता हूँ, *कोड लिखता हूँ*, डेटाबेस जोड़ता हूँ और *बटन दबाता हूँ।* आप लॉन्च के ठीक एक सेकंड बाद खड़े हैं। *सब कुछ अभी हवा में है।*",
  ] },
  { key: "exhibit", label: "Caption next to the robot", bi: true, value: ["The developer, saving the laptop", "डेवलपर, लैपटॉप बचाते हुए"] },
  { key: "work_title", label: "Projects headline", bi: true, value: ["What came out", "जो बनकर निकला"] },
  { key: "doors_title", label: "Headline over projects without a video or photo", bi: true, value: ["Still behind the door", "अभी दरवाज़े के पीछे"] },
  { key: "close_title", label: "Closing headline", bi: true, value: ["Ready to launch?", "लॉन्च के लिए तैयार?"] },
  { key: "start", label: "Closing button, before the chosen kind of work", bi: true, value: ["Start with", "शुरू करें:"] },
];

export function useCopy() {
  const { lang } = useSettings();
  const saved = useSiteSettings().design_options?.softlaunch || {};
  return Object.fromEntries(FIELDS.map((f) => {
    const en = saved[`${f.key}_en`] || f.value[0];
    return [f.key, lang === "hi" ? saved[`${f.key}_hi`] || f.value[1] : en];
  }));
}
