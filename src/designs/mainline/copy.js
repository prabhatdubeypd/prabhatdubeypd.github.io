import { useSettings } from "../../context/SettingsContext";
import { useSiteSettings } from "../../lib/siteExtras";

/* Wording that only this design uses. The admin edits it (Designs > Main Line) and saves it in
   site_settings.design_options.mainline. Everything else comes from the site's own content. */
export const FIELDS = [
  { key: "hero", label: "Opening headline", bi: true, value: ["Every project is a stop.", "हर प्रोजेक्ट एक स्टेशन है।"] },
  { key: "lede", label: "Line under the headline", bi: true, value: ["Websites and apps, designed and built by one person. Turn the table to ride through them.", "वेबसाइट और ऐप, एक ही इंसान के डिज़ाइन किए और बनाए हुए। टेबल घुमाइए और सफ़र शुरू कीजिए।"] },
  { key: "open", label: "Button on a project", bi: true, value: ["See this project", "यह प्रोजेक्ट देखें"] },
  { key: "board", label: "Headline over the full list", bi: true, value: ["All stops on the line", "लाइन के सारे स्टेशन"] },
  { key: "build", label: "Headline while the app is being built", bi: true, value: ["From a sketch to a live link", "स्केच से लाइव लिंक तक"] },
  { key: "step_1", label: "Build step 1. Name | what happens", bi: true, value: ["Sketch | Every screen on paper first, so we agree before anything costs time.", "स्केच | पहले हर स्क्रीन काग़ज़ पर, ताकि आगे बढ़ने से पहले हम सहमत हों।"] },
  { key: "step_2", label: "Build step 2", bi: true, value: ["Design | Colours, type and buttons in Figma. You click through it like the real thing.", "डिज़ाइन | Figma में रंग, अक्षर और बटन। आप इसे असली ऐप की तरह चलाकर देखते हैं।"] },
  { key: "step_3", label: "Build step 3", bi: true, value: ["Code | The design becomes a working app or website.", "कोड | डिज़ाइन एक चलता हुआ ऐप या वेबसाइट बनता है।"] },
  { key: "step_4", label: "Build step 4", bi: true, value: ["Data | Accounts, orders and payments get a safe place to live.", "डेटा | अकाउंट, ऑर्डर और पेमेंट को सुरक्षित जगह मिलती है।"] },
  { key: "step_5", label: "Build step 5", bi: true, value: ["Test | Small phones, slow internet, wrong taps. I try to break it first.", "टेस्ट | छोटे फ़ोन, धीमा इंटरनेट, ग़लत टैप। पहले मैं ही इसे तोड़ने की कोशिश करता हूँ।"] },
  { key: "step_6", label: "Build step 6", bi: true, value: ["Launch | It goes live, and you get the link.", "लॉन्च | यह लाइव होता है, और लिंक आपके हाथ में।"] },
  { key: "about", label: "Headline on the platform, with your portrait", bi: true, value: ["Who drives this train", "यह ट्रेन कौन चलाता है"] },
  { key: "last", label: "Last headline", bi: true, value: ["Next stop: your project.", "अगला स्टेशन: आपका प्रोजेक्ट।"] },
];

export function useCopy() {
  const { lang } = useSettings();
  const saved = useSiteSettings().design_options?.mainline || {};
  return Object.fromEntries(FIELDS.map((f) => {
    const en = saved[`${f.key}_en`] || f.value[0];
    return [f.key, lang === "hi" ? saved[`${f.key}_hi`] || f.value[1] : en];
  }));
}
