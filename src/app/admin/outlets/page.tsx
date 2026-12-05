import { OutletQueue } from "@/components/features/admin/OutletQueue";
import { AdminShell } from "@/components/layout/AdminShell";
import { adminOutletsCopy as m } from "@/lib/i18n/mn/admin-outlets";
import { listApprovedOutlets, listOutletQueue } from "@/server/services/admin-outlets.service";

// /admin/outlets (spec features M4, AC-M4-11): moderators and admins at aal2. Pending
// applications oldest first with their age; decisions are audited in the DB.
export default async function AdminOutletsPage() {
  const [pending, approved] = await Promise.all([listOutletQueue(), listApprovedOutlets()]);
  const failed = !pending.ok ? pending : !approved.ok ? approved : null;
  return (
    <AdminShell>
      <h1 className="mb-1 text-2xl font-bold text-gray-900">{m.title}</h1>
      <p className="mb-4 text-sm text-gray-700">{m.caption}</p>
      {failed ? (
        <p role="alert" className="text-gray-900">{failed.error.message}</p>
      ) : pending.ok && approved.ok && (
        <OutletQueue pending={pending.data} approved={approved.data} />
      )}
    </AdminShell>
  );
}
