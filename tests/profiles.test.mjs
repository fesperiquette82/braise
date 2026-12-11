import { test } from "node:test";
import assert from "node:assert/strict";
import { scoreProduct } from "../js/scoring.js";
import { normalizeProfile, profileSummary } from "../js/profiles.js";
import { PRODUCTS as P } from "./fixtures.js";

const EXTRA = {
  yogurt: {
    code: "4000000000001", product_name: "Yaourt nature", categories_tags: ["en:dairies", "en:yogurts"],
    nova_group: 1, additives_tags: [], allergens_tags: ["en:milk"],
    ingredients_text_fr: "Lait entier, ferments lactiques.",
    nutriments: { "energy-kcal_100g": 70, "fat_100g": 3.5, "saturated-fat_100g": 2.3, "sugars_100g": 4.5, "fiber_100g": 0, "salt_100g": 0.12, "calcium_100g": 0.14 },
  },
  candy: {
    code: "4000000000002", product_name: "Bonbons sans sucres", categories_tags: ["en:confectioneries"],
    nova_group: 4, additives_tags: ["en:e965", "en:e420"], ingredients_text_fr: "Édulcorants : maltitol, sorbitol, arômes.",
    nutriments: { "energy-kcal_100g": 230, "fat_100g": 0, "saturated-fat_100g": 0, "sugars_100g": 0.5, "fiber_100g": 0, "salt_100g": 0 },
  },
  sardines: {
    code: "4000000000003", product_name: "Sardines à l'huile d'olive", categories_tags: ["en:seafood", "en:canned-fishes", "en:sardines"],
    nova_group: 3, additives_tags: [], allergens_tags: ["en:fish"],
    ingredients_text_fr: "Sardines 75%, huile d'olive vierge extra 24%, sel.",
    nutriments: { "energy-kcal_100g": 220, "fat_100g": 15, "saturated-fat_100g": 3, "sugars_100g": 0, "fiber_100g": 0, "salt_100g": 0.8, "omega-3-fat_100g": 2.5 },
  },
  soyDessert: {
    code: "4000000000004", product_name: "Dessert soja vanille", categories_tags: ["en:desserts"],
    nova_group: 4, additives_tags: ["en:e407"], allergens_tags: ["en:soybeans"],
    ingredients_text_fr: "Eau, graines de soja décortiquées 8%, sucre, maltodextrine, épaississant : carraghénanes.",
    nutriments: { "energy-kcal_100g": 85, "fat_100g": 2, "saturated-fat_100g": 0.4, "sugars_100g": 9, "fiber_100g": 0.6, "salt_100g": 0.1 },
  },
};

const s = (p, prof) => scoreProduct(p, prof);
const ids = (p, prof) => s(p, prof).factors.map((f) => f.id);
const MICI = { mici: true };
const FLARE = { mici: true, flare: true };

test("sans profil, le score général ne change pas", () => {
  assert.equal(s(P.oats).score, s(P.oats, {}).score);
  assert.equal(s(P.oats).score, s(P.oats, normalizeProfile({})).score);
});

test("MICI en poussée : les fibres deviennent pénalisantes", () => {
  const normal = s(P.oats, MICI).score;
  const flare = s(P.oats, FLARE);
  assert.ok(flare.score < normal - 20, `avoine ${normal} → ${flare.score}`);
  assert.ok(flare.factors.some((f) => f.id === "flare-fiber"));
  assert.ok(!flare.factors.some((f) => f.id === "fiber"));
  assert.ok(flare.factors.some((f) => f.id === "flare-whole-grain"));
  assert.ok(s(P.lentils, FLARE).score < s(P.lentils, MICI).score);
});

test("MICI en poussée : polyols pénalisés", () => {
  assert.ok(ids(EXTRA.candy, FLARE).includes("flare-polyols"));
  assert.ok(!ids(EXTRA.candy, MICI).includes("flare-polyols"));
});

test("MICI : additifs IOIBD et maltodextrine renforcés", () => {
  const f = ids(EXTRA.soyDessert, MICI);
  assert.ok(f.includes("mici-additives"));
  assert.ok(f.includes("mici-maltodextrin"));
  assert.ok(s(EXTRA.soyDessert, MICI).score < s(EXTRA.soyDessert).score);
  assert.ok(ids(P.ham, MICI).includes("mici-meat"));
});

test("intolérance au lactose : seulement si l'option est cochée", () => {
  assert.ok(ids(EXTRA.yogurt, { mici: true, lactose: true }).includes("lactose"));
  assert.ok(!ids(EXTRA.yogurt, MICI).includes("lactose"));
});

test("polyarthrite : bonus poissons gras et oméga-3, pénalité sodas", () => {
  const ra = s(EXTRA.sardines, { ra: true });
  assert.ok(ra.score > s(EXTRA.sardines).score);
  assert.ok(ra.factors.some((f) => f.id === "ra-fish"));
  assert.ok(ra.factors.some((f) => f.id === "ra-omega3"));
  assert.ok(ids(P.soda, { ra: true }).includes("ra-soda"));
});

test("thyroïde : alertes sans effet sur le score", () => {
  const t = s(EXTRA.soyDessert, { thyroid: true });
  assert.equal(t.score, s(EXTRA.soyDessert).score);
  assert.ok(t.factors.some((f) => f.id === "thy-soy" && f.kind === "info"));
  assert.ok(ids(EXTRA.yogurt, { thyroid: true }).includes("thy-calcium"));
});

test("thyroïde + régime pauvre en iode : laitages, poisson et carraghénanes pénalisés", () => {
  const prof = { thyroid: true, lowIodine: true };
  assert.ok(ids(EXTRA.yogurt, prof).includes("iod-dairy"));
  assert.ok(ids(EXTRA.sardines, prof).includes("iod-seafood"));
  assert.ok(ids(EXTRA.soyDessert, prof).includes("iod-seaweed"));
  assert.ok(s(EXTRA.yogurt, prof).score < s(EXTRA.yogurt, { thyroid: true }).score);
});

test("profils cumulés et résumé", () => {
  const p = normalizeProfile({ mici: true, flare: true, ra: true, thyroid: true });
  assert.equal(profileSummary(p), "MICI en poussée · Polyarthrite · Thyroïde");
  assert.equal(normalizeProfile({ flare: true }).flare, false); // poussée sans MICI ignorée
  const r = s(EXTRA.sardines, p);
  assert.ok(r.score >= 0 && r.score <= 100);
});
