import type { Metadata } from "next";
import Link from "next/link";
import { DirectoryFilters } from "@/components/features/directory/DirectoryFilters";
import { DirectoryResults } from "@/components/features/directory/DirectoryResults";
import { businessCopy as m } from "@/lib/i18n/mn/profile";
import { listCategories } from "@/server/services/businesses.service";

// /directory?category=&city= (spec features M2, AC-M2-18): filters combine with AND.
type Props = { searchParams: Promise<{ category?: string; city?: string }> };

export const metadata: Metadata = { title: m.directory, robots: { index: false } };

const uuid = (v?: string) => (v && /^[0-9a-f-]{36}$/.test(v) ? v : undefined);

export default async function DirectoryPage({ searchParams }: Props) {
  const sp = await searchParams;
  const category = uuid(sp.category);
  const city = sp.city?.trim().slice(0, 60) || undefined;
  const categories = await listCategories();
  return (
    <main id="main" tabIndex={-1} className="mx-auto flex w-full max-w-xl flex-col gap-4 px-3 focus:outline-none sm:px-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-bold text-gray-900">{m.directory}</h1>
        <Link href="/b/new" className="inline-flex min-h-11 items-center font-medium text-blue-800 underline">{m.create}</Link>
      </div>
      <DirectoryFilters categories={categories.ok ? categories.data : []} category={category} city={city} />
      <DirectoryResults category={category} city={city} />
    </main>
  );
}
