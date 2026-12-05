"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Textarea";
import { useActionForm } from "@/hooks/useActionForm";
import { t } from "@/lib/i18n/format";
import { marketCopy as m } from "@/lib/i18n/mn/market";
import { submitReview } from "@/server/actions/market-deals.actions";

// One review per party per completed deal (AC-M3-06): 1-5 stars as a radio group and an
// optional comment. Reviews cannot be edited, so there is no edit state.
const STARS = [1, 2, 3, 4, 5] as const;

export function ReviewForm({ dealId }: { dealId: string }) {
  const router = useRouter();
  const form = useActionForm(submitReview, { onSuccess: () => router.refresh() });
  const starsError = form.fieldError("stars");
  return (
    <form action={form.formAction} className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-4" noValidate>
      <h2 className="font-semibold text-gray-900">{m.review.title}</h2>
      <input type="hidden" name="dealId" value={dealId} />
      <fieldset aria-describedby={starsError ? "stars-error" : undefined}>
        <legend className="text-sm font-medium text-gray-900">{m.review.stars}</legend>
        <div className="mt-1 flex flex-wrap gap-1">
          {STARS.map((n) => (
            <label key={n} className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-1 rounded-lg px-2 ring-1 ring-gray-300 has-[:checked]:bg-yellow-100 has-[:checked]:ring-yellow-600 focus-within:ring-4 focus-within:ring-blue-500">
              <input type="radio" name="stars" value={n} defaultChecked={form.lastValue("stars") === String(n)} className="sr-only" />
              <span aria-hidden="true">{"★".repeat(n)}</span>
              <span className="sr-only">{t(m.review.starLabel, { n })}</span>
            </label>
          ))}
        </div>
        {starsError && <span id="stars-error" role="alert" className="text-sm text-red-700">{starsError}</span>}
      </fieldset>
      <Textarea label={m.review.body} name="body" maxLength={1000} defaultValue={form.lastValue("body") ?? ""} error={form.fieldError("body")} />
      {form.formError && <p role="alert" className="text-sm text-red-700">{form.formError}</p>}
      <Button type="submit" loading={form.pending}>{m.review.submit}</Button>
    </form>
  );
}
