import Link from "next/link";
import { notFound } from "next/navigation";
import { DecisionForm } from "@/components/features/admin/DecisionForm";
import { ImageCompare } from "@/components/features/admin/ImageCompare";
import { AdminShell } from "@/components/layout/AdminShell";
import { formatDateTime } from "@/lib/i18n/format";
import { reviewCopy as t } from "@/lib/i18n/copy/verification-admin";
import { getReview } from "@/server/services/admin-verification.service";

// /admin/verification/[id] (staff, AC-M1-33..38): images side by side, declared birthdate,
// decision form. States: loading and expired images (in ImageCompare), already decided,
// own request (a reviewer never decides their own).
type Props = { params: Promise<{ id: string }> };

export default async function ReviewPage({ params }: Props) {
  const { id } = await params;
  const review = await getReview(id);
  if (!review.ok && review.error.code === "NOT_FOUND") notFound();
  return (
    <AdminShell>
      <Link href="/admin/verification" className="inline-flex min-h-11 items-center rounded-full bg-primary-soft px-4 text-sm font-semibold text-primary-soft-fg transition-[background-color] duration-150 ease-out hover:bg-primary-soft/70 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/40">{t.backToQueue}</Link>
      <h1 className="mb-4 text-2xl font-bold text-fg">{t.reviewTitle}</h1>
      {!review.ok ? (
        <p role="alert" className="text-fg">{review.error.message}</p>
      ) : (
        <div className="flex flex-col gap-4">
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-fg">
            <dt className="font-medium">{t.columns.user}</dt><dd>{review.data.displayName}</dd>
            <dt className="font-medium">{t.declaredBirthdate}</dt><dd>{review.data.birthdate ?? t.hidden}</dd>
            <dt className="font-medium">{t.columns.submitted}</dt>
            <dd>{review.data.submittedAt ? formatDateTime(review.data.submittedAt) : "—"}</dd>
          </dl>
          {review.data.flaggedDuplicate && <p role="status" className="rounded bg-warning-soft p-2 text-warning-fg">{t.duplicateFlag}</p>}
          {review.data.status !== "pending" ? (
            <p role="status" className="text-fg">{t.alreadyDecided}</p>
          ) : review.data.isOwn ? (
            <p role="alert" className="text-fg">{t.ownRequest}</p>
          ) : (
            <>
              <ImageCompare requestId={review.data.id} />
              <DecisionForm requestId={review.data.id} />
            </>
          )}
        </div>
      )}
    </AdminShell>
  );
}
