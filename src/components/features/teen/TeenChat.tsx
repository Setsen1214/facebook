"use client";

import { useState } from "react";
import { MessageBubble } from "@/components/features/dm/MessageBubble";
import { Button } from "@/components/ui/Button";
import { InfiniteSentinel } from "@/components/ui/InfiniteSentinel";
import { useMessages } from "@/hooks/useMessages";
import { useViewer } from "@/hooks/useViewer";
import { t } from "@/lib/i18n/format";
import { teenSocialCopy as m } from "@/lib/i18n/copy/teen-social";
import { sendTeenMessage } from "@/server/actions/teen-social.actions";

// One teen chat (AC-M5-11): accepted friends with dm_allowed only (RLS), text only,
// realtime through the shared messages hook. Parents have no access to this.
export function TeenChat({ conversationId, peerName }: { conversationId: string; peerName: string }) {
  const me = useViewer();
  const list = useMessages(conversationId);
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    const res = await sendTeenMessage({ conversationId, body });
    setPending(false);
    if (!res.ok) return setError(res.error.fields?.body ?? res.error.fields?.form ?? m.sendFailed);
    setError(null);
    setBody("");
    void list.refreshHead();
  }

  return (
    <section aria-label={t(m.chatWith, { name: peerName })} className="flex min-h-[60vh] flex-col rounded-xl border border-teen-soft-line bg-surface">
      <h2 className="border-b border-teen-soft-line p-3 font-semibold text-fg">{peerName}</h2>
      <div role="log" aria-live="polite" aria-label={t(m.chatWith, { name: peerName })} className="flex flex-1 flex-col gap-2 p-3">
        {list.loaded && list.hasMore && <InfiniteSentinel onVisible={list.loadMore} disabled={list.status !== "idle"} margin={80} />}
        {[...list.items].reverse().map((x) => (
          <MessageBubble key={x.id} id={x.id} own={x.senderId === me.id} body={x.body ?? m.deletedMessage} createdAt={x.createdAt} />
        ))}
      </div>
      <form onSubmit={send} className="flex gap-2 border-t border-teen-soft-line p-3">
        <label htmlFor="teen-msg" className="sr-only">{m.messageLabel}</label>
        <input id="teen-msg" value={body} onChange={(e) => setBody(e.target.value)} maxLength={2000} required autoComplete="off"
          className="min-h-11 flex-1 rounded-xl border border-line-strong px-3" placeholder={m.messageLabel} />
        <Button type="submit" loading={pending}>{m.send}</Button>
      </form>
      {error && <p role="alert" className="px-3 pb-3 text-sm text-danger">{error}</p>}
    </section>
  );
}
