import Link from "next/link";
import { notFound } from "next/navigation";
import { SanctionList } from "@/components/features/admin/SanctionList";
import { UserActions } from "@/components/features/admin/UserActions";
import { AdminShell } from "@/components/layout/AdminShell";
import { formatDate } from "@/lib/i18n/format";
import { adminUsersCopy as m } from "@/lib/i18n/copy/admin-users";
import { getUser } from "@/server/services/admin-users.service";

// /admin/users/[id] (AC-M2-29): admin only. Status, verification state and age (never
// the birthdate), sanctions, then role / sanction / unban actions.
type Props = { params: Promise<{ id: string }> };

export default async function AdminUserPage({ params }: Props) {
  const { id } = await params;
  const res = await getUser(id);
  if (!res.ok && res.error.code === "NOT_FOUND") notFound();
  return (
    <AdminShell level="admin">
      <Link href="/admin/users" className="inline-flex min-h-11 items-center rounded-full bg-primary-soft px-4 text-sm font-semibold text-primary-soft-fg transition-[background-color] duration-150 ease-out hover:bg-primary-soft/70 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/40">{m.back}</Link>
      {!res.ok ? (
        <p role="alert" className="text-fg">{res.error.message}</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="flex flex-col gap-3">
            <h1 className="text-2xl font-bold text-fg">{res.data.displayName} <span className="text-base font-normal text-fg-muted">@{res.data.handle}</span></h1>
            <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 rounded-xl border border-line bg-surface p-3 text-sm text-fg">
              <dt className="font-medium">{m.columns.status}</dt><dd data-testid="user-status">{m.statuses[res.data.status]}{res.data.activeSanction && ` · ${m.kinds[res.data.activeSanction.kind]}`}</dd>
              <dt className="font-medium">{m.columns.role}</dt><dd>{m.roles[res.data.role]}</dd>
              <dt className="font-medium">{m.columns.verified}</dt><dd>{res.data.verified ? m.yes : m.no}{res.data.locked && ` · ${m.locked}`}</dd>
              <dt className="font-medium">{m.rejections}</dt><dd>{res.data.rejectionCount}</dd>
              <dt className="font-medium">{m.age}</dt><dd>{res.data.age ?? m.ageUnknown}</dd>
              <dt className="font-medium">{m.joined}</dt><dd>{formatDate(res.data.createdAt)} · {m.space[res.data.space]}</dd>
            </dl>
            <h2 className="font-semibold text-fg">{m.sanctions}</h2>
            <SanctionList items={res.data.sanctions} activeId={res.data.activeSanction?.id ?? null} />
          </div>
          <UserActions userId={res.data.id} role={res.data.role} sanctioned={Boolean(res.data.activeSanction)} isSelf={res.data.isSelf} />
        </div>
      )}
    </AdminShell>
  );
}
