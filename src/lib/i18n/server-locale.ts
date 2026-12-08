import "server-only";
import { workUnitAsyncStorage } from "next/dist/server/app-render/work-unit-async-storage.external";
import { isLocale, LOCALE_COOKIE, type Locale } from "./localize";

// Reads the locale cookie of the request being rendered, synchronously, so copy objects can
// resolve during render, in server actions and in route handlers. It uses Next's request store
// (an internal module): if a Next upgrade changes it, this returns undefined and the app falls
// back to Mongolian instead of failing. Covered by tests/e2e/locale-theme.spec.ts.
type CookieReader = { get: (name: string) => { value: string } | undefined };

export function requestLocale(): Locale | undefined {
  const store = workUnitAsyncStorage.getStore() as { cookies?: unknown } | undefined;
  const cookies = store?.cookies as CookieReader | undefined;
  if (!cookies || typeof cookies.get !== "function") return undefined;
  const value = cookies.get(LOCALE_COOKIE)?.value;
  return isLocale(value) ? value : undefined;
}
