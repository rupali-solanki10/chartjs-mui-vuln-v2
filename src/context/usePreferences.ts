import { createContext, useContext } from "react";

export type ThemeMode = "light" | "dark" | "system";
export type Density = "comfortable" | "compact";

export type Preferences = {
  theme: ThemeMode;
  density: Density;
};

export const DEFAULT_PREFERENCES: Preferences = {
  theme: "system",
  density: "comfortable",
};

export type PreferencesContextType = {
  preferences: Preferences;
  setTheme: (mode: ThemeMode) => void;
  setDensity: (density: Density) => void;
  resetPreferences: () => void;
  /** Resolved 'light' | 'dark' — 'system' is resolved against the OS setting. */
  resolvedTheme: "light" | "dark";
};

export const PreferencesContext = createContext<PreferencesContextType | undefined>(
  undefined,
);

export const usePreferences = (): PreferencesContextType => {
  const ctx = useContext(PreferencesContext);
  if (!ctx) throw new Error("usePreferences must be used within PreferencesProvider");
  return ctx;
};
