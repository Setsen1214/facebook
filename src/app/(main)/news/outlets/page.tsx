import type { Metadata } from "next";
import { EmptyState } from "@/components/ui/EmptyState";
import { OutletCard } from "@/components/features/news/OutletCard";
import { newsCopy as m } from "@/lib/i18n/mn/news";
import { listOutlets } from "@/server/services/outlets.service";

// /news/outlets (spec features M4, AC-M4-05): approved outlets by name, each with a
// follow control.
export const metadata: Metadata = { title: m.outlets, robots: { index: false } };

export default async function OutletsPage() {
  const res = await listOutlets();
  return (
    <main id="main" tabIndex={-1} className="mx-auto flex w-full max-w-xl flex-col gap-4 px-3 focus:outline-none sm:px-0">
      <div>
        <h1 className="text-xl font-bold text-gray-900">{m.outlets}</h1>
        <p className="text-sm text-gray-700">{m.outletsCaption}</p>
      </div>
      {!res.ok ? (
        <p role="alert" className="text-gray-900">{res.error.message}</p>
      ) : res.data.length === 0 ? (
        <EmptyState title={m.outletsEmpty} />
      ) : (
        <ul className="flex flex-col gap-3">
          {res.data.map((o) => <li key={o.id}><OutletCard outlet={o} /></li>)}
        </ul>
      )}
    </main>
  );
}
