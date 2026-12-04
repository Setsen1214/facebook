import Link from "next/link";
import { notFound } from "next/navigation";
import { ReportDecisionForm } from "@/components/features/admin/ReportDecisionForm";
import { ReportSnapshot } from "@/components/features/admin/ReportSnapshot";
import { AdminShell } from "@/components/layout/AdminShell";
import { t } from "@/lib/i18n/format";
import { adminReportsCopy as m } from "@/lib/i18n/mn/admin-content";
import { reportsCopy as r } from "@/lib/i18n/mn/reports";
import { getReport } from "@/server/services/admin-reports.service";

// /admin/reports/[id] (AC-M2-19..21): details through report_details() with the staff
// member's own aal2 session, then the decision form. Own reports cannot be decided.
type Props = { params: Promise<{ id: string }> };

export default async function AdminReportPage({ params }: Props) {
  const { id } = await params;
  const res = await getReport(id);
  if (!res.ok && res.error.code === "NOT_FOUND") notFound();
  return (
    <AdminShell>
      <Link href="/admin/reports" className="inline-flex min-h-11 items-center text-blue-800 underline">{m.back}</Link>
      <h1 className="mb-4 text-2xl font-bold text-gray-900">{m.detailTitle}</h1>
      {!res.ok ? (
        <p role="alert" className="text-gray-900">{res.error.message}</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="flex flex-col gap-3">
            <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 rounded-lg border border-gray-200 bg-white p-3 text-sm text-gray-900">
              <dt className="font-medium">{m.columns.target}</dt><dd>{m.targets[res.data.targetType]}</dd>
              <dt className="font-medium">{m.columns.reason}</dt><dd>{r.reasons[res.data.reason]}</dd>
              <dt className="font-medium">{m.columns.priority}</dt>
              <dd>{r.priorities[res.data.priority]}{res.data.slaBreached && ` · ${r.slaBreached}`}</dd>
              <dt className="font-medium">{m.columns.age}</dt>
              <dd>{t(m.age, { days: Math.floor(res.data.ageHours / 24), hours: res.data.ageHours % 24 })}</dd>
              {res.data.note && (<><dt className="font-medium">{m.note}</dt><dd className="whitespace-pre-wrap break-words">{res.data.note}</dd></>)}
            </dl>
            <ReportSnapshot snapshot={res.data.snapshot} />
          </div>
          <div>
            {res.data.status !== "open" ? (
              <p className="rounded bg-gray-100 p-3 text-gray-900">{m.decided}: {r.statuses[res.data.status]}. {res.data.decisionReason}</p>
            ) : res.data.isOwn ? (
              <p className="rounded bg-amber-100 p-3 text-amber-950">{m.ownReport}</p>
            ) : (
              <ReportDecisionForm reportId={res.data.id} canModerate={res.data.canModerate} />
            )}
          </div>
        </div>
      )}
    </AdminShell>
  );
}
