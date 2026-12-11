// Accès à l'API publique Open Food Facts (https://openfoodfacts.github.io/openfoodfacts-server/api/).
// Limites : 15 lectures produit / min et 10 recherches / min par utilisateur.

export const OFF_BASE = "https://world.openfoodfacts.org";

export const FIELDS = [
  "code", "product_name", "product_name_fr", "generic_name_fr", "brands", "quantity",
  "image_front_small_url", "image_front_url", "categories_tags", "categories_hierarchy",
  "nova_group", "additives_tags", "ingredients_analysis_tags", "ingredients_text",
  "ingredients_text_fr", "ingredients_text_en", "nutriments", "nutriscore_grade", "url", "allergens_tags", "labels_tags",
].join(",");

const CACHE_KEY = "braise.offcache.v2";
const CACHE_MAX = 300;

function readCache() {
  try { return JSON.parse(localStorage.getItem(CACHE_KEY)) || {}; } catch { return {}; }
}
function writeCache(c) {
  const keys = Object.keys(c);
  if (keys.length > CACHE_MAX) {
    keys.sort((a, b) => (c[a].t || 0) - (c[b].t || 0));
    for (const k of keys.slice(0, keys.length - CACHE_MAX)) delete c[k];
  }
  try { localStorage.setItem(CACHE_KEY, JSON.stringify(c)); } catch { /* quota */ }
}

export class OffError extends Error {
  constructor(kind, message) { super(message); this.kind = kind; }
}

async function getJson(url) {
  let res;
  try {
    res = await fetch(url, { headers: { Accept: "application/json" } });
  } catch {
    throw new OffError("network", "Pas de connexion à Open Food Facts.");
  }
  if (res.status === 429 || res.status === 503) {
    throw new OffError("rate", "Open Food Facts limite le nombre de requêtes : réessayez dans une minute.");
  }
  if (res.status === 404) return { status: 0 };
  if (!res.ok) throw new OffError("http", `Open Food Facts a répondu ${res.status}.`);
  return res.json();
}

export function cleanBarcode(raw) {
  return String(raw || "").replace(/\D/g, "");
}

export function productName(p) {
  return p.product_name_fr || p.product_name || p.generic_name_fr || `Produit ${p.code}`;
}

/** Récupère un produit par code-barres. Renvoie null s'il est inconnu. */
export async function fetchProduct(rawCode, { useCache = true } = {}) {
  const code = cleanBarcode(rawCode);
  if (code.length < 6) throw new OffError("invalid", "Code-barres invalide.");
  const cache = readCache();
  const hit = cache["p:" + code];
  if (useCache && hit && Date.now() - hit.t < 7 * 864e5) return hit.v;

  const data = await getJson(`${OFF_BASE}/api/v2/product/${code}.json?lc=fr&fields=${FIELDS}`);
  if (!data || data.status === 0 || !data.product) return null;
  const product = { ...data.product, code: data.product.code || code };
  cache["p:" + code] = { t: Date.now(), v: product };
  writeCache(cache);
  return product;
}

/** Catégorie la plus précise d'un produit (dernière de la hiérarchie). */
export function mostSpecificCategory(p) {
  const cats = (p.categories_hierarchy && p.categories_hierarchy.length
    ? p.categories_hierarchy : p.categories_tags) || [];
  const en = cats.filter((c) => c.startsWith("en:"));
  return en.length ? en[en.length - 1] : null;
}

/** Produits de la même catégorie, vendus en France, les plus scannés. */
export async function searchCategory(category, { pageSize = 40, useCache = true } = {}) {
  const cache = readCache();
  const key = "s:" + category;
  const hit = cache[key];
  if (useCache && hit && Date.now() - hit.t < 864e5) return hit.v;
  const params = new URLSearchParams({
    categories_tags: category,
    countries_tags: "en:france",
    fields: FIELDS,
    page_size: String(pageSize),
    sort_by: "unique_scans_n",
    lc: "fr",
  });
  const data = await getJson(`${OFF_BASE}/api/v2/search?${params}`);
  const products = (data && data.products) || [];
  if (useCache) { cache[key] = { t: Date.now(), v: products }; writeCache(cache); }
  return products;
}
