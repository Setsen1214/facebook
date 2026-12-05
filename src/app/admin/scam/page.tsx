import { ScamQueue } from "@/components/features/admin/ScamQueue";
import { AdminShell } from "@/components/layout/AdminShell";
import { adminScamCopy as m } from "@/lib/i18n/mn/admin-scam";
import { listScamQueue, listScamResponses } from "@/server/services/admin-scam.service";

// /admin/scam (spec features M3, AC-M3-13, AC-M3-14): moderators and admins at aal2.
// Open reports and open responses, each decided with a required reason.
export default async function AdminScamPage() {
  const [reports, responses] = await Promise.all([listScamQueue(), listScamResponses()]);
  const failed = !reports.ok ? reports : !responses.ok ? responses : null;
  return (
    <AdminShell>
      <h1 className="mb-1 text-2xl font-bold text-gray-900">{m.title}</h1>
      <p className="mb-4 text-sm text-gray-700">{m.caption}</p>
      {failed ? (
        <p role="alert" className="text-gray-900">{failed.error.message}</p>
      ) : reports.ok && responses.ok && (
        <ScamQueue reports={reports.data} responses={responses.data} />
      )}
    </AdminShell>
  );
}
