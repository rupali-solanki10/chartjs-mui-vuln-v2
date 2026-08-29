import { createTheme } from "@mui/material/styles";
import type { Theme } from "@mui/material/styles";

/**
 * Single source of truth for severity colors. Previously duplicated as a
 * local SEV_COLORS constant in SeverityChip.tsx, Overview.tsx,
 * SeverityChart.tsx, and SeverityTrendChart.tsx — four independent hex
 * lists that could silently drift apart. Import from here instead of
 * redefining.
 */
export const SEVERITY_COLORS = {
  critical: "#DC2626",
  high: "#EA580C",
  medium: "#D97706",
  low: "#2563EB",
} as const;

export const FONT_MONO = "'IBM Plex Mono', 'Roboto Mono', monospace";

/**
 * Colors for the "who cleared this finding" distinction (kaiStatus:
 * unreviewed vs. manually cleared vs. AI-cleared). Single source of truth
 * shared by TriageCompositionChart.tsx and the Analysis/AI Analysis
 * toggles in Dashboard.tsx, so the same two actions read as the same two
 * colors everywhere they appear — previously only TriageCompositionChart
 * defined this locally.
 */
export const TRIAGE_COLORS = {
  none: "#94a3b8", // unreviewed / still active
  manual: "#0ea5e9", // cleared by Analysis (manual review)
  ai: "#a855f7", // cleared by AI Analysis
} as const;

/**
 * Why this palette/type system, specifically: this is a security triage
 * console — someone scanning severity and making fast go/no-go calls, all
 * day, not a marketing page. Default MUI blue (#1976d2) + Roboto reads as
 * "unstyled admin template," which is exactly the generic-AI-tool look
 * this pass exists to fix. Teal was chosen deliberately over MUI's default
 * blue and over red/green (both already load-bearing as severity colors,
 * so can't double as the brand accent without ambiguity).
 *
 * Space Grotesk (headers/numerals) + Inter (body/dense tables) + IBM Plex
 * Mono (CVE ids, versions, timestamps — signals "this is precise technical
 * data" wherever it appears) is the same type system validated earlier
 * against mockups for this app, now actually wired into the real theme
 * instead of living only in design exploration.
 */
export function createAppTheme(mode: "light" | "dark"): Theme {
  const isDark = mode === "dark";

  return createTheme({
    palette: {
      mode,
      primary: {
        main: isDark ? "#2DD4BF" : "#0F766E",
      },
      secondary: {
        main: isDark ? "#A78BFA" : "#7C3AED",
      },
      error: { main: SEVERITY_COLORS.critical },
      warning: { main: SEVERITY_COLORS.medium },
      background: {
        default: isDark ? "#0A0D11" : "#F6F7F9",
        paper: isDark ? "#12161C" : "#FFFFFF",
      },
      divider: isDark ? "#232A33" : "#E1E5EA",
      text: {
        primary: isDark ? "#E5EAEF" : "#171B21",
        secondary: isDark ? "#8A97A3" : "#5B6672",
      },
    },
    shape: {
      borderRadius: 10,
    },
    typography: {
      fontFamily: "'Inter', system-ui, sans-serif",
      h1: { fontFamily: "'Space Grotesk', sans-serif" },
      h2: { fontFamily: "'Space Grotesk', sans-serif" },
      h3: { fontFamily: "'Space Grotesk', sans-serif" },
      h4: { fontFamily: "'Space Grotesk', sans-serif" },
      h5: { fontFamily: "'Space Grotesk', sans-serif", fontWeight: 600 },
      h6: {
        fontFamily: "'Space Grotesk', sans-serif",
        fontWeight: 600,
        letterSpacing: "-0.01em",
      },
      subtitle1: { fontFamily: "'Space Grotesk', sans-serif", fontWeight: 600 },
      button: { textTransform: "none", fontWeight: 600 },
    },
    components: {
      // Flat, bordered surfaces instead of MUI's default drop-shadow
      // elevation — reads as an instrument panel, not a Material Design
      // showcase.
      MuiCard: {
        styleOverrides: {
          root: {
            boxShadow: "none",
            border: `1px solid ${isDark ? "#232A33" : "#E1E5EA"}`,
            backgroundImage: "none",
          },
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: {
            backgroundImage: "none",
          },
        },
        defaultProps: {
          elevation: 0,
        },
      },
      MuiAppBar: {
        defaultProps: {
          color: "transparent",
        },
        styleOverrides: {
          root: {
            boxShadow: "none",
            borderBottom: `1px solid ${isDark ? "#232A33" : "#E1E5EA"}`,
            backgroundColor: isDark ? "#0D1116" : "#FFFFFF",
            color: isDark ? "#E5EAEF" : "#171B21",
          },
        },
      },
      MuiButton: {
        styleOverrides: {
          root: {
            borderRadius: 8,
          },
        },
      },
      MuiChip: {
        styleOverrides: {
          root: {
            fontWeight: 600,
          },
        },
      },
      MuiTableCell: {
        styleOverrides: {
          root: {
            borderColor: isDark ? "#232A33" : "#E1E5EA",
          },
        },
      },
    },
  });
}
