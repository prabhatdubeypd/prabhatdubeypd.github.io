// Writes the link-preview tags into index.html from the Supabase table `site_meta`.
// Runs automatically before every `npm run build`.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { readyPortrait } from "../src/designs/crew/portrait.js";

const root = process.cwd();

// local builds: read the keys from .env.local (on GitHub they come from secrets)
function loadEnv() {
  for (const f of [".env.local", ".env"]) {
    const p = resolve(root, f);
    if (!existsSync(p)) continue;
    for (const line of readFileSync(p, "utf8").split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z0-9_]+)\s*=\s*(.*?)\s*$/);
      if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, "");
    }
  }
}
loadEnv();

const SB = process.env.VITE_SUPABASE_URL;
const KEY = process.env.VITE_SUPABASE_ANON_KEY;

const FALLBACK = {
  site_url: "https://prabhatdubey.com",
  site_name: "Prabhat Kumar Dubey",
  title_en: "Prabhat Kumar Dubey | Portfolio",
  description_en: "Portfolio of Prabhat Kumar Dubey, Flutter and Android developer. Explore my work and get in touch.",
  og_image_url: "/og-image.png",
  og_image_alt: "Prabhat Kumar Dubey portfolio preview",
  favicon_emoji: "📖",
  theme_color_light: "#f4f4f0",
  theme_color_dark: "#09090b",
  job_title: "Flutter & Android Developer",
};

const esc = (s) =>
  String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

async function get(path) {
  const r = await fetch(`${SB}/rest/v1/${path}`, { headers: { apikey: KEY, Authorization: `Bearer ${KEY}` } });
  if (!r.ok) throw new Error(`${path} -> ${r.status}`);
  return r.json();
}

let m = { ...FALLBACK };
let links = [];
let face = ""; // the portrait on the first screen, when it is known before any code runs
let work = []; let years = []; let roles = []; let likes = [];
try {
  if (SB && KEY) {
    // the same public rows that every visitor sees on the page
    const [rows, items, w, y, books, r, set, me] = await Promise.all([
      get("site_meta?id=eq.1&select=*"),
      get("card_items?kind=eq.link&select=url,visible"),
      get("projects?visible=eq.true&order=sort&select=title_en,desc_en,url,categories").catch(() => []),
      get("timeline?visible=eq.true&order=sort&select=title_en,org,date_range,desc_en").catch(() => []),
      get("categories?select=id,name_en").catch(() => []),
      get("roles?visible=eq.true&order=sort&select=label_en,tagline_en").catch(() => []),
      get("site_settings?id=eq.1&select=design,design_options").catch(() => []),
      get("profile?select=photo_url").catch(() => []),
    ]);
    if (rows[0]) {
      const clean = Object.fromEntries(Object.entries(rows[0]).filter(([, v]) => v !== null && v !== ""));
      m = { ...FALLBACK, ...clean };
    }
    const o = set[0]?.design_options;
    if (set[0]?.design === "crew" && o?.door?.on === false && !o?.week?.on) face = readyPortrait(me[0]?.photo_url)?.[0] || "";
    const fun = books.filter((b) => /hobb|interest|passion|fun|beyond/i.test(`${b.id} ${b.name_en}`)).map((b) => b.id), isHobby = (x) => (x.categories || []).some((c) => fun.includes(c));
    console.log(`[meta] books: ${books.map((b) => `${b.id} = ${b.name_en}`).join(", ")}`);
    work = w.filter((x) => x.title_en && !isHobby(x) && !/pip lab/i.test(x.title_en)).sort((a, b) => ((a.categories || []).join() === "uiux") - ((b.categories || []).join() === "uiux")); likes = w.filter((x) => x.title_en && isHobby(x)); years = y.filter((x) => x.title_en); roles = r.filter((x) => x.label_en);
    links = items.filter((x) => x.visible !== false && x.url).map((x) => x.url);
  } else {
    console.warn("[meta] Supabase keys not found, using the built-in defaults");
  }
} catch (e) {
  console.warn("[meta] could not reach Supabase, using the built-in defaults:", e.message);
}

const site = String(m.site_url).replace(/\/+$/, "");
const abs = (u) => (/^https?:\/\//i.test(u) ? u : `${site}/${String(u).replace(/^\/+/, "")}`);
const img = abs(m.og_image_url);


// Pip Lab is a site of its own on search engines, so it is not named here
const person = {
  "@type": "Person",
  "@id": `${site}/#me`,
  name: m.site_name,
  url: `${site}/`,
  image: img,
  jobTitle: m.job_title,
  description: m.description_en,
  ...(links.length ? { sameAs: links } : {}),
  ...(roles.length ? { knowsAbout: roles.map((x) => x.label_en) } : {}),
};
const facts = {
  "@context": "https://schema.org",
  "@graph": [
    person,
    { "@type": "WebSite", "@id": `${site}/#site`, name: m.site_name, url: `${site}/`, inLanguage: ["en", "hi"], publisher: { "@id": person["@id"] } },
    { "@type": "ProfilePage", url: `${site}/`, name: m.title_en, isPartOf: { "@id": `${site}/#site` }, mainEntity: { "@id": person["@id"] } },
  ],
};
// the page in plain words, for search engines and assistants that do not run scripts
const web = (u) => (/^https?:\/\//i.test(u || "") ? u : "");
const words = `<!-- WORDS:START (generated by scripts/inject-meta.mjs) --><noscript><h1>${esc(m.site_name)}</h1><p>${esc(m.job_title)}. ${esc(m.description_en)}</p>${roles.length ? `<h2>What I do</h2><ul>${roles.map((x) => `<li>${esc(x.label_en)}${x.tagline_en ? `: ${esc(x.tagline_en)}` : ""}</li>`).join("")}</ul>` : ""}${work.length ? `<h2>Projects</h2><ul>${work.map((x) => `<li>${web(x.url) ? `<a href="${esc(web(x.url))}">${esc(x.title_en)}</a>` : esc(x.title_en)}${x.desc_en ? `: ${esc(x.desc_en)}` : ""}</li>`).join("")}</ul>` : ""}${years.length ? `<h2>Experience and studies</h2><ul>${years.map((x) => `<li>${esc([x.title_en, x.org, x.date_range].filter(Boolean).join(", "))}${x.desc_en ? `: ${esc(x.desc_en)}` : ""}</li>`).join("")}</ul>` : ""}${likes.length ? `<h2>Hobbies</h2><p>${likes.map((x) => esc(x.title_en)).join(", ")}</p>` : ""}${links.length ? `<p>${links.map((u) => `<a href="${esc(u)}" rel="me">${esc(new URL(u).hostname.replace(/^www\./, ""))}</a>`).join(", ")}</p>` : ""}</noscript><!-- WORDS:END -->`;

const block = `<!-- META:START (generated by scripts/inject-meta.mjs from the Supabase table site_meta) -->
    <title>${esc(m.title_en)}</title>
    <meta name="description" content="${esc(m.description_en)}" />
    ${m.keywords ? `<meta name="keywords" content="${esc(m.keywords)}" />` : ""}
    <link rel="canonical" href="${site}/" />
        <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png" />
    <link rel="icon" type="image/png" sizes="48x48" href="/favicon-48.png" />
    <link rel="shortcut icon" href="/favicon.ico" />
    <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />
    <meta name="theme-color" content="${esc(m.theme_color_light)}" media="(prefers-color-scheme: light)" />
    <meta name="theme-color" content="${esc(m.theme_color_dark)}" media="(prefers-color-scheme: dark)" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="${esc(m.site_name)}" />
    <meta property="og:title" content="${esc(m.title_en)}" />
    <meta property="og:description" content="${esc(m.description_en)}" />
    <meta property="og:url" content="${site}/" />
    <meta property="og:image" content="${esc(img)}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="${esc(m.og_image_alt)}" />
    <meta property="og:locale" content="en_IN" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${esc(m.title_en)}" />
    <meta name="twitter:description" content="${esc(m.description_en)}" />
    <meta name="twitter:image" content="${esc(img)}" />
    ${m.twitter_site ? `<meta name="twitter:site" content="${esc(m.twitter_site)}" />` : ""}
    <script type="application/ld+json">${JSON.stringify(facts).replace(/</g, "\\u003c")}</script>
    ${face ? `<script>
      // the portrait is asked for together with the code, not after it
      if (location.pathname === "/" && !/[?&](l|links|preview|design|door)\\b/.test(location.search)) document.head.appendChild(Object.assign(document.createElement("link"), { rel: "preload", as: "image", href: "${face}", fetchPriority: "high" }));
    </script>` : ""}
    <!-- META:END -->`;

const file = resolve(root, "index.html");
let html = readFileSync(file, "utf8");
if (!/<!-- META:START/.test(html) || !/<!-- META:END -->/.test(html)) {
  console.error("[meta] index.html has no META:START / META:END markers. Use the index.html from the guide.");
  process.exit(1);
}
html = html.replace(/<!-- META:START[\s\S]*?<!-- META:END -->/, () => block);
html = html.replace(/\s*<!-- WORDS:START[\s\S]*?<!-- WORDS:END -->/, "").replace('<div id="root"></div>', () => `<div id="root"></div>\n    ${words}`);
writeFileSync(file, html);

// robots.txt + sitemap.xml (helps Google find the site)
mkdirSync(resolve(root, "public"), { recursive: true });
writeFileSync(resolve(root, "public/robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${site}/sitemap.xml\n`);
writeFileSync(
  resolve(root, "public/sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${site}/</loc><lastmod>${new Date()
    .toISOString()
    .slice(0, 10)}</lastmod></url></urlset>\n`
);

const flat = (t) => String(t ?? "").replace(/\s+/g, " ").trim();
writeFileSync(resolve(root, "public/llms.txt"), `# ${m.site_name}\n\n> ${m.job_title}. ${flat(m.description_en)}\n\n## Projects\n\n${work.map((x) => `- ${web(x.url) ? `[${flat(x.title_en)}](${web(x.url)})` : flat(x.title_en)}${x.desc_en ? `: ${flat(x.desc_en)}` : ""}`).join("\n")}\n\n## Links\n\n- [Portfolio](${site}/)\n${links.map((u) => `- ${u}`).join("\n")}\n`);

console.log(`[meta] injected: "${m.title_en}" | image: ${img}`);


//Prabhat Dubey