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
};

export const SYNERGIES = [
  {
    id: "curcuma-poivre",
    title: "Curcuma + poivre noir + matière grasse",
    anchor: /curcuma|curry|colombo/,
    partners: [
      { re: /poivre/, label: "une pincée de poivre noir" },
      { re: /huile (d'|de )?(olive|colza|noix|lin)|avocat|noix|amande|noisette|sardine|maquereau|saumon|hareng|truite|tahini|sesame/, label: "un peu de bonne graisse (huile d'olive ou de colza, plutôt que beurre ou lait de coco)" },
    ],
    why: "Seul, le curcuma est très peu absorbé. La pipérine du poivre noir multiplie par vingt environ le passage de la curcumine dans le sang, et une matière grasse l'aide à se dissoudre. Choisissez une graisse insaturée (olive, colza, noix) : le beurre et le lait de coco font aussi l'affaire pour l'absorption, mais ils apportent des graisses saturées.",
    tip: "Ajoutez le curcuma et le poivre ensemble dans l'huile chaude, en début de cuisson.",
    evidence: "solide", source: "piperine",
  },
  {
    id: "carotenoides-gras",
    title: "Légumes orange, rouges ou verts + huile, et plutôt cuits",
    anchor: /carotte|potiron|butternut|patate douce|tomate|epinard|poivron rouge|courge(?!tte)|mache/,
    partners: [{ re: /huile (d'|de )?(olive|colza|noix|lin)|avocat|noix|amande|noisette|sardine|maquereau|saumon|hareng|truite|tahini|sesame|oeuf/, label: "un filet d'huile d'olive ou de colza" }],
    why: "Le bêta-carotène et le lycopène sont des pigments liposolubles : sans graisse dans le repas, on en absorbe très peu. La cuisson casse les parois des cellules et les libère.",
    tip: "Une cuillère d'huile d'olive ou de colza suffit, plutôt que du beurre. Pour la tomate, la cuisson avec l'huile d'olive fait le plus de différence.",
    evidence: "solide", source: "carotenoidFat",
  },
  {
    id: "fer-vitamine-c",
    title: "Fer végétal + vitamine C",
    anchor: /lentille|pois chiche|haricot|tofu|epinard|quinoa|sarrasin|graines de courge/,
    partners: [{ re: /citron|persil|poivron|kiwi|orange|brocoli|chou|fraise|tomate|coriandre/, label: "du citron, du persil, du poivron ou un kiwi en dessert" }],
    why: "Le fer des végétaux est mal absorbé ; la vitamine C prise au même repas peut doubler ou tripler son absorption. Utile dans les MICI, où l'anémie par manque de fer est fréquente.",
    tip: "Un filet de citron sur le plat, du persil frais ou un fruit riche en vitamine C au dessert.",
    evidence: "solide", source: "ironVitC",
  },
  {
    id: "cruciferes-moutarde",
    title: "Brocoli ou chou + graines de moutarde, roquette ou radis",
    anchor: /brocoli|chou|choux de bruxelles/,
    partners: [{ re: /moutarde|roquette|radis|cresson|raifort|wasabi/, label: "une pincée de graines ou de poudre de moutarde (ou un peu de roquette crue)" }],
    why: "Le sulforaphane du brocoli se forme grâce à une enzyme que la cuisson et la surgélation détruisent. La moutarde, la roquette ou le radis crus en apportent et relancent sa production.",
    tip: "Cuisez le brocoli 3 à 4 minutes à la vapeur seulement, puis ajoutez la moutarde au moment de servir.",
    evidence: "modérée", source: "myrosinase", caution: { flare: "En poussée, les crucifères sont souvent mal tolérées : réservez cette association aux périodes calmes." },
  },
  {
    id: "ail-repos",
    title: "Ail haché, puis 10 minutes de repos avant cuisson",
    anchor: /\bail\b|ail des ours|persillade|pistou/,
    partners: [],
    why: "En hachant l'ail, on déclenche la formation de l'allicine et de ses dérivés. Le cuire tout de suite arrête la réaction ; quelques minutes d'attente préservent ces composés.",
    tip: "Hachez ou écrasez l'ail en premier, puis préparez le reste de la recette avant de le cuire.",
    evidence: "préliminaire", source: "garlic",
  },
  {
    id: "the-citron",
    title: "Thé vert + citron",
    anchor: /the vert|matcha/,
    partners: [{ re: /citron|orange|agrume|pamplemousse/, label: "un trait de jus de citron" }],
    why: "Les catéchines du thé vert sont fragiles pendant la digestion. Dans une étude in vitro, le jus d'agrume en a préservé beaucoup plus.",
    tip: "Ajoutez le citron une fois le thé un peu refroidi.",
    evidence: "préliminaire", source: "teaCitrus",
  },
  {
    id: "gingembre-curcuma",
    title: "Gingembre + curcuma",
    anchor: /gingembre/,
    partners: [{ re: /curcuma/, label: "une demi-cuillère de curcuma (avec du poivre)" }],
    why: "Ce sont les deux épices les plus anti-inflammatoires du DII, et elles agissent sur des voies en partie différentes. L'effet combiné est surtout montré chez l'animal.",
    tip: "Râpez le gingembre frais et faites-le revenir avec le curcuma et le poivre.",
    evidence: "préliminaire", source: "gingerTurmeric", caution: { flare: "En poussée, allez-y doucement sur le gingembre, qui peut irriter." },
  },
  {
    id: "synbiotique",
    title: "Yaourt + fibres douces (avoine, banane, pomme cuite)",
    anchor: /yaourt|kefir|skyr/,
    partners: [{ re: /avoine|banane|compote|pomme|poire|lin/, label: "des flocons d'avoine, une banane ou une compote" }],
    why: "Les ferments du yaourt (probiotiques) profitent des fibres qui nourrissent le microbiote (prébiotiques). Cette combinaison est associée à une meilleure barrière intestinale ; les résultats sur l'inflammation sont encourageants mais variables.",
    tip: "Choisissez un yaourt nature au lait entier ou demi-écrémé, sans sucre ni édulcorant.",
    evidence: "modérée", source: "synbiotic",
    caution: { lactose: "Avec une intolérance au lactose, préférez un yaourt sans lactose ou au soja.", lowIodine: "Laitage : à éviter pendant le régime pauvre en iode." },
  },
  {
    id: "lin-moulu",
    title: "Graines de lin moulues, pas entières",
    anchor: /\blin\b/,
    partners: [],
    why: "Entières, les graines de lin traversent l'intestin sans être digérées. Moulues, elles libèrent leurs oméga-3 (acide alpha-linolénique).",
    tip: "Moulez-les au moulin à café juste avant de les manger, ou achetez-les moulues et gardez-les au frais.",
    evidence: "solide", source: "flaxGround", caution: { flare: "En poussée, évitez les graines, même moulues." },
  },
];

// Associations qui freinent l'absorption : à espacer.
export const CONFLICTS = [
  {
    id: "the-fer",
    title: "Thé ou café pendant un repas riche en fer végétal",
    anchor: /lentille|pois chiche|haricot|tofu|epinard|quinoa/,
    with: /\bthe\b|the vert|cafe|matcha/,
    why: "Les tanins du thé et du café réduisent fortement l'absorption du fer des végétaux.",
    tip: "Buvez-les au moins une heure après le repas.",
    evidence: "solide", source: "teaIron",
  },
  {
    id: "levothyrox",
    title: "Lévothyroxine et soja, café, laitages, fibres ou fer",
    anchor: /tofu|soja|edamame|cafe|yaourt|fromage|avoine|lin|lentille|pois chiche|epinard/,
    with: null,
    profile: "thyroid",
    why: "Ces aliments peuvent réduire l'absorption de la lévothyroxine et faire varier votre TSH.",
    tip: "Prenez le comprimé à jeun et gardez environ quatre heures d'écart avec ce repas, ou mangez-le à heure régulière pour que votre dose reste adaptée.",
    evidence: "solide", source: "levoFood",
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
    (missing.length ? suggest : present).push({ ...s, missing, cautions });
  }
  const conflicts = CONFLICTS.filter((c) => c.anchor.test(text) && (c.with ? c.with.test(text) : true) && (!c.profile || profile[c.profile]));
  return { present, suggest, conflicts };
}
