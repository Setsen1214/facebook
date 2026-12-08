import { LOCALE_COOKIE, type Locale } from "@/lib/i18n/localize";
import { THEME_COOKIE, themeAttr, type Theme } from "@/lib/theme";

// Client-side preference switches. Both values are non-sensitive display settings kept in
// first-party cookies for a year, so the server can render the right <html lang data-theme>.
const YEAR = 60 * 60 * 24 * 365;

function writeCookie(name: string, value: string): void {
  document.cookie = `${name}=${value}; path=/; max-age=${YEAR}; samesite=lax`;
}

/** Switches theme at once. Transitions are suppressed for one frame so colours do not smear. */
export function applyTheme(theme: Theme): void {
  writeCookie(THEME_COOKIE, theme);
  const root = document.documentElement;
  root.classList.add("theme-switching");
  const attr = themeAttr(theme);
  if (attr) root.dataset.theme = attr;
  else delete root.dataset.theme;
  void root.offsetHeight; // force a style flush before transitions come back
  requestAnimationFrame(() => root.classList.remove("theme-switching"));
}

/** Copy is resolved during render, so a language switch reloads the page. */
export function applyLocale(locale: Locale): void {
  writeCookie(LOCALE_COOKIE, locale);
  window.location.reload();
}
