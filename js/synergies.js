// Associations d'aliments qui renforcent (ou freinent) l'effet anti-inflammatoire d'un repas.
// Chaque association est repérée dans le texte d'une recette (ingrédients, notes, étapes) :
// - anchor : l'aliment qui déclenche l'association ;
// - partners : ce qui doit l'accompagner. S'il manque, l'association devient une suggestion.
// evidence : "solide" (essais chez l'humain), "modérée" (quelques essais ou effet indirect),
// "préliminaire" (surtout in vitro ou chez l'animal). On ne promet pas plus que les études.

const pubmed = (q) => "https://pubmed.ncbi.nlm.nih.gov/?term=" + encodeURIComponent(q);

export const SYNERGY_SOURCES = {
  piperine: { label: "Shoba et al., 1998 : la pipérine et l'absorption de la curcumine", url: pubmed("Shoba influence of piperine on the pharmacokinetics of curcumin in animals and human volunteers") },
  carotenoidFat: { label: "Unlu et al., 2005 : avocat et absorption des caroténoïdes", url: pubmed("Unlu carotenoid absorption from salad and salsa by humans is enhanced by the addition of avocado or avocado oil") },
  lycopeneCooking: { label: "Fielding et al., 2005 : tomate cuite et huile d'olive", url: pubmed("Fielding increases in plasma lycopene concentration after consumption of tomatoes cooked with olive oil") },
  ironVitC: { label: "Hallberg et al., 1989 : vitamine C et absorption du fer", url: pubmed("Hallberg iron absorption in man ascorbic acid and dose-dependent inhibition by phytate") },
  myrosinase: { label: "Okunade et al., 2018 : poudre de moutarde et sulforaphane du brocoli cuit", url: pubmed("Okunade supplementation of the diet by exogenous myrosinase via mustard seeds to increase the bioavailability of sulforaphane") },
  garlic: { label: "Song et Milner, 2001 : hacher l'ail avant de le cuire", url: pubmed("Song Milner the influence of heating on the anticancer properties of garlic") },
  teaCitrus: { label: "Green et al., 2007 : agrumes et catéchines du thé (étude in vitro)", url: pubmed("Green common tea formulations modulate in vitro digestive recovery of green tea catechins") },
  gingerTurmeric: { label: "Études sur l'association gingembre et curcuma (surtout chez l'animal)", url: pubmed("ginger turmeric combination anti-inflammatory") },
  synbiotic: { label: "Synthèses sur les aliments synbiotiques (probiotiques + prébiotiques)", url: pubmed("synbiotics inflammation randomized controlled trial review") },
  flaxGround: { label: "Austria et al., 2008 : graines de lin entières ou moulues", url: pubmed("Austria bioavailability of alpha-linolenic acid in subjects after ingestion of three different forms of flaxseed") },
  teaIron: { label: "Hurrell et al., 1999 : thé, café et absorption du fer", url: pubmed("Hurrell inhibition of non-haem iron absorption in man by polyphenolic-containing beverages") },
  levoFood: { label: "Wiesner et al., 2021 : aliments et absorption de la lévothyroxine", url: pubmed("Wiesner levothyroxine interactions with food and dietary supplements systematic review") },
  meatFactor: { label: "Études sur le « facteur viande » et l'absorption du fer non héminique", url: pubmed("meat factor enhancement of non-heme iron absorption") },
  phytate: { label: "Synthèses sur la réduction des phytates (trempage, germination, fermentation)", url: pubmed("phytate reduction soaking germination fermentation iron zinc bioavailability review") },
  calciumIron: { label: "Hallberg et al., 1991 : calcium et absorption du fer", url: pubmed("Hallberg calcium effect of different amounts on nonheme and heme iron absorption in humans") },
  grapefruit: { label: "Bailey et al., 2013 : interactions du pamplemousse avec les médicaments", url: pubmed("Bailey grapefruit-medication interactions forbidden fruit or avoidable consequences") },
  mtxAlcohol: { label: "Recommandations sur l'alcool et le méthotrexate dans la polyarthrite", url: pubmed("methotrexate alcohol consumption liver rheumatoid arthritis") },
};

const join = (...res) => new RegExp(res.map((r) => r.source).join("|"));

// Motifs partagés. « cuillère à café » ne doit pas compter comme du café.
const COFFEE = /(?<!cuilleres? a |cuilleree a |cuiller a |cuil\. a |c\. a |c a )\bcafe\b/;
// « sans lait », « lait de coco »… ne comptent pas comme du lait ; « lécithine de soja » ne compte pas comme du soja.
export const MILK = /(?<!sans )\blait\b(?! de coco| d'amande| d'avoine| de riz| de soja)/;
export const SOY = /(?<!sans |lecithine de |huile de )\bsoja\b/;
export const NOIX = /\bnoix\b(?! de (muscade|coco|beurre|saint-jacques|st-jacques|veau|jambon|cajou|pecan|macadamia)| du bresil)/;
const GOOD_FAT = join(/huile (d'|de )?(olive|colza|noix|lin)|avocat/, NOIX, /amande|noisette|sardine|maquereau|saumon|hareng|truite|tahini|sesame/);
const PLANT_IRON = /lentille|pois chiche|haricots? (blancs?|rouges?|noirs?|secs?|coco)|tofu|quinoa|sarrasin|graines de courge/;

export const SYNERGIES = [
  {
    id: "curcuma-poivre",
    title: "Curcuma + poivre noir + matière grasse",
    anchor: /curcuma|curry en poudre|poudre de curry|colombo/,
    partners: [
      { re: /poivre(?! de cayenne| de sichuan| rose| de la jamaique| timut)/, label: "une pincée de poivre noir" },
      { re: GOOD_FAT, label: "un peu de bonne graisse (huile d'olive ou de colza, plutôt que beurre ou lait de coco)" },
    ],
    why: "Seul, le curcuma est très peu absorbé. Dans une petite étude ancienne, à forte dose (2 g de curcumine et 20 mg de pipérine), la pipérine du poivre noir a nettement augmenté le passage de la curcumine dans le sang ; d'autres études trouvent un effet bien plus faible. La matière grasse aide aussi. Aux doses de la cuisine, l'effet sur l'inflammation n'a pas été démontré chez l'humain.",
    tip: "Ajoutez le curcuma et le poivre ensemble dans l'huile chaude, en début de cuisson. Préférez une graisse insaturée (olive, colza) au beurre ou au lait de coco.",
    warning: "En cuisine, pas de souci. Ne transposez pas aux compléments de curcuma ou de pipérine : des atteintes du foie ont été décrites, et ils interagissent avec certains médicaments (anticoagulants, tacrolimus, ciclosporine…). Parlez-en à votre médecin avant d'en prendre.",
    evidence: "modérée", source: "piperine",
  },
  {
    id: "carotenoides-gras",
    title: "Légumes orange, rouges ou verts + huile, et plutôt cuits",
    anchor: /carotte|potiron|butternut|patate douce|tomate|epinard|poivron rouge|courge(?!tte)|mache/,
    partners: [{ re: join(GOOD_FAT, /oeuf/), label: "un filet d'huile d'olive ou de colza" }],
    why: "Le bêta-carotène et le lycopène sont des pigments liposolubles : sans graisse dans le repas, on en absorbe très peu. Ajouter de l'avocat à une salade a multiplié leur absorption, et la tomate cuite avec de l'huile d'olive fait monter le lycopène sanguin. C'est l'absorption qui est démontrée, pas un effet direct sur l'inflammation.",
    tip: "Une cuillère d'huile d'olive ou de colza suffit, plutôt que du beurre. Pour la tomate, la cuisson avec l'huile d'olive fait le plus de différence.",
    evidence: "solide", source: "carotenoidFat",
  },
  {
    id: "fer-vitamine-c",
    title: "Fer végétal + vitamine C",
    anchor: PLANT_IRON,
    partners: [{ re: /citron(?!nelle)|poivron|kiwi|(?<!fleur d'|courge )\boranges?\b|brocoli|\bchou\b|choux de bruxelles|fraise|cassis|agrume|pamplemousse/, label: "du citron, du poivron cru ou un kiwi en dessert" }],
    why: "Le fer des végétaux est mal absorbé. La vitamine C prise au même repas améliore nettement son absorption, surtout face aux phytates des légumineuses ; sur la durée, l'effet sur les réserves en fer reste modeste. Utile dans les MICI, où l'anémie par manque de fer est fréquente.",
    tip: "Un filet de citron cru sur le plat, du poivron cru ou un kiwi au dessert. Une pincée de persil n'en apporte presque pas, et la cuisson en détruit une partie.",
    evidence: "modérée", source: "ironVitC",
  },
  {
    id: "fer-viande",
    title: "Fer végétal + un peu de volaille ou de poisson",
    anchor: PLANT_IRON,
    partners: [{ re: /poulet|dinde|volaille|poisson|sardine|maquereau|saumon|cabillaud|thon|truite/, label: "une petite portion de volaille ou de poisson" }],
    why: "Au cours d'un même repas, la viande, la volaille et le poisson augmentent l'absorption du fer des végétaux (le « facteur viande »). On s'en tient ici à la volaille et au poisson, la viande rouge étant à limiter.",
    tip: "Même une petite quantité suffit, par exemple quelques morceaux de poulet dans une salade de lentilles.",
    neverSuggest: true, // signalée quand elle est présente, jamais proposée (pour ne pas pousser à ajouter de la viande)
    evidence: "modérée", source: "meatFactor",
  },
  {
    id: "trempage",
    title: "Tremper, germer ou fermenter légumineuses et céréales",
    anchor: /lentille|pois chiche|haricots? (blancs?|rouges?|noirs?|secs?|coco)|pois casses|quinoa|pain complet|avoine|riz complet/,
    partners: [],
    why: "Les phytates des légumineuses et des céréales complètes gênent l'absorption du fer et du zinc. Le trempage en retire un peu ; la germination et la fermentation (pain au levain, tempeh) en retirent davantage.",
    tip: "Faites tremper les légumineuses sèches une nuit et jetez l'eau ; préférez le pain au levain.",
    evidence: "solide", source: "phytate",
  },
  {
    id: "cruciferes-moutarde",
    title: "Brocoli ou chou + graines de moutarde, roquette ou radis",
    anchor: /brocoli|\bchou\b|choux de bruxelles|chou-fleur/,
    partners: [{ re: /moutarde|roquette|radis|cresson|raifort|wasabi/, label: "une pincée de graines ou de poudre de moutarde (ou un peu de roquette crue)" }],
    why: "Le sulforaphane du brocoli se forme grâce à une enzyme que la cuisson et la surgélation détruisent. Dans un essai chez l'humain, ajouter 1 g de poudre de moutarde à du brocoli cuit a multiplié par quatre environ le sulforaphane absorbé. Roquette, radis et cresson apportent la même enzyme, mais n'ont pas été testés.",
    tip: "Cuisez le brocoli 3 à 4 minutes à la vapeur seulement, puis ajoutez la moutarde au moment de servir.",
    evidence: "modérée", source: "myrosinase", caution: { flare: "En poussée, les crucifères sont souvent mal tolérées : réservez cette association aux périodes calmes." },
  },
  {
    id: "ail-repos",
    title: "Ail haché, puis 10 minutes de repos avant cuisson",
    anchor: /\bail\b|persillade|pistou/,
    partners: [],
    why: "En hachant l'ail, on déclenche la formation de l'allicine et de ses dérivés. Le cuire tout de suite détruit l'enzyme responsable ; une dizaine de minutes d'attente en préserve une partie. Ces résultats viennent d'études chez l'animal, sur d'autres effets que l'inflammation.",
    tip: "Hachez ou écrasez l'ail en premier, puis préparez le reste de la recette avant de le cuire.",
    evidence: "préliminaire", source: "garlic",
    caution: { flare: "L'ail et l'oignon sont souvent mal tolérés en poussée ou en cas de ballonnements : adaptez selon votre tolérance." },
  },
  {
    id: "the-citron",
    title: "Thé vert + citron",
    anchor: /the vert|matcha/,
    partners: [{ re: /citron(?!nelle)|orange|agrume|pamplemousse/, label: "un trait de jus de citron" }],
    why: "Les catéchines du thé vert sont fragiles pendant la digestion. Dans une étude en laboratoire (digestion simulée), le jus d'agrume, surtout le citron, en a préservé beaucoup plus. L'effet dans le corps n'a pas été mesuré.",
    tip: "Ajoutez un trait de citron dans la tasse.",
    evidence: "préliminaire", source: "teaCitrus",
  },
  {
    id: "gingembre-curcuma",
    title: "Gingembre + curcuma",
    anchor: /gingembre/,
    partners: [{ re: /curcuma/, label: "une demi-cuillère de curcuma (avec du poivre)" }],
    why: "Ce sont deux épices étudiées pour leurs effets anti-inflammatoires, et toutes deux bien placées dans le DII. L'intérêt de les associer n'est montré que chez l'animal.",
    tip: "Râpez le gingembre frais et faites-le revenir avec le curcuma et le poivre.",
    warning: "En compléments (pas en cuisine), le gingembre pourrait renforcer l'effet des anticoagulants (données contradictoires) : par précaution, parlez-en à votre médecin.",
    evidence: "préliminaire", source: "gingerTurmeric", caution: { flare: "En poussée, allez-y doucement sur le gingembre, qui peut irriter." },
  },
  {
    id: "synbiotique",
    title: "Yaourt + fibres douces (avoine, banane, pomme cuite)",
    anchor: /yaourt|kefir|skyr/,
    partners: [{ re: /avoine|banane|compote|pomme|poire|\blin\b/, label: "des flocons d'avoine, une banane ou une compote" }],
    why: "Les ferments du yaourt profitent des fibres qui nourrissent le microbiote. L'idée vient des « synbiotiques », mais les essais portent sur des compléments précis, pas sur ce mélange d'aliments, et leurs effets sur l'inflammation sont modestes et variables.",
    tip: "Choisissez un yaourt nature, sans sucre ni édulcorant.",
    evidence: "préliminaire", source: "synbiotic",
    caution: {
      mici: "Dans la maladie de Crohn, les probiotiques n'ont pas montré d'efficacité : c'est un bon aliment, pas un traitement.",
      lactose: "Avec une intolérance au lactose, préférez un yaourt sans lactose ou au soja.",
      lowIodine: "Laitage : à éviter pendant le régime pauvre en iode.",
    },
  },
  {
    id: "lin-moulu",
    title: "Graines de lin moulues, pas entières",
    anchor: /\blin\b/,
    partners: [],
    why: "Dans un petit essai, le lin moulu a fait monter les oméga-3 végétaux (acide alpha-linolénique) dans le sang, pas les graines entières, qui traversent l'intestin sans être digérées. Le corps transforme peu ces oméga-3 végétaux en oméga-3 des poissons.",
    tip: "Moulez-les juste avant de les manger, ou achetez-les moulues et gardez-les au frais. Buvez un verre d'eau avec.",
    evidence: "modérée", source: "flaxGround",
    caution: { mici: "En poussée ou en cas de sténose (rétrécissement de l'intestin dans la maladie de Crohn), évitez les graines, même moulues." },
  },
];

// Associations qui freinent l'absorption ou posent un problème de sécurité.
export const CONFLICTS = [
  {
    id: "the-fer",
    title: "Thé, café ou infusion pendant un repas riche en fer végétal",
    anchor: join(PLANT_IRON, /epinard/),
    with: join(/\bthe\b|the vert|matcha|tisane|infusion/, COFFEE),
    why: "Les polyphénols du thé, du café et de beaucoup d'infusions réduisent fortement l'absorption du fer des végétaux pendant le repas. C'est surtout important si vous manquez de fer, ce qui est fréquent dans les MICI.",
    tip: "Buvez-les plutôt à distance des repas : attendre une heure réduit l'effet sans le supprimer.",
    evidence: "solide", source: "teaIron",
  },
  {
    id: "calcium-fer",
    title: "Laitages au même repas qu'un plat riche en fer",
    anchor: join(PLANT_IRON, /epinard|boudin|foie/),
    with: join(/yaourt|fromage|skyr|kefir/, MILK),
    why: "Le calcium réduit l'absorption du fer au cours d'un repas ; sur la durée, l'effet semble faible.",
    tip: "Si vous manquez de fer, gardez les laitages pour un autre moment de la journée.",
    evidence: "modérée", source: "calciumIron",
  },
  {
    id: "levothyrox",
    title: "Lévothyroxine : café, soja, laitages, fibres",
    anchor: join(/tofu|edamame|yaourt|fromage|avoine|son d'avoine|\blin\b/, SOY, MILK, COFFEE),
    with: null,
    profile: "thyroid",
    why: "Le café, le soja, les laitages et les fibres peuvent réduire l'absorption de la lévothyroxine et faire varier votre TSH. Les preuves sont limitées pour la plupart des aliments ; elles sont plus nettes pour le café et les compléments de calcium ou de fer.",
    tip: "Comprimé à jeun, 30 à 60 minutes avant le petit-déjeuner (ou au coucher, au moins 3 heures après le dîner). Café : au moins 60 minutes après le comprimé. Compléments de calcium ou de fer, antiacides : 4 heures d'écart. Pour le soja, les laitages et les fibres, le plus important est de garder des habitudes régulières ; refaites contrôler la TSH si vous les changez.",
    evidence: "modérée", source: "levoFood",
  },
  {
    id: "pamplemousse",
    title: "Pamplemousse (et pomelo, orange amère) et certains médicaments",
    anchor: /pamplemousse|pomelo|orange amere|bigarade/,
    with: null,
    why: "Le jus de pamplemousse augmente la quantité de certains médicaments dans le sang, dont le budésonide (utilisé dans les MICI), le tacrolimus, la ciclosporine et certaines statines.",
    tip: "Si vous prenez l'un de ces médicaments, évitez le pamplemousse et demandez conseil à votre pharmacien.",
    evidence: "solide", source: "grapefruit",
  },
  {
    id: "alcool-methotrexate",
    title: "Alcool et méthotrexate",
    anchor: /(?<!vinaigre de |levure de |sans )\b(vins?|bieres?|cidres?|alcool|aperitifs?)\b/,
    with: null,
    profile: "ra",
    why: "Le méthotrexate, souvent prescrit dans la polyarthrite, est toxique pour le foie ; l'alcool augmente ce risque.",
    tip: "Limitez fortement l'alcool et suivez les consignes de votre rhumatologue.",
    evidence: "solide", source: "mtxAlcohol",
  },
];

export const EVIDENCE_LABELS = {
  "solide": "Preuves solides",
  "modérée": "Preuves modérées",
  "préliminaire": "Preuves préliminaires",
};

/**
 * Associations d'une recette, à partir de son texte normalisé (sans accents, minuscules).
 * Renvoie celles qui sont réunies (present), celles qu'il suffit de compléter (suggest)
 * et les associations à espacer (conflicts).
 */
export function analyzeSynergies(text, profile = {}) {
  const present = [];
  const suggest = [];
  for (const s of SYNERGIES) {
    if (!s.anchor.test(text)) continue;
    const missing = s.partners.filter((p) => !p.re.test(text));
    const cautions = Object.entries(s.caution || {}).filter(([k]) => profile[k]).map(([, msg]) => msg);
    if (s.warning) cautions.push(s.warning);
    if (missing.length && s.neverSuggest) continue;
    (missing.length ? suggest : present).push({ ...s, missing, cautions });
  }
  const conflicts = CONFLICTS.filter((c) => c.anchor.test(text) && (c.with ? c.with.test(text) : true) && (!c.profile || profile[c.profile]));
  return { present, suggest, conflicts };
}
