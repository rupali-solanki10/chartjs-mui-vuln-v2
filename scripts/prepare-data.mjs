#!/usr/bin/env node
/**
 * Build-time data preparation.
 *
 * Problem: the raw ecosystem export (ui_demo.json) is 300MB+ and contains
 * every group -> repo -> image -> vulnerability in one JSON tree. Loading,
 * parsing, structured-cloning, and re-caching that whole tree in a browser
 * tab (as the previous implementation did) is what made the app only able
 * to show a single hardcoded image.
 *
 * Fix: do the expensive parse ONCE, here, on a machine with real memory,
 * and emit many small static files instead:
 *   - public/data/manifest.json      groups/repos/images + severity roll-ups
 *       (no vulnerability arrays -> tiny, loads instantly on app start)
 *   - public/data/images/<id>.json   one file per image, full vuln array
 *       (only fetched when the user actually opens that image)
 *   - public/data/cve-index.json     cross-fleet CVE -> affected images index
 *       (powers ecosystem-wide search suggestions)
 *
 * manifest.json also carries three small fleet-wide aggregates (computed
 * once here, not client-side) that power the ecosystem-level charts on
 * Overview.tsx:
 *   - charts.riskFactorCounts    risk factor -> frequency, across all vulns
 *   - charts.severityTrend       per-month counts, split by severity, from
 *       each vuln's `published` date
 *   - charts.kaiStatusBySeverity per-severity breakdown of unreviewed vs.
 *       cleared-by-Analysis (manual) vs. cleared-by-AI-Analysis — the data
 *       behind the "AI vs. manual triage" visualization. Note this is a
 *       composition breakdown, not an overlap/agreement one: kaiStatus is
 *       a single field per finding (None | "invalid - norisk" |
 *       "ai-invalid-norisk"), not two independent judgments that could
 *       both apply to the same finding — so there's nothing to "agree or
 *       disagree" on a Venn diagram. What's actually informative is how
 *       much of each severity tier each reviewer type clears.
 *
 * The source can be a local file path OR an http(s) URL — if it's a URL,
 * it's downloaded to a temp file first, then processed the same way. This
 * is a build-time-only fetch (Node, run once), which is a completely
 * different thing from the browser fetching and parsing the whole file at
 * runtime — that's the pattern this whole pipeline exists to avoid.
 *
 * Run whenever the source data changes:
 *   node scripts/prepare-data.mjs [path-or-url] [outDir]
 *
 * With no arguments, defaults to fetching the canonical dataset URL below —
 * so `npm run prepare-data` works out of the box with no local file needed.
 *
 * For files too large to comfortably fit in Node's default heap, run with:
 *   node --max-old-space-size=4096 scripts/prepare-data.mjs ...
 * (the npm script already does this). For files that don't fit in memory
 * at all, swap the JSON.parse below for a streaming parser (e.g.
 * `stream-json`) that emits one image at a time — the output shape here
 * doesn't need to change, only how raw is read.
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const DEFAULT_SOURCE_URL =
  "https://media.githubusercontent.com/media/chanduusc/Ui-Demo-Data/main/ui_demo.json";

const srcArg = process.argv[2] ?? DEFAULT_SOURCE_URL;
const outDir = process.argv[3] ?? path.join(__dirname, "../public/data");

async function resolveSourcePath(arg) {
  if (!/^https?:\/\//i.test(arg)) {
    if (!fs.existsSync(arg)) {
      console.error(`Source file not found: ${arg}`);
      console.error("Usage: node scripts/prepare-data.mjs [path-or-url] [outDir]");
      process.exit(1);
    }
    return arg;
  }

  console.log(`Downloading ${arg} ...`);
  const res = await fetch(arg);
  if (!res.ok || !res.body) {
    throw new Error(`Failed to download source: HTTP ${res.status}`);
  }

  const tmpPath = path.join(os.tmpdir(), `ui_demo-${Date.now()}.json`);
  const fileStream = fs.createWriteStream(tmpPath);
  let downloaded = 0;
  let lastLogged = 0;

  for await (const chunk of res.body) {
    fileStream.write(chunk);
    downloaded += chunk.length;
    if (downloaded - lastLogged > 25_000_000) {
      console.log(`  ${(downloaded / 1e6).toFixed(0)}MB downloaded...`);
      lastLogged = downloaded;
    }
  }
  await new Promise((resolve, reject) => {
    fileStream.end((err) => (err ? reject(err) : resolve()));
  });

  console.log(`Downloaded ${(downloaded / 1e6).toFixed(1)}MB to ${tmpPath}`);
  return tmpPath;
}

const srcPath = await resolveSourcePath(srcArg);

console.log(`Reading ${srcPath} (${(fs.statSync(srcPath).size / 1e6).toFixed(1)}MB)...`);
const raw = JSON.parse(fs.readFileSync(srcPath, "utf8"));

const groupsRaw = raw.groups ?? {};

const manifestGroups = [];
const manifestImages = [];
/** @type {Map<string, { cve:string, severity:string, cvss:number, affectedImages:number, packageNames:Set<string> }>} */
const cveAgg = new Map();

// Fleet-wide aggregates for Overview.tsx's charts — see header comment.
const riskFactorCounts = new Map();
/** @type {Map<string, {critical:number, high:number, medium:number, low:number}>} month ("YYYY-MM") -> counts */
const severityTrend = new Map();
const SEVERITIES = ["critical", "high", "medium", "low"];
const kaiStatusBySeverity = {
  critical: { none: 0, manual: 0, ai: 0 },
  high: { none: 0, manual: 0, ai: 0 },
  medium: { none: 0, manual: 0, ai: 0 },
  low: { none: 0, manual: 0, ai: 0 },
};

let imageSeq = 0;

for (const [groupKey, group] of Object.entries(groupsRaw)) {
  const repos = group.repos ?? {};
  let gCrit = 0, gHigh = 0, gMed = 0, gLow = 0, gImages = 0, gExposed = 0;

  for (const [repoKey, repo] of Object.entries(repos)) {
    const images = repo.images ?? {};

    for (const [imageKey, image] of Object.entries(images)) {
      imageSeq += 1;
      const id = `img-${String(imageSeq).padStart(5, "0")}`;

      const vulns = Array.isArray(image.vulnerabilities)
        ? image.vulnerabilities
        : [];

      let crit = 0, high = 0, med = 0, low = 0;
      for (const v of vulns) {
        const sev = (v.severity || "").toLowerCase();
        if (sev === "critical") crit++;
        else if (sev === "high") high++;
        else if (sev === "medium") med++;
        else if (sev === "low") low++;

        if (SEVERITIES.includes(sev)) {
          // Risk factors: object of factor-name -> truthy value.
          for (const factor of Object.keys(v.riskFactors || {})) {
            riskFactorCounts.set(factor, (riskFactorCounts.get(factor) || 0) + 1);
          }

          // Trend: bucket by published month, split by severity.
          if (v.published) {
            const month = String(v.published).slice(0, 7); // "YYYY-MM"
            if (/^\d{4}-\d{2}$/.test(month)) {
              let bucket = severityTrend.get(month);
              if (!bucket) {
                bucket = { critical: 0, high: 0, medium: 0, low: 0 };
                severityTrend.set(month, bucket);
              }
              bucket[sev] += 1;
            }
          }

          // AI vs. manual triage composition (see header comment — this is
          // NOT an overlap/agreement measure, kaiStatus is one field).
          const ks = v.kaiStatus;
          const bucket = kaiStatusBySeverity[sev];
          if (ks === "invalid - norisk") bucket.manual += 1;
          else if (ks === "ai-invalid-norisk") bucket.ai += 1;
          else bucket.none += 1;
        }

        const cve = v.cve;
        if (cve) {
          let entry = cveAgg.get(cve);
          if (!entry) {
            entry = {
              cve,
              severity: v.severity,
              cvss: v.cvss || 0,
              affectedImages: 0,
              packageNames: new Set(),
            };
            cveAgg.set(cve, entry);
          }
          entry.affectedImages += 1;
          if (v.packageName) entry.packageNames.add(v.packageName);
          // keep the highest-severity/cvss observation for this CVE
          if ((v.cvss || 0) > entry.cvss) entry.cvss = v.cvss || 0;
        }
      }

      const total = vulns.length;
      const riskScore = crit * 10 + high * 5 + med * 2 + low * 1;
      const exposed = !!image.exposed;

      gCrit += crit; gHigh += high; gMed += med; gLow += low;
      gImages += 1;
      if (exposed) gExposed += 1;

      // Full per-image record (including all vulnerabilities) -> own file,
      // fetched lazily by the app only when this image is opened.
      fs.mkdirSync(path.join(outDir, "images"), { recursive: true });
      fs.writeFileSync(
        path.join(outDir, "images", `${id}.json`),
        JSON.stringify({
          id,
          groupKey,
          repoKey,
          imageKey,
          name: image.name,
          version: image.version,
          baseImage: image.baseImage,
          maintainer: image.maintainer,
          createTime: image.createTime,
          buildType: image.buildType,
          exposed,
          exposedPorts: image.exposedPorts ?? [],
          metadata: image.metadata ?? {},
          vulnerabilities: vulns,
        }),
      );

      manifestImages.push({
        id,
        group: group.name ?? groupKey,
        groupId: groupKey,
        repo: repo.name ?? repoKey,
        repoId: repoKey,
        name: image.name,
        version: image.version,
        buildType: image.buildType,
        exposed,
        critical: crit,
        high,
        medium: med,
        low,
        total,
        riskScore,
      });
    }
  }

  manifestGroups.push({
    id: groupKey,
    name: group.name ?? groupKey,
    repoCount: Object.keys(repos).length,
    imageCount: gImages,
    exposedCount: gExposed,
    critical: gCrit,
    high: gHigh,
    medium: gMed,
    low: gLow,
    riskScore: gCrit * 10 + gHigh * 5 + gMed * 2 + gLow * 1,
  });
}

const overallSeverity = manifestImages.reduce(
  (acc, i) => {
    acc.critical += i.critical;
    acc.high += i.high;
    acc.medium += i.medium;
    acc.low += i.low;
    return acc;
  },
  { critical: 0, high: 0, medium: 0, low: 0 },
);

const manifest = {
  name: raw.name ?? "default",
  generatedAt: new Date().toISOString(),
  totals: {
    groups: manifestGroups.length,
    repos: manifestGroups.reduce((s, g) => s + g.repoCount, 0),
    images: manifestImages.length,
    vulns: manifestImages.reduce((s, i) => s + i.total, 0),
    exposedImages: manifestImages.filter((i) => i.exposed).length,
    severity: overallSeverity,
  },
  groups: manifestGroups.sort((a, b) => b.riskScore - a.riskScore),
  images: manifestImages.sort((a, b) => b.riskScore - a.riskScore),
  charts: {
    riskFactorCounts: Object.fromEntries(
      [...riskFactorCounts.entries()].sort((a, b) => b[1] - a[1]),
    ),
    severityTrend: [...severityTrend.entries()]
      .sort((a, b) => (a[0] < b[0] ? -1 : 1))
      .map(([month, counts]) => ({ month, ...counts })),
    kaiStatusBySeverity,
  },
};

fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(
  path.join(outDir, "manifest.json"),
  JSON.stringify(manifest),
);

const cveIndex = Array.from(cveAgg.values())
  .map((e) => ({
    cve: e.cve,
    severity: e.severity,
    cvss: e.cvss,
    affectedImages: e.affectedImages,
    packageNames: Array.from(e.packageNames).slice(0, 8),
  }))
  .sort((a, b) => b.cvss - a.cvss || b.affectedImages - a.affectedImages);

fs.writeFileSync(
  path.join(outDir, "cve-index.json"),
  JSON.stringify(cveIndex),
);

const manifestSize = fs.statSync(path.join(outDir, "manifest.json")).size;
const cveIndexSize = fs.statSync(path.join(outDir, "cve-index.json")).size;

console.log(`
Done.
  groups:  ${manifest.totals.groups}
  repos:   ${manifest.totals.repos}
  images:  ${manifest.totals.images}  (-> public/data/images/*.json, ${manifestImages.length} files)
  vulns:   ${manifest.totals.vulns}
  distinct CVEs: ${cveIndex.length}

  manifest.json:  ${(manifestSize / 1024).toFixed(1)}KB
  cve-index.json: ${(cveIndexSize / 1024 / 1024).toFixed(2)}MB
`);
