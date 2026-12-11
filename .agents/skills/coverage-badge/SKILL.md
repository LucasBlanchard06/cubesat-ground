---
name: coverage-badge
description: >-
  Guides adding an automated test coverage measurement, self-hosted SVG badge, and HTML coverage report to a GitHub repository using GitHub Actions and the gh-pages branch without third-party services. Use whenever asked to add a coverage badge to README.md or publish test coverage in CI/CD for public or private repos.
---

# Badge de couverture autonome (GitHub Actions + `gh-pages`)

Procédure réutilisable pour mesurer la couverture de tests en CI, générer un badge SVG autonome (sans Codecov, Coveralls ni shields.io) et le publier sur la branche `gh-pages` sans polluer l'historique de `main`.

## Principes directeurs

1. **Zéro service tiers** : la couverture est mesurée et rendue en SVG localement pendant le workflow CI.
2. **Ne jamais commiter le badge sur `main`** : publier le badge (`badges/coverage.svg`) et le rapport HTML (`index.html`) sur une branche dédiée `gh-pages`.
3. **Compatible dépôts publics et privés** : dans `README.md`, référencer l'image via l'URL `raw` de GitHub avec `?raw=true` (évite les URLs signées temporaires sur les dépôts privés).

## Étapes d'implémentation

### 1. Mesurer la couverture et générer le badge localement

- Choisir le format produit par le runner de tests (LCOV pour Node.js / Vitest / pytest, CSV pour JaCoCo ; voir [stack-adapters.md](./references/stack-adapters.md)).
- Pour **Node.js `>=22`** (`node --test`) :
  - Créer le dossier `coverage/` au préalable (le flag `--test-reporter-destination` ne crée pas les dossiers parents et échoue avec `ENOENT`).
  - Limiter la mesure au code applicatif via `--test-coverage-include="src/**/*.js"`.
  - Produire `coverage/lcov.info` puis générer `coverage/report/badges/coverage.svg` et `coverage/report/index.html` via un script autonome sans dépendance externe (couvert par des tests unitaires sur le parseur LCOV et le rendu SVG/HTML).
- Vérifier que `coverage/` et `*.lcov` sont ignorés dans `.gitignore`.

### 2. Configurer le workflow GitHub Actions

1. **Job de test et vérification** (`permissions: contents: read`) :
   - Exécuter la commande de couverture (ex. `npm run test:coverage`).
   - Publier le dossier généré (`coverage/report/`) en artefact via `actions/upload-artifact@v7` (`name: coverage-report`).
2. **Job de publication du badge sur `gh-pages`** (exécuté uniquement sur `push` vers `main` après succès des tests) :
   - Déclarer `permissions: contents: write` sur ce job uniquement (moindre privilège).
   - Utiliser `actions/checkout@v7` avec `persist-credentials: false` pour éviter les conflits d'authentification Git avec `github-pages-deploy-action`.
   - Télécharger l'artefact avec `actions/download-artifact@v8` (`name: coverage-report`, `path: coverage-report`).
   - Déployer avec `JamesIves/github-pages-deploy-action@v4` (`branch: gh-pages`, `folder: coverage-report`).
3. **Si le dépôt déploie déjà une application via `actions/deploy-pages`** :
   - Préparer un répertoire `_site/` contenant les fichiers de l'application à la racine et télécharger l'artefact `coverage-report` dans `_site/coverage`.
   - Le site reste accessible à `/` et le rapport de couverture est accessible à `/coverage/`.

### 3. Ajouter le badge dans `README.md`

Adapter `<owner>` et `<repo>` (et la cible du lien selon que la page de couverture est à la racine Pages ou sous `/coverage/`) :

```markdown
[![Test Coverage](https://github.com/<owner>/<repo>/raw/gh-pages/badges/coverage.svg?raw=true)](https://<owner>.github.io/<repo>/coverage/)
```

Si la branche `gh-pages` sert directement la racine GitHub Pages (projet sans autre site statique sur Pages), pointer le lien vers `https://<owner>.github.io/<repo>/`.

## Validation

- Vérifier que les tests unitaires (y compris ceux du générateur de badge/rapport) et E2E passent localement si l'environnement est présent.
- Vérifier avec `git status` qu'aucun fichier généré dans `coverage/` n'est suivi.
- Après le premier `push` sur `main`, contrôler dans **Settings → Actions → General** que `GITHUB_TOKEN` dispose bien des droits de lecture/écriture si le job `publish-coverage-badge` échoue sur les droits, puis vérifier la présence de `badges/coverage.svg` sur la branche `gh-pages`.
