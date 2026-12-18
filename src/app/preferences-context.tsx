import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { TRANSLATIONS, type Locale, type ThemeMode, type UiDensity } from "@/i18n/translations";

const LOCALE_KEY = "sga_cms_locale";
const THEME_KEY = "sga_cms_theme";
const DENSITY_KEY = "sga_cms_density";

interface PreferencesContextValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  toggleLocale: () => void;
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  density: UiDensity;
  setDensity: (density: UiDensity) => void;
  t: (typeof TRANSLATIONS)["id"];
  format: (template: string, vars?: Record<string, string | number>) => string;
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

function readStorage<T extends string>(key: string, fallback: T, allowed: readonly T[]): T {
  if (typeof window === "undefined") return fallback;
  const val = window.localStorage.getItem(key) as T | null;
  return val && allowed.includes(val) ? val : fallback;
}

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(() => readStorage(LOCALE_KEY, "id", ["id", "en"]));
  const [theme, setThemeState] = useState<ThemeMode>(() => readStorage(THEME_KEY, "light", ["light", "dark"]));
  const [density, setDensityState] = useState<UiDensity>(() =>
    readStorage(DENSITY_KEY, "comfortable", ["comfortable", "compact"]),
  );

  useEffect(() => {
    if (typeof document === "undefined") return;
    const root = document.documentElement;
    root.lang = locale;
    if (theme === "dark") {
      root.classList.add("dark");
      root.style.colorScheme = "dark";
    } else {
      root.classList.remove("dark");
      root.style.colorScheme = "light";
    }
  }, [locale, theme]);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    if (typeof window !== "undefined") window.localStorage.setItem(LOCALE_KEY, next);
  }, []);

  const toggleLocale = useCallback(() => {
    setLocale(locale === "id" ? "en" : "id");
  }, [locale, setLocale]);

  const setTheme = useCallback((next: ThemeMode) => {
    setThemeState(next);
    if (typeof window !== "undefined") window.localStorage.setItem(THEME_KEY, next);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(theme === "light" ? "dark" : "light");
  }, [theme, setTheme]);

  const setDensity = useCallback((next: UiDensity) => {
    setDensityState(next);
    if (typeof window !== "undefined") window.localStorage.setItem(DENSITY_KEY, next);
  }, []);

  const format = useCallback((template: string, vars?: Record<string, string | number>) => {
    if (!vars) return template;
    return Object.entries(vars).reduce(
      (acc, [k, v]) => acc.replaceAll(`{${k}}`, String(v)),
      template,
    );
  }, []);

  return (
    <PreferencesContext.Provider
      value={{
        locale,
        setLocale,
        toggleLocale,
        theme,
        setTheme,
        toggleTheme,
        density,
        setDensity,
        t: TRANSLATIONS[locale] as (typeof TRANSLATIONS)["id"],
        format,
      }}
    >
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences() {
  const ctx = useContext(PreferencesContext);
  if (!ctx) throw new Error("usePreferences harus dipanggil di dalam PreferencesProvider");
  return ctx;
}
