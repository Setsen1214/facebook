import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { MfaPanel } from "@/components/features/auth/MfaPanel";
import { Card } from "@/components/ui/Card";
import { mfaCopy } from "@/lib/i18n/copy/mfa";
import { settingsCopy } from "@/lib/i18n/copy/settings";
import { mfaOverview } from "@/server/services/mfa.service";

// /settings/security: optional two-step login for users (Q22). The proxy sends
// signed-out visitors to /login.
export function generateMetadata(): Metadata {
  return { title: mfaCopy.panelTitle, robots: { index: false } };
}

export default async function SecurityPage() {
  const overview = await mfaOverview();
  if (!overview) redirect("/login");
  return (
    <main id="main" className="px-4 py-4 flex flex-col gap-4">
      <h1 className="text-xl font-bold tracking-tight text-fg">{settingsCopy.securitySection}</h1>
      <Card title={mfaCopy.panelTitle}>
        <MfaPanel step={overview.step} staff={overview.staff} />
      </Card>
    </main>
  );
}
