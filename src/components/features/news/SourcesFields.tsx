"use client";

import { Input } from "@/components/ui/Input";
import { t } from "@/lib/i18n/format";
import { newsFormsCopy as m } from "@/lib/i18n/mn/news-forms";

// 1-10 article sources (AC-M4-03): a label and an http/https link each, with add and remove
// buttons. Field errors come back as sources.<n>.label / sources.<n>.url.
export type SourceDraft = { key: string; label: string; url: string };
type Props = { sources: SourceDraft[]; onChange: (next: SourceDraft[]) => void; errorOf: (field: string) => string | undefined };

export const MAX_SOURCES = 10;
export const newSource = (): SourceDraft => ({ key: crypto.randomUUID(), label: "", url: "" });

export function SourcesFields({ sources, onChange, errorOf }: Props) {
  const set = (key: string, patch: Partial<SourceDraft>) => onChange(sources.map((s) => (s.key === key ? { ...s, ...patch } : s)));
  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="text-sm font-medium text-gray-900">{m.sourcesLegend}</legend>
      {sources.map((s, i) => (
        <div key={s.key} className="flex flex-col gap-2 rounded-lg border border-gray-200 p-3">
          <Input label={t(m.sourceLabel, { n: i + 1 })} value={s.label} maxLength={120} onChange={(e) => set(s.key, { label: e.target.value })} error={errorOf(`sources.${i}.label`)} />
          <Input label={t(m.sourceUrl, { n: i + 1 })} type="url" inputMode="url" value={s.url} maxLength={2000} onChange={(e) => set(s.key, { url: e.target.value })} error={errorOf(`sources.${i}.url`)} />
          {sources.length > 1 && (
            <button type="button" onClick={() => onChange(sources.filter((x) => x.key !== s.key))}
              className="inline-flex min-h-11 w-fit items-center font-medium text-red-800 underline">
              {t(m.removeSource, { n: i + 1 })}
            </button>
          )}
        </div>
      ))}
      {errorOf("sources") && <span role="alert" className="text-sm text-red-700">{errorOf("sources")}</span>}
      {sources.length < MAX_SOURCES && (
        <button type="button" onClick={() => onChange([...sources, newSource()])}
          className="inline-flex min-h-11 w-fit items-center rounded-lg px-3 font-medium text-blue-800 ring-1 ring-blue-200 hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500">
          {m.addSource}
        </button>
      )}
    </fieldset>
  );
}
