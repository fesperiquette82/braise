// Test de bout en bout : sert l'application, simule Open Food Facts, parcourt les écrans.
// Lancement : node tests/e2e.mjs [dossier-captures]
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import { PRODUCTS } from "./fixtures.js";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const shots = process.argv[2];
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml",
  ".png": "image/png", ".webmanifest": "application/manifest+json" };

const server = createServer(async (req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (p === "/") p = "/index.html";
  try {
    const body = await readFile(join(root, p));
    res.writeHead(200, { "Content-Type": types[extname(p)] || "application/octet-stream" });
    res.end(body);
  } catch { res.writeHead(404); res.end(); }
});
await new Promise((r) => server.listen(0, r));
const base = `http://localhost:${server.address().port}/`;

const byCode = Object.fromEntries(Object.values(PRODUCTS).map((p) => [p.code, p]));
const errors = [];
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: shots ? 2 : 1 });
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });

let searches = 0;
await page.route("https://world.openfoodfacts.org/**", (route) => {
  const url = new URL(route.request().url());
  const m = url.pathname.match(/\/api\/v2\/product\/(\d+)\.json/);
  if (m) {
    const p = byCode[m[1]];
    return route.fulfill({ json: p ? { status: 1, product: p } : { status: 0 }, headers: { "Access-Control-Allow-Origin": "*" } });
  }
  if (url.pathname === "/api/v2/search") {
    searches++;
    const cat = url.searchParams.get("categories_tags");
    const products = Object.values(PRODUCTS).filter((p) => (p.categories_tags || []).includes(cat));
    // Ajoute une alternative mieux notée dans la catégorie des pâtes à tartiner
    if (cat === "en:cocoa-and-hazelnuts-spreads") products.push({
      code: "3000000000099", product_name: "Purée de noisettes complète",
      categories_tags: ["en:spreads", "en:cocoa-and-hazelnuts-spreads"], nova_group: 1, additives_tags: [],
      ingredients_text_fr: "Noisettes.", nutriments: { "energy-kcal_100g": 640, "fat_100g": 60, "saturated-fat_100g": 4.5, "sugars_100g": 4, "fiber_100g": 9, "salt_100g": 0 },
    });
    // Galettes de riz « fraîchement » trouvées, pour tester la mise à jour en direct des recettes
    if (cat === "en:puffed-rice-cakes") for (let i = 1; i <= 3; i++) products.push({
      code: `399900000000${i}`, product_name: `Galettes de riz soufflé test ${i}`, brands: "Marque test",
      categories_tags: ["en:rice-cakes", "en:puffed-rice-cakes"], nova_group: 3, additives_tags: [],
      ingredients_text_fr: "Riz complet 99 %, sel.", nutriments: { "energy-kcal_100g": 380, "fat_100g": 3, "saturated-fat_100g": 0.6, "sugars_100g": 0.5, "fiber_100g": 4, "salt_100g": 0.2 + i / 10 },
    });
    return route.fulfill({ json: { products }, headers: { "Access-Control-Allow-Origin": "*" } });
  }
  return route.fulfill({ status: 404 });
});

const shot = async (name) => { if (shots) await page.screenshot({ path: join(shots, name + ".png"), fullPage: true }); };

await page.goto(base);
await page.waitForSelector("#view-scan:not([hidden])");
await shot("1-scanner");

// Saisie manuelle → fiche produit
for (const code of [PRODUCTS.spread.code]) {
  await page.fill("#manual-code", code);
  await page.click("#manual-form button[type=submit]");
  await page.waitForSelector("#view-product .score-card");
}
const label = await page.textContent("#view-product .grade-label");
assert.match(label, /très élevée/);
await page.click("#btn-add");
await page.click("#btn-alt");
await page.waitForSelector("#alternatives .item");
assert.match(await page.textContent("#alternatives"), /Purée de noisettes/);
await shot("2-produit");

// Ajoute d'autres produits via l'URL
for (const p of [PRODUCTS.lentils, PRODUCTS.ham, PRODUCTS.oats]) {
  await page.goto(base + "#/p/" + p.code);
  await page.waitForSelector(`#view-product .hero >> text=${p.product_name}`);
  await page.click("#btn-add");
}
await page.click("#btn-add"); // avoine x2

// Produit inconnu
await page.goto(base + "#/p/1234567890123");
await page.waitForSelector("text=Produit introuvable");

// Panier
await page.goto(base + "#/panier");
await page.waitForSelector(".basket-summary");
assert.equal(await page.textContent("#basket-badge"), "5");
const items = await page.$$("#basket-items .item");
assert.equal(items.length, 4);
await shot("3-panier");
await page.click('#basket-items [data-code="3000000000003"] button[data-act="dec"]');
assert.equal((await page.$$("#basket-items .item")).length, 3);

// Liste
await page.goto(base + "#/liste");
await page.waitForSelector(".dii li");
assert.equal((await page.textContent(".dii.anti li .dii-name")).trim(), "Curcuma");
assert.match(await page.textContent(".dii.anti li .dii-foods"), /curry/);
await shot("4-liste");
await page.fill("#list-q", "sardines");
assert.match(await page.textContent("#view-list"), /Oméga-3/);
await page.fill("#list-q", "E471");
assert.match(await page.textContent("#view-list"), /Mono- et diglycérides/);
await page.click('#view-list .chip[data-f="anti"]');
await page.fill("#list-q", "");

// Méthode
await page.goto(base + "#/methode");
await page.waitForSelector("text=Comment le score est calculé");

// Profil : MICI en poussée
await page.goto(base + "#/profil");
await page.check('input[data-key="mici"]');
await page.check('input[data-key="flare"]');
await page.check('input[data-key="thyroid"]');
assert.match(await page.textContent("#profile-chip"), /MICI en poussée/);
await shot("5-profil");
await page.goto(base + "#/p/" + PRODUCTS.oats.code);
await page.waitForSelector("#view-product .profile-banner");
assert.match(await page.textContent("#view-product"), /Fibres \(poussée\)/);
await shot("6-produit-poussee");
await page.goto(base + "#/panier");
await page.waitForSelector(".basket-summary");
assert.match(await page.textContent(".basket-summary"), /MICI en poussée/);
await page.goto(base + "#/scan");
await page.waitForSelector("#flare-card:not([hidden])");
await shot("7-scanner-poussee");
await page.uncheck("#flare-card input");
assert.doesNotMatch(await page.textContent("#profile-chip"), /poussée/);

// Recettes (données réelles présélectionnées)
await page.goto(base + "#/recettes");
await page.waitForSelector("#view-recipes .recipe-item");
await page.click('#view-recipes .chip[data-meal="petitDej"]');
assert.match(await page.textContent("#view-recipes"), /Porridge/);
assert.doesNotMatch(await page.textContent("#view-recipes"), /Dahl/);
await page.click('#view-recipes .chip[data-meal="collation"]');
await page.click('#view-recipes .chip[data-f="all"]');
const ideasBefore = await page.textContent("#view-recipes .ideas");
for (let i = 0; i < 5 && (await page.textContent("#view-recipes .ideas")) === ideasBefore; i++) await page.click("#btn-ideas");
assert.notEqual(await page.textContent("#view-recipes .ideas"), ideasBefore);
await shot("8-recettes");
await page.goto(base + "#/r/riz-poulet-courgettes");
await page.waitForSelector("#view-recipe .ing .barcode");
assert.match(await page.textContent("#view-recipe"), /Code-barres \d{8,}/);
await shot("9-recette");
const before = Number(await page.textContent("#basket-badge") || 0);
await page.click("#btn-recipe-basket");
assert.ok(Number(await page.textContent("#basket-badge")) > before);

// Associations d'aliments
await page.goto(base + "#/r/bowl-quinoa");
await page.waitForSelector("#view-recipe .syn");
const syn = await page.textContent("#view-recipe .syns");
assert.match(syn, /Curcuma \+ poivre noir/);
assert.match(syn, /À ajouter/);
await shot("11-associations");
await page.goto(base + "#/liste");
await page.fill("#list-q", "pipérine");
assert.match(await page.textContent("#view-list"), /Curcuma \+ poivre noir/);
await page.fill("#list-q", "");

// Mise à jour en direct des produits d'une recette
await page.goto(base + "#/r/galettes-compote");
await page.waitForSelector("#view-recipe .btn-refresh");
await page.click("#view-recipe .btn-refresh");
await page.waitForSelector("#view-recipe .btn-refresh-stop");
await shot("10-mise-a-jour");
await page.waitForSelector("#view-recipe .btn-refresh", { timeout: 90000 });
assert.match(await page.innerHTML("#view-recipe"), /399900000000\d/);

// Historique
await page.goto(base + "#/scan");
assert.ok((await page.$$("#history .item")).length >= 4);

await browser.close();
server.close();
assert.deepEqual(errors, [], "erreurs dans la console : " + errors.join(" | "));
console.log(`e2e ok (${searches} recherche(s) simulée(s))`);
