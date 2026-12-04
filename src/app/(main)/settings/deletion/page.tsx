import type { Metadata } from "next";
import Link from "next/link";
import { CancelDeletionPanel } from "@/components/features/auth/CancelDeletionPanel";
import { Card } from "@/components/ui/Card";
import { formatDate, t } from "@/lib/i18n/format";
import { deletionCopy } from "@/lib/i18n/mn/settings";
import { deletionStatus } from "@/server/services/auth-account.service";

// The only page a deactivated account can open (proxy rule, AC-M1-20).
export const metadata: Metadata = { title: deletionCopy.title, robots: { index: false } };

export default async function DeletionPage() {
  const status = await deletionStatus();
  return (
    <main id="main" className="mx-auto flex max-w-md flex-col gap-4 p-4">
      <h1 className="text-2xl font-bold text-gray-900">{deletionCopy.title}</h1>
      {status ? (
        <Card>
          <p className="mb-2">{t(deletionCopy.pending, { date: formatDate(status.anonymizeBy) })}</p>
          <p className="mb-4 text-sm text-gray-700">{deletionCopy.cancelHint}</p>
          <CancelDeletionPanel />
        </Card>
      ) : (
        <Card>
          <p className="mb-3">{deletionCopy.none}</p>
          <Link href="/settings" className="text-blue-800 underline">{deletionCopy.toSettings}</Link>
        </Card>
      )}
    </main>
  );
}
