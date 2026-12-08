"use client";

import { Icon } from "@/components/ui/Icon";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { InfiniteSentinel } from "@/components/ui/InfiniteSentinel";
import { VerifiedBadge } from "@/components/ui/VerifiedBadge";
import { useMessages } from "@/hooks/useMessages";
import { usePrependAnchor } from "@/hooks/usePrependAnchor";
import { useSendMessage } from "@/hooks/useSendMessage";
import { useViewer } from "@/hooks/useViewer";
import { t } from "@/lib/i18n/format";
import { dmCopy as m } from "@/lib/i18n/copy/dm";
import type { ConversationSummary } from "@/types/message";
import { ChatEmpty, ChatLoading, ChatNotice } from "./ChatStates";
import { ChatMenu } from "./ChatMenu";
import { MessageBubble } from "./MessageBubble";
import { MessageComposer } from "./MessageComposer";

// One chat (AC-M2-23, AC-M2-25, AC-M2-25a): realtime messages in a polite live log
// (oldest first, older pages load at the top), image send, "seen", the outbox with
// retry, and the header menu. A block hides the messages and disables the composer at once.
type Props = { conversation: ConversationSummary & { canSend: boolean } };

// Older messages load only when the top is almost reached. The feed's 400 px prefetch
// loaded page 2 the moment a chat opened whenever page 1 overflowed by about 400 px.
const CHAT_MARGIN = 80;

export function ChatView({ conversation }: Props) {
  const me = useViewer();
  const router = useRouter();
  const [blockedNow, setBlockedNow] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);
  const blocked = blockedNow ?? conversation.blocked;
  const list = useMessages(conversation.id, !blocked);
  const sender = useSendMessage(conversation.id, () => void list.refreshHead());
  const bottom = useRef<HTMLDivElement>(null);
  const newest = list.items[0]?.id;
  usePrependAnchor(list.items[list.items.length - 1]?.id);
  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "end" });
  }, [newest, sender.outbox.length]);

  const seenId = list.items.find((x) => x.senderId === me.id && x.readAt)?.id;
  const peerMessage = list.items.find((x) => x.senderId !== me.id)?.id ?? null;
  const reason = blocked ? m.blockedState : !conversation.canSend ? (me.canCreate ? m.cannotSend : m.notVerified) : null;
  const peer = conversation.peer;

  return (
    <section aria-label={t(m.chatWith, { name: peer.displayName })} className="flex min-h-[70vh] flex-col rounded-2xl border border-line bg-canvas">
      <header className="flex items-center gap-3 border-b border-line bg-surface p-3">
        <Link href="/messages" className="inline-flex size-11 items-center justify-center rounded-full hover:bg-surface-2" aria-label={m.back}>
          <Icon name="arrow-left" size={20} />
        </Link>
        <Avatar name={peer.displayName || "?"} src={peer.avatarUrl} size="sm" />
        <h1 className="flex min-w-0 flex-1 items-center gap-1.5 font-semibold text-fg">
          <Link href={`/u/${peer.handle}`} className="truncate hover:underline">{peer.displayName}</Link>
          {peer.verified && <VerifiedBadge compact />}
        </h1>
        <ChatMenu peerId={peer.id} blocked={blocked} reportMessageId={peerMessage} onError={setError}
          onBlockedChange={(b) => { setBlockedNow(b); router.refresh(); }} />
      </header>
      {error && <p role="alert" className="p-3 text-sm text-danger">{error}</p>}
      {blocked && <ChatNotice text={m.blockedState} />}
      <div role="log" aria-label={m.log} aria-live="polite" className="flex flex-1 flex-col gap-2 p-3">
        {list.loaded && list.hasMore && <InfiniteSentinel onVisible={list.loadMore} disabled={list.status !== "idle"} margin={CHAT_MARGIN} />}
        {!blocked && !list.loaded && list.status !== "error" && <ChatLoading />}
        {list.status === "error" && (
          <p role="alert" className="text-center text-sm text-danger">
            {list.error} <button type="button" onClick={() => void list.retry()} className="min-h-11 px-2 font-semibold underline">{m.retry}</button>
          </p>
        )}
        {!blocked && list.loaded && list.items.length === 0 && sender.outbox.length === 0 && <ChatEmpty />}
        {[...list.items].reverse().map((x) => (
          <MessageBubble key={x.id} id={x.id} own={x.senderId === me.id} body={x.body} imageUrl={x.imageUrl} createdAt={x.createdAt} seen={x.id === seenId} />
        ))}
        {sender.outbox.map((o) => (
          <MessageBubble key={o.tempId} own body={o.body || o.file?.name || ""} state={o.status} error={o.error} onRetry={() => sender.retry(o.tempId)} />
        ))}
        <div ref={bottom} />
      </div>
      <MessageComposer disabledReason={reason} onSend={sender.send} />
    </section>
  );
}
