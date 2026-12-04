import type { Metadata } from "next";
import { ConversationList } from "@/components/features/dm/ConversationList";
import { dmCopy as m } from "@/lib/i18n/mn/dm";
import { listConversations } from "@/server/services/conversations.service";

// /messages (spec features M2, AC-M2-23): the caller's conversations, newest first.
export const metadata: Metadata = { title: m.title, robots: { index: false } };

export default async function MessagesPage() {
  const res = await listConversations();
  return (
    <main id="main" tabIndex={-1} className="mx-auto w-full max-w-xl px-3 focus:outline-none sm:px-0">
      <h1 className="mb-3 text-xl font-bold text-gray-900">{m.title}</h1>
      {res.ok ? <ConversationList items={res.data} /> : <p role="alert" className="text-gray-900">{res.error.message}</p>}
    </main>
  );
}
