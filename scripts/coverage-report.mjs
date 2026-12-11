import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

/**
 * Formats a coverage percentage with at most one decimal place.
 * @param {number} value
 * @returns {string}
 */
export function formatPercentage(value) {
  const rounded = Math.round(value * 10) / 10;
  return Number.isInteger(rounded) ? `${rounded}%` : `${rounded.toFixed(1)}%`;
}

/**
 * Normalizes a source file path from LCOV relative to a root directory.
 * @param {string} filePath
 * @param {string} [rootDir]
 * @returns {string}
 */
export function normalizeSourcePath(filePath, rootDir = process.cwd()) {
  const normalizedFile = filePath.replaceAll("\\", "/");
  const normalizedRoot = rootDir.replaceAll("\\", "/").replace(/\/+$/, "");

  if (normalizedRoot && normalizedFile.startsWith(`${normalizedRoot}/`)) {
    return normalizedFile.slice(normalizedRoot.length + 1);
  }
  return normalizedFile;
}

/**
 * Parses an LCOV report string into per-file and total line coverage metrics.
 * @param {string} lcovText
 * @param {string} [rootDir]
 * @returns {{ totalFound: number, totalHit: number, percentage: number, files: Array<{ file: string, linesFound: number, linesHit: number, percentage: number }> }}
 */
export function parseLcov(lcovText, rootDir = process.cwd()) {
  const records = String(lcovText || "")
    .split("end_of_record")
    .map((chunk) => chunk.trim())
    .filter(Boolean);

  const files = [];
  let totalFound = 0;
  let totalHit = 0;

  for (const record of records) {
    let sourceFile = "";
    let lf = null;
    let lh = null;
    let daFound = 0;
    let daHit = 0;

    for (const rawLine of record.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (line.startsWith("SF:")) {
        sourceFile = line.slice(3).trim();
      } else if (line.startsWith("LF:")) {
        lf = Number(line.slice(3).trim());
      } else if (line.startsWith("LH:")) {
        lh = Number(line.slice(3).trim());
      } else if (line.startsWith("DA:")) {
        const parts = line.slice(3).split(",");
        if (parts.length >= 2) {
          daFound += 1;
          if (Number(parts[1]) > 0) {
            daHit += 1;
          }
        }
      }
    }

    if (!sourceFile) continue;

    const linesFound = Number.isFinite(lf) ? lf : daFound;
    const linesHit = Number.isFinite(lh) ? lh : daHit;
    const percentage = linesFound > 0 ? (linesHit / linesFound) * 100 : 0;

    files.push({
      file: normalizeSourcePath(sourceFile, rootDir),
      linesFound,
      linesHit,
      percentage,
    });

    totalFound += linesFound;
    totalHit += linesHit;
  }

  const percentage = totalFound > 0 ? (totalHit / totalFound) * 100 : 0;

  return {
    totalFound,
    totalHit,
    percentage,
    files,
  };
}

/**
 * Selects a badge color according to the coverage percentage.
 * @param {number} percentage
 * @returns {string}
 */
export function getBadgeColor(percentage) {
  if (percentage >= 80) return "#4c1";
  if (percentage >= 60) return "#dfb317";
  if (percentage >= 40) return "#fe7d37";
  return "#e05d44";
}

/**
 * Generates a self-contained SVG coverage badge without external services.
 * @param {number} percentage
 * @returns {string}
 */
export function renderCoverageBadgeSvg(percentage) {
  const label = "coverage";
  const valueText = formatPercentage(percentage);
  const color = getBadgeColor(percentage);

  const labelWidth = 62;
  const valueWidth = Math.max(42, valueText.length * 7 + 14);
  const totalWidth = labelWidth + valueWidth;
  const labelX = Math.round(labelWidth * 5);
  const valueX = Math.round((labelWidth + valueWidth / 2) * 10);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${totalWidth}" height="20" role="img" aria-label="${label}: ${valueText}">
  <title>${label}: ${valueText}</title>
  <linearGradient id="s" x2="0" y2="100%">
    <stop offset="0" stop-color="#bbb" stop-opacity=".1"/>
    <stop offset="1" stop-opacity=".1"/>
  </linearGradient>
  <clipPath id="r">
    <rect width="${totalWidth}" height="20" rx="3" fill="#fff"/>
  </clipPath>
  <g clip-path="url(#r)">
    <rect width="${labelWidth}" height="20" fill="#555"/>
    <rect x="${labelWidth}" width="${valueWidth}" height="20" fill="${color}"/>
    <rect width="${totalWidth}" height="20" fill="url(#s)"/>
  </g>
  <g fill="#fff" text-anchor="middle" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" text-rendering="geometricPrecision" font-size="110">
    <text aria-hidden="true" x="${labelX}" y="150" fill="#010101" fill-opacity=".3" transform="scale(.1)" textLength="${(labelWidth - 10) * 10}">${label}</text>
    <text x="${labelX}" y="140" transform="scale(.1)" fill="#fff" textLength="${(labelWidth - 10) * 10}">${label}</text>
    <text aria-hidden="true" x="${valueX}" y="150" fill="#010101" fill-opacity=".3" transform="scale(.1)" textLength="${(valueWidth - 12) * 10}">${valueText}</text>
    <text x="${valueX}" y="140" transform="scale(.1)" fill="#fff" textLength="${(valueWidth - 12) * 10}">${valueText}</text>
  </g>
</svg>
`;
}

function escapeHtml(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/**
 * Generates a standalone static HTML coverage report page.
 * @param {{ totalFound: number, totalHit: number, percentage: number, files: Array<{ file: string, linesFound: number, linesHit: number, percentage: number }> }} summary
 * @param {{ sha?: string, branch?: string, generatedAt?: string }} [metadata]
 * @returns {string}
 */
export function renderCoverageHtmlReport(summary, metadata = {}) {
  const totalLabel = formatPercentage(summary.percentage);
  const color = getBadgeColor(summary.percentage);
  const generatedAt = metadata.generatedAt || new Date().toISOString();
  const sha = metadata.sha ? metadata.sha.slice(0, 7) : "local";
  const branch = metadata.branch || "local";

  const rowsHtml =
    summary.files.length > 0
      ? summary.files
          .map((item) => {
            const pctText = formatPercentage(item.percentage);
            const itemColor = getBadgeColor(item.percentage);
            return `        <tr>
          <td><code>${escapeHtml(item.file)}</code></td>
          <td>${item.linesHit} / ${item.linesFound}</td>
          <td>
            <div class="bar-wrap" aria-label="${escapeHtml(pctText)}">
              <div class="bar" style="width: ${Math.min(100, Math.max(0, item.percentage)).toFixed(1)}%; background: ${itemColor};"></div>
            </div>
          </td>
          <td class="num">${escapeHtml(pctText)}</td>
        </tr>`;
          })
          .join("\n")
      : `        <tr><td colspan="4">Aucun fichier mesuré dans le rapport LCOV.</td></tr>`;

  return `<!doctype html>
<html lang="fr">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Couverture de tests — CubeSat 3U Station Sol</title>
    <style>
      :root { color-scheme: light dark; font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; }
      body { max-width: 880px; margin: 2rem auto; padding: 0 1rem; line-height: 1.5; }
      header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 1rem; margin-bottom: 1.5rem; }
      .meta { color: #666; font-size: 0.9rem; }
      .summary { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 1rem; margin-bottom: 1.5rem; }
      .card { border: 1px solid #d0d7de; border-radius: 8px; padding: 1rem; }
      .card strong { display: block; font-size: 1.5rem; margin-top: 0.25rem; }
      table { width: 100%; border-collapse: collapse; }
      th, td { text-align: left; padding: 0.65rem 0.75rem; border-bottom: 1px solid #d0d7de; }
      td.num { text-align: right; font-weight: 600; }
      .bar-wrap { width: 140px; height: 10px; background: #e5e7eb; border-radius: 999px; overflow: hidden; }
      .bar { height: 100%; border-radius: 999px; }
    </style>
  </head>
  <body>
    <header>
      <div>
        <h1>Couverture des tests — CubeSat 3U</h1>
        <p class="meta">Branche : <code>${escapeHtml(branch)}</code> · Commit : <code>${escapeHtml(sha)}</code> · Généré : ${escapeHtml(generatedAt)}</p>
      </div>
      <img src="./badges/coverage.svg" alt="Test Coverage ${escapeHtml(totalLabel)}" />
    </header>

    <section class="summary">
      <div class="card">
        <span>Couverture globale (lignes)</span>
        <strong style="color: ${color};">${escapeHtml(totalLabel)}</strong>
      </div>
      <div class="card">
        <span>Lignes couvertes</span>
        <strong>${summary.totalHit} / ${summary.totalFound}</strong>
      </div>
      <div class="card">
        <span>Fichiers analysés</span>
        <strong>${summary.files.length}</strong>
      </div>
    </section>

    <table>
      <thead>
        <tr>
          <th>Fichier</th>
          <th>Lignes</th>
          <th>Progression</th>
          <th style="text-align: right;">Couverture</th>
        </tr>
      </thead>
      <tbody>
${rowsHtml}
      </tbody>
    </table>
  </body>
</html>
`;
}

export function generateCoverageArtifacts({
  lcovPath = "coverage/lcov.info",
  outputDir = "coverage/report",
  rootDir = process.cwd(),
  sha = process.env.GITHUB_SHA,
  branch = process.env.GITHUB_REF_NAME,
} = {}) {
  const lcovText = readFileSync(lcovPath, "utf8");
  const summary = parseLcov(lcovText, rootDir);
  const svg = renderCoverageBadgeSvg(summary.percentage);
  const html = renderCoverageHtmlReport(summary, { sha, branch });

  const badgesDir = path.join(outputDir, "badges");
  mkdirSync(badgesDir, { recursive: true });
  writeFileSync(path.join(badgesDir, "coverage.svg"), svg, "utf8");
  writeFileSync(path.join(outputDir, "index.html"), html, "utf8");

  return summary;
}

const isMain =
  Boolean(process.argv[1]) &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isMain) {
  const lcovPath = process.argv[2] || "coverage/lcov.info";
  const outputDir = process.argv[3] || "coverage/report";
  const summary = generateCoverageArtifacts({ lcovPath, outputDir });
  console.log(
    `Coverage badge & report generated: ${formatPercentage(summary.percentage)} (${summary.totalHit}/${summary.totalFound} lines)`
  );
}
