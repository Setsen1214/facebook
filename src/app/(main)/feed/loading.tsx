import { FeedSkeleton } from "@/components/features/feed/FeedSkeleton";

// Route-level loading UI for /feed: the same three skeleton cards.
export default function FeedLoading() {
  return (
    <div className="mx-auto w-full max-w-xl px-3 sm:px-0">
      <FeedSkeleton />
    </div>
  );
}
