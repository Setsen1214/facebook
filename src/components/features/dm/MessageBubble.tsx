"use client";

import { useState } from "react";
import { ActionMenu } from "@/components/ui/ActionMenu";
import { PostBody } from "@/components/features/feed/PostBody";
import { ReportDialog } from "@/components/features/feed/ReportDialog";
import { formatDateTime } from "@/lib/i18n/format";
import { dmCopy as m } from "@/lib/i18n/mn/dm";
import { cn } from "@/lib/utils";

// One chat message (AC-M2-23): text-only body, optional image, time, "seen" on the
// latest read own message, a report action on the peer's messages, and the
// sending/failed states of the outbox with retry.
export type BubbleProps = {
  id?: string;
  own: boolean;
  body: string | null;
  imageUrl?: string | null;
  createdAt?: string;
  seen?: boolean;
  state?: "sending" | "failed";
  error?: string | null;
  onRetry?: () => void;
};

export function MessageBubble({ id, own, body, imageUrl, createdAt, seen, state, error, onRetry }: BubbleProps) {
  const [reporting, setReporting] = useState(false);
  return (
    <div data-testid="message" data-message-id={id} className={cn("flex items-end gap-1", own ? "justify-end" : "justify-start")}>
      {!own && id && <ActionMenu label={m.messageMenu} items={[{ label: m.report, onSelect: () => setReporting(true) }]} className="order-last" />}
      <div className={cn("max-w-[80%] rounded-2xl px-3 py-2", own ? "bg-blue-700 text-white" : "bg-white text-gray-900 shadow-sm")}>
        {/* eslint-disable-next-line @next/next/no-img-element -- short-lived signed Storage URL */}
        {imageUrl && <img src={imageUrl} alt={m.imageAlt} className="mb-1 max-h-64 rounded-lg" loading="lazy" />}
        {body && <PostBody text={body} className={own ? "text-white [&_a]:text-white" : undefined} />}
        <p className={cn("mt-0.5 text-xs", own ? "text-blue-100" : "text-gray-700")}>
          {state === "sending" ? m.sending : state === "failed" ? m.failed : createdAt && <time dateTime={createdAt}>{formatDateTime(createdAt)}</time>}
          {seen && <span data-testid="seen-mark"> · {m.seen}</span>}
        </p>
        {state === "failed" && (
          <p className="text-xs">
            {error && <span role="alert">{error} </span>}
            <button type="button" onClick={onRetry} className="min-h-11 font-semibold underline">{m.retry}</button>
          </p>
        )}
      </div>
      {reporting && id && <ReportDialog targetType="message" targetId={id} onClose={() => setReporting(false)} />}
    </div>
  );
}
