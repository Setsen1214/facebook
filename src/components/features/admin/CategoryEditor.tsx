"use client";

import { useRouter } from "next/navigation";
import { FormAlert } from "@/components/features/auth/FormAlert";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useActionForm } from "@/hooks/useActionForm";
import { categoriesCopy as m } from "@/lib/i18n/mn/admin-content";
import { upsertCategory } from "@/server/actions/admin-content.actions";
import type { AdminCategory, CategoryKind } from "@/types/admin";

// One category form (AC-M2-30): create, rename, reorder, (de)activate. The slug stays
// fixed after creation. Saved through the audited upsertCategory action.
type Props = { kind: CategoryKind; category?: AdminCategory };

export function CategoryEditor({ kind, category }: Props) {
  const router = useRouter();
  const f = useActionForm(upsertCategory, { onSuccess: () => router.refresh() });
  const key = category?.id ?? "new";
  return (
    <form action={f.formAction} noValidate aria-label={category ? category.nameMn : m.add} data-testid={`category-${category?.slug ?? "new"}`}
      className="grid gap-2 rounded-lg border border-gray-200 bg-white p-3 sm:grid-cols-[1fr_1fr_6rem_auto_auto] sm:items-end">
      <input type="hidden" name="kind" value={kind} />
      {category && <input type="hidden" name="id" value={category.id} />}
      {category && <input type="hidden" name="slug" value={category.slug} />}
      <div className="sm:col-span-5"><FormAlert message={f.formError} /></div>
      {category ? (
        <p className="text-sm text-gray-700"><span className="font-mono">{category.slug}</span>{!category.active && ` · ${m.inactive}`}</p>
      ) : (
        <Input label={m.slug} name="slug" required maxLength={40} autoComplete="off" error={f.fieldError("slug")} id={`slug-${key}`} />
      )}
      <Input label={m.nameMn} name="nameMn" required maxLength={60} defaultValue={category?.nameMn} error={f.fieldError("nameMn")} id={`name-${key}`} />
      <Input label={m.sort} name="sort" type="number" min={0} max={10000} defaultValue={category?.sort ?? 100} error={f.fieldError("sort")} id={`sort-${key}`} />
      <label className="flex min-h-11 items-center gap-2 text-gray-900">
        <input type="checkbox" name="active" defaultChecked={category?.active ?? true} className="size-5 accent-blue-700" />
        {m.active}
      </label>
      <Button type="submit" variant={category ? "secondary" : "primary"} loading={f.pending}>{category ? m.save : m.add}</Button>
    </form>
  );
}
