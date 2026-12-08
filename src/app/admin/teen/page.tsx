import { LinkSpotCheck } from "@/components/features/admin/LinkSpotCheck";
import { TeenQueue } from "@/components/features/admin/TeenQueue";
import { AdminShell } from "@/components/layout/AdminShell";
import { teenAdminCopy as m } from "@/lib/i18n/copy/teen-admin";
import { listLinkSpotCheck } from "@/server/services/admin-teen.service";

// /admin/teen (spec features M5, AC-M5-07, AC-M5-12, AC-M5-13): pending teen posts and
// groups (cursor list, GET /api/admin/teen), then the parent-link spot-check sample. Staff at aal2 (proxy + AdminShell).
export default async function AdminTeenPage() {
  const spot = await listLinkSpotCheck();
  return (
    <AdminShell>
      <h1 className="mb-4 text-2xl font-bold text-fg">{m.title}</h1>
      <section aria-labelledby="teen-queue" className="mb-8">
        <h2 id="teen-queue" className="text-xl font-semibold text-fg">{m.queueTitle}</h2>
        <p className="mb-3 text-sm text-fg-muted">{m.queueCaption}</p>
        <TeenQueue />
      </section>
      <section aria-labelledby="teen-spot">
        <h2 id="teen-spot" className="text-xl font-semibold text-fg">{m.spotTitle}</h2>
        <p className="mb-3 text-sm text-fg-muted">{m.spotCaption}</p>
        <LinkSpotCheck links={spot.ok ? spot.data : []} />
      </section>
    </AdminShell>
  );
}
