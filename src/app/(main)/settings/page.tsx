import type { Metadata } from "next";
import Link from "next/link";
import { DeleteAccountPanel } from "@/components/features/auth/DeleteAccountPanel";
import { EmailChangeForm } from "@/components/features/auth/EmailChangeForm";
import { ExportPanel } from "@/components/features/auth/ExportPanel";
import { LogoutEverywhereButton } from "@/components/features/auth/LogoutEverywhereButton";
import { PasswordChangeForm } from "@/components/features/auth/PasswordChangeForm";
import { PrefsPanel } from "@/components/features/prefs/PrefsPanel";
import { Card } from "@/components/ui/Card";
import { prefsCopy } from "@/lib/i18n/copy/prefs";
import { settingsCopy } from "@/lib/i18n/copy/settings";

// /settings (spec features M1). The proxy sends signed-out visitors to /login.
// Optional MFA setup for users lives on /settings/security (T-M1-35).
export function generateMetadata(): Metadata {
  return { title: settingsCopy.title, robots: { index: false } };
}

export default function SettingsPage() {
  return (
    <main id="main" className="px-4 py-4 flex flex-col gap-4">
      <h1 className="text-xl font-bold tracking-tight text-fg">{settingsCopy.title}</h1>
      <Card title={prefsCopy.title}>
        <PrefsPanel />
      </Card>
      <Card title={settingsCopy.passwordSection}>
        <PasswordChangeForm />
      </Card>
      <Card title={settingsCopy.emailSection}>
        <EmailChangeForm />
      </Card>
      <Card title={settingsCopy.securitySection}>
        <Link href="/settings/security" className="inline-flex min-h-11 items-center rounded-full bg-primary-soft px-4 text-sm font-semibold text-primary-soft-fg transition-[background-color] duration-150 ease-out hover:bg-primary-soft/70 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/40">
          {settingsCopy.securityLink}
        </Link>
      </Card>
      <Card title={settingsCopy.sessionsSection}>
        <p className="mb-3 text-sm text-fg">{settingsCopy.sessionsBody}</p>
        <LogoutEverywhereButton />
      </Card>
      <Card title={settingsCopy.exportSection}>
        <ExportPanel />
      </Card>
      <Card title={settingsCopy.deleteSection}>
        <DeleteAccountPanel />
      </Card>
    </main>
  );
}
