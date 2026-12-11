# Douce Assiette : règles pour Claude

Application personnelle d'aide aux courses anti-inflammatoires (PWA statique, sans compilation). Ce n'est pas un dispositif médical.

## Contenu santé : vérification indépendante obligatoire

Tout contenu santé ou nutrition nouveau ou modifié doit être relu par l'agent `verificateur-sante` (défini dans `.claude/agents/verificateur-sante.md`) **avant** d'être publié :
- règles de score (`js/rules.js`, `js/scoring.js`), profils (`js/profiles.js`) ;
- valeurs DII, listes d'aliments, EDIP (`js/reference.js`) ;
- associations d'aliments (`js/synergies.js`) ;
- consignes envoyées à Claude, règles par profil et contrôles des recettes générées (`js/chef.js`) ;
- recettes, drapeaux « compatible poussée » et « pauvre en iode », textes d'introduction (`js/recipes.js`) ;
- tout texte affiché qui affirme un effet sur la santé.

Démarche :
1. Lancer l'agent sur les fichiers ou passages modifiés.
2. Corriger chaque point « faux », « dangereux » ou « imprécis », ou noter pourquoi on le garde.
3. Consigner la relecture dans `docs/verifications.md` (date, périmètre, points corrigés, points gardés).
4. Seulement ensuite : tests, commit, déploiement.

Ne jamais inventer d'identifiant d'article (PMID, DOI) : utiliser des liens de recherche PubMed tant que l'article exact n'est pas vérifié.

## Tests et déploiement

- `npm test` : tests unitaires (node:test).
- `NODE_PATH=$(npm root -g) node tests/e2e.mjs [dossier-captures]` : parcours complet avec Playwright, Open Food Facts simulé.
- Render ne redéploie pas tout seul : déclencher le déploiement du site `douce-assiette` à la main.
