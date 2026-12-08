import { Button } from "@/components/ui/Button";
import { marketCopy as m } from "@/lib/i18n/copy/market";
import type { Category } from "@/types/business";
import type { ListingCondition } from "@/types/market";
import { SelectField } from "./SelectField";

// Market filters (AC-M3-03): text, category, city, condition, price range and sort. A
// plain GET form, so the URL holds the filters and it works without JavaScript.
export type ListingFilterValues = { q?: string; category?: string; city?: string; condition?: string; minPrice?: string; maxPrice?: string; sort?: string };

const field = "min-h-11 rounded-xl border border-line-strong bg-surface px-3 text-base";
const label = "flex flex-1 flex-col gap-1 text-sm font-medium text-fg";

export function ListingFilters({ categories, values }: { categories: Category[]; values: ListingFilterValues }) {
  const conditions = Object.keys(m.conditions) as ListingCondition[];
  const sorts = Object.keys(m.sorts) as (keyof typeof m.sorts)[];
  return (
    <form method="get" action="/market" role="search" aria-label={m.filters.apply} className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4">
      <label className={label}>
        {m.filters.q}
        <input type="search" name="q" defaultValue={values.q ?? ""} maxLength={80} className={field} />
      </label>
      <div className="flex flex-col gap-3 sm:flex-row">
        <SelectField label={m.fields.category} name="category" defaultValue={values.category} placeholder={m.filters.any}
          options={categories.map((c) => ({ value: c.id, label: c.nameMn }))} />
        <label className={label}>
          {m.fields.city}
          <input name="city" defaultValue={values.city ?? ""} maxLength={60} className={field} />
        </label>
      </div>
      <div className="flex flex-col gap-3 sm:flex-row">
        <SelectField label={m.fields.condition} name="condition" defaultValue={values.condition} placeholder={m.filters.any}
          options={conditions.map((c) => ({ value: c, label: m.conditions[c] }))} />
        <SelectField label={m.filters.sort} name="sort" defaultValue={values.sort ?? "newest"} options={sorts.map((s) => ({ value: s, label: m.sorts[s] }))} />
      </div>
      <div className="flex gap-3">
        <label className={label}>
          {m.filters.minPrice}
          <input name="minPrice" inputMode="numeric" defaultValue={values.minPrice ?? ""} className={field} />
        </label>
        <label className={label}>
          {m.filters.maxPrice}
          <input name="maxPrice" inputMode="numeric" defaultValue={values.maxPrice ?? ""} className={field} />
        </label>
      </div>
      <Button type="submit">{m.filters.apply}</Button>
    </form>
  );
}
