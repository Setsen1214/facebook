import { Button } from "@/components/ui/Button";
import { businessCopy as m } from "@/lib/i18n/mn/profile";
import type { Category } from "@/types/business";

// Category and city filters for /directory (AC-M2-18). A plain GET form: works without
// JavaScript, and the URL holds the filters (shareable, back button friendly).
export function DirectoryFilters({ categories, category, city }: { categories: Category[]; category?: string; city?: string }) {
  return (
    <form method="get" action="/directory" aria-label={m.filters} className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-4 sm:flex-row sm:items-end">
      <label className="flex flex-1 flex-col gap-1 text-sm font-medium text-gray-900">
        {m.category}
        <select name="category" defaultValue={category ?? ""} className="min-h-11 rounded-lg border border-gray-500 bg-white px-2 text-base">
          <option value="">{m.allCategories}</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.nameMn}</option>)}
        </select>
      </label>
      <label className="flex flex-1 flex-col gap-1 text-sm font-medium text-gray-900">
        {m.city}
        <input name="city" defaultValue={city ?? ""} maxLength={60} placeholder={m.allCities} className="min-h-11 rounded-lg border border-gray-500 bg-white px-3 text-base" />
      </label>
      <Button type="submit">{m.apply}</Button>
    </form>
  );
}
