// Règles du score Douce Assiette.
// Toutes les règles sont des heuristiques transparentes, inspirées de la littérature
// citée ; elles ne constituent pas un indice validé cliniquement.

const pubmed = (q) => "https://pubmed.ncbi.nlm.nih.gov/?term=" + encodeURIComponent(q);

export const SOURCES = {
  sugars: {
    label: "Synthèses : sucres ajoutés et marqueurs inflammatoires (preuves limitées)",
    url: pubmed("added sugar intake inflammatory markers C-reactive protein systematic review"),
  },
  saltTh17: {
    label: "Kleinewietfeld et al., Nature, 2013 — sel et lymphocytes Th17 (souris, laboratoire)",
    url: pubmed("Kleinewietfeld sodium chloride drives autoimmune disease by the induction of pathogenic TH17 cells"),
  },
  dii: {
    label: "Shivappa et al., Public Health Nutrition, 2014 — Dietary Inflammatory Index",
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC3925198/",
  },
  edip: {
    label: "Tabung et al., Journal of Nutrition, 2016 — Empirical Dietary Inflammatory Pattern",
    url: pubmed("Tabung Empirical Dietary Inflammatory Pattern 2016"),
  },
  nova: {
    label: "Monteiro et al. — classification NOVA (degré de transformation)",
    url: "https://world.openfoodfacts.org/nova",
  },
  chassaing2015: {
    label: "Chassaing et al., Nature, 2015 — émulsifiants et inflammation intestinale (souris)",
    url: pubmed("Chassaing dietary emulsifiers impact the mouse gut microbiota promoting colitis and metabolic syndrome"),
  },
  chassaing2022: {
    label: "Chassaing et al., Gastroenterology, 2022 — carboxyméthylcellulose chez l'humain",
    url: pubmed("Chassaing randomized controlled-feeding study of dietary emulsifier carboxymethylcellulose"),
  },
  sellem2023: {
    label: "Sellem et al., BMJ, 2023 — émulsifiants et risque cardiovasculaire (NutriNet-Santé)",
    url: pubmed("Sellem food additive emulsifiers and risk of cardiovascular disease NutriNet-Sante"),
  },
  carrageenan: {
    label: "Revue : carraghénanes et inflammation intestinale (études cellulaires et animales)",
    url: pubmed("carrageenan intestinal inflammation review"),
  },
  iarc: {
    label: "CIRC/IARC 2015 — viande transformée ; ANSES 2022 — nitrites",
    url: "https://www.anses.fr/fr/content/nitrates-et-nitrites-dans-l%E2%80%99alimentation",
  },
  e171: {
    label: "EFSA 2021 — dioxyde de titane (E171), interdit dans l'UE depuis 2022",
    url: "https://www.efsa.europa.eu/fr/news/titanium-dioxide-e171-no-longer-considered-safe-when-used-food-additive",
  },
  suez: {
    label: "Suez et al., Nature 2014 et Cell 2022 — édulcorants et microbiote",
    url: pubmed("Suez personalized microbiome-driven effects of non-nutritive sweeteners on human glucose tolerance"),
  },
  wastyk: {
    label: "Wastyk et al., Cell, 2021 — aliments fermentés et marqueurs inflammatoires",
    url: pubmed("Wastyk gut-microbiota-targeted diets modulate human immune status"),
  },
  trans: {
    label: "OMS — acides gras trans et inflammation / risque cardiovasculaire",
    url: "https://www.who.int/fr/news-room/fact-sheets/detail/trans-fat",
  },
};

// Score de départ d'un produit avant ajustements.
export const BASE_SCORE = 55;

// Nutriments, pour 100 g (ou 100 ml). kind: "pro" = pénalité, "anti" = bonus.
// lo/hi : la contribution passe linéairement de 0 (à lo) à max (à hi).
export const NUTRIENT_RULES = [
  {
    id: "sugars", key: "sugars_100g", kind: "pro", lo: 5, hi: 30, max: 14,
    loDrink: 2, hiDrink: 10,
    label: "Sucres", unit: "g", source: "sugars",
    why: "Les sucres ajoutés en excès sont associés à des marqueurs inflammatoires plus élevés ; le mécanisme (pics de glucose, stress oxydatif) est plausible, mais les preuves restent limitées. Le DII ne compte pas les sucres en tant que tels.",
  },
  {
    id: "satfat", key: "saturated-fat_100g", kind: "pro", lo: 1.5, hi: 12, max: 14,
    label: "Graisses saturées", unit: "g", source: "dii",
    why: "Paramètre parmi les plus pro-inflammatoires du DII (score d'effet +0,373).",
  },
  {
    id: "salt", key: "salt_100g", kind: "pro", lo: 0.5, hi: 2.5, max: 6,
    label: "Sel", unit: "g", source: "saltTh17",
    why: "Chez la souris et en laboratoire, un excès de sel active des lymphocytes pro-inflammatoires (Th17) ; chez l'humain, les données sont encore limitées. Le DII ne compte pas le sel.",
  },
  {
    id: "energy", key: "energy-kcal_100g", kind: "pro", lo: 250, hi: 500, max: 4,
    label: "Densité énergétique", unit: "kcal", source: "dii",
    why: "L'excès calorique global est pro-inflammatoire dans le DII (+0,180) ; les produits très caloriques y contribuent vite.",
  },
  {
    id: "fiber", key: "fiber_100g", kind: "anti", lo: 0, hi: 8, max: 16,
    label: "Fibres", unit: "g", source: "dii",
    why: "Paramètre le plus anti-inflammatoire du DII (−0,663) : nourrit le microbiote producteur de butyrate.",
  },
  {
    id: "omega3", key: "omega-3-fat_100g", kind: "anti", lo: 0, hi: 2, max: 8,
    label: "Oméga-3", unit: "g", source: "dii",
    why: "Précurseurs de médiateurs anti-inflammatoires (DII −0,436).",
  },
];

export const TRANS_FAT_PENALTY = 10;

export const NOVA_RULES = {
  1: { delta: 8, label: "Aliment brut ou peu transformé (NOVA 1)" },
  2: { delta: 0, label: "Ingrédient culinaire (NOVA 2)" },
  3: { delta: -4, label: "Aliment transformé (NOVA 3)" },
  4: { delta: -12, label: "Aliment ultra-transformé (NOVA 4)" },
};

// Additifs à surveiller. codes = étiquettes Open Food Facts (en:eXXX).
export const ADDITIVE_RULES = [
  { codes: ["e433", "e432", "e434", "e435", "e436"], name: "Polysorbates", delta: -6, source: "chassaing2015",
    why: "Le polysorbate 80 (E433) altère le mucus intestinal et favorise une inflammation de bas grade chez la souris ; les autres polysorbates sont pénalisés par précaution." },
  { codes: ["e466", "e468", "e469"], name: "Carboxyméthylcellulose", delta: -6, source: "chassaing2022",
    why: "Dans un essai chez des adultes en bonne santé, la carboxyméthylcellulose (E466) a modifié le microbiote et le mucus intestinal ; E468 et E469 sont pénalisés par précaution." },
  { codes: ["e407", "e407a"], name: "Carraghénanes", delta: -5, source: "carrageenan",
    why: "Effets intestinaux observés chez l'animal et en laboratoire, souvent avec des formes dégradées différentes de l'additif alimentaire ; l'EFSA (2018) n'a pas conclu à un risque mais demande plus de données, et l'IOIBD conseille de les limiter dans les MICI." },
  { codes: ["e471", "e472b", "e472c"], name: "Mono- et diglycérides d'acides gras", delta: -3, source: "sellem2023",
    why: "Les mono- et diglycérides (E471, E472b, E472c) ont été associés à un risque cardiovasculaire accru dans la cohorte NutriNet-Santé (étude d'observation)." },
  { codes: ["e249", "e250", "e251", "e252"], name: "Nitrites et nitrates", delta: -6, source: "iarc",
    why: "Marqueurs de viande transformée ; formation de composés nitrosés." },
  { codes: ["e171"], name: "Dioxyde de titane", delta: -5, source: "e171",
    why: "Interdit dans l'UE depuis 2022 : l'EFSA ne peut plus exclure qu'il endommage l'ADN (génotoxicité) ; des effets sur la muqueuse intestinale sont aussi décrits chez l'animal." },
  { codes: ["e950", "e951", "e954", "e955", "e962"], name: "Édulcorants artificiels", delta: -4, source: "suez",
    why: "Dans un essai, les quatre édulcorants testés (dont l'aspartame) ont modifié le microbiote, et la saccharine (E954) et le sucralose (E955) ont aussi dégradé la réponse glycémique chez une partie des personnes." },
];
export const ADDITIVES_CAP = -18;

// Groupes d'ingrédients repérés dans la liste d'ingrédients (texte en minuscules,
// sans accents). Chaque groupe ne compte qu'une fois.
export const INGREDIENT_RULES = [
  // Pro-inflammatoires
  { id: "processed-meat", kind: "pro", delta: -8, source: "edip", label: "Viande transformée",
    re: /\b(jambon|lardons?|bacon|saucisses?|saucisson|salami|chorizo|pepperoni|mortadelle|rillettes|knacks?|merguez|ham|sausages?)\b/,
    why: "Groupe pro-inflammatoire de l'EDIP ; classée cancérogène par le CIRC." },
  { id: "red-meat", kind: "pro", delta: -4, source: "edip", label: "Viande rouge",
    re: /\b(boeuf|porc|agneau|veau|mouton|beef|pork|lamb)\b/, unless: "processed-meat",
    why: "Groupe pro-inflammatoire de l'EDIP." },
  { id: "hydrogenated", kind: "pro", delta: -10, source: "trans", label: "Huile partiellement hydrogénée",
    re: /partiellement hydrogenee?s?\b|partially hydrogenated/,
    why: "Source des acides gras trans industriels, fortement pro-inflammatoires (limités à 2 g pour 100 g de matière grasse dans l'UE depuis 2021). Les huiles totalement hydrogénées sont surtout saturées, et comptées comme telles." },
  { id: "palm", kind: "pro", delta: -3, source: "dii", label: "Huile de palme",
    re: /\bpalme\b|palmiste|\bpalm (oil|fat|kernel)/,
    why: "Très riche en graisses saturées." },
  { id: "syrups", kind: "pro", delta: -4, source: "sugars", label: "Sirops de sucre",
    re: /sirop de (glucose|fructose|mais|glucose-fructose)|glucose-fructose|fructose-glucose|dextrose|high fructose|isoglucose/,
    why: "Sucres rapides ajoutés, typiques des produits ultra-transformés." },
  { id: "refined-flour", kind: "pro", delta: -3, source: "edip", label: "Céréales raffinées",
    re: /(farine|semoule) de (ble|froment)( dur)?(?! complete?| integrale?| semi-complete?)|riz blanc|wheat flour(?! whole)|durum wheat semolina(?! whole)/,
    why: "Céréales raffinées : groupe pro-inflammatoire de l'EDIP." },
  // Anti-inflammatoires
  { id: "whole-grain", kind: "anti", delta: 5, source: "dii", label: "Céréales complètes",
    re: /\bcomplete?s?\b|\bintegrale?s?\b|\bavoine\b|whole ?grain|wholemeal|\bsarrasin\b|\bquinoa\b|\bseigle\b/,
    why: "Riches en fibres et en polyphénols." },
  { id: "legumes", kind: "anti", delta: 5, source: "dii", label: "Légumineuses",
    re: /\blentilles?\b|pois chiches?|\bharicots?\b|\bfeves?\b|pois casses|\blupin\b|edamame|\bchickpeas?\b|\blentils?\b|\bbeans?\b/,
    why: "Fibres, magnésium et isoflavones (DII anti-inflammatoires)." },
  { id: "fatty-fish", kind: "anti", delta: 5, source: "dii", label: "Poisson gras",
    re: /\bsaumon\b|\bsardines?\b|\bmaquereaux?\b|\bharengs?\b|\banchois\b|\btruite\b|\bsalmon\b|\bmackerel\b|\bherring\b/,
    why: "Source d'oméga-3 à longue chaîne (EPA, DHA)." },
  { id: "olive-oil", kind: "anti", delta: 3, source: "dii", label: "Huile d'olive",
    re: /huile d'olive|olive oil/,
    why: "Acides gras mono-insaturés et polyphénols." },
  { id: "omega3-oils", kind: "anti", delta: 3, source: "dii", label: "Huile de colza, noix ou lin",
    re: /huile de (colza|noix|lin|cameline)|rapeseed oil|canola oil|linseed oil/,
    why: "Riches en acide alpha-linolénique (oméga-3)." },
  { id: "nuts-seeds", kind: "anti", delta: 3, source: "dii", label: "Fruits à coque et graines",
    re: /(?<!huile de )\bnoix\b(?! de (coco|muscade|beurre|saint-jacques|st-jacques|veau|jambon))|\bamandes?\b|\bnoisettes?\b|\bpistaches?\b|graines de (lin|chia|courge|tournesol)|\bwalnuts?\b|\balmonds?\b/,
    why: "Magnésium, vitamine E et bons acides gras." },
  { id: "vegetables", kind: "anti", delta: 3, source: "dii", label: "Légumes verts ou orangés",
    re: /\bepinards?\b|\bchoux?\b|\bbrocolis?\b|\bkale\b|\bcarottes?\b|\bpotiron\b|\bcourges?\b|patate douce|\bpoivrons?\b|\bspinach\b|\bbroccoli\b|\bcarrots?\b/,
    why: "Fibres, caroténoïdes, vitamines et flavonoïdes, paramètres anti-inflammatoires du DII. Dans l'EDIP, seuls les légumes verts à feuilles et jaune foncé sont du côté anti-inflammatoire." },
  { id: "spices", kind: "anti", delta: 2, source: "dii", label: "Épices et aromates",
    re: /\bcurcuma\b|\bgingembre\b|\bail\b|\borigan\b|\bromarin\b|\bthym\b|\bturmeric\b|\bginger\b|\bgarlic\b/,
    why: "Curcuma (−0,785), gingembre (−0,453), ail (−0,412), thym et origan (−0,102), romarin (−0,013) dans le DII." },
  { id: "fermented", kind: "anti", delta: 2, source: "wastyk", label: "Aliments fermentés",
    re: /\bkefir\b|ferments lactiques|\bchoucroute\b|\bkimchi\b|\bmiso\b|cultures? vivantes?|live cultures/,
    why: "Un régime riche en aliments fermentés a réduit les marqueurs inflammatoires dans un essai." },
  { id: "tea-coffee", kind: "anti", delta: 3, source: "edip", label: "Thé ou café",
    re: /\bthe (vert|noir)\b|extrait de the\b|green tea|black tea|\bcafe\b|\bcoffee\b/,
    why: "Groupes anti-inflammatoires de l'EDIP (polyphénols)." },
];
export const INGREDIENTS_PRO_CAP = -16;
export const INGREDIENTS_ANTI_CAP = 14;

// Pénalité supplémentaire pour les boissons sucrées (EDIP : « high-energy beverages »).
export const SUGARY_DRINK = { delta: -6, minSugars: 5, source: "edip",
  label: "Boisson sucrée", why: "Les boissons sucrées sont un groupe pro-inflammatoire de l'EDIP." };

export const GRADES = [
  { min: 75, id: "low", label: "Charge faible", color: "#2f9e44" },
  { min: 50, id: "moderate", label: "Charge modérée", color: "#94b51a" },
  { min: 25, id: "high", label: "Charge élevée", color: "#f08c00" },
  { min: 0, id: "very-high", label: "Charge très élevée", color: "#e03131" },
];
