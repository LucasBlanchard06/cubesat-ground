---
name: ci-cd-check
description: >-
  Verifies that local changes match the GitHub Actions CI/CD pipeline (.github/workflows/ci-cd.yml) and remain compatible with GitHub Pages static deployment of src/. Use before committing, pushing, or finishing a task.
---

# Vérification CI/CD & GitHub Pages

Procédure de validation locale reproduisant les contrôles du workflow `.github/workflows/ci-cd.yml` avant tout commit ou push vers `main`.

## Rappel du pipeline

1. Job `test-and-verify` (déclenché sur `push` et `pull_request` vers `main`) :
   - `npm ci`
   - `npm run test:coverage` (unitaires + LCOV + badge SVG + rapport HTML)
   - `npx playwright install --with-deps --only-shell chromium`
   - `npm run test:e2e`
2. Job `publish-coverage-badge` (déclenché sur `push` vers `main` si `test-and-verify` réussit) :
   - Publie le badge SVG (`badges/coverage.svg`) et le rapport HTML sur la branche `gh-pages`.
3. Job `deploy-pages` (déclenché uniquement sur `push` vers `main` si `test-and-verify` réussit) :
   - Empaquette et déploie `src/` (et le rapport dans `/coverage/`) sur GitHub Pages.

## Étapes de contrôle local

1. **Vérifier les contraintes GitHub Pages dans `src/`** :
   - Tous les liens et imports dans `src/index.html`, `src/app.js`, `src/telemetry.js` et `src/styles.css` utilisent des chemins relatifs (`./styles.css`, `./app.js`, `./telemetry.js`) — aucun chemin absolu commençant par `/` qui casserait sous un sous-chemin GitHub Pages (`/cubesat-ground/`).
   - Aucune dépendance npm runtime n'est importée dans `src/` (`devDependencies` uniquement dans `package.json`).
2. **Exécuter la suite complète de tests** :
   ```powershell
   npm test
   ```
   Vérifier que `npm run test:unit` et `npm run test:e2e` sortent avec le code `0` sans tests ignorés ni contournés.
3. **Vérifier l'état Git avant push** :
   ```powershell
   git status
   git diff --stat
   ```
   S'assurer qu'aucun artefact généré (`playwright-report/`, `test-results/`, `node_modules/`) n'est suivi (ils doivent rester ignorés par `.gitignore`).
