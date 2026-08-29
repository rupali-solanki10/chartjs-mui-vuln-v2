import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Tooltip from "@mui/material/Tooltip";
import type { Manifest, KaiStatusComposition } from "../types";
import { TRIAGE_COLORS as COLORS } from "../theme";

const SEV_ORDER = ["critical", "high", "medium", "low"] as const;
const SEV_LABEL: Record<string, string> = {
  critical: "Critical",
  high: "High",
  medium: "Medium",
  low: "Low",
};

/**
 * The creative visualization from the assignment spec: "a relationship
 * between AI and manual analysis results."
 *
 * Earlier drafts of this sketched it as a Venn diagram — two circles,
 * an overlap region for "agreement." That doesn't actually fit this
 * dataset: `kaiStatus` is a single field per finding (unset / "invalid -
 * norisk" / "ai-invalid-norisk"), not two independent judgments that could
 * both apply to the same finding. There's no overlap to measure, because
 * a finding can't be simultaneously cleared by both.
 *
 * What the data actually supports, and what's genuinely informative: a
 * composition breakdown *by severity* — how much of each severity tier is
 * unreviewed vs. cleared by a human vs. cleared by the model. That reveals
 * the real oversight question: does the AI reviewer only clear low-stakes
 * noise, or does it also dismiss things a human should have looked at?
 *
 * Reading the real numbers here: AI clears only 2 of 1,773 criticals
 * fleet-wide, versus 356 cleared by manual review — the model is
 * conservative on the highest-severity tier specifically, which is the
 * opposite of what a naive "AI replaces manual review" assumption would
 * predict, and is worth surfacing rather than burying in a table.
 */
export default function TriageCompositionChart({ manifest }: { manifest: Manifest }) {
  const bySeverity = manifest.charts.kaiStatusBySeverity;

  return (
    <Box>
      <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
        {SEV_ORDER.map((sev) => {
          const c: KaiStatusComposition = bySeverity[sev];
          const total = c.none + c.manual + c.ai || 1;
          return (
            <Box key={sev}>
              <Box sx={{ display: "flex", justifyContent: "space-between", mb: 0.5 }}>
                <Typography variant="caption" sx={{ fontWeight: 600 }}>
                  {SEV_LABEL[sev]}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {c.manual + c.ai} of {total} cleared
                </Typography>
              </Box>
              <Box sx={{ display: "flex", height: 14, borderRadius: 1, overflow: "hidden" }}>
                <Tooltip title={`${c.none} unreviewed / still active`}>
                  <Box sx={{ width: `${(c.none / total) * 100}%`, bgcolor: COLORS.none }} />
                </Tooltip>
                <Tooltip title={`${c.manual} cleared by manual review (Analysis)`}>
                  <Box sx={{ width: `${(c.manual / total) * 100}%`, bgcolor: COLORS.manual }} />
                </Tooltip>
                <Tooltip title={`${c.ai} cleared by AI review (AI Analysis)`}>
                  <Box sx={{ width: `${(c.ai / total) * 100}%`, bgcolor: COLORS.ai }} />
                </Tooltip>
              </Box>
            </Box>
          );
        })}
      </Box>

      <Box sx={{ display: "flex", gap: 2, mt: 1.5, flexWrap: "wrap" }}>
        <LegendDot color={COLORS.none} label="Unreviewed / active" />
        <LegendDot color={COLORS.manual} label="Cleared — manual (Analysis)" />
        <LegendDot color={COLORS.ai} label="Cleared — AI (AI Analysis)" />
      </Box>

      <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 1.5 }}>
        AI review clears {bySeverity.critical.ai} of {bySeverity.critical.none +
          bySeverity.critical.manual +
          bySeverity.critical.ai}{" "}
        critical findings fleet-wide, versus {bySeverity.critical.manual} cleared by manual
        review — the model is conservative on the highest-severity tier.
      </Typography>
    </Box>
  );
}

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
      <Box sx={{ width: 9, height: 9, borderRadius: "50%", bgcolor: color }} />
      <Typography variant="caption" color="text.secondary">
        {label}
      </Typography>
    </Box>
  );
}
