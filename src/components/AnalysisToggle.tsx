import type { ReactNode } from "react";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import Tooltip from "@mui/material/Tooltip";
import FilterAltIcon from "@mui/icons-material/FilterAlt";
import SmartToyIcon from "@mui/icons-material/SmartToy";
import { TRIAGE_COLORS, FONT_MONO } from "../theme";
import type { Vulnerability } from "../types";

const KAI = {
  manual: "invalid - norisk",
  ai: "ai-invalid-norisk",
} as const;

function countByKai(vulns: Vulnerability[], status: string): number {
  let n = 0;
  for (const v of vulns) {
    if (String(v.kaiStatus || "").toLowerCase() === status.toLowerCase()) n++;
  }
  return n;
}

function Toggle({
  active,
  color,
  icon,
  label,
  count,
  total,
  tooltip,
  onClick,
}: {
  active: boolean;
  color: string;
  icon: ReactNode;
  label: string;
  count: number;
  total: number;
  tooltip: string;
  onClick: () => void;
}) {
  const pct = total > 0 ? (count / total) * 100 : 0;
  return (
    <Tooltip title={tooltip}>
      <ButtonBase
        onClick={onClick}
        aria-pressed={active}
        sx={{
          position: "relative",
          overflow: "hidden",
          display: "flex",
          alignItems: "center",
          gap: 1,
          px: 1.5,
          py: 0.75,
          borderRadius: 2,
          border: "1px solid",
          borderColor: active ? color : "divider",
          transition: "border-color .15s ease",
        }}
      >
        {/* Impact fill: width is this toggle's share of the current
            image's findings, so the bar itself communicates "how much of
            the table this would clear" rather than just a bare number. */}
        <Box
          aria-hidden
          sx={{
            position: "absolute",
            inset: 0,
            width: `${pct}%`,
            bgcolor: color,
            opacity: active ? 0.18 : 0.08,
            transition: "width .3s ease, opacity .15s ease",
          }}
        />
        <Box sx={{ position: "relative", display: "flex", color, lineHeight: 0 }}>{icon}</Box>
        <Typography variant="body2" sx={{ position: "relative", fontWeight: 600 }}>
          {label}
        </Typography>
        <Typography
          variant="caption"
          sx={{
            position: "relative",
            fontWeight: 700,
            fontFamily: FONT_MONO,
            color: active ? color : "text.secondary",
          }}
        >
          {active ? `−${count} hidden` : `${count} found`}
        </Typography>
      </ButtonBase>
    </Tooltip>
  );
}

/**
 * The two required action buttons, redesigned so each one visually shows
 * its own impact instead of being a plain MUI Button indistinguishable
 * from every other control on the toolbar (the assignment specifically
 * asks for "creative and intuitive visual design" here).
 *
 * Each toggle is colored with the same manual/AI palette as
 * TriageCompositionChart (see theme.ts's TRIAGE_COLORS — single source of
 * truth so "Analysis" always means the same blue everywhere it appears),
 * shows how many of the *current image's* findings carry that kaiStatus
 * value, and fills a proportional background bar so the control reads as
 * "this much of the table" rather than a bare count. Toggling state is
 * still driven entirely by `excludeKaiStatus` (Dashboard.tsx) — this
 * component only changes how that state is presented.
 */
export default function AnalysisToggle({
  vulns,
  excludeSet,
  onToggle,
}: {
  /** The current image's full, unfiltered vulnerability list — impact
   *  counts are computed against this, not the already-filtered result,
   *  so each toggle's number doesn't change depending on what else is
   *  currently active. */
  vulns: Vulnerability[];
  excludeSet: Set<string>;
  onToggle: (status: string) => void;
}) {
  const manualCount = countByKai(vulns, KAI.manual);
  const aiCount = countByKai(vulns, KAI.ai);
  const total = vulns.length;

  return (
    <Stack direction="row" spacing={1}>
      <Toggle
        active={excludeSet.has(KAI.manual)}
        color={TRIAGE_COLORS.manual}
        icon={<FilterAltIcon fontSize="small" />}
        label="Analysis"
        count={manualCount}
        total={total}
        tooltip="Hide findings manually cleared as 'invalid - norisk'"
        onClick={() => onToggle(KAI.manual)}
      />
      <Toggle
        active={excludeSet.has(KAI.ai)}
        color={TRIAGE_COLORS.ai}
        icon={<SmartToyIcon fontSize="small" />}
        label="AI Analysis"
        count={aiCount}
        total={total}
        tooltip="Hide findings the AI cleared as 'ai-invalid-norisk'"
        onClick={() => onToggle(KAI.ai)}
      />
    </Stack>
  );
}
