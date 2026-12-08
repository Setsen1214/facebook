import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Shell } from "@/components/layout/Shell";
import { UiKitDemo } from "@/components/features/ui-kit/UiKitDemo";
import { devPagesEnabled } from "@/config/env";
import { ui } from "@/lib/i18n/copy/ui";
import type { NavItem } from "@/types/nav";

// Dev-only showcase for the UI kit smoke test (AC-M0-11). 404 in production, except an
// E2E production server on localhost started with TEST_UI_KIT=1 (playwright.config.ts).
export function generateMetadata(): Metadata {
  return { title: ui.kit.title, robots: { index: false } };
}

const nav = (): NavItem[] => [
  { href: "/ui-kit", label: ui.nav.home },
  { href: "/ui-kit/search", label: ui.nav.search },
  { href: "/ui-kit/notifications", label: ui.nav.notifications },
  { href: "/ui-kit/profile", label: ui.nav.profile },
];

export default async function UiKitPage() {
  await connection(); // decide per request, never at build time
  if (!devPagesEnabled()) notFound();
  return (
    <Shell nav={nav()}>
      <UiKitDemo />
    </Shell>
  );
}
