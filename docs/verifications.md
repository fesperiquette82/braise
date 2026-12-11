# Relectures indépendantes du contenu santé

Chaque relecture par l'agent `verificateur-sante` est consignée ici.

## 11 décembre 2026 : première relecture complète

Périmètre : `js/reference.js` (DII, listes d'aliments, EDIP), `js/synergies.js` (associations), `js/profiles.js`, `js/rules.js`, `js/recipes.js`.
Contexte : la relecture fait suite à une incohérence repérée à l'usage (lait de coco accepté comme « bonne graisse » dans une association alors qu'il figure parmi les graisses saturées).

### Valeurs DII et listes d'aliments (`js/reference.js`)

Limite : le vérificateur n'a pas pu ouvrir les articles (PubMed et PMC sont bloqués par le réseau de la session). Il s'est appuyé sur des recherches web et sur sa connaissance de l'article de Shivappa (2014).

- Valeurs DII : les 43 valeurs présentes sont jugées correctes. Il en manquait 2, ajoutées : flavanones (−0,250) et eugénol (−0,140).
- Corrigé dans les listes d'aliments :
  - acides gras trans : surtout d'origine naturelle (ruminants) en France ;
  - énergie : c'est l'apport calorique total qui compte ;
  - vitamine A : « surtout le β-carotène » était faux ;
  - aliments retirés car pauvres en ce nutriment : foie (vitamine D), mâche et pourpier (oméga-3), banane (magnésium), café (niacine), épinards (B2), cerises, raisin et haricots verts (flavonols) ;
  - nuances ajoutées : épinards et fer, agrumes et folates, cousins de l'oignon et de l'ail ;
  - fibres et MICI : ne pas les supprimer par principe, les restreindre seulement en cas de sténose (ESPEN) ;
  - soja et lévothyroxine : le délai de « quatre heures » n'est pas officiel, remplacé par « à distance, et en parler au médecin » ;
  - curcuma : à doses culinaires, l'effet reste modeste ;
  - alcool : libellé corrigé, rappel qu'il est cancérogène ;
  - EDIP : correct ; nuance ajoutée sur la bière et le vin.

### Associations (`js/synergies.js`)

Limite : PubMed n'était pas accessible. Les 10 articles cités ont été retrouvés par recherche web (résumés), et ils existent bien.

- Bug corrigé : « cuillère à café » déclenchait les alertes « café ».
- Autres détections corrigées :
  - « noix de muscade » et « noix de coco » ne comptent plus comme bonnes graisses ;
  - le poivre de Cayenne, du Sichuan et le poivre rose ne comptent plus comme poivre noir ;
  - « lin » ne se déclenche plus dans « linguine » ;
  - « haricots verts » ne comptent plus comme source de fer ;
  - « citronnelle » ne compte plus comme citron, et le persil ou la tomate ne comptent plus comme sources de vitamine C.
- Curcuma + poivre : le facteur « 20 » vient d'une petite étude ancienne à forte dose. Preuves revues à « modérées », et ajout d'une mise en garde sur les compléments (foie, interactions).
- Fer + vitamine C : effet net au cours d'un repas, modeste sur les réserves. Preuves revues à « modérées ».
- Gingembre + curcuma : la phrase « les deux épices les plus anti-inflammatoires » a été retirée.
- Yaourt + fibres : preuves revues à « préliminaires ». Rappel ajouté : les probiotiques n'ont pas montré d'efficacité dans la maladie de Crohn.
- Lin moulu : preuves revues à « modérées ». Mise en garde en cas de sténose.
- Lévothyroxine : café 30 à 60 min ; compléments de calcium et de fer 4 h ; pour le reste, des habitudes régulières. Lentilles et épinards retirés des aliments signalés.
- Ajouts :
  - « facteur viande » (signalé quand il est présent, jamais proposé) ;
  - trempage, germination et fermentation ;
  - laitages et fer ;
  - pamplemousse et médicaments ;
  - alcool et méthotrexate.

### Profils, règles et recettes

Limite : le vérificateur n'a pu ouvrir aucun site ; ses verdicts reposent sur des résumés de recherche web.

- Dangereux ou faux, corrigé :
  - tofu marqué « pauvre en iode » ; le soja est maintenant pénalisé pendant le régime pauvre en iode ;
  - sel de mer proposé comme « sel non iodé » : le produit est remplacé par du sel fin de table, avec vérification des ingrédients (ni iode ni potassium), et le sel de mer est pénalisé pendant le régime ;
  - l'additif E400 manquait dans la liste des algues ;
  - le thé à « quatre heures » de la lévothyroxine a été remplacé par « 30 à 60 minutes après le comprimé ».
- Poussée de MICI : pénalités divisées par deux (fibres 12 → 6, légumes et céréales complètes 4 → 2). Le texte précise qu'une alimentation pauvre en résidus n'est vraiment indiquée qu'en cas de sténose avec symptômes d'occlusion.
- Viande et MICI : la pénalité devient une simple information (conseil de réduction formulé pour la RCH ; preuves insuffisantes dans la maladie de Crohn).
- Polyarthrite : formulations précisées (oméga-3 à doses de compléments, risque de *survenue* pour les sodas, sel : résultats inconstants). Nouvelle source pour l'alcool et le méthotrexate.
- Thyroïde : le profil devient « Lévothyroxine (thyroïde opérée ou hypothyroïdie) ». Ajout des noix.
- Règles de score :
  - sources corrigées pour les sucres et le sel (absents du DII) ;
  - textes revus : polysorbates, CMC, carraghénanes, E171 (génotoxicité), édulcorants (saccharine, sucralose) ;
  - seules les huiles *partiellement* hydrogénées sont pénalisées ;
  - E472e remplacé par E472c ;
  - légumes : source DII au lieu de l'EDIP ; cannelle retirée des épices.
- Recettes :
  - superlatifs retirés (« le plus anti-inflammatoire ») ;
  - notes ajoutées : étiquettes du pain et du bouillon pour le régime pauvre en iode, galettes de riz blanc en poussée, boisson végétale sans soja ni iode ajouté.

### Relecture des corrections

Un quatrième agent indépendant a relu les corrections ci-dessus. Points corrigés :

- Fausses alertes dans la détection des associations : « cuillère à café » (café), « vinaigre de cidre », « levure de bière », « sans alcool » (alcool), « sans lait », « lait de coco » (lait), « sans soja », « lécithine de soja » (soja), « noix de beurre », « noix de muscade », « noix de coco » (noix). Tests de non-régression ajoutés, plus des tests qui vérifient que les vrais cas sont toujours détectés.
- Lécithine et huile de soja : plus de pénalité « pauvre en iode » (le soja ne contient pas d'iode ; seule la consigne des protocoles est rappelée).
- Lévothyroxine : délais alignés sur les recommandations de l'ATA (comprimé 30 à 60 min avant le petit-déjeuner, ou au coucher au moins 3 h après le dîner ; café au moins 60 min après ; calcium, fer, antiacides à 4 h).
- Association fer + viande : limitée à la volaille et au poisson, et jamais suggérée.
- Textes nuancés : phytates (le trempage réduit, ne supprime pas), gingembre + curcuma (préliminaire), pamplemousse et agrumes apparentés (pomelo, orange amère), édulcorants, acides gras trans (surtout d'origine animale depuis le plafond européen de 2021).
- Recettes : notes sur l'étiquette (ni lait, ni sel iodé, ni sel de mer) pour le pain complet, le bouillon et les galettes de riz ; le sel de mer n'est plus choisi comme « sel non iodé ».

Points gardés : aucun point « faux » ou « dangereux » restant. Limite : les agents n'ont pas pu ouvrir PubMed (réseau de la session) ; leurs avis reposent sur des résumés de recherche web et leurs connaissances.

Tests : 36 tests unitaires et parcours complet e2e réussis.

## 2026-12-11 · « Cuisiner avec ce que j'ai » (chatbot de recettes)

Périmètre : `js/chef.js` (consignes envoyées à Claude, règles par profil, contrôles automatiques GUARDS, compatIssues), textes santé et confidentialité de l'écran dans `js/app.js`, suggestions du placard (`js/pantry.js`). Relu par un agent vérificateur indépendant (lecture seule).

Points corrigés :
- **Dangereux** : aucune consigne d'hygiène pour les personnes sous traitement qui baisse l'immunité. Ajouté pour les profils MICI et polyarthrite : pas de viande, poisson, fruits de mer ni œufs crus ou peu cuits, pas de fromage au lait cru, crudités et herbes bien lavées.
- **Dangereux** : le pamplemousse n'était pas dans les consignes envoyées à Claude (seul le contrôle après coup le repérait). Ajouté : pas de pamplemousse, pomelo ni orange amère. Ajouté aussi : pas d'alcool dans les recettes, même en cuisson.
- Les règles du profil passent explicitement avant les principes et les associations.
- Poussée : ajout « pas de piment ni d'épices fortes, peu gras, pas de friture ». Fausses alertes supprimées (« mais » conjonction, « son » possessif, « retirez la peau », « une noisette de beurre ») ; ajout de roquette, mâche, framboise, kiwi, artichaut, quinoa, boulgour, piment.
- Régime pauvre en iode : le blanc d'œuf est en général autorisé (seuls l'œuf entier et le jaune sont signalés) ; soja « très peu d'iode » au lieu de « pas d'iode » ; sel fluoré et gros sel signalés ; nombreux fromages, glaces, produits de la mer et algues ajoutés ; crème de coco et beurre de cacahuète ne sont plus pris pour des laitages.
- Lactose : skyr, faisselle, petit-suisse, glace et lait en poudre ajoutés.
- Suggestion du placard : « Sel iodé » pour tous (recommandé en population générale) ; « Sel non iodé » seulement en régime pauvre en iode.
- Titre de section de la réponse : « Ce qui va dans le sens anti-inflammatoire » au lieu de « Pourquoi c'est anti-inflammatoire ».
- Confidentialité : l'écran précise que le profil de santé est envoyé à Anthropic (société américaine) et conservé un temps limité selon sa politique.
- Contrôle automatique : présenté comme « par mots-clés, incomplet ».

Points gardés : aucun. Limite : le vérificateur n'a pas pu consulter les sources en ligne (PubMed, protocole ATA, notices des médicaments, Ciqual) ; ses références viennent de ses connaissances et restent à confirmer. Une recette écrite en direct par Claude ne peut pas être relue à l'avance : elle passe par le contrôle automatique et porte un avertissement.

Tests : 44 tests unitaires (dont non-régression des corrections) et parcours complet e2e réussis, avec Claude simulé.

## 2026-12-11 · Gemini gratuit puis Claude (mode Auto)

Périmètre : ajout de Gemini comme fournisseur (js/ai.js), sur le modèle de BibinoTag. Aucun contenu santé nouveau ni modifié : les consignes (`systemPrompt`) et le contrôle automatique (`checkRecipeText`) relus le même jour s'appliquent tels quels aux deux fournisseurs. Pas de nouvelle relecture par le vérificateur.

Textes ajoutés, hors santé (confidentialité) : avec l'offre gratuite de l'API Gemini, Google peut utiliser les demandes pour améliorer ses produits et des personnes peuvent les relire (conditions additionnelles de l'API Gemini, versions 2025 consultées par recherche web ; la version en vigueur, mars 2026, n'a pas pu être lue en entier) ; par défaut, Anthropic n'utilise pas les demandes faites par l'API pour l'entraînement.

Limite : un modèle plus petit (Gemini Flash) peut suivre moins bien les consignes ; le contrôle automatique et l'avertissement « recette écrite par une IA » restent affichés sous chaque réponse.

Tests : 52 tests unitaires (dont la bascule entre fournisseurs : quota 429, surcharge 503/529, clé refusée, échec en cours de réponse) et parcours e2e avec Gemini et Claude simulés.
