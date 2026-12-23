import { useSettings } from "../../context/SettingsContext";
import { useSiteSettings } from "../../lib/siteExtras";

/* Wording that only this design uses. The admin edits it (Designs > Halide) and saves it in
   site_settings.design_options.halide. Everything else comes from the site's own content. */
export const FIELDS = [
  { key: "hero", label: "1. Flower of light, first line", bi: true, value: ["Your idea,", "आपका आइडिया,"] },
  { key: "hero_2", label: "1. Flower of light, second line", bi: true, value: ["brought to light", "रोशनी में"] },
  { key: "hero_text", label: "1. Text under it", bi: true, value: ["I design and build websites and apps. Scroll, and the same grains of light keep turning into something new.", "मैं वेबसाइट और ऐप डिज़ाइन करता और बनाता हूँ। स्क्रॉल कीजिए, रोशनी के यही कण हर बार कुछ नया बन जाएँगे।"] },
  { key: "braid", label: "2. Braid, first line", bi: true, value: ["Design, build,", "डिज़ाइन, निर्माण,"] },
  { key: "braid_2", label: "2. Braid, second line", bi: true, value: ["launch", "लॉन्च"] },
  { key: "braid_text", label: "2. Text, left", bi: true, value: ["Three cords, one person. The one who draws your screens also writes the code behind them.", "तीन डोर, एक इंसान। जो आपकी स्क्रीन बनाता है, वही उसके पीछे का कोड भी लिखता है।"] },
  { key: "braid_note", label: "2. Text, right", bi: true, value: ["You talk to me from the first sketch to the live link. Nothing gets lost on the way.", "पहले स्केच से लाइव लिंक तक आप सीधे मुझसे बात करते हैं। बीच में कुछ नहीं छूटता।"] },
  { key: "disc", label: "3. Disc, first line", bi: true, value: ["The work,", "मेरा काम,"] },
  { key: "disc_2", label: "3. Disc, second line", bi: true, value: ["in numbers", "अंकों में"] },
  { key: "globe", label: "4. Globe, first line", bi: true, value: ["Built in India,", "भारत में बना,"] },
  { key: "globe_2", label: "4. Globe, second line", bi: true, value: ["for anywhere", "हर जगह के लिए"] },
  { key: "globe_text", label: "4. Text under it", bi: true, value: ["I work remotely with people in any time zone. Send a message today and we can start wherever you are.", "मैं किसी भी टाइम ज़ोन के लोगों के साथ रिमोट काम करता हूँ। आज मैसेज कीजिए, आप जहाँ हैं वहीं से शुरू करते हैं।"] },
  { key: "iris", label: "5. Camera, first line", bi: true, value: ["Now look", "अब देखिए"] },
  { key: "iris_2", label: "5. Camera, second line", bi: true, value: ["at the work", "असली काम"] },
  { key: "sheet", label: "Headline over the film strips", bi: true, value: ["The contact sheet", "कॉन्टैक्ट शीट"] },
  { key: "sheet_text", label: "Line under it", bi: true, value: ["A few frames from each kind of work. Pick one to see it full size.", "हर तरह के काम की कुछ झलकियाँ। पूरा देखने के लिए कोई भी फ़्रेम चुनें।"] },
  { key: "about", label: "Headline beside your photo", bi: true, value: ["The person behind the lens", "लेंस के पीछे मैं हूँ"] },
  { key: "last", label: "Headline over the last form", bi: true, value: ["Let’s talk.", "बात करते हैं।"] },
];

export function useCopy() {
  const { lang } = useSettings();
  const saved = useSiteSettings().design_options?.halide || {};
  return Object.fromEntries(FIELDS.map((f) => {
    const en = saved[`${f.key}_en`] || f.value[0];
    return [f.key, lang === "hi" ? saved[`${f.key}_hi`] || f.value[1] : en];
  }));
}
