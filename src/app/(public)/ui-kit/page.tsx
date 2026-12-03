import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Shell } from "@/components/layout/Shell";
import { UiKitDemo } from "@/components/features/ui-kit/UiKitDemo";
import { isProduction } from "@/config/env";
import { ui } from "@/lib/i18n/mn/ui";
import type { NavItem } from "@/types/nav";

// Dev-only showcase for the UI kit smoke test (AC-M0-11). 404 in production.
export const metadata: Metadata = { title: ui.kit.title, robots: { index: false } };

const NAV: NavItem[] = [
  { href: "/ui-kit", label: ui.nav.home },
  { href: "/ui-kit/search", label: ui.nav.search },
  { href: "/ui-kit/notifications", label: ui.nav.notifications },
  { href: "/ui-kit/profile", label: ui.nav.profile },
];

export default function UiKitPage() {
  if (isProduction) notFound();
  return (
    <Shell nav={NAV}>
      <UiKitDemo />
    </Shell>
  );
}
