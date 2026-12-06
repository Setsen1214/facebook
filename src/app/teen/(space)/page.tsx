import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { TeenFeed } from "@/components/features/teen/TeenFeed";
import { Card } from "@/components/ui/Card";
import { teenCopy as m } from "@/lib/i18n/mn/teen";
import { myTeenProfile } from "@/server/services/teen-profile.service";

// /teen (spec features M5, AC-M5-04): before the parent link is approved, the waiting
// screen with the link-parent step; afterwards the composer and the feed (infinite scroll).
export const metadata: Metadata = { title: m.feedTitle, robots: { index: false } };

export default async function TeenHomePage() {
  const profile = await myTeenProfile();
  if (!profile.ok) notFound();
  return (
    <main id="main" tabIndex={-1} className="mx-auto flex w-full max-w-xl flex-col gap-3 px-3 focus:outline-none sm:px-0">
      {profile.data.approved ? (
        <>
          <h1 className="text-xl font-bold text-gray-900">{m.feedTitle}</h1>
          <TeenFeed composer />
        </>
      ) : (
        <Card>
          <h1 className="mb-2 text-xl font-bold text-gray-900">{m.pendingTitle}</h1>
          <p className="mb-3 text-gray-800">{m.pendingBody}</p>
          <Link href="/teen/link-parent" className="inline-flex min-h-11 items-center rounded-lg bg-teal-800 px-4 font-semibold text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500">
            {m.pendingCta}
          </Link>
        </Card>
      )}
    </main>
  );
}
