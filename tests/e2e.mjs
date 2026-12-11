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
  ".png": "image/png", ".mjs": "text/javascript", ".webmanifest": "application/manifest+json" };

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
page.on("console", (m) => { if (m.type() === "error" && !/status of 429/.test(m.text())) errors.push(m.text()); }); // 429 : quota Gemini simulé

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

// Cuisiner avec ce que j'ai : moteur local, placard, import Obsidian, puis Claude simulé
await page.evaluate(() => { localStorage.setItem("braise.profile.v1", JSON.stringify({ mici: true, thyroid: true, lowIodine: true })); });
await page.goto(base + "#/recettes");
await page.reload();
await page.waitForSelector(".cook-cta");
await page.click(".cook-cta");
await page.waitForSelector("#cook-input");
assert.match(await page.textContent("#view-cook"), /Moteur local, sans IA/);
await page.click("#panel-pantry summary");
await page.click('[data-add="Curcuma"]');
await page.click('[data-add="Poivre noir"]');
await page.fill("#pantry-input", "huile d'olive, cumin");
await page.click("#pantry-form button");
assert.match(await page.textContent("#panel-pantry summary"), /Mon placard \(4\)/);
await page.click("#panel-pantry details.sub summary");
await page.fill("#pantry-paste", "---\ntags: cuisine\n---\n# Placard\n- [x] [[Gingembre]] (moulu)\n- [ ] Citron\n* Cannelle #epices");
await page.click("#btn-pantry-paste");
await page.waitForSelector(".import-preview");
assert.match(await page.textContent(".import-preview"), /2 articles trouvés · 1 à racheter/);
await page.click("#btn-imp-add");
assert.match(await page.textContent("#panel-pantry summary"), /Mon placard \(6\)/);
await page.fill("#cook-input", "J'ai des lentilles corail, des carottes et du riz");
await page.click('#cook-form button[type="submit"]');
await page.waitForSelector(".bubble.assistant.local");
const local = await page.textContent(".bubble.assistant.local");
assert.match(local, /Dahl de lentilles corail/);
assert.match(local, /Associations à exploiter/);
await shot("12-cuisiner-local");

let claudeBody = null;
await page.route("https://api.anthropic.com/**", (route) => {
  const req = route.request();
  const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "POST, OPTIONS" };
  if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
  claudeBody = JSON.parse(req.postData());
  const text = "## Velouté de carottes au curcuma\n*Pour 2 personnes · 25 min*\n### Ingrédients\n- 4 carottes\n- 1 c. à café de curcuma (placard)\n- 10 cl de crème fraîche\n### Préparation\n1. Cuire les carottes.\n2. Mixer avec la crème.";
  const ev = (type, data) => `event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`;
  const pieces = text.match(/[\s\S]{1,40}/g);
  const body = ev("message_start", { message: { id: "msg_test", type: "message", role: "assistant", model: "claude-opus-5-5", content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 10, output_tokens: 1 } } })
    + ev("content_block_start", { index: 0, content_block: { type: "text", text: "" } })
    + pieces.map((t) => ev("content_block_delta", { index: 0, delta: { type: "text_delta", text: t } })).join("")
    + ev("content_block_stop", { index: 0 })
    + ev("message_delta", { delta: { stop_reason: "end_turn", stop_sequence: null }, usage: { output_tokens: 60 } })
    + ev("message_stop", {});
  return route.fulfill({ status: 200, headers: { ...cors, "content-type": "text/event-stream" }, body });
});
// Gemini (gratuit) d'abord : quota épuisé, puis réponse normale
let geminiMode = "quota";
let geminiBody = null;
await page.route("https://generativelanguage.googleapis.com/**", (route) => {
  const req = route.request();
  const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "POST, OPTIONS" };
  if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
  geminiBody = JSON.parse(req.postData());
  if (geminiMode === "quota") {
    return route.fulfill({ status: 429, headers: { ...cors, "content-type": "application/json" },
      body: JSON.stringify({ error: { code: 429, message: "Resource has been exhausted (e.g. check quota).", status: "RESOURCE_EXHAUSTED" } }) });
  }
  const text = "## Soupe de carottes au gingembre\n*Pour 2 personnes · 30 min*\n### Ingrédients\n- 4 carottes\n- 1 c. à café de gingembre (placard)\n### Préparation\n1. Cuire puis mixer.";
  const chunk = (t, fin) => `data: ${JSON.stringify({ candidates: [{ content: { role: "model", parts: [{ text: t }] }, ...(fin ? { finishReason: "STOP" } : {}) }] })}\r\n\r\n`;
  const pieces = text.match(/[\s\S]{1,40}/g);
  const body = pieces.map((t, i) => chunk(t, i === pieces.length - 1)).join("");
  return route.fulfill({ status: 200, headers: { ...cors, "content-type": "text/event-stream" }, body });
});
await page.click("#panel-ai summary");
assert.equal(await page.isChecked('input[name="ai-mode"][value="AUTO"]'), true);
await page.fill('form.key-form[data-key="gemini"] input', "AIzaTEST00000000000000000000");
await page.click('form.key-form[data-key="gemini"] button');
assert.match(await page.textContent("#view-cook"), /✨ Gemini/);
await page.fill("#cook-input", "Une soupe avec mes carottes ?");
await page.click('#cook-form button[type="submit"]');
await page.waitForSelector(".bubble.assistant.local:last-child", { timeout: 20000 });
assert.match(await page.textContent(".bubble.assistant:last-child"), /Gemini : quota gratuit épuisé/);
assert.equal(geminiBody.contents.at(-1).parts[0].text, "Une soupe avec mes carottes ?");
assert.match(JSON.stringify(geminiBody.systemInstruction ?? geminiBody), /Régime pauvre en iode en cours/);

// Claude en relais
await page.fill('form.key-form[data-key="claude"] input', "sk-ant-test-0000000000");
await page.click('form.key-form[data-key="claude"] button');
assert.match(await page.textContent("#view-cook"), /✨ Gemini puis Claude/);
await page.fill("#cook-input", "Et une soupe avec mes carottes ?");
await page.click('#cook-form button[type="submit"]');
await page.waitForSelector(".bubble.assistant:last-child .checks", { timeout: 20000 });
const ai = await page.textContent(".bubble.assistant:last-child");
assert.match(ai, /Velouté de carottes au curcuma/);
assert.match(ai, /Réponse de Claude \(Gemini : quota gratuit épuisé/);
assert.match(ai, /Laitage/, "la crème doit être signalée en régime pauvre en iode");
assert.match(ai, /Curcuma \+ poivre noir/);
assert.equal(claudeBody.model, "claude-opus-5-5");
assert.equal(claudeBody.fallbacks, "default");
const sys = typeof claudeBody.system === "string" ? claudeBody.system : JSON.stringify(claudeBody.system);
assert.match(sys, /Régime pauvre en iode en cours/);
assert.match(sys, /Gingembre/);
assert.equal(claudeBody.messages.at(-1).content.at(-1).text, "Et une soupe avec mes carottes ?");
await shot("13-cuisiner-claude");

// Gemini disponible : il répond, et reçoit la réponse précédente de Claude dans l'historique
geminiMode = "ok";
await page.fill("#cook-input", "Une variante plus douce ?");
await page.click('#cook-form button[type="submit"]');
await page.waitForSelector(".bubble.assistant:last-child .provider-line", { timeout: 20000 });
const gem = await page.textContent(".bubble.assistant:last-child");
assert.match(gem, /Soupe de carottes au gingembre/);
assert.match(gem, /Réponse de Gemini/);
assert.equal(geminiBody.contents.length, 3);
assert.equal(geminiBody.contents[1].role, "model");
assert.match(geminiBody.contents[1].parts[0].text, /Velouté de carottes/);
await page.click('#panel-ai [data-forget="gemini"]');
await page.click('#panel-ai [data-forget="claude"]');
await page.evaluate(() => localStorage.removeItem("braise.profile.v1"));
await page.reload();

// Historique
await page.goto(base + "#/scan");
assert.ok((await page.$$("#history .item")).length >= 4);

await browser.close();
server.close();
assert.deepEqual(errors, [], "erreurs dans la console : " + errors.join(" | "));
console.log(`e2e ok (${searches} recherche(s) simulée(s))`);
