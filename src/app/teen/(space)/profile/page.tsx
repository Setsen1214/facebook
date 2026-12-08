import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PrivacyToggles } from "@/components/features/teen/PrivacyToggles";
import { TeenProfileForm } from "@/components/features/teen/TeenProfileForm";
import { Card } from "@/components/ui/Card";
import { teenLinkCopy } from "@/lib/i18n/copy/teen";
import { teenSocialCopy as m } from "@/lib/i18n/copy/teen-social";
import { teenSettings } from "@/server/services/teen-settings.service";
import { myTeenProfile } from "@/server/services/teen-profile.service";

// /teen/profile (spec features M5, AC-M5-08, AC-M5-14): profile edit, the teen's own privacy
// settings (tighten only), links to the parent link page and the account settings.
export function generateMetadata(): Metadata {
  return { title: m.profileTitle, robots: { index: false } };
}

const linkClass = "inline-flex min-h-11 items-center rounded px-2 font-semibold text-link underline focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring";

export default async function TeenProfilePage() {
  const [profile, settings] = await Promise.all([myTeenProfile(), teenSettings()]);
  if (!profile.ok) notFound();
  return (
    <main id="main" tabIndex={-1} className="px-4 py-4 flex flex-col gap-3 focus:outline-none">
      <h1 className="text-xl font-bold tracking-tight text-fg">{m.profileTitle}</h1>
      <Card><TeenProfileForm profile={profile.data} /></Card>
      {settings.ok && (
        <Card title={m.privacyTitle}>
          <p className="mb-2 text-sm text-fg-muted">{m.privacyHint}</p>
          <PrivacyToggles teenId={profile.data.userId} initial={settings.data} tightenOnly />
        </Card>
      )}
      <nav aria-label={m.settingsLink} className="flex flex-wrap gap-2">
        <Link href="/teen/link-parent" className={linkClass}>{teenLinkCopy.title}</Link>
        <Link href="/settings" className={linkClass}>{m.settingsLink}</Link>
      </nav>
    </main>
  );
}
