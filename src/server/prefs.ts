import "server-only";
import { cookies } from "next/headers";
import { DEFAULT_LOCALE, isLocale, LOCALE_COOKIE, type Locale } from "@/lib/i18n/localize";
import { parseTheme, THEME_COOKIE, type Theme } from "@/lib/theme";

/** Display preferences of the current request (cookies), for server components. */
export async function getPrefs(): Promise<{ locale: Locale; theme: Theme }> {
  const jar = await cookies();
  const locale = jar.get(LOCALE_COOKIE)?.value;
  return { locale: isLocale(locale) ? locale : DEFAULT_LOCALE, theme: parseTheme(jar.get(THEME_COOKIE)?.value) };
}
