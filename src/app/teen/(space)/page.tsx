import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { TeenFeed } from "@/components/features/teen/TeenFeed";
import { Card } from "@/components/ui/Card";
import { teenCopy as m } from "@/lib/i18n/copy/teen";
import { myTeenProfile } from "@/server/services/teen-profile.service";

// /teen (spec features M5, AC-M5-04): before the parent link is approved, the waiting
// screen with the link-parent step; afterwards the composer and the feed (infinite scroll).
export function generateMetadata(): Metadata {
  return { title: m.feedTitle, robots: { index: false } };
}

export default async function TeenHomePage() {
  const profile = await myTeenProfile();
  if (!profile.ok) notFound();
  return (
    <main id="main" tabIndex={-1} className="px-4 py-4 flex flex-col gap-3 focus:outline-none">
      {profile.data.approved ? (
        <>
          <h1 className="text-xl font-bold tracking-tight text-fg">{m.feedTitle}</h1>
          <TeenFeed composer />
        </>
      ) : (
        <Card>
          <h1 className="mb-2 text-xl font-bold tracking-tight text-fg">{m.pendingTitle}</h1>
          <p className="mb-3 text-fg">{m.pendingBody}</p>
          <Link href="/teen/link-parent" className="inline-flex min-h-11 items-center rounded-lg bg-teen px-4 font-semibold text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring">
            {m.pendingCta}
          </Link>
        </Card>
      )}
    </main>
  );
}
