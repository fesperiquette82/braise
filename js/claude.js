// Appel à Claude depuis le navigateur, avec la clé API de la personne (gardée sur le téléphone).
// Le SDK officiel est chargé seulement quand on en a besoin (vendor/anthropic-sdk.mjs, voir tools/build-anthropic-sdk.sh).
const KEY = "douce.claudeKey.v1";
export const MODEL = "claude-opus-5-5";

export const claudeKey = {
  get: () => localStorage.getItem(KEY) || "",
  set: (k) => localStorage.setItem(KEY, k.trim()),
  clear: () => localStorage.removeItem(KEY),
};

let sdk = null;
async function loadSdk() {
  sdk ??= (await import("../vendor/anthropic-sdk.mjs")).default;
  return sdk;
}

/**
 * Envoie la conversation et fait défiler la réponse au fil de l'eau.
 * messages : historique au format de l'API ; renvoie le message final (à remettre tel quel dans l'historique).
 */
export async function askClaude({ apiKey, system, messages, onText, signal }) {
  const Anthropic = await loadSdk();
  const client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true });
  const stream = client.beta.messages.stream({
    model: MODEL,
    max_tokens: 16000,
    thinking: { type: "adaptive" },
    output_config: { effort: "low" },
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system,
    messages,
  }, { signal });
  stream.on("text", (delta) => onText(delta));
  return stream.finalMessage();
}

/** Message d'erreur compréhensible. */
export async function describeError(e) {
  const A = await loadSdk().catch(() => null);
  if (e?.name === "AbortError" || (A && e instanceof A.APIUserAbortError)) return "Réponse interrompue.";
  if (A) {
    if (e instanceof A.AuthenticationError) return "Clé API refusée : vérifiez-la dans « Réglages de l'IA ».";
    if (e instanceof A.PermissionDeniedError) return "Cette clé n'a pas accès au modèle. Vérifiez votre compte sur la console Claude.";
    if (e instanceof A.RateLimitError) return "Trop de demandes d'un coup, ou crédit épuisé. Réessayez dans un moment.";
    if (e instanceof A.APIConnectionError) return "Pas de connexion à Claude. Vérifiez le réseau ; le moteur local reste disponible.";
    if (e instanceof A.APIError && e.status === 400 && /credit/i.test(e.message)) return "Crédit API insuffisant sur votre compte Claude.";
    if (e instanceof A.APIError) return `Claude a renvoyé une erreur (${e.status ?? "?"}). Réessayez plus tard.`;
  }
  return "Erreur inattendue : " + (e?.message || e);
}
