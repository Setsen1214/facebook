import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/ui/EmptyState";
import { ListingCard } from "@/components/features/market/ListingCard";
import { MarkSoldButton } from "@/components/features/market/MarkSoldButton";
import { marketCopy as m } from "@/lib/i18n/copy/market";
import { listMine } from "@/server/services/listings-query.service";

// /market/mine (spec features M3): the caller's listings in every state but removed,
// newest first. Server rendered, first 50 (orchestrator decision), with a sold toggle.
export function generateMetadata(): Metadata {
  return { title: m.myListings, robots: { index: false } };
}

const link = "inline-flex min-h-11 items-center rounded-full bg-primary-soft px-4 text-sm font-semibold text-primary-soft-fg transition-[background-color] duration-150 ease-out hover:bg-primary-soft/70 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/40";

export default async function MyListingsPage() {
  const res = await listMine(null, 50);
  return (
    <main id="main" tabIndex={-1} className="px-4 py-4 flex flex-col gap-4 focus:outline-none">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-bold tracking-tight text-fg">{m.myListings}</h1>
        <div className="flex gap-3">
          <Link href="/deals" className={link}>{m.dealsLink}</Link>
          <Link href="/market/new" className={link}>{m.newListing}</Link>
        </div>
      </div>
      {!res.ok ? (
        <p role="alert" className="text-fg">{res.error.message}</p>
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
