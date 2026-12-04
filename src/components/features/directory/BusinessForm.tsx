"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { useActionForm } from "@/hooks/useActionForm";
import { businessCopy as m } from "@/lib/i18n/mn/profile";
import { createBusiness, updateBusiness } from "@/server/actions/business.actions";
import type { Business, Category, ContactKind } from "@/types/business";

// Create or edit a business profile (AC-M2-02): name, category, city, bio and a contact
// button kind. Verified users only; a fourth business is refused by the server.
const KINDS: ContactKind[] = ["message", "email", "phone_link"];

export function BusinessForm({ categories, business }: { categories: Category[]; business?: Business }) {
  const router = useRouter();
  const [kind, setKind] = useState<ContactKind>(business?.contactKind ?? "message");
  const form = useActionForm(business ? updateBusiness : createBusiness, {
    onSuccess: (b) => (business ? router.refresh() : router.push(`/b/${b.id}`)),
  });
  const value = (name: string, fallback?: string | null) => form.lastValue(name) ?? fallback ?? "";
  return (
    <form action={form.formAction} className="flex flex-col gap-3" noValidate>
      {business && <input type="hidden" name="id" value={business.id} />}
      <Input label={m.name} name="name" defaultValue={value("name", business?.name)} error={form.fieldError("name")} required />
      <label className="flex flex-col gap-1 text-sm font-medium text-gray-900">
        {m.category}
        <select name="categoryId" defaultValue={value("categoryId", business?.categoryId)} required className="min-h-11 rounded-lg border border-gray-500 bg-white px-2 text-base">
          <option value="">—</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.nameMn}</option>)}
        </select>
        {form.fieldError("categoryId") && <span role="alert" className="text-red-700">{form.fieldError("categoryId")}</span>}
      </label>
      <Input label={m.city} name="city" defaultValue={value("city", business?.city)} error={form.fieldError("city")} />
      <Textarea label={m.bio} name="bio" defaultValue={value("bio", business?.bio)} error={form.fieldError("bio")} />
      <fieldset className="flex flex-col gap-1">
        <legend className="text-sm font-medium text-gray-900">{m.contactKind}</legend>
        {KINDS.map((k) => (
          <label key={k} className="flex min-h-11 items-center gap-2">
            <input type="radio" name="contactKind" value={k} checked={kind === k} onChange={() => setKind(k)} className="size-5" />
            {m.contactKinds[k]}
          </label>
        ))}
      </fieldset>
      {kind !== "message" && (
        <Input label={m.contactValue} name="contactValue" defaultValue={value("contactValue", business?.contactValue)} error={form.fieldError("contactValue")} required />
      )}
      {form.formError && <p role="alert" className="text-sm text-red-700">{form.formError}</p>}
      <Button type="submit" loading={form.pending}>{business ? m.editBusiness : m.create}</Button>
    </form>
  );
}
