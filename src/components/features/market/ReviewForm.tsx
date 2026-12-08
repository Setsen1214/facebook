"use client";

import { Icon } from "@/components/ui/Icon";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Textarea";
import { useActionForm } from "@/hooks/useActionForm";
import { t } from "@/lib/i18n/format";
import { marketCopy as m } from "@/lib/i18n/copy/market";
import { submitReview } from "@/server/actions/market-deals.actions";

// One review per party per completed deal (AC-M3-06): 1-5 stars as a radio group and an
// optional comment. Reviews cannot be edited, so there is no edit state.
const STARS = [1, 2, 3, 4, 5] as const;

export function ReviewForm({ dealId }: { dealId: string }) {
  const router = useRouter();
  const form = useActionForm(submitReview, { onSuccess: () => router.refresh() });
  const starsError = form.fieldError("stars");
  return (
    <form action={form.formAction} className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4" noValidate>
      <h2 className="font-semibold text-fg">{m.review.title}</h2>
      <input type="hidden" name="dealId" value={dealId} />
      <fieldset aria-describedby={starsError ? "stars-error" : undefined}>
        <legend className="text-sm font-medium text-fg">{m.review.stars}</legend>
        <div className="mt-1 flex flex-wrap gap-1">
          {STARS.map((n) => (
            <label key={n} className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-1 rounded-lg px-2 ring-1 ring-line-strong has-[:checked]:bg-warning-soft has-[:checked]:ring-warning focus-within:ring-4 focus-within:ring-ring">
              <input type="radio" name="stars" value={n} defaultChecked={form.lastValue("stars") === String(n)} className="sr-only" />
              <span aria-hidden="true" className="inline-flex text-warning">{Array.from({ length: n }, (_, k) => <Icon key={k} name="star" size={16} filled />)}</span>
              <span className="sr-only">{t(m.review.starLabel, { n })}</span>
            </label>
          ))}
        </div>
        {starsError && <span id="stars-error" role="alert" className="text-sm text-danger">{starsError}</span>}
      </fieldset>
      <Textarea label={m.review.body} name="body" maxLength={1000} defaultValue={form.lastValue("body") ?? ""} error={form.fieldError("body")} />
      {form.formError && <p role="alert" className="text-sm text-danger">{form.formError}</p>}
      <Button type="submit" loading={form.pending}>{m.review.submit}</Button>
    </form>
  );
}
