"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { useActionForm } from "@/hooks/useActionForm";
import { useImageUploads } from "@/hooks/useImageUploads";
import { marketCopy as m } from "@/lib/i18n/mn/market";
import { createListing } from "@/server/actions/market.actions";
import type { Category } from "@/types/business";
import type { ListingCondition } from "@/types/market";
import { PhotoPicker } from "./PhotoPicker";
import { PriceInput } from "./PriceInput";
import { SelectField } from "./SelectField";

// New listing (AC-M3-01, AC-M3-02): title, price in ₮, category, city, condition,
// description and up to 6 photos in the chosen order. Verified users only; the server
// re-checks every rule (the trigger rejects a 7th photo).
export const MAX_LISTING_PHOTOS = 6;
const CONDITIONS = Object.keys(m.conditions) as ListingCondition[];

export function ListingForm({ categories }: { categories: Category[] }) {
  const router = useRouter();
  const photos = useImageUploads("listing", MAX_LISTING_PHOTOS);
  const form = useActionForm(createListing, {
    toInput: (fd) => ({ ...Object.fromEntries(fd), imagePaths: photos.paths }),
    onSuccess: (listing) => router.push(`/market/${listing.id}`),
  });
  const value = (name: string) => form.lastValue(name) ?? "";
  return (
    <form action={form.formAction} className="flex flex-col gap-4" noValidate>
      <Input label={m.fields.title} name="title" defaultValue={value("title")} maxLength={80} error={form.fieldError("title")} required />
      <PriceInput name="priceMnt" defaultValue={value("priceMnt")} error={form.fieldError("priceMnt")} />
      <SelectField label={m.fields.category} name="categoryId" defaultValue={value("categoryId")} placeholder="—" required
        options={categories.map((c) => ({ value: c.id, label: c.nameMn }))} error={form.fieldError("categoryId")} />
      <Input label={m.fields.city} name="city" defaultValue={value("city")} maxLength={60} error={form.fieldError("city")} required />
      <SelectField label={m.fields.condition} name="condition" defaultValue={value("condition")} placeholder="—" required
        options={CONDITIONS.map((c) => ({ value: c, label: m.conditions[c] }))} error={form.fieldError("condition")} />
      <Textarea label={m.fields.description} name="description" defaultValue={value("description")} maxLength={2000} error={form.fieldError("description")} />
      <fieldset className="flex flex-col gap-2">
        <legend className="text-sm font-medium text-gray-900">{m.fields.photos}</legend>
        <PhotoPicker images={photos.images} max={MAX_LISTING_PHOTOS} onAdd={photos.add} onRemove={photos.remove} onMove={photos.move} />
        {form.fieldError("imagePaths") && <span role="alert" className="text-sm text-red-700">{form.fieldError("imagePaths")}</span>}
      </fieldset>
      {form.formError && <p role="alert" className="text-sm text-red-700">{form.formError}</p>}
      <Button type="submit" loading={form.pending} disabled={photos.busy}>{m.newListing}</Button>
    </form>
  );
}
