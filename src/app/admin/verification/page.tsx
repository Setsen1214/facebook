import { UnlockForm } from "@/components/features/admin/UnlockForm";
import { VerificationQueue } from "@/components/features/admin/VerificationQueue";
import { AdminShell } from "@/components/layout/AdminShell";
import { reviewCopy as t } from "@/lib/i18n/mn/verification-admin";
import { listLocked, listQueue } from "@/server/services/admin-verification.service";

// /admin/verification (staff, AC-M1-43): pending requests oldest first with age, over 48 h
// highlighted. Admins also see users locked after three rejections, with an unlock form.
export default async function VerificationQueuePage() {
  const [queue, locked] = await Promise.all([listQueue(), listLocked()]);
  return (
    <AdminShell>
      <h1 className="mb-4 text-2xl font-bold text-gray-900">{t.queueTitle}</h1>
      {queue.ok ? <VerificationQueue items={queue.data} /> : <p role="alert" className="text-gray-900">{queue.error.message}</p>}
      {locked.ok && locked.data.length > 0 && (
        <section className="mt-8 flex flex-col gap-4">
          <h2 className="text-lg font-semibold text-gray-900">{t.unlockTitle}</h2>
          <ul className="flex flex-col gap-4">
            {locked.data.map((u) => (
              <li key={u.userId} className="rounded-lg border border-gray-200 bg-white p-3">
                <p className="mb-2 font-medium text-gray-900">{u.displayName}</p>
                <UnlockForm userId={u.userId} name={u.displayName} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </AdminShell>
  );
}
