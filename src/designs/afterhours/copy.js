import { useSettings } from "../../context/SettingsContext";
import { useSiteSettings } from "../../lib/siteExtras";

/* Wording that only this design uses. The admin edits it (Designs > After Hours) and saves it in
   site_settings.design_options.afterhours. Everything else comes from the site's own content. */
export const FIELDS = [
  { key: "hero_1", label: "Opening headline, line 1", bi: true, value: ["A studio that keeps", "एक स्टूडियो जो"] },
  { key: "hero_2", label: "Opening headline, line 2", bi: true, value: ["shipping after dark.", "रात में भी जागता है।"] },
  { key: "lede", label: "Line under the cards", bi: true, value: [
    "Websites, apps and interfaces I designed and built, hung where you can walk around them.",
    "मेरी बनाई वेबसाइट, ऐप और इंटरफ़ेस, यहाँ दीवारों पर टँगे हैं। आराम से घूमिए।",
  ] },
  { key: "desk_1", label: "Second headline, line 1", bi: true, value: ["Drawn, coded,", "डिज़ाइन, कोड"] },
  { key: "desk_2", label: "Second headline, line 2 (coloured)", bi: true, value: ["& launched from", "और लॉन्च,"] },
  { key: "desk_3", label: "Second headline, line 3", bi: true, value: ["one desk.", "सब एक ही मेज़ से।"] },
  { key: "desk_text", label: "Text under the second headline", bi: true, value: [
    "The screens, the code, the database and the launch. You talk to the person who builds it, from the first sketch to the live link.",
    "स्क्रीन, कोड, डेटाबेस और लॉन्च। पहले स्केच से लाइव लिंक तक आप सीधे उसी से बात करते हैं जो इसे बनाता है।",
  ] },
  { key: "show_title", label: "Video banner headline", bi: true, value: ["Now showing", "अभी चल रहा है"] },
  { key: "live_title", label: "Headline over the live sites", bi: true, value: ["Lights on, right now", "ये अभी लाइव हैं"] },
  { key: "statement", label: "Big sentence. Put *stars* around coloured words, and # where a small picture goes", bi: true, value: [
    "Whether you need a website # for the business or an app for *every pocket,* I draw it, build it # and put it live.",
    "आपको बिज़नेस के लिए वेबसाइट # चाहिए या *हर जेब के लिए* ऐप, मैं उसे डिज़ाइन करता हूँ, बनाता हूँ # और लाइव करता हूँ।",
  ] },
  { key: "work_title", label: "Projects headline", bi: true, value: ["Everything on the walls", "दीवारों पर टँगा सारा काम"] },
  { key: "tools_title", label: "Tools headline", bi: true, value: ["The tools on my desk", "मेरी मेज़ के औज़ार"] },
  { key: "about_title", label: "Headline before your portrait", bi: true, value: ["Meet the night shift", "मिलिए नाइट शिफ़्ट से"] },
  { key: "offer_title", label: "Services headline", bi: true, value: ["Pick what you need built", "चुनिए, क्या बनवाना है"] },
  { key: "start", label: "Services button, before the chosen kind of work", bi: true, value: ["Start with", "शुरू करें:"] },
  { key: "next", label: "Empty frame waiting for the next client", bi: true, value: ["Yours goes here", "यहाँ आपका प्रोजेक्ट"] },
];

export function useCopy() {
  const { lang } = useSettings();
  const saved = useSiteSettings().design_options?.afterhours || {};
  return Object.fromEntries(FIELDS.map((f) => {
    const en = saved[`${f.key}_en`] || f.value[0];
    return [f.key, lang === "hi" ? saved[`${f.key}_hi`] || f.value[1] : en];
  }));
}
