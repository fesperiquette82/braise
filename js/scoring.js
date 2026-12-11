// Calcul du score Douce Assiette (0 = charge inflammatoire très élevée, 100 = très faible).
// Module pur : aucune dépendance au navigateur, testable avec Node.

import {
  BASE_SCORE, NUTRIENT_RULES, TRANS_FAT_PENALTY, NOVA_RULES, ADDITIVE_RULES,
  ADDITIVES_CAP, INGREDIENT_RULES, INGREDIENTS_PRO_CAP, INGREDIENTS_ANTI_CAP,
  SUGARY_DRINK, GRADES,
} from "./rules.js";
import { applyProfiles } from "./profiles.js";

const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const round1 = (x) => Math.round(x * 10) / 10;

export function normalizeText(s) {
  return (s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/œ/g, "oe")
    .replace(/[’`]/g, "'")
    .replace(/_/g, " ");
}

function num(v) {
  if (v === null || v === undefined || v === "") return null;
  const n = typeof v === "number" ? v : parseFloat(String(v).replace(",", "."));
  return Number.isFinite(n) ? n : null;
}

export function isBeverage(product) {
  const cats = product.categories_tags || [];
  return cats.includes("en:beverages") && !cats.includes("en:plant-based-milk-alternatives");
}

export function ingredientsText(product) {
  return (
    product.ingredients_text_fr ||
    product.ingredients_text ||
    product.ingredients_text_en ||
    ""
  );
}

function linear(x, lo, hi, max) {
  if (hi === lo) return x >= hi ? max : 0;
  return max * clamp((x - lo) / (hi - lo), 0, 1);
}

export function gradeFor(score) {
  if (score === null || score === undefined) return null;
  return GRADES.find((g) => score >= g.min) || GRADES[GRADES.length - 1];
}

/**
 * Calcule le score d'un produit Open Food Facts.
 * Retourne { score, grade, factors[], confidence, missing[] }.
 * Chaque facteur : { kind: "pro"|"anti", label, delta, detail, why, source }.
 */
export function scoreProduct(product, profile) {
  const n = product.nutriments || {};
  const factors = [];
  const missing = [];
  const drink = isBeverage(product);

  // 1. Nutriments
  let nutrientsKnown = 0;
  const fat = num(n["fat_100g"]);
  for (const r of NUTRIENT_RULES) {
    let v = num(n[r.key]);
    if (r.id === "energy" && v === null) {
      const kj = num(n["energy_100g"]);
      if (kj !== null) v = kj / 4.184;
    }
    if (v === null) {
      if (r.id !== "omega3") missing.push(r.label);
      continue;
    }
    nutrientsKnown++;
    const lo = drink && r.loDrink !== undefined ? r.loDrink : r.lo;
    const hi = drink && r.hiDrink !== undefined ? r.hiDrink : r.hi;
    let mag = linear(v, lo, hi, r.max);
    let detail = `${String(round1(v)).replace(".", ",")} ${r.unit} pour 100 ${drink ? "ml" : "g"}`;
    // Graisses majoritairement insaturées (huile d'olive, noix…) : pénalité réduite de moitié.
    if (r.id === "satfat" && fat && fat > 0 && v / fat < 0.2) {
      mag /= 2;
      detail += " (graisses surtout insaturées : pénalité réduite)";
    }
    if (mag < 0.5) continue;
    factors.push({
      kind: r.kind,
      id: r.id,
      label: r.label,
      delta: round1(r.kind === "pro" ? -mag : mag),
      detail,
      why: r.why,
      source: r.source,
    });
  }

  // 2. Ingrédients (texte)
  const rawText = ingredientsText(product);
  const text = normalizeText(rawText)
    .replace(/lecithines? de (soja|tournesol|colza)/g, "lecithine")
    .replace(/noix de (coco|muscade|cajou)/g, "$1");
  const hasIngredients = text.trim().length > 0;
  if (!hasIngredients) missing.push("Liste d'ingrédients");

  // Acides gras trans : valeur nutritionnelle OU huile hydrogénée.
  const trans = num(n["trans-fat_100g"]);
  const hydrogenRule = INGREDIENT_RULES.find((r) => r.id === "hydrogenated");
  const hydrogenated = hasIngredients && hydrogenRule.re.test(text);
  if ((trans !== null && trans > 0.1) || hydrogenated) {
    factors.push({
      kind: "pro",
      id: "trans",
      label: hydrogenated ? "Huile hydrogénée (acides gras trans)" : "Acides gras trans",
      delta: -TRANS_FAT_PENALTY,
      detail: hydrogenated ? "Mentionnée dans les ingrédients" : `${String(round1(trans)).replace(".", ",")} g pour 100 g`,
      why: hydrogenRule.why,
      source: hydrogenRule.source,
    });
  }

  if (hasIngredients) {
    const matched = new Set();
    let pro = 0;
    let anti = 0;
    for (const r of INGREDIENT_RULES) {
      if (r.id === "hydrogenated") continue;
      if (r.unless && matched.has(r.unless)) continue;
      const m = text.match(r.re);
      if (!m) continue;
      matched.add(r.id);
      // Plafonds par sens
      let d = r.delta;
      if (r.kind === "pro") {
        d = Math.max(d, INGREDIENTS_PRO_CAP - pro);
        pro += d;
      } else {
        d = Math.min(d, INGREDIENTS_ANTI_CAP - anti);
        anti += d;
      }
      if (d === 0) continue;
      factors.push({
        kind: r.kind,
        id: r.id,
        label: r.label,
        delta: d,
        detail: `« ${m[0].trim()} » dans les ingrédients`,
        why: r.why,
        source: r.source,
      });
    }
  }

  // Huile de palme signalée par Open Food Facts même sans correspondance texte.
  const analysis = product.ingredients_analysis_tags || [];
  if (analysis.includes("en:palm-oil") && !factors.some((f) => f.id === "palm")) {
    const r = INGREDIENT_RULES.find((x) => x.id === "palm");
    factors.push({ kind: "pro", id: "palm", label: r.label, delta: r.delta,
      detail: "Détectée par Open Food Facts", why: r.why, source: r.source });
  }

  // Boisson sucrée
  const sugars = num(n["sugars_100g"]);
  if (drink && sugars !== null && sugars >= SUGARY_DRINK.minSugars) {
    factors.push({ kind: "pro", id: "sugary-drink", label: SUGARY_DRINK.label,
      delta: SUGARY_DRINK.delta, detail: `${String(round1(sugars)).replace(".", ",")} g de sucres pour 100 ml`,
      why: SUGARY_DRINK.why, source: SUGARY_DRINK.source });
  }

  // 3. Additifs
  const additives = (product.additives_tags || []).map((t) => t.replace(/^en:/, "").toLowerCase());
  let addTotal = 0;
  for (const r of ADDITIVE_RULES) {
    const found = r.codes.filter((c) => additives.includes(c));
    if (!found.length) continue;
    const d = Math.max(r.delta, ADDITIVES_CAP - addTotal);
    addTotal += d;
    if (d === 0) continue;
    factors.push({
      kind: "pro",
      id: "add-" + r.codes[0],
      label: `${r.name} (${found.map((c) => c.toUpperCase()).join(", ")})`,
      delta: d,
      detail: "Additif présent",
      why: r.why,
      source: r.source,
    });
  }

  // 4. Transformation (NOVA)
  const nova = num(product.nova_group);
  if (nova !== null && NOVA_RULES[nova]) {
    const r = NOVA_RULES[nova];
    if (r.delta !== 0) {
      factors.push({
        kind: r.delta > 0 ? "anti" : "pro",
        id: "nova",
        label: r.label,
        delta: r.delta,
        detail: `Groupe NOVA ${nova}`,
        why: r.delta > 0
          ? "Peu ou pas d'additifs ni de procédés industriels."
          : "Les aliments ultra-transformés sont associés à des marqueurs inflammatoires plus élevés.",
        source: "nova",
      });
    }
  } else {
    missing.push("Degré de transformation (NOVA)");
  }

  // Données insuffisantes
  if (nutrientsKnown === 0 && !hasIngredients) {
    return { score: null, grade: null, factors: [], confidence: "none", missing };
  }

  // 5. Profils de santé (MICI, polyarthrite, thyroïde)
  if (profile) {
    const adjusted = applyProfiles(factors, { product, n, text, additives, drink, num }, profile).factors;
    factors.splice(0, factors.length, ...adjusted);
  }

  const total = factors.reduce((s, f) => s + f.delta, 0);
  const score = Math.round(clamp(BASE_SCORE + total, 0, 100));
  factors.sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));

  let confidence = "high";
  if (nutrientsKnown < 3 || !hasIngredients) confidence = "low";
  else if (missing.length > 0) confidence = "medium";

  return { score, grade: gradeFor(score), factors, confidence, missing };
}

/**
 * Score d'un panier : moyenne des scores pondérée par la quantité.
 * items: [{ code, name, qty, score, factors }]
 */
export function scoreBasket(items) {
  const scored = items.filter((i) => typeof i.score === "number");
  const qty = scored.reduce((s, i) => s + (i.qty || 1), 0);
  if (!qty) {
    return { score: null, grade: null, count: items.length, scoredCount: 0,
      distribution: {}, worst: [], topFactors: [] };
  }
  const score = Math.round(scored.reduce((s, i) => s + i.score * (i.qty || 1), 0) / qty);

  const distribution = {};
  for (const i of scored) {
    const g = gradeFor(i.score).id;
    distribution[g] = (distribution[g] || 0) + (i.qty || 1);
  }

  const worst = [...scored].sort((a, b) => a.score - b.score).slice(0, 3);

  // Facteurs pro-inflammatoires les plus fréquents dans le panier
  const counts = new Map();
  for (const i of scored) {
    const seen = new Set();
    for (const f of i.factors || []) {
      if (f.kind !== "pro") continue;
      const key = f.id && f.id.startsWith("add-") ? f.label : f.label.replace(/ \(.*\)$/, "");
      if (seen.has(key)) continue;
      seen.add(key);
      const c = counts.get(key) || { label: key, products: 0, impact: 0 };
      c.products += i.qty || 1;
      c.impact += -f.delta * (i.qty || 1);
      counts.set(key, c);
    }
  }
  const topFactors = [...counts.values()].sort((a, b) => b.impact - a.impact).slice(0, 5);

  return { score, grade: gradeFor(score), count: items.length, scoredCount: scored.length,
    totalQty: qty, distribution, worst, topFactors };
}
