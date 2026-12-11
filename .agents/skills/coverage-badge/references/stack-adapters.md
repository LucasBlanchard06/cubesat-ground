# Adaptateurs par stack de test

Exemples de génération de rapport de couverture compatibles avec le workflow `gh-pages` sans service tiers.

## Node.js (`>=22`, `node --test` natif)

Dans `package.json` :

```json
{
  "scripts": {
    "test:coverage": "node -e \"require('node:fs').mkdirSync('coverage', { recursive: true })\" && node --test --experimental-test-coverage --test-coverage-include=\"src/**/*.js\" --test-reporter=spec --test-reporter-destination=stdout --test-reporter=lcov --test-reporter-destination=coverage/lcov.info tests/unit/*.test.js && node scripts/coverage-report.mjs"
  }
}
```

## JavaScript / TypeScript (Jest ou Vitest)

- Configurer les reporters `lcov` et `html` (ou `json-summary`).
- Exécuter les tests avec `--coverage`, puis générer `badges/coverage.svg` depuis `coverage/lcov.info` et copier le rapport HTML dans le même répertoire avant de déployer sur `gh-pages`.

## Python (`pytest`)

```bash
pytest --cov=src --cov-report=lcov:coverage/lcov.info --cov-report=html:coverage/report
```

Générer ensuite `coverage/report/badges/coverage.svg` depuis `coverage/lcov.info` et déployer `coverage/report` sur `gh-pages`.

## Java / Gradle (`JaCoCo`)

```yaml
- name: Generate JaCoCo Badge
  uses: cicirello/jacoco-badge-generator@v2
  with:
    jacoco-csv-file: build/reports/jacoco/test/jacocoTestReport.csv
    badges-directory: build/reports/jacoco/test/html/badges

- name: Publish coverage report to gh-pages
  uses: JamesIves/github-pages-deploy-action@v4
  with:
    branch: gh-pages
    folder: build/reports/jacoco/test/html
```
