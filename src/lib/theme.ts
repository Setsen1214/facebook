// Theme preference (light, dark or system). Stored in a cookie so the server renders
// <html data-theme> without an inline script (strict CSP); "system" leaves the attribute off
// and globals.css follows prefers-color-scheme.
export const THEMES = ["system", "light", "dark"] as const;
export type Theme = (typeof THEMES)[number];
export const THEME_COOKIE = "theme";

export function parseTheme(v: string | undefined): Theme {
  return v === "light" || v === "dark" ? v : "system";
}

/** Value for <html data-theme>, or undefined for system. */
export function themeAttr(theme: Theme): "light" | "dark" | undefined {
  return theme === "system" ? undefined : theme;
}
