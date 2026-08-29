import { useMemo } from "react";
import type { Vulnerability, FilterState } from "../types";

/**
 * Builds inverted indices (severity/owner/kaiStatus -> row indices) over a
 * vulnerability list and returns a filter function. Same technique as the
 * original DataContext, generalized to work on whichever image's vulns are
 * currently loaded rather than a single hardcoded image.
 */
export function useFilteredVulns(
  vulns: Vulnerability[],
  filters: FilterState,
): Vulnerability[] {
  const index = useMemo(() => {
    const bySeverity = new Map<string, Set<number>>();
    const byOwner = new Map<string, Set<number>>();
    const byKaiStatus = new Map<string, Set<number>>();

    vulns.forEach((v, i) => {
      const s = (v.severity || "unknown").toLowerCase();
      if (!bySeverity.has(s)) bySeverity.set(s, new Set());
      bySeverity.get(s)!.add(i);

      const o = v.owner || "unknown";
      if (!byOwner.has(o)) byOwner.set(o, new Set());
      byOwner.get(o)!.add(i);

      const k = String(v.kaiStatus || "");
      if (!byKaiStatus.has(k)) byKaiStatus.set(k, new Set());
      byKaiStatus.get(k)!.add(i);
    });

    return { bySeverity, byOwner, byKaiStatus };
  }, [vulns]);

  return useMemo(() => {
    const { severity, owner, excludeKaiStatus, text, startDate, endDate } = filters;
    const n = vulns.length;
    let resultSet: Set<number> | null = null;

    const intersect = (s: Set<number> | undefined) => {
      if (!s) {
        resultSet = new Set();
        return;
      }
      if (resultSet === null) resultSet = new Set(s);
      else {
        const next = new Set<number>();
        for (const v of resultSet) if (s.has(v)) next.add(v);
        resultSet = next;
      }
    };

    const resolveKaiSet = (status: string) =>
      status === "norisk"
        ? new Set<number>([
            ...(index.byKaiStatus.get("invalid - norisk") ?? []),
            ...(index.byKaiStatus.get("ai-invalid-norisk") ?? []),
          ])
        : (index.byKaiStatus.get(status) ?? new Set<number>());

    if (severity) intersect(index.bySeverity.get(severity.toLowerCase()));
    if (owner) intersect(index.byOwner.get(owner));

    if (resultSet === null) resultSet = new Set(Array.from({ length: n }, (_, i) => i));

    // Analysis / AI Analysis: both can be active at once, so this is always
    // a list. Each active entry removes its matching rows independently.
    if (excludeKaiStatus && excludeKaiStatus.length > 0) {
      const excludeSet = new Set<number>();
      excludeKaiStatus.forEach((ex) => {
        for (const i of resolveKaiSet(ex)) excludeSet.add(i);
      });
      for (const e of excludeSet) resultSet.delete(e);
    }

    // Relative windows ("last 7 days") are resolved to concrete startDate/
    // endDate values by the caller at selection time, not here, so this
    // stays pure and deterministic for a given set of filters.
    let startTs: number | null = null;
    let endTs: number | null = null;
    if (startDate) {
      const d = new Date(startDate);
      if (!Number.isNaN(d.getTime())) startTs = d.getTime();
    }
    if (endDate) {
      const d = new Date(endDate);
      if (!Number.isNaN(d.getTime())) endTs = d.getTime() + 24 * 60 * 60 * 1000 - 1;
    }

    const textLower = text ? text.toLowerCase() : null;
    const out: Vulnerability[] = [];
    for (const idx of resultSet) {
      const v = vulns[idx];

      if (startTs !== null || endTs !== null) {
        const pub = v.published ? new Date(v.published).getTime() : NaN;
        if (Number.isNaN(pub)) continue;
        if (startTs !== null && pub < startTs) continue;
        if (endTs !== null && pub > endTs) continue;
      }

      if (textLower) {
        const hay = `${v.cve} ${v.description || ""} ${v.packageName || ""} ${
          v.status || ""
        }`.toLowerCase();
        if (!hay.includes(textLower)) continue;
      }

      out.push(v);
    }

    return out;
  }, [vulns, filters, index]);
}
