import type { Metadata } from "next";
import Link from "next/link";
import { DirectoryFilters } from "@/components/features/directory/DirectoryFilters";
import { DirectoryResults } from "@/components/features/directory/DirectoryResults";
import { businessCopy as m } from "@/lib/i18n/copy/profile";
import { listCategories } from "@/server/services/businesses.service";

// /directory?category=&city= (spec features M2, AC-M2-18): filters combine with AND.
type Props = { searchParams: Promise<{ category?: string; city?: string }> };

export function generateMetadata(): Metadata {
  return { title: m.directory, robots: { index: false } };
}

const uuid = (v?: string) => (v && /^[0-9a-f-]{36}$/.test(v) ? v : undefined);

export default async function DirectoryPage({ searchParams }: Props) {
  const sp = await searchParams;
  const category = uuid(sp.category);
  const city = sp.city?.trim().slice(0, 60) || undefined;
  const categories = await listCategories();
  return (
    <main id="main" tabIndex={-1} className="px-4 py-4 flex flex-col gap-4 focus:outline-none">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-bold tracking-tight text-fg">{m.directory}</h1>
        <Link href="/b/new" className="inline-flex min-h-11 items-center rounded-full bg-primary-soft px-4 text-sm font-semibold text-primary-soft-fg transition-[background-color] duration-150 ease-out hover:bg-primary-soft/70 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/40">{m.create}</Link>
      </div>
      <DirectoryFilters categories={categories.ok ? categories.data : []} category={category} city={city} />
      <DirectoryResults category={category} city={city} />
    </main>
  );
}
