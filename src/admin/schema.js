/* What the site editor shows. Fields are worked out from the columns, so a new column appears by itself;
   this file only names things and picks nicer inputs. */

/** `goto` scrolls the preview to a section, `open` opens a window in it, `path` previews another page. */
export const AREAS = [
  { group: "Content" },
  { id: "profile", name: "Profile", tables: ["profile"], goto: "home" },
  { id: "roles", name: "Hero roles", tables: ["roles"], goto: "home" },
  { id: "categories", name: "Books / categories", tables: ["categories"], goto: "projects" },
  { id: "projects", name: "Projects", tables: ["projects"], goto: "projects", openBook: true },
  { id: "timeline", name: "My story", tables: ["timeline"], goto: "story" },
  { id: "snippets", name: "Snippets", tables: ["snippets"], goto: "snippets" },
  { id: "words", name: "All wording", tables: ["ui_strings"], compact: true },
  { group: "Look and features" },
  { id: "colours", name: "Classic colours", tables: ["theme_colors"], compact: true, design: "classic" },
  { id: "features", name: "Features on / off", tables: ["features"], compact: true },
  { id: "site", name: "Scrolling and tab", tables: ["site_settings"], hide: ["design", "design_options", "tracking"] },
  { group: "Extras" },
  { id: "card", name: "King card", tables: ["card", "card_items"], open: "open-king-card" },
  { id: "games", name: "Games", tables: ["games", "game_settings"], open: "open-king-games" },
  { id: "links", name: "Link page", tables: ["bio_page", "bio_links"], path: "/?l=links&preview=1" },
  { id: "bot", name: "Chat assistant", tables: ["bot_settings"], compact: true, open: "open-bot" },
  { id: "policy", name: "Privacy policy", tables: ["policies"], open: "open-privacy" },
  { id: "seo", name: "Search and sharing", tables: ["site_meta"], note: "Google and link previews pick these up the next time the site is deployed." },
];

export const SINGLE = new Set(["profile", "site_settings", "site_meta", "card", "game_settings", "bio_page", "policies"]);
export const FIXED = new Set(["features", "ui_strings", "theme_colors", "games", "bot_settings"]); // the code expects exactly these rows

export const TABLE_NAMES = { card: "Card", card_items: "Card items", games: "Games", game_settings: "Game settings", bio_page: "Page", bio_links: "Links" };

const CHOICES = {
  "projects.status": ["live", "built", "info"],
  "projects.device": ["phone", "monitor", "none"],
  "card_items.kind": ["stat", "shipped", "skill", "journey", "link"],
  "bio_links.kind": ["hire", "call", "site", "url"],
  "bio_links.style": ["button", "icon"],
};
const NAMES = {
  photo_url: "Photo", image_url: "Picture", video_url: "Screen recording", cover_url: "Cover picture", cutout_url: "Cut-out photo",
  resume_url: "Résumé file", og_image_url: "Sharing picture", wa_intro: "WhatsApp first message", url: "Link", org: "Organisation",
  desc: "Description", mp: "Online play", mp_modes: "Online modes", id: "ID", lang: "Language", sub: "Small line",
};

export function fieldType(table, key, value) {
  if (CHOICES[`${table}.${key}`]) return "choice";
  if (table === "projects" && key === "categories") return "categories";
  if (typeof value === "boolean" || /^(visible|enabled|hidden)$/.test(key)) return "bool";
  if (typeof value === "number" || key === "sort") return "number";
  if (Array.isArray(value) || /^(tags|platforms|facts)/.test(key)) return "list";
  if (value && typeof value === "object") return "json";
  if (key === "color" || table === "theme_colors" || /^theme_color/.test(key)) return "color";
  if (/(image|photo|cover|cutout)_url$/.test(key)) return "image";
  if (key === "video_url") return "video";
  if (key === "resume_url") return "file";
  if (key === "code" || /^body/.test(key)) return "code";
  if (/^(desc|bio|answer|description|note|text|wa_intro|tagline|greeting)/.test(key) || (typeof value === "string" && value.length > 70)) return "long";
  return "text";
}
export const choicesOf = (table, key) => CHOICES[`${table}.${key}`];

export const label = (key) => {
  const base = key.replace(/_(en|hi)$/, "");
  const s = NAMES[base] || base.replace(/_url$/, " link").replace(/_/g, " ");
  return s.charAt(0).toUpperCase() + s.slice(1);
};

/** Columns to show, with every *_en / *_hi pair as one bilingual field. */
export function fieldsOf(table, rows, hide = []) {
  const keys = Object.keys(rows[0] || {}).filter((k) => !["sort", "created_at", "updated_at", ...hide].includes(k));
  const sample = (k) => rows.map((r) => r[k]).find((v) => v != null);
  return keys.filter((k) => !(k.endsWith("_hi") && keys.includes(k.replace(/_hi$/, "_en"))) && !(k === "hi" && keys.includes("en"))).map((k) => {
    const hi = k === "en" ? "hi" : k.endsWith("_en") ? k.replace(/_en$/, "_hi") : null;
    return { key: k, hi: hi && keys.includes(hi) ? hi : null, type: fieldType(table, k, sample(k)) };
  });
}

export const titleOf = (r) => r.title_en || r.label_en || r.name_en || r.label || r.slug || r.key || (typeof r.id === "string" ? r.id : "Untitled");
