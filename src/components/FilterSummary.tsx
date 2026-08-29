import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import Typography from "@mui/material/Typography";
import Tooltip from "@mui/material/Tooltip";
import { SEVERITY_COLORS } from "../theme";

const SEV_ORDER = ["critical", "high", "medium", "low"] as const;
const SEV_LABEL: Record<string, string> = {
  critical: "Critical",
  high: "High",
  medium: "Medium",
  low: "Low",
};

export default function FilterSummary({
  total,
  filtered,
  activeFilters,
  totalBySeverity,
  filteredBySeverity,
}: {
  total: number;
  filtered: number;
  activeFilters: Record<string, unknown>;
  /** Severity counts among ALL of this image's findings (pre-filter). */
  totalBySeverity: Record<string, number>;
  /** Severity counts among the currently-filtered findings. */
  filteredBySeverity: Record<string, number>;
}) {
  const pct = total > 0 ? Math.round(((total - filtered) / total) * 100) : 0;
  const denom = Math.max(1, total);

  return (
    <Box display="flex" flexDirection="column" gap={1}>
      <Box display="flex" alignItems="center" gap={1}>
        <Typography variant="body2">
          Showing {filtered} of {total} vulnerabilities
        </Typography>
        <Typography variant="caption" color="text.secondary">
          ({pct}% filtered out)
        </Typography>
      </Box>

      <Box display="flex" gap={1} flexWrap="wrap">
        {Object.entries(activeFilters)
          .filter(([, v]) => v !== undefined && v !== null && v !== "")
          .map(([k, v]) => (
            <Chip
              key={k}
              label={`${k}: ${Array.isArray(v) ? v.join(",") : String(v)}`}
              size="small"
            />
          ))}
      </Box>

      {/*
       * Severity-segmented bar: replaces a plain LinearProgress (which
       * only ever showed one aggregate percentage — a "progress" metaphor
       * that doesn't really fit "how much of a static list is left after
       * filtering" anyway). Each severity gets a band sized by its actual
       * share of the total (same convention as Overview.tsx's
       * SeverityRail), split into a solid "still visible" portion and a
       * dimmed "hidden by filters" portion of the *same* color — so it
       * shows not just how much got filtered out, but which severities
       * that filtering actually hit. A bar that's mostly dimmed
       * specifically in the critical band is a much more useful signal
       * than "60% filtered out" on its own.
       */}
      <Box sx={{ display: "flex", height: 10, borderRadius: 1, overflow: "hidden" }}>
        {SEV_ORDER.map((sev) => {
          const bandTotal = totalBySeverity[sev] || 0;
          if (bandTotal === 0) return null;
          const visible = filteredBySeverity[sev] || 0;
          const hidden = bandTotal - visible;
          const color = SEVERITY_COLORS[sev as keyof typeof SEVERITY_COLORS];

          return (
            <Box key={sev} sx={{ display: "flex", width: `${(bandTotal / denom) * 100}%` }}>
              {visible > 0 && (
                <Tooltip title={`${visible} ${SEV_LABEL[sev]} shown`}>
                  <Box sx={{ width: `${(visible / bandTotal) * 100}%`, bgcolor: color }} />
                </Tooltip>
              )}
              {hidden > 0 && (
                <Tooltip title={`${hidden} ${SEV_LABEL[sev]} hidden by the current filters`}>
                  <Box sx={{ width: `${(hidden / bandTotal) * 100}%`, bgcolor: color, opacity: 0.22 }} />
                </Tooltip>
              )}
            </Box>
          );
        })}
      </Box>

      <Box sx={{ display: "flex", gap: 1.5, flexWrap: "wrap" }}>
        {SEV_ORDER.map((sev) => (
          <Box key={sev} sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
            <Box
              sx={{
                width: 8,
                height: 8,
                borderRadius: "50%",
                bgcolor: SEVERITY_COLORS[sev as keyof typeof SEVERITY_COLORS],
              }}
            />
            <Typography variant="caption" color="text.secondary">
              {SEV_LABEL[sev]}
            </Typography>
          </Box>
        ))}
        <Typography variant="caption" color="text.secondary" sx={{ fontStyle: "italic" }}>
          (faded = hidden by current filters)
        </Typography>
      </Box>
    </Box>
  );
}
