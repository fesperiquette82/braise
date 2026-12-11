// Recettes de Douce Assiette. Les ingrédients emballés renvoient à une catégorie Open Food Facts :
// de vrais produits (avec code-barres) y sont présélectionnés par tools/build-recipe-products.mjs.
// flare : compatible avec une poussée de MICI (pauvre en fibres, aliments cuits, pelés ou mixés).
// lowIodine : compatible avec un régime pauvre en iode (pas de laitage, œuf, produit de la mer, algue).

export const INGREDIENTS = {
  oats: { label: "Flocons d'avoine", tags: ["en:rolled-oats"], name: /avoine/, exclude: /miel|chocolat|fruits|muesli|granola/ },
  walnuts: { label: "Cerneaux de noix", tags: ["en:walnut-kernels", "en:shelled-walnuts", "en:walnuts"], name: /noix/, exclude: /coco|cajou|melange|macadamia|pecan|bresil/ },
  sardines: { label: "Sardines à l'huile d'olive", tags: ["en:sardines-in-olive-oil", "en:sardines"], name: /sardine/, exclude: /piment|tomate|citron|sauce|beurre|escabeche|pimente/ },
  basmati: { label: "Riz basmati", tags: ["en:basmati-rices", "en:white-rices"], name: /basmati/, exclude: /cuisine|express|micro|poulet|legumes/ },
  oliveOil: { label: "Huile d'olive vierge extra", tags: ["en:extra-virgin-olive-oils", "en:olive-oils"], name: /olive/, exclude: /spray|aromatis|ail|basilic|citron|truffe/ },
  rapeseedOil: { label: "Huile de colza", tags: ["en:rapeseed-oils", "en:colza-oils"], name: /colza/, exclude: /melange|spray/ },
  lentils: { label: "Lentilles vertes", tags: ["en:green-lentils", "en:lentils", "en:dried-lentils"], name: /lentille/, exclude: /cuisine|salade|plat|saucisse|curry|soupe/ },
  pasta: { label: "Pâtes de blé dur", tags: ["en:durum-wheat-pasta", "en:pastas"], name: /penne|spaghetti|fusilli|coquillette|torsade|pates|macaroni|tagliatelle|farfalle/, exclude: /sauce|bolognaise|carbonara|cuisine|plat|farcie|ravioli/ },
  chicken: { label: "Blanc de poulet", tags: ["en:chicken-breasts", "en:chicken-breast-fillets", "en:chickens"], name: /poulet/, exclude: /miel|sauce|pane|cordon|nugget|roti|semoule|curry|marin|tikka|kebab|cuisine|plat|saucisse|aiguillettes? de poulet a/ },
  chickpeas: { label: "Pois chiches cuits", tags: ["en:canned-chickpeas", "en:chickpeas"], name: /pois chiche|chickpea/, exclude: /houmous|hummus|curry|salade|plat|epice/ },
  tahini: { label: "Purée de sésame (tahini)", tags: ["en:tahini", "en:sesame-pastes", "en:sesame-butters"], name: /tahin|sesame/, exclude: /halva|biscuit|barre/ },
  mackerel: { label: "Filets de maquereau", tags: ["en:mackerel-fillets", "en:mackerels"], name: /maquereau/, exclude: /moutarde|tomate|sauce|escabeche|poivre|citron|curry|piment|vin blanc/ },
  eggs: { label: "Œufs", tags: ["en:chicken-eggs", "en:eggs"], name: /oeuf/, exclude: /chocolat|paques|pates|mayonnaise/ },
  spinach: { label: "Épinards hachés surgelés", tags: ["en:frozen-spinachs", "en:frozen-spinach", "en:spinachs"], name: /epinard/, exclude: /creme|gratin|lasagne|feuillete|quiche/ },
  yogurt: { label: "Yaourt nature", tags: ["en:plain-yogurts", "en:natural-yogurts", "en:yogurts"], name: /yaourt|yogourt/, exclude: /sucre|vanille|fruit|fraise|citron|miel|grec|chocolat|brebis|chevre/ },
  compote: { label: "Compote de pommes sans sucres ajoutés", tags: ["en:apple-compotes-without-added-sugar", "en:compotes-without-added-sugar", "en:apple-compotes"], name: /compote|puree|dessert/, exclude: /framboise|fraise|poire|abricot|peche|banane|mangue|vanille|cannelle|chataigne/ },
  quinoa: { label: "Quinoa", tags: ["en:quinoa", "en:quinoas"], name: /quinoa/, exclude: /lentille|boulgour|melange|sarrasin|millet|riz|salade|cuisine|plat/ },
  wholemealBread: { label: "Pain complet", tags: ["en:wholemeal-breads", "en:whole-wheat-breads"], name: /pain/, exclude: /burger|hot dog|mie brioche|brioche/ },
  flax: { label: "Graines de lin", tags: ["en:flax-seeds", "en:linseeds"], name: /\blin\b/, exclude: /melange|tournesol|courge|chia/ },
  tofu: { label: "Tofu nature", tags: ["en:plain-tofu", "en:tofu", "en:tofus"], name: /tofu/, exclude: /fume|grille|sesame|rosso|basilic|herbe|curry|olive|tomate|soyeux|dessert|marine/ },
  broth: { label: "Bouillon de légumes", tags: ["en:vegetable-broths", "en:vegetable-stock-cubes", "en:broths"], name: /bouillon/, exclude: /boeuf|poulet|volaille|poisson|crevette/ },
  salt: { label: "Sel non iodé", tags: ["en:sea-salts", "en:salts"], name: /\bsel\b/, exclude: /chips|iod|herbamare|aromat|diet|biscuit|poivre|cacahuete|amande|crackers?|caramel|beurre|graines/ },
};

export const RECIPES = [
  {
    id: "riz-poulet-courgettes", title: "Riz basmati, poulet et courgettes fondantes", time: 25, servings: 2,
    flare: true, lowIodine: true,
    intro: "Un plat doux, pauvre en fibres, qui convient aussi au régime pauvre en iode avec un sel non iodé.",
    items: [
      { key: "basmati", qty: "150 g" }, { key: "chicken", qty: "250 g" }, { key: "oliveOil", qty: "2 c. à soupe" },
      { key: "salt", qty: "1 pincée" },
      { fresh: "Courgettes", qty: "2", note: "pelées et épépinées en poussée" },
    ],
    steps: [
      "Rincez le riz et faites-le cuire 11 minutes dans l'eau bouillante.",
      "Coupez les courgettes pelées en dés et faites-les fondre 10 minutes à couvert avec 1 cuillère d'huile d'olive.",
      "Faites dorer le poulet coupé en lamelles dans le reste de l'huile, 6 à 8 minutes.",
      "Mélangez le tout, salez légèrement.",
    ],
  },
  {
    id: "pates-saumon", title: "Pâtes au saumon et à l'huile d'olive", time: 20, servings: 2,
    flare: true, lowIodine: false,
    intro: "Pâtes blanches bien cuites et poisson gras : riche en oméga-3 et facile à digérer.",
    items: [
      { key: "pasta", qty: "180 g" }, { key: "oliveOil", qty: "2 c. à soupe" },
      { fresh: "Pavé de saumon", qty: "250 g" }, { fresh: "Citron", qty: "½", note: "facultatif en poussée" },
    ],
    steps: [
      "Faites cuire les pâtes un peu au-delà du temps indiqué.",
      "Faites cuire le saumon à la vapeur ou à la poêle 8 minutes, puis émiettez-le.",
      "Mélangez pâtes, saumon et huile d'olive ; ajoutez quelques gouttes de citron si vous le tolérez.",
    ],
  },
  {
    id: "maquereau-puree-carottes", title: "Maquereau et purée de carottes", time: 30, servings: 2,
    flare: true, lowIodine: false,
    intro: "Carottes cuites et mixées, poisson gras : un classique des périodes difficiles, et du modèle méditerranéen.",
    items: [
      { key: "mackerel", qty: "1 boîte" }, { key: "oliveOil", qty: "1 c. à soupe" },
      { fresh: "Carottes", qty: "500 g" }, { fresh: "Pommes de terre", qty: "2" },
    ],
    steps: [
      "Épluchez carottes et pommes de terre, coupez-les en morceaux et faites-les cuire 20 minutes à l'eau.",
      "Mixez avec l'huile d'olive et un peu d'eau de cuisson.",
      "Servez avec les filets de maquereau égouttés.",
    ],
  },
  {
    id: "yaourt-compote", title: "Yaourt nature et compote de pommes", time: 2, servings: 1,
    flare: true, lowIodine: false,
    intro: "Un dessert ou un goûter simple. En cas d'intolérance au lactose, choisissez un yaourt sans lactose.",
    items: [{ key: "yogurt", qty: "1" }, { key: "compote", qty: "100 g" }],
    steps: ["Versez la compote sur le yaourt. C'est prêt."],
  },
  {
    id: "poulet-pommes-de-terre", title: "Poulet et pommes de terre au four", time: 45, servings: 2,
    flare: true, lowIodine: true,
    intro: "Sans laitage, œuf ni poisson : adapté au régime pauvre en iode, et doux en poussée si les pommes de terre sont pelées.",
    items: [
      { key: "chicken", qty: "300 g" }, { key: "oliveOil", qty: "2 c. à soupe" }, { key: "salt", qty: "1 pincée" },
      { fresh: "Pommes de terre", qty: "4", note: "pelées" }, { fresh: "Romarin ou thym", qty: "1 branche" },
    ],
    steps: [
      "Préchauffez le four à 200 °C.",
      "Coupez les pommes de terre pelées en quartiers, mélangez-les avec l'huile, le sel et les herbes.",
      "Enfournez 20 minutes, ajoutez le poulet, poursuivez 20 minutes.",
    ],
  },
  {
    id: "soupe-potiron", title: "Velouté de potiron au gingembre", time: 35, servings: 4,
    flare: true, lowIodine: false,
    intro: "Mixé, il reste doux pour l'intestin ; le gingembre est l'un des aliments les plus anti-inflammatoires du DII.",
    items: [
      { key: "broth", qty: "1 l" }, { key: "oliveOil", qty: "1 c. à soupe" },
      { fresh: "Potiron", qty: "1 kg" }, { fresh: "Gingembre frais", qty: "1 morceau de 2 cm", note: "à réduire en poussée" },
    ],
    steps: [
      "Épluchez le potiron, coupez-le en cubes.",
      "Faites-le revenir 5 minutes dans l'huile avec le gingembre râpé.",
      "Couvrez de bouillon, laissez cuire 25 minutes et mixez finement.",
    ],
  },
  {
    id: "porridge", title: "Porridge avoine, banane et noix", time: 10, servings: 1,
    flare: false, lowIodine: true,
    intro: "Fibres, magnésium et oméga-3 végétaux pour bien démarrer la journée (hors poussée).",
    items: [
      { key: "oats", qty: "50 g" }, { key: "walnuts", qty: "15 g" },
      { fresh: "Banane", qty: "1" }, { fresh: "Eau ou boisson végétale", qty: "250 ml" }, { fresh: "Cannelle", qty: "1 pincée" },
    ],
    steps: [
      "Faites chauffer les flocons dans l'eau 4 à 5 minutes en remuant.",
      "Ajoutez la banane en rondelles, les noix concassées et la cannelle.",
    ],
  },
  {
    id: "salade-lentilles", title: "Salade de lentilles à l'huile de colza", time: 30, servings: 3,
    flare: false, lowIodine: true,
    intro: "Légumineuses et oméga-3 de l'huile de colza : une base anti-inflammatoire économique.",
    items: [
      { key: "lentils", qty: "200 g" }, { key: "rapeseedOil", qty: "3 c. à soupe" }, { key: "salt", qty: "1 pincée" },
      { fresh: "Échalote", qty: "1" }, { fresh: "Persil", qty: "1 bouquet" }, { fresh: "Vinaigre de cidre", qty: "1 c. à soupe" },
    ],
    steps: [
      "Faites cuire les lentilles 20 à 25 minutes dans l'eau non salée, égouttez.",
      "Préparez la vinaigrette : huile de colza, vinaigre, échalote ciselée, sel.",
      "Mélangez les lentilles tièdes avec la vinaigrette et le persil.",
    ],
  },
  {
    id: "houmous", title: "Houmous maison et crudités", time: 10, servings: 4,
    flare: false, lowIodine: true,
    intro: "Bien plus simple que les houmous industriels, et sans additifs.",
    items: [
      { key: "chickpeas", qty: "400 g" }, { key: "tahini", qty: "2 c. à soupe" }, { key: "oliveOil", qty: "3 c. à soupe" },
      { fresh: "Citron", qty: "1" }, { fresh: "Ail", qty: "1 gousse" }, { fresh: "Carottes, concombre", qty: "pour tremper" },
    ],
    steps: [
      "Égouttez les pois chiches en gardant un peu de jus.",
      "Mixez-les avec le tahini, le jus de citron, l'ail, l'huile et 3 cuillères de jus.",
      "Servez avec des bâtonnets de légumes.",
    ],
  },
  {
    id: "sardines-riz", title: "Sardines, riz et salade verte", time: 15, servings: 2,
    flare: false, lowIodine: false,
    intro: "Le duo poisson gras et huile d'olive, au cœur du modèle méditerranéen conseillé dans la polyarthrite.",
    items: [
      { key: "sardines", qty: "1 boîte" }, { key: "basmati", qty: "120 g" }, { key: "oliveOil", qty: "1 c. à soupe" },
      { fresh: "Salade verte", qty: "1 poignée" }, { fresh: "Citron", qty: "½" },
    ],
    steps: [
      "Faites cuire le riz.",
      "Servez avec les sardines, la salade assaisonnée d'huile d'olive et de citron.",
    ],
  },
  {
    id: "bowl-quinoa", title: "Bowl quinoa, pois chiches et légumes rôtis au curcuma", time: 35, servings: 2,
    flare: false, lowIodine: true,
    intro: "Céréale complète, légumineuse, légumes et curcuma : presque tous les leviers anti-inflammatoires réunis.",
    items: [
      { key: "quinoa", qty: "120 g" }, { key: "chickpeas", qty: "200 g" }, { key: "oliveOil", qty: "2 c. à soupe" },
      { fresh: "Patate douce", qty: "1" }, { fresh: "Brocoli", qty: "½" }, { fresh: "Curcuma, poivre", qty: "1 c. à café" },
    ],
    steps: [
      "Préchauffez le four à 200 °C. Coupez patate douce et brocoli, mélangez avec l'huile, le curcuma et le poivre.",
      "Enfournez 25 minutes avec les pois chiches égouttés.",
      "Pendant ce temps, faites cuire le quinoa 12 minutes. Assemblez.",
    ],
  },
  {
    id: "tartine-avocat", title: "Tartine pain complet, avocat et graines de lin", time: 5, servings: 1,
    flare: false, lowIodine: true,
    intro: "Un petit-déjeuner salé riche en fibres et en bons acides gras.",
    items: [
      { key: "wholemealBread", qty: "2 tranches" }, { key: "flax", qty: "1 c. à soupe" },
      { fresh: "Avocat", qty: "½" }, { fresh: "Citron", qty: "quelques gouttes" },
    ],
    steps: ["Écrasez l'avocat avec le citron, tartinez, parsemez de graines de lin moulues."],
  },
  {
    id: "tofu-riz-brocoli", title: "Tofu sauté, riz et brocoli", time: 25, servings: 2,
    flare: false, lowIodine: true,
    intro: "Isoflavones du soja et légumes verts. Avec une thyroïde opérée, prenez ce plat à distance du Levothyrox.",
    items: [
      { key: "tofu", qty: "200 g" }, { key: "basmati", qty: "120 g" }, { key: "rapeseedOil", qty: "1 c. à soupe" },
      { fresh: "Brocoli", qty: "1" }, { fresh: "Gingembre, ail", qty: "au goût" },
    ],
    steps: [
      "Faites cuire le riz. Faites cuire le brocoli 5 minutes à la vapeur.",
      "Coupez le tofu en cubes et faites-le dorer dans l'huile avec l'ail et le gingembre.",
      "Ajoutez le brocoli, mélangez 2 minutes, servez avec le riz.",
    ],
  },
  {
    id: "omelette-epinards", title: "Omelette aux épinards", time: 15, servings: 2,
    flare: false, lowIodine: false,
    intro: "Rapide, riche en magnésium et en vitamines.",
    items: [
      { key: "eggs", qty: "4" }, { key: "spinach", qty: "200 g" }, { key: "oliveOil", qty: "1 c. à soupe" },
    ],
    steps: [
      "Faites décongeler et revenir les épinards dans l'huile 5 minutes.",
      "Versez les œufs battus, laissez prendre à feu doux.",
    ],
  },
];
