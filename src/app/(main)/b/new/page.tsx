import type { Metadata } from "next";
import { Card } from "@/components/ui/Card";
import { BusinessForm } from "@/components/features/directory/BusinessForm";
import { LockedAction } from "@/components/features/verification/LockedAction";
import { businessCopy as m } from "@/lib/i18n/copy/profile";
import { listCategories } from "@/server/services/businesses.service";
import { getMe } from "@/server/services/me.service";

// /b/new (spec features M2, AC-M2-02): verified users create up to 3 business profiles;
// unverified users see the disabled control with the reason (AC-M1-29).
export function generateMetadata(): Metadata {
  return { title: m.newTitle, robots: { index: false } };
}

export default async function NewBusinessPage() {
  const [me, categories] = await Promise.all([getMe(), listCategories()]);
  return (
    <main id="main" tabIndex={-1} className="px-4 py-4 focus:outline-none">
      <h1 className="mb-3 text-xl font-bold tracking-tight text-fg">{m.newTitle}</h1>
      <Card>
        {me.ok && me.data.canCreate && categories.ok ? (
          <BusinessForm categories={categories.data} />
        ) : (
          <LockedAction hint={m.verifyFirst}>{m.create}</LockedAction>
        )}
      </Card>
    </main>
  );
}
