import type { Metadata } from "next";
import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatDate } from "@/lib/i18n/format";
import { marketCopy as m } from "@/lib/i18n/mn/market";
import { listMyDeals } from "@/server/services/deals.service";

// /deals (orchestrator decision): the caller's deals as buyer or seller, newest first,
// server rendered (first 50), each with its status and a link to /deals/[id].
export const metadata: Metadata = { title: m.deal.listTitle, robots: { index: false } };

export default async function DealsPage() {
  const res = await listMyDeals(50);
  return (
    <main id="main" tabIndex={-1} className="mx-auto flex w-full max-w-xl flex-col gap-4 px-3 focus:outline-none sm:px-0">
      <h1 className="text-xl font-bold text-gray-900">{m.deal.listTitle}</h1>
      {!res.ok ? (
        <p role="alert" className="text-gray-900">{res.error.message}</p>
      ) : res.data.length === 0 ? (
        <EmptyState title={m.deal.empty} />
      ) : (
        <ul className="flex flex-col gap-2">
          {res.data.map((d) => (
            <li key={d.id}>
              <Link href={`/deals/${d.id}`} className="flex min-h-11 flex-wrap items-center justify-between gap-2 rounded-lg border border-gray-200 bg-white p-3 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500">
                <span className="flex flex-col">
                  <span className="font-medium text-gray-900">{d.listingTitle ?? "—"}</span>
                  <span className="text-sm text-gray-700">{d.role === "seller" ? m.deal.asSeller : m.deal.asBuyer} · {formatDate(d.createdAt)}</span>
                </span>
                <Badge tone={d.completed ? "success" : "info"}>{d.completed ? m.deal.done : m.deal.open}</Badge>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
