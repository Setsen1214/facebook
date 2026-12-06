import { LinkSpotCheck } from "@/components/features/admin/LinkSpotCheck";
import { TeenQueue } from "@/components/features/admin/TeenQueue";
import { AdminShell } from "@/components/layout/AdminShell";
import { teenAdminCopy as m } from "@/lib/i18n/mn/teen-admin";
import { listLinkSpotCheck, listTeenQueue } from "@/server/services/admin-teen.service";

// /admin/teen (spec features M5, AC-M5-07, AC-M5-12, AC-M5-13): pending teen posts and
// groups, then the parent-link spot-check sample. Staff at aal2 (proxy + AdminShell).
export default async function AdminTeenPage() {
  const [queue, spot] = await Promise.all([listTeenQueue(), listLinkSpotCheck()]);
  return (
    <AdminShell>
      <h1 className="mb-4 text-2xl font-bold text-gray-900">{m.title}</h1>
      <section aria-labelledby="teen-queue" className="mb-8">
        <h2 id="teen-queue" className="text-xl font-semibold text-gray-900">{m.queueTitle}</h2>
        <p className="mb-3 text-sm text-gray-700">{m.queueCaption}</p>
        <TeenQueue items={queue.ok ? queue.data : []} />
      </section>
      <section aria-labelledby="teen-spot">
        <h2 id="teen-spot" className="text-xl font-semibold text-gray-900">{m.spotTitle}</h2>
        <p className="mb-3 text-sm text-gray-700">{m.spotCaption}</p>
        <LinkSpotCheck links={spot.ok ? spot.data : []} />
      </section>
    </AdminShell>
  );
}
