import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import {
  PreferencesContext,
  DEFAULT_PREFERENCES,
  type Preferences,
  type ThemeMode,
  type Density,
} from "./usePreferences";

const STORAGE_KEY = "vuln_dashboard_preferences";

function loadPreferences(): Preferences {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = JSON.parse(raw);
    // Merge over defaults so a preferences shape added in a later version
    // doesn't crash on an older saved blob.
    return { ...DEFAULT_PREFERENCES, ...parsed };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

function useSystemPrefersDark(): boolean {
  const [prefersDark, setPrefersDark] = useState(
    () => window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false,
  );

  useEffect(() => {
    const mql = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = (e: MediaQueryListEvent) => setPrefersDark(e.matches);
    mql.addEventListener("change", handler);
    return () => mql.removeEventListener("change", handler);
  }, []);

  return prefersDark;
}

export const PreferencesProvider = ({ children }: { children: ReactNode }) => {
  const [preferences, setPreferences] = useState<Preferences>(loadPreferences);
  const systemPrefersDark = useSystemPrefersDark();

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
    } catch {
      // Preferences are a nice-to-have; a full localStorage quota
      // shouldn't break the app.
    }
  }, [preferences]);

  const setTheme = (theme: ThemeMode) =>
    setPreferences((p) => ({ ...p, theme }));

  const setDensity = (density: Density) =>
    setPreferences((p) => ({ ...p, density }));

  const resetPreferences = () => setPreferences(DEFAULT_PREFERENCES);

  const resolvedTheme = useMemo<"light" | "dark">(() => {
    if (preferences.theme === "system") return systemPrefersDark ? "dark" : "light";
    return preferences.theme;
  }, [preferences.theme, systemPrefersDark]);

  return (
    <PreferencesContext.Provider
      value={{
        preferences,
        setTheme,
        setDensity,
        resetPreferences,
        resolvedTheme,
      }}
    >
      {children}
    </PreferencesContext.Provider>
  );
};
