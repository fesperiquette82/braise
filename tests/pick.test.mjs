import { test } from "node:test";
import assert from "node:assert/strict";
import { usableProducts, pickProducts } from "../js/pick.js";
import { INGREDIENTS, RECIPES, MEALS } from "../js/recipes.js";

const base = { nutriments: { "energy-kcal_100g": 380, "fat_100g": 3, "saturated-fat_100g": 0.5, "sugars_100g": 1, "fiber_100g": 4, "salt_100g": 0.3 }, ingredients_text_fr: "Riz.", nova_group: 3 };

test("les filtres de nom écartent les produits hors sujet", () => {
  const products = [
    { ...base, code: "1", product_name: "Galettes de riz soufflé nature" },
    { ...base, code: "2", product_name: "Galettes de riz au chocolat au lait" },
    { ...base, code: "3", product_name: "Mouchoirs en papier" },
    { ...base, code: "4", product_name: "Galettes de riz", ingredients_text_fr: "" },
  ];
  assert.deepEqual(usableProducts(INGREDIENTS.riceCakes, products).map((p) => p.code), ["1"]);
});

test("la sélection garde des produits allégés avec nom, marque et code", () => {
  const products = Array.from({ length: 8 }, (_, i) => ({ ...base, code: String(100 + i), product_name: `Galettes ${i}`, brands: "A, B",
    nutriments: { ...base.nutriments, "salt_100g": i / 4 } }));
  const picked = pickProducts(products, { mici: true });
  assert.ok(picked.length >= 4 && picked.length <= 8);
  assert.equal(picked[0].brand, "A");
  assert.ok(picked.every((p) => p.code && p.name && p.nutriments));
  assert.ok(picked.some((p) => p.code === "100"), "le moins salé est retenu");
});

test("chaque recette a un type de repas connu et des ingrédients définis", () => {
  const meals = new Set(MEALS.map(([m]) => m));
  for (const r of RECIPES) {
    assert.ok(r.meals.length && r.meals.every((m) => meals.has(m)), r.id);
    for (const i of r.items) if (i.key) assert.ok(INGREDIENTS[i.key], `${r.id} : ${i.key}`);
  }
  for (const m of meals) assert.ok(RECIPES.filter((r) => r.meals.includes(m)).length >= 4, m);
});
