import Link from "next/link";
import { CategoryEditor } from "@/components/features/admin/CategoryEditor";
import { AdminShell } from "@/components/layout/AdminShell";
import { categoriesCopy as m } from "@/lib/i18n/mn/admin-content";
import { listCategoriesAdmin } from "@/server/services/admin-categories.service";
import type { CategoryKind } from "@/types/admin";

// /admin/categories (AC-M2-30, AC-M3-15): admin only. Business and listing categories.
type Props = { searchParams: Promise<{ kind?: string }> };
const KINDS: CategoryKind[] = ["business", "listing"];

export default async function AdminCategoriesPage({ searchParams }: Props) {
  const { kind: raw } = await searchParams;
  const kind: CategoryKind = raw === "listing" ? "listing" : "business";
  const res = await listCategoriesAdmin(kind);
  return (
    <AdminShell level="admin">
      <h1 className="mb-2 text-2xl font-bold text-gray-900">{m.title}</h1>
      <nav aria-label={m.title} className="mb-3 flex gap-2">
        {KINDS.map((k) => (
          <Link key={k} href={`/admin/categories?kind=${k}`} aria-current={k === kind ? "page" : undefined}
            className="inline-flex min-h-11 items-center rounded px-3 text-blue-800 underline aria-[current=page]:font-bold aria-[current=page]:no-underline">
            {m.kinds[k]}
          </Link>
        ))}
      </nav>
      <p className="mb-4 text-sm text-gray-700">{m.inactiveNote}</p>
      {!res.ok ? (
        <p role="alert" className="text-gray-900">{res.error.message}</p>
      ) : (
        <div className="flex flex-col gap-3">
          {res.data.map((c) => <CategoryEditor key={`${c.id}-${c.nameMn}-${c.sort}-${c.active}`} kind={kind} category={c} />)}
          <h2 className="mt-2 font-semibold text-gray-900">{m.add}</h2>
          <CategoryEditor key={`new-${res.data.length}`} kind={kind} />
        </div>
      )}
    </AdminShell>
  );
}
