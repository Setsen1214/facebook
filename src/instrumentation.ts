import { getEnv, isNodeRuntime } from "@/config/env";

async function installLocaleResolver(): Promise<void> {
  const [{ setServerLocaleResolver }, { requestLocale }] = await Promise.all([
    import("@/lib/i18n/localize"),
    import("@/lib/i18n/server-locale"),
  ]);
  setServerLocaleResolver(requestLocale);
}

/**
 * Next.js calls register() once when a server instance starts, before it serves requests.
 * Validating env here makes missing or invalid variables stop the app at boot (AC-M0-05).
 * On Node it also installs the request-locale resolver used by the copy objects (src/lib/i18n).
 */
export function register(): Promise<void> | void {
  getEnv();
  if (isNodeRuntime()) return installLocaleResolver();
}
