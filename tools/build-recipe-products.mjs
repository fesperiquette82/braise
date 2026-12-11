// Présélectionne de vrais produits Open Food Facts pour chaque ingrédient emballé des recettes.
// Usage : node tools/build-recipe-products.mjs   (≈ 6 s par recherche : limite de 10 recherches/min)
// Écrit data/recipe-products.json, lu par l'application.
import { writeFile, mkdir } from "node:fs/promises";
import { INGREDIENTS } from "../js/recipes.js";
import { FIELDS, productName } from "../js/off.js";
import { scoreProduct, normalizeText } from "../js/scoring.js";
import { slimProduct } from "../js/store.js";

const OFF = "https://world.openfoodfacts.org";
const UA = "DouceAssiette/0.3 (application personnelle ; preselection de recettes)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const PROFILES = {
  general: undefined,
  flare: { mici: true, flare: true },
  ra: { ra: true },
  lowIodine: { thyroid: true, lowIodine: true },
};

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

const out = { generatedAt: new Date().toISOString(), ingredients: {} };
for (const [key, ing] of Object.entries(INGREDIENTS)) {
  let chosen = null;
  for (const tag of ing.tags) {
    const data = await search(tag);
    await sleep(6500);
    const usable = (data.products || []).filter((p) => {
      if (!p.code || productName(p) === `Produit ${p.code}`) return false;
      if (!(p.nutriments && Object.keys(p.nutriments).length) || !(p.ingredients_text_fr || p.ingredients_text)) return false;
      const name = normalizeText(productName(p));
      return (!ing.name || ing.name.test(name)) && (!ing.exclude || !ing.exclude.test(name));
    });
    console.log(`${key.padEnd(15)} ${tag.padEnd(40)} ${data.count ?? 0} produits, ${usable.length} exploitables`);
    if (usable.length >= 3) { chosen = { tag, products: usable }; break; }
  }
  if (!chosen) { console.warn(`  ⚠ aucun produit pour ${key}`); out.ingredients[key] = { tag: null, products: [] }; continue; }

  // Meilleurs produits pour chaque profil, puis union.
  const keep = new Map();
  for (const [pid, prof] of Object.entries(PROFILES)) {
    const ranked = chosen.products
      .map((p) => ({ p, r: scoreProduct(p, prof) }))
      .filter(({ r }) => typeof r.score === "number" && r.confidence !== "low")
      .sort((a, b) => b.r.score - a.r.score)
      .slice(0, pid === "general" ? 4 : 2);
    for (const { p } of ranked) keep.set(p.code, p);
  }
  out.ingredients[key] = {
    tag: chosen.tag,
    products: [...keep.values()].map((p) => ({
      ...slimProduct(p),
      name: productName(p).replace(/\\'/g, "'"),
      brand: (p.brands || "").split(",")[0].trim(),
      quantity: p.quantity || "",
      image: p.image_front_small_url || "",
    })),
  };
}

await mkdir(new URL("../data/", import.meta.url), { recursive: true });
await writeFile(new URL("../data/recipe-products.json", import.meta.url), JSON.stringify(out));
const total = Object.values(out.ingredients).reduce((s, i) => s + i.products.length, 0);
console.log(`\n${total} produits enregistrés dans data/recipe-products.json`);
