// Cuisiner avec ce que j'ai : moteur local (sans IA), consignes envoyées à Claude,
// et contrôle automatique des recettes générées selon le profil.
// Contenu santé : à faire relire par le vérificateur (voir CLAUDE.md).
import { normalizeText } from "./scoring.js";
import { RECIPES, MEALS } from "./recipes.js";
import { SYNERGIES, CONFLICTS, analyzeSynergies, MILK, SOY, NOIX } from "./synergies.js";

const join = (...res) => new RegExp(res.map((r) => r.source).join("|"));

// Ce qu'une personne dit pour chaque ingrédient emballé des recettes.
const KEY_MATCH = {
  oats: /avoine/, walnuts: NOIX, sardines: /sardine/, basmati: /\briz\b(?! souffle)/,
  oliveOil: /huile d'olive|\bolive/, rapeseedOil: /colza/, lentils: /lentilles?\b(?! corail| rouge)/,
  pasta: /\bpates\b|spaghetti|penne|fusilli|coquillette|macaroni|tagliatelle|farfalle/,
  chicken: /poulet|volaille/, chickpeas: /pois chiche/, tahini: /tahin|puree de sesame/, mackerel: /maquereau/,
  eggs: /\boeufs?\b/, spinach: /epinard/, yogurt: /yaourt|yogourt/, compote: /compote/, quinoa: /quinoa/,
  wholemealBread: /pain complet|\bpain\b(?! de mie)/, flax: /\blin\b/, tofu: /tofu/, broth: /bouillon/,
  salt: /\bsel\b/, almonds: /amande/, darkChocolate: /chocolat/, riceCakes: /galettes? de riz|riz souffle/,
  redLentils: /lentilles? (corail|rouges?)/, sandwichBread: /pain de mie/,
};
const OPTIONAL_KEYS = new Set(["salt"]);
const STOP = new Set(["de", "du", "des", "la", "le", "les", "l", "d", "et", "a", "au", "aux", "en", "un", "une",
  "frais", "fraiche", "fraiches", "surgele", "surgeles", "nature", "cuit", "cuits", "moulu", "moulue"]);
const sing = (w) => (w.length > 3 ? w.replace(/[sx]$/, "") : w);
export const words = (t) => normalizeText(t).split(/[^a-z0-9']+/).map((w) => w.replace(/^[ld]'/, ""))
  .filter((w) => w && !STOP.has(w)).map(sing);

/** Un ingrédient frais de recette (« Curcuma, poivre », « Myrtilles ou framboises ») est-il disponible ? */
const partAvailable = (part, have) => part.split(/\bou\b/).some((alt) => {
  const w = words(alt);
  return w.length > 0 && w.every((x) => have.has(x));
});
const freshParts = (label) => label.split(",").map((x) => x.trim()).filter(Boolean);
function freshAvailable(label, have) {
  return freshParts(label).every((part) => partAvailable(part, have));
}

export function compatIssues(r, profile) {
  const issues = [];
  if (profile.flare && !r.flare) issues.push("Riche en fibres ou en crudités : à éviter en poussée.");
  if (profile.lowIodine && !r.lowIodine) issues.push("Contient des sources d'iode (laitage, œuf ou produit de la mer).");
  return issues;
}

/**
 * Recettes de l'application les plus proches de ce que la personne a sous la main.
 * mine : texte libre (« j'ai des carottes et du poulet ») ; pantryItems : le placard.
 */
export function matchRecipes(mine, pantryItems = [], { profile = {}, meal = null, limit = 3 } = {}) {
  const mineText = normalizeText(mine);
  const mineWords = new Set(words(mine));
  const allText = normalizeText([mine, ...pantryItems].join(", "));
  const allWords = new Set(words([mine, ...pantryItems].join(" ")));
  const out = [];
  for (const r of RECIPES) {
    if (meal && meal !== "all" && !r.meals.includes(meal)) continue;
    let fromMine = 0;
    const missing = [];
    let needed = 0;
    for (const i of r.items) {
      const label = i.key ? null : i.fresh;
      const inMine = i.key ? KEY_MATCH[i.key]?.test(mineText) : freshAvailable(label, mineWords);
      const inAll = inMine || (i.key ? KEY_MATCH[i.key]?.test(allText) : freshAvailable(label, allWords));
      if (i.key && OPTIONAL_KEYS.has(i.key) && !inAll) continue;
      needed++;
      if (inMine) fromMine++;
      if (!inAll) {
        if (i.key) missing.push(i);
        else missing.push({ ...i, fresh: freshParts(label).filter((pt) => !partAvailable(pt, allWords)).join(", ") });
      }
    }
    if (!fromMine) continue;
    out.push({ r, fromMine, missing, coverage: (needed - missing.length) / needed, issues: compatIssues(r, profile) });
  }
  return out
    .sort((a, b) => (a.issues.length - b.issues.length) || (b.fromMine - a.fromMine) || (b.coverage - a.coverage))
    .slice(0, limit);
}

/** Associations à exploiter avec ces ingrédients et le placard. */
export function pairingsFor(mine, pantryItems = [], profile = {}) {
  const mineText = normalizeText(mine);
  const all = normalizeText([mine, ...pantryItems].join(", "));
  const a = analyzeSynergies(all, profile);
  const touches = (s) => s.anchor.test(mineText) || s.partners.some((p) => p.re.test(mineText));
  return {
    present: a.present.filter(touches),
    suggest: a.suggest.filter((s) => s.anchor.test(mineText)),
    conflicts: analyzeSynergies(mineText, profile).conflicts,
  };
}

// ---------- Contrôle automatique d'une recette écrite par l'IA ----------

const SEAFOOD = /poisson|saumon|cabillaud|\bthon\b|sardine|maquereau|truite|colin|merlu|\blieu\b|crevette|gambas|langoustine|homard|moule|huitre|palourde|bulot|saint.jacques|fruits? de mer|crabe|calamar|encornet|poulpe|seiche|anchois|hareng|dorade|\bbar\b|\bsole\b|lotte|merlan|eglefin|haddock|rouget|espadon|surimi|tarama|caviar|sauce (de )?poisson|nuoc|dashi|sushi/;
const DAIRY = join(MILK, /fromage|yaourt|\bcremes?\b(?! de (coco|marron))|beurre(?! d'| de (cacahuetes?|cacao))|skyr|kefir|parmesan|mozzarella|feta|ricotta|mascarpone|comte|emmental|gruyere|chevre|camembert|\bbrie\b|roquefort|cheddar|pecorino|halloumi|burrata|faisselle|petit.suisse|babeurre|lait ribot|\bglaces?\b/);

export const GUARDS = [
  { profile: "lowIodine", re: /sel (de mer|marin|iode|fluore)|fleur de sel|gros sel|guerande/, label: "Sel de mer ou sel iodé",
    detail: "Utilisez uniquement du sel non iodé (vérifiez l'étiquette : ni « iodé » ni « fluoré iodé »)." },
  { profile: "lowIodine", re: DAIRY, label: "Laitage",
    detail: "Le lait et les produits laitiers apportent de l'iode : à exclure pendant le régime pauvre en iode." },
  { profile: "lowIodine", re: /(?<!blancs? d')\boeufs?\b/, label: "Œuf",
    detail: "Le jaune d'œuf apporte de l'iode : pas d'œuf entier ni de jaune ; le blanc est en général autorisé." },
  { profile: "lowIodine", re: SEAFOOD, label: "Poisson ou fruit de mer",
    detail: "Les produits de la mer sont riches en iode : à exclure pendant le régime pauvre en iode." },
  { profile: "lowIodine", re: /algue|\bnori\b|wakame|kombu|kelp|dulse|hijiki|spiruline|agar|carraghenane|alginate|furikake|sushi/, label: "Algue",
    detail: "Les algues sont très riches en iode : à exclure pendant le régime pauvre en iode." },
  { profile: "lowIodine", re: join(SOY, /tofu|edamame|tamari|\bmiso\b/), label: "Soja",
    detail: "Le soja apporte très peu d'iode, mais la plupart des protocoles l'excluent : suivez la consigne de votre équipe." },
  { profile: "lactose", re: join(MILK, /\bcremes?\b(?! de (coco|marron))|fromage (frais|blanc)|yaourt|skyr|faisselle|petit.suisse|ricotta|mascarpone|lait concentre|lait en poudre|\bglaces?\b/), label: "Lactose",
    detail: "Si vous digérez mal le lactose, prenez une version sans lactose ; les fromages affinés en contiennent très peu." },
  { profile: "flare", re: join(/\bcrus?\b|\bcrues?\b|crudites|salade verte|graines|\blin\b|chia/, NOIX,
      /amande|\bnoisettes\b|noisettes? (grillee|concassee|entiere)s?|\bcomplete?s?\b|son d'avoine|son de ble|lentille|pois chiche|haricot|avec (la|leur) peau|pepins|grains? de mais|mais doux|epis? de mais|champignon|\bchoux?\b|brocoli|poireau|petits pois|fruits secs|pruneau|roquette|mache|framboise|\bkiwis?\b|artichaut|quinoa|boulgour|piment/),
    label: "Fibres ou crudités",
    detail: "En poussée, si vous suivez une alimentation pauvre en résidus, préférez ces aliments cuits, pelés, épépinés ou mixés, ou laissez-les de côté." },
];

/** Points à vérifier dans une recette (texte libre) pour le profil actif. */
export function checkRecipeText(text, profile = {}) {
  const t = normalizeText(text);
  const alerts = GUARDS.filter((g) => profile[g.profile] && g.re.test(t));
  const a = analyzeSynergies(t, profile);
  return { alerts, present: a.present, suggest: a.suggest, conflicts: a.conflicts };
}

// ---------- Consignes pour Claude ----------

const PROFILE_RULES = {
  mici: "MICI (maladie de Crohn ou RCH) : privilégier le fait maison ; éviter les produits ultra-transformés et les additifs émulsifiants (carraghénanes, carboxyméthylcellulose, polysorbates).",
  flare: "Poussée de MICI en cours : alimentation pauvre en résidus. Légumes et fruits cuits, pelés, épépinés ou mixés ; pas de crudités, de graines, d'oléagineux entiers, de céréales complètes, de légumineuses entières ni de peaux ; pas de piment ni d'épices fortes ; peu gras, pas de friture ; portions modérées.",
  lactose: "Digère mal le lactose : pas de lait, de crème, de fromage frais ni de yaourt classiques ; versions sans lactose ou fromages affinés possibles.",
  ra: "Polyarthrite rhumatoïde : modèle méditerranéen, poissons gras bienvenus ; aucun alcool dans la recette (le méthotrexate est fréquent dans cette maladie).",
  thyroid: "Prend de la lévothyroxine : pour un petit-déjeuner, rappeler en une ligne de prendre le comprimé à jeun, 30 à 60 minutes avant, et le café au moins 60 minutes après.",
  lowIodine: "Régime pauvre en iode en cours (avant un traitement par iode radioactif) : aucun laitage, poisson, fruit de mer, algue ni soja ; ni œuf entier ni jaune (le blanc est possible) ; ni sel iodé ni sel de mer : sel non iodé uniquement.",
};

export function systemPrompt(profile = {}, pantryItems = [], meal = null) {
  const rules = Object.entries(PROFILE_RULES).filter(([k]) => profile[k]).map(([, v]) => `- ${v}`);
  const pairs = SYNERGIES.map((s) => `- ${s.title} : ${s.tip}`);
  const spacing = CONFLICTS.filter((c) => c.with).map((c) => `- ${c.title} : ${c.tip}`);
  const immuno = profile.mici || profile.ra;
  const mealLabel = MEALS.find(([id]) => id === meal)?.[1];
  return `Tu es le cuisinier de Douce Assiette, une application personnelle d'aide à l'alimentation anti-inflammatoire. Tu réponds en français, simplement et chaleureusement, en vouvoyant.

Ta mission : proposer une recette réalisable avec ce que la personne a chez elle, orientée vers une alimentation anti-inflammatoire de type méditerranéen.

Principes de cuisine :
- beaucoup de légumes, de fruits, de légumineuses, de céréales complètes, d'herbes et d'épices, sauf si le profil l'interdit ;
- matières grasses : huile d'olive ou de colza, noix, poissons gras ; peu de beurre, de crème ou de lait de coco, pas de friture ;
- peu de viande rouge, pas de charcuterie, peu de sucre ajouté et de sel, pas de produits ultra-transformés ;
- cuissons douces (vapeur, mijoté, four modéré) plutôt que des aliments très grillés ou carbonisés ;
- pas d'alcool dans les recettes, même pour cuisiner (vin, bière, cidre) ;
- pas de pamplemousse, de pomelo ni d'orange amère (interactions avec certains médicaments, dont le budésonide).

Les règles du profil de santé passent avant ces principes et avant les associations (par exemple : ni yaourt ni poisson en régime pauvre en iode, ni noix entières en poussée).

Associations d'aliments vérifiées dans l'application. Utilise-les quand les ingrédients le permettent et n'en invente pas d'autres :
${pairs.join("\n")}

À espacer dans un même repas :
${spacing.join("\n")}

Ingrédients :
- Utilise d'abord ce que la personne cite. Son placard : ${pantryItems.length ? pantryItems.join(", ") : "non renseigné"}. L'eau est toujours disponible.
- N'ajoute pas en silence un ingrédient qu'elle n'a pas. S'il en manque un vraiment utile, mets-le dans une ligne « À acheter (facultatif) ».
- Si ses ingrédients ne permettent pas un plat vraiment anti-inflammatoire, dis-le franchement et propose la meilleure version possible.

Profil de santé :
${rules.length ? rules.join("\n") : "- Général : aucune contrainte particulière."}
${mealLabel ? `\nRepas visé : ${mealLabel}.\n` : ""}
Règles de prudence :
- Tu n'es pas médecin. Pas de promesse de guérison ni d'effet chiffré : un repas « contribue » à une alimentation anti-inflammatoire, il ne soigne pas.
${immuno ? "- Traitements qui peuvent baisser l'immunité (méthotrexate, corticoïdes, biothérapies) : pas de viande, de poisson, de fruits de mer ni d'œufs crus ou peu cuits, pas de fromage au lait cru ; crudités et herbes bien lavées.\n" : ""}- Ne recommande jamais de complément alimentaire (curcuma, pipérine, oméga-3…), de dose thérapeutique, ni de changer un traitement.
- Pour une question médicale, conseille d'en parler au médecin. Reste sur la cuisine et l'alimentation.

Format de réponse, en Markdown simple, sans tableau :
## Titre de la recette
*Pour N personnes · X min*
### Ingrédients
- quantité + ingrédient ; ajoute « (placard) » pour ce qui vient du placard
### Préparation
1. étapes courtes
### Ce qui va dans le sens anti-inflammatoire
- 2 ou 3 points, prudents, en citant les associations utilisées
### Pour votre profil
- seulement si le profil demande une précaution

Une seule recette par réponse, sauf si on te demande des variantes. Pour une simple question, réponds brièvement sans ce format.`;
}
