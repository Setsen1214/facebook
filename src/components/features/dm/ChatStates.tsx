import { SkeletonList } from "@/components/ui/Skeleton";
import { dmCopy as m } from "@/lib/i18n/mn/dm";

// Chat states (spec features M2 messages): loading, empty and the blocked / cannot-send
// notice. Sending and failed (with retry) live on the outbox bubbles.
export function ChatLoading() {
  return <SkeletonList rows={4} className="p-3" />;
}

export function ChatEmpty() {
  return <p className="py-10 text-center text-gray-700">{m.emptyChat}</p>;
}

export function ChatNotice({ text }: { text: string }) {
  return <p role="status" data-testid="chat-notice" className="m-3 rounded-lg bg-amber-100 p-3 text-sm text-amber-950">{text}</p>;
}
