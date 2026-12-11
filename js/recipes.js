// Recettes de Douce Assiette. Les ingrédients emballés renvoient à une catégorie Open Food Facts :
// de vrais produits (avec code-barres) y sont présélectionnés par tools/build-recipe-products.mjs.
// flare : compatible avec une poussée de MICI (pauvre en fibres, aliments cuits, pelés ou mixés).
// lowIodine : compatible avec un régime pauvre en iode (pas de laitage, œuf, produit de la mer, algue, soja, sel de mer ni sel iodé).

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
  salt: { label: "Sel fin non iodé", tags: ["en:table-salts", "en:salts"], name: /\bsel\b/, exclude: /chips|iod|herbamare|aromat|diet|biscuit|poivre|cacahuete|amande|crackers?|caramel|beurre|graines|de mer|marin|guerande|fleur de sel|camargue|noirmoutier|ile de re|celeri|ail|sodium|potassium|reduit|allege/, excludeIngredients: /iod|potassium/ },
  almonds: { label: "Amandes nature", tags: ["en:almonds", "en:shelled-almonds"], name: /amande/, exclude: /sale|chocolat|caramel|miel|poudre|effile|puree|lait|boisson|pate|drage|biscuit|fume|tamari|melange/ },
  darkChocolate: { label: "Chocolat noir 70 % minimum", tags: ["en:dark-chocolates-70", "en:extra-dark-chocolates", "en:dark-chocolates"], name: /noir|cacao|dark/, exclude: /lait|praline|caramel|orange|menthe|noisette|amande|fourre|biscuit|\bsel\b|piment|cookie|gateau|dessert|cuisine|patissier|riz souffle|quinoa/ },
  riceCakes: { label: "Galettes de riz soufflé", tags: ["en:puffed-rice-cakes", "en:rice-cakes"], name: /galette|riz souffle/, exclude: /chocolat|caramel|yaourt|fromage|tomate|paprika|sarrasin|\bmais\b|quinoa|lentille|chia|pois|sesame/ },
  redLentils: { label: "Lentilles corail", tags: ["en:red-lentils", "en:coral-lentils"], name: /corail|lentilles? rouges?|red lentil/, exclude: /cuisine|dahl|dhal|soupe|plat|pates|curry|salade|veloute|farine|chips|galette|melange|sarrasin|boulg|quinoa|riz/ },
  sandwichBread: { label: "Pain de mie nature", tags: ["en:white-sandwich-breads", "en:sandwich-breads", "en:sliced-breads"], name: /pain de mie/, exclude: /complet|cereale|seigle|brioch|graine|epeautre|\bson\b|nordique|multi|sarrasin|chocolat|campagne|lin\b/ },
};

export const MEALS = [
  ["petitDej", "Petit-déjeuner"],
  ["dejeuner", "Déjeuner"],
  ["collation", "Collation"],
  ["diner", "Dîner"],
];

export const RECIPES = [
  {
    id: "riz-poulet-courgettes", title: "Riz basmati, poulet et courgettes fondantes", time: 25, servings: 2,
    meals: ["dejeuner", "diner"],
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
    meals: ["dejeuner", "diner"],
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
    meals: ["dejeuner", "diner"],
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
    meals: ["petitDej", "collation"],
    flare: true, lowIodine: false,
    intro: "Un dessert ou un goûter simple. En cas d'intolérance au lactose, choisissez un yaourt sans lactose.",
    items: [{ key: "yogurt", qty: "1" }, { key: "compote", qty: "100 g" }],
    steps: ["Versez la compote sur le yaourt. C'est prêt."],
  },
  {
    id: "poulet-pommes-de-terre", title: "Poulet et pommes de terre au four", time: 45, servings: 2,
    meals: ["dejeuner", "diner"],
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
    meals: ["diner"],
    flare: true, lowIodine: false,
    intro: "Mixé, il reste doux pour l'intestin ; le gingembre fait partie des composants anti-inflammatoires du DII.",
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
    meals: ["petitDej"],
    flare: false, lowIodine: true,
    intro: "Fibres, magnésium et oméga-3 végétaux pour bien démarrer la journée (hors poussée).",
    items: [
      { key: "oats", qty: "50 g" }, { key: "walnuts", qty: "15 g" },
      { fresh: "Banane", qty: "1" }, { fresh: "Eau ou boisson végétale", qty: "250 ml", note: "pour le régime pauvre en iode : eau, ou boisson végétale sans soja et non enrichie en iode" }, { fresh: "Cannelle", qty: "1 pincée" },
    ],
    steps: [
      "Faites chauffer les flocons dans l'eau 4 à 5 minutes en remuant.",
      "Ajoutez la banane en rondelles, les noix concassées et la cannelle.",
    ],
  },
  {
    id: "salade-lentilles", title: "Salade de lentilles à l'huile de colza", time: 30, servings: 3,
    meals: ["dejeuner"],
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
    meals: ["collation", "dejeuner"],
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
    meals: ["dejeuner", "diner"],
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
    meals: ["dejeuner"],
    flare: false, lowIodine: true,
    intro: "Quinoa (pseudo-céréale riche en fibres), légumineuse, légumes et curcuma réunis dans un même plat.",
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
    meals: ["petitDej", "collation"],
    flare: false, lowIodine: true,
    intro: "Un petit-déjeuner salé riche en fibres et en bons acides gras.",
    items: [
      { key: "wholemealBread", qty: "2 tranches", note: "régime pauvre en iode : vérifiez l'étiquette (ni lait, ni sel iodé, ni sel de mer)" }, { key: "flax", qty: "1 c. à soupe" },
      { fresh: "Avocat", qty: "½" }, { fresh: "Citron", qty: "quelques gouttes" },
    ],
    steps: ["Écrasez l'avocat avec le citron, tartinez, parsemez de graines de lin moulues."],
  },
  {
    id: "tofu-riz-brocoli", title: "Tofu sauté, riz et brocoli", time: 25, servings: 2,
    meals: ["dejeuner", "diner"],
    flare: false, lowIodine: false,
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
    meals: ["diner", "dejeuner"],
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
  {
    id: "muesli-maison", title: "Muesli maison : avoine, noix, lin et fruits rouges", time: 5, servings: 1,
    meals: ["petitDej"],
    flare: false, lowIodine: false,
    intro: "Fibres, oméga-3 végétaux (noix, lin) et anthocyanes des fruits rouges, sans sucre ajouté.",
    items: [
      { key: "oats", qty: "50 g" }, { key: "walnuts", qty: "15 g" }, { key: "flax", qty: "1 c. à soupe, moulues" },
      { key: "yogurt", qty: "1 pot" }, { fresh: "Myrtilles ou framboises", qty: "1 poignée", note: "surgelées, c'est très bien" },
    ],
    steps: [
      "Mélangez les flocons, les noix concassées et les graines de lin moulues.",
      "Ajoutez le yaourt et les fruits rouges. Laissez reposer 5 minutes si vous aimez les flocons plus tendres.",
    ],
  },
  {
    id: "oeufs-brouilles", title: "Œufs brouillés, pain de mie grillé et compote", time: 10, servings: 1,
    meals: ["petitDej", "diner"],
    flare: true, lowIodine: false,
    intro: "Un petit-déjeuner salé, doux et pauvre en fibres, qui tient bien au corps pendant une poussée.",
    items: [
      { key: "eggs", qty: "2" }, { key: "sandwichBread", qty: "2 tranches" }, { key: "oliveOil", qty: "1 c. à café" },
      { key: "compote", qty: "1 pot" },
    ],
    steps: [
      "Battez les œufs avec une pincée de sel.",
      "Faites-les cuire à feu doux dans l'huile en remuant sans cesse, retirez-les encore crémeux.",
      "Servez avec le pain grillé, et la compote en dessert.",
    ],
  },
  {
    id: "noix-chocolat", title: "Noix, carré de chocolat noir et pomme", time: 2, servings: 1,
    meals: ["collation"],
    flare: false, lowIodine: true,
    intro: "La collation anti-fringale : oméga-3 des noix, flavanols du cacao, fibres de la pomme.",
    items: [
      { key: "walnuts", qty: "6 cerneaux" }, { key: "darkChocolate", qty: "2 carrés", note: "" },
      { fresh: "Pomme", qty: "1" },
    ],
    steps: ["Croquez la pomme avec sa peau, les noix et le chocolat. Pour le régime pauvre en iode, choisissez un chocolat sans lait."],
  },
  {
    id: "galettes-compote", title: "Galettes de riz et compote de pommes", time: 2, servings: 1,
    meals: ["collation"],
    flare: true, lowIodine: true,
    intro: "Une collation très digeste, adaptée aux jours de poussée et au régime pauvre en iode.",
    items: [{ key: "riceCakes", qty: "2 galettes", note: "en poussée, préférez des galettes de riz blanc plutôt que complet" }, { key: "compote", qty: "1 pot" }],
    steps: ["Tartinez les galettes de compote, ou mangez-les à côté."],
  },
  {
    id: "amandes-the", title: "Amandes et thé vert", time: 5, servings: 1,
    meals: ["collation"],
    flare: false, lowIodine: true,
    intro: "Magnésium et vitamine E des amandes, catéchines du thé vert.",
    items: [{ key: "almonds", qty: "1 poignée (20 g)" }, { fresh: "Thé vert", qty: "1 tasse", note: "si vous prenez de la lévothyroxine, au moins 60 minutes après le comprimé" }],
    steps: ["Faites infuser le thé 2 à 3 minutes dans une eau à 80 °C, servez avec les amandes."],
  },
  {
    id: "dahl-corail", title: "Dahl de lentilles corail au curcuma", time: 30, servings: 3,
    meals: ["dejeuner", "diner"],
    flare: false, lowIodine: true,
    intro: "Curcuma, gingembre et légumineuses : plusieurs composants anti-inflammatoires du DII dans un même plat.",
    items: [
      { key: "redLentils", qty: "200 g" }, { key: "basmati", qty: "150 g" }, { key: "oliveOil", qty: "1 c. à soupe" },
      { key: "broth", qty: "1 cube", note: "régime pauvre en iode : vérifiez l'étiquette (ni sel iodé, ni sel de mer, ni lait, ni soja)" },
      { fresh: "Oignon, carotte", qty: "1 de chaque" }, { fresh: "Curcuma, gingembre, poivre", qty: "1 c. à café de curcuma" },
    ],
    steps: [
      "Faites revenir l'oignon et la carotte émincés dans l'huile avec le curcuma, le gingembre et le poivre.",
      "Ajoutez les lentilles rincées, 70 cl d'eau et le bouillon. Laissez cuire 20 minutes en remuant.",
      "Pendant ce temps, faites cuire le riz. Servez le dahl sur le riz.",
    ],
  },
  {
    id: "cabillaud-papillote", title: "Cabillaud en papillote, riz et carottes", time: 25, servings: 2,
    meals: ["diner", "dejeuner"],
    flare: true, lowIodine: false,
    intro: "Poisson maigre et légumes bien cuits : un dîner léger et digeste.",
    items: [
      { key: "basmati", qty: "120 g" }, { key: "oliveOil", qty: "1 c. à soupe" }, { key: "salt", qty: "1 pincée" },
      { fresh: "Dos de cabillaud", qty: "2" }, { fresh: "Carottes", qty: "3", note: "pelées" },
    ],
    steps: [
      "Coupez les carottes en fines rondelles et faites-les cuire 10 minutes à la vapeur.",
      "Déposez chaque dos de cabillaud sur du papier cuisson avec les carottes et un filet d'huile, fermez.",
      "Enfournez 12 minutes à 200 °C. Servez avec le riz.",
    ],
  },
];
