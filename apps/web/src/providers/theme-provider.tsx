"use client";

import { createContext, use, useLayoutEffect, useMemo, useSyncExternalStore } from "react";
import {
  applyTheme,
  getServerTheme,
  getTheme,
  setTheme,
  subscribeTheme,
  toggleTheme,
  type Theme,
} from "@/lib/theme/theme-store";

interface ThemeContextValue {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

/**
 * Exposes the colour theme to the tree. Colours themselves switch through CSS variables on
 * <html>, so components only need this context when they render something theme-dependent
 * (like the toggle's icon); everything else re-themes without a React render.
 */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  // Hydrates with the server value, then re-renders once with the real one: no mismatch.
  const theme = useSyncExternalStore(subscribeTheme, getTheme, getServerTheme);

  // React resets <html> attributes on Strict Mode's dev remount; put the theme back before paint.
  useLayoutEffect(() => applyTheme(getTheme()), []);

  // setTheme/toggleTheme are stable module functions, so the value only changes with the theme.
  const value = useMemo(() => ({ theme, setTheme, toggleTheme }), [theme]);
  return <ThemeContext value={value}>{children}</ThemeContext>;
}

export function useTheme(): ThemeContextValue {
  const ctx = use(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used inside <ThemeProvider>");
  return ctx;
}
