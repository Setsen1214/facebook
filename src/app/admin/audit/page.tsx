import Link from "next/link";
import { AuditTable } from "@/components/features/admin/AuditTable";
import { AdminShell } from "@/components/layout/AdminShell";
import { auditCopy } from "@/lib/i18n/copy/admin";
import { listAuditLog } from "@/server/services/audit.service";

// /admin/audit (admin only, AC-M1-18). Newest first, 20 per page, lib/cursor keyset cursor in the URL.
type Props = { searchParams: Promise<{ cursor?: string }> };

export default async function AuditPage({ searchParams }: Props) {
  const { cursor } = await searchParams;
  const page = await listAuditLog(cursor);
  return (
    <AdminShell level="admin">
      <h1 className="mb-4 text-2xl font-bold text-fg">{auditCopy.title}</h1>
      {page.ok ? (
        <>
          <AuditTable rows={page.data.rows} />
          <nav aria-label={auditCopy.title} className="mt-4 flex gap-4">
            {cursor && <Link href="/admin/audit" className="inline-flex min-h-11 items-center rounded-full bg-primary-soft px-4 text-sm font-semibold text-primary-soft-fg transition-[background-color] duration-150 ease-out hover:bg-primary-soft/70 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/40">{auditCopy.first}</Link>}
            {page.data.nextCursor && (
              <Link href={`/admin/audit?cursor=${page.data.nextCursor}`} className="inline-flex min-h-11 items-center rounded-full bg-primary-soft px-4 text-sm font-semibold text-primary-soft-fg transition-[background-color] duration-150 ease-out hover:bg-primary-soft/70 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/40">
                {auditCopy.next}
              </Link>
            )}
          </nav>
        </>
      ) : (
        <p role="alert" className="text-fg">{page.error.message}</p>
      )}
    </AdminShell>
  );
}
