// IA de Douce Assiette : le routeur commun ia-routeur (vendor/ia-routeur.mjs), avec les clés
// et le mode gardés sur le téléphone. Modes et règles de bascule : voir le README d'ia-routeur.
import { creerRouteurIA, MODES, LIBELLES, MODELES } from "../vendor/ia-routeur.mjs";

export { MODELES };
export const PROVIDER_LABELS = LIBELLES;
export const AI_MODES = Object.fromEntries(Object.entries(MODES).map(([id, m]) => [id, { label: m.libelle, hint: m.aide, providers: m.fournisseurs }]));

const store = (k) => ({
  get: () => localStorage.getItem(k) || "",
  set: (v) => localStorage.setItem(k, v.trim()),
  clear: () => localStorage.removeItem(k),
});
export const aiKeys = { claude: store("douce.claudeKey.v1"), gemini: store("douce.geminiKey.v1") };
export const aiMode = {
  get: () => (MODES[localStorage.getItem("douce.aiMode.v1")] ? localStorage.getItem("douce.aiMode.v1") : "AUTO"),
  set: (m) => localStorage.setItem("douce.aiMode.v1", m),
};

/** Fournisseurs à essayer, dans l'ordre, parmi ceux qui ont une clé. */
export function providersFor(mode = aiMode.get()) {
  return MODES[mode].fournisseurs.filter((p) => Boolean(aiKeys[p].get()));
}
export const hasAnyAi = () => providersFor().length > 0;

export function createRouter(mode, fournisseurs) {
  return creerRouteurIA({
    cles: { gemini: aiKeys.gemini.get, claude: aiKeys.claude.get },
    mode: mode ?? aiMode.get,
    navigateur: true,
    charger: { gemini: () => import("../vendor/google-genai.mjs"), claude: () => import("../vendor/anthropic-sdk.mjs") },
    ...(fournisseurs ? { fournisseurs } : {}),
  });
}

/**
 * Pose la question et fait défiler la réponse.
 * turns : [{ role: "user" | "assistant", text, raw? }].
 * Renvoie { text, provider, refused, truncated, raw, skipped }. En cas d'échec : une ErreurIA au message en français.
 */
export async function askAI({ system, turns, onText, onReset, signal, mode, fournisseurs }) {
  const r = await createRouter(mode, fournisseurs).demander({
    consignes: system,
    tours: turns.map((t) => ({ role: t.role, texte: t.text, brut: t.raw })),
    flux: onText,
    surReprise: onReset,
    annulation: signal,
  });
  return { text: r.texte, provider: r.fournisseur, refused: r.refuse, truncated: r.tronque, raw: r.brut, skipped: r.passes.map((p) => p.message) };
}
