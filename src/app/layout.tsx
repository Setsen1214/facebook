import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { connection } from "next/server";
import type { ReactNode } from "react";
import { AnalyticsGate } from "@/components/layout/AnalyticsGate";
import { OfflineBanner } from "@/components/layout/OfflineBanner";
import { ServiceWorker } from "@/components/layout/ServiceWorker";
import { getEnv, isProduction } from "@/config/env";
import { site } from "@/config/site";
import { DEFAULT_LOCALE, isLocale, LOCALE_COOKIE } from "@/lib/i18n/localize";
import { parseTheme, THEME_COOKIE, themeAttr } from "@/lib/theme";
import "./globals.css";

export const metadata: Metadata = {
  title: site.name,
  description: site.description,
};

// Rendered per request: the CSP nonce from src/proxy.ts must reach Next's scripts (AC-M6-10).
export default async function RootLayout({ children }: { children: ReactNode }) {
  await connection();
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  const jar = await cookies();
  const locale = jar.get(LOCALE_COOKIE)?.value;
  const theme = themeAttr(parseTheme(jar.get(THEME_COOKIE)?.value));
  return (
    <html lang={isLocale(locale) ? locale : DEFAULT_LOCALE} data-theme={theme} suppressHydrationWarning>
      <body className="min-h-screen antialiased">
        <OfflineBanner />
        <ServiceWorker />
        {children}
        <AnalyticsGate nonce={nonce} enabled={isProduction && getEnv().ANALYTICS_ENABLED} />
      </body>
    </html>
  );
}
