// Profils de santé : ils modifient le score général ou ajoutent des alertes.
// Les profils se cumulent. Ce ne sont pas des prescriptions : les régimes en poussée
// ou avant un traitement se décident avec le médecin.

const pubmed = (q) => "https://pubmed.ncbi.nlm.nih.gov/?term=" + encodeURIComponent(q);

export const PROFILE_SOURCES = {
  ioibd: {
    label: "Levine et al., Clin Gastroenterol Hepatol, 2020 — recommandations alimentaires de l'IOIBD pour les MICI",
    url: pubmed("Levine Dietary Guidance From the International Organization for the Study of Inflammatory Bowel Diseases 2020"),
  },
  espen: {
    label: "Bischoff et al., Clinical Nutrition, 2023 — recommandations ESPEN nutrition et MICI",
    url: pubmed("ESPEN guideline on Clinical Nutrition in inflammatory bowel disease 2023"),
  },
  afa: {
    label: "AFA Crohn RCH France — alimentation et MICI",
    url: "https://www.afa.asso.fr/",
  },
  polyols: {
    label: "Polyols : effet laxatif osmotique (mention obligatoire au-delà de 10 % — règlement UE 1169/2011)",
    url: "https://eur-lex.europa.eu/legal-content/FR/TXT/?uri=CELEX:32011R1169",
  },
  acr: {
    label: "England et al., Arthritis Care Res, 2023 — recommandations ACR 2022 (alimentation et polyarthrite)",
    url: pubmed("2022 American College of Rheumatology Guideline for Exercise, Rehabilitation, Diet, and Additional Integrative Interventions for Rheumatoid Arthritis"),
  },
  raOmega3: {
    label: "Méta-analyses : oméga-3 marins et activité de la polyarthrite rhumatoïde",
    url: pubmed("omega-3 fatty acids rheumatoid arthritis meta-analysis"),
  },
  raSoda: {
    label: "Hu et al., Am J Clin Nutr, 2014 — sodas sucrés et risque de polyarthrite",
    url: pubmed("Hu sugar-sweetened soda consumption and risk of developing rheumatoid arthritis 2014"),
  },
  raSalt: {
    label: "Sel et polyarthrite rhumatoïde (études d'association)",
    url: pubmed("sodium intake rheumatoid arthritis risk"),
  },
  levothyrox: {
    label: "Aliments et absorption de la lévothyroxine (revue)",
    url: pubmed("food interference levothyroxine absorption review"),
  },
  mtx: {
    label: "Recommandations sur l'usage du méthotrexate dans les maladies rhumatismales (alcool et foie)",
    url: pubmed("methotrexate rheumatic disorders recommendations alcohol liver 3E initiative"),
  },
  lowIodine: {
    label: "American Thyroid Association — régime pauvre en iode avant iode radioactif",
    url: "https://www.thyroid.org/low-iodine-diet/",
  },
};

// Définition des profils affichés dans « Mon profil ».
export const PROFILES = [
  { id: "mici", label: "MICI (maladie de Crohn, RCH)",
    help: "Renforce les règles sur les additifs ; en poussée, favorise les aliments pauvres en résidus.",
    options: [
      { id: "flare", label: "Je suis en poussée", help: "Pendant une poussée, beaucoup de personnes tolèrent mieux une alimentation pauvre en résidus ; elle n'est vraiment indiquée qu'en cas de sténose avec symptômes d'occlusion. À limiter dans le temps, avec votre gastro-entérologue." },
      { id: "lactose", label: "Je digère mal le lactose", help: "Pénalise les produits laitiers non délactosés." },
    ] },
  { id: "ra", label: "Polyarthrite rhumatoïde",
    help: "Favorise le modèle méditerranéen (poissons gras, huile d'olive) ; pénalise sodas sucrés et sel." },
  { id: "thyroid", label: "Lévothyroxine (thyroïde opérée ou hypothyroïdie)",
    help: "Alertes sur les aliments qui gênent l'absorption du Levothyrox. N'influe pas sur le score.",
    options: [
      { id: "lowIodine", label: "Régime pauvre en iode en cours", help: "Avant un traitement par iode radioactif : pénalise fortement les sources d'iode." },
    ] },
];

export const DEFAULT_PROFILE = { mici: false, flare: false, lactose: false, ra: false, thyroid: false, lowIodine: false };

export function normalizeProfile(p) {
  const out = { ...DEFAULT_PROFILE, ...(p || {}) };
  if (!out.mici) { out.flare = false; out.lactose = false; }
  if (!out.thyroid) out.lowIodine = false;
  return out;
}

export function profileSummary(p) {
  const parts = [];
  if (p.mici) parts.push(p.flare ? "MICI en poussée" : "MICI");
  if (p.ra) parts.push("Polyarthrite");
  if (p.thyroid) parts.push(p.lowIodine ? "Thyroïde · pauvre en iode" : "Thyroïde");
  return parts.length ? parts.join(" · ") : "Général";
}

export const isGeneral = (p) => !p.mici && !p.ra && !p.thyroid;

// ---------------------------------------------------------------------------

const f = (kind, id, label, delta, detail, why, source) => ({ kind, id, label, delta, detail, why, source, profile: true });

const MICI_ADDITIVES = ["e407", "e407a", "e466", "e433", "e171"];
const SULFITES = ["e220", "e221", "e222", "e223", "e224", "e225", "e226", "e227", "e228"];
const POLYOLS = ["e420", "e421", "e953", "e964", "e965", "e966", "e967", "e968"];
const FLARE_FLIP = {
  "whole-grain": "Céréales complètes : riches en fibres insolubles, souvent moins bien tolérées en poussée.",
  "legumes": "Légumineuses : fibres et fermentation, souvent mal tolérées en poussée.",
  "nuts-seeds": "Fruits à coque et graines : résidus, à éviter en cas de sténose et souvent mal tolérés en poussée.",
  "vegetables": "Légumes riches en fibres : souvent mieux tolérés cuits, pelés ou mixés en poussée.",
};

/**
 * Applique les profils aux facteurs déjà calculés.
 * ctx : { product, n, text, additives, drink, num }
 */
export function applyProfiles(factors, ctx, profileIn) {
  const p = normalizeProfile(profileIn);
  const { product, n, text, additives, drink, num } = ctx;
  let out = factors.slice();
  const has = (id) => out.some((x) => x.id === id);
  const allergens = product.allergens_tags || [];
  const labels = product.labels_tags || [];
  const cats = product.categories_tags || [];

  // ----- MICI -----
  if (p.mici) {
    // Additifs ciblés par l'IOIBD : pénalité renforcée.
    const targeted = additives.filter((a) => MICI_ADDITIVES.includes(a));
    if (targeted.length) {
      out.push(f("pro", "mici-additives", "Additifs déconseillés dans les MICI", -4,
        targeted.map((c) => c.toUpperCase()).join(", "),
        "L'IOIBD recommande de limiter carraghénanes, carboxyméthylcellulose, polysorbate 80 et dioxyde de titane.", "ioibd"));
    }
    if (/maltodextrine|maltodextrin/.test(text)) {
      out.push(f("pro", "mici-maltodextrin", "Maltodextrine", -3, "Présente dans les ingrédients",
        "Favorise des bactéries adhérentes associées à la maladie de Crohn (études expérimentales) ; à limiter selon l'IOIBD.", "ioibd"));
    }
    const sulf = additives.filter((a) => SULFITES.includes(a));
    if (sulf.length) {
      out.push(f("pro", "mici-sulfites", "Sulfites", -3, sulf.map((c) => c.toUpperCase()).join(", "),
        "À limiter selon les recommandations de l'IOIBD.", "ioibd"));
    }
    if (has("processed-meat") || has("red-meat")) {
      out.push(f("info", "mici-meat", "Viande rouge ou transformée", 0, "À savoir pour les MICI",
        "L'IOIBD conseille de réduire viande rouge et viande transformée dans la RCH ; dans la maladie de Crohn, les preuves sont insuffisantes pour le recommander.", "ioibd"));
    }

    if (p.flare) {
      // Fibres : de bonus à pénalité.
      const fib = num(n["fiber_100g"]);
      out = out.filter((x) => x.id !== "fiber");
      if (fib !== null && fib > 1.5) {
        const d = -Math.round(Math.min(6, ((fib - 1.5) / 4.5) * 6) * 10) / 10;
        out.push(f("pro", "flare-fiber", "Fibres (poussée)", d, `${String(fib).replace(".", ",")} g pour 100 g`,
          "Pendant une poussée, beaucoup de personnes tolèrent mieux une alimentation pauvre en résidus ; elle n'est vraiment indiquée qu'en cas de sténose avec symptômes d'occlusion. À limiter dans le temps, avec votre gastro-entérologue.", "espen"));
      }
      // Groupes riches en résidus : inversés.
      out = out.map((x) => FLARE_FLIP[x.id]
        ? f("pro", "flare-" + x.id, x.label + " (poussée)", -2, x.detail, FLARE_FLIP[x.id], "espen")
        : x);
      const pol = additives.filter((a) => POLYOLS.includes(a));
      if (pol.length || /sorbitol|maltitol|xylitol|mannitol|isomalt|lactitol/.test(text)) {
        out.push(f("pro", "flare-polyols", "Polyols (édulcorants de charge)", -5,
          pol.length ? pol.map((c) => c.toUpperCase()).join(", ") : "Dans les ingrédients",
          "Effet laxatif osmotique : aggrave la diarrhée en poussée.", "polyols"));
      }
      if (/\bpiments?\b|harissa|\bchili\b|cayenne|tabasco|\bwasabi\b|curry fort/.test(text)) {
        out.push(f("pro", "flare-spicy", "Épices fortes", -3, "Dans les ingrédients",
          "Souvent irritantes pour un intestin enflammé.", "afa"));
      }
      if (cats.includes("en:alcoholic-beverages") || num(n["alcohol_100g"]) > 0.5) {
        out.push(f("pro", "flare-alcohol", "Boisson alcoolisée", -6, "Alcool",
          "Irritant digestif, à éviter en poussée.", "afa"));
      }
      const fat = num(n["fat_100g"]);
      const isOil = cats.includes("en:vegetable-oils") || cats.includes("en:olive-oils");
      if ((fat !== null && fat > 20 && !isOil) || /\bfrit(e|es|s)?\b|friture/.test(text)) {
        out.push(f("pro", "flare-fat", "Produit gras ou frit", -4,
          fat !== null ? `${String(fat).replace(".", ",")} g de graisses pour 100 g` : "Friture",
          "Les graisses en excès accélèrent le transit et sont mal tolérées en poussée.", "afa"));
      }
      // Les additifs pro-inflammatoires restent pénalisés ; la caféine aussi est souvent mal tolérée.
      if (/\bcafe\b|\bcoffee\b|cafeine|caffeine/.test(text) || cats.includes("en:coffees")) {
        out.push(f("pro", "flare-coffee", "Café ou caféine", -2, "Caféine",
          "Stimule le transit ; souvent mal toléré en poussée.", "afa"));
        out = out.filter((x) => x.id !== "tea-coffee");
      }
    }

    if (p.lactose) {
      const dairy = allergens.includes("en:milk");
      const free = labels.some((l) => /no-lactose|lactose-free|sans-lactose/.test(l)) || /sans lactose|delactose/.test(text);
      if (dairy && !free) {
        const lactosePoor = /emmental|comte|parmesan|parmigiano|gruyere|beaufort|cantal|mimolette/.test(text);
        out.push(f("pro", "lactose", "Lactose", lactosePoor ? -1 : -5,
          lactosePoor ? "Fromage affiné : très peu de lactose" : "Contient du lait",
          "Mal digéré en cas d'intolérance, surtout pendant les poussées.", "afa"));
      }
    }
  }

  // ----- Polyarthrite rhumatoïde -----
  if (p.ra) {
    const o3 = out.find((x) => x.id === "omega3");
    if (o3) out.push(f("anti", "ra-omega3", "Oméga-3 (polyarthrite)", Math.round(o3.delta * 0.5 * 10) / 10, o3.detail,
      "Les oméga-3, surtout ceux des poissons gras, réduisent modestement les douleurs articulaires dans les essais (à doses de compléments).", "raOmega3"));
    if (has("fatty-fish")) out.push(f("anti", "ra-fish", "Poisson gras (polyarthrite)", 3, "Bonus polyarthrite",
      "Un élément du modèle méditerranéen, le seul régime que l'ACR recommande (de façon conditionnelle).", "acr"));
    if (has("olive-oil")) out.push(f("anti", "ra-olive", "Huile d'olive (polyarthrite)", 2, "Bonus polyarthrite",
      "Un élément du modèle méditerranéen recommandé par l'ACR.", "acr"));
    if (has("sugary-drink")) out.push(f("pro", "ra-soda", "Soda sucré (polyarthrite)", -4, "Pénalité polyarthrite",
      "Les sodas sucrés sont associés à un risque accru de survenue de la polyarthrite chez la femme.", "raSoda"));
    const salt = out.find((x) => x.id === "salt");
    if (salt) out.push(f("pro", "ra-salt", "Sel (polyarthrite)", Math.round(salt.delta * 0.5 * 10) / 10, salt.detail,
      "Un apport élevé en sel a été associé à la polyarthrite dans quelques études (résultats inconstants) et active des cellules pro-inflammatoires chez l'animal.", "raSalt"));
    if (cats.includes("en:alcoholic-beverages") || num(n["alcohol_100g"]) > 0.5) {
      out.push(f("info", "ra-alcohol", "Alcool et méthotrexate", 0, "Boisson alcoolisée",
        "Si vous prenez du méthotrexate, l'alcool augmente le risque pour le foie : à voir avec votre rhumatologue.", "mtx"));
    }
  }

  // ----- Traitement par lévothyroxine -----
  if (p.thyroid) {
    const info = (id, label, why) => out.push(f("info", id, label, 0, "Prise de Levothyrox", why, "levothyrox"));
    if (allergens.includes("en:soybeans") || /\bsoja\b|\bsoy\b/.test(text)) {
      info("thy-soy", "Soja", "Le soja peut réduire l'absorption du Levothyrox : à consommer à distance de la prise.");
    }
    if (/\bcafe\b|\bcoffee\b|cafeine|caffeine|espresso/.test(text) || cats.includes("en:coffees")) {
      info("thy-coffee", "Café", "Le café pris avec le comprimé réduit son absorption : attendez au moins 60 minutes après la prise.");
    }
    const calcium = num(n["calcium_100g"]);
    if ((calcium !== null && calcium > 0.3) || cats.includes("en:dairies") || allergens.includes("en:milk")) {
      info("thy-calcium", "Calcium", "Le calcium (laitages, eaux calciques, compléments) gêne l'absorption : espacez d'environ 4 heures.");
    }
    const iron = num(n["iron_100g"]);
    if (iron !== null && iron > 0.005) {
      info("thy-iron", "Fer", "Les produits enrichis en fer réduisent l'absorption : espacez d'environ 4 heures.");
    }
    const fib = num(n["fiber_100g"]);
    if (fib !== null && fib >= 6) {
      info("thy-fiber", "Riche en fibres", "Beaucoup de fibres au petit-déjeuner peut diminuer l'absorption ; gardez des habitudes régulières.");
    }
    if (/\bnoix\b(?! de (muscade|coco|beurre|saint-jacques|st-jacques|veau|jambon|cajou|pecan|macadamia)| du bresil)|walnut/.test(text)) {
      info("thy-walnut", "Noix", "Les noix figurent parmi les aliments qui peuvent gêner l'absorption de la lévothyroxine : gardez des habitudes régulières.");
    }
    if (/pamplemousse|grapefruit/.test(text)) {
      info("thy-grapefruit", "Pamplemousse", "Peut modifier l'absorption du Levothyrox chez certaines personnes.");
    }

    if (p.lowIodine) {
      const io = (id, label, detail) => out.push(f("pro", id, label, -10, detail,
        "À éviter pendant le régime pauvre en iode qui précède l'iode radioactif.", "lowIodine"));
      if (/sel iode|iodized salt|iodure|iodate/.test(text)) io("iod-salt", "Sel iodé", "Dans les ingrédients");
      else if (/sel (de mer|marin)|fleur de sel|sea salt|guerande|camargue|noirmoutier/.test(text)) io("iod-seasalt", "Sel de mer", "Le sel de mer est exclu du régime pauvre en iode");
      if (/\balgues?\b|kombu|wakame|nori|varech|kelp|agar/.test(text) || additives.some((a) => /^e40[0-7]/.test(a))) {
        io("iod-seaweed", "Algues ou dérivés", "Algues ou additifs issus d'algues (E400–E407)");
      }
      if (/(?<!sans |lecithine de |huile de )\bsoja\b|\btofu\b|edamame|tempeh|(?<!soy )\bsoy\b(?! lecithin| oil)/.test(text)) {
        out.push(f("pro", "iod-soy", "Soja", -5, "Tofu, boisson ou sauce soja…",
          "Le soja ne contient pas d'iode, mais l'American Thyroid Association conseille de l'éviter ou de le limiter avant l'iode radioactif (il pourrait réduire la captation de l'iode, d'après des études chez l'animal). La lécithine et l'huile de soja sont admises.", "lowIodine"));
      }
      if (allergens.includes("en:fish") || allergens.includes("en:crustaceans") || allergens.includes("en:molluscs")) {
        io("iod-seafood", "Produits de la mer", "Poissons, crustacés ou mollusques");
      }
      if (allergens.includes("en:milk")) io("iod-dairy", "Produits laitiers", "Contient du lait");
      if (allergens.includes("en:eggs")) io("iod-egg", "Œuf", "Contient de l'œuf (jaune riche en iode)");
      if (additives.includes("e127")) io("iod-e127", "Érythrosine (E127)", "Colorant riche en iode");
    }
  }

  return { factors: out, profile: p };
}
