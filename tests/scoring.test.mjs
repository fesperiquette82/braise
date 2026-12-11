import { test } from "node:test";
import assert from "node:assert/strict";
import { scoreProduct, scoreBasket, normalizeText } from "../js/scoring.js";
import { PRODUCTS as P } from "./fixtures.js";

const s = (p) => scoreProduct(p);
const ids = (p) => s(p).factors.map((f) => f.id);

test("les aliments bruts riches en fibres ont une charge faible", () => {
  assert.ok(s(P.lentils).score >= 75, `lentilles: ${s(P.lentils).score}`);
  assert.ok(s(P.oats).score >= 75, `avoine: ${s(P.oats).score}`);
  assert.equal(s(P.lentils).grade.id, "low");
});

test("les produits ultra-transformés sucrés ont une charge très élevée", () => {
  assert.ok(s(P.spread).score < 25, `pâte à tartiner: ${s(P.spread).score}`);
  assert.ok(s(P.biscuits).score < 25, `biscuits: ${s(P.biscuits).score}`);
});

test("le score reste entre 0 et 100", () => {
  for (const p of Object.values(P)) {
    const r = s(p);
    if (r.score !== null) assert.ok(r.score >= 0 && r.score <= 100);
  }
});

test("classement relatif cohérent", () => {
  assert.ok(s(P.lentils).score > s(P.oliveOil).score);
  assert.ok(s(P.oliveOil).score > s(P.ham).score);
  assert.ok(s(P.ham).score > s(P.biscuits).score);
});

test("jambon : nitrites, viande transformée, pas de double comptage viande rouge", () => {
  const f = ids(P.ham);
  assert.ok(f.includes("add-e249"));
  assert.ok(f.includes("processed-meat"));
  assert.ok(!f.includes("red-meat"));
});

test("huile d'olive : pénalité graisses saturées réduite et bonus huile d'olive", () => {
  const r = s(P.oliveOil);
  const sat = r.factors.find((x) => x.id === "satfat");
  assert.ok(sat.delta > -14 && sat.delta <= -7);
  assert.ok(r.factors.some((x) => x.id === "olive-oil"));
});

test("boissons : sucre évalué au seuil boisson et pénalité boisson sucrée", () => {
  const r = s(P.soda);
  assert.ok(r.factors.some((x) => x.id === "sugary-drink"));
  const sug = r.factors.find((x) => x.id === "sugars");
  assert.equal(sug.delta, -14); // 10,6 g/100 ml ≥ seuil haut boisson (10 g)
});

test("soda zéro : édulcorants détectés", () => {
  assert.ok(s(P.diet).factors.some((x) => x.id === "add-e950"));
  assert.ok(!s(P.diet).factors.some((x) => x.id === "sugary-drink"));
});

test("biscuits : additifs plafonnés, trans comptés une seule fois", () => {
  const r = s(P.biscuits);
  const add = r.factors.filter((x) => x.id.startsWith("add-")).reduce((a, x) => a + x.delta, 0);
  assert.ok(add >= -18, `additifs: ${add}`);
  assert.equal(r.factors.filter((x) => x.id === "trans").length, 1);
  assert.ok(r.factors.some((x) => x.id === "refined-flour"));
  assert.ok(r.factors.some((x) => x.id === "syrups"));
});

test("« non hydrogénées » n'est pas compté comme huile hydrogénée", () => {
  assert.ok(!ids(P.hydroNegated).includes("trans"));
  assert.ok(ids(P.hydroNegated).includes("omega3-oils") === false); // « huiles végétales (colza…) » ≠ « huile de colza »
});

test("lécithine de soja ne compte pas comme légumineuse", () => {
  assert.ok(!ids(P.spread).includes("legumes"));
  assert.ok(ids(P.spread).includes("palm"));
  assert.ok(ids(P.spread).includes("nuts-seeds"));
});

test("produit sans données : pas de score", () => {
  const r = s(P.empty);
  assert.equal(r.score, null);
  assert.equal(r.confidence, "none");
});

test("normalisation du texte", () => {
  assert.equal(normalizeText("Bœuf HACHÉ"), "boeuf hache");
});

test("score du panier pondéré par la quantité", () => {
  const items = [P.lentils, P.spread].map((p, i) => {
    const r = s(p);
    return { code: p.code, name: p.product_name, qty: i === 0 ? 3 : 1, score: r.score, factors: r.factors };
  });
  const b = scoreBasket(items);
  const expected = Math.round((items[0].score * 3 + items[1].score) / 4);
  assert.equal(b.score, expected);
  assert.equal(b.worst[0].code, P.spread.code);
  assert.ok(b.topFactors.length > 0);
});

test("panier vide", () => {
  assert.equal(scoreBasket([]).score, null);
});
