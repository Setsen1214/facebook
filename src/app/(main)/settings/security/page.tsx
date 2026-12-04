import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { MfaPanel } from "@/components/features/auth/MfaPanel";
import { Card } from "@/components/ui/Card";
import { mfaCopy } from "@/lib/i18n/mn/mfa";
import { settingsCopy } from "@/lib/i18n/mn/settings";
import { mfaOverview } from "@/server/services/mfa.service";

// /settings/security: optional two-step login for users (Q22). The proxy sends
// signed-out visitors to /login.
export const metadata: Metadata = { title: mfaCopy.panelTitle, robots: { index: false } };

export default async function SecurityPage() {
  const overview = await mfaOverview();
  if (!overview) redirect("/login");
  return (
    <main id="main" className="mx-auto flex max-w-xl flex-col gap-4 p-4">
      <h1 className="text-2xl font-bold text-gray-900">{settingsCopy.securitySection}</h1>
      <Card title={mfaCopy.panelTitle}>
        <MfaPanel step={overview.step} staff={overview.staff} />
      </Card>
    </main>
  );
}
