import type { Metadata } from "next";
import Link from "next/link";
import { DeleteAccountPanel } from "@/components/features/auth/DeleteAccountPanel";
import { EmailChangeForm } from "@/components/features/auth/EmailChangeForm";
import { ExportPanel } from "@/components/features/auth/ExportPanel";
import { LogoutEverywhereButton } from "@/components/features/auth/LogoutEverywhereButton";
import { PasswordChangeForm } from "@/components/features/auth/PasswordChangeForm";
import { Card } from "@/components/ui/Card";
import { settingsCopy } from "@/lib/i18n/mn/settings";

// /settings (spec features M1). The proxy sends signed-out visitors to /login.
// Optional MFA setup for users lives on /settings/security (T-M1-35).
export const metadata: Metadata = { title: settingsCopy.title, robots: { index: false } };

export default function SettingsPage() {
  return (
    <main id="main" className="mx-auto flex max-w-xl flex-col gap-4 p-4">
      <h1 className="text-2xl font-bold text-gray-900">{settingsCopy.title}</h1>
      <Card title={settingsCopy.passwordSection}>
        <PasswordChangeForm />
      </Card>
      <Card title={settingsCopy.emailSection}>
        <EmailChangeForm />
      </Card>
      <Card title={settingsCopy.securitySection}>
        <Link href="/settings/security" className="inline-flex min-h-11 items-center text-blue-800 underline">
          {settingsCopy.securityLink}
        </Link>
      </Card>
      <Card title={settingsCopy.sessionsSection}>
        <p className="mb-3 text-sm text-gray-900">{settingsCopy.sessionsBody}</p>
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
