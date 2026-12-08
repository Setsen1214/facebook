import type { Metadata } from "next";
import { Card } from "@/components/ui/Card";
import { ScamReportForm } from "@/components/features/scam/ScamReportForm";
import { LockedAction } from "@/components/features/verification/LockedAction";
import { scamCopy as m } from "@/lib/i18n/copy/scam";
import { getMe } from "@/server/services/me.service";

// /scam-report/new (spec features M3, AC-M3-09): verified Main users only; the report
// goes to the staff queue. Unverified users see the locked control.
export function generateMetadata(): Metadata {
  return { title: m.reportTitle, robots: { index: false } };
}

export default async function NewScamReportPage() {
  const me = await getMe();
  return (
    <main id="main" tabIndex={-1} className="px-4 py-4 focus:outline-none">
      <h1 className="mb-3 text-xl font-bold tracking-tight text-fg">{m.reportTitle}</h1>
      <Card>{me.ok && me.data.canCreate ? <ScamReportForm /> : <LockedAction>{m.submit}</LockedAction>}</Card>
    </main>
  );
}
