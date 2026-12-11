// Sélection des produits d'un ingrédient de recette, partagée entre l'outil de présélection
// (tools/build-recipe-products.mjs) et la mise à jour en direct dans l'application.
import { productName } from "./off.js";
import { scoreProduct, normalizeText } from "./scoring.js";
import { slimProduct } from "./store.js";

// Profils pour lesquels on garde toujours quelques produits bien notés.
export const PICK_PROFILES = {
  general: undefined,
  flare: { mici: true, flare: true },
  ra: { ra: true },
  lowIodine: { thyroid: true, lowIodine: true },
};

/** Produits exploitables et correspondant bien à l'ingrédient (filtres sur le nom). */
export function usableProducts(ing, products) {
  return (products || []).filter((p) => {
    if (!p.code || productName(p) === `Produit ${p.code}`) return false;
    if (!(p.nutriments && Object.keys(p.nutriments).length) || !(p.ingredients_text_fr || p.ingredients_text)) return false;
    const name = normalizeText(productName(p));
    if (ing.excludeIngredients && ing.excludeIngredients.test(normalizeText(p.ingredients_text_fr || p.ingredients_text || ""))) return false;
    return (!ing.name || ing.name.test(name)) && (!ing.exclude || !ing.exclude.test(name));
  });
}

/** Version allégée d'un produit, telle que stockée pour les recettes. */
export function toRecipeProduct(p) {
  return {
    ...slimProduct(p),
    name: productName(p).replace(/\\'/g, "'"),
    brand: (p.brands || "").split(",")[0].trim(),
    quantity: p.quantity || "",
    image: p.image_front_small_url || p.image || "",
  };
}

/** Meilleurs produits pour chaque profil (et pour le profil actuel s'il est donné), réunis. */
export function pickProducts(products, currentProfile) {
  const profiles = Object.entries(PICK_PROFILES);
  if (currentProfile) profiles.push(["current", currentProfile]);
  const keep = new Map();
  for (const [pid, prof] of profiles) {
    products
      .map((p) => ({ p, r: scoreProduct(p, prof) }))
      .filter(({ r }) => typeof r.score === "number" && r.confidence !== "low")
      .sort((a, b) => b.r.score - a.r.score)
      .slice(0, pid === "general" || pid === "current" ? 4 : 2)
      .forEach(({ p }) => keep.set(p.code, p));
  }
  return [...keep.values()].map(toRecipeProduct);
}
