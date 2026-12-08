import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ChatView } from "@/components/features/dm/ChatView";
import { dmCopy as m } from "@/lib/i18n/copy/dm";
import { getConversation } from "@/server/services/conversations.service";

// /messages/[id] (spec features M2, AC-M2-23..26): participants only; anyone else gets 404.
type Props = { params: Promise<{ id: string }> };

export function generateMetadata(): Metadata {
  return { title: m.title, robots: { index: false } };
}

export default async function ChatPage({ params }: Props) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const res = await getConversation(id);
  if (!res.ok) notFound();
  return (
    <main id="main" tabIndex={-1} className="px-4 py-4 px-0 focus:outline-none">
      <ChatView key={id} conversation={res.data} />
    </main>
  );
}
