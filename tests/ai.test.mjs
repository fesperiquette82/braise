import test from "node:test";
import assert from "node:assert/strict";

const mem = new Map();
globalThis.localStorage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
const { askAI, providersFor, aiKeys, isUnavailable, isOverloaded } = await import("../js/ai.js");

const err = (status) => Object.assign(new Error("HTTP " + status), { status });
const ok = (text) => async ({ onText }) => { onText(text); return { refused: false, truncated: false }; };
const fail = (status) => async () => { throw err(status); };
const turns = [{ role: "user", text: "carottes" }];

test("ordre des fournisseurs selon le mode et les clés", () => {
  mem.clear();
  assert.deepEqual(providersFor("AUTO"), []);
  aiKeys.gemini.set("AIzaTEST");
  assert.deepEqual(providersFor("AUTO"), ["gemini"]);
  aiKeys.claude.set("sk-ant-x");
  assert.deepEqual(providersFor("AUTO"), ["gemini", "claude"]);
  assert.deepEqual(providersFor("CLAUDE"), ["claude"]);
  assert.deepEqual(providersFor("GEMINI"), ["gemini"]);
});

test("Gemini répond : Claude n'est pas appelé", async () => {
  let claudeCalls = 0;
  const r = await askAI({ mode: "AUTO", system: "", turns, onText() {}, streamers: { gemini: ok("recette"), claude: async () => { claudeCalls++; return {}; } } });
  assert.equal(r.provider, "gemini");
  assert.equal(r.text, "recette");
  assert.equal(claudeCalls, 0);
});

test("quota Gemini épuisé (429) : Claude prend le relais", async () => {
  const r = await askAI({ mode: "AUTO", system: "", turns, onText() {}, streamers: { gemini: fail(429), claude: ok("relais") } });
  assert.equal(r.provider, "claude");
  assert.match(r.skipped[0], /quota gratuit/);
});

test("surcharge (503) : un nouvel essai avant de passer au suivant", async () => {
  let n = 0;
  const flaky = async (a) => { if (n++ === 0) throw err(503); return ok("2e essai")(a); };
  const r = await askAI({ mode: "AUTO", system: "", turns, onText() {}, streamers: { gemini: flaky, claude: ok("non") } });
  assert.equal(r.provider, "gemini");
  assert.equal(n, 2);
});

test("clé refusée (401) : pas de relais, message clair", async () => {
  await assert.rejects(
    askAI({ mode: "AUTO", system: "", turns, onText() {}, streamers: { gemini: fail(401), claude: ok("non") } }),
    /Gemini : clé refusée/,
  );
});

test("mode Gemini seul : quota épuisé, échec sans payer", async () => {
  await assert.rejects(askAI({ mode: "GEMINI", system: "", turns, onText() {}, streamers: { gemini: fail(429), claude: ok("non") } }), /quota gratuit/);
});

test("échec en cours de réponse : le texte partiel est effacé avant le relais", async () => {
  let resets = 0;
  const partial = async ({ onText }) => { onText("début"); throw err(500); };
  const r = await askAI({ mode: "AUTO", system: "", turns, onText() {}, onReset: () => resets++, streamers: { gemini: partial, claude: ok("complet") } });
  assert.equal(resets, 1);
  assert.equal(r.text, "complet");
});

test("classement des erreurs", () => {
  assert.ok(isUnavailable(err(429)) && isUnavailable(err(502)) && isUnavailable(new TypeError("Failed to fetch")));
  assert.ok(!isUnavailable(err(400)) && !isUnavailable(err(401)));
  assert.ok(isOverloaded(err(503)) && isOverloaded(err(529)) && !isOverloaded(err(500)));
});
