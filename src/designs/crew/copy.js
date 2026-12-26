import { useSettings } from "../../context/SettingsContext";
import { useSiteSettings } from "../../lib/siteExtras";

/* Wording that only this design uses. The admin edits it (Designs > Full Crew) and saves it in
   site_settings.design_options.crew. Everything else comes from the site's own content. */
export const FIELDS = [
  { key: "word", label: "Giant word behind your photo", bi: true, value: ["Portfolio", "पोर्टफ़ोलियो"] },
  { key: "hello", label: "Handwritten hello", bi: true, value: ["Hey, I'm", "नमस्ते, मैं"] },
  { key: "text", label: "Text under your name", bi: true, value: ["I design websites and apps, then build them myself. One person from the first sketch to the live link.", "मैं वेबसाइट और ऐप डिज़ाइन करता हूँ और खुद बनाता भी हूँ। पहले स्केच से लाइव लिंक तक एक ही इंसान।"] },
  { key: "open", label: "Small line under the button", bi: true, value: ["Open to projects worldwide", "दुनिया भर के प्रोजेक्ट के लिए तैयार"] },
  { key: "work", label: "Work, first line", bi: true, value: ["Real things.", "असली काम।"] },
  { key: "work_2", label: "Work, second line", bi: true, value: ["Really built.", "सच में बना।"] },
  { key: "work_text", label: "Work, text", bi: true, value: ["Apps in people's hands, websites with real visitors, and design ideas pushed as far as they go. Open any card to watch it run.", "लोगों के हाथों में ऐप, असली विज़िटर वाली वेबसाइट, और पूरी हद तक ले जाए गए डिज़ाइन आइडिया। चलते हुए देखने के लिए कोई भी कार्ड खोलें।"] },
  { key: "track", label: "Record, first line", bi: true, value: ["From a sketch", "एक स्केच से"] },
  { key: "track_2", label: "Record, second line", bi: true, value: ["to the store.", "स्टोर तक।"] },
  { key: "about", label: "About, first line", bi: true, value: ["One person.", "एक इंसान।"] },
  { key: "about_2", label: "About, second line", bi: true, value: ["Whole product.", "पूरा प्रोडक्ट।"] },
  { key: "about_text", label: "About, left text", bi: true, value: ["Most projects get slow in the gap between the designer and the developer. I am both, so there is no gap. What you approve on the screen is what goes live.", "ज़्यादातर प्रोजेक्ट डिज़ाइनर और डेवलपर के बीच की दूरी में अटकते हैं। मैं दोनों हूँ, इसलिए दूरी ही नहीं। स्क्रीन पर जो आप पास करते हैं, वही लाइव जाता है।"] },
  { key: "about_text_2", label: "About, right text", bi: true, value: ["I care about the small things people feel but never name: how fast a page opens, how a button answers, how a screen holds up on a cheap phone.", "मुझे उन छोटी चीज़ों की परवाह है जो लोग महसूस करते हैं पर कहते नहीं: पेज कितनी जल्दी खुलता है, बटन कैसे जवाब देता है, सस्ते फ़ोन पर स्क्रीन कैसी चलती है।"] },
  { key: "note", label: "Orange note", bi: true, value: ["If people can't use it yet, it isn't done yet.", "जब तक लोग इस्तेमाल न कर सकें, काम पूरा नहीं।"] },
  { key: "last", label: "Contact, first line", bi: true, value: ["Got an idea?", "कोई आइडिया है?"] },
  { key: "last_2", label: "Contact, second line", bi: true, value: ["Let's build it.", "चलो बनाते हैं।"] },
  { key: "meet", label: "Last corner, first line", bi: true, value: ["The crew is", "टीम तैयार है,"] },
  { key: "meet_2", label: "Last corner, second line", bi: true, value: ["waiting on you.", "बस आपका इंतज़ार।"] },
];

export function useCopy() {
  const { lang } = useSettings();
  const saved = useSiteSettings().design_options?.crew || {};
  return Object.fromEntries(FIELDS.map((f) => {
    const en = saved[`${f.key}_en`] || f.value[0];
    return [f.key, lang === "hi" ? saved[`${f.key}_hi`] || f.value[1] : en];
  }));
}

export const two = (n) => String(n + 1).padStart(2, "0");
