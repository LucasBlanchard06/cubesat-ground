# AGENTS.md — Station Sol CubeSat 3U (MVP)

Instructions permanentes pour tout agent intervenant sur ce dépôt.

## Contexte & Architecture

- **Application** : interface web statique de station sol CubeSat 3U en **Vanilla JS (ES Modules)**, sans framework ni étape de build.
- **Environnement** : Node.js `>=22` (CI sur Node `24`), `npm`.
- **Fichiers déployés** : seul le dossier `src/` (`index.html`, `styles.css`, `app.js`, `telemetry.js`) est publié sur GitHub Pages.
  - Aucun import `node_modules` ou chemin absolu de serveur local (`/src/...`) ne doit être introduit dans `src/` : tous les imports dans `src/` doivent rester relatifs (`./telemetry.js`, `./styles.css`, etc.) et autonomes pour un hébergement statique.
- **Domaine métier** :
  - Trames `v1` (`SAT1|BAT:85|TEMP:21|MODE:NOMINAL`) et `v2` (`V2|SAT1|BAT:64|TEMP:28|SOLAR:1|MODE:PAYLOAD`).
  - Alerte si `BAT < 20`, `TEMP > 45`, ou valeur numérique invalide.
  - Fenêtre de passage (`evaluatePassWindow`) active lorsque `elevationDeg >= minElevationDeg` (`15°` par défaut).

## Commandes officielles

- `npm start` : lance `http-server src -p 4173 -c-1` (`http://127.0.0.1:4173`).
- `npm run test:unit` : exécute les tests unitaires (`node --test tests/unit/*.test.js`).
- `npm run test:e2e` : exécute les tests fonctionnels / d'acceptation Playwright (`playwright test`).
- `npm test` : exécute `npm run test:unit && npm run test:e2e`.

## Workflow obligatoire : ATDD (Acceptance Test-Driven Development)

Toute nouvelle fonctionnalité ou correction de comportement doit suivre une **double boucle ATDD** :

1. **Critères d'acceptation** : formuler d'abord les scénarios attendus (Étant donné / Quand / Alors), incluant les cas nominaux, limites et d'erreur.
2. **Test d'acceptation en échec (Red)** : traduire les critères d'acceptation en test E2E Playwright dans `tests/e2e/*.spec.js` et vérifier qu'il échoue avec `npm run test:e2e` pour la raison attendue avant de modifier `src/`.
3. **Boucle interne (Unit / Implémentation)** :
   - Pour toute logique pure (`src/telemetry.js`), écrire ou compléter d'abord les tests unitaires dans `tests/unit/*.test.js` (`node:test` + `node:assert/strict`) et vérifier l'échec (`npm run test:unit`).
   - Implémenter ensuite le minimum nécessaire dans `src/` pour faire passer les tests unitaires puis le test d'acceptation Playwright (`npm run test:e2e`).
4. **Refactor & Validation finale** : refactoriser sans dupliquer la logique, puis valider la non-régression complète avec `npm test`.

## Règles de qualité et d'intégrité

- **Ne jamais affaiblir, commenter ou contourner un test** qui échoue pour obtenir un passage artificiel. Si un test existant échoue, corriger la cause racine dans `src/` (sauf demande explicite de mise à jour de spécification).
- **Rétrocompatibilité** : toute évolution de format de trame ou de l'UI doit préserver le support `v1` et `v2`, ainsi que les sélecteurs et rôles d'accessibilité utilisés par les tests E2E (`#elevation-input`, `#pass-status`, `#telemetry-form`, `#telemetry-input`, `#feedback`, `#telemetry-rows`).
- **CI/CD** : `.github/workflows/ci-cd.yml` bloque le déploiement GitHub Pages si `npm run test:unit` ou `npm run test:e2e` échoue. Ne considérer une tâche terminée qu'après passage complet de `npm test`.
