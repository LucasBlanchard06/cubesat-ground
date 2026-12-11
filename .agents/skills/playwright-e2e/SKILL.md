---
name: playwright-e2e
description: >-
  Guides writing, running, and debugging Playwright acceptance and E2E tests in tests/e2e/ against the local http-server defined in playwright.config.js. Use when creating or troubleshooting browser acceptance tests for the ground station UI.
---

# Tests d'Acceptation / E2E Playwright

Procédure pour écrire, lancer et diagnostiquer les tests Playwright dans `tests/e2e/`.

## Configuration & Contrat DOM

- Configuration : `playwright.config.js` (`testDir: "./tests/e2e"`, `baseURL: "http://127.0.0.1:4173"`, `headless: true`).
- Serveur web géré automatiquement par Playwright via `npx http-server src -p 4173 -c-1` (`reuseExistingServer: !process.env.CI`).
- Éléments stables de `src/index.html` et `src/app.js` à privilégier dans les tests :
  - `#elevation-input` : champ numérique d'élévation d'antenne (valeur initiale `22`).
  - `#pass-status` (`role="status"`) : texte de statut + attribut `data-visible` (`"true"` / `"false"`).
  - `#telemetry-form`, `#telemetry-input`, `button[type="submit"]` : soumission d'une trame brute.
  - `#feedback` (`role="status"`) : retour utilisateur (`feedback ok`, `feedback alert`, `feedback error`).
  - `#telemetry-rows` : lignes `<tr>` du journal de télémétrie (archivage en ordre décroissant via `unshift`).

## Étapes

1. **Écrire des tests lisibles côté utilisateur** dans `tests/e2e/station.spec.js` (ou `tests/e2e/*.spec.js`) :
   - Partir de `await page.goto("/");`.
   - Vérifier les comportements visibles (textes, nombre de lignes `#telemetry-rows tr`, état de `#feedback` et `#pass-status`) plutôt que des détails CSS fragiles.
2. **Exécuter les tests E2E** :
   ```powershell
   npm run test:e2e
   ```
   Pour cibler un test précis pendant la boucle ATDD :
   ```powershell
   npx playwright test -g "nom du test"
   ```
3. **Diagnostic en cas d'échec** :
   - Vérifier si Chromium Playwright est installé ; sinon :
     ```powershell
     npx playwright install chromium
     ```
   - Vérifier qu'aucun autre processus n'occupe le port `4173` avec une ancienne version de `src/`.
   - Consulter le rapport généré dans `playwright-report/` si disponible.
4. **Validation finale** : lancer `npm test` pour confirmer l'enchaînement unitaire + E2E.
