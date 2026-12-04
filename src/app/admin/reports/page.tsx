import { ReportQueue } from "@/components/features/admin/ReportQueue";
import { AdminShell } from "@/components/layout/AdminShell";
import { adminReportsCopy as m } from "@/lib/i18n/mn/admin-content";

// /admin/reports (AC-M2-19, AC-M2-20): moderators and admins. The queue loads through
// GET /api/admin/reports (shared cursor list).
export default function AdminReportsPage() {
  return (
    <AdminShell>
      <h1 className="mb-1 text-2xl font-bold text-gray-900">{m.title}</h1>
      <p className="mb-4 text-sm text-gray-700">{m.caption}</p>
      <ReportQueue />
    </AdminShell>
  );
}
