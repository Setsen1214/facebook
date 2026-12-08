import type { Metadata } from "next";
import Link from "next/link";
import { TeenChat } from "@/components/features/teen/TeenChat";
import { teenSocialCopy as m } from "@/lib/i18n/copy/teen-social";
import { cn } from "@/lib/utils";
import { listTeenConversations } from "@/server/services/teen-messages.service";

// /teen/messages?c= (spec features M5, AC-M5-11): the teen's conversations with friends and
// the open chat. Chats start from the friends list ("Message").
export function generateMetadata(): Metadata {
  return { title: m.messagesTitle, robots: { index: false } };
}

type Props = { searchParams: Promise<{ c?: string }> };

export default async function TeenMessagesPage({ searchParams }: Props) {
  const { c } = await searchParams;
  const res = await listTeenConversations();
  const list = res.ok ? res.data : [];
  const open = list.find((x) => x.id === c) ?? null;
  return (
    <main id="main" tabIndex={-1} className="px-4 py-4 flex flex-col gap-3 focus:outline-none">
      <h1 className="text-xl font-bold tracking-tight text-fg">{m.messagesTitle}</h1>
      {list.length === 0 ? <p className="text-fg">{m.noConversations}</p> : (
        <ul aria-label={m.messagesTitle} className="flex flex-wrap gap-2">
          {list.map((x) => (
            <li key={x.id}>
              <Link href={`/teen/messages?c=${x.id}`} aria-current={x.id === open?.id ? "page" : undefined}
                className={cn("inline-flex min-h-11 items-center rounded-full border px-4", x.id === open?.id ? "border-teen bg-teen text-white" : "border-line bg-surface text-fg")}>
                {x.peerName}
              </Link>
            </li>
          ))}
        </ul>
      )}
      {open && <TeenChat key={open.id} conversationId={open.id} peerName={open.peerName} />}
    </main>
  );
}
