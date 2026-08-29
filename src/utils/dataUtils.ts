// ...existing code...
/**
 * Utility functions to transform vulnerability JSON into chart/table-friendly structures.
 */

import type { Vulnerability, Metadata, Image } from "../types";

/**
 * Return the vulnerability list (safe), tagging each entry with a stable
 * `rowId` (its position in the source array) if it doesn't already have
 * one. This is the one place that matters: everything downstream
 * (VulnTable's selection, Dashboard's Compare, the detail-view link) reads
 * `rowId` off the objects this function returns, rather than recomputing
 * it — so as long as every caller gets its Vulnerability[] through here,
 * the id stays consistent. See the `rowId` field comment in types.ts for
 * why `cve` alone can't serve this purpose (it's routinely repeated
 * within one image, once per affected package).
 */
export function flattenVulns(image?: Image | null): Vulnerability[] {
    const raw = (image && Array.isArray(image.vulnerabilities) && image.vulnerabilities) || [];
    return raw.map((v, i) => (v.rowId === undefined ? { ...v, rowId: i } : v));
}

/**
 * Aggregate counts by severity.
 */
export function aggregateSeverityCounts(vulns: Vulnerability[]) {
    const out: Record<string, number> = { critical: 0, high: 0, medium: 0, low: 0, unknown: 0 };
    vulns.forEach((v) => {
        const s = (v.severity || "unknown").toLowerCase();
        if (out[s] !== undefined) out[s] += 1;
        else out.unknown += 1;
    });
    return out;
}

/**
 * Group vulnerabilities by owner and severity for stacked charts.
 * Returns { owners, severities, matrix } where matrix[owner][severityIndex] = count
 */
export function groupByOwnerAndSeverity(vulns: Vulnerability[]) {
    const severities = ["critical", "high", "medium", "low"];
    const owners = Array.from(new Set(vulns.map((v) => v.owner || "system")));
    const matrix: Record<string, number[]> = {};
    owners.forEach((o) => (matrix[o] = severities.map(() => 0)));
    vulns.forEach((v) => {
        const owner = v.owner || "system";
        const s = (v.severity || "unknown").toLowerCase();
        const idx = severities.indexOf(s);
        if (idx >= 0) matrix[owner][idx] += 1;
        else {
            // count unknowns in last bucket (optional)
        }
    });
    return { owners, severities, matrix };
}

/**
 * Top N packages by vulnerability count.
 */
export function topPackagesByVulnCount(vulns: Vulnerability[], topN = 10) {
    const counts = new Map<string, number>();
    vulns.forEach((v) => {
        const pkg = v.packageName || "unknown";
        counts.set(pkg, (counts.get(pkg) || 0) + 1);
    });
    return Array.from(counts.entries())
        .map(([packageName, count]) => ({ packageName, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, topN);
}

/**
 * Time series aggregation by month (YYYY-MM) for a date field (published or fixDate).
 */
export function timeSeriesByMonth(
    vulns: Vulnerability[],
    dateField: "published" | "fixDate" = "published"
) {
    const map = new Map<string, number>();
    vulns.forEach((v) => {
        const ds = v[dateField];
        if (!ds) return;
        const d = new Date(ds);
        if (Number.isNaN(d.getTime())) return;
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; // YYYY-MM
        map.set(key, (map.get(key) || 0) + 1);
    });
    const sorted = Array.from(map.entries()).sort(([a], [b]) => (a > b ? 1 : -1));
    return sorted.map(([date, count]) => ({ date, count }));
}

/**
 * Return vulnerabilities that appear to have a fix available.
 * (heuristic: has fixDate or status contains 'fixed')
 */
export function getFixableVulns(vulns: Vulnerability[]) {
    return vulns.filter((v) => !!v.fixDate || (v.status && /fix|fixed/i.test(String(v.status))));
}

/**
 * CVSS distribution buckets.
 */
export function cvssBuckets(vulns: Vulnerability[]) {
    const buckets = { none: 0, low: 0, medium: 0, high: 0, critical: 0 };
    vulns.forEach((v) => {
        const score = Number(v.cvss ?? NaN);
        if (Number.isNaN(score)) {
            buckets.none += 1;
        } else if (score < 4) buckets.low += 1;
        else if (score < 7) buckets.medium += 1;
        else if (score < 9) buckets.high += 1;
        else buckets.critical += 1;
    });
    return buckets;
}

/**
 * Aggregate counts by origin (system vs user) for severities.
 * Classification heuristic:
 * - owner === 'system' or falsy => system
 * - otherwise => user
 */
export function systemVsUserBySeverity(vulns: Vulnerability[]) {
    const severities = ["critical", "high", "medium", "low"];
    const systemCounts = severities.map(() => 0);
    const userCounts = severities.map(() => 0);

    vulns.forEach((v) => {
        const s = (v.severity || "unknown").toLowerCase();
        const idx = severities.indexOf(s);
        const owner = (v.owner || "system").toLowerCase();
        const isSystem = owner === "system" || owner === "" || owner === "unknown";
        if (idx >= 0) {
            if (isSystem) systemCounts[idx] += 1;
            else userCounts[idx] += 1;
        }
    });

    return { labels: severities, systemCounts, userCounts };
}

/**
 * Count risk factors across vulnerabilities.
 * Handles several possible shapes for `v.riskFactors`:
 * - object map { factorName: boolean }
 * - array of strings ["factorA", ...]
 * - single string
 */
export function countRiskFactors(vulns: Vulnerability[]) {
    const counts = new Map<string, number>();
    vulns.forEach((v) => {
        const rf = (v as Vulnerability).riskFactors;
        if (!rf) return;
        if (Array.isArray(rf)) {
            rf.forEach((f) => {
                const key = String(f || "unknown");
                counts.set(key, (counts.get(key) || 0) + 1);
            });
        } else if (typeof rf === "object") {
            Object.entries(rf).forEach(([k, val]) => {
                // count it if truthy (e.g., { exposed: true }) or if numeric weight
                if (val) counts.set(k, (counts.get(k) || 0) + 1);
            });
        } else if (typeof rf === "string") {
            counts.set(rf, (counts.get(rf) || 0) + 1);
        }
    });

    return Array.from(counts.entries())
        .map(([factor, count]) => ({ factor, count }))
        .sort((a, b) => b.count - a.count);
}

/**
 * Generic filter helper for tables and lists.
 * filters: { severity?, owner?, packageName?, hasFix?, text? }
 */
export function filterVulns(
    vulns: Vulnerability[],
    filters: {
        severity?: string | string[];
        owner?: string | string[];
        packageName?: string;
        hasFix?: boolean;
        text?: string;
    }
) {
    const { severity, owner, packageName, hasFix, text } = filters;
    const sevSet = Array.isArray(severity) ? severity.map((s) => s.toLowerCase()) : severity ? [String(severity).toLowerCase()] : null;
    const ownerSet = Array.isArray(owner) ? owner : owner ? [owner] : null;

    return vulns.filter((v) => {
        if (sevSet && !sevSet.includes((v.severity || "").toLowerCase())) return false;
        if (ownerSet && !ownerSet.includes(v.owner || "")) return false;
        if (packageName && !(v.packageName || "").toLowerCase().includes(packageName.toLowerCase())) return false;
        if (typeof hasFix === "boolean") {
            const fixed = !!v.fixDate || (v.status && /fix|fixed/i.test(String(v.status)));
            if (hasFix !== fixed) return false;
        }
        if (text) {
            const hay = `${v.cve} ${v.description || ""} ${v.packageName || ""} ${v.status || ""}`.toLowerCase();
            if (!hay.includes(text.toLowerCase())) return false;
        }
        return true;
    });
}

/**
 * Transform metadata or computed severity counts into Chart.js dataset for a single bar chart.
 */
export function severityChartDataFromMetadata(metadata?: Metadata) {
    const labels = ["critical", "high", "medium", "low"];
    const data = [
        metadata?.criticalVulns || 0,
        metadata?.highVulns || 0,
        metadata?.mediumVulns || 0,
        metadata?.lowVulns || 0
    ];
    return { labels, datasets: [{ label: "Count", data }] };
}

/** Risk-factor keys/names as a flat string array, regardless of the raw shape
 * (object map, array of strings, or single string — see countRiskFactors).
 * Exported so anything that needs a normalized list (computeRiskScore here,
 * ComparisonDrawer.tsx's per-attribute table) shares one implementation
 * instead of each re-deriving it from the raw shape independently. */
export function riskFactorNames(v: Vulnerability): string[] {
    const rf = v.riskFactors;
    if (Array.isArray(rf)) return rf.map(String);
    if (rf && typeof rf === "object") return Object.keys(rf).filter((k) => (rf as Record<string, unknown>)[k]);
    if (typeof rf === "string" && rf) return [rf];
    return [];
}

/**
 * Composite 0-100 risk score for a single finding, blending severity, CVSS,
 * an "actively exploitable" signal, and risk-factor count into one number —
 * the input to the "critical watchlist" visualization (see
 * CriticalWatchlist.tsx), which needs to rank *within* a severity tier, not
 * just bucket by it the way SeverityChip/aggregateSeverityCounts already do.
 *
 * The exploit signal is read from `riskFactors` (matching an entry like
 * "Exploit exists - POC" or "Remote execution"), not from `v.exploitability`
 * or the raw dataset's own `exploit` field — checked against the real
 * ~370MB export, `exploit` is an empty string on every finding sampled, so a
 * score that depended on it would silently never move. `exploitability` is
 * still checked first for forward-compatibility if a future dataset
 * populates it, but the real signal today lives in riskFactors.
 *
 * Findings kaiStatus has already cleared ("invalid - norisk" /
 * "ai-invalid-norisk") take a penalty rather than being excluded here —
 * exclusion is what the Analysis/AI Analysis buttons already do upstream.
 * This only has to make sure a cleared finding that slips into a filtered
 * view (e.g. neither exclude toggle is on) doesn't rank as urgent.
 */
export function computeRiskScore(v: Vulnerability): number {
    const SEVERITY_BASE: Record<string, number> = { critical: 40, high: 28, medium: 14, low: 5 };
    const sevBase = SEVERITY_BASE[(v.severity || "").toLowerCase()] ?? 0;

    const cvss = Number(v.cvss);
    const cvssPoints = Number.isFinite(cvss) ? (Math.max(0, Math.min(cvss, 10)) / 10) * 30 : 0;

    const factors = riskFactorNames(v);
    const hasExploitSignal =
        (typeof v.exploitability === "number" && v.exploitability > 0) ||
        (typeof v.exploitability === "string" && v.exploitability.trim().length > 0) ||
        factors.some((f) => /exploit/i.test(f));
    const exploitPoints = hasExploitSignal ? 15 : 0;

    const factorPoints = Math.min(factors.length * 3, 15);

    const kai = String(v.kaiStatus || "").toLowerCase();
    const clearedPenalty = kai === "invalid - norisk" || kai === "ai-invalid-norisk" ? 20 : 0;

    const raw = sevBase + cvssPoints + exploitPoints + factorPoints - clearedPenalty;
    return Math.max(0, Math.min(100, Math.round(raw)));
}

/**
 * Top N findings from the given (already-filtered) list, ranked by
 * computeRiskScore rather than severity/CVSS alone.
 */
export function topRiskFindings(
    vulns: Vulnerability[],
    limit = 5
): Array<{ vuln: Vulnerability; score: number }> {
    return vulns
        .map((vuln) => ({ vuln, score: computeRiskScore(vuln) }))
        .sort((a, b) => b.score - a.score)
        .slice(0, limit);
}

/* Example usage (commented):
const { image } = useImageData(imageId); // see context/dataLoader.ts
const vulns = flattenVulns(image);
const severityCounts = aggregateSeverityCounts(vulns);
const topPkgs = topPackagesByVulnCount(vulns, 20);
*/