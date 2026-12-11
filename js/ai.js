// Choix du fournisseur d'IA, comme dans BibinoTag :
//   AUTO   — Gemini d'abord (son offre gratuite ne coûte rien), Claude seulement si Gemini ne peut pas répondre
//            (quota épuisé, surcharge, panne, pas de clé) ;
//   GEMINI — Gemini seul : jamais payant, échoue quand le quota du jour est épuisé ;
//   CLAUDE — Claude seul : payant à l'usage, sans plafond quotidien.
// Les clés restent sur le téléphone. Les SDK officiels sont chargés seulement quand on en a besoin
// (vendor/*.mjs, voir tools/build-ai-sdks.sh).

export const CLAUDE_MODEL = "claude-opus-5-5";
export const GEMINI_MODEL = "gemini-3.6-flash";
export const AI_MODES = {
  AUTO: { label: "Auto", hint: "Gemini (gratuit) d'abord ; Claude prend le relais quand le quota gratuit de Gemini est épuisé.", providers: ["gemini", "claude"] },
  GEMINI: { label: "Gemini uniquement", hint: "Jamais payant ; s'arrête quand le quota gratuit du jour est épuisé.", providers: ["gemini"] },
  CLAUDE: { label: "Claude uniquement", hint: "Payant à l'usage (compte Anthropic), sans plafond quotidien.", providers: ["claude"] },
};
export const PROVIDER_LABELS = { gemini: "Gemini", claude: "Claude" };

const store = (k) => ({
  get: () => localStorage.getItem(k) || "",
  set: (v) => localStorage.setItem(k, v.trim()),
  clear: () => localStorage.removeItem(k),
});
export const aiKeys = { claude: store("douce.claudeKey.v1"), gemini: store("douce.geminiKey.v1") };
export const aiMode = {
  get: () => (AI_MODES[localStorage.getItem("douce.aiMode.v1")] ? localStorage.getItem("douce.aiMode.v1") : "AUTO"),
  set: (m) => localStorage.setItem("douce.aiMode.v1", m),
};

/** Fournisseurs à essayer, dans l'ordre, parmi ceux qui ont une clé. */
export function providersFor(mode = aiMode.get(), has = (p) => Boolean(aiKeys[p].get())) {
  return AI_MODES[mode].providers.filter(has);
}
export const hasAnyAi = () => providersFor().length > 0;

// Les deux fournisseurs échouent de la même façon (statut HTTP sur err.status) :
//   429 : quota épuisé, inutile d'insister, un autre fournisseur peut prendre le relais ;
//   503 (Gemini) / 529 (Claude) : surcharge momentanée, on réessaie une fois ;
//   autre 5xx ou réseau : panne, on passe au suivant ;
//   400, 401, 403… : demande ou clé invalide, un autre fournisseur n'y changerait rien.
const statusOf = (e) => (typeof e?.status === "number" ? e.status : null);
const isAbort = (e) => e?.name === "AbortError" || /abort/i.test(e?.constructor?.name || "");
export const isOverloaded = (e) => [503, 529].includes(statusOf(e));
export function isUnavailable(e) {
  const s = statusOf(e);
  if (s === null) return !isAbort(e) && (e instanceof TypeError || /connection|network|fetch/i.test(e?.message || ""));
  return s === 429 || s >= 500;
}

export function describeError(provider, e) {
  const name = PROVIDER_LABELS[provider];
  const s = statusOf(e);
  if (isAbort(e)) return "Réponse interrompue.";
  if (s === 400 && /api.?key|credential/i.test(e.message || "")) return `${name} : clé invalide.`;
  if (s === 401 || s === 403) return `${name} : clé refusée, vérifiez-la dans « Réglages de l'IA ».`;
  if (s === 429) return provider === "gemini" ? "Gemini : quota gratuit épuisé pour l'instant." : "Claude : trop de demandes ou crédit épuisé.";
  if (s === 400 && /credit/i.test(e.message || "")) return "Claude : crédit API insuffisant.";
  if (isOverloaded(e)) return `${name} : surchargé pour le moment.`;
  if (s !== null) return `${name} : erreur ${s}.`;
  if (isUnavailable(e)) return `${name} : pas de connexion.`;
  return `${name} : ${e?.message || e}`;
}

let anthropicSdk = null;
let geminiSdk = null;

async function streamClaude({ system, turns, onText, signal }) {
  anthropicSdk ??= (await import("../vendor/anthropic-sdk.mjs")).default;
  const client = new anthropicSdk({ apiKey: aiKeys.claude.get(), dangerouslyAllowBrowser: true });
  const stream = client.beta.messages.stream({
    model: CLAUDE_MODEL,
    max_tokens: 16000,
    thinking: { type: "adaptive" },
    output_config: { effort: "low" },
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system,
    // Les réponses de Claude sont renvoyées telles quelles (blocs de réflexion compris).
    messages: turns.map((t) => (t.role === "user" ? { role: "user", content: t.text } : { role: "assistant", content: t.claude || t.text })),
  }, { signal });
  stream.on("text", (d) => onText(d));
  const msg = await stream.finalMessage();
  return { refused: msg.stop_reason === "refusal", truncated: msg.stop_reason === "max_tokens", claude: msg.content };
}

async function streamGemini({ system, turns, onText, signal }) {
  geminiSdk ??= await import("../vendor/google-genai.mjs");
  const ai = new geminiSdk.GoogleGenAI({ apiKey: aiKeys.gemini.get() });
  const stream = await ai.models.generateContentStream({
    model: GEMINI_MODEL,
    contents: turns.map((t) => ({ role: t.role === "user" ? "user" : "model", parts: [{ text: t.text }] })),
    config: { systemInstruction: system, abortSignal: signal },
  });
  let finish = null;
  let blocked = false;
  for await (const chunk of stream) {
    if (chunk.promptFeedback?.blockReason) blocked = true;
    const reason = chunk.candidates?.[0]?.finishReason;
    if (reason) finish = reason;
    const t = chunk.text;
    if (t) onText(t);
  }
  return { refused: blocked || ["SAFETY", "PROHIBITED_CONTENT", "BLOCKLIST", "SPII"].includes(finish), truncated: finish === "MAX_TOKENS" };
}

const STREAMERS = { claude: streamClaude, gemini: streamGemini };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Pose la question au premier fournisseur disponible et fait défiler la réponse.
 * turns : [{ role: "user" | "assistant", text, claude? }]. onReset est appelé quand un fournisseur
 * échoue en cours de route et que le suivant reprend de zéro.
 * Renvoie { text, provider, refused, truncated, claude?, skipped: [messages des fournisseurs passés] }.
 */
export async function askAI({ system, turns, onText, onReset = () => {}, signal, mode = aiMode.get(), streamers = STREAMERS }) {
  const providers = providersFor(mode);
  const skipped = [];
  for (const [i, provider] of providers.entries()) {
    for (let attempt = 1; ; attempt++) {
      let text = "";
      try {
        const r = await streamers[provider]({ system, turns, signal, onText: (d) => { text += d; onText(d); } });
        if (!text.trim() && !r.refused) throw Object.assign(new Error("Réponse vide."), { status: 500 });
        return { ...r, text, provider, skipped };
      } catch (e) {
        if (text) onReset();
        if (isAbort(e) || signal?.aborted) throw e;
        if (attempt === 1 && isOverloaded(e)) { await sleep(1200); continue; }
        const last = i === providers.length - 1;
        if (!last && isUnavailable(e)) { skipped.push(describeError(provider, e)); break; }
        const err = new Error([...skipped, describeError(provider, e)].join(" "));
        err.cause = e;
        throw err;
      }
    }
  }
  throw new Error("Aucune IA configurée.");
}
