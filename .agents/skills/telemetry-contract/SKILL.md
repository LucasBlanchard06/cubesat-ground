---
name: telemetry-contract
description: >-
  Guides changes to the CubeSat 3U telemetry parser, validation rules, alert thresholds, and pass-window calculation in src/telemetry.js and tests/unit/telemetry.test.js. Use when modifying frame parsing (v1/v2/new versions), alert conditions, or unit tests with node --test.
---

# Contrat de Télémétrie & Tests Unitaires (`node --test`)

Procédure pour faire évoluer `src/telemetry.js` tout en préservant la rétrocompatibilité et les tests unitaires natifs Node.js.

## Formats et règles de référence

- **Format `v1`** : `SAT1|BAT:85|TEMP:21|MODE:NOMINAL`
- **Format `v2`** : `V2|SAT1|BAT:64|TEMP:28|SOLAR:1|MODE:PAYLOAD`
- **Conditions d'alerte** : `alert: true` si `BAT < 20` ou `TEMP > 45` (ou valeur numérique invalide).
- **Fenêtre de passage (`evaluatePassWindow`)** : lève une `Error` si `elevationDeg` n'est pas un nombre valide (`NaN` ou type non numérique) ; `visible` vaut `elevationDeg >= minElevationDeg` (`15` par défaut).

## Étapes de modification

1. **Vérifier l'état initial** :
   ```powershell
   npm run test:unit
   ```
2. **Ajouter/vérifier les tests unitaires d'abord** dans `tests/unit/telemetry.test.js` :
   - Utiliser exclusivement `node:test` et `node:assert/strict`.
   - Couvrir systématiquement : trame `v1` nominale, trame `v2` avec `SOLAR`, trames vides/sans `|`/champs mal formés (`CLE:VALEUR`), trames tronquées (champs obligatoires manquants tels que `BAT` ou `TEMP`), valeurs non numériques, et bornes d'alerte (`BAT` à `19`/`20`, `TEMP` à `45`/`46`).
3. **Mettre à jour `src/telemetry.js`** :
   - Préserver la signature de retour de `parseTelemetryFrame(rawLine)` :
     - Échec : `{ valid: false, error: "..." }`
     - Succès : `{ valid: true, version, satId, battery, temp, solarActive, mode, alert, raw }`
   - Ne jamais laisser une trame invalide ou tronquée retourner `valid: true` si un champ requis manque ou n'est pas un nombre valide.
   - Conserver des modules ES purs sans import Node-only dans `src/telemetry.js` (le fichier est exécuté directement dans le navigateur par `src/app.js`).
4. **Validation** :
   ```powershell
   npm run test:unit
   ```
   Puis vérifier l'intégration UI avec `npm run test:e2e`.
