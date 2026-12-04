"use client";

import { useApiList } from "@/hooks/useApiList";
import type { Post } from "@/types/post";

// The home feed (AC-M2-10..12): GET /api/feed pages through useInfiniteList.
export function useFeed() {
  return useApiList<Post>("/feed");
}
