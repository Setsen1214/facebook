import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ChatView } from "@/components/features/dm/ChatView";
import { dmCopy as m } from "@/lib/i18n/mn/dm";
import { getConversation } from "@/server/services/conversations.service";

// /messages/[id] (spec features M2, AC-M2-23..26): participants only; anyone else gets 404.
type Props = { params: Promise<{ id: string }> };

export const metadata: Metadata = { title: m.title, robots: { index: false } };

export default async function ChatPage({ params }: Props) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const res = await getConversation(id);
  if (!res.ok) notFound();
  return (
    <main id="main" tabIndex={-1} className="mx-auto w-full max-w-xl px-0 focus:outline-none sm:px-0">
      <ChatView key={id} conversation={res.data} />
    </main>
  );
}
