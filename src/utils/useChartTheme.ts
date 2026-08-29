import { useTheme } from "@mui/material/styles";

/**
 * Chart.js styling derived from the app's actual MUI theme, shared across
 * SeverityChart/RiskFactorsChart/TimeSeriesChart.
 *
 * Before this, those three were the one place the app still read as
 * "assembled from library defaults" rather than one designed system —
 * Chart.js renders with its own default font/tick/grid colors regardless
 * of the surrounding page, so they visually sat apart from the rest of the
 * app (which uses Inter/Space Grotesk + theme.ts's light/dark palettes
 * everywhere else, e.g. SeverityChip.tsx's mode-aware color maps). This
 * hook pulls the same text/divider colors and font out of the live theme
 * so the three charts automatically track light/dark mode instead of
 * needing their own hardcoded palette.
 */
export function useChartTheme() {
  const theme = useTheme();
  const isDark = theme.palette.mode === "dark";
  return {
    fontFamily: theme.typography.fontFamily ?? "'Inter', system-ui, sans-serif",
    textColor: theme.palette.text.secondary,
    gridColor: theme.palette.divider,
    accentColor: theme.palette.primary.main,
    isDark,
  };
}
