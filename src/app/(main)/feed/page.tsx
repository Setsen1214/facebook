import type { Metadata } from "next";
import { FeedList } from "@/components/features/feed/FeedList";
import { PageHeader } from "@/components/layout/PageHeader";
import { PromotionBanner } from "@/components/features/verification/PromotionBanner";
import { feedCopy } from "@/lib/i18n/copy/feed";

// /feed (spec features M2, AC-M2-10..12). Signed-in Main users only (proxy + layout).
// After the move from the teen space, a verify banner (AC-M5-18).
export function generateMetadata(): Metadata {
  return { title: feedCopy.title, robots: { index: false } };
}

export default function FeedPage() {
  return (
    <main id="main" tabIndex={-1} className="focus:outline-none">
      <PageHeader title={feedCopy.title} />
      <PromotionBanner />
      <FeedList />
    </main>
  );
}
