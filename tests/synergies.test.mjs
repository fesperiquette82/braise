import { test } from "node:test";
import assert from "node:assert/strict";
import { analyzeSynergies, SYNERGIES, CONFLICTS, SYNERGY_SOURCES } from "../js/synergies.js";
import { normalizeText } from "../js/scoring.js";

const ids = (list) => list.map((s) => s.id);

test("curcuma avec poivre et huile : association réunie", () => {
  const a = analyzeSynergies(normalizeText("Curcuma, poivre noir, huile d'olive, lentilles corail et citron"));
  assert.ok(ids(a.present).includes("curcuma-poivre"));
  assert.ok(ids(a.present).includes("fer-vitamine-c"));
});

test("curcuma sans poivre : suggestion d'ajouter le poivre", () => {
  const a = analyzeSynergies(normalizeText("Riz au curcuma et huile de colza"));
  const s = a.suggest.find((x) => x.id === "curcuma-poivre");
  assert.ok(s);
  assert.equal(s.missing.length, 1);
  assert.match(s.missing[0].label, /poivre/);
});

test("pas de faux positifs sur des mots proches", () => {
  const a = analyzeSynergies(normalizeText("Courgettes, chocolat sans lait, linguine"));
  assert.deepEqual([...ids(a.present), ...ids(a.suggest)], []);
});

test("thé et lentilles au même repas : conflit signalé ; lévothyroxine selon le profil", () => {
  const text = normalizeText("Tofu et lentilles, thé vert");
  assert.ok(ids(analyzeSynergies(text).conflicts).includes("the-fer"));
  assert.ok(!ids(analyzeSynergies(text).conflicts).includes("levothyrox"));
  assert.ok(ids(analyzeSynergies(text, { thyroid: true }).conflicts).includes("levothyrox"));
});

test("les mises en garde suivent le profil", () => {
  const a = analyzeSynergies(normalizeText("Yaourt nature et compote"), { lactose: true });
  assert.match(a.present.find((x) => x.id === "synbiotique").cautions.join(" "), /lactose/);
});

test("chaque association a une source et un niveau de preuve", () => {
  for (const s of [...SYNERGIES, ...CONFLICTS]) {
    assert.ok(SYNERGY_SOURCES[s.source], s.id);
    assert.ok(["solide", "modérée", "préliminaire"].includes(s.evidence), s.id);
  }
});

test("le lait de coco ou le beurre ne comptent pas comme la bonne graisse de l'association", () => {
  const a = analyzeSynergies(normalizeText("Curry de légumes au curcuma, poivre et lait de coco, beurre"));
  const s = a.suggest.find((x) => x.id === "curcuma-poivre");
  assert.ok(s, "suggestion attendue");
  assert.match(s.missing[0].label, /olive ou de colza/);
});

test("faux positifs signalés par la relecture : aucun déclenchement", () => {
  const ra = { ra: true, thyroid: true };
  const none = (txt, id) => {
    const a = analyzeSynergies(normalizeText(txt), ra);
    assert.ok(![...a.present, ...a.suggest, ...a.conflicts].some((x) => x.id === id), `${id} déclenché par « ${txt} »`);
  };
  none("Salade de lentilles, vinaigre de cidre", "alcool-methotrexate");
  none("Pain à la levure de bière", "alcool-methotrexate");
  none("Boisson sans alcool", "alcool-methotrexate");
  none("Choisissez un chocolat sans lait", "levothyrox");
  none("Boisson végétale sans soja, lécithine de soja", "levothyrox");
  none("Lentilles corail au lait de coco", "calcium-fer");
  none("Lentilles, 1 cuillère à café de cumin, 1 c. à café de sel", "the-fer");
  const a = analyzeSynergies(normalizeText("Curcuma, poivre noir et une noix de beurre"));
  assert.ok(a.suggest.some((x) => x.id === "curcuma-poivre"), "une noix de beurre n'est pas une bonne graisse");
});

test("vrais cas toujours détectés", () => {
  const a = analyzeSynergies(normalizeText("Verre de vin rouge, lentilles, lait demi-écrémé, café"), { ra: true, thyroid: true });
  for (const id of ["alcool-methotrexate", "levothyrox", "calcium-fer", "the-fer"]) assert.ok(a.conflicts.some((x) => x.id === id), id);
});
