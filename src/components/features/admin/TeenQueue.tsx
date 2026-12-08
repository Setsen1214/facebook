"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { InfiniteList } from "@/components/ui/InfiniteList";
import { useApiList } from "@/hooks/useApiList";
import { t } from "@/lib/i18n/format";
import { teenAdminCopy as m } from "@/lib/i18n/copy/teen-admin";
import { decideTeenContent } from "@/server/actions/teen-content.actions";
import type { TeenQueueItem } from "@/types/teen";

// Teen pre-moderation queue (AC-M5-12, AC-M5-13): urgent first, then oldest; 12 h SLA
// breaches are marked in text. Every decision needs a reason (audited in the DB). A cursor
// list through GET /api/admin/teen (AC-M6-13); a decided item leaves the list.
function Item({ item, onDone }: { item: TeenQueueItem; onDone: () => void }) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  async function decide(decision: "approve" | "reject") {
    const res = await decideTeenContent({ type: item.type, id: item.id, decision, reason });
    if (!res.ok) return setError(res.error.fields?.reason ?? res.error.fields?.form ?? res.error.message);
    onDone();
  }
  const fieldId = `reason-${item.id}`;
  return (
    <article className="rounded-2xl border border-line bg-surface p-4">
      <div className="mb-2 flex flex-wrap gap-2">
        <Badge>{m.types[item.type]}</Badge>
        <Badge tone={item.priority === "urgent" ? "danger" : "neutral"}>{m.priority[item.priority]}</Badge>
        <span className="text-sm text-fg-muted">{t(m.age, { hours: item.ageHours })}</span>
        {item.slaBreached && <Badge tone="danger">{m.breached}</Badge>}
      </div>
      <p className="whitespace-pre-wrap break-words text-fg">{item.text}</p>
      {item.images.length > 0 && (
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {/* eslint-disable-next-line @next/next/no-img-element -- short-lived signed URLs */}
          {item.images.map((src, i) => <img key={src} src={src} alt={t(m.image, { n: i + 1 })} className="aspect-square w-full rounded object-cover outline outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10" />)}
        </div>
      )}
      <div className="mt-3 flex flex-wrap items-end gap-2">
        <label htmlFor={fieldId} className="flex flex-1 flex-col text-sm font-medium text-fg">
          {m.reason}
          <input id={fieldId} value={reason} onChange={(e) => setReason(e.target.value)} className="min-h-11 rounded-xl border border-line-strong px-3" />
        </label>
        <Button size="sm" onClick={() => void decide("approve")}>{m.approve}</Button>
        <Button size="sm" variant="danger" onClick={() => void decide("reject")}>{m.reject}</Button>
      </div>
      {error && <p role="alert" className="mt-1 text-sm text-danger">{error}</p>}
    </article>
  );
}

export function TeenQueue() {
  const list = useApiList<TeenQueueItem>("/admin/teen");
  return (
    <InfiniteList list={list} label={m.queueTitle} pullToRefresh={false} empty={<EmptyState title={m.empty} />}
      getKey={(item) => `${item.type}-${item.id}`} renderItem={(item) => <Item item={item} onDone={() => list.remove(item.id)} />} />
  );
}
