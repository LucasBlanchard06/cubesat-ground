import test from "node:test";
import assert from "node:assert/strict";
import {
  formatPercentage,
  getBadgeColor,
  parseLcov,
  renderCoverageBadgeSvg,
  renderCoverageHtmlReport,
} from "../../scripts/coverage-report.mjs";

test("parseLcov agrège la couverture par fichier et au total", () => {
  const lcov = [
    "TN:",
    "SF:/repo/src/telemetry.js",
    "LF:40",
    "LH:38",
    "end_of_record",
    "SF:/repo/src/app.js",
    "LF:10",
    "LH:2",
    "end_of_record",
  ].join("\n");

  const summary = parseLcov(lcov, "/repo");
  assert.equal(summary.totalFound, 50);
  assert.equal(summary.totalHit, 40);
  assert.equal(summary.percentage, 80);
  assert.equal(summary.files.length, 2);
  assert.equal(summary.files[0].file, "src/telemetry.js");
  assert.equal(summary.files[1].file, "src/app.js");
});

test("parseLcov gère un rapport vide sans NaN et le repli DA", () => {
  assert.equal(parseLcov("").percentage, 0);

  const lcovDaOnly = [
    "SF:src/telemetry.js",
    "DA:1,1",
    "DA:2,0",
    "end_of_record",
  ].join("\n");
  const summary = parseLcov(lcovDaOnly);
  assert.equal(summary.totalFound, 2);
  assert.equal(summary.totalHit, 1);
  assert.equal(summary.percentage, 50);
});

test("renderCoverageBadgeSvg génère un SVG autonome avec la bonne couleur", () => {
  assert.equal(formatPercentage(95), "95%");
  assert.equal(formatPercentage(95.24), "95.2%");
  assert.equal(getBadgeColor(85), "#4c1");
  assert.equal(getBadgeColor(65), "#dfb317");
  assert.equal(getBadgeColor(45), "#fe7d37");
  assert.equal(getBadgeColor(20), "#e05d44");

  const svg = renderCoverageBadgeSvg(92.5);
  assert.match(svg, /^<svg\b/);
  assert.match(svg, /coverage: 92\.5%/);
  assert.match(svg, /#4c1/);
});

test("renderCoverageHtmlReport échappe les métadonnées et inclut les fichiers", () => {
  const summary = {
    totalFound: 20,
    totalHit: 18,
    percentage: 90,
    files: [
      { file: "src/<telemetry>.js", linesFound: 20, linesHit: 18, percentage: 90 },
    ],
  };

  const html = renderCoverageHtmlReport(summary, {
    branch: "main<test>",
    sha: "abcdef1234567",
    generatedAt: "2026-12-11T15:00:00Z",
  });

  assert.match(html, /90%/);
  assert.match(html, /18 \/ 20/);
  assert.match(html, /src\/&lt;telemetry&gt;\.js/);
  assert.match(html, /main&lt;test&gt;/);
  assert.match(html, /abcdef1/);
});
