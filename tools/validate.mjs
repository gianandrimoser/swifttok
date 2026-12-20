// Prüft die Inhaltsdateien von SwiftTok.
// Aufruf: node tools/validate.mjs
// Beendet sich mit Fehlercode 1, wenn etwas nicht stimmt.
import { readFileSync, existsSync } from "node:fs";
import vm from "node:vm";

const errors = [];
const warn = [];
const read = (p) => JSON.parse(readFileSync(p, "utf8"));

// Einstellungen aus config.js lesen
const ctx = { window: {} };
vm.runInNewContext(readFileSync("config.js", "utf8"), ctx);
const CFG = ctx.window.SWIFTTOK_CONFIG;
const SECTIONS = Object.fromEntries(CFG.sections.map((s) => [s.key, s]));

const BLOCKS = ["p", "h", "quote", "list", "facts", "callout", "youtube", "tiktok", "instagram", "image", "gallery"];
const LANGS = ["de", "en", "fr"];

// ---- Feed ----
const index = read("content/feed/index.json");
if (!Array.isArray(index.days)) errors.push("content/feed/index.json: 'days' fehlt");
const days = [...new Set(index.days)].sort();
if (days.length !== index.days.length) warn.push("index.json enthält doppelte Tage");

for (const day of days) {
  const file = `content/feed/${day}.json`;
  if (!existsSync(file)) { errors.push(`${file} fehlt, steht aber in index.json`); continue; }
  let data;
  try { data = read(file); } catch (e) { errors.push(`${file}: kein gültiges JSON (${e.message})`); continue; }
  if (data.date !== day) errors.push(`${file}: 'date' ist ${data.date}, erwartet ${day}`);
  const posts = data.posts || [];
  const ids = new Set();
  const perSection = {};
  const perLang = {};
  posts.forEach((p, i) => {
    const where = `${file} Beitrag ${i + 1} (${p.id || "ohne id"})`;
    if (!p.id) errors.push(`${where}: 'id' fehlt`);
    if (ids.has(p.id)) errors.push(`${where}: 'id' doppelt`);
    ids.add(p.id);
    if (!SECTIONS[p.section]) errors.push(`${where}: unbekannte Rubrik '${p.section}'`);
    if (!LANGS.includes(p.lang)) errors.push(`${where}: Sprache muss de, en oder fr sein`);
    if (!p.title) errors.push(`${where}: 'title' fehlt`);
    if (!p.teaser) warn.push(`${where}: kein 'teaser'`);
    if (!Array.isArray(p.blocks) || !p.blocks.length) errors.push(`${where}: keine 'blocks'`);
    (p.blocks || []).forEach((b, j) => {
      if (!BLOCKS.includes(b.type)) errors.push(`${where}, Block ${j + 1}: unbekannter Typ '${b.type}'`);
      if (b.type === "youtube" && !/^[\w-]{11}$/.test(b.id || "")) errors.push(`${where}, Block ${j + 1}: YouTube-'id' ungültig`);
      if (b.type === "tiktok" && !/^\d{10,25}$/.test(b.id || "")) errors.push(`${where}, Block ${j + 1}: TikTok-'id' muss die Zahlen-ID sein`);
      if (b.type === "instagram" && !/instagram\.com\/(p|reel)\//.test(b.url || "")) errors.push(`${where}, Block ${j + 1}: Instagram-'url' ungültig`);
      if (b.type === "image" && !/^https:\/\//.test(b.src || "")) errors.push(`${where}, Block ${j + 1}: Bild-'src' muss ein https-Link sein`);
      if (b.type === "image" && !b.credit) warn.push(`${where}, Block ${j + 1}: Bild ohne 'credit' (Urheber und Lizenz)`);
      if (b.type === "gallery") {
        if (!Array.isArray(b.images) || b.images.length < 2) errors.push(`${where}, Block ${j + 1}: Galerie braucht mindestens 2 Bilder in 'images'`);
        (b.images || []).forEach((im, k) => {
          if (!/^https:\/\//.test(im.src || "")) errors.push(`${where}, Block ${j + 1}, Bild ${k + 1}: 'src' muss ein https-Link sein`);
          if (!im.credit) warn.push(`${where}, Block ${j + 1}, Bild ${k + 1}: ohne 'credit'`);
        });
      }
      if (b.type === "youtube" && b.end && b.start && b.end <= b.start) errors.push(`${where}, Block ${j + 1}: 'end' muss grösser als 'start' sein`);
      if (["p", "h", "quote", "callout"].includes(b.type) && !b.text) errors.push(`${where}, Block ${j + 1}: 'text' fehlt`);
    });
    if (!Array.isArray(p.sources) || !p.sources.length) errors.push(`${where}: keine Quellen`);
    (p.sources || []).forEach((s) => { if (!/^https:\/\//.test(s.url || "")) errors.push(`${where}: Quelle ohne https-Link`); });
    perSection[p.section] = (perSection[p.section] || 0) + 1;
    perLang[p.lang] = (perLang[p.lang] || 0) + 1;
  });
  for (const s of CFG.sections) {
    if ((perSection[s.key] || 0) !== s.count) warn.push(`${file}: ${s.label} hat ${perSection[s.key] || 0} statt ${s.count} Beiträge`);
  }
  console.log(`✓ ${file}: ${posts.length} Beiträge · Sprachen ${JSON.stringify(perLang)}`);
}

// ---- Rezepte ----
const { recipes = [] } = read("content/recipes/recipes.json");
const rids = new Set();
recipes.forEach((r, i) => {
  const where = `Rezept ${i + 1} (${r.id || "ohne id"})`;
  if (!r.id || !/^[a-z0-9-]+$/.test(r.id)) errors.push(`${where}: 'id' fehlt oder enthält ungültige Zeichen (nur a-z, 0-9, -)`);
  if (rids.has(r.id)) errors.push(`${where}: 'id' doppelt`);
  rids.add(r.id);
  if (!["fleisch", "vegi", "vegan"].includes(r.diet)) errors.push(`${where}: 'diet' muss fleisch, vegi oder vegan sein`);
  if (!r.title || !Array.isArray(r.ingredients) || !Array.isArray(r.steps)) errors.push(`${where}: Titel, Zutaten oder Schritte fehlen`);
  if (r.featured && !/^\d{4}-\d{2}-\d{2}$/.test(r.featured)) errors.push(`${where}: 'featured' muss ein Datum JJJJ-MM-TT sein`);
});
console.log(`✓ Rezepte: ${recipes.length}`);

warn.forEach((w) => console.log("⚠ " + w));
if (errors.length) {
  errors.forEach((e) => console.log("✗ " + e));
  process.exit(1);
}
console.log("Alles in Ordnung.");
