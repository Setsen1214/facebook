import { UserSearch } from "@/components/features/admin/UserSearch";
import { AdminShell } from "@/components/layout/AdminShell";
import { adminUsersCopy as m } from "@/lib/i18n/mn/admin-users";

// /admin/users (AC-M2-29): admin only.
export default function AdminUsersPage() {
  return (
    <AdminShell level="admin">
      <h1 className="mb-4 text-2xl font-bold text-gray-900">{m.title}</h1>
      <UserSearch />
    </AdminShell>
  );
}
