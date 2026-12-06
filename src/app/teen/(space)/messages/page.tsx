import type { Metadata } from "next";
import Link from "next/link";
import { TeenChat } from "@/components/features/teen/TeenChat";
import { teenSocialCopy as m } from "@/lib/i18n/mn/teen-social";
import { cn } from "@/lib/utils";
import { listTeenConversations } from "@/server/services/teen-messages.service";

// /teen/messages?c= (spec features M5, AC-M5-11): the teen's conversations with friends and
// the open chat. Chats start from the friends list ("Message").
export const metadata: Metadata = { title: m.messagesTitle, robots: { index: false } };

type Props = { searchParams: Promise<{ c?: string }> };

export default async function TeenMessagesPage({ searchParams }: Props) {
  const { c } = await searchParams;
  const res = await listTeenConversations();
  const list = res.ok ? res.data : [];
  const open = list.find((x) => x.id === c) ?? null;
  return (
    <main id="main" tabIndex={-1} className="mx-auto flex w-full max-w-xl flex-col gap-3 px-3 focus:outline-none sm:px-0">
      <h1 className="text-xl font-bold text-gray-900">{m.messagesTitle}</h1>
      {list.length === 0 ? <p className="text-gray-800">{m.noConversations}</p> : (
        <ul aria-label={m.messagesTitle} className="flex flex-wrap gap-2">
          {list.map((x) => (
            <li key={x.id}>
              <Link href={`/teen/messages?c=${x.id}`} aria-current={x.id === open?.id ? "page" : undefined}
                className={cn("inline-flex min-h-11 items-center rounded-full border px-4", x.id === open?.id ? "border-teal-800 bg-teal-800 text-white" : "border-gray-300 bg-white text-gray-900")}>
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
