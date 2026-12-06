import { ScamQueue } from "@/components/features/admin/ScamQueue";
import { AdminShell } from "@/components/layout/AdminShell";
import { adminScamCopy as m } from "@/lib/i18n/mn/admin-scam";

// /admin/scam (spec features M3, AC-M3-13, AC-M3-14): moderators and admins at aal2.
// Open reports and open responses, each decided with a required reason. Both load through
// cursor lists (GET /api/admin/scam, /api/admin/scam/responses; AC-M6-13).
export default function AdminScamPage() {
  return (
    <AdminShell>
      <h1 className="mb-1 text-2xl font-bold text-gray-900">{m.title}</h1>
      <p className="mb-4 text-sm text-gray-700">{m.caption}</p>
      <ScamQueue />
    </AdminShell>
  );
}
