"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { useActionForm } from "@/hooks/useActionForm";
import { useImageUploads } from "@/hooks/useImageUploads";
import { marketCopy as m } from "@/lib/i18n/mn/market";
import { createListing, updateListing } from "@/server/actions/market.actions";
import type { Category } from "@/types/business";
import type { Listing, ListingCondition } from "@/types/market";
import { PhotoPicker } from "./PhotoPicker";
import { PriceInput } from "./PriceInput";
import { SelectField } from "./SelectField";

// New or edited listing (AC-M3-01, AC-M3-02): title, price in ₮, category, city, condition,
// description and up to 6 photos in the chosen order. Create needs a verified user; edit
// (with `listing`) is the seller's own, photos can be added, removed and reordered. The
// server re-checks every rule (the trigger rejects a 7th photo).
export const MAX_LISTING_PHOTOS = 6;
const CONDITIONS = Object.keys(m.conditions) as ListingCondition[];

type Props = { categories: Category[]; listing?: Listing };

const initialValues = (l?: Listing): Record<string, string> =>
  l ? { title: l.title, priceMnt: String(l.priceMnt), categoryId: l.categoryId, city: l.city, condition: l.condition, description: l.description ?? "" } : {};

export function ListingForm({ categories, listing }: Props) {
  const router = useRouter();
  const initial = listing?.imagePaths.map((path, i) => ({ path, url: listing.imageUrls[i] ?? "" }));
  const photos = useImageUploads("listing", MAX_LISTING_PHOTOS, undefined, initial);
  const form = useActionForm(listing ? updateListing : createListing, {
    toInput: (fd) => ({ ...Object.fromEntries(fd), ...(listing ? { id: listing.id } : {}), imagePaths: photos.paths }),
    onSuccess: (saved) => {
      router.push(`/market/${saved.id}`);
      if (listing) router.refresh();
    },
  });
  const defaults = initialValues(listing);
  const value = (name: string) => form.lastValue(name) ?? defaults[name] ?? "";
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
      <Button type="submit" loading={form.pending} disabled={photos.busy}>{listing ? m.save : m.newListing}</Button>
    </form>
  );
}
