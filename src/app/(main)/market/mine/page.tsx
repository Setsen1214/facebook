import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/ui/EmptyState";
import { ListingCard } from "@/components/features/market/ListingCard";
import { MarkSoldButton } from "@/components/features/market/MarkSoldButton";
import { marketCopy as m } from "@/lib/i18n/mn/market";
import { listMine } from "@/server/services/listings-query.service";

// /market/mine (spec features M3): the caller's listings in every state but removed,
// newest first. Server rendered, first 50 (orchestrator decision), with a sold toggle.
export const metadata: Metadata = { title: m.myListings, robots: { index: false } };

const link = "inline-flex min-h-11 items-center font-medium text-blue-800 underline";

export default async function MyListingsPage() {
  const res = await listMine(null, 50);
  return (
    <main id="main" tabIndex={-1} className="mx-auto flex w-full max-w-xl flex-col gap-4 px-3 focus:outline-none sm:px-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-bold text-gray-900">{m.myListings}</h1>
        <div className="flex gap-3">
          <Link href="/deals" className={link}>{m.dealsLink}</Link>
          <Link href="/market/new" className={link}>{m.newListing}</Link>
        </div>
      </div>
      {!res.ok ? (
        <p role="alert" className="text-gray-900">{res.error.message}</p>
      ) : res.data.items.length === 0 ? (
        <EmptyState title={m.mineEmpty} />
      ) : (
        <ul className="flex flex-col gap-3">
          {res.data.items.map((l) => (
            <li key={l.id} className="flex flex-col gap-2">
              <ListingCard listing={l} showStatus />
              <div className="flex flex-wrap items-center gap-3">
                <MarkSoldButton id={l.id} status={l.status} />
                {l.status !== "removed" && (
                  <Link href={`/market/${l.id}/edit`} className={link} aria-label={`${m.edit}: ${l.title}`}>{m.edit}</Link>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
