import test from "node:test";
import assert from "node:assert/strict";
import { matchRecipes, pairingsFor, checkRecipeText, systemPrompt, words } from "../js/chef.js";
import { parsePantryMarkdown, pantryToMarkdown, cleanItem } from "../js/pantry.js";

test("note Obsidian : cases cochées, listes simples, liens et étiquettes", () => {
  const r = parsePantryMarkdown("---\ntags: x\n---\n# Placard\n- [x] [[Curcuma]] (bocal)\n- [ ] Poivre noir\n* Huile d'olive : 1 L #cuisine\n1. **Cumin**\n- [[Gingembre|gingembre moulu]]\n- curcuma\nTexte libre");
  assert.deepEqual(r.items, ["Curcuma", "Huile d'olive", "Cumin", "Gingembre moulu"]);
  assert.deepEqual(r.missing, ["Poivre noir"]);
});

test("l'export se relit à l'identique", () => {
  const items = ["Curcuma", "Huile d'olive"];
  assert.deepEqual(parsePantryMarkdown(pantryToMarkdown(items)).items, items);
  assert.equal(cleanItem("  sel fin  "), "Sel fin");
});

test("les recettes proches viennent de ce que l'on cite", () => {
  const r = matchRecipes("lentilles corail, carottes, oignon", ["Curcuma", "Poivre noir", "Huile d'olive"]);
  assert.equal(r[0].r.id, "dahl-corail");
  assert.ok(r.every((x) => x.fromMine > 0));
  assert.equal(matchRecipes("", ["Huile d'olive", "Curcuma"]).length, 0, "le placard seul ne suffit pas");
  assert.ok(!words("poivre noir").includes("chocolat"));
  const noChoc = matchRecipes("poivre noir", []);
  assert.ok(!noChoc.some((x) => x.r.id === "noix-chocolat"), "« poivre noir » n'est pas du chocolat noir");
});

test("profil : recettes incompatibles en dernier, filtre par repas", () => {
  const r = matchRecipes("carottes, riz", [], { profile: { lowIodine: true }, limit: 10 });
  const firstBad = r.findIndex((x) => x.issues.length);
  assert.ok(firstBad === -1 || r.slice(firstBad).every((x) => x.issues.length));
  assert.ok(matchRecipes("avoine, noix", [], { meal: "petitDej", limit: 10 }).every((x) => x.r.meals.includes("petitDej")));
});

test("associations avec le placard", () => {
  const p = pairingsFor("épinards, lentilles", ["Citron", "Huile d'olive"]);
  assert.ok(p.present.some((s) => s.id === "fer-vitamine-c"));
  const q = pairingsFor("chou-fleur, curcuma", []);
  assert.ok(q.suggest.some((s) => s.id === "curcuma-poivre"));
});

test("contrôle automatique d'une recette écrite par l'IA", () => {
  const txt = "Saumon, crème fraîche, salade verte crue, sel de Guérande, œuf, sauce soja";
  const labels = (p) => checkRecipeText(txt, p).alerts.map((a) => a.label);
  assert.deepEqual(labels({}), []);
  assert.deepEqual(labels({ lowIodine: true }), ["Sel de mer ou sel iodé", "Laitage", "Œuf", "Poisson ou fruit de mer", "Soja"]);
  assert.ok(labels({ flare: true }).includes("Fibres ou crudités"));
  assert.ok(labels({ lactose: true }).includes("Lactose"));
  assert.deepEqual(checkRecipeText("Riz, poulet, lait de coco, noix de muscade, sel fin non iodé", { lowIodine: true, lactose: true, flare: true }).alerts, []);
  assert.ok(checkRecipeText("un verre de vin blanc", { ra: true }).conflicts.some((c) => c.id === "alcool-methotrexate"));
});

test("les consignes reprennent le profil, le placard et les associations vérifiées", () => {
  const s = systemPrompt({ mici: true, flare: true, lowIodine: true }, ["Curcuma"], "diner");
  assert.match(s, /Poussée de MICI en cours/);
  assert.match(s, /Régime pauvre en iode/);
  assert.match(s, /Son placard : Curcuma/);
  assert.match(s, /Repas visé : Dîner/);
  assert.match(s, /Curcuma \+ poivre noir/);
  assert.match(s, /complément alimentaire/);
  assert.match(systemPrompt({}, []), /Général/);
});

test("relecture santé : faux positifs et manques corrigés", () => {
  const flare = (t) => checkRecipeText(t, { flare: true }).alerts.length;
  assert.equal(flare("Simple mais bon : retirez la peau, une noisette de beurre, son jus"), 0);
  assert.ok(flare("Salade de roquette et quinoa"));
  const iod = (t) => checkRecipeText(t, { lowIodine: true }).alerts.map((a) => a.label);
  assert.deepEqual(iod("2 blancs d'oeufs, crème de coco, beurre de cacahuète"), []);
  assert.ok(iod("gambas et comté").includes("Poisson ou fruit de mer"));
  assert.ok(iod("gambas et comté").includes("Laitage"));
  assert.ok(iod("sel fluoré").includes("Sel de mer ou sel iodé"));
  const s = systemPrompt({ ra: true }, []);
  assert.match(s, /pamplemousse/);
  assert.match(s, /crus ou peu cuits/);
  assert.doesNotMatch(systemPrompt({}, []), /crus ou peu cuits/);
});
