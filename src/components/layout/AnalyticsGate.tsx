"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";

// Vercel Analytics (AC-M6-12), listed in the cross-border consent. Loaded from the Vercel
// edge path (no SDK package) after hydration, with the CSP nonce, in production only, and
// never on /admin (staff pages carry no analytics code).
export function AnalyticsGate({ nonce, enabled }: { nonce: string | undefined; enabled: boolean }) {
  const pathname = usePathname();
  if (!enabled || pathname === "/admin" || pathname.startsWith("/admin/")) return null;
  return <Script id="va" src="/_vercel/insights/script.js" strategy="afterInteractive" nonce={nonce} />;
}
