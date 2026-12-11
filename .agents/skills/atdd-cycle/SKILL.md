---
name: atdd-cycle
description: >-
  Guides the end-to-end ATDD (Acceptance Test-Driven Development) workflow for CubeSat Ground using Playwright E2E acceptance tests and Node.js unit tests. Use whenever implementing a new feature, user story, or bug fix in this repository.
---

# Cycle ATDD (Acceptance Test-Driven Development)

Procédure standard pour développer une fonctionnalité ou corriger un bug en partant des critères d'acceptation jusqu'à la validation complète.

## 1. Spécifier les critères d'acceptation (Discuss / Distill)

Avant toute modification de `src/` :
- Traduire la demande en scénarios concrets **Étant donné / Quand / Alors** (Given / When / Then).
- Couvrir au minimum :
  1. Le cas nominal utilisateur (ex. saisie d'une trame valide ou changement d'élévation, retour visuel dans `#feedback` / `#pass-status`, mise à jour de `#telemetry-rows`).
  2. Les cas limites (ex. seuils `BAT < 20`, `TEMP > 45`, `elevationDeg === 15`).
  3. Les cas d'erreur ou de trame invalide/tronquée (message d'erreur dans `#feedback`, aucune entrée ajoutée au journal).

## 2. Boucle externe — Red (Test d'acceptation Playwright)

1. Ajouter ou mettre à jour le scénario d'acceptation dans `tests/e2e/station.spec.js` (ou un fichier dédié dans `tests/e2e/`).
2. Exécuter uniquement les tests E2E :
   ```powershell
   npm run test:e2e
   ```
3. Vérifier que le nouveau test **échoue pour la raison attendue** (comportement absent ou bug encore présent), sans erreur de syntaxe ni timeout serveur.

## 3. Boucle interne — Unit & Implémentation (`node --test` + `src/`)

1. Si la demande touche la logique métier (décodage de trame, validation, seuils d'alerte, fenêtre de passage), écrire d'abord les assertions unitaires correspondantes dans `tests/unit/telemetry.test.js` avec `node:test` et `node:assert/strict`.
2. Vérifier l'échec unitaire :
   ```powershell
   npm run test:unit
   ```
3. Implémenter le code minimal dans `src/telemetry.js`, puis adapter l'interface et le DOM dans `src/app.js`, `src/index.html` et `src/styles.css` (en Vanilla JS ES Modules, sans dépendances externes).
4. Rejouer `npm run test:unit` jusqu'au vert.

## 4. Boucle externe — Green & Refactor

1. Rejouer le test d'acceptation Playwright :
   ```powershell
   npm run test:e2e
   ```
2. Refactoriser le code de `src/` et des tests (suppression des duplications, fonctions courtes et lisibles) sans altérer les contrats d'acceptation.
3. Exécuter la suite complète de non-régression avant de conclure :
   ```powershell
   npm test
   ```
4. Vérifier qu'aucun test existant n'a été désactivé, commenté ou assoupli pour masquer une régression.
