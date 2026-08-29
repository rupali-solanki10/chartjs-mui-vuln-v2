import { useMemo } from "react";
import { ThemeProvider } from "@mui/material/styles";
import CssBaseline from "@mui/material/CssBaseline";
import { QueryClientProvider } from "@tanstack/react-query";
import { usePreferences } from "./context/usePreferences";
import { queryClient } from "./api/queryClient";
import { createAppTheme } from "./theme";
import App from "./App";

/**
 * Split out from main.tsx because it needs to read the theme preference
 * (via usePreferences) from *inside* <PreferencesProvider>, then construct
 * the MUI theme that everything else — including CssBaseline — renders
 * under.
 *
 * QueryClientProvider lives here rather than in main.tsx for no strong
 * reason other than keeping all "things the rest of the app renders
 * under" in one place. DataProvider is gone — React Query's cache is now
 * the shared data layer (see api/hooks.ts).
 */
export default function AppRoot() {
  const { resolvedTheme } = usePreferences();

  const theme = useMemo(() => createAppTheme(resolvedTheme), [resolvedTheme]);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <QueryClientProvider client={queryClient}>
        <App />
      </QueryClientProvider>
    </ThemeProvider>
  );
}
