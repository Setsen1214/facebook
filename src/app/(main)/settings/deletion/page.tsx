import type { Metadata } from "next";
import Link from "next/link";
import { CancelDeletionPanel } from "@/components/features/auth/CancelDeletionPanel";
import { Card } from "@/components/ui/Card";
import { formatDate, t } from "@/lib/i18n/format";
import { deletionCopy } from "@/lib/i18n/copy/settings";
import { deletionStatus } from "@/server/services/auth-account.service";

// The only page a deactivated account can open (proxy rule, AC-M1-20).
export function generateMetadata(): Metadata {
  return { title: deletionCopy.title, robots: { index: false } };
}

export default async function DeletionPage() {
  const status = await deletionStatus();
  return (
    <main id="main" className="px-4 py-4 flex flex-col gap-4">
      <h1 className="text-xl font-bold tracking-tight text-fg">{deletionCopy.title}</h1>
      {status ? (
        <Card>
          <p className="mb-2">{t(deletionCopy.pending, { date: formatDate(status.anonymizeBy) })}</p>
          <p className="mb-4 text-sm text-fg-muted">{deletionCopy.cancelHint}</p>
          <CancelDeletionPanel />
        </Card>
      ) : (
        <Card>
          <p className="mb-3">{deletionCopy.none}</p>
          <Link href="/settings" className="text-link underline">{deletionCopy.toSettings}</Link>
        </Card>
      )}
    </main>
  );
}
