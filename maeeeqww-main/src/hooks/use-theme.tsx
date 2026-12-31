import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useSiteSettings, getSetting } from "@/hooks/use-site-settings";

type Theme = "light" | "dark";

type ThemeContextValue = {
  theme: Theme;
  setTheme: (t: Theme) => void;
  toggleTheme: () => void;
  allowToggle: boolean;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

const STORAGE_KEY = "jhakkas-theme";

function applyThemeClass(theme: Theme) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (theme === "dark") root.classList.add("dark");
  else root.classList.remove("dark");
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const { settings } = useSiteSettings();
  const defaultTheme = (
    getSetting(settings, "default_theme", "dark") === "light" ? "light" : "dark"
  ) as Theme;
  const allowToggle = getSetting(settings, "allow_theme_toggle", "true") !== "false";

  const [theme, setThemeState] = useState<Theme>(() => {
    if (typeof window === "undefined") return "dark";
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === "light" || stored === "dark") return stored;
    return "dark";
  });

  // Apply default theme from settings on first load (if user hasn't chosen one)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (!stored) {
      setThemeState(defaultTheme);
    }
  }, [defaultTheme]);

  // Force admin-chosen theme when toggle disabled
  useEffect(() => {
    if (!allowToggle) {
      setThemeState(defaultTheme);
    }
  }, [allowToggle, defaultTheme]);

  useEffect(() => {
    applyThemeClass(theme);
  }, [theme]);

  const setTheme = (t: Theme) => {
    setThemeState(t);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(STORAGE_KEY, t);
    }
  };

  const toggleTheme = () => setTheme(theme === "light" ? "dark" : "light");

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme, allowToggle }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    return {
      theme: "light" as Theme,
      setTheme: () => {},
      toggleTheme: () => {},
      allowToggle: true,
    };
  }
  return ctx;
}
