import Chip from "@mui/material/Chip";
import { useTheme } from "@mui/material/styles";

const LIGHT: Record<string, { bg: string; fg: string; border: string }> = {
  critical: { bg: "#FCEBEB", fg: "#791F1F", border: "#E24B4A" },
  high: { bg: "#FAECE7", fg: "#712B13", border: "#D85A30" },
  medium: { bg: "#FAEEDA", fg: "#633806", border: "#BA7517" },
  low: { bg: "#E6F1FB", fg: "#0C447C", border: "#378ADD" },
};

// Same hues as SEVERITY_COLORS in theme.ts, tinted for a dark surface —
// the light-mode set above would clash badly against a dark background
// (light pink/amber/blue chips sitting in a dark table row), which the
// previous version of this component didn't account for because dark mode
// wasn't wired into the real theme yet.
const DARK: Record<string, { bg: string; fg: string; border: string }> = {
  critical: { bg: "#3B1315", fg: "#FCA5A5", border: "#7F1D1D" },
  high: { bg: "#3A1F0A", fg: "#FDBA74", border: "#7C2D12" },
  medium: { bg: "#3A2A08", fg: "#FCD34D", border: "#78350F" },
  low: { bg: "#14213D", fg: "#93C5FD", border: "#1E3A8A" },
};

/**
 * Color-coded severity chip, used consistently in the table, detail view,
 * and comparison drawer — don't render `{v.severity}` as bare text.
 */
export default function SeverityChip({ severity }: { severity?: string }) {
  const theme = useTheme();
  const key = (severity || "").toLowerCase();
  const c = (theme.palette.mode === "dark" ? DARK : LIGHT)[key];

  if (!c) {
    return <Chip size="small" label={severity || "unknown"} variant="outlined" />;
  }

  return (
    <Chip
      size="small"
      label={key}
      sx={{
        bgcolor: c.bg,
        color: c.fg,
        border: `1px solid ${c.border}`,
        fontWeight: 600,
        textTransform: "capitalize",
      }}
    />
  );
}
