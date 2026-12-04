import type { Metadata } from "next";
import { FeedList } from "@/components/features/feed/FeedList";
import { feedCopy } from "@/lib/i18n/mn/feed";

// /feed (spec features M2, AC-M2-10..12). Signed-in Main users only (proxy + layout).
export const metadata: Metadata = { title: feedCopy.title, robots: { index: false } };

export default function FeedPage() {
  return (
    <main id="main" tabIndex={-1} className="mx-auto w-full max-w-xl px-3 focus:outline-none sm:px-0">
      <h1 className="mb-3 text-xl font-bold text-gray-900">{feedCopy.title}</h1>
      <FeedList />
    </main>
  );
}
