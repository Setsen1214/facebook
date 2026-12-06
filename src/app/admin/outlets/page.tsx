import { OutletQueue } from "@/components/features/admin/OutletQueue";
import { AdminShell } from "@/components/layout/AdminShell";
import { adminOutletsCopy as m } from "@/lib/i18n/mn/admin-outlets";

// /admin/outlets (spec features M4, AC-M4-11): moderators and admins at aal2. Pending
// applications oldest first with their age; decisions are audited in the DB. Both lists
// load through cursor lists (GET /api/admin/outlets, /api/admin/outlets/approved).
export default function AdminOutletsPage() {
  return (
    <AdminShell>
      <h1 className="mb-1 text-2xl font-bold text-gray-900">{m.title}</h1>
      <p className="mb-4 text-sm text-gray-700">{m.caption}</p>
      <OutletQueue />
    </AdminShell>
  );
}
