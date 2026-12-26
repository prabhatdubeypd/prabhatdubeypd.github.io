/* How each design is announced on the front door: what hangs on the rope (src/designs/swing/objects.js), its
   colours, its typeface and a line in Hindi. The pictures are public/door/<id>-d.webp (wide), -m.webp (tall) and -s.webp (small, for the cards).
   A new design needs a line here, two pictures, and its own object. */
const SERIF = 'Georgia, "Times New Roman", serif';
const DOORS = {
  classic: { hangs: "book", bg: "#1b1c1e", ink: "#f4f1e8", hi: "किताबों की असली लाइब्रेरी", type: { fontFamily: SERIF, fontWeight: 700, letterSpacing: "-0.035em" }, size: 1 },
  murasaki: { hangs: "wisteria", bg: "#563b80", ink: "#f5eefc", hi: "स्क्रॉल के साथ स्याही से बनती विस्टेरिया", type: { fontFamily: `"Cormorant Garamond", ${SERIF}`, fontWeight: 400, letterSpacing: "-0.02em" }, size: 1.06 },
  softlaunch: { hangs: "phone", bg: "#f1a7b9", ink: "#0e0c0d", hi: "उस पल के अंदर उड़ान जब ऐप लाइव होता है", type: { fontFamily: '"Host Grotesk", Arial, sans-serif', fontWeight: 300, letterSpacing: "-0.045em" }, size: 0.88 },
  afterhours: { hangs: "picture", bg: "#ff6a3d", ink: "#17110d", hi: "रात की गैलरी जिसमें मेरे प्रोजेक्ट टंगे हैं", type: { fontFamily: "Inter, Arial, sans-serif", fontWeight: 600, letterSpacing: "-0.06em" }, size: 0.86 },
  mainline: { hangs: "clock", bg: "#ffc917", ink: "#0d1b26", hi: "3D रेलवे जहाँ हर प्रोजेक्ट एक स्टेशन है", type: { fontFamily: '"Anek Latin", Arial, sans-serif', fontWeight: 800, fontStretch: "75%", letterSpacing: "-0.02em" }, size: 1.24 },
  standby: { hangs: "bag", bg: "#2340ff", ink: "#ffffff", hi: "सर्दी के कपड़ों में लाइन में खड़े प्रोजेक्ट", type: { fontFamily: "Archivo, Arial, sans-serif", fontWeight: 850, fontStretch: "125%", letterSpacing: "-0.055em" }, size: 0.8 },
  halide: { hangs: "film", bg: "#3ee5a2", ink: "#03060a", hi: "स्क्रॉल के साथ आकार बदलते रोशनी के कण", type: { fontFamily: "Geist, Arial, sans-serif", fontWeight: 300, letterSpacing: "-0.055em" }, size: 1.12 },
  crew: { hangs: "cursor", bg: "#ff4b1f", ink: "#14060a", hi: "बारह कर्सर आपके सामने पेज बनाते हैं", type: { fontFamily: "Anton, Impact, sans-serif", fontWeight: 400, letterSpacing: "-0.01em", textTransform: "uppercase" }, size: 1.05 },
};
export const doorOf = (id) => DOORS[id] || DOORS.classic;

export const DOOR_FONTS = "https://fonts.googleapis.com/css2?family=Anek+Devanagari:wdth,wght@75..125,400..800&family=Anek+Latin:wdth,wght@75..125,400..800&family=Anton&family=Archivo:wdth,wght@62..125,400..900&family=Cormorant+Garamond:wght@400&family=Geist:wght@300..500&family=Host+Grotesk:wght@300..600&family=Inter:opsz,wght@14..32,300..800&display=swap";

export const WORDS = {
  en: { pick: "Pick a design", open: "Open", any: "Surprise me", today: "Today", hire: "Hire me", stop: "Stop the swing", go: "Start the swing", language: "हिंदी में देखें", preview: "Preview of", back: "All designs" },
  hi: { pick: "डिज़ाइन चुनें", open: "खोलें", any: "कोई भी एक", today: "आज", hire: "मुझे हायर करें", stop: "झूला रोकें", go: "झूला चलाएँ", language: "View in English", preview: "झलक", back: "सभी डिज़ाइन" },
};
