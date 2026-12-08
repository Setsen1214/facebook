import { UnlockForm } from "@/components/features/admin/UnlockForm";
import { VerificationQueue } from "@/components/features/admin/VerificationQueue";
import { AdminShell } from "@/components/layout/AdminShell";
import { reviewCopy as t } from "@/lib/i18n/copy/verification-admin";
import { listLocked } from "@/server/services/admin-verification.service";

// /admin/verification (staff, AC-M1-43): pending requests oldest first with age, over 48 h
// highlighted, as a cursor list (GET /api/admin/verification, AC-M6-13). Admins also see
// users locked after three rejections, with an unlock form.
export default async function VerificationQueuePage() {
  const locked = await listLocked();
  return (
    <AdminShell>
      <h1 className="mb-4 text-2xl font-bold text-fg">{t.queueTitle}</h1>
      <VerificationQueue />
      {locked.ok && locked.data.length > 0 && (
        <section className="mt-8 flex flex-col gap-4">
          <h2 className="text-lg font-semibold text-fg">{t.unlockTitle}</h2>
          <ul className="flex flex-col gap-4">
            {locked.data.map((u) => (
              <li key={u.userId} className="rounded-xl border border-line bg-surface p-3">
                <p className="mb-2 font-medium text-fg">{u.displayName}</p>
                <UnlockForm userId={u.userId} name={u.displayName} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </AdminShell>
  );
}
