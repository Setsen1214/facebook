import type { Metadata } from "next";
import { Card } from "@/components/ui/Card";
import { OutletApplyForm } from "@/components/features/news/OutletApplyForm";
import { LockedAction } from "@/components/features/verification/LockedAction";
import { newsFormsCopy as m } from "@/lib/i18n/mn/news-forms";
import { getMe } from "@/server/services/me.service";
import { myWritableOutlets } from "@/server/services/outlets.service";

// /news/apply (spec features M4 applyOutlet, AC-M4-01): verified users apply for an outlet;
// unverified users see the locked control; a pending application is shown as such.
export const metadata: Metadata = { title: m.applyTitle, robots: { index: false } };

export default async function ApplyOutletPage() {
  const [me, mine] = await Promise.all([getMe(), myWritableOutlets()]);
  const verified = me.ok && me.data.canCreate;
  const pending = mine.ok && mine.data.pending;
  return (
    <main id="main" tabIndex={-1} className="mx-auto w-full max-w-xl px-3 focus:outline-none sm:px-0">
      <h1 className="mb-2 text-xl font-bold text-gray-900">{m.applyTitle}</h1>
      <p className="mb-3 text-sm text-gray-700">{m.applyIntro}</p>
      <Card>
        {!verified ? (
          <div className="flex flex-col gap-2">
            <h2 className="font-semibold text-gray-900">{m.lockedTitle}</h2>
            <LockedAction hint={m.lockedBody}>{m.applySubmit}</LockedAction>
          </div>
        ) : pending ? (
          <p role="status" className="text-gray-900">{m.pending}</p>
        ) : (
          <OutletApplyForm />
        )}
      </Card>
    </main>
  );
}
