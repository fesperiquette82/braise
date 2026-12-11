// Présélectionne de vrais produits Open Food Facts pour chaque ingrédient emballé des recettes.
// Usage : node tools/build-recipe-products.mjs [clé1,clé2…]   (≈ 6 s par recherche : limite de 10 recherches/min)
// Sans argument, tous les ingrédients sont refaits ; avec une liste, seules ces clés sont mises à jour.
// Écrit data/recipe-products.json, lu par l'application.
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { INGREDIENTS } from "../js/recipes.js";
import { FIELDS } from "../js/off.js";
import { usableProducts, pickProducts } from "../js/pick.js";

const OFF = "https://world.openfoodfacts.org";
const UA = "DouceAssiette/0.3 (application personnelle ; preselection de recettes)";
const FILE = new URL("../data/recipe-products.json", import.meta.url);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function search(tag) {
  const params = new URLSearchParams({
    categories_tags: tag, countries_tags: "en:france", fields: FIELDS, page_size: "60",
    sort_by: "unique_scans_n", lc: "fr",
  });
  for (let attempt = 0; attempt < 8; attempt++) {
    try {
      const res = await fetch(`${OFF}/api/v2/search?${params}`, { headers: { "User-Agent": UA } });
      if (res.ok) return res.json();
      console.warn(`  ${tag}: HTTP ${res.status}, nouvel essai dans 20 s`);
    } catch (e) {
      console.warn(`  ${tag}: ${e.message}, nouvel essai dans 20 s`);
    }
    await sleep(20000);
  }
  throw new Error(`Open Food Facts ne répond pas pour ${tag}`);
}

const only = process.argv[2] ? process.argv[2].split(",") : null;
let out = { ingredients: {} };
if (only) { try { out = JSON.parse(await readFile(FILE, "utf8")); } catch { /* fichier absent : on repart de zéro */ } }
out.generatedAt = new Date().toISOString();

for (const [key, ing] of Object.entries(INGREDIENTS)) {
  if (only && !only.includes(key)) continue;
  let chosen = null;
  for (const tag of ing.tags) {
    const data = await search(tag);
    await sleep(6500);
    const usable = usableProducts(ing, data.products);
    console.log(`${key.padEnd(15)} ${tag.padEnd(40)} ${data.count ?? 0} produits, ${usable.length} exploitables`);
    if (usable.length >= 3) { chosen = { tag, products: usable }; break; }
  }
  if (!chosen) { console.warn(`  ⚠ aucun produit pour ${key}`); out.ingredients[key] = { tag: null, products: [] }; continue; }
  out.ingredients[key] = { tag: chosen.tag, products: pickProducts(chosen.products) };
}

await mkdir(new URL("../data/", import.meta.url), { recursive: true });
await writeFile(FILE, JSON.stringify(out));
const total = Object.values(out.ingredients).reduce((s, i) => s + i.products.length, 0);
console.log(`\n${total} produits enregistrés dans data/recipe-products.json`);
