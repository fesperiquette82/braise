# Douce Assiette

En ligne : https://douce-assiette.onrender.com

Scanner de courses qui mesure la **charge inflammatoire** des produits alimentaires et de tout le panier.

- Scan du code-barres par la caméra (lecteur intégré du navigateur, ou ZXing en secours) ou saisie manuelle.
- Données produits : [Open Food Facts](https://world.openfoodfacts.org) (licence ODbL), interrogé directement depuis le navigateur.
- Score de 0 (charge très élevée) à 100 (charge très faible), expliqué point par point avec ses sources.
- Panier : score moyen pondéré par la quantité, facteurs qui pèsent le plus, produits à remplacer.
- « Trouver mieux » : produits mieux notés de la même catégorie.
- Liste de référence : additifs, ingrédients, groupes d'aliments (EDIP) et nutriments (DII).
- « Cuisiner avec ce que j'ai » : dites (dictée) ou écrivez vos ingrédients ; recette orientée anti-inflammatoire adaptée au profil. Moteur local sans IA, ou IA avec vos propres clés : Gemini (offre gratuite) puis Claude en relais, comme dans BibinoTag ; chaque recette générée est contrôlée selon le profil. Placard d'assaisonnements importable et exportable en note Obsidian.
- Application web installable (PWA), sans serveur ni compte : panier et historique restent sur le téléphone.

## Le score

Heuristique personnelle, **non validée cliniquement** : base de 55 points, puis ajustements selon les nutriments
(directions du Dietary Inflammatory Index), le degré de transformation (NOVA), les additifs étudiés et les groupes
d'ingrédients. Règles et sources dans `js/rules.js`, calcul dans `js/scoring.js`. Ce n'est pas un dispositif médical.

## Développement

Aucune étape de compilation : ce sont des fichiers statiques.

```sh
python3 -m http.server 8000      # puis http://localhost:8000
npm test                         # tests du score (node:test)
node tests/e2e.mjs [dossier]     # parcours complet dans Chromium (Playwright), Open Food Facts simulé
node tools/make-icons.cjs        # régénère les icônes PNG
```

La caméra exige HTTPS (ou localhost).

## Structure

| Fichier | Rôle |
| --- | --- |
| `index.html`, `styles.css` | interface |
| `js/app.js` | navigation, scanner, écrans |
| `js/scoring.js` | calcul du score produit et panier (module pur) |
| `js/rules.js` | règles, pondérations et sources |
| `js/reference.js` | tableaux DII et EDIP de l'onglet Liste |
| `js/off.js` | accès à l'API Open Food Facts, avec cache local |
| `js/store.js` | panier et historique (localStorage) |
| `js/chef.js` | « Cuisiner avec ce que j'ai » : moteur local, consignes pour Claude, contrôle des recettes générées |
| `js/pantry.js` | placard, import et export Markdown (Obsidian) |
| `js/ai.js` | branchement du routeur commun [ia-routeur](https://github.com/fesperiquette82/ia-routeur) (`vendor/ia-routeur.mjs`) : clés et mode gardés sur le téléphone |
| `vendor/anthropic-sdk.mjs`, `vendor/google-genai.mjs` | SDK officiels Anthropic et Google en un fichier chacun (`sh tools/build-ai-sdks.sh`) |
| `sw.js`, `manifest.webmanifest` | mode hors ligne et installation |
