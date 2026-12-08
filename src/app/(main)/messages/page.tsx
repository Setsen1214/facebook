import type { Metadata } from "next";
import { ConversationList } from "@/components/features/dm/ConversationList";
import { dmCopy as m } from "@/lib/i18n/copy/dm";
import { listConversations } from "@/server/services/conversations.service";

// /messages (spec features M2, AC-M2-23): the caller's conversations, newest first.
export function generateMetadata(): Metadata {
  return { title: m.title, robots: { index: false } };
}

export default async function MessagesPage() {
  const res = await listConversations();
  return (
    <main id="main" tabIndex={-1} className="px-4 py-4 focus:outline-none">
      <h1 className="mb-3 text-xl font-bold tracking-tight text-fg">{m.title}</h1>
      {res.ok ? <ConversationList items={res.data} /> : <p role="alert" className="text-fg">{res.error.message}</p>}
    </main>
  );
}
