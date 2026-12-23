/**
 * Colour-theme store. The single source of truth for the active theme; React reads it via
 * `useSyncExternalStore` in ThemeProvider, so only components that consume the theme re-render.
 *
 * Resolution: an explicit choice saved in localStorage wins; otherwise the OS preference.
 * The same rules run before first paint in THEME_INIT_SCRIPT, so the server-rendered page
 * never flashes the wrong palette.
 */

export type Theme = "light" | "dark";

export const THEME_STORAGE_KEY = "focuspath-theme";
const THEME_ATTRIBUTE = "data-theme";
const DARK_QUERY = "(prefers-color-scheme: dark)";

/** What the server renders. CSS defaults (`:root`) are the light palette. */
export const SERVER_THEME: Theme = "light";

const isTheme = (v: unknown): v is Theme => v === "light" || v === "dark";

function readStored(): Theme | null {
  try {
    const v = window.localStorage.getItem(THEME_STORAGE_KEY);
    return isTheme(v) ? v : null;
  } catch {
    return null; // storage blocked (private mode, sandboxed iframe)
  }
}

const systemTheme = (): Theme => (window.matchMedia(DARK_QUERY).matches ? "dark" : "light");

/** Writes the theme to <html>; every colour token switches through CSS variables. */
export function applyTheme(theme: Theme) {
  document.documentElement.setAttribute(THEME_ATTRIBUTE, theme);
}

let current: Theme | null = null;
const listeners = new Set<() => void>();

function emit(next: Theme) {
  if (next === current) return;
  current = next;
  applyTheme(next);
  listeners.forEach((l) => l());
}

export function getTheme(): Theme {
  // Lazily initialised on the client from the attribute the init script already set.
  if (current === null) {
    const attr = document.documentElement.getAttribute(THEME_ATTRIBUTE);
    current = isTheme(attr) ? attr : (readStored() ?? systemTheme());
  }
  return current;
}

export const getServerTheme = (): Theme => SERVER_THEME;

export function setTheme(theme: Theme) {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Not persisted, but still applied for this page view.
  }
  emit(theme);
}

export const toggleTheme = () => setTheme(getTheme() === "dark" ? "light" : "dark");

/** Keeps every tab in sync, and follows the OS setting until the user picks a theme. */
let detachWindowListeners: (() => void) | null = null;

function attachWindowListeners() {
  const media = window.matchMedia(DARK_QUERY);
  const onSystemChange = () => {
    if (!readStored()) emit(systemTheme());
  };
  const onStorage = (e: StorageEvent) => {
    if (e.key === THEME_STORAGE_KEY || e.key === null) emit(readStored() ?? systemTheme());
  };
  media.addEventListener("change", onSystemChange);
  window.addEventListener("storage", onStorage);
  return () => {
    media.removeEventListener("change", onSystemChange);
    window.removeEventListener("storage", onStorage);
  };
}

export function subscribeTheme(listener: () => void) {
  listeners.add(listener);
  detachWindowListeners ??= attachWindowListeners();
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && detachWindowListeners) {
      detachWindowListeners();
      detachWindowListeners = null;
    }
  };
}

/** Runs in <head> during HTML parsing, before first paint. Keep it tiny and dependency-free. */
export const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem(${JSON.stringify(
  THEME_STORAGE_KEY,
)});if(t!=="light"&&t!=="dark")t=matchMedia(${JSON.stringify(DARK_QUERY)}).matches?"dark":"light";document.documentElement.setAttribute(${JSON.stringify(
  THEME_ATTRIBUTE,
)},t)}catch(e){}})()`;
