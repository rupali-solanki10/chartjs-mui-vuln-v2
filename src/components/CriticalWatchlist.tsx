import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import CircularProgress from "@mui/material/CircularProgress";
import { Link as RouterLink } from "react-router-dom";
import SeverityChip from "./SeverityChip";
import { topRiskFindings } from "../utils/dataUtils";
import { SEVERITY_COLORS, FONT_MONO } from "../theme";
import type { Vulnerability } from "../types";

/**
 * The assignment's other original-visualization requirement: "an original
 * approach to highlighting the most critical vulnerabilities after
 * filtering." `VulnTable` already defaults to CVSS-descending, which
 * satisfies "show the worst first," but that's still just a table row at
 * the top of a list — same styling as everything below it, easy to scroll
 * past. "Highlight" asks for something that reads as a different kind of
 * UI element, not just a sort order.
 *
 * This ranks the *currently filtered* vulns (whatever FilterControls /
 * Analysis / AI Analysis have left visible) by a composite risk score —
 * severity + CVSS + exploitability + risk-factor count, not severity alone
 * — and renders each as a ring gauge + summary row instead of a table row.
 * Because it operates on the already-filtered list, it doubles as a live
 * answer to "what changed when I applied that filter": the watchlist
 * re-ranks (or empties out) the moment a filter removes what used to be
 * #1, which is a more concrete sense of filter impact than a count alone.
 *
 * See `computeRiskScore` / `topRiskFindings` in utils/dataUtils.ts for the
 * exact weighting and the rationale for penalizing (not excluding) findings
 * kaiStatus has already cleared.
 */
export default function CriticalWatchlist({
  vulns,
  imageId,
  limit = 5,
}: {
  vulns: Vulnerability[];
  imageId: string;
  limit?: number;
}) {
  const top = topRiskFindings(vulns, limit);

  if (top.length === 0) {
    return (
      <Typography variant="body2" color="text.secondary">
        No findings match the current filters.
      </Typography>
    );
  }

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
      {top.map(({ vuln, score }, i) => {
        const sevKey = (vuln.severity || "").toLowerCase();
        const ringColor =
          SEVERITY_COLORS[sevKey as keyof typeof SEVERITY_COLORS] || "#94a3b8";
        const factors = summarizeFactors(vuln);

        return (
          <Box
            key={vuln.rowId ?? `${vuln.cve}-${i}`}
            component={RouterLink}
            to={`/image/${imageId}/vuln/${encodeURIComponent(vuln.cve)}?${new URLSearchParams(
              { pkg: vuln.packageName ?? "", ver: vuln.packageVersion ?? "" },
            ).toString()}`}
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 1.5,
              p: 1,
              borderRadius: 1.5,
              textDecoration: "none",
              color: "inherit",
              border: "1px solid",
              borderColor: "divider",
              "&:hover": { bgcolor: "action.hover" },
            }}
          >
            <Typography
              variant="caption"
              sx={{ width: 16, textAlign: "center", color: "text.secondary", fontWeight: 700 }}
            >
              {i + 1}
            </Typography>

            <Box sx={{ position: "relative", display: "inline-flex", flexShrink: 0 }}>
              <CircularProgress
                variant="determinate"
                value={score}
                size={40}
                thickness={5}
                sx={{ color: ringColor }}
              />
              <Box
                sx={{
                  position: "absolute",
                  inset: 0,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Typography variant="caption" sx={{ fontWeight: 700, fontSize: 11 }}>
                  {score}
                </Typography>
              </Box>
            </Box>

            <Box sx={{ minWidth: 0, flexGrow: 1 }}>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <Typography variant="body2" sx={{ fontFamily: FONT_MONO, fontWeight: 600 }} noWrap>
                  {vuln.cve}
                </Typography>
                <SeverityChip severity={vuln.severity} />
              </Box>
              <Typography
                variant="caption"
                color="text.secondary"
                noWrap
                sx={{ display: "block" }}
              >
                {vuln.packageName || "unknown package"}
                {vuln.packageVersion ? ` @ ${vuln.packageVersion}` : ""}
                {factors ? ` • ${factors}` : ""}
              </Typography>
            </Box>
          </Box>
        );
      })}
    </Box>
  );
}

/** Up to two risk-factor names, for the compact subtitle line under a CVE. */
function summarizeFactors(v: Vulnerability): string {
  const rf = v.riskFactors;
  let names: string[] = [];
  if (Array.isArray(rf)) names = rf.map(String);
  else if (rf && typeof rf === "object") {
    names = Object.entries(rf)
      .filter(([, val]) => val)
      .map(([k]) => k);
  } else if (typeof rf === "string" && rf) names = [rf];
  return names.slice(0, 2).join(", ");
}
