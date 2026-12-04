import { AdminShell } from "@/components/layout/AdminShell";
import { adminCopy } from "@/lib/i18n/mn/admin";

// /admin dashboard shell (full metrics in M2/M6). Moderators and admins.
export default function AdminHomePage() {
  return (
    <AdminShell>
      <h1 className="text-2xl font-bold text-gray-900">{adminCopy.dashboardTitle}</h1>
      <p className="mt-2 text-gray-700">{adminCopy.dashboardBody}</p>
    </AdminShell>
  );
}
